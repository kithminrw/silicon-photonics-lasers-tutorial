"""ch06_hybrid.py -- mode hybridisation in 220 nm silicon strips (Chapter 6, Section 6.5; Chapter 8, Section 8.3).

    python -I -X utf8 figsrc/ch06_hybrid.py sweep   width sweeps with figsrc/ch06_fdmodes.py -> figsrc/ch06_hybrid.json
    python -I -X utf8 figsrc/ch06_hybrid.py demo    writes the demo's field file assets/js/demo-hybrid-modes.js and
                                                    prints the inline curve table for _includes/demos/hybridmodes.html
    python -I -X utf8 figsrc/ch06_hybrid.py fig     assets/figs/ch06_hybrid.svg and every number quoted in the text

Under an oxide top cladding the strip is mirror-symmetric up and down, so TE1 (E_x even in y) and TM0 (E_x odd in
y) cannot couple and their effective indices simply cross. With air on top the symmetry is gone; the two modes,
which share the left-right symmetry class of the solver ('pmc': E_x odd in x), couple and anticross. A coupled-mode
fit, dn = sqrt(S^2 (W - W0)^2 + dn_min^2), gives the anticrossing width W0, the minimum splitting dn_min and the
slope difference S of the uncoupled curves, and the Landau-Zener formula turns them into the taper length needed
to convert TM0 into TE1.
"""
import os, sys, json, time
import numpy as np
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ch06_fdmodes import Guide, Problem, make_grid, n_sio2

LAM, T = 1.55, 0.22
WIDTHS = np.round(np.arange(0.25, 1.2001, 0.01), 3)
NM = 3                                   # modes per symmetry class
NPROC = int(os.environ.get("NPROC", 4))   # worker processes (each LU takes ~50 MB); NPROC=2 on a busy machine
# the picture grid of the demo's field maps (half cross-section, x >= 0), um
PX = np.round(np.arange(0.0, 1.0001, 0.025), 4)
PY = np.round(np.arange(-0.40, 0.6201, 0.02), 4)
JSON = os.path.join(HERE, "ch06_hybrid.json")


def grid_for(w, top):
    g = Guide(w, T, top=top)
    return g, make_grid(g, LAM, ext_x=2.5, ext_b=2.0, ext_t=2.0)   # equal extents: exactly symmetric for oxide


def sample(pb, F):
    """Bilinear samples of a cell-centred field F (Nx, Ny) on the picture grid (zero beyond the solved region)."""
    xc, yc = pb.xc, pb.yc
    out = np.zeros((len(PX), len(PY)))
    ix = np.clip(np.searchsorted(xc, PX) - 1, 0, len(xc) - 2)
    iy = np.clip(np.searchsorted(yc, PY) - 1, 0, len(yc) - 2)
    for a, x in enumerate(PX):
        i = ix[a]; tx = np.clip((x - xc[i]) / (xc[i + 1] - xc[i]), 0, 1)
        for b, y in enumerate(PY):
            j = iy[b]; ty = np.clip((y - yc[j]) / (yc[j + 1] - yc[j]), 0, 1)
            out[a, b] = ((1 - tx) * (1 - ty) * F[i, j] + tx * (1 - ty) * F[i + 1, j]
                         + (1 - tx) * ty * F[i, j + 1] + tx * ty * F[i + 1, j + 1])
    return out


def task(args):
    """All modes of one width and one top cladding: [(class, n_eff, TE fraction, fields or None)]."""
    w, top, want_fields = args
    g, (xl, yl) = grid_for(w, top)
    res = []
    for cls in ("pec", "pmc"):
        ms = Problem(g, LAM, xl, yl, cls).solve(NM)
        for m in ms:
            f = None
            if want_fields:
                Ex, Ey, Ez = m.fields()
                f = [sample(m.pb, Ex).tolist(), sample(m.pb, Ey).tolist(), sample(m.pb, Ez).tolist()]
            res.append((cls, float(m.neff), float(m.te), f))
    return w, top, res


def field_widths(w0):
    """Widths at which the demo stores field maps: every 50 nm, and every 10 nm within 60 nm of the anticrossing."""
    ws = set(np.round(np.arange(0.30, 1.2001, 0.05), 3))
    ws |= set(np.round(np.arange(round(w0, 2) - 0.06, round(w0, 2) + 0.0601, 0.01), 3))
    return sorted(float(x) for x in ws)


