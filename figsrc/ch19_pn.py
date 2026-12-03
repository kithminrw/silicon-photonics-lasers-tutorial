"""Lateral PN phase shifter in a 500 x 220 nm rib (90 nm slab) at 1550 nm (Chapter 19).
1. femwell TE0 mode of the rib; 2. its sensitivity to the silicon index, element by element:
   w_e = d n_eff / d n_Si(e), the first-order perturbation integrand (as in Mode.calculate_pertubated_neff)
   integrated over each silicon triangle;
3. the Soref-Bennett phase shift, loss and V_pi L against bias for a few dopings (abrupt junction, depletion
   approximation). Each region's index change is applied to the fraction of every triangle that lies inside it:
   the x-coordinate over a triangle has a triangular distribution, so the fraction left of any x is exact and
   moves smoothly with the depletion edges (no binning of element centroids);
4. a check against direct solves with a doped, partly depleted junction;
5. w(x), the weights per um of width in 20 nm bins (each triangle split exactly between bins), for the
   figures and the demo.
Run: .venv/bin/python figsrc/ch19_pn.py   ->  figsrc/ch19_pn.json
"""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # femwell_modes, also under python -I
from collections import OrderedDict
import numpy as np
import scipy.constants as sc
from shapely.geometry import box
from skfem import Basis, ElementTriP0, Functional
from skfem.helpers import dot
from skfem.io.meshio import from_meshio
from femwell.maxwell.waveguide import compute_modes
from femwell.mesh import mesh_from_OrderedDict
from femwell_modes import n_si, n_sio2

LAM, W, T, SLAB = 1.55, 0.5, 0.22, 0.09
Q, EPS0, KT, NI = 1.602e-19, 8.854e-12, 0.02585, 1.0e10


def rib():
    P = OrderedDict(core=box(-W / 2, 0, W / 2, T), slab=box(-3, 0, 3, SLAB), clad=box(-3.5, -2.0, 3.5, 2.0))
    res = {"core": {"resolution": 0.015, "distance": 0.6}, "slab": {"resolution": 0.02, "distance": 0.4}}
    mesh = from_meshio(mesh_from_OrderedDict(P, res, default_resolution_max=0.25))
    b0 = Basis(mesh, ElementTriP0())
    si = np.concatenate([b0.get_dofs(elements="core"), b0.get_dofs(elements="slab")])
    return mesh, b0, si


def solve(b0, eps):
    ms = compute_modes(b0, eps, wavelength=LAM, num_modes=2, order=2)
    return [m for m in ms if m.te_fraction > 0.5][0]


def soref(N, P):   # 1550 nm, cm^-3 -> (delta n, delta alpha in 1/cm)
    return -(8.8e-22 * N + 8.5e-18 * P ** 0.8), 8.5e-18 * N + 6.0e-18 * P


def cplx(N, P):    # complex index change; alpha 1/cm -> 1/m, kappa = lambda alpha / (4 pi)
    d_n, d_a = soref(N, P)
    return d_n + 1j * d_a * 100 * LAM * 1e-6 / (4 * np.pi)


def depletion(Na, Nd, V):   # reverse bias V > 0; returns (xp, xn) in um
    vbi = KT * np.log(Na * Nd / NI ** 2)
    na, nd = Na * 1e6, Nd * 1e6
    Wd = np.sqrt(2 * 11.7 * EPS0 * (vbi + V) * (na + nd) / (Q * na * nd))
    return 1e6 * Wd * nd / (na + nd), 1e6 * Wd * na / (na + nd), vbi


def element_weights(m, nS):
    """d n_eff / d n_Si for each element: Mode.calculate_pertubated_neff's integrand (eps0 c / 2) |E|^2 delta_eps,
    with delta_eps = 2 n_Si delta n, integrated element by element."""
    @Functional(dtype=complex)
    def e2(w):
        return dot(np.conj(w["E"][0]), w["E"][0]) + np.conj(w["E"][1]) * w["E"][1]
    return np.real(e2.elemental(m.basis, E=m.basis.interpolate(m.E))) * sc.epsilon_0 * sc.speed_of_light * 0.5 * 2 * nS


def x_cdf(mesh, elems):
    """F(s): the fraction of each triangle's area at x < s (a triangular distribution between its vertices' x)."""
    x1, x2, x3 = np.sort(mesh.p[0, mesh.t[:, elems]], axis=0)
    d31, d21, d32 = np.maximum(x3 - x1, 1e-15), np.maximum(x2 - x1, 1e-15), np.maximum(x3 - x2, 1e-15)
    def F(s):
        lo = (s - x1) ** 2 / (d31 * d21)
        hi = 1 - (x3 - s) ** 2 / (d31 * d32)
        return np.where(s <= x1, 0.0, np.where(s >= x3, 1.0, np.where(s <= x2, lo, hi)))
    return F


