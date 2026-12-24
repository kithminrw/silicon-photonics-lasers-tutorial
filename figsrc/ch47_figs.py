"""ch47_figs.py -- Chapter 47 (beam steering and LiDAR).

Writes ch47_budget.svg, ch47_array.svg, ch47_steer.svg, ch47_chirp.svg and prints every number the chapter quotes.
"""
from figstyle import *
from geomstyle import *
from math import pi, sqrt, exp, log10, log, degrees, asin, radians

LAM, C0, HNU = 1.55e-6, 2.998e8, 6.626e-34 * 2.998e8 / 1.55e-6
db = lambda x: 10 * np.log10(x)


def echo(P, rho, A, R, eta): return P * rho * A * eta / (pi * R**2)
def snr(P, rho, A, R, eta, T): return echo(P, rho, A, R, eta) * T / HNU


def af(x, phase, u):
    """|array factor|^2 of emitters at x (in wavelengths) with given phases, normalised to 1 for perfect phases; u = sin(angle)"""
    return np.abs(np.exp(1j * (2 * pi * np.outer(u, x) - phase)).mean(1))**2


def sparse(N, dmean, seed=0, tries=60, dmin=2.0):
    """random pitches (um) between dmin and 2 dmean - dmin; keeps the trial whose highest side lobe is lowest"""
    rng = np.random.default_rng(seed); u = np.linspace(0, 1, 6001); best = None
    for _ in range(tries):
        x = np.r_[0, np.cumsum(rng.uniform(dmin, 2 * dmean - dmin, N - 1))] / 1.55
        p = af(x, 0, u); s = p[u > 1.6 / (x[-1])].max()
        if best is None or s < best[0]: best = (s, x)
    return best


