"""Full-vectorial finite-difference mode solves for Chapters 37 and 40 (no femwell needed: NumPy and SciPy only).

The solver is the Yee-grid formulation of figsrc/ch33_fde.py (E_x and E_y unknowns, tangential E zero on the window's
edges), generalised to any stack of rectangles painted over a background, with the permittivity of each field point
averaged over its cell from M x M samples (harmonic along the field, arithmetic across it; arithmetic for E_z) and the
Sellmeier indices of figsrc/femwell_modes.py, so that the group index includes the material dispersion as femwell's does.

    python -I -X utf8 figsrc/ch40_fde.py sens       ->  ch40_fde.json["sens"]     (Chapter 40: n_eff, n_g against W and t)
    python -I -X utf8 figsrc/ch40_fde.py coupler    ->  ch40_fde.json["coupler"]  (Chapter 37: a void in a coupler gap)
    python -I -X utf8 figsrc/ch40_fde.py overlap    ->  ch40_fde.json["overlap"]  (Chapter 37: a stitching offset)

sens: the 500 x 220 nm strip at 1545/1550/1555 nm for W = 490/500/510 nm and t = 215/220/225 nm, on a 10 nm grid with
20 x 20 sub-samples (0.5 nm), n_g = n_eff - lambda dn_eff/dlambda. The derivatives are checked against femwell's
(Table 38.2: dn_eff/dW 1.58e-3, dn_eff/dt 3.71e-3 per nm, n_g 4.184) and against the femwell width sweep of Chapter 6
(ch06_sweep.json) for dn_g/dW before dn_g/dt, which no femwell run in the book gives, is used.
"""
import json, os, sys, time
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sla

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "ch40_fde.json")
T0 = time.time()


def n_si(l):        # um; the Sellmeier of femwell_modes.py
    l1 = 1.1071
    return np.sqrt(11.6858 + 0.939816 / l ** 2 + 0.00810461 * l1 ** 2 / (l ** 2 - l1 ** 2))


def n_sio2(l):
    return np.sqrt(1 + 0.6961663 * l ** 2 / (l ** 2 - 0.0684043 ** 2) + 0.4079426 * l ** 2 / (l ** 2 - 0.1162414 ** 2)
                   + 0.8974794 * l ** 2 / (l ** 2 - 9.896161 ** 2))


def log(*a):
    print(f"[{time.time() - T0:7.1f} s]", *a, flush=True)


def paint(X, Y, h, comp, shapes, eb, M):
    """Averaged permittivity at points (X, Y) for rectangles (x0, x1, y0, y1, eps) painted in order over eps eb."""
    o = (np.arange(M) + 0.5) / M * h - h / 2
    xs = X[..., None, None] + o[None, None, None, :]
    ys = Y[..., None, None] + o[None, None, :, None]
    e = np.full(np.broadcast_shapes(xs.shape, ys.shape), eb, float)
    for x0, x1, y0, y1, ei in shapes:
        e = np.where((xs > x0) & (xs < x1) & (ys > y0) & (ys < y1), ei, e)
    if comp == "x":
        return np.mean(1 / np.mean(1 / e, axis=-1), axis=-1)
    if comp == "y":
        return np.mean(1 / np.mean(1 / e, axis=-2), axis=-1)
    return np.mean(e, axis=(-1, -2))


