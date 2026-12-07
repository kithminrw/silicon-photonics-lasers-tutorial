"""Checks for the numbers added to Chapter 19 in Dec 2026 (derivation of P_pi, answer box, pitfall box).

Run from the repository root:   python -I -X utf8 figsrc/ch18_checks.py
Needs numpy and scipy only; reads figsrc/ch18_heater.json (the scikit-fem solutions behind Table 19.1).

1. The derivation of Section 19.3: P_pi = lambda G' / (2 dn_eff/dT) for every case of Table 19.1, the fixed product
   dT * L = lambda / (2 dn_eff/dT), and a check that the length cancels exactly, even for a short heater whose heat
   spreads past its ends. A toy model in the (y, z) plane (y up, z along the waveguide) has the layers of the rib's
   stack (2 um BOX, 90 nm silicon slab, oxide to 2.3 um, a TiN layer 1.68 um above the silicon over |z| < L/2), the
   bottom of the BOX held at the heat-sink temperature and every other edge insulated. Integrating the heat equation
   along z turns it into the 1D (here) or 2D (in the chapter) equation for int dT dz with the whole power as source,
   so int dT(y_wg, z) dz = P * sum(dy / k) whatever L is. The slice picture, dT(z = 0) * L, falls short for short L.
2. The answer box: single-pole corners 1/(2 pi t63), and the reference link's heater budget with trenches or an
   undercut instead of plain TiN.
3. The pitfall box: a Mach-Zehnder whose second arm sits d um from the heated one warms by the crosstalk x(d) of
   Figure 19.4, so the differential phase needs P_pi / (1 - x).
"""
import json
import math
import os

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

HERE = os.path.dirname(os.path.abspath(__file__))
H = json.load(open(os.path.join(HERE, "ch18_heater.json")))
LAM = 1.55e-6
DNDT = H["dndT"]


def case(heater, config):
    return next(c for c in H["cases"] if c["heater"] == heater and c["config"] == config)


def xtalk(c, d_um):
    P = c["profile"]
    xp = np.linspace(*P["x"], P["n"])
    vp = np.array(P["v"])
    return float(np.interp(d_um, xp, vp / vp[0]))


# ------------------------------------------------------------------ 1. derivation
print("1. P_pi = lambda G' / (2 dn/dT), dn/dT = %.4g /K" % DNDT)
for c in H["cases"]:
    p = LAM * c["G_per_length"] / (2 * DNDT) * 1e3
    print(f"   {c['heater']:5s} {c['config']:8s}: G' {c['G_per_length']:.3f} W/(m K) -> P_pi {p:.2f} mW "
          f"(json {c['P_pi_mW']:.2f}); 10-90 % rise {(c['t90'] - c['t10']) * 1e6:.1f} us, t63 {c['t63'] * 1e6:.2f} us")
dTL = LAM / (2 * DNDT)
print(f"   dT * L for pi: {dTL * 1e3:.3f} K mm; over 300 um {dTL / 300e-6:.1f} K, over 1 mm {dTL / 1e-3:.2f} K")

# toy (y, z) model: finite volumes, harmonic-mean conductances
dy, dz = 0.01, 0.5                                     # um
y_edges = np.arange(-2.0, 2.3 + 1e-9, dy)
yc = 0.5 * (y_edges[:-1] + y_edges[1:])
k = np.full(yc.size, 1.38)                             # oxide, W/(m K)
k[(yc > 0.0) & (yc < 0.09)] = 148.0                    # silicon slab
heat_rows = (yc > 1.68) & (yc < 1.80)
k[heat_rows] = 28.0                                    # TiN (only where it is; oxide elsewhere along z)
Zdom = 400.0
z_edges = np.arange(-Zdom / 2, Zdom / 2 + 1e-9, dz)
zc = 0.5 * (z_edges[:-1] + z_edges[1:])
ny, nz = yc.size, zc.size
j_wg = int(np.argmin(np.abs(yc - 0.11)))
sumR = (2.0 / 1.38 + 0.09 / 148.0 + (yc[j_wg] - 0.09) / 1.38) * 1e-6     # int_{-2}^{y_wg} dy / k, m^2 K / W


