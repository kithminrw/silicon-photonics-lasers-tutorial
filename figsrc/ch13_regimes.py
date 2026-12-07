"""Section 14.7 (the three regimes of a periodic waveguide, Bloch bands, effective-medium theory): numbers, Figures
14.8 and 14.9, Worked Example 14.4 and a check of the bands demo.

Run from the repository root:   python -I -X utf8 figsrc/ch13_regimes.py [--no2d]
Writes assets/figs/ch13_regimes.svg and ch13_emt.svg and prints every number the section quotes.

Bands: one period of two sections, index n_a over f*Lambda and n_b over (1 - f)*Lambda, as the bands demo
(_includes/demos/bands.html) models it. The transfer matrix of a period M = [[A, B], [C, D]] has det M = 1, so a
Bloch wave M v = exp(-j K Lambda) v needs cos(K Lambda) = (A + D)/2
    = cos(k_a a) cos(k_b b) - (n_a/n_b + n_b/n_a)/2 sin(k_a a) sin(k_b b),   k_i = 2 pi n_i / lambda.
Constant indices (no dispersion). The light cone of a cladding n_c is Lambda/lambda > (K Lambda/2 pi)/n_c in the
reduced zone.

Effective medium: Rytov's zeroth order n_par^2 = f n_a^2 + (1 - f) n_b^2, 1/n_perp^2 = f/n_a^2 + (1 - f)/n_b^2,
checked against the exact Bloch index of a layer stack and, for Worked Example 14.4, against a 2D finite-difference
Bloch-mode solution of a segmented 220 nm silicon film (TE, E_y along the segments' faces).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from geomstyle import MAT, save, arrow, label
from part2_figs import slab_modes

NSI, NOX, LAM = 3.476, 1.444, 1.55
NEFF, NG = 2.446, 4.18                      # Chapter 14's 500 x 220 nm strip
DN = 0.14 * LAM / 2                         # kappa = 140 /mm = 2 dn / lambda for a 50 % square wave -> dn = 0.1085
NA, NB = round(NEFF + DN / 2, 3), round(NEFF - DN / 2, 3)    # 2.500 / 2.392: the demo's default sections
PER = 1550 / (2 * NEFF)                     # 316.8 nm
NGC = (2.848, 2.539, 607.0)                 # Chapter 16's grating coupler: slab indices of 220 and 150 nm, period


def half_trace(u, na, nb, f):
    """(A + D)/2 of one period at normalised frequency u = Lambda/lambda."""
    pa, pb = 2 * np.pi * na * f * u, 2 * np.pi * nb * (1 - f) * u
    return np.cos(pa) * np.cos(pb) - 0.5 * (na / nb + nb / na) * np.sin(pa) * np.sin(pb)


def gap1(na, nb, f):
    """Edges (in u) of the first stop band, by bisection on (A + D)/2 = -1."""
    nbar = f * na + (1 - f) * nb
    us = np.linspace(1e-5, 0.75 / nbar, 30001); h = half_trace(us, na, nb, f)
    idx = np.where(h < -1)[0]
    if not len(idx): return None
    from scipy.optimize import brentq
    g = lambda u: half_trace(u, na, nb, f) + 1
    return brentq(g, us[idx[0] - 1], us[idx[0]]), brentq(g, us[idx[-1]], us[idx[-1] + 1])


def rytov(na, nb, f):
    return np.sqrt(f * na**2 + (1 - f) * nb**2), 1 / np.sqrt(f / na**2 + (1 - f) / nb**2)


def classify(na, nb, per, f, lam, nc):
    """The demo's readout: regime, Bragg wavelength and stop band (nm), Bloch index, emission angle in the cladding."""
    u = per / lam; h = half_trace(u, na, nb, f); g = gap1(na, nb, f); nbar = f * na + (1 - f) * nb
    lb, bw = (per / g[1] + per / g[0]) / 2, per / g[0] - per / g[1]
    if abs(h) > 1:
        m = max(1, round(2 * nbar * u))
        return ("Bragg reflection" if m == 1 else f"order-{m} Bragg + radiation"), lb, bw, None, None
    kr = np.arccos(h) / (2 * np.pi)
    if u < g[0]:
        kext = kr
    else:
        cands = [p + s * kr for p in range(0, 6) for s in (1, -1) if p + s * kr >= 0.5]
        kext = min(cands, key=lambda c: abs(c - nbar * u))
    if kr < nc * u:
        p0 = round(kext); s = (kext - p0) / (nc * u)
        return ("not guided" if u < g[0] else "diffraction"), lb, bw, kext / u, np.degrees(np.arcsin(s))
    return ("subwavelength" if u < g[0] else "guided, band 2+"), lb, bw, kext / u, None


