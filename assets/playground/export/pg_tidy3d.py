"""Photonics Playground scene -> Tidy3D (2D: zero size in z, so E in the plane like the playground).

    import pg_tidy3d
    sim = pg_tidy3d.make_simulation(scene)   # build it and look at it: sim.plot(z=0)
    res = pg_tidy3d.run(scene)               # runs on Flexcompute's cloud: needs a (free) account and API key
    pg_tidy3d.plot(res)

Lengths in um (Tidy3D's unit). The source is a mode source and each port a mode monitor plus a flux monitor, with
filter_pol='te' so the solver picks the mode with E across the guide in the plane; transmission is divided by the
power the source port sees coming in, as in the playground. Indices are taken at the centre wavelength.
"""
from pg_scene import *  # noqa: F401,F403  (inlined in standalone scripts)

import numpy as np
import tidy3d as td


def te_modes(n):
    """n modes with E in the plane across the guide (TE in Tidy3D's terms for this 2D set-up), highest n_eff first.
    A few extra modes are solved so the polarization filter has the right one to choose."""
    return td.ModeSpec(num_modes=n + 2, sort_spec=td.ModeSortSpec(filter_key='TE_fraction', filter_reference=0.5, filter_order='over'))


def make_simulation(scene, run_time=10e-12, dl=None, pad=0.5):
    S = scene if isinstance(scene, Scene) else Scene(scene)
    structures = []
    for kind, d, n, _ in S.structures(extend=3.0):
        med = td.Medium(permittivity=n * n)
        if kind == 'box':
            x0, y0, x1, y1 = d
            geo = td.Box(center=((x0 + x1) / 2, (y0 + y1) / 2, 0), size=(x1 - x0, y1 - y0, td.inf))
        elif kind == 'disk':
            geo = td.Cylinder(center=(d[0], d[1], 0), radius=d[2], length=td.inf, axis=2)
        else:
            geo = td.PolySlab(vertices=[tuple(p) for p in d], axis=2, slab_bounds=(-td.inf, td.inf))
        structures.append(td.Structure(geometry=geo, medium=med))
    lams = np.array(S.lams())
    freqs = td.C_0 / lams
    f0, fw = td.C_0 / S.lc, 0.5 * (td.C_0 / S.lmin - td.C_0 / S.lmax)
    plane = lambda d: (lambda c, s, nrm, sgn: ((c[0], c[1], 0), (s[0], s[1], td.inf), sgn))(*S.plane(d))
    c, s, sgn = plane(S.source)
    m0 = int(S.source.get('mode', 0))
    source = td.ModeSource(center=c, size=s, source_time=td.GaussianPulse(freq0=f0, fwidth=fw), direction='+' if sgn > 0 else '-',
                           mode_spec=te_modes(m0 + 1), mode_index=m0, num_freqs=7)
    monitors = []
    for p in S.ports:
        c, s, _ = plane(p)
        monitors.append(td.ModeMonitor(center=c, size=s, freqs=list(freqs), name='mode_' + p['name'], mode_spec=te_modes(int(p.get('modes', 1)))))
        monitors.append(td.FluxMonitor(center=c, size=s, freqs=list(freqs), name='flux_' + p['name']))
    # the region is padded a little on every side, so the guides sit clear of the PML (structures at the edge run on through it)
    return td.Simulation(
        size=(S.Lx + 2 * pad, S.Ly + 2 * pad, 0), center=(S.Lx / 2, S.Ly / 2, 0), grid_spec=td.GridSpec.uniform(dl=dl or S.dx),
        structures=structures, sources=[source], monitors=monitors, run_time=run_time, medium=td.Medium(permittivity=S.n_bg ** 2),
        boundary_spec=td.BoundarySpec(x=td.Boundary.pml(), y=td.Boundary.pml(), z=td.Boundary.periodic()))


def run(scene, task_name='photonics-playground', **kw):
    from tidy3d import web
    S = scene if isinstance(scene, Scene) else Scene(scene)
    sim = make_simulation(S, **kw)
    data = web.run(sim, task_name=task_name, path='playground_tidy3d.hdf5')
    lam_nm = 1000 * np.array(S.lams())
    amps = {p['name']: data['mode_' + p['name']].amps for p in S.ports}
    src = next(p for p in S.ports if p['name'] == S.src_port)
    inward = '+' if src.get('dir') == '-' else '-'
    p_in = np.abs(amps[S.src_port].sel(direction=inward, mode_index=0).values) ** 2
    out = {'lam_nm': lam_nm, 'T': {}, 'T_total': {}, 'data': data}
    for p in S.ports:
        a, outward = amps[p['name']], '-' if p.get('dir') == '-' else '+'
        if p['name'] == S.src_port:
            out['R'] = np.abs(a.sel(direction=outward, mode_index=0).values) ** 2 / p_in
            continue
        nm = int(p.get('modes', 1))
        for q in range(nm):
            out['T'][p['name'] if nm == 1 else '%s:%d' % (p['name'], q)] = np.abs(a.sel(direction=outward, mode_index=q).values) ** 2 / p_in
        sign = -1 if p.get('dir') == '-' else 1
        out['T_total'][p['name']] = sign * np.array(data['flux_' + p['name']].flux.values) / p_in
    return out


def plot(res, title='Tidy3D'):
    import matplotlib.pyplot as plt
    for k, v in res['T'].items():
        plt.plot(res['lam_nm'], v, label=k)
    plt.plot(res['lam_nm'], res['R'], '--', label='reflected')
    plt.xlabel('wavelength (nm)'); plt.ylabel('power (fraction of the incident mode)'); plt.title(title); plt.legend()
    plt.show()
