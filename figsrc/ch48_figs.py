"""ch48_figs.py -- Chapter 48 (electronics meets photonics: integration and co-packaged optics).

Writes ch48_assemblies.svg, ch48_joint.svg, ch48_edge.svg, ch48_matrix.svg and prints every number the chapter quotes.
The receiver noise is that of the front end of Section 22.8 (ch21_rx.py), recomputed for each joint's capacitance.
"""
from figstyle import *
from geomstyle import *
from math import pi, sqrt, log10, ceil
import ch21_rx as rx

E0 = 8.854e-12
pad = lambda a, h: E0 * 3.9 * a * a / h                       # square pad of side a over oxide of thickness h
CPD, CTIA, CMOD = 22e-15, rx.C_I, 20e-15
JOINTS = [("monolithic", 0.0, 0.0), ("hybrid bond", 3e-15, 1e-12), ("micro-bump", 15e-15, 20e-12), ("wire bond", 2 * pad(75e-6, 4e-6), 1e-9)]
COL = {"monolithic": TEAL, "hybrid bond": BLUE, "micro-bump": AMBER, "wire bond": RED}


def noise(cj): return rx.rx_noise(rx.F_TIA, rx.F_LA, CT=CPD + CTIA + cj)["tot"]


def numbers():
    print("== 48.1 wires"); cw = 0.2e-12
    for l in (0.05, 1, 5): print(f"  on-chip/package wire {l} mm: {cw*l*1e15:.0f} fF, CV2/4 at 0.8 V {cw*l*0.64/4*1e15:.1f} fJ/bit")
    print("== 48.2 joints"); print(f"  pads over 4 um oxide: 75 um {pad(75e-6,4e-6)*1e15:.1f} fF, 40 um {pad(40e-6,4e-6)*1e15:.1f} fF, 5 um {pad(5e-6,4e-6)*1e15:.2f} fF; C_TIA {CTIA*1e15:.1f}")
    ref = noise(15e-15)
    for n, c, l in JOINTS:
        i = noise(c); d = 10 * log10(i / ref); las = 1.33 * 10**(d / 10)
        print(f"  {n:12s} joint {c*1e15:5.1f} fF, C_T {1e15*(CPD+CTIA+c):.0f} fF, noise {i*1e6:.2f} uA, sensitivity {-11.6+d:.1f} dBm ({d:+.1f} dB), laser {las:.2f} pJ/b, modulator CV2/4 at 2 V {(CMOD+c)*4/4*1e15:.0f} fJ, link {3.65-1.33-0.02+las+(CMOD+c)*1e12:.2f} pJ/b")
    for c in (0, 3, 15, 50, 98, 150): print(f"    joint {c}: {noise(c*1e-15)*1e6:.3f} uA; linear fit {2.28+0.0567*c:.3f}")
    for p in (100, 50, 10, 4): print(f"  pitch {p} um: {1e6/p/p:.0f} per mm2, {1000/p:.0f} per mm of edge")
    print("== 48.4 edge")
    for S in (51.2e12,):
        for f, lab in ((200e9, "4 x 50G"), (800e9, "8 x 100G"), (1600e9, "16 x 100G")): n = 2 * S / f; print(f"  {lab}: {n:.0f} fibres, {n*0.127:.1f} mm at 127 um, {n*0.25:.0f} mm at 250; {f/0.127/1e12:.2f} Tb/s/mm")
        print(f"  4 x 25 mm edge: {S/100/1e9:.0f} Gb/s/mm each way; at 1 pJ/bit both ways? {S*1e-12:.1f} W per pJ/bit")
    print(f"  electrical: 51.2T at 15 pJ/b {51.2*15:.0f} W, at 5 pJ/b {51.2*5:.0f} W, at 3.65: {51.2*3.65:.0f} W; ")
    print("== 48.5 matrix"); 
    for r_, lab in ((16, "plain"), (184, "undercut")): tau = r_ / 2.197; print(f"  {lab}: rise {r_} us -> tau {tau:.1f} us; 1 % ripple frame {0.01*tau*1e3:.0f} ns, row slot of 32: {0.01*tau*1e3/32:.1f} ns, of 3: {0.01*tau*1e3/3:.0f} ns")
    print(f"  32x32: 64 wires for 1024; pulse power {32*25.6:.0f} mW for 25.6 mW average; undercut {32*4.3:.0f} mW; bumps 1024 at 50 um: {1024*0.05**2:.1f} mm2")
    # check the ripple rule with an RC model
    tau, M = 7.28, 32
    for frame in (0.073, 0.73, 7.3):
        t = np.arange(0, 400) / 400 * frame; a = np.exp(-frame / tau); on = frame / M
        x0 = M * (np.exp(on / tau) - 1) * a / (1 - a); y = np.where(t < on, M - (M - x0) * np.exp(-t / tau), 0); y1 = M - (M - x0) * np.exp(-on / tau); y = np.where(t < on, y, y1 * np.exp(-(t - on) / tau)); print(f"    frame {frame} us: ripple {100*(y.max()-y.min())/np.mean(y):.1f} % peak to peak, rule {100*frame/tau:.1f} %")
    print("== 48.6 heat"); print(f"  20 K: {20*75/1000:.1f} nm, {20*0.075/0.27:.1f} mW per ring")
    print("== 48.7 yield")
    for y, n in ((0.98, 16), (0.99, 16), (0.9, 16)): print(f"  {y}^{n} = {y**n:.2f}")
    for fit in (100, 500): lam = fit * 1e-9 * 5 * 8766; print(f"  {fit} FIT, 5 y: one {lam*100:.2f} %, 64 lasers {100*(1-np.exp(-64*lam)):.0f} %, 256 lasers {100*(1-np.exp(-256*lam)):.0f} %")