def solve(lam, shapes, eb, h=0.01, lx=2.4, ly=1.8, M=20, n_guess=2.5, nmodes=1, kfind=4, fields=False):
    """TE-like modes (E_x share > 0.5) with the highest n_eff; returns a list of dicts sorted by n_eff."""
    nx, ny = int(round(lx / h)), int(round(ly / h))
    xl = -lx / 2 + h * np.arange(nx + 1); yl = -ly / 2 + h * np.arange(ny + 1)
    xc, yc = (xl[:-1] + xl[1:]) / 2, (yl[:-1] + yl[1:]) / 2
    xn, yn = xl[1:-1], yl[1:-1]
    k = 2 * np.pi / lam
    dnc = lambda n: (sp.eye(n, n - 1, k=0) - sp.eye(n, n - 1, k=-1)) / h
    Dx, Dy = dnc(nx).tocsr(), dnc(ny).tocsr()
    Ix_c, Ix_n, Iy_c, Iy_n = sp.eye(nx), sp.eye(nx - 1), sp.eye(ny), sp.eye(ny - 1)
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
    out = []
    for v, vec in zip(vals, vecs.T):
        fx = np.sum(np.abs(vec[:nexn]) ** 2) / np.sum(np.abs(vec) ** 2)
        if fx > 0.5:
            d = {"n_eff": float(np.sqrt(v.real) / k), "ex_fraction": float(fx)}
            if fields:
                ph = np.exp(-1j * np.angle(vec[np.argmax(np.abs(vec[:nexn]))]))
                Ex, Ey = vec[:nexn] * ph, vec[nexn:] * ph
                beta = np.sqrt(v.real)
                Phi = ezi @ (VxEx @ (ex @ Ex) + VyEy @ (ey @ Ey))          # = j beta E_z, at the nodes
                Hy = beta * Ex - (UxPhi @ Phi) / beta                        # = omega mu0 H_y, at the E_x points
                d["Ex"] = np.real(Ex).reshape(Xx.shape); d["Hy"] = np.real(Hy).reshape(Xx.shape)
                d["x"] = xc; d["y"] = yn
            out.append(d)
    out.sort(key=lambda d: -d["n_eff"])
    return out[:nmodes]


def strip(W, t):
    return [(-W / 2, W / 2, 0.0, t, None)]


def with_eps(shapes, lam):
    es, eo = n_si(lam) ** 2, n_sio2(lam) ** 2
    return [(a, b, c, d, es if e is None else e) for a, b, c, d, e in shapes], eo


def run_sens():
    lams = [1.545, 1.550, 1.555]
    geo = {"nominal": (0.50, 0.22), "W-": (0.49, 0.22), "W+": (0.51, 0.22), "t-": (0.50, 0.215), "t+": (0.50, 0.225)}
    res = {}
    for name, (W, t) in geo.items():
        ns = []
        for lam in lams:
            sh, eo = with_eps([(-W / 2, W / 2, -t / 2 + 0.003, t / 2 + 0.003, None)], lam)   # centred, off the grid lines
            r = solve(lam, sh, eo)[0]
            ns.append(r["n_eff"])
        ng = ns[1] - 1.550 * (ns[2] - ns[0]) / (lams[2] - lams[0])
        res[name] = {"W": W, "t": t, "neff": ns, "n_eff": ns[1], "n_g": ng}
        log(f"{name}: W {W*1000:.0f} t {t*1000:.0f} nm: n_eff {ns[1]:.5f}, n_g {ng:.4f}")
    d = lambda q, a, b, step: (res[b][q] - res[a][q]) / step
    sens = {"dneff_dW": d("n_eff", "W-", "W+", 20.0), "dneff_dt": d("n_eff", "t-", "t+", 10.0),
            "dng_dW": d("n_g", "W-", "W+", 20.0), "dng_dt": d("n_g", "t-", "t+", 10.0)}
    # check against the femwell width sweep of Chapter 6 (n_g of TE0 at 1550 nm against width)
    sw = json.load(open(os.path.join(HERE, "ch06_sweep.json")))
    w = np.array(sw["widths"]); g = np.array(sw["ng_te1550"])
    i = int(np.argmin(abs(w - 0.5)))
    c = np.polyfit(w[i - 2:i + 3], g[i - 2:i + 3], 2)
    sens["femwell_dng_dW_ch06"] = float(np.polyval(np.polyder(c), 0.5) / 1000)
    sens["femwell_ng_ch06"] = float(np.polyval(c, 0.5))
    sens["femwell_table38_2"] = {"dneff_dW": 1.58e-3, "dneff_dt": 3.71e-3, "n_eff": 2.4458, "n_g": 4.184}
    log("sensitivities:", json.dumps(sens))
    return {"lams": lams, "h": 0.01, "M": 20, "window": [2.4, 1.8], "runs": res, "sens": sens}


