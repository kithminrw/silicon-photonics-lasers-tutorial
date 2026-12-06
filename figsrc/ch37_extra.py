"""Numbers and Figure 37.6 for the new sections of Chapter 37 (which step sets which dimension, alignment, gap fill,
electron-beam lithography, measurement). Everything printed here is quoted in the chapter.

    python -I -X utf8 figsrc/ch37_extra.py          (prints the numbers, draws assets/figs/ch37_tolerance.svg)

Inputs from the book: the sensitivities of Table 38.2 and Section 38.3 (figsrc/ch38_sims.json), the variation of
Section 31.5 (sigma_W 2.1 nm, sigma_t 1.4 nm), the PN-junction mode weights of Chapter 19 (figsrc/ch19_pn.json), the
heater cross-section of Table 18.1 (re-solved here by finite volumes, checked against its G' = 6.24 W/(m K)), the
coupler-void and stitching mode solves of figsrc/ch40_fde.py (ch40_fde.json), and gamma = 8.0 /um of Worked Example 36.2.
Tolerances marked "illustrative" are round numbers of the size the text explains, not a foundry's values.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
import scipy.sparse as sp
import scipy.sparse.linalg as sla

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "ch38_sims.json")))["guides"]
LAM = 1550.0


def hdr(s):
    print("\n== " + s)


def out(fig, name):
    """Save the SVG (and a PNG preview if $FIGPREVIEW names a folder)."""
    p = os.environ.get("FIGPREVIEW")
    if p:
        fig.savefig(os.path.join(p, name + ".png"), dpi=130)
    savefig(fig, name)


# ------------------------------------------------------------------ Table 37.1 / Figure 37.6a: one sigma of each step
SIG_T, SIG_W = 1.4, 2.1          # nm, Section 31.5 (the wafers of Chapter 38)
SIG_E = 2.0                      # nm, timed partial etch (illustrative: about 1.5 % of a 130 nm etch)
SIG_A = 1.0                      # degrees of sidewall angle within a process (illustrative)
GC_T, GC_E = 2.0, -1.29          # grating-coupler centre, nm per nm of film and of etch depth (Section 38.3)
ANGLE = 2.4                      # nm of resonance per degree, bottom width held (Section 38.3, 500 nm strip)
DLNLX_DGAP = 0.00894             # per nm: coupling length against gap, femwell (ch31_sims.json, Chapter 31)


def tolerance_table():
    hdr("one-sigma resonance or centre shift of each step (nm)")
    st, rb = S["strip500"], S["rib500"]
    rows = {
        "film thickness": (SIG_T * st["shift_t"], SIG_T * rb["shift_t"], SIG_T * GC_T),
        "linewidth": (SIG_W * st["shift_W"], SIG_W * rb["shift_W"], 0.0),
        "partial-etch depth": (0.0, SIG_E * abs(rb["shift_e"]), SIG_E * abs(GC_E)),
        "sidewall angle": (SIG_A * ANGLE, 0.0, 0.0),
    }
    for k, v in rows.items():
        print(f"  {k:20s} strip ring {v[0]:.2f}  rib ring {v[1]:.2f}  grating-coupler centre {v[2]:.2f}")
    s_strip = np.hypot(rows["film thickness"][0], rows["linewidth"][0])
    s_rib = np.sqrt(sum(rows[k][1] ** 2 for k in ("film thickness", "linewidth", "partial-etch depth")))
    print(f"  Worked Example 37.1: strip ring sigma (t, W independent) {s_strip:.2f} nm, 3 sigma {3*s_strip:.1f} nm")
    print(f"  rib ring: thickness {rows['film thickness'][1]:.2f}, width {rows['linewidth'][1]:.2f}, etch {rows['partial-etch depth'][1]:.2f}"
          f" -> sigma {s_rib:.2f} nm, 3 sigma {3*s_rib:.1f} nm; share of variance: t {rows['film thickness'][1]**2/s_rib**2*100:.0f} %, "
          f"W {rows['linewidth'][1]**2/s_rib**2*100:.0f} %, e {rows['partial-etch depth'][1]**2/s_rib**2*100:.0f} %")
    # if the etch were stopped on a layer (or the rib replaced by a strip) the etch term goes
    print(f"  rib ring without the etch term {np.hypot(rows['film thickness'][1], rows['linewidth'][1]):.2f} nm")
    return rows, s_strip, s_rib


# ------------------------------------------------------------------ sidewall angle: top and bottom widths
def sidewall():
    hdr("sidewall angle: top and bottom width differ by 2 t cot(theta)")
    for a in (88.0, 85.0, 82.0):
        d = 2 * 220 * np.cos(np.radians(a)) / np.sin(np.radians(a))
        dn = S["strip500"]["dW"] * d / 2
        print(f"  {a:.0f} deg: top-bottom {d:.1f} nm; mid-height lies {d/2:.1f} nm from either; "
              f"quoting top or bottom as the width misplaces a 500 nm strip ring by {LAM*dn/S['strip500']['ng']:.1f} nm")


# ------------------------------------------------------------------ junction overlay: PN phase shifter of Chapter 19
def junction():
    hdr("implant overlay: lateral PN junction (Chapter 19, 5e17, 0 -> 2 V) moved off the rib's centre")
    d = json.load(open(os.path.join(HERE, "ch19_pn.json")))
    x = np.array(d["x"]); w = np.array(d["w"]); dx = x[1] - x[0]
    lo, hi = x - dx / 2, x + dx / 2
    Q, EPS0, KT, NI = 1.602e-19, 8.854e-12, 0.02585, 1.0e10
    N = 5e17

    def dep(V):
        vbi = KT * np.log(N * N / NI ** 2)
        Wd = np.sqrt(2 * 11.7 * EPS0 * (vbi + V) * (2 * N * 1e6) / (Q * (N * 1e6) ** 2))
        return 1e6 * Wd / 2, 1e6 * Wd / 2

    dn_n = -(8.8e-22 * N); dn_p = -(8.5e-18 * N ** 0.8)

    def frac(a, b):          # fraction of each bin inside [a, b]
        return np.clip(np.minimum(hi, b) - np.maximum(lo, a), 0, None) / dx

    def neff(V, xj):
        xp, xn = dep(V)
        return np.sum(w * dx * (frac(-1.2, xj - xp) * dn_p + frac(xj + xn, 1.2) * dn_n))

    base = neff(2, 0) - neff(0, 0)
    ref = [r["dneff"] for r in d["cases"][1]["rows"] if r["V"] == 2][0]
    print(f"  centred: dn_eff(0->2 V) {base:.4e} from the binned weights (Chapter 19's exact weights: {ref:.4e})")
    out = {}
    for s in (-100, -75, -50, -25, 25, 50, 75, 100):
        r = (neff(2, s / 1000) - neff(0, s / 1000)) / base
        out[s] = r
        print(f"  junction moved {s:+4d} nm (+ towards the n side): efficiency x{r:.3f}, V_pi L x{1/r:.3f} ({100*(1/r-1):+.1f} %)")
    return out


# ------------------------------------------------------------------ heater: height and lateral overlay (Table 18.1 cross-section)
MATK = {"si": 148.0, "ox": 1.38, "tin": 28.0}


def axis(breaks, feats, hmin=0.01, hmax=2.0, g=0.25):
    breaks = np.unique(np.round(breaks, 6))
    out = [breaks[0]]
    def dist(x):
        return min(max(a - x, 0, x - b) for a, b in feats)
    for a, b in zip(breaks[:-1], breaks[1:]):
        xs = [a]; xx = a
        while xx < b - 1e-9:
            xx += min(hmax, hmin + g * min(dist(xx), dist(min(xx + hmin, b))))
            xs.append(xx)
        xs = np.array(xs)
        if len(xs) > 2 and (xs[-1] - b) > 0.5 * (xs[-1] - xs[-2]):
            xs = np.delete(xs, -2)
        xs = a + (xs - a) * (b - a) / (xs[-1] - a)
        out.extend(xs[1:])
    return np.array(out)


def heater_G(yh=1.90, xoff=0.0, hmin=0.01):
    """G' = P'/dT_core (W/(m K)) for the plain TiN heater of Table 18.1: rib 500 x 220 nm, 90 nm slab to +-2.5 um,
    2 um BOX on 40 um of silicon (bottom at T = 0), cladding to 0.40 um above the heater's bottom (2.3 um for the
    standard 1.90 um), insulating top and sides at +-40 um. Heater 2 um x 120 nm."""
    top = yh + 0.40
    rects = [(-40, 40, -42, -2.0, "si"), (-40, 40, -2.0, top, "ox"), (-2.5, 2.5, 0, 0.09, "si"), (-0.25, 0.25, 0, 0.22, "si"),
             (-1 + xoff, 1 + xoff, yh, yh + 0.12, "tin")]
    xe = axis([-40, -2.5, -1 + xoff, -0.25, 0.25, 1 + xoff, 2.5, 40], [(-0.25, 0.25), (-1 + xoff, 1 + xoff)], hmin)
    ye = axis([-42, -2.0, 0, 0.09, 0.22, yh, yh + 0.12, top], [(0, 0.22), (yh, yh + 0.12)], hmin)
    xc, yc = (xe[1:] + xe[:-1]) / 2, (ye[1:] + ye[:-1]) / 2
    dx, dy = np.diff(xe), np.diff(ye)
    nx, ny = xc.size, yc.size
    K = np.empty((ny, nx))
    for x0, x1, y0, y1, m in rects:
        sel = (yc[:, None] > y0) & (yc[:, None] < y1) & (xc[None, :] > x0) & (xc[None, :] < x1)
        K[sel] = MATK[m]
    idx = np.arange(nx * ny).reshape(ny, nx)
    rows, cols, vals = [], [], []
    diag = np.zeros(nx * ny)
    # x faces
    Gx = dy[:, None] / (dx[None, :-1] / (2 * K[:, :-1]) + dx[None, 1:] / (2 * K[:, 1:]))
    a, b = idx[:, :-1].ravel(), idx[:, 1:].ravel(); g_ = Gx.ravel()
    rows += [a, b]; cols += [b, a]; vals += [-g_, -g_]; np.add.at(diag, a, g_); np.add.at(diag, b, g_)
    Gy = dx[None, :] / (dy[:-1, None] / (2 * K[:-1, :]) + dy[1:, None] / (2 * K[1:, :]))
    a, b = idx[:-1, :].ravel(), idx[1:, :].ravel(); g_ = Gy.ravel()
    rows += [a, b]; cols += [b, a]; vals += [-g_, -g_]; np.add.at(diag, a, g_); np.add.at(diag, b, g_)
    gb = dx / (dy[0] / (2 * K[0, :]))                     # bottom at T = 0
    np.add.at(diag, idx[0, :], gb)
    A = sp.csr_matrix((np.concatenate(vals + [diag]), (np.concatenate(rows + [np.arange(nx * ny)]),
                                                       np.concatenate(cols + [np.arange(nx * ny)]))), shape=(nx * ny,) * 2)
    area = dx[None, :] * dy[:, None]
    hsel = (yc[:, None] > yh) & (yc[:, None] < yh + 0.12) & (xc[None, :] > -1 + xoff) & (xc[None, :] < 1 + xoff)
    q = np.where(hsel, area, 0.0); q = q / q.sum()           # 1 W/m in the heater
    T = sla.spsolve(A.tocsc(), q.ravel()).reshape(ny, nx)
    csel = (yc[:, None] > 0) & (yc[:, None] < 0.22) & (xc[None, :] > -0.25) & (xc[None, :] < 0.25)
    dT = np.sum(T * area * csel) / np.sum(area * csel)
    return 1.0 / dT, nx * ny


def heater():
    hdr("heater (Table 18.1 plain TiN, P_pi = G' lambda / (2 dn_eff/dT), dn_eff/dT 1.89e-4 /K)")
    ppi = lambda G: G * 1.55e-6 / (2 * 1.89e-4) * 1e3
    g0, n0 = heater_G()
    g1, n1 = heater_G(hmin=0.005)
    print(f"  G' {g0:.3f} W/(m K) ({n0} cells), {g1:.3f} with a grid twice as fine; Table 18.1: 6.24 -> P_pi {ppi(g0):.1f} mW (25.6)")
    out = {"G0": g0, "height": {}, "offset": {}}
    for yh in (1.70, 1.80, 1.90, 2.00, 2.10):
        g, _ = heater_G(yh)
        out["height"][yh] = g
        print(f"  heater {yh - 0.22:.2f} um above the silicon: G' {g:.3f}, P_pi {ppi(g):.2f} mW ({100*(g/g0-1):+.1f} %)")
    dh = (out["height"][2.00] - out["height"][1.80]) / out["height"][1.90] / 2 * 100
    print(f"  P_pi changes by {dh:+.1f} % per 100 nm of heater height")
    for xo in (0.1, 0.25, 0.5, 1.0):
        g, _ = heater_G(xoff=xo)
        out["offset"][xo] = g
        print(f"  heater {xo:.2f} um to the side: P_pi {ppi(g):.2f} mW ({100*(g/g0-1):+.2f} %)")
    return out, dh


# ------------------------------------------------------------------ coupler gap: voids and stitching
def coupler():
    hdr("coupler gap (ch40_fde.json) and stitching")
    d = json.load(open(os.path.join(HERE, "ch40_fde.json")))
    c = d["coupler"]
    for k, v in c.items():
        print(f"  {k:13s} L_x {v['Lx_um']:.2f} um ({v['Lx_change_pct']:+.1f} %)")
    # a 50:50 coupler designed with an oxide gap (L = L_x/2, kappa^2 = sin^2(pi L / (2 L_x)))
    L = c["oxide"]["Lx_um"] / 2
    out = {}
    for k in ("void_keyhole", "void_top", "void_full"):
        k2 = np.sin(np.pi * L / (2 * c[k]["Lx_um"])) ** 2
        out[k] = k2
        print(f"  a 3 dB coupler drawn for the oxide gap, with {k}: kappa^2 {k2:.3f}")
    gam = 8.0
    for s in (10, 20, 50):
        print(f"  stitch error of {s} nm in a coupler gap: local coupling x{np.exp(gam*s/1000):.2f} (narrower) or x{np.exp(-gam*s/1000):.2f}")
    # a coupler 10 um long straddling a boundary: half at the drawn gap, half 20 nm narrower (field coupling ~ exp(-gamma g / 2)... kappa ~ exp(-gamma g))
    kap = lambda g: np.exp(-gam * g)       # relative coupling coefficient (per length)
    for s in (10, 20):
        r = 0.5 * (1 + np.exp(gam * s / 1000))
        print(f"  half of a coupler {s} nm narrower: coupling (kappa L) x{r:.3f}")
    # a ring and its bus in different write fields: the whole gap moves (Table 12.1 ring, Chapter 9 coupler model:
    # kappa^2 falls 5.75 times per 100 nm of gap; 2 dB/cm, R = 10 um)
    a = 10 ** (-2.0 * 2 * np.pi * 10e-4 / 20)
    for s in (-20, -10, 0, 10, 20):
        k2 = 0.00516 * 5.75 ** (-s / 100)
        t = np.sqrt(1 - k2)
        T = ((a - t) / (1 - a * t)) ** 2
        print(f"  250 nm ring, gap {250+s} nm by a {abs(s)} nm stitch: kappa^2 {100*k2:.3f} %, extinction {-10*np.log10(T):.1f} dB, "
              f"{'over' if t < a else 'under'}-coupled")
    print(f"  coupler gap 20 nm narrower: L_x x{np.exp(-DLNLX_DGAP*20):.3f} (Chapter 31 femwell d ln L_x / d gap = {DLNLX_DGAP} per nm)")
    o = d["overlap"]
    for s, l in zip(o["shift_nm"], o["loss_dB"]):
        print(f"  waveguide stitched {s} nm sideways: {l:.4f} dB")
    return c, out, o


# ------------------------------------------------------------------ Figure 37.6
def figure(rows, junc, heat, cpl):
    fig = plt.figure(figsize=(6.3, 2.7))
    a = fig.add_axes([0.20, 0.17, 0.30, 0.72])
    names = list(rows.keys())
    labs = ["film thickness\nσ = 1.4 nm", "linewidth\nσ = 2.1 nm", "partial etch\nσ = 2 nm", "sidewall angle\nσ = 1°"]
    yy = np.arange(len(names))[::-1]
    cols = [C1, C3, C2]; lab3 = ["strip ring", "rib ring", "grating-coupler centre"]
    for j in range(3):
        v = np.array([rows[n][j] for n in names])
        a.barh(yy + (1 - j) * 0.26, v, height=0.24, color=cols[j], label=lab3[j])
        for yv, vv in zip(yy + (1 - j) * 0.26, v):
            if vv > 0:
                a.text(vv + 0.05, yv, f"{vv:.1f}", va="center", fontsize=6.0, color=INK)
    a.set_yticks(yy); a.set_yticklabels(labs, fontsize=6.6)
    a.set_xlim(0, 5.2); a.grid(axis="y", visible=False)
    finish(a, xlabel="shift at one sigma (nm)")
    a.legend(loc="lower right", fontsize=6.0, handlelength=1.0, bbox_to_anchor=(1.03, -0.02))
    tag(a, "a")
    b = fig.add_axes([0.72, 0.17, 0.26, 0.72])
    items = [("heater 100 nm higher", 100 * (heat["height"][2.00] / heat["G0"] - 1), "$P_\\pi$"),
             ("heater 0.5 µm to the side", 100 * (heat["offset"][0.5] / heat["G0"] - 1), "$P_\\pi$"),
             ("junction 50 nm to the n side", 100 * (1 / junc[50] - 1), "$V_\\pi L$"),
             ("junction 50 nm to the p side", 100 * (1 / junc[-50] - 1), "$V_\\pi L$"),
             ("junction 100 nm to the p side", 100 * (1 / junc[-100] - 1), "$V_\\pi L$"),
             ("keyhole void in a 200 nm gap", cpl["void_keyhole"]["Lx_change_pct"], "$L_x$"),
             ("gap 20 nm narrower (a stitch)", 100 * (np.exp(-DLNLX_DGAP * 20) - 1), "$L_x$")]
    yy = np.arange(len(items))[::-1]
    for yv, (n, v, q) in zip(yy, items):
        b.barh(yv, v, height=0.55, color=C4 if v > 0 else C1)
        b.text(max(v, 0) + 0.8, yv, f"{v:+.1f} % {q}", va="center", ha="left", fontsize=6.0, color=INK)
    b.set_yticks(yy); b.set_yticklabels([i[0] for i in items], fontsize=6.4)
    b.axvline(0, color=INK, lw=0.6); b.grid(axis="y", visible=False)
    b.set_xlim(-32, 58)
    finish(b, xlabel="change of the device's figure (%)")
    tag(b, "b")
    out(fig, "ch37_tolerance")


if __name__ == "__main__":
    rows, s_strip, s_rib = tolerance_table()
    sidewall()
    junc = junction()
    heat, dh = heater()
    cpl, k2, ov = coupler()
    figure(rows, junc, heat, cpl)
