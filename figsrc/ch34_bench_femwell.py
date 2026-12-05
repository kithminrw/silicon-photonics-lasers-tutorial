"""Chapter 34, Section 34.7 benchmark: what a mode solver alone (femwell) predicts for three of Liu & Poon's devices.

femwell solves cross-sections, not propagation, so each device gets the standard mode-based model, built from
femwell's modes of its own cross-sections (220 nm silicon, n 3.4729, in oxide, 1.4425; 1550 nm):

- directional coupler and mode converter: coupled-mode theory along the layout. The layout (figsrc/bench/gds) is cut
  every 0.25 um where the guides are within 2 um of each other; at each cut femwell gives the two guides' own modes
  (n_a: TE0 of the input guide; n_b: TE0, or TE1 for the mode converter, of the other) and the pair's two supermodes
  (n_1, n_2), so the local mismatch delta = pi (n_a - n_b) / lambda and coupling kappa = sqrt((pi (n_1 - n_2) /
  lambda)^2 - delta^2). The coupled-mode equations da/dx = -i (delta a + kappa b), db/dx = -i (kappa a - delta b) are
  stepped through the cuts (exactly, segment by segment) from a = 1, b = 0; |b|^2 at the end is the cross port.
- 2x2 MMI: mode propagation. The input taper's TE0 (0.7 um wide, 0.45 um off-axis, at the section's 1.6 um-wide
  end) is expanded on the section's TE modes; each mode gathers its phase along the section (1.6 um wide at the ends,
  1.48 um in the middle, the modes followed adiabatically); the sum is projected on the cross-port taper's TE0.

Not modelled: radiation in the S-bends, the 1 um tapers' own loss, back-reflection. These are estimates from a mode
solver, to set beside the full 3D runs.

    MSYS_NO_PATHCONV=1 docker exec -w /repo photonics-labs /opt/conda/envs/labs/bin/python figsrc/ch34_bench_femwell.py [devices]

writes figsrc/bench/femwell.json (after each device; naming devices recomputes only those).
"""
import json
import os
import time
from collections import OrderedDict

import gdstk
import numpy as np
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union
from skfem import Basis, ElementTriP0
from skfem.io.meshio import from_meshio
from femwell.maxwell.waveguide import compute_modes
from femwell.mesh import mesh_from_OrderedDict

N_SI, N_OX, T, LAM = 3.4729, 1.4425, 0.22, 1.55
HERE = os.path.dirname(os.path.abspath(__file__))


def solve(rects, which, num=6, res=0.025, halfwidth=None):
    """TE modes (n_eff descending) of strips rects = {name: (y0, y1)}, only those in `which` made of silicon."""
    ys = [v for r in rects.values() for v in r]
    lo, hi = min(ys) - 2.0, max(ys) + 2.0
    polys = OrderedDict((k, box(a, 0, b, T)) for k, (a, b) in rects.items())
    polys['clad'] = box(lo, -1.5, hi, T + 1.5)
    mesh = from_meshio(mesh_from_OrderedDict(polys, {k: {'resolution': res, 'distance': 0.6} for k in rects}, default_resolution_max=0.25))
    basis0 = Basis(mesh, ElementTriP0())
    eps = basis0.zeros() + N_OX ** 2
    for k in which:
        eps[basis0.get_dofs(elements=k)] = N_SI ** 2
    ms = compute_modes(basis0, eps, wavelength=LAM, num_modes=num, order=2)
    return [m for m in sorted(ms, key=lambda m: -np.real(m.n_eff)) if m.te_fraction > 0.5]


def cuts(gds, xs):
    """At each x, the silicon intervals in y (sorted), from the layout's layer 1/0."""
    c = gdstk.read_gds(gds).top_level()[0]
    U = unary_union([Polygon(p.points) for p in c.get_polygons(layer=1, datatype=0)])
    y0, y1 = U.bounds[1] - 1, U.bounds[3] + 1
    out = []
    for x in xs:
        I = LineString([(x, y0), (x, y1)]).intersection(U)
        segs = sorted((min(g.coords[0][1], g.coords[-1][1]), max(g.coords[0][1], g.coords[-1][1])) for g in getattr(I, 'geoms', [I]) if not g.is_empty)
        out.append(segs)
    return out


def cmt(device, gds, x0, x1, input_guide, band_b, close=2.0, dx=0.25):
    """Coupled-mode transfer from the input guide to the other guide's mode band_b (0: TE0, 1: TE1) over x0..x1."""
    xs = np.arange(x0 + dx / 2, x1, dx)
    rows, cache = [], {}
    for x, segs in zip(xs, cuts(gds, xs)):
        if len(segs) != 2:
            rows.append((x, 0.0, 0.0, None)); continue
        A, B = (segs[0], segs[1]) if input_guide == 'lower' else (segs[1], segs[0])
        gap = segs[1][0] - segs[0][1]
        if gap > close:
            rows.append((x, 0.0, 0.0, gap)); continue
        key = (round(A[1] - A[0], 3), round(B[1] - B[0], 3), round(gap, 3))
        if key not in cache:
            wa, wb = key[0], key[1]
            rects = {'a': (0, wa), 'b': (wa + gap, wa + gap + wb)}
            na = np.real(solve(rects, ['a'], num=2)[0].n_eff)
            nb = np.real(solve(rects, ['b'], num=4)[band_b].n_eff)
            pair = [np.real(m.n_eff) for m in solve(rects, ['a', 'b'], num=6)]
            if band_b == 1:      # the wide guide's own TE0 lies above the pair that couples: drop it
                pair = pair[1:]
            n1, n2 = pair[0], pair[1]
            d = np.pi * (na - nb) / LAM
            k = np.sqrt(max((np.pi * (n1 - n2) / LAM) ** 2 - d * d, 0.0))
            cache[key] = (d, k, dict(wa=wa, wb=wb, gap=gap, na=na, nb=nb, n1=n1, n2=n2))
            print(f'  {device} x {x:6.2f}: wa {wa:.3f} wb {wb:.3f} gap {gap:.3f}  na {na:.4f} nb {nb:.4f}  supermodes {n1:.4f} {n2:.4f}  kappa {k:.4f}/um delta {d:.4f}/um', flush=True)
        d, k, info = cache[key]
        rows.append((x, d, k, gap))
    # step the coupled-mode equations exactly through each segment of constant delta, kappa
    v = np.array([1.0 + 0j, 0.0 + 0j])
    for x, d, k, gap in rows:
        M = np.array([[d, k], [k, -d]], dtype=complex)
        w, U = np.linalg.eigh(M)
        v = U @ (np.exp(-1j * w * dx) * (U.conj().T @ v))
    return float(abs(v[1]) ** 2), [dict(x=float(x), delta=float(d), kappa=float(k), gap=None if g is None else float(g)) for x, d, k, g in rows], [c[2] for c in cache.values()]