def do_sweep():
    t0 = time.time()
    tops = ["SiO2", "air"]
    jobs = [(float(w), top, False) for top in tops for w in WIDTHS]
    with Pool(NPROC) as pool:
        out = pool.map(task, jobs)
    data = {"lam": LAM, "t": T, "widths": [float(w) for w in WIDTHS], "n_ox": float(n_sio2(LAM))}
    for top in tops:
        rows = [r for (w, tp, r) in sorted(out) if tp == top]
        data[top] = [[[c, n, te] for (c, n, te, f) in r] for r in rows]
    # fine sweep around the air-top anticrossing, and a few other top claddings (constant indices)
    air = branches(data, "air")
    dn = air["pmc"][0] - air["pmc"][1]
    dn[(WIDTHS < 0.45) | (WIDTHS > 0.95)] = np.nan              # near cut-off the two lowest modes crowd the oxide line
    k = np.nanargmin(dn)
    wf = np.round(np.arange(WIDTHS[k] - 0.03, WIDTHS[k] + 0.0301, 0.002), 4)
    with Pool(NPROC) as pool:
        fine = pool.map(task, [(float(w), "air", False) for w in wf])
    data["air_fine"] = {"widths": [float(w) for w in wf], "modes": [[[c, n, te] for (c, n, te, f) in r] for (w, tp, r) in sorted(fine)]}
    gaps = {}
    for nt in (1.0, 1.2, 1.3, 1.38, 1.42):
        ws = np.round(np.arange(0.55, 0.851, 0.005), 4)
        with Pool(NPROC) as pool:
            rr = pool.map(task, [(float(w), nt, False) for w in ws])
        gaps[str(nt)] = {"widths": [float(w) for w in ws], "modes": [[[c, n, te] for (c, n, te, f) in r] for (w, tp, r) in sorted(rr)]}
    data["tops"] = gaps
    # fields for the demo
    w0 = fit_anticrossing(data)["W0"]
    fw = field_widths(w0)
    with Pool(NPROC) as pool:
        ff = pool.map(task, [(w, top, True) for top in tops for w in fw])
    data["fields"] = {"widths": fw, "px": PX.tolist(), "py": PY.tolist()}
    for top in tops:
        data["fields"][top] = [[[c, n, te, f] for (c, n, te, f) in r] for (w, tp, r) in sorted(ff, key=lambda a: a[0]) if tp == top]
    json.dump(data, open(JSON, "w"), separators=(",", ":"))
    print(f"wrote {JSON} ({time.time() - t0:.0f} s)")


def branches(data, top, key=None):
    """n_eff and TE fraction of each branch against width. Oxide (symmetric): branches by polarisation within each
    class (TE0, TE2, TM1 in 'pec'; TM0, TE1, TE3 in 'pmc'). Other claddings: by index order within each class."""
    rows = data[top] if key is None else key["modes"]
    nW = len(rows)
    out = {"pec": np.full((NM, nW), np.nan), "pmc": np.full((NM, nW), np.nan),
           "pec_te": np.full((NM, nW), np.nan), "pmc_te": np.full((NM, nW), np.nan)}
    for k, r in enumerate(rows):
        for cls in ("pec", "pmc"):
            ms = sorted([(n, te) for (c, n, te) in r if c == cls], reverse=True)
            for i, (n, te) in enumerate(ms):
                out[cls][i, k] = n; out[cls + "_te"][i, k] = te
    return out