def fig_assemblies():
    fig = plt.figure(figsize=(6.8, 4.5)); T = ["(a) wire bond", "(b) flip chip on micro-bumps", "(c) hybrid bond", "(d) monolithic"]
    for k in range(4):
        ax = fig.add_axes([0.5 * (k % 2), 0.5 * (1 - k // 2), 0.5, 0.5]); ax.set_xlim(0, 10); ax.set_ylim(-0.3, 6.4); ax.set_axis_off()
        label(ax, 0.2, 6.05, T[k], bold=True, fs=8, ha="left")
        def photonic(x0, x1, y):                                 # substrate, BOX, silicon, Ge detector, cladding; returns the top of the chip
            box(ax, x0, y, x1 - x0, 0.7, "sub"); box(ax, x0, y + 0.7, x1 - x0, 0.45, "ox"); box(ax, x0, y + 1.15, x1 - x0, 0.75, "oxtop")
            box(ax, x0 + 0.3, y + 1.15, 2.4, 0.13, "si", z=3); box(ax, x0 + 1.7, y + 1.28, 0.8, 0.16, "ge", z=3); return y + 1.9
        def cmos(x0, x1, y, down):                               # active layer, metal stack, substrate
            s = [(0.6, "sub"), (0.14, "nn"), (0.66, "bcb")]; s = s[::-1] if down else s; yy = y
            for h, m in s: box(ax, x0, yy, x1 - x0, h, m, z=2); yy += h
            return yy
        via = lambda x, y0, y1, w=0.14: box(ax, x - w / 2, y0, w, y1 - y0, "al", z=4)
        if k == 0:
            box(ax, 0.2, 0, 9.6, 0.35, "polymer"); t = photonic(0.5, 4.5, 0.35); c = cmos(5.7, 9.5, 0.35, False); via(2.6, 1.8, t); via(6.4, 1.2, c)
            for x, y in ((2.6, t), (6.4, c)): box(ax, x - 0.35, y, 0.7, 0.12, "metal", z=5)
            u = np.linspace(0, 1, 80); xs = 2.6 + 3.8 * u; ys = (t + 0.12) * (1 - u) + (c + 0.12) * u + 4 * 1.55 * u * (1 - u); ax.plot(xs, ys, color="#B8860B", lw=2.0, zorder=6)
            label(ax, 4.6, 4.85, "1 mm of wire: 1 nH; two pads: 97 fF", fs=6.7); label(ax, 2.5, 0.72, "photonic chip", fs=6.4); label(ax, 7.6, 0.72, "electronic chip", fs=6.4); label(ax, 5, 0.17, "board or package", fs=6.0)
        elif k == 1:
            t = photonic(0.5, 9.5, 0.1); y1 = t + 0.62; c = cmos(1.5, 8.5, y1, True); via(2.6, 1.55, t)
            for x in (2.6, 3.9, 5.2, 6.5, 7.6):
                box(ax, x - 0.3, t, 0.6, 0.1, "metal", z=5); box(ax, x - 0.3, y1 - 0.1, 0.6, 0.1, "metal", z=5); ax.add_patch(Ellipse((x, t + 0.31), 0.56, 0.46, fc=MAT["al"], ec=INK, lw=0.5, zorder=5)); via(x, y1, y1 + 0.5)
            label(ax, 5.0, 4.75, "bump: tens of pH; pads and bump: about 15 fF", fs=6.7); label(ax, 5, 0.45, "photonic chip", fs=6.4); label(ax, 5, c - 0.3, "electronic chip, face down", fs=6.4)
        elif k == 2:
            t = photonic(0.5, 9.5, 0.1); c = cmos(0.5, 9.5, t, True); via(2.6, 1.55, t + 0.5)
            for x in np.arange(1.2, 9.4, 0.5): box(ax, x - 0.11, t - 0.13, 0.22, 0.26, "metal", z=5)
            ax.plot([0.5, 9.5], [t, t], color=INK, lw=0.7, ls=(0, (4, 2)), zorder=6); label(ax, 5.0, 4.15, "copper to copper, oxide to oxide: a few fF", fs=6.7); label(ax, 5, 0.45, "photonic chip", fs=6.4); label(ax, 5, c - 0.3, "electronic chip, face down", fs=6.4)
        else:
            box(ax, 0.5, 0.1, 9.0, 0.7, "sub"); box(ax, 0.5, 0.8, 9.0, 0.45, "ox"); box(ax, 0.5, 1.25, 9.0, 1.15, "bcb"); box(ax, 0.8, 1.25, 2.6, 0.13, "si", z=3); box(ax, 2.1, 1.38, 0.8, 0.16, "ge", z=3)
            for x in (5.2, 6.4, 7.6): box(ax, x - 0.45, 1.25, 0.9, 0.13, "nn", z=3); box(ax, x - 0.1, 1.38, 0.2, 0.14, "poly", z=4); via(x + 0.3, 1.38, 1.75, 0.1)
            via(2.5, 1.54, 2.0, 0.1); box(ax, 2.45, 1.92, 3.1, 0.1, "al", z=4); via(5.5, 1.38, 1.95, 0.1); label(ax, 5, 0.45, "one chip", fs=6.4); label(ax, 2.0, 2.75, "photodiode", fs=6.4); label(ax, 6.4, 2.75, "transistors", fs=6.4)
            label(ax, 5.0, 3.4, "a short wire in the metal: next to nothing", fs=6.7)
    save(fig, "ch48_assemblies")


def fig_joint():
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.5, 2.7)); c = np.linspace(0, 150, 13); ref = noise(15e-15); y = [-11.6 + 10 * log10(noise(x * 1e-15) / ref) for x in c]
    a.plot(c, y, color=MUTED, lw=1.3)
    for n, cj, _ in JOINTS: a.plot(cj * 1e15, -11.6 + 10 * log10(noise(cj) / ref), "o", color=COL[n], ms=5, label=n)
    finish(a, "capacitance of the joint (fF)", "sensitivity at 50 Gb/s (dBm)"); a.legend(fontsize=6.8, loc="lower right"); tag(a, "(a)")
    parts = [("lasers", BLUE), ("heaters", RED), ("receivers", TEAL), ("drivers", AMBER), ("modulators", VIOLET)]; bot = np.zeros(4); names = [j[0] for j in JOINTS]
    vals = np.array([[1.33 * noise(cj) / ref, 0.80, 1.0, 0.5, (CMOD + cj) * 1e12] for _, cj, _ in JOINTS]).T
    for (p, col), v in zip(parts, vals): b.bar(range(4), v, 0.62, bottom=bot, color=col, label=p); bot += v
    for i, t in enumerate(bot): b.text(i, t + 0.08, f"{t:.1f}", ha="center", fontsize=7, color=INK)
    b.axhline(5, color=INK, lw=0.8, ls="--"); b.text(-0.42, 5.12, "target", fontsize=6.6, color=INK); b.set_xticks(range(4)); b.set_xticklabels(["mono-\nlithic", "hybrid\nbond", "micro-\nbump", "wire\nbond"]); b.set_ylim(0, 8.4); finish(b, None, "energy (pJ/bit)")
    b.legend(fontsize=6.4, loc="upper center", ncol=3, columnspacing=1, handlelength=1.1); b.grid(axis="x", visible=False); tag(b, "(b)"); fig.tight_layout(w_pad=1.6); save(fig, "ch48_joint")


def fig_edge():
    fig, ax = plt.subplots(figsize=(5.4, 2.7)); f = np.logspace(log10(100), log10(3200), 100)
    for S, c in ((25.6, TEAL), (51.2, BLUE), (102.4, VIOLET)): ax.loglog(f, 2 * S * 1000 / f * 0.127, color=c, label=f"{S:g} Tb/s each way")
    ax.axhline(100, color=RED, lw=0.9, ls="--"); ax.text(3150, 108, "all four edges of a 25 mm chip", fontsize=6.6, color=RED, ha="right", va="bottom")
    for x, y in ((200, 65.0), (800, 16.3)): ax.plot(x, y, "o", color=BLUE, ms=4.5)
    ax.set_xticks([100, 200, 400, 800, 1600, 3200]); ax.set_xticklabels([100, 200, 400, 800, 1600, 3200]); ax.set_yticks([2, 5, 10, 20, 50, 100, 200]); ax.set_yticklabels([2, 5, 10, 20, 50, 100, 200]); ax.minorticks_off(); ax.set_ylim(1.8, 320); ax.set_xlim(100, 3200)
    finish(ax, "data rate per fibre (Gb/s)", "edge taken by fibres (mm)"); ax.legend(fontsize=7, loc="lower left"); save(fig, "ch48_edge")


def fig_matrix():
    fig = plt.figure(figsize=(6.6, 2.8)); ax = fig.add_axes([0, 0, 0.5, 1]); ax.set_xlim(-1.9, 6.2); ax.set_ylim(-1.0, 4.9); ax.set_axis_off(); ax.set_aspect("equal")
    for r in range(3):
        y = 3.3 - 1.5 * r; on = r == 1; ax.plot([-0.9, 5.6], [y, y], color=RED if on else MUTED, lw=1.5 if on else 1.0, zorder=1); label(ax, -1.05, y, f"row {r+1}", fs=6.6, ha="right", col=RED if on else INK)
        for c in range(4):
            x = 0.3 + 1.5 * c; hot = on and c in (0, 2, 3); ax.plot([x, x], [y, y - 0.25], color=INK, lw=0.8, zorder=3); box(ax, x - 0.13, y - 0.67, 0.26, 0.42, "tin" if not hot else RED, ec=INK, lw=0.5, z=4)
            poly(ax, [(x - 0.13, y - 0.76), (x + 0.13, y - 0.76), (x, y - 0.98)], INK, z=4); ax.plot([x - 0.13, x + 0.13], [y - 0.98] * 2, color=INK, lw=1.0, zorder=4); ax.plot([x, x], [y - 0.67, y - 0.76], color=INK, lw=0.8); ax.plot([x, x, x + 0.62], [y - 0.98, y - 1.1, y - 1.1], color=INK, lw=0.8, zorder=3)
    for c in range(4): x = 0.3 + 1.5 * c + 0.62; ax.plot([x, x], [4.0, -0.95], color=BLUE, lw=1.1, zorder=1); label(ax, x, 4.2, f"{c+1}", fs=6.6, col=BLUE)
    label(ax, -1.05, 4.2, "columns", fs=6.6, col=BLUE, ha="right"); label(ax, -1.85, 4.72, "(a) 12 heaters on 7 wires", bold=True, fs=7.8, ha="left")
    b = fig.add_axes([0.58, 0.17, 0.4, 0.68]); tau, M = 7.28, 32
    for frame, c, l in ((7.3, RED, "7.3 µs"), (0.73, AMBER, "0.73 µs"), (0.073, BLUE, "73 ns")):
        n = 40000; t = np.linspace(0, 3 * 7.3, n); a = np.exp(-frame / tau); on = frame / M; x0 = M * (np.exp(on / tau) - 1) * a / (1 - a); u = np.mod(t, frame); y1 = M - (M - x0) * np.exp(-on / tau)
        b.plot(t, np.where(u < on, M - (M - x0) * np.exp(-u / tau), y1 * np.exp(-(u - on) / tau)), color=c, lw=0.9, label=l)
    b.set_ylim(0, 2.2); b.set_xlim(0, 21.9); finish(b, "time (µs)", "temperature rise / average"); b.legend(fontsize=6.6, loc="upper right", ncol=3, columnspacing=0.9, handlelength=1.2, title="refresh every", title_fontsize=6.6); b.text(-0.12, 1.1, "(b)", transform=b.transAxes, fontweight="bold", fontsize=9.5, color=INK); save(fig, "ch48_matrix")


if __name__ == "__main__":
    numbers(); fig_assemblies(); fig_joint(); fig_edge(); fig_matrix()