def bloch2d(per, f, lam, film=0.22, h=0.005, X=2.5, K=None):
    """Fundamental TE Bloch mode of a silicon film of thickness `film`, cut into segments (fill f, period per, um) in
    oxide: E_y(x, z) obeys d2E/dx2 + d2E/dz2 + k0^2 n^2 E = 0 exactly. Finite differences on an h grid, E = 0 at
    |x| = X, Bloch-periodic in z. Returns the Bloch index K/k0 at the wavelength lam (secant iteration on K)."""
    import scipy.sparse as sp
    from scipy.sparse.linalg import eigsh
    nx, nz = int(round(2 * X / h)), int(round(per / h))
    x = -X + (np.arange(nx) + 0.5) * h; z = (np.arange(nz) + 0.5) * h
    core = (np.abs(x)[:, None] <= film / 2) & ((z[None, :] % per) < f * per)
    eps = np.where(core, NSI**2, NOX**2).ravel()
    Dx = sp.diags([np.ones(nx - 1), -2 * np.ones(nx), np.ones(nx - 1)], [-1, 0, 1]) / h**2
    k0t = 2 * np.pi / lam

    def k0_of(Kb):
        ph = np.exp(-1j * Kb * per)
        Dz = sp.diags([np.ones(nz - 1), -2 * np.ones(nz), np.ones(nz - 1)], [-1, 0, 1], dtype=complex).tolil()
        Dz[nz - 1, 0] = ph; Dz[0, nz - 1] = np.conj(ph); Dz = Dz.tocsr() / h**2
        L = sp.kron(Dx, sp.identity(nz)) + sp.kron(sp.identity(nx), Dz)
        w = eigsh(-L.tocsc(), k=1, M=sp.diags(eps).tocsc(), sigma=(Kb / 3.0)**2, which="LM")[0]
        return np.sqrt(w[0].real)

    Ks = [k0t * 2.0, k0t * 2.2]
    ks = [k0_of(Ks[0]), k0_of(Ks[1])]
    for _ in range(12):
        Kn = Ks[-1] + (k0t - ks[-1]) * (Ks[-1] - Ks[-2]) / (ks[-1] - ks[-2])
        Ks.append(Kn); ks.append(k0_of(Kn))
        if abs(ks[-1] - k0t) < 1e-10 * k0t: break
    return Ks[-1] / k0t