def labelled(data, top):
    """Branches with names. Symmetric oxide: by polarisation; asymmetric: by index order, named by what they become."""
    rows = data[top]
    names = {}
    nox = data["n_ox"]
    for k, r in enumerate(rows):
        for cls in ("pec", "pmc"):
            ms = sorted([(n, te) for (c, n, te) in r if c == cls and n > nox - 0.002], reverse=True)   # guided modes only
            if top == "SiO2":
                te_ = [m for m in ms if m[1] > 0.5]; tm_ = [m for m in ms if m[1] <= 0.5]
                orders = {"pec": ([0, 2, 4, 6], [1, 3, 5]), "pmc": ([1, 3, 5, 7], [0, 2, 4])}[cls]
                for i, m in enumerate(te_):
                    names.setdefault("TE%d" % orders[0][i], [np.nan] * len(rows))[k] = m
                for i, m in enumerate(tm_):
                    names.setdefault("TM%d" % orders[1][i], [np.nan] * len(rows))[k] = m
            else:
                for i, m in enumerate(ms):
                    names.setdefault("%s%d" % (cls, i), [np.nan] * len(rows))[k] = m
    return names


def fit_data(data):
    """The air-top sweep to fit: the 5 nm sweep with a constant top index of 1.0 (air) if it is there, else the fine sweep."""
    return data["tops"]["1.0"] if "tops" in data and "1.0" in data["tops"] else data["air_fine"]


def fit_anticrossing(data):
    """Coupled-mode fit to the air-top sweep of the two highest 'pmc' modes."""
    from scipy.optimize import least_squares
    d = fit_data(data)
    b = branches(data, None, d)
    w = np.array(d["widths"]); dn = b["pmc"][0] - b["pmc"][1]
    ok = (b["pmc"][1] > data["n_ox"] + 0.03) & (w > 0.45) & (w < 0.95)   # both modes well guided (TE1 cuts off near 610 nm under air)
    dn = np.where(ok, dn, np.nan); k = int(np.nanargmin(dn))
    sel = ok & (np.abs(w - w[k]) <= 0.06 + 1e-9)                          # fit within 60 nm of the closest approach
    w, dn = w[sel], dn[sel]; te0, te1 = b["pmc_te"][0][sel], b["pmc_te"][1][sel]
    k = int(np.argmin(dn))
    f = lambda p: np.sqrt(p[0]**2 * (w - p[1])**2 + p[2]**2) - dn
    p = least_squares(f, [2.0, w[k], dn[k]]).x
    # width where the two supermodes carry equal TE fractions
    s = te1 - te0
    i = np.where(np.sign(s[:-1]) != np.sign(s[1:]))[0]
    wte = float(w[i[0]] - s[i[0]] * (w[i[0] + 1] - w[i[0]]) / (s[i[0] + 1] - s[i[0]])) if len(i) else np.nan
    return {"S": abs(p[0]), "W0": p[1], "dn_min": abs(p[2]), "dn_min_data": float(dn[k]), "w_min_data": float(w[k]),
            "W_te_equal": wte, "n_mean": float(0.5 * (b["pmc"][0][sel][k] + b["pmc"][1][sel][k])),
            "te_at_min": (float(te0[k]), float(te1[k])), "rms": float(np.sqrt(np.mean(f(p)**2)))}


def crossing_oxide(data):
    """Width where TE1 and TM0 cross under oxide."""
    L = labelled(data, "SiO2"); w = np.array(data["widths"])
    a = np.array([m[0] if isinstance(m, tuple) else np.nan for m in L["TE1"]])
    b = np.array([m[0] if isinstance(m, tuple) else np.nan for m in L["TM0"]])
    s = a - b; i = np.where((np.sign(s[:-1]) < 0) & (np.sign(s[1:]) > 0))[0][0]
    wx = w[i] - s[i] * (w[i + 1] - w[i]) / (s[i + 1] - s[i])
    nx = np.interp(wx, w[i:i + 2], a[i:i + 2])
    sa = (a[i + 1] - a[i]) / (w[i + 1] - w[i]); sb = (b[i + 1] - b[i]) / (w[i + 1] - w[i])
    return wx, nx, sa, sb


def cutoffs(data, top):
    """Widths at which each named branch rises above the oxide index (linear interpolation)."""
    L = labelled(data, top); w = np.array(data["widths"]); nox = data["n_ox"]; out = {}
    for name, ms in L.items():
        n = np.array([m[0] if isinstance(m, tuple) else np.nan for m in ms])
        ok = np.where(n > nox)[0]
        if len(ok) and ok[0] > 0:
            i = ok[0]; out[name] = float(w[i - 1] + (nox - n[i - 1]) * (w[i] - w[i - 1]) / (n[i] - n[i - 1])) if np.isfinite(n[i - 1]) else float(w[i])
        elif len(ok):
            out[name] = float(w[0])
    return out


