"""Mode solves for Chapter 43 (nonlinear integrated photonics): NumPy and SciPy only, no femwell needed.

The solver is the full-vectorial Yee-grid finite-difference formulation of figsrc/ch33_fde.py and ch40_fde.py (E_x and
E_y unknowns, tangential E zero on the window's edges, permittivity averaged over each field point's cell from M x M
sub-samples: harmonic along the field, arithmetic across it). Two additions: each rectangle may carry a diagonal
permittivity (eps_x, eps_y, eps_z), for x-cut lithium niobate, and the transverse H is rebuilt from the curl of E so
that the power flow S_z = E_x H_y - E_y H_x is available on the cell centres.

    python -I -X utf8 figsrc/ch43_modes.py           ->  figsrc/ch43_modes.json   (all of it, about 5 min)
    python -I -X utf8 figsrc/ch43_modes.py si sin    ->  only those parts (si, sin, sweep, therm, tfln)

si    : the book's 500 x 220 nm silicon strip in oxide, TE0, 1450-1650 nm: n_eff, n_g, beta_2, A_eff (core-weighted)
sin   : a 1600 x 800 nm Si3N4 strip in oxide (a typical anomalous-dispersion comb guide), the same quantities
sweep : beta_2 at 1550 nm of 800 nm thick SiN strips of width 1.0-2.0 um
therm : dn_eff/dT of the SiN strip (dn/dT 2.5e-5 /K SiN, 1.0e-5 /K SiO2, Appendix B)
tfln  : an x-cut thin-film LiNbO3 ridge (600 nm film, 300 nm etch, 1.4 um top width, vertical walls, air above, oxide
        below): TE00 at 1550 and 775 nm, the quasi-phase-matching period, the SHG overlap area and its group indices

Effective area for the Kerr effect, from the power flow: A_eff = (int S_z dA)^2 / int_core S_z^2 dA, where the lower
integral runs over the nonlinear core only (the cladding's n2 is 20-200 times smaller); gamma = 2 pi n2 / (lambda A_eff).
"""
import json, os, sys, time
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sla

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "ch43_modes.json")
C0 = 299792458.0
T0 = time.time()


def log(*a):
    print(f"[{time.time() - T0:7.1f} s]", *a, flush=True)


# ---- Sellmeier fits of Appendix B (Table B.2); lambda in um
def n_si(l):
    l1 = 1.1071
    return np.sqrt(11.6858 + 0.939816 / l ** 2 + 0.00810461 * l1 ** 2 / (l ** 2 - l1 ** 2))


def sell(terms):
    return lambda l: np.sqrt(1 + sum(B * l ** 2 / (l ** 2 - C) for B, C in terms))


n_sio2 = sell([(0.6961663, 0.0684043 ** 2), (0.4079426, 0.1162414 ** 2), (0.8974794, 9.896161 ** 2)])
n_sin = sell([(3.0249, 0.1353406 ** 2), (40314, 1239.842 ** 2)])                       # Luke et al. 2015, LPCVD
n_lne = sell([(2.9804, 0.02047), (0.5981, 0.0666), (8.9543, 416.08)])                  # Zelmon et al. 1997, congruent
n_lno = sell([(2.6734, 0.01764), (1.2290, 0.05914), (12.614, 474.6)])


def as3(e):
    return e if isinstance(e, tuple) else (e, e, e)


def paint(X, Y, h, comp, shapes, eb, M):
    """Averaged permittivity seen by field component comp at points (X, Y): rectangles (x0, x1, y0, y1, eps) painted
    in order over the background eb; eps is a number or a tuple (eps_x, eps_y, eps_z)."""
    i = "xyz".index(comp)
    o = (np.arange(M) + 0.5) / M * h - h / 2
    xs = X[..., None, None] + o[None, None, None, :]
    ys = Y[..., None, None] + o[None, None, :, None]
    e = np.full(np.broadcast_shapes(xs.shape, ys.shape), as3(eb)[i], float)
    for x0, x1, y0, y1, ei in shapes:
        e = np.where((xs > x0) & (xs < x1) & (ys > y0) & (ys < y1), as3(ei)[i], e)
    if comp == "x":
        return np.mean(1 / np.mean(1 / e, axis=-1), axis=-1)
    if comp == "y":
        return np.mean(1 / np.mean(1 / e, axis=-2), axis=-1)
    return np.mean(e, axis=(-1, -2))