def solve_toy(L_um):
    kk = np.repeat(k[:, None], nz, axis=1)
    inside = np.abs(zc) < L_um / 2
    kk[np.ix_(heat_rows, ~inside)] = 1.38               # the TiN layer exists only over the heater's length
    idx = np.arange(ny * nz).reshape(ny, nz)
    rows, cols, vals = [], [], []
    diag = np.zeros((ny, nz))
    gy = 2 / (1 / kk[1:, :] + 1 / kk[:-1, :]) * (dz / dy)        # conductance between vertical neighbours
    gz = 2 / (1 / kk[:, 1:] + 1 / kk[:, :-1]) * (dy / dz)        # between horizontal neighbours
    for g, a, b in ((gy, idx[1:, :], idx[:-1, :]), (gz, idx[:, 1:], idx[:, :-1])):
        rows += [a.ravel(), b.ravel()]; cols += [b.ravel(), a.ravel()]; vals += [-g.ravel(), -g.ravel()]
    diag[1:, :] += gy; diag[:-1, :] += gy; diag[:, 1:] += gz; diag[:, :-1] += gz
    diag[0, :] += 2 * kk[0, :] * dz / dy                          # bottom of the BOX held at 0 (half a cell away)
    rows.append(idx.ravel()); cols.append(idx.ravel()); vals.append(diag.ravel())
    A = coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(ny * nz,) * 2).tocsr()
    q = np.zeros((ny, nz))
    src = np.ix_(heat_rows, inside)
    q[src] = 1.0
    q *= 1.0 / q.sum()                                  # 1 W per metre of depth, in total
    T = spsolve(A, q.ravel()).reshape(ny, nz)           # finite volumes: (W per m depth) / (W/(m K)) -> K
    return T[j_wg, :]


print(f"   toy model: int dT dz / (P sum dy/k) for heaters of length L (exact answer 1; dz {dz} um, dy {dy} um)")
for L in (2.0, 5.0, 10.0, 30.0, 100.0, 300.0):
    Tw = solve_toy(L)
    integral = Tw.sum() * dz * 1e-6                     # K m, for 1 W per metre of depth
    print(f"   L {L:5.0f} um: integral ratio {integral / sumR:.4f}; slice picture dT(0) * L ratio "
          f"{Tw[np.argmin(np.abs(zc))] * L * 1e-6 / sumR:.4f}")

# ------------------------------------------------------------------ 2. answer box
plain, trench, under = case("metal", "plain"), case("metal", "trench"), case("metal", "undercut")
for c in (plain, under):
    fc = 1 / (2 * math.pi * c["t63"])
    print(f"2. {c['config']:8s}: single-pole corner 1/(2 pi t63) = {fc / 1e3:.2f} kHz; "
          f"a 20 kHz dither passes {1 / math.sqrt(1 + (20e3 / fc) ** 2):.2f} of its amplitude")
P_RING, N_RING, RATE = 20e-3, 8, 200e9                  # Worked Example 19.2
for c in (plain, trench, under):
    s = c["P_pi_mW"] / plain["P_pi_mW"]
    print(f"   heater budget, {c['config']:8s}: {N_RING * P_RING * s * 1e3:.0f} mW, {N_RING * P_RING * s / RATE * 1e12:.2f} pJ/bit")
prod = [c["P_pi_mW"] * (c["t90"] - c["t10"]) * 1e6 for c in H["cases"]]
print(f"   P_pi x rise over Table 19.1: {min(prod):.0f} to {max(prod):.0f} mW us")

# ------------------------------------------------------------------ 3. pitfall: the other arm of an MZI
for c in (plain, under, case("doped", "plain")):
    for d in (5.0, 10.0, 12.0):
        x = xtalk(c, d)
        print(f"3. {c['heater']} {c['config']:8s}, arms {d:4.1f} um apart: other arm {100 * x:.1f} % -> "
              f"differential P_pi {c['P_pi_mW'] / (1 - x):.1f} mW (x {1 / (1 - x):.2f})")