def lz_length(S, dn_min, dW, P=0.99, lam=LAM):
    """Length of a linear taper sweeping dW (um) through the anticrossing for a fraction P of TM0 to follow into TE1:
    1 - P = exp(-2 pi kappa^2 / |d(dbeta)/dz|), kappa = k0 dn_min / 2, d(dbeta)/dz = k0 S dW / L."""
    k0 = 2 * np.pi / lam
    kap = k0 * dn_min / 2
    return -np.log(1 - P) * k0 * S * dW / (2 * np.pi * kap**2)


def report(data):
    nox = data["n_ox"]
    print(f"oxide index at {LAM} um: {nox:.4f}")
    wx, nx, sa, sb = crossing_oxide(data)
    print(f"oxide top: TE1 and TM0 cross at W = {1000*wx:.0f} nm, n_eff = {nx:.4f}; slopes TE1 {sa:.2f}/um, TM0 {sb:.2f}/um, difference {sa-sb:.2f}/um")
    print("oxide top cut-offs (n_eff = n_ox):", {k: round(1000 * v) for k, v in cutoffs(data, "SiO2").items()})
    print("air top cut-offs   (n_eff = n_ox):", {k: round(1000 * v) for k, v in cutoffs(data, "air").items()})
    fa = fit_anticrossing(data)
    print(f"air top anticrossing: fit W0 = {1000*fa['W0']:.1f} nm, dn_min = {fa['dn_min']:.4f} (data {fa['dn_min_data']:.4f} at {1000*fa['w_min_data']:.0f} nm),"
          f" S = {fa['S']:.2f}/um, rms {fa['rms']:.1e}; n_mean {fa['n_mean']:.4f}; TE fractions there {fa['te_at_min'][0]:.2f} / {fa['te_at_min'][1]:.2f};"
          f" equal TE fractions at {1000*fa['W_te_equal']:.1f} nm")
    k0 = 2 * np.pi / LAM
    print(f"  coupling kappa = k0 dn_min / 2 = {k0*fa['dn_min']/2:.3f} rad/um; beat length at the anticrossing lam/dn_min = {LAM/fa['dn_min']:.1f} um")
    for dW in (0.2, 0.4):
        for P in (0.9, 0.99):
            print(f"  linear taper sweeping {1000*dW:.0f} nm: {100*P:.0f} % conversion needs L = {lz_length(fa['S'], fa['dn_min'], dW, P):.1f} um")
    for L_ in (5, 10, 20, 50):
        Pd = np.exp(-2 * np.pi * (k0 * fa['dn_min'] / 2) ** 2 / (k0 * fa['S'] * 0.2 / L_))
        print(f"  a {L_} um linear taper from 0.6 to 0.8 um converts {100*(1-Pd):.1f} % (stays TM-like: {100*Pd:.1f} %)")
    # the supermodes along the coarse air sweep
    b = branches(data, "air"); w = np.array(data["widths"])
    for ww in (0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.9, 1.0):
        k = int(np.argmin(abs(w - ww)))
        print(f"  air W {ww:.2f}: pmc0 {b['pmc'][0][k]:.4f} (TE {b['pmc_te'][0][k]:.2f}), pmc1 {b['pmc'][1][k]:.4f} (TE {b['pmc_te'][1][k]:.2f}); "
              f"pec0 {b['pec'][0][k]:.4f} (TE {b['pec_te'][0][k]:.2f}), pec1 {b['pec'][1][k]:.4f} (TE {b['pec_te'][1][k]:.2f})")
    bo = branches(data, "SiO2")
    for ww in (0.5, 0.6, 0.65, 0.7, 0.8):
        k = int(np.argmin(abs(w - ww)))
        print(f"  oxide W {ww:.2f}: pmc {bo['pmc'][0][k]:.4f} (TE {bo['pmc_te'][0][k]:.2f}), {bo['pmc'][1][k]:.4f} (TE {bo['pmc_te'][1][k]:.2f})")
    # other top claddings: the minimum splitting
    for nt, d in data["tops"].items():
        bb = branches(data, None, d); ww = np.array(d["widths"]); dn = bb["pmc"][0] - bb["pmc"][1]
        k = int(np.nanargmin(dn))
        print(f"  top index {nt}: smallest splitting {dn[k]:.4f} at W = {1000*ww[k]:.0f} nm (TE fractions {bb['pmc_te'][0][k]:.2f} / {bb['pmc_te'][1][k]:.2f})"
              + ("  [edge of range]" if k in (0, len(ww) - 1) else ""))