def numbers():
    print("== 47.1 budget"); D = 5e-3; A = D * D
    P, rho, R, eta = 10e-3, 0.1, 100, 0.1
    f = rho * A / (pi * R**2); Pr = echo(P, rho, A, R, eta); print(f"  fraction {f:.2e} ({db(f):.0f} dB); P_r {Pr:.2e} W ({db(Pr/1e-3):.0f} dBm); photons/s {Pr/HNU:.2e}; in 10 us {Pr*1e-5/HNU:.1f} -> {db(Pr*1e-5/HNU):.1f} dB; 40 us {Pr*4e-5/HNU:.0f} -> {db(Pr*4e-5/HNU):.1f} dB")
    print(f"  photons sent in 40 us {P*4e-5/HNU:.2e}")
    from scipy.stats import ncx2
    for bins, pfa in ((1000, 1e-3), (400, 1e-3)): th = log(bins / pfa); print(f"  threshold for {bins} bins, 1e-3: {th:.1f} photons ({db(th):.1f} dB)", {s: round(float(ncx2.sf(2 * th, 2, 2 * s)), 3) for s in (10, 13.8, 20, 25, 30)}, "speckled", {s: round(exp(-th / (1 + s)), 2) for s in (20, 25, 100, 250)})
    for D_ in (1e-3, 5e-3, 25e-3):
        bw = 0.886 * LAM / D_; need = 25; T = 40e-6; Rm = sqrt(P * rho * D_**2 * eta * T / HNU / need / pi)
        print(f"  D {D_*1e3:.0f} mm: beam {bw*1e3:.3f} mrad = {degrees(bw):.4f} deg, spot at 100 m {bw*100*1e3:.0f} mm, 2D^2/lam {2*D_**2/LAM:.0f} m, range for 25 photons in 40 us {Rm:.0f} m")
    print("== 47.2 arrays")
    for d in (0.775, 1.3, 2.0, 4.0): print(f"  pitch {d}: lobe-free +/-{degrees(asin(min(1, 1.55/2/d))):.1f} deg, emitters in 5 mm {5000/d:.0f}, in 1 mm {1000/d:.0f}")
    ng, th = 4.18, radians(10); print(f"  wavelength steering {degrees((ng-np.sin(th))/1550/np.cos(th)):.3f} deg/nm; 100 nm -> {100*degrees((ng-np.sin(th))/1550/np.cos(th)):.1f} deg")
    print("== 47.3 phase errors"); rng = np.random.default_rng(3)
    for s in (0.057, 0.2, 0.46, 0.5, 1.0, 1.5):
        g = [abs(np.exp(1j * rng.normal(0, s, 512)).mean())**2 for _ in range(600)]
        print(f"  sigma {s}: exp(-s2) {exp(-s*s):.3f} ({db(exp(-s*s)):.2f} dB), Monte Carlo {np.mean(g):.3f}; side floor N=512 {db((1-exp(-s*s))/512/exp(-s*s)):.1f} dB, N=64 {db((1-exp(-s*s))/64/exp(-s*s)):.1f} dB")
    print(f"  feed of 5 mm: {0.29/sqrt(2)*sqrt(5):.2f} rad; 5 bits: {2*pi/32/sqrt(12):.3f} rad; 3 bits {2*pi/8/sqrt(12):.3f}")
    for n, p in ((512, 25.6), (512, 4.3), (512, 1.7)): print(f"  {n} heaters at {p} mW/pi, average pi: {n*p/1e3:.2f} W")
    print("== 47.4 sparse"); s, x = sparse(128, 5.6); print(f"  128 emitters, mean pitch 5.6 um: aperture {x[-1]*1.55:.0f} um, beam {degrees(0.886/x[-1]):.3f} deg, worst side lobe {db(s):.1f} dB, 1/N {db(1/128):.1f} dB, fraction in beam ~ {0.775/5.6:.2f}")
    print(f"  uniform 5.6 um lobes at +/-{degrees(asin(1.55/5.6)):.1f} deg")
    print("== 47.5 focal plane"); print(f"  128 x 0.6 deg = {128*0.6:.0f} deg; 70/128 = {70/128:.2f} deg; beam 0.05: fill {0.05/0.55:.2f}; 14 stages of 1x2 for 16384: {log(16384)/log(2):.0f}")
    print("== 47.6 FMCW"); B, T, R, v = 1e9, 40e-6, 100, 30
    fr = 2 * R * B / (C0 * T); fd = 2 * v / LAM; print(f"  B 1 GHz, T 40 us: f_R {fr/1e6:.2f} MHz, f_D(30 m/s) {fd/1e6:.1f} MHz, up {(fr-fd)/1e6:.1f}, down {(fr+fd)/1e6:.1f}; bin {1/T/1e3:.0f} kHz = {C0/2/B*100:.0f} cm; speed step {LAM/2/T:.3f} m/s; T=10 us f_R {2*R*B/C0/1e-5/1e6:.1f}")
    for dn in (30e3, 100e3, 300e3, 480e3): tau = 2 * R / C0; print(f"  linewidth {dn/1e3:.0f} kHz: peak keeps {exp(-2*pi*dn*tau):.2f} ({db(exp(-2*pi*dn*tau)):.1f} dB)")
    print(f"  curvature limit 1/(8 R/dR) = {1/(8*100/0.15):.1e}")
    t = np.arange(2**15) / 2**15 * T; tau = 2 * R / C0
    for e in (0, 1.9e-4, 1e-3, 1e-2):
        ph = lambda t: 2 * pi * B * T * ((t / T)**2 / 2 + 4 * e * ((t / T)**2 / 2 - (t / T)**3 / 3)); s_ = np.abs(np.fft.fft(np.hanning(t.size) * np.exp(1j * (ph(t) - ph(t - tau))), 8 * t.size))**2
        k = s_.argmax(); w = (s_ > s_.max() / 2).sum() / 8; print(f"  curvature {e}: width {w:.1f} bins = {w*C0/2/B*100:.0f} cm, peak {db(s_.max()/ (np.hanning(t.size).sum())**2):.1f} dB")
    print(f"  precision at 25 photons: {0.15*sqrt(6)/2/pi/5*100:.1f} cm; pulsed: 20 pA/rtHz in 100 MHz = {20e-12*1e4*1e6:.2f} uA, 5 ns pulse {20e-12*1e4/0.9*5e-9/HNU:.0f} photons")
    print("== 47.8 sensor"); pts = 400 * 100 * 10; print(f"  40 x 10 deg at 0.1 deg, 10 frames/s: {pts} points/s; one beam at 40+40 us: {1/80e-6:.0f}; beams {pts*80e-6:.0f}; at 40 us {pts*40e-6:.0f}")


def fig_budget():
    fig, ax = plt.subplots(figsize=(5.4, 2.8)); R = np.logspace(0.7, 3, 200)
    for D, c in ((1e-3, BLUE), (5e-3, TEAL), (25e-3, AMBER)):
        for T, ls in ((40e-6, "-"), (10e-6, ":")): ax.loglog(R, snr(10e-3, 0.1, D * D, R, 0.1, T), color=c, ls=ls, label=f"{D*1e3:.0f} mm aperture" if ls == "-" else None)
    ax.axhline(25, color=RED, lw=1.0, ls="--", label="25 photons")
    y = snr(10e-3, 0.1, 25e-6, 100, 0.1, 40e-6); ax.plot(100, y, "o", color=TEAL, ms=4.5)
    ax.set_xlim(5, 1000); ax.set_ylim(0.3, 1e6); ax.set_xticks([10, 100, 1000]); ax.set_xticklabels(["10 m", "100 m", "1 km"]); ax.plot([], [], color=MUTED, ls=":", label="10 µs instead of 40 µs")
    finish(ax, "range", "photons detected per measurement"); ax.legend(fontsize=7, loc="upper right"); save(fig, "ch47_budget")