def numbers(do2d=True):
    print(f"[grating] n_eff {NEFF}, kappa 140 /mm -> dn {DN:.4f}; sections {NA:.3f} / {NB:.3f}; period {PER:.2f} nm")
    nc = NOX
    print(f"[regimes] n_eff {NEFF}, n_c {nc}, 1550 nm: Bragg at {1550/(2*NEFF):.1f} nm; radiates above "
          f"{1550/(NEFF+nc):.1f} nm; second-order Bragg {1550/NEFF:.1f} nm")
    print(f"          at Lambda = {PER:.1f} nm: band-2 window from lambda_B down to {PER*(NEFF+nc):.0f} nm (u = {1/(NEFF+nc):.4f})")
    nb_gc = (NGC[0] + NGC[1]) / 2
    print(f"[regimes] coupler n_eff {nb_gc:.3f}: radiates above {1550/(nb_gc+nc):.1f} nm, second order {1550/nb_gc:.1f} nm")
    g = gap1(NA, NB, 0.5)
    lo, hi = PER / g[1], PER / g[0]
    print(f"[bands] first stop band u {g[0]:.5f}-{g[1]:.5f}: {lo:.1f}-{hi:.1f} nm, centre {(lo+hi)/2:.1f}, width {hi-lo:.1f} nm "
          f"(coupled-mode, constant index: {LAM**2*0.14/(np.pi*NEFF)*1e3:.1f}; with n_g {NG}: {LAM**2*0.14/(np.pi*NG)*1e3:.1f})")
    for st in ((NA, NB, PER, 0.5, 1550, nc), (NA, NB, 200, 0.5, 1550, nc), (NGC[0], NGC[1], NGC[2], 0.5, 1550, nc),
               (NA, NB, PER, 0.5, 1200, nc), (NA, NB, PER, 0.5, 1400, nc), (2.848, 1.444, 200, 0.5, 1550, nc)):
        r = classify(*st)
        ang = "" if r[4] is None else f", angle in cladding {r[4]:.2f} deg (in air {np.degrees(np.arcsin(np.sin(np.radians(r[4]))*st[5])):.2f})"
        bi = "" if r[3] is None else f", Bloch index {r[3]:.4f}"
        print(f"[demo port] {st}: {r[0]}, lambda_B {r[1]:.1f} nm, stop band {r[2]:.1f} nm{bi}{ang}; Rytov n_par {rytov(st[0], st[1], st[3])[0]:.4f}")
    for f in (0.3, 0.5, 0.7):
        p, q = rytov(NSI, NOX, f)
        print(f"[rytov] Si/SiO2 f {f}: n_par {p:.3f}, n_perp {q:.3f}")
    p, q = rytov(NSI, NOX, 0.5)
    ne = slab_modes(p, NOX, NOX, 0.22, LAM)[0]
    print(f"[WE 13.4] 220 nm film of n_par {p:.3f}: TE n_eff {ne:.3f} (unsegmented 2.848); Bragg period {1550/(2*ne):.1f} nm; "
          f"radiates above {1550/(ne+NOX):.1f} nm; lambda_B at 200 / 250 nm: {2*ne*200:.0f} / {2*ne*250:.0f} nm")
    eim = rytov(2.848, NOX, 0.5)[0]
    print(f"[WE 13.4] 1D model with slab indices 2.848 / 1.444 instead: n_par {eim:.3f}")
    gb = gap1(NSI, NOX, 0.5)
    print(f"[stack] Si/SiO2 layers, f 0.5: first stop band u {gb[0]:.4f}-{gb[1]:.4f}")
    for u in (0.05, 0.0775, 0.1, 0.129):
        nB = np.arccos(half_trace(u, NSI, NOX, 0.5)) / (2 * np.pi * u)
        n2 = np.sqrt(p**2 + (np.pi**2 / 3) * (u * 0.25)**2 * (NSI**2 - NOX**2)**2)
        print(f"[stack] u {u}: Bloch index {nB:.4f}, zeroth order {p:.4f} ({100*(nB/p-1):+.1f} %), second order {n2:.4f}")
    if do2d:
        nf = bloch2d(0.2, 1.0, LAM)
        print(f"[2D check] unsegmented film (f = 1), 5 nm grid: {nf:.4f} (exact slab 2.8478)")
        for per in (0.05, 0.1, 0.2, 0.25):
            nb2 = bloch2d(per, 0.5, LAM)
            print(f"[2D check] segmented film f 0.5, period {1000*per:.0f} nm: Bloch index {nb2:.4f} "
                  f"({100*(nb2/ne-1):+.1f} % from the Rytov film {ne:.4f}; 1D slab-index model {eim:.3f})")