# ------------------------------------------------------------------ demo data
B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"


def enc(a, signed):
    """One character per sample: signed fields as round(31 (a / max|a|)^... ) -- here a linear code, 0..63."""
    a = np.asarray(a)
    q = np.round((a + 1) * 31.5) if signed else np.round(a * 63)
    q = np.clip(q, 0, 63).astype(int)
    return "".join(B64[v] for v in q.ravel())


def do_demo(data):
    """The field file of the demo: for each top cladding and stored width, the four highest-index guided modes'
    E_x and E_y on the picture grid (x >= 0), each scaled by the mode's peak |E|, coded one character per sample
    (64 levels). Also prints the curve table to paste inline."""
    F = data["fields"]; nox = data["n_ox"]
    keepw = set(round(w, 3) for w in field_widths(fit_anticrossing(data)["W0"]))   # every 50 nm, every 10 nm near the anticrossing
    idx = [i for i, w in enumerate(F["widths"]) if round(w, 3) in keepw]
    pxs = F["px"][::2]                                                               # 50 nm across, 20 nm up: about 0.5 MB in all
    out = {"px": [pxs[0], pxs[-1], len(pxs)], "py": [F["py"][0], F["py"][-1], len(F["py"])], "w": [F["widths"][i] for i in idx]}
    for top, key in (("SiO2", "ox"), ("air", "air")):
        rows = []
        for i in idx:
            ms = sorted([m for m in F[top][i] if m[1] > nox], key=lambda m: -m[1])[:4]
            rows.append([[m[0], round(m[1], 4), round(m[2], 3), enc(np.array(m[3][0])[::2], True), enc(np.array(m[3][1])[::2], True)] for m in ms])   # E_x, E_y
        out[key] = rows
    path = os.path.normpath(os.path.join(HERE, "..", "assets", "js", "demo-hybrid-modes.js"))
    txt = ("/* Field maps for the hybrid-modes demo (Chapter 6), from figsrc/ch06_hybrid.py (full-vector FD, 220 nm Si, 1550 nm).\n"
           "   SPDX-License-Identifier: MIT. Copyright (c) 2026 the Open-Photonics authors. */\n"
           "window.BD_HYBRID_FIELDS = " + json.dumps(out, separators=(",", ":")) + ";\n")
    open(path, "w", encoding="utf8", newline="\n").write(txt)
    print(f"wrote {path} ({len(txt)/1024:.0f} kB)")
    # inline curves: per top cladding, per branch, [class, n_eff x 1e4 - 14000 ..., TE fraction x 100]
    w = data["widths"]
    for top in ("SiO2", "air"):
        L = labelled(data, top)
        lines = []
        for name, ms in sorted(L.items()):
            n = [m[0] if isinstance(m, tuple) and m[0] > nox else None for m in ms]
            if not any(v is not None for v in n):
                continue
            te = [m[1] if isinstance(m, tuple) and m[0] > nox else None for m in ms]
            lines.append((name, n, te))
        print(top, [l[0] for l in lines])
    return out


def slim(data):
    """The full sweep's field maps (tens of MB) feed the demo file; the JSON kept in the repository holds only the two
    widths the figure draws (nearest the air-top anticrossing, both claddings), rounded to 1e-4."""
    F = data["fields"]; fws = np.array(F["widths"]); k = int(np.argmin(abs(fws - fit_anticrossing(data)["W0"])))
    r4 = lambda a: np.round(np.array(a), 4).tolist()
    keep = {"widths": [F["widths"][k]], "px": F["px"], "py": F["py"], "note": "field maps at the anticrossing only; the demo's are in assets/js/demo-hybrid-modes.js"}
    for top in ("SiO2", "air"):
        keep[top] = [[[c, n, te, [r4(f[0]), r4(f[1]), r4(f[2])] if f else None] for (c, n, te, f) in F[top][k]]]
    data["fields"] = keep
    json.dump(data, open(JSON, "w"), separators=(",", ":"))
    print(f"slimmed {JSON}: {os.path.getsize(JSON) / 1e6:.2f} MB")