def fig_array():
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.5, 2.7)); th = np.linspace(-60, 60, 6001); u = np.sin(np.radians(th)); rng = np.random.default_rng(5); e = rng.normal(0, 1, 64); x = np.arange(64) * 0.5
    for s, c, z in ((1.0, RED, 1), (0.46, AMBER, 2), (0.0, BLUE, 3)): a.plot(th, db(np.maximum(af(x, s * e, u), 1e-6)), color=c, lw=0.7 if s else 0.8, label=f"σ = {s:g} rad" if s else "perfect", zorder=z)
    a.set_ylim(-50, 3); a.set_xlim(-60, 60); finish(a, "angle (degrees)", "power (dB)"); a.legend(fontsize=6.6, loc="upper right", ncol=1); tag(a, "(a)")
    s, xs = sparse(128, 5.6); u2 = np.sin(np.radians(th)); xu = np.arange(128) * 5.6 / 1.55
    b.plot(th, db(np.maximum(af(xu, 0, u2), 1e-6)), color=RED, lw=0.7, label="equal pitch, 5.6 µm"); b.plot(th, db(np.maximum(af(xs, 0, u2), 1e-6)), color=BLUE, lw=0.7, label="varied pitch, same mean")
    b.set_ylim(-40, 10); b.set_yticks([-40, -30, -20, -10, 0]); b.set_xlim(-60, 60); finish(b, "angle (degrees)", "power (dB)"); b.legend(fontsize=6.6, loc="upper center", ncol=2, columnspacing=1); tag(b, "(b)"); fig.tight_layout(w_pad=1.4); save(fig, "ch47_array")


def fig_steer():
    fig = plt.figure(figsize=(6.6, 2.9))
    # (a) phased array: every emitter is lit, the phases tilt the wave
    ax = fig.add_axes([0, 0, 0.5, 1]); ax.set_xlim(-5, 5); ax.set_ylim(-3.2, 4.9); ax.set_axis_off(); ax.set_aspect("equal")
    xs = np.linspace(-2.8, 2.8, 8); t = radians(20)
    def tree(x0, x1, y0, lev):
        m = (x0 + x1) / 2
        if lev == 0: return m
        q = (x1 - x0) / 4
        for s in (-1, 1):
            X, Y = sbend_xy(0, 0, 0.55, s * q, 40); ax.plot(m + Y, y0 + X, color=MAT["si"], lw=1.8, solid_capstyle="round", zorder=2); tree(x0 if s < 0 else m, m if s < 0 else x1, y0 + 0.55, lev - 1)
    ax.plot([0, 0], [-3.1, -2.7], color=MAT["si"], lw=1.8, zorder=2); tree(-3.2, 3.2, -2.7, 3)
    for i, x in enumerate(xs):
        ax.plot([x, x], [-1.05, 0], color=MAT["si"], lw=1.8, zorder=2); box(ax, x - 0.2, -0.78, 0.4, 0.4, "tin", z=3); box(ax, x - 0.17, -0.12, 0.34, 0.24, "metal", z=3)
    for k in range(1, 6):
        c = np.array([sin_ := np.sin(t), np.cos(t)]) * 0.62 * k; dxy = np.array([np.cos(t), -np.sin(t)]) * 2.7; ax.plot([c[0] - dxy[0], c[0] + dxy[0]], [c[1] + 0.95 - dxy[1], c[1] + 0.95 + dxy[1]], color=RED, lw=1.1, alpha=0.75, zorder=1)
    arrow(ax, (1.25, 4.15 - 0.55), (1.25 + 1.2 * np.sin(t), 4.15 - 0.55 + 1.2 * np.cos(t)), col=RED, lw=1.3)
    label(ax, -4.9, 4.65, "(a) phased array", bold=True, fs=7.8, ha="left"); label(ax, 4.9, -0.58, "a phase\non every\nemitter", fs=6.4, ha="right"); label(ax, 0.3, -2.95, "light in", fs=6.4, ha="left"); label(ax, -4.9, 0.0, "emitters", fs=6.4, ha="left")
    # (b) focal-plane switch array: one emitter is lit, the lens turns its position into an angle
    ax = fig.add_axes([0.5, 0, 0.5, 1]); ax.set_xlim(-5, 5); ax.set_ylim(-3.2, 4.9); ax.set_axis_off(); ax.set_aspect("equal"); f = 2.5; yl = 1.0; ye = yl - f
    for i, x in enumerate(np.linspace(-2.1, 2.1, 8)):
        on = i == 2; box(ax, x - 0.19, ye - 0.12, 0.38, 0.24, "metal" if on else "al", z=3); ax.plot([x, x], [-2.45, ye - 0.12], color=RED if on else MAT["si"], lw=1.8, zorder=2)
    ax.plot([-2.9, -0.9], [-2.45, -2.45], color=RED, lw=1.8, zorder=2); ax.plot([-0.9, 2.4], [-2.45, -2.45], color=MAT["si"], lw=1.8, zorder=1.5)
    xe = np.linspace(-2.1, 2.1, 8)[2]; w = 1.15; s = -xe / f
    poly(ax, [(xe, ye), (-w, yl), (w, yl)], RED, alpha=0.16, z=0); H = 3.2; poly(ax, [(-w, yl), (w, yl), (w + s * H, yl + H), (-w + s * H, yl + H)], RED, alpha=0.16, z=0)
    ax.add_patch(Ellipse((0, yl), 4.4, 0.52, fc=MAT["glass"], ec=INK, lw=0.8, zorder=2)); arrow(ax, (s * 0.5, yl + 0.5), (s * 3.0, yl + 3.0), col=RED, lw=1.3)
    ax.plot([0, 0], [ye, yl + 3.2], color=MUTED, lw=0.6, ls=(0, (4, 3)), zorder=1); dim(ax, (3.1, ye), (3.1, yl), "f", fs=7); ax.plot([2.4, 3.3], [ye, ye], color=MUTED, lw=0.5); ax.plot([2.25, 3.3], [yl, yl], color=MUTED, lw=0.5)
    label(ax, -4.9, 4.65, "(b) focal-plane switch array", bold=True, fs=7.8, ha="left"); label(ax, -2.45, yl, "lens", fs=6.4, ha="right"); label(ax, -2.5, ye, "emitters", fs=6.4, ha="right"); label(ax, 0.3, -2.95, "switches light one emitter at a time", fs=6.4)
    save(fig, "ch47_steer")