def solve(lam, shapes, eb, core, h=0.01, lx=2.4, ly=1.8, yc0=0.0, M=10, n_guess=2.5, kfind=6, fields=False):
    """Fundamental TE-like mode (E_x share > 0.5, highest n_eff) of a guide symmetric about x = 0. Only x >= 0 is
    solved: the window's left edge, where tangential E is zero, is then the mirror plane of a TE-like mode (E_x even,
    E_y and E_z odd), which halves the problem (this machine has little memory to spare). core: list of rectangles
    (x0, x1, y0, y1) of the nonlinear material. Returns n_eff, the E_x share, A_eff (core-weighted, um^2, for the
    whole guide), the core's share of int S_z^2 and of the power, and optionally the cell-centred E_x and S_z on x >= 0."""
    nx, ny = int(round(lx / 2 / h)), int(round(ly / h))
    xl = h * np.arange(nx + 1); yl = yc0 - ly / 2 + h * np.arange(ny + 1)
    xc, yc = (xl[:-1] + xl[1:]) / 2, (yl[:-1] + yl[1:]) / 2
    xn, yn = xl[1:-1], yl[1:-1]
    k = 2 * np.pi / lam
    dnc = lambda n: (sp.eye(n, n - 1, k=0) - sp.eye(n, n - 1, k=-1)) / h
    Dx, Dy = dnc(nx).tocsr(), dnc(ny).tocsr()
    Iy_c, Iy_n, Ix_c, Ix_n = sp.eye(ny), sp.eye(ny - 1), sp.eye(nx), sp.eye(nx - 1)
    VxEx = sp.kron(Iy_n, -Dx.T); VyEy = sp.kron(-Dy.T, Ix_n)
    UxPhi = sp.kron(Iy_n, Dx); UyPhi = sp.kron(Dy, Ix_n)
    UxEy = sp.kron(Iy_c, Dx); UyEx = sp.kron(Dy, Ix_c)
    VyPsi = sp.kron(-Dy.T, Ix_c); VxPsi = sp.kron(Iy_c, -Dx.T)
    Xx, Yx = np.meshgrid(xc, yn); Xy, Yy = np.meshgrid(xn, yc); Xz, Yz = np.meshgrid(xn, yn)
    ex = sp.diags(paint(Xx, Yx, h, "x", shapes, eb, M).ravel())
    ey = sp.diags(paint(Xy, Yy, h, "y", shapes, eb, M).ravel())
    ezi = sp.diags(1 / paint(Xz, Yz, h, "z", shapes, eb, M).ravel())
    Pxx = k ** 2 * ex + UxPhi @ ezi @ VxEx @ ex + VyPsi @ UyEx
    Pxy = UxPhi @ ezi @ VyEy @ ey - VyPsi @ UxEy
    Pyx = UyPhi @ ezi @ VxEx @ ex - VxPsi @ UyEx
    Pyy = k ** 2 * ey + UyPhi @ ezi @ VyEy @ ey + VxPsi @ UxEy
    P = sp.bmat([[Pxx, Pxy], [Pyx, Pyy]]).tocsc()
    nexn = Xx.size
    vals, vecs = sla.eigs(P, k=kfind, sigma=(k * n_guess) ** 2, which="LM")
    best = None
    for v, vec in zip(vals, vecs.T):
        fx = np.sum(np.abs(vec[:nexn]) ** 2) / np.sum(np.abs(vec) ** 2)
        if fx > 0.5 and (best is None or v.real > best[0].real):
            best = (v, vec, fx)
    v, vec, fx = best
    beta = np.sqrt(v.real)
    ph = np.exp(-1j * np.angle(vec[np.argmax(np.abs(vec[:nexn]))]))
    Ex, Ey = np.real(vec[:nexn] * ph), np.real(vec[nexn:] * ph)
    Phi = ezi @ (VxEx @ (ex @ Ex) + VyEy @ (ey @ Ey))         # = j beta E_z at the nodes (real here)
    Hy = beta * Ex - (UxPhi @ Phi) / beta                    # omega mu0 H_y at the E_x points
    Hx = (UyPhi @ Phi) / beta - beta * Ey                    # omega mu0 H_x at the E_y points
    Ex2, Hy2 = Ex.reshape(ny - 1, nx), Hy.reshape(ny - 1, nx)
    Ey2, Hx2 = Ey.reshape(ny, nx - 1), Hx.reshape(ny, nx - 1)
    padr = lambda A: np.vstack([np.zeros((1, A.shape[1])), A, np.zeros((1, A.shape[1]))])     # rows: E tangential = 0
    padc = lambda A: np.hstack([np.zeros((A.shape[0], 1)), A, np.zeros((A.shape[0], 1))])
    exc = 0.5 * (padr(Ex2)[:-1] + padr(Ex2)[1:]); hyc = 0.5 * (padr(Hy2)[:-1] + padr(Hy2)[1:])
    eyc = 0.5 * (padc(Ey2)[:, :-1] + padc(Ey2)[:, 1:]); hxc = 0.5 * (padc(Hx2)[:, :-1] + padc(Hx2)[:, 1:])
    Sz = exc * hyc - eyc * hxc                               # on the cell centres (ny, nx), arbitrary scale
    XC, YC = np.meshgrid(xc, yc)
    inc = np.zeros_like(Sz, bool)
    for x0, x1, y0, y1 in core:
        inc |= (XC > x0) & (XC < x1) & (YC > y0) & (YC < y1)
    tot = Sz.sum() * h * h
    d = {"n_eff": float(beta / k), "ex_fraction": float(fx),
         "A_eff_core_um2": float(2 * tot ** 2 / ((Sz[inc] ** 2).sum() * h * h)),       # x2: both halves
         "A_eff_all_um2": float(2 * tot ** 2 / ((Sz ** 2).sum() * h * h)),
         "core_share_Sz2": float((Sz[inc] ** 2).sum() / (Sz ** 2).sum()),
         "core_power_fraction": float(Sz[inc].sum() / Sz.sum())}
    if fields:
        d.update({"x": xc, "y": yc, "Sz": Sz / Sz.max(), "Ex": exc / np.abs(exc).max(), "h": h})
    return d