def curve_table(data):
    """Compact inline table: {w0, dw, ox: {name: [[n x 1e4], [te x 1000]]}, air: {...}}; null where not guided."""
    w = data["widths"]; nox = data["n_ox"]; tab = {"w0": w[0], "dw": round(w[1] - w[0], 4), "n": len(w), "nox": round(nox, 4)}
    for top, key in (("SiO2", "ox"), ("air", "air")):
        L = labelled(data, top); d = {}
        for name, ms in sorted(L.items()):
            n = [int(round(m[0] * 1e4)) if isinstance(m, tuple) and m[0] > nox - 0.002 else 0 for m in ms]
            te = [int(round(m[1] * 1000)) if isinstance(m, tuple) and m[0] > nox - 0.002 else 0 for m in ms]
            if any(n):
                d[name] = [n, te]
        tab[key] = d
    return tab


# ------------------------------------------------------------------ figure
def do_fig(data):
    from figstyle import plt, finish, tag, savefig, INK, MUTED, BLUE, AMBER, TEAL, GRID
    import matplotlib.colors as mcolors
    from matplotlib.collections import LineCollection
    w = np.array(data["widths"]); nox = data["n_ox"]
    cm = mcolors.LinearSegmentedColormap.from_list("tetm", [AMBER, "#8a8fa8", BLUE])   # TE fraction 0 (TM-like) amber, 1 (TE-like) blue
    fig = plt.figure(figsize=(6.3, 4.9))
    axa = fig.add_axes([0.08, 0.53, 0.40, 0.42]); axb = fig.add_axes([0.58, 0.53, 0.40, 0.42])
    for ax, top, ttl in ((axa, "SiO2", "oxide on top: TE1 and TM0 cross"), (axb, "air", "air on top: they anticross")):
        L = labelled(data, top)
        for name, ms in L.items():
            n = np.array([m[0] if isinstance(m, tuple) else np.nan for m in ms]); te = np.array([m[1] if isinstance(m, tuple) else np.nan for m in ms])
            n[n < nox] = np.nan
            pts = np.array([w, n]).T.reshape(-1, 1, 2); seg = np.concatenate([pts[:-1], pts[1:]], axis=1)
            ok = np.isfinite(n[:-1]) & np.isfinite(n[1:])
            lc = LineCollection(seg[ok], cmap=cm, norm=mcolors.Normalize(0, 1), linewidths=1.8)
            lc.set_array(0.5 * (te[:-1] + te[1:])[ok]); ax.add_collection(lc)
        ax.axhline(nox, color=MUTED, lw=0.8, ls="--"); ax.text(1.18, nox + 0.01, "oxide", color=MUTED, fontsize=7, ha="right", va="bottom")
        ax.set_xlim(0.3, 1.2); ax.set_ylim(1.4, 2.9)
        finish(ax, xlabel="Width (µm)", ylabel="Effective index"); ax.set_title(ttl, loc="left", fontsize=8.5, color=INK)
    wx, nx, sa, sb = crossing_oxide(data)
    axa.annotate("crossing\n%.0f nm" % (1000 * wx), (wx, nx), (wx + 0.13, nx - 0.25), fontsize=7, color=INK,
                 arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.7), ha="left")
    fa = fit_anticrossing(data)
    axb.annotate("anticrossing\n%.0f nm" % (1000 * fa["W0"]), (fa["W0"], fa["n_mean"]), (0.32, 2.62), fontsize=7, color=INK,
                 arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.7), ha="left", va="center")
    tag(axa, "a"); tag(axb, "b")
    for ax, top, nm in ((axa, "SiO2", None), (axb, "air", None)):
        pass
    # labels on the curves
    Lo = labelled(data, "SiO2")
    def on_curve(name, x, dy):
        ms = Lo[name]; k = int(np.argmin(abs(w - x))); return (x, ms[k][0] + dy) if isinstance(ms[k], tuple) else None
    for name, x, dy, ha in (("TE0", 1.0, 0.05, "center"), ("TE1", 1.0, 0.06, "right"), ("TM0", 0.42, 0.05, "center"), ("TE2", 1.0, 0.07, "right")):
        p = on_curve(name, x, dy)
        if p:
            axa.text(p[0], p[1], name, fontsize=7, color=INK, ha=ha)
    # (c) TE fraction of the two coupled modes, air top; (d) the two supermodes at the anticrossing
    axc = fig.add_axes([0.08, 0.08, 0.40, 0.33])
    b = branches(data, "air")
    g0 = np.where(b["pmc"][0] > nox, b["pmc_te"][0], np.nan); g1 = np.where(b["pmc"][1] > nox, b["pmc_te"][1], np.nan)   # guided only
    axc.plot(w, g0, color=INK, lw=1.6, label="upper mode (TM0 → TE1)")
    axc.plot(w, g1, color=MUTED, lw=1.6, ls="--", label="lower mode (TE1 → TM0)")
    bo = branches(data, "SiO2")
    axc.axvline(fa["W0"], color=GRID, lw=3, zorder=0)
    axc.set_xlim(0.45, 1.0); axc.set_ylim(0, 1)
    finish(axc, xlabel="Width (µm)", ylabel="TE fraction"); axc.legend(loc="center right", fontsize=6.8)
    tag(axc, "c")
    # field maps from the stored demo fields at the width nearest the anticrossing
    F = data["fields"]; fws = np.array(F["widths"]); k = int(np.argmin(abs(fws - fa["W0"])))
    px, py = np.array(F["px"]), np.array(F["py"])
    r = sorted([m for m in F["air"][k] if m[0] == "pmc" and m[1] > nox], key=lambda m: -m[1])[:2]
    W = fws[k]
    for i, m in enumerate(r):
        for j, comp in enumerate((0, 1)):
            ax = fig.add_axes([0.56 + j * 0.215, 0.27 - i * 0.205, 0.2, 0.18])
            A = np.array(m[3][comp]).T
            full = np.concatenate([(-1 if (comp == 0) else 1) * A[:, :0:-1], A], axis=1)   # pmc: E_x odd, E_y even in x
            xs = np.concatenate([-px[:0:-1], px])
            vm = 1.0
            ax.imshow(full, extent=[xs[0], xs[-1], py[0], py[-1]], origin="lower", cmap="RdBu_r", vmin=-vm, vmax=vm, aspect="equal", interpolation="bilinear")
            ax.add_patch(plt.Rectangle((-W / 2, 0), W, T, fill=False, ec=INK, lw=0.7))
            ax.axhline(0, color=INK, lw=0.5)
            ax.set_xlim(-0.75, 0.75); ax.set_ylim(-0.35, 0.57); ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
            for sname in ax.spines: ax.spines[sname].set_visible(False)
            if i == 0:
                ax.set_title(["$E_x$", "$E_y$"][j], fontsize=8, color=INK)
            if j == 0:
                ax.text(-0.73, 0.50, "%s  %.3f, TE %.0f %%" % (["upper", "lower"][i], m[1], 100 * m[2]), fontsize=6.5, color=INK, va="top")
            ax.text(0.7, -0.33, "oxide", fontsize=5.5, color=MUTED, ha="right", va="bottom")
            ax.text(0.7, 0.55, "air", fontsize=5.5, color=MUTED, ha="right", va="top")
    fig.text(0.56, 0.45, "d", fontweight="bold", color=INK, fontsize=9.5, ha="right")
    savefig(fig, "ch06_hybrid")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "fig"
    if cmd == "sweep":
        do_sweep()
    data = json.load(open(JSON))
    report(data)
    if cmd in ("demo", "sweep"):
        do_demo(data)
        print(json.dumps(curve_table(data), separators=(",", ":")))
        fa = fit_anticrossing(data)
        print(json.dumps({"W0": round(fa["W0"], 4), "dn": round(fa["dn_min"], 4), "S": round(fa["S"], 3)}))
        if len(data["fields"]["widths"]) > 1:
            slim(data)
    if cmd == "fig":
        do_fig(data)