def fig_chirp():
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.5, 2.6), gridspec_kw=dict(width_ratios=[1.15, 1])); T = 40.0; t = np.linspace(0, 2 * T, 2001); tri = lambda t: np.where(t < T, t / T, 2 - t / T)
    tau, fd = 7.0, 0.07                                         # exaggerated for the drawing
    a.plot(t, tri(t), color=BLUE, label="light sent"); tt = t[t > tau]; a.plot(tt, tri(tt - tau) + fd, color=RED, label="echo, approaching target")
    for x, s in ((20, "$f_R - f_D$"), (60, "$f_R + f_D$")):
        y0, y1 = tri(np.array([x]))[0], tri(np.array([x - tau]))[0] + fd; a.annotate("", (x, y1), (x, y0), arrowprops=dict(arrowstyle="<|-|>", color=INK, lw=0.7, mutation_scale=5, shrinkA=0, shrinkB=0)); a.text(x + 2.5, (y0 + y1) / 2 + (-0.12 if x < T else 0.05), s, fontsize=7, color=INK, va="center")
    a.set_ylim(0, 1.42); a.set_yticks([0, 1]); a.set_yticklabels(["0", "B"]); a.set_xticks([0, 40, 80]); a.set_xlim(0, 80); finish(a, "time (µs)", "optical frequency"); a.legend(fontsize=6.6, loc="upper center", ncol=2, columnspacing=1); tag(a, "(a)")
    rng = np.random.default_rng(12); B, Ts, R, v, n = 1e9, 40e-6, 100, 5.0, 25; fR, fD = 2 * R * B / (C0 * Ts), 2 * v / LAM; k = np.arange(0, 1200)
    for f0, c, lab in ((fR - fD, BLUE, "up-sweep"), (fR + fD, AMBER, "down-sweep")):
        x0 = f0 * Ts; A = np.sqrt(n) * np.sinc(k - x0) * np.exp(1j * 1.0) + (rng.normal(size=k.size) + 1j * rng.normal(size=k.size)) / sqrt(2); b.plot(k / Ts / 1e6, np.abs(A)**2, color=c, lw=0.8, label=lab)
    b.axhline(13.8, color=RED, lw=0.8, ls="--"); b.text(29.6, 14.6, "threshold", fontsize=6.6, color=RED, ha="right"); b.set_xlim(0, 30); b.set_ylim(0, 45); finish(b, "beat frequency (MHz)", "power (noise = 1)"); b.legend(fontsize=6.6, loc="upper left"); tag(b, "(b)")
    print(f"  fig chirp: f_R {fR/1e6:.2f} MHz, f_D {fD/1e6:.2f} MHz, peaks {(fR-fD)/1e6:.2f} and {(fR+fD)/1e6:.2f}"); fig.tight_layout(w_pad=1.4); save(fig, "ch47_chirp")


if __name__ == "__main__":
    numbers(); fig_budget(); fig_array(); fig_steer(); fig_chirp()