def disp(lams, ns):
    """n_g, beta_2 (ps^2/km) and D (ps/(nm km)) at 1.55 um from n_eff(lambda) by a polynomial fit (lambda in um)."""
    lams, ns = np.asarray(lams), np.asarray(ns)
    c = np.polyfit(lams - 1.55, ns, min(6, len(lams) - 2))
    n0 = np.polyval(c, 0); n1 = np.polyval(np.polyder(c), 0); n2 = np.polyval(np.polyder(c, 2), 0)
    lam = 1.55e-6
    beta2 = lam ** 3 / (2 * np.pi * C0 ** 2) * n2 * 1e12                 # n2 per um^2 -> per m^2: x1e12
    D = -lam / C0 * n2 * 1e12                                             # s/m^2
    return {"n_eff": float(n0), "n_g": float(n0 - 1.55 * n1), "beta2_ps2_per_km": float(beta2 * 1e27),
            "D_ps_per_nm_km": float(D * 1e6), "fit": c.tolist()}


def strip_shapes(W, t, core_n, lam, yoff=0.003):
    """A strip of width W and thickness t, centred, in oxide (slightly off the grid lines)."""
    return [(-W / 2, W / 2, -t / 2 + yoff, t / 2 + yoff, core_n(lam) ** 2)], n_sio2(lam) ** 2, [(-W / 2, W / 2, -t / 2 + yoff, t / 2 + yoff)]


LAMS = [1.45, 1.50, 1.525, 1.55, 1.575, 1.60, 1.65]


