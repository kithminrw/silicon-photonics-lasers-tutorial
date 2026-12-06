"""Figures for Chapter 44 (quantum photonics on a chip).

Run from the repository root:   python -I -X utf8 figsrc/ch44_figs.py
Writes assets/figs/ch44_stats.svg, ch44_sfwm.svg, ch44_purity.svg, ch44_hom.svg, ch44_mesh.svg, ch44_snspd.svg,
ch44_budget.svg and ch44_qkd.svg, and prints the numbers they show. Models in ch44_quantum.py.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: F401,E402
from geomstyle import *     # noqa: F401,E402
import ch44_quantum as qm   # noqa: E402

LGREY = "#9AA5B8"


# ------------------------------------------------------------------ 44.1 photon statistics
def fig_stats():
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.3, 2.45), gridspec_kw=dict(width_ratios=[1, 1.1], wspace=0.38))
    n = np.arange(4)
    mu = 0.1
    pc = np.array([qm.poisson(k, mu) for k in n]); pt = np.array([qm.thermal(k, mu) for k in n])
    w = 0.26
    a1.bar(n - w, pc, w, color=BLUE, label="coherent (laser), μ = 0.1")
    a1.bar(n, pt, w, color=AMBER, label="one arm of a pair source, μ = 0.1")
    a1.bar([1 + w], [1.0], w, color=TEAL, label="ideal single photon")
    a1.set_yscale("log"); a1.set_ylim(1e-4, 200); a1.set_xticks(n); a1.set_yticks([1e-4, 1e-3, 1e-2, 1e-1, 1])
    a1.grid(axis="x", visible=False)
    finish(a1, xlabel="Photons in the pulse, n", ylabel="Probability P(n)")
    a1.legend(loc="upper right", fontsize=6.3, handlelength=1.0)
    tag(a1, "a")
    print("stats: coherent", np.round(pc, 5), "thermal", np.round(pt, 5))
    # (b) multi-photon share against brightness
    m = np.logspace(-3, 0.3, 300)
    pc1 = 1 - np.exp(-m); pcm = 1 - np.exp(-m) - m * np.exp(-m)
    pt1 = m / (1 + m); ptm = pt1 - m / (1 + m) ** 2
    a2.loglog(pc1, pcm / pc1, color=BLUE, label="coherent")
    a2.loglog(pt1, ptm / pt1, color=AMBER, label="thermal (pair source)")
    for mm, col in ((0.1, BLUE), (0.5, BLUE)):
        x = 1 - np.exp(-mm); y = (x - mm * np.exp(-mm)) / x
        a2.plot(x, y, "o", color=col, ms=3.5); a2.annotate(f"μ = {mm}", (x, y), xytext=(4, -9), textcoords="offset points", fontsize=6.5, color=col)
        print(f"  coherent mu {mm}: non-empty {x:.4f}, multi share {y:.4f}")
    x = 0.1 / 1.1; y = (x - 0.1 / 1.21) / x
    a2.plot(x, y, "o", color=AMBER, ms=3.5); a2.annotate("μ = 0.1", (x, y), xytext=(-34, 4), textcoords="offset points", fontsize=6.5, color=AMBER)
    a2.plot([1], [1.2e-3], marker="*", color=TEAL, ms=8, clip_on=False)
    a2.annotate("ideal single-\nphoton source", (1, 1.2e-3), xytext=(-62, 2), textcoords="offset points", fontsize=6.5, color=TEAL)
    a2.set_xlim(1e-3, 1.05); a2.set_ylim(1e-3, 1)
    finish(a2, xlabel="Probability of a non-empty pulse", ylabel="Share of non-empty pulses\nwith two or more photons")
    a2.legend(loc="upper left", fontsize=6.5)
    tag(a2, "b")
    savefig(fig, "ch44_stats")


# ------------------------------------------------------------------ 44.2 ring pair source
def draw_ring_source(ax):
    frameless(ax, xlim=(0, 10), ylim=(0, 3.2))
    R, w = 0.9, 0.12
    cx, cy = 2.6, 1.85
    wg_straight(ax, 0.2, 5.0, cy - R - 0.32, w)
    wg_ring(ax, cx, cy, R, w)
    yb = cy - R - 0.32
    arrow(ax, (0.25, yb - 0.28), (1.2, yb - 0.28), col=RED, lw=1.0)
    label(ax, 0.25, yb - 0.5, "pump in", col=RED, fs=FS_SMALL, ha="left")
    label(ax, 5.0, yb - 0.5, "pump, signal, idler out", col=INK, fs=FS_SMALL, ha="right")
    arrow(ax, (4.1, yb - 0.28), (4.95, yb - 0.28), col=INK, lw=1.0)
    label(ax, cx, cy, "Si ring\nR = 10 µm", col=INK, fs=FS_SMALL)
    label(ax, 5.0, 3.0, "schematic", col=MUTED, fs=6.0, ha="right", italic=True)
    # inset spectrum: resonances on a frequency axis
    x0, x1, y0 = 5.6, 9.9, 0.45
    ax.plot([x0, x1], [y0, y0], color=INK, lw=0.7)
    ax.annotate("", xy=(x1 + 0.05, y0), xytext=(x1 - 0.1, y0), arrowprops=dict(arrowstyle="-|>", color=INK, lw=0.7, mutation_scale=6))
    label(ax, x1, y0 - 0.45, "frequency", fs=FS_SMALL, ha="right")
    nus = np.linspace(x0 + 0.15, x1 - 0.25, 1200)
    centres = x0 + 0.35 + 0.6 * np.arange(7)
    hw = 0.035
    spec = sum(1 / (1 + ((nus - c) / hw) ** 2) for c in centres)
    ax.plot(nus, y0 + 0.35 * spec, color=LGREY, lw=0.7)
    kp = 3
    for k, (col, nm) in ((kp - 2, (BLUE, "idler")), (kp, (RED, "pump")), (kp + 2, (AMBER, "signal"))):
        c = centres[k]
        hgt = 1.9 if nm == "pump" else 1.1
        ax.plot([c, c], [y0, y0 + hgt], color=col, lw=2.0)
        label(ax, c, y0 + hgt + 0.18, nm, col=col, fs=FS_SMALL)
    label(ax, centres[kp], y0 - 0.2, "m", fs=FS_SMALL); label(ax, centres[kp + 2], y0 - 0.2, "m + 2", fs=FS_SMALL)
    label(ax, centres[kp - 2], y0 - 0.2, "m − 2", fs=FS_SMALL)
    label(ax, x0 + 0.1, 3.0, "2 ω$_p$ = ω$_s$ + ω$_i$", fs=FS, ha="left")
    dim(ax, (centres[kp], y0 + 2.2), (centres[kp + 2], y0 + 2.2), "2 FSR", fs=FS_SMALL, bg=None, text_off=(0, 0.17))


def fig_sfwm():
    fig = plt.figure(figsize=(6.3, 4.5))
    ax0 = fig.add_axes([0.0, 0.62, 1.0, 0.38])
    draw_ring_source(ax0)
    panel(ax0, "a", 0.0, 1.0)
    a1 = fig.add_axes([0.09, 0.08, 0.38, 0.44]); a2 = fig.add_axes([0.6, 0.08, 0.38, 0.44])
    P = np.logspace(-5, -2, 300)
    for QL, col in ((3e4, TEAL), (1e5, BLUE), (3e5, VIOLET)):
        r = qm.ring(P, QL, eta=0.5)
        ok = r["Pcirc"] <= 0.1
        a1.loglog(P[ok] * 1e3, r["Rbus"][ok], color=col, label=f"$Q_L$ = {QL:.0e}".replace("e+0", " × 10$^") + "$")
        a1.loglog(P[~ok] * 1e3, r["Rbus"][~ok], color=col, ls=":")
        Pk = 0.1 / r["B"]
        print(f"sfwm: Q_L {QL:.0e}: B {r['B']:.1f}, 100 mW circulating at {Pk * 1e3:.3f} mW in, rate there {qm.ring(Pk, QL, eta=0.5)['Rbus']:.2e}")
    a1.plot([1], [qm.ring(1e-3, 1e5, eta=0.5)["Rbus"]], "o", color=BLUE, ms=3.5)
    a1.set_xlim(1e-2, 10); a1.set_ylim(1e2, 1e12)
    finish(a1, xlabel="Pump power in the bus (mW)", ylabel="Pairs leaving the ring (s$^{-1}$)")
    a1.legend(loc="upper left", fontsize=6.3)
    a1.text(0.97, 0.05, "slope 2; dotted beyond\n100 mW in the ring", transform=a1.transAxes, ha="right", va="bottom", fontsize=6.3, color=MUTED)
    tag(a1, "b")
    for det, col, nm in (("snspd", BLUE, "SNSPDs"), ("spad", AMBER, "InGaAs SPADs")):
        d = qm.DET[det]
        cars = []
        Pc = np.logspace(-7, -2, 400)
        for p in Pc:
            r = qm.ring(p, 1e5, eta=0.5)
            cars.append(qm.car(r["Rbus"], qm.ETA_CH * d["eta"], qm.ETA_CH * d["eta"], d["dark"], qm.window(det, r["Gam"]), r["Gam"])[2])
        cars = np.array(cars)
        a2.loglog(Pc * 1e3, cars, color=col, label=nm)
        k = np.argmax(cars); a2.plot(Pc[k] * 1e3, cars[k], "o", color=col, ms=3.5)
        print(f"  CAR {det}: max {cars[k]:.3g} at {Pc[k] * 1e3:.4f} mW; at 0.1 mW {np.interp(-4, np.log10(Pc), cars):.0f}; at 1 mW {np.interp(-3, np.log10(Pc), cars):.1f}")
    a2.axhline(1, color=LGREY, lw=0.8)
    a2.set_xlim(1e-4, 10); a2.set_ylim(1, 1e7)
    finish(a2, xlabel="Pump power in the bus (mW)", ylabel="Coincidence-to-accidental ratio")
    a2.legend(loc="upper right", fontsize=6.3)
    a2.text(0.03, 0.05, "dark counts\nlimit", transform=a2.transAxes, fontsize=6.3, color=MUTED)
    a2.text(0.97, 0.36, "multiple\npairs limit", transform=a2.transAxes, fontsize=6.3, color=MUTED, ha="right")
    tag(a2, "c")
    savefig(fig, "ch44_sfwm")


# ------------------------------------------------------------------ 44.2 spectral purity
def fig_purity():
    fig = plt.figure(figsize=(6.3, 2.3))
    span = 6
    for k, dp in enumerate((0.3, 3.0)):
        ax = fig.add_axes([0.05 + 0.25 * k, 0.17, 0.2, 0.72])
        w, F = qm.jsa(dp, span=20, n=401)
        sel = np.abs(w) <= span
        A = np.abs(F[np.ix_(sel, sel)]); A /= A.max()
        ax.imshow(A.T, origin="lower", extent=(-span, span, -span, span), cmap=FIELD_CMAP, vmin=0, vmax=1, interpolation="bilinear")
        ax.set_xticks([-5, 0, 5]); ax.set_yticks([-5, 0, 5]); ax.grid(False)
        ax.set_xlabel("signal detuning / Γ", fontsize=7); ax.set_ylabel("idler detuning / Γ", fontsize=7)
        p = qm.purity(F)
        ax.set_title(f"pump {dp:g} Γ wide: purity {p:.2f}", fontsize=7.2, loc="left", color=INK)
        tag(ax, "ab"[k])
        print(f"purity panel {dp}: {p:.4f}")
    a3 = fig.add_axes([0.62, 0.17, 0.36, 0.72])
    dps = np.logspace(-1, 1.5, 26)
    ps = [qm.purity(qm.jsa(d)[1]) for d in dps]
    a3.semilogx(dps, ps, color=BLUE)
    a3.axhline(0.9167, color=MUTED, ls="--", lw=0.8)
    a3.text(0.11, 0.935, "short-pulse limit 0.92", fontsize=6.5, color=MUTED)
    a3.plot([3], [qm.purity(qm.jsa(3.0)[1])], "o", color=BLUE, ms=3.5)
    a3.set_ylim(0, 1); a3.set_xlim(0.1, 31.6)
    finish(a3, xlabel="Pump bandwidth / resonance linewidth Γ", ylabel="Spectral purity")
    tag(a3, "c")
    savefig(fig, "ch44_purity")


# ------------------------------------------------------------------ 44.3 HOM
def draw_hom(ax):
    frameless(ax, xlim=(0, 6), ylim=(0, 3.4))
    w = 0.1
    yu, yl, yc_u, yc_l = 2.5, 0.9, 1.78, 1.62
    for (y0, y1) in ((yu, yc_u), (yl, yc_l)):
        wg_straight(ax, 0.2, 1.2, y0, w)
        wg_sbend(ax, 1.2, y0, 1.0, y1 - y0, w)
        wg_straight(ax, 2.2, 3.4, y1, w)
        wg_sbend(ax, 3.4, y1, 1.0, y0 - y1, w)
        wg_straight(ax, 4.4, 5.2, y0, w)
    # delay: a loop on the lower input, drawn as a raised bump
    for y, col in ((yu, RED), (yl, RED)):
        ax.add_patch(Circle((0.55, y + 0.22), 0.09, fc=col, ec="none", zorder=5))
    label(ax, 0.55, yu + 0.52, "photon 1", fs=FS_SMALL, col=RED)
    label(ax, 0.55, yl - 0.32, "photon 2, delayed by δ", fs=FS_SMALL, col=RED, ha="left")
    dim(ax, (2.2, 1.25), (3.4, 1.25), "", lw=0.6)
    label(ax, 2.8, 1.05, "coupler, R : T", fs=FS_SMALL)
    for y, nm in ((yu, "D1"), (yl, "D2")):
        block(ax, 5.5, y, 0.5, 0.42, nm, fc="#F3F6FB", fs=FS_SMALL)
    wire(ax, [(5.75, yu), (5.88, yu), (5.88, 1.7)], arrow_end=False, lw=0.7)
    wire(ax, [(5.75, yl), (5.88, yl), (5.88, 1.7)], arrow_end=False, lw=0.7)
    label(ax, 5.88, 1.7, "&", fs=FS, bold=True, bg="white")
    label(ax, 3.0, 3.25, "both leave together: P(1,1) = (T − R)$^2$", fs=FS_SMALL, col=INK)
    note(ax, "schematic", loc="lower right")


def fig_hom():
    fig = plt.figure(figsize=(6.3, 4.3))
    ax0 = fig.add_axes([0.0, 0.58, 0.55, 0.42]); draw_hom(ax0); panel(ax0, "a", 0.0, 1.0)
    a1 = fig.add_axes([0.09, 0.09, 0.4, 0.4]); a2 = fig.add_axes([0.6, 0.09, 0.38, 0.4])
    # outcome bars beside the sketch
    a0 = fig.add_axes([0.66, 0.66, 0.32, 0.28])
    lab = ["(1,1)", "(2,0)", "(0,2)"]
    pd = [qm.hom(0.5, 0)[0], qm.hom(0.5, 0)[1], qm.hom(0.5, 0)[1]]
    pi = [qm.hom(0.5, 1)[0], qm.hom(0.5, 1)[1], qm.hom(0.5, 1)[1]]
    x = np.arange(3)
    a0.bar(x - 0.18, pd, 0.34, color=LGREY, label="distinguishable")
    a0.bar(x + 0.18, pi, 0.34, color=BLUE, label="identical")
    a0.set_xticks(x); a0.set_xticklabels(lab); a0.set_ylim(0, 0.62); a0.grid(axis="x", visible=False)
    finish(a0, ylabel="Probability"); a0.set_title("50 : 50 coupler, photons out of (D1, D2)", fontsize=6.8, loc="left", color=INK)
    a0.legend(loc="upper right", fontsize=6.0, handlelength=0.9)
    tag(a0, "b")
    d = np.linspace(-3, 3, 601)
    cases = [(0.5, 1.0, "gauss", BLUE, "-", "50 : 50, identical"), (0.5, 1.0, "ring", BLUE, "--", "50 : 50, ring photons"),
             (0.4, 1.0, "gauss", AMBER, "-", "60 : 40, identical"), (0.5, 0.894, "gauss", TEAL, "-", "50 : 50, purity 0.89")]
    for R, M0, shp, col, ls, nm in cases:
        M = M0 * (np.exp(-d ** 2) if shp == "gauss" else np.exp(-np.abs(d)))
        a1.plot(d, qm.hom(R, M)[0], color=col, ls=ls, label=nm)
        print(f"hom {nm}: P11(0) {qm.hom(R, M0)[0]:.4f}, baseline {qm.hom(R, 0)[0]:.3f}, V {qm.hom_vis(R, M0):.4f}")
    a1.set_xlim(-3, 3); a1.set_ylim(0, 0.62)
    finish(a1, xlabel="Delay δ / coherence time", ylabel="Coincidence probability P(1,1)")
    a1.legend(loc="lower left", fontsize=6.0, handlelength=1.6)
    tag(a1, "c")
    Rs = np.linspace(0.001, 0.999, 999)
    for M0, col, nm in ((1.0, BLUE, "identical"), (0.894, TEAL, "purity 0.89")):
        a2.plot(Rs, qm.hom_vis(Rs, M0), color=col, label=nm)
    for Rr, nm in ((0.48, "48 : 52"), (0.43, "43 : 57")):
        a2.plot([Rr], [qm.hom_vis(Rr, 1)], "o", color=BLUE, ms=3.2)
        a2.annotate(nm, (Rr, qm.hom_vis(Rr, 1)), xytext=(-30 if Rr < 0.45 else 4, -12 if Rr < 0.45 else 3), textcoords="offset points", fontsize=6.3, color=BLUE)
    a2.set_xlim(0, 1); a2.set_ylim(0, 1.05)
    finish(a2, xlabel="Power cross-coupling R", ylabel="Dip visibility")
    a2.legend(loc="lower center", fontsize=6.3)
    tag(a2, "d")
    savefig(fig, "ch44_hom")


# ------------------------------------------------------------------ 44.4 mesh fidelity
def fig_mesh():
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.3, 2.45), gridspec_kw=dict(wspace=0.36))
    sig = np.array([0.0, 0.01, 0.02, 0.03, 0.05, 0.07, 0.1])
    for N, col in ((4, TEAL), (8, BLUE), (16, VIOLET)):
        F = [1.0] + [qm.mesh_phase_fid(N, s, trials=200 if N < 16 else 80) for s in sig[1:]]
        a1.plot(sig, F, "o-", color=col, ms=3, label=f"N = {N}")
        print(f"mesh N {N}: F at 0.05 rad {F[4]:.4f}, at 0.1 rad {F[6]:.4f}")
    a1.set_xlim(0, 0.1); a1.set_ylim(0.85, 1.003)
    finish(a1, xlabel="Phase error σ (rad)", ylabel="Mean fidelity")
    a1.legend(loc="lower left", fontsize=6.5)
    tag(a1, "a")
    loss = np.array([0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1.0])
    for kind, col, nm in (("rect", TEAL, "rectangle"), ("tri", AMBER, "triangle")):
        F = [qm.mesh_loss_fid(6, l, kind, trials=120)[0] for l in loss]
        a2.plot(loss, 1 - np.array(F), "o-", color=col, ms=3, label=nm)
        print(f"mesh loss {nm}: 1-F at 0.2 dB {1 - F[2]:.2e}, at 0.5 dB {1 - F[4]:.2e}")
    Fb = qm.mesh_loss_fid(6, 0.5, "rect", balance=True, trials=40)[0]
    print(f"mesh loss balanced rectangle: 1-F at 0.5 dB {1 - Fb:.1e}")
    a2.set_yscale("log"); a2.set_ylim(1e-5, 0.1); a2.set_xlim(0, 1)
    a2.text(0.97, 1.6e-5, "rectangle with dummy losses:\nexactly 0 (off the scale)", ha="right", fontsize=6.3, color=BLUE)
    finish(a2, xlabel="Loss per MZI (dB)", ylabel="Infidelity 1 − F (6 × 6, post-selected)")
    a2.legend(loc="upper left", fontsize=6.5)
    tag(a2, "b")
    savefig(fig, "ch44_mesh")


# ------------------------------------------------------------------ 44.5 waveguide SNSPD
def fig_snspd():
    fig = plt.figure(figsize=(6.3, 2.35))
    # (a) cross-section, to scale: 500 x 220 nm Si strip, two 100 nm NbN wires, 5 nm thick (drawn 15 nm)
    ax = fig.add_axes([0.0, 0.08, 0.3, 0.84])
    frameless(ax, xlim=(-0.6, 0.6), ylim=(-0.32, 0.52))
    box(ax, -0.6, -0.32, 1.2, 0.32, "ox")
    cbox(ax, 0, 0, 0.5, 0.22, "si")
    for xc in (-0.12, 0.12):
        cbox(ax, xc, 0.22, 0.1, 0.015, "#3A4256", z=4)
    xx, yy = np.meshgrid(np.linspace(-0.6, 0.6, 241), np.linspace(-0.32, 0.52, 169))
    I = np.exp(-2 * (xx / 0.3) ** 2 - 2 * ((yy - 0.11) / 0.16) ** 2)
    ax.contour(xx, yy, I, levels=[np.exp(-2), 0.5], colors=[RED, RED], linewidths=0.6, linestyles=[":", "-"], zorder=5)
    dim(ax, (-0.25, -0.1), (0.25, -0.1), "500 nm", bg=MAT["si"])
    callout(ax, (0.12, 0.235), (0.02, 0.43), "NbN wires\n100 nm × 5 nm", fs=FS_SMALL, ha="left")
    label(ax, -0.45, -0.25, "SiO$_2$", fs=FS_SMALL)
    label(ax, 0.58, -0.3, "wire thickness ×3;\nmode contours illustrative", fs=5.8, col=MUTED, ha="right", va="bottom", italic=True)
    panel(ax, "a", 0.0, 0.92)
    # (b) top view, schematic
    ax2 = fig.add_axes([0.31, 0.08, 0.33, 0.84])
    frameless(ax2, xlim=(0, 10), ylim=(0, 6))
    wg_straight(ax2, 0.3, 9.6, 3.0, 0.9)
    ax2.plot([2.5, 8.6, 8.6, 2.5], [3.22, 3.22, 2.78, 2.78], color="#3A4256", lw=1.4, solid_joinstyle="miter")
    ax2.plot([2.5, 2.5], [3.22, 4.7], color="#3A4256", lw=1.4); ax2.plot([2.5, 2.5], [2.78, 1.3], color="#3A4256", lw=1.4)
    box(ax2, 1.6, 4.7, 1.8, 0.9, "metal", z=3); box(ax2, 1.6, 0.4, 1.8, 0.9, "metal", z=3)
    label(ax2, 2.5, 5.15, "bias +", fs=FS_SMALL); label(ax2, 2.5, 0.85, "ground", fs=FS_SMALL)
    arrow(ax2, (0.3, 3.75), (1.6, 3.75), col=RED, lw=1.0); label(ax2, 0.3, 4.15, "photon", col=RED, fs=FS_SMALL, ha="left")
    dim(ax2, (2.5, 2.05), (8.6, 2.05), "absorbing length L", bg=None, text_off=(0, -0.42))
    note(ax2, "schematic", loc="lower right")
    panel(ax2, "b", 0.0, 0.92)
    # (c) absorbed fraction against length
    a3 = fig.add_axes([0.73, 0.2, 0.25, 0.68])
    Lw = np.linspace(0, 100, 201)
    for adb, col in ((0.1, AMBER), (0.25, BLUE)):
        a3.plot(Lw, 1 - qm.lin(adb * Lw), color=col, label=f"{adb} dB/µm")
    a3.axhline(0.9, color=LGREY, lw=0.7, ls="--")
    a3.set_xlim(0, 100); a3.set_ylim(0, 1)
    finish(a3, xlabel="Length L (µm)", ylabel="Share absorbed")
    a3.legend(loc="lower right", fontsize=6.3)
    tag(a3, "c")
    print(f"snspd: 0.25 dB/um reaches 90 % at {10 / 0.25:.0f} um; 0.1 dB/um at {10 / 0.1:.0f} um")
    savefig(fig, "ch44_snspd")


# ------------------------------------------------------------------ 44.6 loss budget
def fig_budget():
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.3, 2.5), gridspec_kw=dict(width_ratios=[1, 1.15], wspace=0.42))
    k = np.arange(0, 101)
    for ldb, col in ((0.05, TEAL), (0.1, BLUE), (0.2, AMBER), (0.5, RED)):
        a1.semilogy(k, qm.lin(ldb * k) ** 6, color=col, label=f"{ldb} dB each")
    a1.axvline(30, color=LGREY, lw=0.7, ls="--")
    a1.set_xlim(0, 100); a1.set_ylim(1e-8, 1.5)
    finish(a1, xlabel="Components on each photon's path, k", ylabel="All six photons survive")
    a1.legend(loc="lower left", fontsize=6.3)
    tag(a1, "a")
    # (b) per-photon budget for WE 44.3
    rows = [("0.2 dB parts", 0.2), ("0.1 dB parts", 0.1)]
    seg = lambda l: [("input coupler", 1.5, LGREY), (f"30 parts", 30 * l, AMBER if l == 0.2 else BLUE), ("output coupler", 1.5, LGREY),
                     ("SNSPD", qm.db(0.9), TEAL)]
    for i, (nm, l) in enumerate(rows):
        x = 0
        for s, v, col in seg(l):
            a2.barh(i, v, left=x, color=col, edgecolor="white", lw=0.6, height=0.55)
            if v > 1.0:
                a2.text(x + v / 2, i, f"{v:.1f}", ha="center", va="center", fontsize=6.3, color=INK)
            x += v
        six = qm.lin(x) ** 6
        a2.text(x + 0.2, i, f"{x:.2f} dB\nsix: {six * 1e6:.1f} per million" if six < 1e-4 else f"{x:.2f} dB\nsix: {six * 1e6:.0f} per million",
                va="center", fontsize=6.3, color=INK)
        print(f"budget {nm}: {x:.2f} dB per photon, six {six:.3e}")
    a2.set_yticks([0, 1]); a2.set_yticklabels([r[0] for r in rows]); a2.set_xlim(0, 16); a2.set_ylim(-0.6, 1.9)
    a2.grid(axis="y", visible=False); a2.invert_yaxis()
    from matplotlib.patches import Patch
    a2.legend(handles=[Patch(fc=LGREY, label="couplers"), Patch(fc=AMBER, label="30 parts"), Patch(fc=TEAL, label="detector")],
              loc="lower right", fontsize=6.0, ncol=3, handlelength=0.9, columnspacing=0.8)
    finish(a2, xlabel="Loss on one photon's path (dB)")
    tag(a2, "b")
    savefig(fig, "ch44_budget")


# ------------------------------------------------------------------ 44.7 QKD
def fig_qkd():
    fig = plt.figure(figsize=(6.3, 2.6))
    ax = fig.add_axes([0.0, 0.05, 0.56, 0.9])
    frameless(ax, xlim=(0, 11), ylim=(0, 5.2), equal=False)
    ax.add_patch(FancyBboxPatch((1.55, 0.55), 9.25, 4.1, boxstyle="round,pad=0,rounding_size=0.15", fc="#F6F8FC", ec=MUTED, lw=0.7, ls="--", zorder=0))
    label(ax, 10.7, 4.4, "transmitter chip", fs=FS_SMALL, col=MUTED, ha="right")
    block(ax, 0.75, 2.6, 1.2, 0.8, "laser", fs=FS_SMALL)
    y = 2.6
    wire(ax, [(1.35, y), (2.0, y)], col=RED, arrow_end=False)
    # intensity MZM
    def mzi_draw(x0, x1, yc, dy, col=INK):
        ax.plot([x0, x0 + 0.35, x1 - 0.35, x1], [yc, yc + dy, yc + dy, yc], color=RED, lw=1.1)
        ax.plot([x0, x0 + 0.35, x1 - 0.35, x1], [yc, yc - dy, yc - dy, yc], color=RED, lw=1.1)
    mzi_draw(2.0, 3.9, y, 0.45)
    box(ax, 2.55, y + 0.52, 0.8, 0.14, "metal", z=3)
    label(ax, 2.95, y + 1.05, "intensity\n(decoy levels)", fs=FS_SMALL)
    wire(ax, [(3.9, y), (4.4, y)], col=RED, arrow_end=False)
    # unbalanced MZI for time-bin encoding with a phase modulator
    ax.plot([4.4, 4.75, 6.65, 7.0], [y, y + 0.45, y + 0.45, y], color=RED, lw=1.1)
    ax.plot([4.4, 4.75, 5.0, 5.0, 6.4, 6.4, 6.65, 7.0], [y, y - 0.45, y - 0.45, y - 1.25, y - 1.25, y - 0.45, y - 0.45, y], color=RED, lw=1.1)
    box(ax, 5.3, y + 0.52, 0.8, 0.14, "metal", z=3)
    label(ax, 5.7, y + 1.05, "phase\n(basis, bit)", fs=FS_SMALL)
    label(ax, 5.7, y - 1.55, "delay: early and late time bins", fs=FS_SMALL)
    wire(ax, [(7.0, y), (7.6, y)], col=RED, arrow_end=False)
    block(ax, 8.2, y, 1.1, 0.75, "VOA", fs=FS_SMALL)
    wire(ax, [(8.75, y), (9.3, y)], col=RED, arrow_end=False)
    ax.plot([9.3, 9.6], [y, y - 0.5], color=RED, lw=0.9); block(ax, 9.75, y - 0.95, 0.65, 0.5, "PD", fs=FS_SMALL)
    label(ax, 9.75, y - 1.45, "power monitor", fs=FS_SMALL)
    wire(ax, [(9.3, y), (11.0, y)], col=RED)
    label(ax, 10.3, y + 0.35, "μ ≈ 0.5", fs=FS_SMALL, col=RED)
    label(ax, 0.75, 1.9, "1 mW,\n1 GHz", fs=FS_SMALL)
    note(ax, "schematic", loc="lower left")
    panel(ax, "a", 0.0, 1.0)
    a2 = fig.add_axes([0.66, 0.18, 0.32, 0.72])
    Ls = np.arange(0, 340, 2.0)
    for det, col, nm in (("snspd", BLUE, "SNSPDs"), ("spad", AMBER, "InGaAs SPADs")):
        r = np.array([qm.bb84_rate(L, **qm.QKD[det])[0] for L in Ls]) * 1e9
        ok = r > 0
        a2.semilogy(Ls[ok], r[ok], color=col, label=nm)
        print(f"qkd {det}: reach {Ls[ok].max():.0f} km; 50 km {np.interp(50, Ls, r):.3g} b/s; 100 km {np.interp(100, Ls, r):.3g}")
    a2.set_xlim(0, 340); a2.set_ylim(1e1, 1e9)
    finish(a2, xlabel="Fibre length (km)", ylabel="Secure key rate (bit/s)")
    a2.legend(loc="upper right", fontsize=6.3)
    tag(a2, "b")
    savefig(fig, "ch44_qkd")


if __name__ == "__main__":
    fig_stats(); fig_sfwm(); fig_purity(); fig_hom(); fig_mesh(); fig_snspd(); fig_budget(); fig_qkd()
