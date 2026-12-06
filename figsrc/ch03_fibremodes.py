"""Section 3.7 (step-index fibre modes): Figures 3.6 and 3.7, and every number quoted in the section.

Run from the repository root:   python -I -X utf8 figsrc/ch03_fibremodes.py
Writes assets/figs/ch03_lpmodes.svg and assets/figs/ch03_endfaces.svg and prints the numbers.

LP modes of a weakly guiding step-index fibre (Gloge): with u = a sqrt(n1^2 k0^2 - beta^2), w = a sqrt(beta^2 - n2^2 k0^2),
u^2 + w^2 = V^2 and b = w^2 / V^2, LP_lm solves  u J_{l-1}(u) K_l(w) + w K_{l-1}(w) J_l(u) = 0  between its cut-off
u = j_{l-1,m} (for l = 0: 0, j_{1,1}, j_{1,2}, ...) and j_{l,m}. SciPy's Bessel functions are the reference here; the
lpmodes demo uses its own routines, checked against SciPy by figsrc/ch03_bessel_check.py.

Fibres: the chapter's step-index model of SMF-28 (a = 4.1 µm, Δ = 0.36 %, n2 = 1.444 at 1550 nm, silica dispersion:
Worked Example 3.3, imported from ch03_figs.py); a model UHNA fibre with a = 1.25 µm and NA = 0.35 (the fiber demo's
high-NA preset); and a PANDA fibre with the same core and typical stress rods (35 µm across, centres 25 µm from the
axis; illustrative, not a particular product) and a 4 mm beat length at 1550 nm.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: F401,E402
from geomstyle import *     # noqa: F401,E402
import matplotlib           # noqa: E402
from scipy.special import jv, kv, jn_zeros       # noqa: E402
from scipy.optimize import brentq, minimize_scalar   # noqa: E402
from ch03_figs import fibre_indices, A_CORE      # noqa: E402

C_LIGHT = 299792458.0
UHNA_A, UHNA_NA = 1.25, 0.35
PM_LB = 4.0e-3               # PANDA beat length at 1550 nm (m)
ROD_D, ROD_C = 35.0, 25.0    # stress-rod diameter and centre distance from the axis (µm)


# ------------------------------------------------------------------ LP modes
def char(l, u, V):
    w = np.sqrt(V * V - u * u)
    return u * jv(l - 1, u) * kv(l, w) + w * kv(l - 1, w) * jv(l, u)


def bracket(l, m):
    lo = (0.0 if m == 1 else jn_zeros(1, m - 1)[-1]) if l == 0 else jn_zeros(l - 1, m)[-1]
    return lo, jn_zeros(l, m)[-1]


def lp_modes(V, lmax=16, mmax=6):
    """Guided LP_lm modes at V, sorted by b: list of (l, m, u, w, b)."""
    out = []
    for l in range(lmax):
        for m in range(1, mmax):
            lo, hi = bracket(l, m)
            if lo >= V:
                break
            a, c = lo + 1e-11, min(hi, V) - 1e-11
            if char(l, a, V) * char(l, c, V) > 0:
                continue
            u = brentq(lambda x: char(l, x, V), a, c, xtol=1e-14)
            out.append((l, m, u, np.sqrt(V * V - u * u), 1 - u * u / V ** 2))
    return sorted(out, key=lambda t: -t[4])


def lp01_field(R, V):
    """LP01 field against R = r/a, 1 on the axis."""
    l, m, u, w, b = lp_modes(V, lmax=1, mmax=2)[0]
    R = np.asarray(R, float)
    return np.where(R <= 1, jv(0, u * np.minimum(R, 1)), jv(0, u) * kv(0, w * np.maximum(R, 1)) / kv(0, w))


def core_fraction(l, u, w, V):
    """Power fraction in the core of LP_lm (Gloge): 1 - (u/V)^2 (1 - K_l^2 / (K_{l-1} K_{l+1}))."""
    return 1 - (u / V) ** 2 * (1 - kv(l, w) ** 2 / (kv(l - 1, w) * kv(l + 1, w)))


def gauss_fit(V):
    """Best-fit Gaussian radius w/a (largest overlap), its overlap, Petermann II radius, 1/e^2-intensity radius."""
    R = np.linspace(0, 60 if V < 1.1 else 25, 120001)
    E = lp01_field(R, V)
    nE = np.trapezoid(E * E * R, R)
    eta = lambda s: np.trapezoid(E * np.exp(-R ** 2 / s ** 2) * R, R) ** 2 / (nE * s * s / 4)
    s = minimize_scalar(lambda s: -eta(s), bounds=(0.3, 25), method="bounded", options={"xatol": 1e-10}).x
    dE = np.gradient(E, R)
    wp = np.sqrt(2 * nE / np.trapezoid(dE * dE * R, R))
    re2 = R[np.argmax(E ** 2 < np.exp(-2))]
    return s, eta(s), wp, re2


def marcuse(V):
    return 0.65 + 1.619 * V ** -1.5 + 2.879 * V ** -6


def smf(lam):
    n1, n2 = fibre_indices(lam)
    NA = np.sqrt(n1 * n1 - n2 * n2)
    return n1, n2, NA, 2 * np.pi * A_CORE * NA / lam


# ------------------------------------------------------------------ numbers for the text
def numbers():
    cut = sorted((bracket(l, m)[0], l, m) for l in range(12) for m in range(1, 6))
    print("LP cut-offs below V = 10: " + ", ".join(f"LP{l}{m} {c:.3f}" for c, l, m in cut if c < 10))
    for V in (2.0, 5.0, 8.0, 10.0):
        ms = lp_modes(V)
        n = sum(2 if t[0] == 0 else 4 for t in ms)
        print(f"V = {V}: {len(ms)} LP modes, {n} modes with both polarisations and both orientations (V^2/2 = {V*V/2:.0f}): "
              + ", ".join(f"LP{t[0]}{t[1]} {t[4]:.3f}" for t in ms))
    print("Marcuse's fit against the best-fit Gaussian (w/a), and the overlap of LP01 with that Gaussian:")
    for V in (0.9, 1.0, 1.2, 1.5, 1.773, 2.0, 2.044, 2.405, 3.0, 4.0, 5.0):
        s, e, wp, re2 = gauss_fit(V)
        print(f"  V {V:5.3f}: best fit {s:.4f}, Marcuse {marcuse(V):.4f} ({100*(marcuse(V)/s-1):+.2f} %), Petermann II {wp:.4f}, "
              f"1/e² of |E|² {re2:.3f}; overlap {100*e:.2f} %")
    Vs = np.linspace(0.9, 6, 205)
    fits = np.array([gauss_fit(V)[:2] for V in Vs])
    err = 100 * np.abs(marcuse(Vs) / fits[:, 0] - 1)
    ok = Vs[err < 1.0]
    print(f"  Marcuse within 1 % of the best fit for V = {ok.min():.2f} to {ok.max():.2f}; overlap above 99 % for "
          f"V = {Vs[fits[:, 1] > 0.99].min():.2f} to {Vs[fits[:, 1] > 0.99].max():.2f}, above 98 % from V = {Vs[fits[:, 1] > 0.98].min():.2f}")
    rows = {}
    for lam in (1.31, 1.55):
        n1, n2, NA, V = smf(lam)
        ms = lp_modes(V)
        l, m, u, w, b = ms[0]
        neff = np.sqrt(n2 ** 2 + b * NA ** 2)
        s, e, wp, re2 = gauss_fit(V)
        G = core_fraction(0, u, w, V)
        rows[lam] = (V, b, s, wp)
        print(f"SMF model at {1e3*lam:.0f} nm: n1 {n1:.5f}, n2 {n2:.5f}, NA {NA:.4f}, V {V:.3f}; LP01 b {b:.4f}, n_eff {neff:.5f}, "
              f"core fraction {100*G:.1f} %; MFD Marcuse {2*A_CORE*marcuse(V):.2f}, best fit {2*A_CORE*s:.2f}, Petermann II {2*A_CORE*wp:.2f}, "
              f"1/e² of |E|² {2*A_CORE*re2:.2f} µm; overlap {100*e:.2f} %")
        for t in ms[1:]:
            l, m, u, w, b = t
            print(f"    also LP{l}{m}: b {b:.5f}, n_eff - n2 = {np.sqrt(n2**2 + b*NA**2) - n2:.2e}, core fraction {100*core_fraction(l, u, w, V):.1f} %")
        R = np.array([2.0, 3.0]); I = lp01_field(R, V) ** 2
        print(f"    tail: |E|² at 2a, 3a = {I[0]:.2e}, {I[1]:.2e} of the peak; Gaussian {np.exp(-2*4/s**2):.2e}, {np.exp(-2*9/s**2):.2e}"
              f" (ratio {I[0]/np.exp(-8/s**2):.1f}, {I[1]/np.exp(-18/s**2):.0f})")
    V = 2 * np.pi * UHNA_A * UHNA_NA / 1.55
    l, m, u, w, b = lp_modes(V)[0]
    s, e, wp, re2 = gauss_fit(V)
    n2 = 1.444; n1 = np.sqrt(n2 ** 2 + UHNA_NA ** 2)
    print(f"UHNA model: a {UHNA_A} µm, NA {UHNA_NA}, n1 {n1:.4f} (Δ {100*(n1-n2)/n1:.1f} %), cut-off {1e3*2*np.pi*UHNA_A*UHNA_NA/2.405:.0f} nm, "
          f"V(1550) {V:.3f}; b {b:.4f}, core fraction {100*core_fraction(0, u, w, V):.1f} %; MFD Marcuse {2*UHNA_A*marcuse(V):.2f}, "
          f"best fit {2*UHNA_A*s:.2f}, Petermann II {2*UHNA_A*wp:.2f} µm; overlap {100*e:.2f} %")
    wu, ws = UHNA_A * s, A_CORE * rows[1.55][2]
    eta = (2 * wu * ws / (wu ** 2 + ws ** 2)) ** 2
    print(f"  butt splice UHNA (w {wu:.2f}) to SMF (w {ws:.2f}): {100*eta:.1f} % ({10*np.log10(eta):.2f} dB)")
    for wchip in (1.5, 2.4):
        e2 = (2 * wu * wchip / (wu ** 2 + wchip ** 2)) ** 2
        print(f"  UHNA to a chip spot of w = {wchip} µm: {100*e2:.1f} % ({10*np.log10(e2):.2f} dB)")
    dn = 1.55e-6 / PM_LB
    print(f"PANDA: beat length {1e3*PM_LB:.1f} mm -> Δn = {dn:.2e}; half-wave length {1e3*PM_LB/2:.1f} mm; "
          f"walk-off between the axes {1e12*dn/C_LIGHT:.2f} ps/m (Δn_g ≈ Δn)")
    for deg in (2, 5, 10):
        t = np.radians(deg)
        print(f"  launch {deg}° off the slow axis: {100*np.sin(t)**2:.2f} % in the fast axis, extinction {10*np.log10(1/np.tan(t)**2):.1f} dB")
    dsi = 2.446 - 1.771
    print(f"Si strip 500 x 220 nm (Ch 6): Δn = {dsi:.3f}, beat length {1e3*1.55/dsi:.0f} nm")
    return rows


# ------------------------------------------------------------------ Figure 3.6: b-V, mode size and tails
def fig_lpmodes(rows):
    fig = plt.figure(figsize=(6.3, 2.75))
    a = fig.add_axes([0.07, 0.17, 0.30, 0.74])
    b = fig.add_axes([0.445, 0.17, 0.24, 0.74])
    c = fig.add_axes([0.765, 0.17, 0.225, 0.74])
    Vmax = 8.0
    COL = {0: C1, 1: C2, 2: C3, 3: C4, 4: C5, 5: INK, 6: MUTED}
    for l in range(8):
        for m in range(1, 5):
            lo, hi = bracket(l, m)
            if lo >= Vmax:
                break
            Vs = lo + (Vmax - lo) * np.linspace(0, 1, 160) ** 1.6
            Vs[0] = max(lo, 1e-3) + 1e-9
            bs = []
            for V in Vs:
                aa, cc = lo + 1e-11, min(hi, V) - 1e-11
                if V <= lo + 1e-6 or char(l, aa, V) * char(l, cc, V) > 0:
                    bs.append(0.0); continue
                u = brentq(lambda x: char(l, x, V), aa, cc, xtol=1e-13)
                bs.append(1 - u * u / V ** 2)
            a.plot(Vs, bs, color=COL.get(l, MUTED), lw=1.5 if (l, m) == (0, 1) else 1.0)
            # label each curve near its right end
            yl = bs[-1]
            a.text(Vmax + 0.08, yl, f"LP$_{{{l}{m}}}$", fontsize=5.6, color=COL.get(l, MUTED), va="center")
    a.axvline(2.405, color=MUTED, lw=0.6, ls=":")
    a.text(2.47, 0.93, "2.405", fontsize=6.2, color=MUTED, ha="left")
    for V, t, dy in ((rows[1.55][0], "SMF 1550", 0.0), (rows[1.31][0], "1310", 0.0)):
        a.plot([V], [lp_modes(V)[0][4]], "o", color=INK, ms=3.2, zorder=6)
    Vu = 2 * np.pi * UHNA_A * UHNA_NA / 1.55
    a.plot([Vu], [lp_modes(Vu)[0][4]], "s", color=INK, ms=3.0, zorder=6)
    a.annotate("SMF-28 model\n1550, 1310 nm", (rows[1.55][0], rows[1.55][1]), xytext=(2.9, 0.12), fontsize=6.0, color=INK,
               arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.5))
    a.annotate("UHNA", (Vu, lp_modes(Vu)[0][4]), xytext=(0.25, 0.62), fontsize=6.0, color=INK,
               arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.5))
    a.set_xlim(0, Vmax); a.set_ylim(0, 1)
    finish(a, "V-number", "Normalised index $b$")
    tag(a, "a")
    # (b) mode-field radius against V
    Vs = np.linspace(0.95, 4.0, 120)
    fits = np.array([gauss_fit(V) for V in Vs])
    b.plot(Vs, fits[:, 0], color=C1, label="best-fit Gaussian")
    b.plot(Vs, marcuse(Vs), color=C2, ls="--", label="Marcuse's fit")
    b.plot(Vs, fits[:, 2], color=C3, ls=":", lw=1.4, label="Petermann II")
    b.axhline(1, color=MUTED, lw=0.6)
    b.text(3.95, 1.03, "$w = a$", fontsize=6.2, color=MUTED, ha="right", va="bottom")
    for lam in (1.31, 1.55):
        b.plot([rows[lam][0]], [rows[lam][2]], "o", color=INK, ms=3.2, zorder=6)
    b.plot([Vu], [gauss_fit(Vu)[0]], "s", color=INK, ms=3.0, zorder=6)
    b.axvline(2.405, color=MUTED, lw=0.6, ls=":")
    b.set_xlim(0.95, 4); b.set_ylim(0.6, 3.0)
    finish(b, "V-number", "Mode radius $w/a$", legend=True, loc="upper right")
    b.legend(loc="upper right", fontsize=6.0, handlelength=1.6)
    tag(b, "b")
    # (c) the tails: exact LP01 against its Gaussian, log scale
    R = np.linspace(0, 3.5, 700)
    for V, col, nm in ((1.2, C4, "V = 1.2"), (rows[1.55][0], C1, "V = %.2f" % rows[1.55][0])):
        s, e, wp, re2 = gauss_fit(V)
        c.semilogy(R, lp01_field(R, V) ** 2, color=col, label=f"{nm}: {100*e:.1f} %")
        c.semilogy(R, np.exp(-2 * R ** 2 / s ** 2), color=col, lw=0.9, ls="--")
    c.axvspan(0, 1, color=MAT["core"], alpha=0.45, lw=0)
    c.text(0.5, 2.0e-4, "core", ha="center", fontsize=6.2, color=AMBER)
    c.set_xlim(0, 3.5); c.set_ylim(1e-5, 1.5)
    finish(c, "Radius $r/a$", "LP$_{01}$ intensity")
    c.legend(loc="lower left", fontsize=5.9, handlelength=1.4, title="exact (solid), Gaussian (dashed);\noverlap", title_fontsize=5.6,
             borderaxespad=0.2)
    tag(c, "c")
    save(fig, "ch03_lpmodes")


# ------------------------------------------------------------------ Figure 3.7: three end faces to scale
def fig_endfaces(rows):
    fig = plt.figure(figsize=(6.3, 4.1))
    V55 = rows[1.55][0]
    Vu = 2 * np.pi * UHNA_A * UHNA_NA / 1.55
    fibres = [("SMF-28 (model)", A_CORE, V55, A_CORE * rows[1.55][2], False),
              ("UHNA (model)", UHNA_A, Vu, UHNA_A * gauss_fit(Vu)[0], False),
              ("PANDA PM", A_CORE, V55, A_CORE * rows[1.55][2], True)]
    Z = 10.0
    for k, (name, a, V, w, pm) in enumerate(fibres):
        x0 = k / 3
        top = fig.add_axes([x0 + 0.01, 0.47, 1 / 3 - 0.02, 0.50])
        frameless(top, xlim=(-68, 68), ylim=(-70, 72))
        top.add_patch(Circle((0, 0), 62.5, fc=MAT["glass"], ec=MUTED, lw=0.6))
        if pm:
            for sx in (-1, 1):
                top.add_patch(Circle((sx * ROD_C, 0), ROD_D / 2, fc=MAT["pdop"], ec=MUTED, lw=0.5, zorder=2))
            label(top, 0, -30, "stress rods", fs=6.2)
        top.add_patch(Circle((0, 0), max(a, 0.8), fc=MAT["core"], ec=AMBER, lw=0.5, zorder=3))
        top.add_patch(Rectangle((-Z, -Z), 2 * Z, 2 * Z, fc="none", ec=INK, lw=0.6, zorder=4))
        label(top, 0, 69, name, fs=7, bold=True, va="center")
        label(top, 0, 44, "cladding Ø 125 µm", fs=6.0, col=MUTED)
        if k == 0:
            scalebar(top, -60, -66, 50, "50 µm")
        panel(top, "abc"[k], 0.0, 1.0)
        z = fig.add_axes([x0 + 0.035, 0.03, 1 / 3 - 0.07, 0.40])
        frameless(z, xlim=(-Z, Z), ylim=(-Z, Z))
        z.add_patch(Rectangle((-Z, -Z), 2 * Z, 2 * Z, fc=MAT["glass"], ec=INK, lw=0.6))
        if pm:
            for sx in (-1, 1):
                z.add_patch(Circle((sx * ROD_C, 0), ROD_D / 2, fc=MAT["pdop"], ec=MUTED, lw=0.5, zorder=1))
        rr = np.linspace(-Z, Z, 401); XX, YY = np.meshgrid(rr, rr)
        R1 = np.linspace(0, 2 * Z / a, 1601)
        I = np.interp(np.hypot(XX, YY) / a, R1, lp01_field(R1, V) ** 2)
        rgba = np.zeros(I.shape + (4,)); rgba[..., :3] = matplotlib.colors.to_rgb(BLUE); rgba[..., 3] = 0.85 * I
        z.imshow(rgba, extent=(-Z, Z, -Z, Z), origin="lower", zorder=2)
        z.add_patch(Circle((0, 0), a, fc="none", ec=AMBER, lw=1.1, zorder=3))
        z.add_patch(Circle((0, 0), w, fc="none", ec=INK, lw=0.9, ls=(0, (3, 2)), zorder=3))
        label(z, 0, -Z + 1.2, f"core Ø {2*a:.1f} µm, MFD {2*w:.1f} µm", fs=5.9, va="bottom", bg="white")
        if pm:
            arrow(z, (-Z + 0.6, Z - 2.2), (-Z + 5.2, Z - 2.2), col=RED, lw=1.0, ms=6, style="<|-|>")
            label(z, -Z + 5.7, Z - 2.2, "slow", fs=5.9, ha="left", col=RED, bg="white")
            arrow(z, (Z - 2.0, Z - 0.6), (Z - 2.0, Z - 5.2), col=C1, lw=1.0, ms=6, style="<|-|>")
            label(z, Z - 2.6, Z - 5.6, "fast", fs=5.9, ha="right", col=C1, bg="white")
        if k == 0:
            scalebar(z, -Z + 0.8, Z - 2.6, 5, "5 µm")
    fig.text(0.5, 0.445, "zooms (boxes above), same scale: core (amber), mode-field circle (dashed), LP$_{01}$ intensity at 1550 nm (blue)",
             ha="center", fontsize=6.2, color=MUTED)
    save(fig, "ch03_endfaces")


if __name__ == "__main__":
    r = numbers()
    fig_lpmodes(r)
    fig_endfaces(r)