def regions(Na, Nd, V, xj=0.0, contact=1.2, Nc=1e20):
    """(lo, hi, complex delta n) for the four doped regions of the lateral junction; the depleted gap is undoped."""
    xp, xn, _ = depletion(Na, Nd, V)
    return [(-9.0, -contact, cplx(0, Nc)), (-contact, xj - xp, cplx(0, Na)),
            (xj + xn, contact, cplx(Nd, 0)), (contact, 9.0, cplx(Nc, 0))]


if __name__ == "__main__":
    mesh, b0, si = rib()
    nS, nO = n_si(LAM), n_sio2(LAM)
    eps = b0.zeros() + nO ** 2; eps[si] = nS ** 2
    m = solve(b0, eps)
    neff0 = float(np.real(m.n_eff)); print("rib TE0 n_eff", neff0)
    we = element_weights(m, nS)[si]                       # silicon elements only
    F = x_cdf(mesh, si)
    frac = lambda lo, hi: F(max(lo, hi)) - F(lo)          # fraction of each triangle inside [lo, hi]
    print("sum of element weights (= d n_eff / d n_Si for all silicon):", float(we.sum()))
    # the element weights reproduce femwell's own perturbation for a strip of silicon
    sel = si[np.abs(mesh.p[0, mesh.t[:, si]].mean(axis=0)) < 0.1]
    de = b0.zeros(); de[sel] = 2 * nS * 1e-4
    print("strip |x| < 0.1 (centroids): calculate_pertubated_neff", float(np.real(m.calculate_pertubated_neff(de) - m.n_eff)) / 1e-4,
          " element weights", float(element_weights(m, nS)[sel].sum()))

    def dneff_weights(Na, Nd, V, **kw):
        """first-order complex delta n_eff: sum over triangles of w_e x (area fraction in each region) x delta n."""
        return complex(sum(np.sum(we * frac(lo, hi)) * dn for lo, hi, dn in regions(Na, Nd, V, **kw)))

    def direct(Na, Nd, V):
        """direct solve with the junction's index change (no contacts, real part), area-weighted per triangle"""
        e = eps.copy()
        for lo, hi, dn in regions(Na, Nd, V, Nc=0):
            e[si] += frac(lo, hi) * ((nS + dn.real) ** 2 - nS ** 2)
        return float(np.real(solve(b0, e).n_eff)) - neff0
    checks, dir_ = [], {}
    for N, V in ((5e17, 0.0), (5e17, 2.0), (2e17, 0.0), (2e17, 2.0)):
        dd, dw = direct(N, N, V), dneff_weights(N, N, V, Nc=0).real
        dir_[N, V] = dd
        checks.append(dict(N=N, V=V, direct=dd, weights=dw))
        print(f"check {N:.0e}, {V} V: direct {dd:.4e}  weights {dw:.4e}  ({100*(dw/dd-1):+.2f} %)")
    for N in (5e17, 2e17):
        dd = dir_[N, 2.0] - dir_[N, 0.0]; dw = (dneff_weights(N, N, 2.0, Nc=0) - dneff_weights(N, N, 0.0, Nc=0)).real
        print(f"check {N:.0e}, 0 -> 2 V change: direct {dd:.4e}  weights {dw:.4e}  ({100*(dw/dd-1):+.2f} %)")

    # w(x) in 20 nm bins, each triangle split exactly between the bins it spans
    edges = np.linspace(-2.0, 2.0, 201); centres = 0.5 * (edges[1:] + edges[:-1])
    wts = np.array([np.sum(we * frac(a, b)) / (b - a) for a, b in zip(edges[:-1], edges[1:])])
    print("integral of w over x:", float(np.sum(wts) * 0.02))

    out = dict(lam=LAM, neff=neff0, x=[round(float(c), 3) for c in centres], w=[round(float(v), 5) for v in wts],
               checks=checks, cases=[])
    for N in (2e17, 5e17, 1e18):
        d0 = dneff_weights(N, N, 0.0)
        rows = []
        for V in (0.5, 1, 2, 3, 4):
            dv = dneff_weights(N, N, V) - d0
            vpil = LAM * 1e-4 / (2 * dv.real) * V            # V cm  (lambda in cm)
            rows.append(dict(V=V, dneff=dv.real, VpiL_Vcm=vpil))
        a0 = 4 * np.pi * d0.imag / (LAM * 1e-6) / 100 * 4.343   # dB/cm
        xp, xn, vbi = depletion(N, N, 0)
        out["cases"].append(dict(N=N, vbi=vbi, W0_nm=1000 * (xp + xn), loss_dB_cm=a0, rows=rows))
        print(f"N = {N:.0e}: Vbi {vbi:.3f} V, W0 {1000*(xp+xn):.0f} nm, loss {a0:.2f} dB/cm; "
              + "  ".join(f"{r['V']} V: dn {r['dneff']:.3e}, VpiL {r['VpiL_Vcm']:.3f}" for r in rows))
    json.dump(out, open(os.path.join(os.path.dirname(__file__), "ch19_pn.json"), "w"))