def run_guide(name, W, t, core_n, h, lx, ly, n_guess):
    rows = []
    for lam in LAMS:
        sh, eb, core = strip_shapes(W, t, core_n, lam)
        r = solve(lam, sh, eb, core, h=h, lx=lx, ly=ly, n_guess=n_guess, fields=(lam == 1.55))
        rows.append(r)
        log(f"{name} {lam:.3f} um: n_eff {r['n_eff']:.5f}  A_eff(core) {r['A_eff_core_um2']:.4f} um2  "
            f"A_eff(all) {r['A_eff_all_um2']:.4f}  core share of S^2 {r['core_share_Sz2']:.3f}  Ex {r['ex_fraction']:.3f}")
    d = disp(LAMS, [r["n_eff"] for r in rows])
    r0 = rows[LAMS.index(1.55)]
    out = {"W": W, "t": t, "h": h, "window": [lx, ly], "lams": LAMS, "n_effs": [r["n_eff"] for r in rows], **d,
           "A_eff_core_um2": r0["A_eff_core_um2"], "A_eff_all_um2": r0["A_eff_all_um2"],
           "core_share_Sz2": r0["core_share_Sz2"], "core_power_fraction": r0["core_power_fraction"],
           "A_eff_core_vs_lam": [r["A_eff_core_um2"] for r in rows]}
    # a coarser copy of the 1550 nm power flow for the figure
    st = max(1, int(round(0.02 / h)))
    out["field"] = {"x": r0["x"][::st].tolist(), "y": r0["y"][::st].tolist(), "Sz": np.round(r0["Sz"][::st, ::st], 4).tolist()}
    log(f"{name}: n_g {d['n_g']:.4f}, beta_2 {d['beta2_ps2_per_km']:.1f} ps^2/km, D {d['D_ps_per_nm_km']:.0f} ps/(nm km)")
    return out


def run_si():
    return run_guide("Si 500x220", 0.50, 0.22, n_si, 0.01, 2.4, 1.8, 3.0)


def run_sin():
    return run_guide("SiN 1600x800", 1.60, 0.80, n_sin, 0.02, 4.4, 3.2, 2.0)


def run_sweep():
    out = {"t": 0.80, "widths": [], "beta2": [], "n_g": [], "A_eff_core": []}
    lams = [1.50, 1.525, 1.55, 1.575, 1.60]
    for W in [1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.4]:
        ns, A = [], None
        for lam in lams:
            sh, eb, core = strip_shapes(W, 0.80, n_sin, lam)
            r = solve(lam, sh, eb, core, h=0.02, lx=W + 2.8, ly=3.2, n_guess=2.0)
            ns.append(r["n_eff"])
            if lam == 1.55:
                A = r["A_eff_core_um2"]
        d = disp(lams, ns)
        out["widths"].append(W); out["beta2"].append(d["beta2_ps2_per_km"]); out["n_g"].append(d["n_g"]); out["A_eff_core"].append(A)
        log(f"SiN W {W:.1f} x 0.8 um: n_g {d['n_g']:.4f}, beta_2 {d['beta2_ps2_per_km']:.1f} ps^2/km, A_eff {A:.3f} um2")
    return out


def run_therm():
    """dn_eff/dT of the SiN strip from solves at T and T + 10 K (dn/dT of Appendix B, Table B.3)."""
    lam, W, t, dT = 1.55, 1.60, 0.80, 10.0
    res = []
    for d in (0.0, dT):
        nc, nb = n_sin(lam) + 2.5e-5 * d, n_sio2(lam) + 1.0e-5 * d
        sh = [(-W / 2, W / 2, -t / 2 + 0.003, t / 2 + 0.003, nc ** 2)]
        res.append(solve(lam, sh, nb ** 2, [(-W / 2, W / 2, -t / 2, t / 2)], h=0.02, lx=4.4, ly=3.2, n_guess=2.0)["n_eff"])
    dn = (res[1] - res[0]) / dT
    log(f"SiN 1600x800: dn_eff/dT {dn:.3e} /K")
    return {"dneff_dT": dn}


