"""Sensitivities of waveguides to fabrication errors, with femwell; writes figsrc/ch38_sims.json for Chapter 38.

    python -I -X utf8 figsrc/ch38_sims.py          (a few minutes)

For each guide (TE0 at 1550 nm, oxide all round): n_eff, n_g, and central differences of n_eff in the width W,
the silicon (or nitride) thickness t, the etch depth of a rib, and the sidewall angle of a strip, the last at a fixed
bottom width and at a fixed width at mid-height.
"""
import json, os, time
from collections import OrderedDict
import numpy as np
from shapely.geometry import box, Polygon
from skfem import Basis, ElementTriP0
from skfem.io.meshio import from_meshio
from femwell.maxwell.waveguide import compute_modes
from femwell.mesh import mesh_from_OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
RES = 0.012          # element size in and near the core (µm); Chapter 31 found sensitivities settle below ~0.045


def n_si(l):
    l1 = 1.1071
    return np.sqrt(11.6858 + 0.939816 / l**2 + 0.00810461 * l1**2 / (l**2 - l1**2))


def n_sio2(l):
    return np.sqrt(1 + 0.6961663 * l**2 / (l**2 - 0.0684043**2) + 0.4079426 * l**2 / (l**2 - 0.1162414**2)
                   + 0.8974794 * l**2 / (l**2 - 9.896161**2))


def n_sin(l):        # K. Luke et al. (2015), LPCVD Si3N4, as in figsrc/part1_figs.py
    return np.sqrt(1 + 3.0249 * l**2 / (l**2 - 0.1353406**2) + 40314 * l**2 / (l**2 - 1239.842**2))


def te0(W, t, lam=1.55, slab=0.0, angle=90.0, fix="bottom", mat="si"):
    """n_eff of the TE0 mode. angle: sidewall angle from the horizontal (90 = vertical); fix: which width W is,
    the bottom one or the one at mid-height."""
    c = 1.0 / np.tan(np.radians(angle))          # horizontal run of a sidewall per unit height
    wb = W if fix == "bottom" else W + t * c      # bottom width
    wt = wb - 2 * t * c
    core = Polygon([(-wb / 2, 0), (wb / 2, 0), (wt / 2, t), (-wt / 2, t)])
    polys = OrderedDict(core=core)
    if slab > 0:
        polys["slab"] = box(-3, 0, 3, slab)
    polys["clad"] = box(-3.5, -2.0, 3.5, 2.0)
    res = dict(core={"resolution": RES, "distance": 0.5})
    if slab > 0:
        res["slab"] = {"resolution": 0.03, "distance": 0.4}
    mesh = from_meshio(mesh_from_OrderedDict(polys, res, default_resolution_max=0.25))
    b0 = Basis(mesh, ElementTriP0())
    eps = b0.zeros() + n_sio2(lam) ** 2
    nc = n_si(lam) if mat == "si" else n_sin(lam)
    eps[b0.get_dofs(elements="core")] = nc ** 2
    if slab > 0:
        eps[b0.get_dofs(elements="slab")] = nc ** 2
    ms = compute_modes(b0, eps, wavelength=lam, num_modes=4, order=2)
    te = [float(np.real(m.n_eff)) for m in ms if m.te_fraction > 0.5]
    return max(te)


def group(f, lam=1.55, d=0.01):
    n0, n1, n2 = f(lam - d), f(lam), f(lam + d)
    return n1, n1 - lam * (n2 - n0) / (2 * d)


def deriv(f, x, h):
    return (f(x + h) - f(x - h)) / (2 * h)


out = {"lam": 1.55, "res": RES, "guides": {}}
t0 = time.time()

def guide(name, W, t, slab=0.0, mat="si", h=0.005, etch=False, angle=False):
    g = {"W": W, "t": t, "slab": slab, "mat": mat}
    g["neff"], g["ng"] = group(lambda l: te0(W, t, l, slab=slab, mat=mat))
    g["dW"] = deriv(lambda w: te0(w, t, slab=slab, mat=mat), W, h) / 1000          # per nm
    if slab > 0:     # a thicker film with the same etch depth: the slab thickens too
        g["dt"] = deriv(lambda tt: te0(W, tt, slab=slab + (tt - t), mat=mat), t, h) / 1000
        g["de"] = deriv(lambda e: te0(W, t, slab=t - e, mat=mat), t - slab, h) / 1000   # per nm of etch depth
    else:
        g["dt"] = deriv(lambda tt: te0(W, tt, mat=mat), t, h) / 1000
    if angle:
        g["angles"] = [90, 87, 84]
        g["n_bottom"] = [te0(W, t, angle=a, fix="bottom", mat=mat) for a in g["angles"]]
        g["n_mid"] = [te0(W, t, angle=a, fix="mid", mat=mat) for a in g["angles"]]
    lam = 1.55
    g["shift_W"] = lam * 1000 * g["dW"] / g["ng"]     # nm of resonance per nm of width
    g["shift_t"] = lam * 1000 * g["dt"] / g["ng"]
    if "de" in g:
        g["shift_e"] = lam * 1000 * g["de"] / g["ng"]
    out["guides"][name] = g
    print(f"{name}: n_eff {g['neff']:.5f}, n_g {g['ng']:.4f}, dn/dW {g['dW']:.3e}/nm, dn/dt {g['dt']:.3e}/nm"
          + (f", dn/de {g['de']:.3e}/nm" if 'de' in g else "")
          + f"; ring {g['shift_W']:.3f} / {g['shift_t']:.3f} nm/nm  ({time.time() - t0:.0f} s)", flush=True)
    if angle:
        print("   angles", g["angles"], "bottom fixed", [round(x, 5) for x in g["n_bottom"]], "mid fixed", [round(x, 5) for x in g["n_mid"]], flush=True)


guide("strip500", 0.50, 0.22, angle=True)
guide("strip1000", 1.00, 0.22)
guide("rib500", 0.50, 0.22, slab=0.09)
guide("sin1200", 1.20, 0.40, mat="sin", h=0.01)
json.dump(out, open(os.path.join(HERE, "ch38_sims.json"), "w"), indent=1)
print("done", round(time.time() - t0), "s")
