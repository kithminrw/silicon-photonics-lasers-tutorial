"""Photonics Playground scene -> MEEP (2D, Hz-polarized like the playground: E in the plane).

    import pg_meep
    res = pg_meep.simulate(scene)          # scene: the playground's JSON (a dict or a string)
    pg_meep.plot(res)

Lengths in um and c = 1, so frequencies are 1/lambda. The source is an eigenmode source (EVEN_Z parity = Hz
polarization in 2D); each port measures its modes with get_eigenmode_coefficients and the total flux, both divided
by the power the source port sees coming in, as the playground does. Indices are taken at the centre wavelength
(MEEP can model dispersion too, with mp.LorentzianSusceptibility, but this converter keeps them constant).
Install MEEP from conda-forge (the "meep" package on PyPI is a different project): conda install -c conda-forge pymeep
"""
from pg_scene import *  # noqa: F401,F403  (inlined in standalone scripts)

import numpy as np
import meep as mp


def simulate(scene, resolution=None, dpml=1.0, decay=1e-6, plot_geometry=False):
    S = scene if isinstance(scene, Scene) else Scene(scene)
    res = resolution or max(10, int(round(1 / S.dx)))   # pixels per um
    cell = mp.Vector3(S.Lx + 2 * dpml, S.Ly + 2 * dpml)
    P = lambda x, y: mp.Vector3(x - S.Lx / 2, y - S.Ly / 2)   # MEEP's cell is centred on the origin
    geometry = []
    for kind, d, n, _ in S.structures(extend=dpml + 0.5):
        mat = mp.Medium(index=n)
        if kind == 'box':
            x0, y0, x1, y1 = d
            geometry.append(mp.Block(size=mp.Vector3(x1 - x0, y1 - y0, mp.inf), center=P((x0 + x1) / 2, (y0 + y1) / 2), material=mat))
        elif kind == 'disk':
            geometry.append(mp.Cylinder(radius=d[2], height=mp.inf, center=P(d[0], d[1]), material=mat))
        else:
            geometry.append(mp.Prism([P(x, y) for x, y in d], height=mp.inf, material=mat))

    fmin, fmax = 1 / S.lmax, 1 / S.lmin
    fcen, df = 0.5 * (fmin + fmax), fmax - fmin
    (sx, sy), size, normal, sdir = S.plane(S.source)
    kpt = mp.Vector3(sdir, 0) if normal == 'x' else mp.Vector3(0, sdir)
    sources = [mp.EigenModeSource(mp.GaussianSource(fcen, fwidth=1.2 * df), center=P(sx, sy), size=mp.Vector3(*size),
                                  eig_band=int(S.source.get('mode', 0)) + 1, eig_parity=mp.EVEN_Z, eig_kpoint=kpt,
                                  direction=mp.NO_DIRECTION)]
    sim = mp.Simulation(cell_size=cell, resolution=res, geometry=geometry, sources=sources, boundary_layers=[mp.PML(dpml)],
                        default_material=mp.Medium(index=S.n_bg))
    nf = S.nf
    mons = []
    for p in S.ports:
        (px, py), psize, pn, pdir = S.plane(p)
        region = mp.ModeRegion(center=P(px, py), size=mp.Vector3(*psize))
        flux = mp.FluxRegion(center=P(px, py), size=mp.Vector3(*psize))
        mons.append((p, pdir, int(p.get('modes', 1)), sim.add_mode_monitor(fcen, df, nf, region), sim.add_flux(fcen, df, nf, flux)))
    if plot_geometry:
        sim.plot2D()
    sim.run(until_after_sources=mp.stop_when_dft_decayed(decay))

    freqs = np.array(mp.get_flux_freqs(mons[0][3]))
    out = {'lam_nm': 1000 / freqs, 'T': {}, 'T_total': {}}
    coef = {}
    for p, pdir, nm, mon, flux in mons:
        a = sim.get_eigenmode_coefficients(mon, list(range(1, nm + 1)), eig_parity=mp.EVEN_Z).alpha   # [band, freq, +/- along the normal]
        coef[p['name']] = (a, pdir, np.array(mp.get_fluxes(flux)))
    a_src, sdir_p, _ = coef[S.src_port]
    p_in = np.abs(a_src[0, :, 0 if sdir_p < 0 else 1]) ** 2     # coming in = against the port's outward direction
    for name, (a, pdir, flux) in coef.items():
        outward = 0 if pdir > 0 else 1
        if name == S.src_port:
            out['R'] = np.abs(a[0, :, outward]) ** 2 / p_in
            continue
        for q in range(a.shape[0]):
            out['T'][name if a.shape[0] == 1 else '%s:%d' % (name, q)] = np.abs(a[q, :, outward]) ** 2 / p_in
        out['T_total'][name] = pdir * flux / p_in
    order = np.argsort(out['lam_nm'])
    out['lam_nm'] = out['lam_nm'][order]
    for key in ('T', 'T_total'):
        out[key] = {k: v[order] for k, v in out[key].items()}
    out['R'] = out['R'][order]
    out['sim'] = sim
    return out


def plot(res, title='MEEP'):
    import matplotlib.pyplot as plt
    for k, v in res['T'].items():
        plt.plot(res['lam_nm'], v, label=k)
    plt.plot(res['lam_nm'], res['R'], '--', label='reflected')
    plt.xlabel('wavelength (nm)'); plt.ylabel('power (fraction of the incident mode)'); plt.title(title); plt.legend()
    plt.show()