def tfln_shapes(lam, film=0.60, etch=0.30, w=1.40):
    """x-cut LN: crystal z along x, so TE (E_x) sees n_e and E_y, E_z see n_o. Oxide below y = 0, air above."""
    eps_ln = (n_lne(lam) ** 2, n_lno(lam) ** 2, n_lno(lam) ** 2)
    slab = film - etch
    sh = [(-50, 50, -50, 0.0, n_sio2(lam) ** 2), (-50, 50, 0.0, slab, eps_ln), (-w / 2, w / 2, slab, film, eps_ln)]
    core = [(-50, 50, 0.0, slab), (-w / 2, w / 2, slab, film)]
    return sh, 1.0, core


def run_tfln():
    """TE00 at 1550 and 775 nm (and +-10 nm for group indices); the QPM period and the SHG overlap area."""
    h, lx, ly, yc0 = 0.015, 5.0, 3.0, 0.3
    res = {}
    for lam in [1.54, 1.55, 1.56, 0.77, 0.775, 0.78]:
        sh, eb, core = tfln_shapes(lam)
        r = solve(lam, sh, eb, core, h=h, lx=lx, ly=ly, yc0=yc0, n_guess=n_lne(lam), kfind=10, fields=True)
        res[lam] = r
        log(f"TFLN {lam*1000:.0f} nm: n_eff {r['n_eff']:.5f} (Ex share {r['ex_fraction']:.3f}), LN power share {r['core_power_fraction']:.3f}")
    nw, n2w = res[1.55]["n_eff"], res[0.775]["n_eff"]
    ngw = nw - 1.55 * (res[1.56]["n_eff"] - res[1.54]["n_eff"]) / 0.02
    ng2w = n2w - 0.775 * (res[0.78]["n_eff"] - res[0.77]["n_eff"]) / 0.01
    period = 1.55 / (2 * (n2w - nw))
    # overlap area for SHG with the dominant E_x: A = (int E1^2)^2 int E2^2 / |int_LN E1^2 E2|^2
    E1, E2 = res[1.55]["Ex"], res[0.775]["Ex"]
    x, y = res[1.55]["x"], res[1.55]["y"]
    XC, YC = np.meshgrid(x, y)
    inln = ((YC > 0) & (YC < 0.30)) | ((np.abs(XC) < 0.70) & (YC >= 0.30) & (YC < 0.60))
    A_ov = 2 * (np.sum(E1 ** 2) * h * h) ** 2 * np.sum(E2 ** 2) * h * h / (np.sum((E1 ** 2 * E2)[inln]) * h * h) ** 2   # x2: both halves
    out = {"film": 0.60, "etch": 0.30, "w_top": 1.40, "h": h, "n_w": nw, "n_2w": n2w, "ng_w": ngw, "ng_2w": ng2w,
           "period_um": period, "A_ov_um2": float(A_ov), "ne_1550": float(n_lne(1.55)), "ne_775": float(n_lne(0.775)),
           "n_eff_all": {str(k): v["n_eff"] for k, v in res.items()},
           "bulk_period_um": float(1.55 / (2 * (n_lne(0.775) - n_lne(1.55))))}
    st = 2
    for key, lam in (("field_w", 1.55), ("field_2w", 0.775)):
        out[key] = {"x": res[lam]["x"][::st].tolist(), "y": res[lam]["y"][::st].tolist(), "Sz": np.round(res[lam]["Sz"][::st, ::st], 4).tolist()}
    log(f"TFLN: n_w {nw:.4f}, n_2w {n2w:.4f}, n_g {ngw:.4f} / {ng2w:.4f}, period {period:.3f} um (bulk {out['bulk_period_um']:.2f}), A_ov {A_ov:.3f} um2")
    return out


if __name__ == "__main__":
    data = json.load(open(OUT)) if os.path.exists(OUT) else {}
    parts = {"si": run_si, "sin": run_sin, "sweep": run_sweep, "therm": run_therm, "tfln": run_tfln}
    for what in sys.argv[1:] or list(parts):
        data[what] = parts[what]()
        json.dump(data, open(OUT, "w"), indent=0)
        log("wrote", OUT)