def overlap(a, b):
    """The power-normalized overlap of mode b onto mode a, symmetrised so that the modes' arbitrary phases cancel."""
    return 0.5 * (a.calculate_overlap(b) + np.conj(b.calculate_overlap(a)))


def mmi():
    """Mode propagation through the 8 um section: widths 1.6 (ends) to 1.48 (2-6 um), tapers 0.7 wide at y = +-0.45."""
    rects = {'bl': (-0.8, -0.1), 'mid': (-0.1, 0.1), 'tl': (0.1, 0.8)}
    sec = solve(rects, ['bl', 'mid', 'tl'], num=12, res=0.02)
    inp = solve(rects, ['bl'], num=2, res=0.02)[0]
    out = solve(rects, ['tl'], num=2, res=0.02)[0]
    # n_eff of each TE mode against the section's width, followed in order
    widths = [1.6, 1.57, 1.54, 1.51, 1.48]
    neff = {}
    for w in widths:
        ms = solve({'s': (-w / 2, w / 2)}, ['s'], num=12, res=0.02)
        neff[w] = [np.real(m.n_eff) for m in ms]
    M = min(len(sec), min(len(v) for v in neff.values()))
    # phase: linear width change over 0-2 and 6-8 um (trapezoid in w), 1.48 over 2-6 um
    ramp = [np.trapezoid([neff[w][m] for w in widths], dx=2.0 / (len(widths) - 1)) for m in range(M)]
    phi = [2 * np.pi / LAM * (2 * ramp[m] + 4.0 * neff[1.48][m]) for m in range(M)]
    c = [overlap(sec[m], inp) for m in range(M)]
    d = [overlap(out, sec[m]) for m in range(M)]
    t = sum(c[m] * np.exp(-1j * phi[m]) * d[m] for m in range(M))
    thru = solve(rects, ['bl'], num=2, res=0.02)[0]
    tb = sum(c[m] * np.exp(-1j * phi[m]) * overlap(thru, sec[m]) for m in range(M))
    info = dict(modes=M, n_eff_end=[float(np.real(m.n_eff)) for m in sec[:M]], n_eff_mid=neff[1.48][:M], input_share=[float(abs(x) ** 2) for x in c])
    print(f'  mmi: {M} TE modes, input carried {sum(abs(x) ** 2 for x in c):.4f} of its power; cross {abs(t) ** 2:.4f}, bar {abs(tb) ** 2:.4f}', flush=True)
    return float(abs(t) ** 2), float(abs(tb) ** 2), info


if __name__ == '__main__':
    import sys
    G = lambda f: os.path.join(HERE, 'bench', 'gds', f)
    path = os.path.join(HERE, 'bench', 'femwell.json')
    only = sys.argv[1:] or ['coupler', 'mode_converter', 'mmi2x2']   # devices to (re)compute; the others are kept
    out = json.load(open(path)) if os.path.exists(path) else {}
    out.update({'lambda_um': LAM, 'n_si': N_SI, 'n_ox': N_OX})
    save = lambda: json.dump(out, open(path, 'w'), indent=1)
    t0 = time.time()
    if 'coupler' in only:
        T_dc, prof, pts = cmt('coupler', G('coupler.gds'), -10, 30, 'lower', 0)
        out['coupler'] = dict(T_cross=T_dc, metric='cross-port TE0', profile=prof, cuts=pts, wall_s=time.time() - t0); save()
        print(f'coupler: cross {T_dc:.4f} ({time.time() - t0:.0f} s)', flush=True)
    if 'mode_converter' in only:   # input o1 is the narrow upper guide; it couples to the wide guide's TE1
        t1 = time.time()
        T_mc, prof, pts = cmt('mode_converter', G('mode_converter.gds'), -25, 45, 'upper', 1)
        out['mode_converter'] = dict(T_cross=T_mc, metric='cross-port TE1', profile=prof, cuts=pts, wall_s=time.time() - t1); save()
        print(f'mode converter: TE1 {T_mc:.4f} ({time.time() - t0:.0f} s)', flush=True)
    if 'mmi2x2' in only:
        t1 = time.time()
        T_x, T_b, info = mmi()
        out['mmi2x2'] = dict(T_cross=T_x, T_bar=T_b, metric='cross-port TE0', wall_s=time.time() - t1, **info); save()
        print(f'mmi: cross {T_x:.4f} ({time.time() - t0:.0f} s)', flush=True)
    print('saved')