def fig_regimes():
    nc = NOX
    fig = plt.figure(figsize=(6.3, 4.3))
    # ---- (a) three side views, periods to scale (same scale in all three)
    Lshow = 1.9
    specs = ((0.607, 0.5, "Diffraction", r"$\Lambda > \lambda/(n_\mathrm{eff} + n_c)$", "607 nm (Ch. 16)"),
             (PER / 1000, 0.5, "Bragg reflection", r"$\Lambda = \lambda/2n_\mathrm{eff}$", f"{PER:.1f} nm"),
             (0.200, 0.5, "Subwavelength", r"$\Lambda < \lambda/2n_\mathrm{eff}$", "200 nm"))
    for k, (P, f, title, cond, ptxt) in enumerate(specs):
        ax = fig.add_axes([0.005 + k * 0.335, 0.66, 0.32, 0.30]); ax.set_xlim(-0.55, Lshow + 0.55); ax.set_ylim(-0.75, 0.75)
        ax.set_aspect("equal"); ax.set_axis_off()
        ax.add_patch(plt.Rectangle((-0.55, -0.75), Lshow + 1.1, 1.5, color=MAT["oxtop"], lw=0, zorder=0))
        t = 0.11
        ax.add_patch(plt.Rectangle((-0.55, -t), 0.55, 2 * t, color=MAT["si"], lw=0, zorder=1))
        ax.add_patch(plt.Rectangle((Lshow, -t), 0.55, 2 * t, color=MAT["si"], lw=0, zorder=1))
        z = 0.0
        while z < Lshow - 1e-9:
            a = min(f * P, Lshow - z)
            ax.add_patch(plt.Rectangle((z, -t), a, 2 * t, color=MAT["si"], lw=0, zorder=1))
            b = min((1 - f) * P, Lshow - z - a)
            if b > 0: ax.add_patch(plt.Rectangle((z + a, -t * 0.55), b, 1.1 * t, color=MAT["si"], alpha=0.55, lw=0, zorder=1))
            z += P
        arrow(ax, (-0.5, 0), (-0.05, 0), col=RED, lw=1.2, ms=7)
        if k == 0:
            th = np.radians(5.6)
            for zc in (0.4, 0.95, 1.5):
                for sg in (1, -1):
                    arrow(ax, (zc, sg * 0.16), (zc + 0.27 * np.sin(th), sg * (0.16 + 0.27 * np.cos(th))), col=BLUE, lw=1.0, ms=6)
            label(ax, Lshow + 0.32, -0.36, "radiated\nup and\ndown", fs=6.0, col=BLUE)
        elif k == 1:
            arrow(ax, (-0.05, -0.3), (-0.5, -0.3), col=BLUE, lw=1.2, ms=7)
            label(ax, -0.3, -0.45, "reflected", fs=6.2, col=BLUE)
            arrow(ax, (Lshow + 0.05, 0), (Lshow + 0.3, 0), col=RED, lw=0.7, ms=5)
        else:
            arrow(ax, (Lshow + 0.05, 0), (Lshow + 0.5, 0), col=RED, lw=1.2, ms=7)
            label(ax, Lshow / 2, -0.38, r"a uniform core of index $\approx n_\parallel$", fs=6.2, col=INK)
        label(ax, Lshow / 2, 0.66, title, fs=7.2, bold=True)
        label(ax, Lshow / 2, 0.46, cond, fs=6.6)
        label(ax, Lshow / 2, -0.62, "Λ = " + ptxt, fs=6.4, col=MUTED)
        ax.text(-0.53, 0.70, "abc"[k], fontsize=9.5, fontweight="bold", color=INK, va="top")
    # ---- (d) regime map
    ax = fig.add_axes([0.085, 0.08, 0.89, 0.50])
    y = np.linspace(nc, 3.6, 400); xb, xr, x2 = 1 / (2 * y), 1 / (y + nc), 1 / y
    ax.fill_betweenx(y, 0, xb, color=TEAL, alpha=0.13, lw=0)
    ax.fill_betweenx(y, xr, 0.8, color=BLUE, alpha=0.10, lw=0)
    ax.axhspan(1.0, nc, color=MUTED, alpha=0.12, lw=0)
    ax.plot(xb, y, color=AMBER, lw=1.8); ax.plot(xr, y, color=BLUE, lw=1.3); ax.plot(x2, y, color=AMBER, lw=1.0, ls=(0, (4, 2)))
    ax.text(0.06, 2.95, "subwavelength\n(no reflection,\nno radiation)", fontsize=6.8, color=TEAL, va="center")
    ax.text(0.60, 1.85, "diffraction:\nthe grating radiates", fontsize=6.8, color=BLUE, va="center")
    ax.text(0.17, 3.42, "first-order Bragg\n$\\Lambda = \\lambda/2n_\\mathrm{eff}$", fontsize=6.4, color=AMBER, va="center", ha="right")
    ax.annotate("", xy=(1 / (2 * 3.3), 3.3), xytext=(0.172, 3.38), arrowprops=dict(arrowstyle="-", color=AMBER, lw=0.6))
    ax.text(0.305, 3.42, "radiation onset\n$\\Lambda = \\lambda/(n_\\mathrm{eff} + n_c)$", fontsize=6.4, color=BLUE, va="center", ha="left")
    ax.annotate("", xy=(1 / (3.3 + nc), 3.3), xytext=(0.303, 3.38), arrowprops=dict(arrowstyle="-", color=BLUE, lw=0.6))
    ax.text(1 / 2.15 + 0.012, 2.15, "second-order Bragg,\nvertical emission", fontsize=6.4, color=AMBER, va="center", ha="left")
    ax.text(0.79, 1.22, f"not guided: $n_\\mathrm{{eff}} < n_c$ = {nc}", fontsize=6.6, color=MUTED, va="center", ha="right")
    pts = ((PER / 1550, NEFF, "Bragg grating\n(Section 14.1)", (-0.012, -0.16), "right"),
           (NGC[2] / 1550, (NGC[0] + NGC[1]) / 2, "grating coupler\n(Ch. 16)", (0.012, 0.16), "left"),
           (200 / 1550, 2.085, "SWG film\n(Example 14.4)", (0.012, -0.2), "left"))
    for xp, yp, txt, off, ha in pts:
        ax.plot(xp, yp, "o", color=INK, ms=4.5, zorder=5)
        ax.text(xp + off[0], yp + off[1], txt, fontsize=6.4, color=INK, ha=ha, va="center")
    ax.set_xlim(0, 0.8); ax.set_ylim(1.0, 3.6)
    finish(ax, r"Normalised frequency $\Lambda/\lambda$", r"Effective index $n_\mathrm{eff}$")
    ax.text(-0.075, 1.04, "d", transform=ax.transAxes, fontsize=9.5, fontweight="bold", color=INK)
    save(fig, "ch13_regimes")