def run_coupler():
    """Two 500 x 220 nm strips 200 nm apart; the gap filled with oxide, or with an air void: the whole gap, or a
    keyhole 100 nm wide and 150 nm tall centred in it. Even/odd supermodes give L_x = lambda / (2 (n_e - n_o))."""
    lam = 1.55; W, t, g = 0.50, 0.22, 0.20
    y0 = -t / 2 + 0.003
    base = [(-g / 2 - W, -g / 2, y0, y0 + t, None), (g / 2, g / 2 + W, y0, y0 + t, None)]
    cases = {"oxide": [], "void_full": [(-g / 2, g / 2, y0, y0 + t, 1.0)],
             "void_keyhole": [(-0.05, 0.05, y0 + 0.035, y0 + 0.185, 1.0)],
             "void_top": [(-0.05, 0.05, y0 + 0.11, y0 + t + 0.06, 1.0)]}
    out = {}
    for name, extra in cases.items():
        sh, eo = with_eps(base + extra, lam)
        m = solve(lam, sh, eo, lx=3.2, ly=1.8, n_guess=2.47, nmodes=2, kfind=6)
        ne, no = m[0]["n_eff"], m[1]["n_eff"]
        out[name] = {"n_even": ne, "n_odd": no, "Lx_um": lam / (2 * (ne - no))}
        log(f"coupler {name}: n_e {ne:.5f}, n_o {no:.5f}, L_x {out[name]['Lx_um']:.2f} um")
    for name in cases:
        out[name]["Lx_change_pct"] = 100 * (out[name]["Lx_um"] / out["oxide"]["Lx_um"] - 1)
    return out


def run_overlap():
    """Power coupling between the strip's mode and the same mode shifted sideways by a stitching offset, from the
    reciprocal overlap (int E1 x H2)(int E2 x H1) / ((int E1 x H1)(int E2 x H2)) with the dominant components E_x and
    H_y (H_y from the curl of the solved E, continuous across the side walls). Grid 5 nm, so shifts are whole cells.
    (A scalar overlap of E_x alone overstates the loss several-fold, because E_x jumps at the walls.)"""
    lam = 1.55
    sh, eo = with_eps([(-0.25, 0.25, -0.107, 0.113, None)], lam)
    m = solve(lam, sh, eo, h=0.005, lx=2.0, ly=1.4, M=10, fields=True)[0]
    E, H = m["Ex"], m["Hy"]
    out = {"n_eff": m["n_eff"], "shift_nm": [], "loss_dB": []}
    for s in [1, 2, 4, 6, 10]:
        E1, H1, E2, H2 = E[:, s:], H[:, s:], E[:, :-s], H[:, :-s]
        ov = np.sum(E1 * H2) * np.sum(E2 * H1) / (np.sum(E1 * H1) * np.sum(E2 * H2))
        out["shift_nm"].append(5 * s); out["loss_dB"].append(float(-10 * np.log10(ov)))
        log(f"stitch offset {5*s} nm: {out['loss_dB'][-1]:.4f} dB")
    # 1/e^2 width of the power flow E_x H_y integrated over y, and the Gaussian estimate 4.34 (d / w0)^2 dB
    p = np.sum(E * H, axis=0); x = m["x"]
    w0 = 2 * np.sqrt(np.sum(p * x ** 2) / np.sum(p))
    out["w0_um"] = float(w0)
    log(f"power-flow 1/e^2 half-width (2 sigma) {w0:.3f} um; Gaussian estimate at 20 nm {4.343*(0.02/w0)**2:.4f} dB")
    return out


if __name__ == "__main__":
    data = json.load(open(OUT)) if os.path.exists(OUT) else {}
    for what in sys.argv[1:] or ["sens", "coupler", "overlap"]:
        data[what] = {"sens": run_sens, "coupler": run_coupler, "overlap": run_overlap}[what]()
        json.dump(data, open(OUT, "w"), indent=1)
        log("wrote", OUT)
