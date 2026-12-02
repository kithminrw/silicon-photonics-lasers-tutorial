"""Photonics Playground scene -> beamz (2D, TE: E in the plane like the playground).

    import pg_beamz
    res = pg_beamz.simulate(scene)        # runs on your machine (JAX; a GPU if JAX has one)
    pg_beamz.plot(res)

beamz works in SI units, so lengths are scaled by bz.um. Its absorbing layers sit inside the design region, so the
region is padded by their thickness on every side. The source is a mode source and each port a mode monitor plus a
flux monitor; transmission is divided by the power the source port sees coming in, as in the playground. Indices are
taken at the centre wavelength. pip install beamz
"""
from pg_scene import *  # noqa: F401,F403  (inlined in standalone scripts)

import numpy as np
import beamz as bz


def make_simulation(scene, pml=1.2, resolution=None, run_time=None):
    S = scene if isinstance(scene, Scene) else Scene(scene)
    um = bz.um
    P = lambda x, y: ((x + pml) * um, (y + pml) * um)
    design = bz.Design(width=(S.Lx + 2 * pml) * um, height=(S.Ly + 2 * pml) * um, material=bz.Material(S.n_bg ** 2))
    for kind, d, n, _ in S.structures(extend=pml + 0.5):
        mat = bz.Material(n * n)
        if kind == 'box':
            x0, y0, x1, y1 = d
            design += bz.Rectangle(position=P(x0, y0), width=(x1 - x0) * um, height=(y1 - y0) * um, material=mat)
        elif kind == 'disk':
            design += bz.Circle(position=P(d[0], d[1]), radius=d[2] * um, points=256, material=mat)
        else:
            design += bz.Polygon(vertices=[P(x, y) for x, y in d], material=mat)
    lams = np.array(S.lams())
    freqs = bz.LIGHT_SPEED / (lams * um)
    f0 = bz.LIGHT_SPEED / (S.lc * um)
    fw = 0.5 * (bz.LIGHT_SPEED / (S.lmin * um) - bz.LIGHT_SPEED / (S.lmax * um))
    def plane(d):
        (cx, cy), (sx, sy), _, sgn = S.plane(d)
        return (P(cx, cy) + (0.0,)), (sx * um, sy * um, 1.0 * um), sgn   # a modal plane needs one zero extent: z gets a nominal size in 2D
    c, s, sgn = plane(S.source)
    source = bz.ModeSource(center=c, size=s, source_time=bz.GaussianPulse(freq0=f0, fwidth=fw), direction='+' if sgn > 0 else '-',
                           mode_spec=bz.ModeSpec(num_modes=int(S.source.get('mode', 0)) + 1, mode_index=int(S.source.get('mode', 0)), polarization='te'))
    monitors = []
    for p in S.ports:
        c, s, _ = plane(p)
        monitors.append(bz.ModeMonitor(center=c, size=s, freqs=freqs, name='mode_' + p['name'], mode_spec=bz.ModeSpec(num_modes=int(p.get('modes', 1)), polarization='te')))
        monitors.append(bz.FluxMonitor(center=c, size=s, freqs=freqs, name='flux_' + p['name']))
    if run_time is None:   # long enough for a pulse to cross the region a dozen times at a group index of 4
        run_time = 12 * (S.Lx + S.Ly) * um * 4 / bz.LIGHT_SPEED + 40 / fw
    return bz.Simulation(design=design, sources=[source], monitors=monitors, boundaries=[bz.PML(edges='all', thickness=pml * um, formulation='cpml')],
                         resolution=(resolution or S.dx) * um, run_time=run_time, polarization='te', plane_2d='xy')


def simulate(scene, **kw):
    S = scene if isinstance(scene, Scene) else Scene(scene)
    sim = make_simulation(S, **kw)
    results = sim.run()
    lam_nm = 1000 * np.array(S.lams())
    amp = lambda name, direction, q: np.asarray(results.mode('mode_' + name).amps.sel(direction=direction, mode_index=q).values).ravel()
    src = next(p for p in S.ports if p['name'] == S.src_port)
    p_in = np.abs(amp(S.src_port, '+' if src.get('dir') == '-' else '-', 0)) ** 2
    out = {'lam_nm': lam_nm, 'T': {}, 'T_total': {}, 'results': results}
    flux = {}
    for p in S.ports:
        try:
            flux[p['name']] = np.asarray(results.monitor('flux_' + p['name']).flux).ravel()
        except Exception:   # no flux accessor in this beamz version
            pass
    # orient the flux by the source port, where the net flow must point into the device whatever beamz's sign convention
    conv = 1.0
    if S.src_port in flux:
        sdir = -1 if src.get('dir') == '-' else 1
        conv = -1.0 if np.sum(sdir * flux[S.src_port]) > 0 else 1.0
    for p in S.ports:
        outward = '-' if p.get('dir') == '-' else '+'
        if p['name'] == S.src_port:
            out['R'] = np.abs(amp(p['name'], outward, 0)) ** 2 / p_in
            continue
        nm = int(p.get('modes', 1))
        for q in range(nm):
            out['T'][p['name'] if nm == 1 else '%s:%d' % (p['name'], q)] = np.abs(amp(p['name'], outward, q)) ** 2 / p_in
        if p['name'] in flux:
            out['T_total'][p['name']] = conv * (-1 if p.get('dir') == '-' else 1) * flux[p['name']] / p_in
    return out


def plot(res, title='beamz'):
    import matplotlib.pyplot as plt
    for k, v in res['T'].items():
        plt.plot(res['lam_nm'], v, label=k)
    plt.plot(res['lam_nm'], res['R'], '--', label='reflected')
    plt.xlabel('wavelength (nm)'); plt.ylabel('power (fraction of the incident mode)'); plt.title(title); plt.legend()
    plt.show()