def fig_emt():
    fig, (a, b) = plt.subplots(1, 2, figsize=FULL)
    f = np.linspace(0, 1, 201); p, q = rytov(NSI, NOX, f)
    a.plot(f, p, color=C1, label=r"$n_\parallel$ (field along the layers)")
    a.plot(f, q, color=C2, label=r"$n_\perp$ (field across them)")
    a.plot(f, f * NSI + (1 - f) * NOX, color=MUTED, lw=0.9, ls=":", label="linear average")
    p5, q5 = rytov(NSI, NOX, 0.5)
    for v, col in ((p5, C1), (q5, C2)):
        a.plot(0.5, v, "o", color=col, ms=4); a.annotate(f"{v:.2f}", (0.5, v), xytext=(6, -10 if col == C1 else 4), textcoords="offset points", fontsize=7, color=col)
    a.set_xlim(0, 1); a.set_ylim(1.3, 3.6)
    finish(a, "Duty cycle f (silicon fraction)", "Effective index", legend=True, loc="upper left")
    g = gap1(NSI, NOX, 0.5)
    u = np.linspace(1e-3, g[0] - 1e-6, 400)
    nB = np.arccos(half_trace(u, NSI, NOX, 0.5)) / (2 * np.pi * u)
    n2 = np.sqrt(p5**2 + (np.pi**2 / 3) * (u * 0.25)**2 * (NSI**2 - NOX**2)**2)
    b.axvspan(g[0], 0.25, color=AMBER, alpha=0.12, lw=0)
    b.text((g[0] + 0.25) / 2, 2.72, "stop\nband", fontsize=6.8, color=AMBER, ha="center")
    b.plot(u, nB, color=C1, label="exact Bloch index $K/k_0$")
    b.axhline(p5, color=C1, lw=0.9, ls=(0, (4, 2)), label=r"zeroth order $n_\parallel$")
    b.plot(u, n2, color=C3, lw=1.0, ls=":", label="with Rytov's second-order term")
    b.axvline(200 / 1550, color=MUTED, lw=0.7, ls=":")
    nb129 = np.arccos(half_trace(200 / 1550, NSI, NOX, 0.5)) / (2 * np.pi * 200 / 1550)
    b.annotate(f"Λ = 200 nm at 1550 nm\n{nb129:.2f}, {100*(nb129/p5-1):.0f} % above $n_\\parallel$", (200 / 1550, nb129), xytext=(-118, -14),
               textcoords="offset points", fontsize=6.6, color=INK, arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.6))
    b.set_xlim(0, 0.25); b.set_ylim(2.6, 3.3)
    finish(b, r"Normalised frequency $\Lambda/\lambda$", "Index", legend=True, loc="upper left")
    tag(a, "a"); tag(b, "b"); fig.tight_layout(w_pad=2.0)
    save(fig, "ch13_emt")


if __name__ == "__main__":
    numbers(do2d="--no2d" not in sys.argv)
    fig_regimes(); fig_emt()
