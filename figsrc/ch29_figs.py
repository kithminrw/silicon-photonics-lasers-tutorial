"""Figures for Chapter 30 (self-heating, stress and STOP analysis).

    ~/opt/anaconda3/envs/gmid/bin/python3 figsrc/ch29_figs.py

Reads figsrc/ch29_thermal.json, written by figsrc/ch29_thermal.py (the 2D finite-volume heat model of the laser of
Table 28.1, run in a container with SciPy). Everything else is closed-form: the lumped self-heating model of
Section 28.6, Gaussian mode overlaps and thin-layer thermal expansion. Material values are typical room-temperature
handbook values; they vary with grade, filler, doping and temperature, so treat them as illustrative.
"""
import os, json
import numpy as np
from figstyle import *
from geomstyle import *
from matplotlib.patches import Rectangle

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "ch29_thermal.json")))
HEAT = "#E08A3A"
CASES = [("box", "Si strip,\n2 µm BOX"), ("slab", "Si slab,\n2 µm BOX"), ("shunt", "slab +\nCu shunts"),
         ("thin", "shunts,\n1 µm BOX"), ("native", "InP\nsubstrate")]
CCOL = {"box": RED, "slab": AMBER, "shunt": TEAL, "thin": BLUE, "native": MUTED}
P_DISS = 0.130                                   # W (Worked Example 28.1)
RING_PM_K, HEATER_NM_MW = 75.0, 0.27             # Chapter 19: ring drift and heater efficiency
# (a 1550 nm ring; Worked Example 30.2 uses a 1310 nm ring, 63 pm/K and about 0.23 nm/mW, in its text)
LASER_NM_K = 0.10                                # DFB / Bragg-mirror laser line, Worked Example 28.1


# ====================================================================== Figure 30.1: where the heat comes from
def fig_heat():
    fig = plt.figure(figsize=(6.3, 2.5))
    a = fig.add_axes([0.07, 0.30, 0.36, 0.56])
    segs = [(20, RED, "light out\n20 mW"), (70, HEAT, "active region\n70 mW"), (60, AMBER, "Joule heat\n60 mW")]
    a.barh([1], [150], color="#C9D3DF", height=0.55, edgecolor=INK, lw=0.6)
    a.text(75, 1, "electrical in: 100 mA × 1.5 V = 150 mW", ha="center", va="center", fontsize=6.6, color=INK)
    x0 = 0
    for w, c, s in segs:
        a.barh([0], [w], left=[x0], color=c, height=0.55, edgecolor=INK, lw=0.6, alpha=0.85 if c != RED else 1.0)
        a.text(x0 + w / 2, 0, s, ha="center", va="center", fontsize=6.0, color=INK if c != RED else "white")
        x0 += w
    a.annotate("", xy=(150, -0.42), xytext=(20, -0.42), arrowprops=dict(arrowstyle="<->", color=INK, lw=0.7))
    a.text(85, -0.62, "heat: 130 mW", ha="center", va="top", fontsize=6.6, color=INK)
    a.set_yticks([0, 1]); a.set_yticklabels(["out", "in"]); a.set_ylim(-0.95, 1.45); a.set_xlim(0, 152)
    a.grid(axis="y", visible=False)
    finish(a, "Power (mW)")
    tag(a, "a")
    # (b) thermal conductivities, log scale
    b = fig.add_axes([0.62, 0.17, 0.36, 0.76])
    mats = [("copper", 400), ("gold", 317), ("AlN (submount)", 170), ("silicon", 148), ("InP", 68), ("AuSn solder", 57),
            ("InGaAsP (MQW)", 4.4), ("SiO₂ (BOX)", 1.4), ("epoxy (unfilled)", 0.2), ("air", 0.026)]
    ys = np.arange(len(mats))[::-1]
    for y, (n, k) in zip(ys, mats):
        hot = n.startswith(("InGaAsP", "SiO"))
        b.barh([y], [k], color=RED if hot else "#9DB3CC", height=0.62, edgecolor=INK, lw=0.4)
        b.text(k * 1.25, y, f"{k:g}", va="center", fontsize=6.2, color=INK)
    b.set_xscale("log"); b.set_xlim(0.01, 3000); b.set_yticks(ys); b.set_yticklabels([n for n, _ in mats], fontsize=6.6)
    b.grid(axis="y", visible=False)
    finish(b, "Thermal conductivity (W/m/K)")
    tag(b, "b")
    save(fig, "ch29_heat")


# ====================================================================== Figure 30.2: lumped models and measuring Z_th
def resistor(ax, p0, p1, n=6, amp=0.09, lw=0.9, col=INK):
    """Zig-zag resistor from p0 to p1 with straight leads (a single continuous line)."""
    p0, p1 = np.array(p0, float), np.array(p1, float); v = p1 - p0; L = np.hypot(*v); u = v / L; nrm = np.array([-u[1], u[0]])
    lead = 0.25 * L
    pts = [p0, p0 + u * lead]
    for k in range(n):
        s = lead + (k + 0.5) * (L - 2 * lead) / n
        pts.append(p0 + u * s + nrm * amp * (1 if k % 2 == 0 else -1))
    pts += [p1 - u * lead, p1]
    pts = np.array(pts); ax.plot(pts[:, 0], pts[:, 1], color=col, lw=lw, solid_joinstyle="miter", zorder=4)


def capacitor(ax, x, ytop, ybot, gap=0.06, w=0.2, lw=0.9, col=INK):
    """Vertical capacitor between ytop and ybot with its plates in the middle."""
    ym = 0.5 * (ytop + ybot)
    ax.plot([x, x], [ytop, ym + gap / 2], color=col, lw=lw, zorder=4); ax.plot([x, x], [ym - gap / 2, ybot], color=col, lw=lw, zorder=4)
    for y in (ym + gap / 2, ym - gap / 2):
        ax.plot([x - w / 2, x + w / 2], [y, y], color=col, lw=1.3, zorder=4)


def ground(ax, x, y, col=INK):
    for k, w in enumerate((0.26, 0.17, 0.08)):
        ax.plot([x - w / 2, x + w / 2], [y - 0.05 * k, y - 0.05 * k], color=col, lw=0.9, zorder=4)


def source(ax, x, ytop, ybot, col=HEAT):
    """Heat (current) source between ytop and ybot: a circle with an upward arrow, leads continuous."""
    ym = 0.5 * (ytop + ybot); r = 0.17
    ax.plot([x, x], [ytop, ym + r], color=INK, lw=0.9, zorder=4); ax.plot([x, x], [ym - r, ybot], color=INK, lw=0.9, zorder=4)
    ax.add_patch(Circle((x, ym), r, fc="white", ec=INK, lw=0.9, zorder=5))
    arrow(ax, (x, ym - 0.11), (x, ym + 0.12), col=col, lw=1.1, ms=6, z=6)


def dot(ax, x, y):
    ax.add_patch(Circle((x, y), 0.035, fc=INK, ec="none", zorder=6))


def tj(ax, x, y):
    ax.text(x - 0.02, y, "T", fontsize=6.6, style="italic", color=INK, ha="right", va="bottom", zorder=9)
    ax.text(x - 0.01, y - 0.03, "j", fontsize=5.0, style="italic", color=INK, ha="left", va="bottom", zorder=9)


def fig_lumped():
    fig = plt.figure(figsize=(6.3, 2.75))
    a = fig.add_axes([0.0, 0.0, 0.53, 1.0]); frameless(a, (-0.35, 5.6), (-0.3, 4.15))
    # ---- Foster: series chain of parallel RC cells from T_j to the heat sink (top)
    yt, yb = 3.45, 2.35
    label(a, 0.15, 4.08, "Foster network (fits a measurement; its inner nodes mean nothing)", fs=6.4, ha="left")
    source(a, 0.3, yt, yb)
    a.plot([0.3, 0.85], [yt, yt], color=INK, lw=0.9); dot(a, 0.85, yt)
    tj(a, 0.85, yt + 0.22)
    xs = [0.85, 2.05, 3.25, 4.45]
    for k in range(3):
        xa, xb = xs[k], xs[k + 1]
        a.plot([xa, xa + 0.15], [yt, yt], color=INK, lw=0.9); a.plot([xb - 0.15, xb], [yt, yt], color=INK, lw=0.9)
        a.plot([xa + 0.15, xa + 0.15], [yt + 0.25, yt - 0.25], color=INK, lw=0.9); a.plot([xb - 0.15, xb - 0.15], [yt + 0.25, yt - 0.25], color=INK, lw=0.9)
        resistor(a, (xa + 0.15, yt + 0.25), (xb - 0.15, yt + 0.25), n=5, amp=0.07)
        xm = 0.5 * (xa + xb)
        a.plot([xa + 0.15, xm - 0.08], [yt - 0.25, yt - 0.25], color=INK, lw=0.9); a.plot([xm + 0.08, xb - 0.15], [yt - 0.25, yt - 0.25], color=INK, lw=0.9)
        a.plot([xm - 0.08, xm - 0.08], [yt - 0.37, yt - 0.13], color=INK, lw=1.3); a.plot([xm + 0.08, xm + 0.08], [yt - 0.37, yt - 0.13], color=INK, lw=1.3)
        label(a, xm, yt + 0.5, f"R{k+1}", fs=6.2, bg="white", z=8); label(a, xm, yt - 0.52, f"C{k+1}", fs=6.2)
        if k < 2: dot(a, xb, yt)
    a.plot([4.45, 5.1, 5.1], [yt, yt, yb], color=INK, lw=0.9)
    a.plot([0.3, 5.1], [yb, yb], color=INK, lw=0.9); ground(a, 2.7, yb)
    label(a, 5.2, yb + 0.55, "heat\nsink", fs=6.2, ha="left")
    # ---- Cauer: R ladder with capacitors to the reference (bottom): follows the layers of the structure
    yt, yb = 1.3, 0.2
    label(a, 0.15, 2.0, "Cauer network (follows the layers: MQW, InP, BOX, substrate)", fs=6.4, ha="left")
    source(a, 0.3, yt, yb)
    nodes = [0.85, 2.05, 3.25, 4.45]
    a.plot([0.3, 0.85], [yt, yt], color=INK, lw=0.9)
    for k, x in enumerate(nodes):
        dot(a, x, yt); capacitor(a, x, yt, yb, w=0.22)
        dot(a, x, yb)
        if k < 3:
            resistor(a, (x, yt), (nodes[k + 1], yt), n=5, amp=0.07)
            label(a, 0.5 * (x + nodes[k + 1]), yt + 0.22, f"R{k+1}", fs=6.2)
        label(a, x + 0.2, 0.5 * (yt + yb), f"C{k+1}", fs=6.2, ha="left")
    tj(a, 0.85, yt + 0.22)
    resistor(a, (4.45, yt), (5.1, yt), n=3, amp=0.07); a.plot([5.1, 5.1], [yt, yb], color=INK, lw=0.9)
    label(a, 4.78, yt + 0.22, "R4", fs=6.2)
    a.plot([0.3, 5.1], [yb, yb], color=INK, lw=0.9); ground(a, 2.7, yb)
    label(a, 5.2, yb + 0.55, "heat\nsink", fs=6.2, ha="left")
    label(a, 0.05, 0.75, "P", fs=6.4, ha="right", italic=True); label(a, 0.05, 2.9, "P", fs=6.4, ha="right", italic=True)
    panel(a, "a", x=0.0, y=1.0)
    # (b) wavelength against dissipated power at three heat-sink temperatures
    b = fig.add_axes([0.62, 0.17, 0.36, 0.74])
    Z = D["shunt"]["Zth"]; P = np.linspace(0, 200, 50)
    for Ts, col in ((20, BLUE), (40, TEAL), (60, RED)):
        lam = 1310.0 + LASER_NM_K * (Ts - 20) + LASER_NM_K * Z * P * 1e-3
        b.plot(P, lam, color=col, label=f"heat sink {Ts} °C")
        b.plot([0], [lam[0]], "o", color=col, ms=3.5, mfc="white", zorder=5)
    b.annotate("", xy=(4, 1312.0), xytext=(4, 1310.0), arrowprops=dict(arrowstyle="<->", color=INK, lw=0.7))
    b.text(9, 1311.0, f"pulsed: {LASER_NM_K:.2f} nm/K\n(2 nm per 20 K)", fontsize=6.0, va="center", color=INK)
    b.annotate(f"CW slope {LASER_NM_K*Z:.2f} nm/W", xy=(150, 1314.0 + LASER_NM_K * Z * 0.150), xytext=(98, 1314.1), fontsize=6.0,
               color=INK, arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.6))
    b.text(5, 1317.0, f"thermal impedance = CW slope ÷ pulsed slope = {Z:.0f} K/W", fontsize=6.2, ha="left", va="center", color=INK)
    b.set_xlim(0, 200); b.set_ylim(1307.6, 1317.6)
    finish(b, "Dissipated power, IV minus light out (mW)", "Lasing wavelength (nm)", legend=True, loc="lower right")
    tag(b, "b")
    save(fig, "ch29_lumped")


# ====================================================================== Figure 30.3: thermal transients
def fig_transient():
    fig = plt.figure(figsize=(6.3, 2.5))
    a = fig.add_axes([0.08, 0.18, 0.38, 0.74]); b = fig.add_axes([0.6, 0.18, 0.38, 0.74])
    tf = np.logspace(-9, -1.4, 400); f = np.logspace(1, 8, 400)
    for name, lab in (("box", "Si strip, 2 µm BOX"), ("slab", "Si slab, 2 µm BOX")):
        T = D["transient"][name]; t = np.array(T["t"]); z = np.array(T["Z"]); tau = np.array(T["tau"]); R = np.array(T["R"])
        a.plot(t, z, color=CCOL[name], label=lab.replace(", 2 µm BOX", "") + ", 2D model")
        a.plot(tf, (R[None, :] * (1 - np.exp(-tf[:, None] / tau[None, :]))).sum(1), "--", color=INK, lw=0.8)
        k50 = np.argmin(np.abs(z - 0.5 * z[-1])); a.plot([t[k50]], [z[k50]], "o", color=CCOL[name], ms=3.5)
        # text to the right of the point, between the curves (strip) or under the slab's plateau (slab)
        a.annotate(f"half at {t[k50]*1e6:.1f} µs", xy=(t[k50], z[k50]), xytext=((1.6e-5, 222) if name == "box" else (1.0e-5, 52)),
                   fontsize=6.0, color=INK, va="center", arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.6, shrinkA=1, shrinkB=2.5))
        Zf = (R[None, :] / (1 + 2j * np.pi * f[:, None] * tau[None, :])).sum(1)
        b.loglog(f, np.abs(Zf), color=CCOL[name], label=lab)
        fc = f[np.argmin(np.abs(np.abs(Zf) - np.abs(Zf[0]) / np.sqrt(2)))]
        b.plot([fc], [np.abs(Zf[0]) / np.sqrt(2)], "o", color=CCOL[name], ms=3.5)
        up = name == "box"
        b.text(fc * (1.4 if up else 0.7), np.abs(Zf[0]) / np.sqrt(2) * (1.12 if up else 0.62), f"{fc/1e3:.0f} kHz", fontsize=6.0, color=INK,
               ha="left" if up else "right", va="bottom" if up else "top")
    a.plot([], [], "--", color=INK, lw=0.8, label="Foster fit")
    a.set_xscale("log"); a.set_xlim(1e-9, 4e-2); a.set_ylim(0, 420)
    finish(a, "Time after the heat is switched on (s)", "Thermal impedance (K/W)", legend=True, loc="upper left")
    a.text(1.4e-9, 268, "both on a 2 µm BOX", fontsize=6.0, color=MUTED, va="center")
    tag(a, "a")
    b.set_xlim(10, 1e8); b.set_ylim(0.3, 800)
    finish(b, "Frequency of the heat modulation (Hz)", "Thermal impedance, magnitude (K/W)", legend=True, loc="lower left")
    tag(b, "b")
    save(fig, "ch29_transient")


# ====================================================================== Figure 30.4: temperature maps
def outline(ax, x, y, w, h, lw=0.45, col=INK, ls="-"):
    ax.add_patch(Rectangle((x, y), w, h, fill=False, ec=col, lw=lw, ls=ls, zorder=4))


def structure(ax, case):
    tbox = 1.0 if case == "thin" else 2.0
    if case == "native":
        ax.plot([-12, 12], [0.53, 0.53], color=INK, lw=0.45, zorder=4)
    else:
        ax.plot([-12, 12], [-tbox, -tbox], color=INK, lw=0.45, zorder=4)            # bottom of the BOX
        if case == "box":
            outline(ax, -0.25, 0, 0.5, 0.5)
        else:
            ax.plot([-12, 12], [0, 0], color=INK, lw=0.45, zorder=4); ax.plot([-12, 12], [0.5, 0.5], color=INK, lw=0.45, zorder=4)
        if case in ("shunt", "thin"):
            for s in (-1, 1):
                outline(ax, min(s * 3.6, s * 5.6), -tbox, 2.0, tbox + 0.53)
    outline(ax, -6, 0.53, 12, 0.11); outline(ax, -1.5, 0.64, 3, 0.30); outline(ax, -1.5, 0.94, 3, 1.5)
    outline(ax, -1.5, 2.44, 3, 0.1); outline(ax, -1.4, 2.54, 2.8, 0.4)
    for s in (-1, 1):
        outline(ax, min(s * 3.6, s * 5.6), 0.64, 2.0, 0.5)


def fig_maps():
    fig = plt.figure(figsize=(6.3, 2.75))
    vmax = 55.0; lev = [1, 2, 5, 10, 20, 30, 40, 50]
    pos = [[0.0, 0.575, 0.49, 0.338], [0.51, 0.575, 0.49, 0.338], [0.0, 0.164, 0.49, 0.338], [0.51, 0.164, 0.49, 0.338]]
    titles = {"box": "Si strip on a 2 µm BOX", "slab": "silicon layer under the laser", "shunt": "slab + copper shunts through the BOX",
              "native": "the same laser on InP"}
    for k, case in enumerate(("box", "slab", "shunt", "native")):
        ax = fig.add_axes(pos[k]); M = D[case]["map"]
        x, y, T = np.array(M["x"]), np.array(M["y"]), np.array(M["T"])
        im = ax.imshow(T, origin="lower", extent=(x[0], x[-1], y[0], y[-1]), cmap=HEAT_CMAP, vmin=0, vmax=vmax, aspect="equal",
                       interpolation="bilinear", zorder=1)
        cs = ax.contour(x, y, T, levels=[l for l in lev if l < T.max()], colors=INK, linewidths=0.35, alpha=0.75, zorder=3)
        ax.clabel(cs, fmt="%g", fontsize=6.0, inline=True, inline_spacing=1)
        structure(ax, case)
        ax.set_xlim(-12, 12); ax.set_ylim(-4, 3.2); ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
        for sp in ax.spines.values(): sp.set_visible(False)
        d = D[case]
        ax.text(0.0, 1.03, f"{'abcd'[k]}  {titles[case]}: MQW +{d['dT_mqw']:.1f} K, {d['Zth']:.0f} K/W", transform=ax.transAxes,
                fontsize=6.6, color=INK, ha="left", va="bottom", fontweight="bold")
        if k == 2:
            scalebar(ax, -11.3, -3.6, 5.0, "5 µm")
            label(ax, 4.6, -1.0, "Cu", fs=5.8)
        if k == 1:
            label(ax, -9.5, -1.0, "BOX", fs=5.8); label(ax, -9.5, -3.0, "Si substrate", fs=5.8)
            label(ax, -4.6, 1.55, "n contact", fs=5.6)
        if k == 3:
            label(ax, -9.5, -2.0, "InP substrate", fs=5.8)
    cax = fig.add_axes([0.3, 0.07, 0.4, 0.028])
    cb = fig.colorbar(im, cax=cax, orientation="horizontal"); cb.set_label("Temperature rise above the heat sink (K)", fontsize=6.8)
    cb.ax.tick_params(labelsize=6.3); cb.outline.set_linewidth(0.5)
    save(fig, "ch29_maps")


# ====================================================================== Figure 30.5: the five cases and the heat around the laser
def fig_cases():
    fig = plt.figure(figsize=(6.3, 2.6))
    a = fig.add_axes([0.08, 0.26, 0.38, 0.66])
    xs = np.arange(len(CASES))
    for i, (c, lab) in enumerate(CASES):
        z = D[c]["Zth"]; a.bar([i], [z], color=CCOL[c], width=0.62, edgecolor=INK, lw=0.4, alpha=0.9)
        a.text(i, max(z, 84) + 8, f"{z:.0f}\n+{D[c]['dT_mqw']:.0f} K", ha="center", va="bottom", fontsize=6.0, color=INK)
    a.axhline(80, color=INK, lw=0.8, ls="--")
    a.annotate("80 K/W assumed in\nWorked Example 28.1", xy=(3.5, 82), xytext=(3.5, 215), ha="center", fontsize=6.0, color=INK,
               arrowprops=dict(arrowstyle="-|>", color=INK, lw=0.6, mutation_scale=6))
    a.set_xticks(xs); a.set_xticklabels([l for _, l in CASES], fontsize=6.2); a.set_ylim(0, 480); a.set_xlim(-0.5, 4.5)
    a.grid(axis="x", visible=False)
    finish(a, None, "Thermal impedance, 500 µm laser (K/W)")
    tag(a, "a")
    b = fig.add_axes([0.58, 0.26, 0.33, 0.66])
    for c in ("box", "slab", "shunt", "thin"):
        s = D[c]["surf"]; x = np.array(s["x"]); T = np.array(s["T"]); m = x >= 1.0
        b.plot(x[m], T[m], color=CCOL[c], label=dict(CASES)[c].replace("\n", " "))
    b.set_xlim(0, 100); b.set_ylim(0, 22)
    b.axvspan(18, 22, color=GRID, alpha=0.8, lw=0); b.text(23.5, 8.6, "a ring\n20 µm away", ha="left", va="center", fontsize=5.8, color=INK)
    finish(b, "Distance from the laser's centre (µm)", "Silicon-layer temperature rise (K)", legend=True, loc="upper right")
    r = b.twinx(); r.set_ylim(0, 22 * RING_PM_K / 1e3); r.grid(False); r.spines["right"].set_visible(True)
    r.set_ylabel("Ring detuning at 75 pm/K (nm)", fontsize=8.0)
    tag(b, "b")
    save(fig, "ch29_cases")


# ====================================================================== Figure 30.6: self-consistent L-I-V-T
ITH0, V0, RS, T0, I0, POUT0 = 0.020, 0.9, 6.0, 60.0, 0.100, 0.020          # the diode of Figure 28.6


def lasing(I, Z, eta):
    """Self-consistent output power and temperature rise: P = eta (I - Ith0 exp(dT/T0)), dT = Z (I V(I) - P)."""
    Ps = np.linspace(0, 0.3, 30001)
    dT = Z * (I * (V0 + RS * I) - Ps)
    f = Ps - eta * np.clip(I - ITH0 * np.exp(dT / T0), 0, None)
    k = np.argmax(f >= 0)
    return Ps[k], Z * (I * (V0 + RS * I) - Ps[k])


def fig_livt():
    dT0 = 80.0 * (I0 * (V0 + RS * I0) - POUT0); eta = POUT0 / (I0 - ITH0 * np.exp(dT0 / T0))
    fig = plt.figure(figsize=(6.3, 2.5))
    a = fig.add_axes([0.08, 0.18, 0.38, 0.74]); b = fig.add_axes([0.6, 0.18, 0.38, 0.74])
    Is = np.linspace(0, 0.4, 161)
    for c in ("native", "thin", "slab", "box"):
        Z = D[c]["Zth"]; res = np.array([lasing(I, Z, eta) for I in Is])
        lab = f"{dict(CASES)[c].replace(chr(10), ' ')}: {Z:.0f} K/W"
        a.plot(Is * 1e3, res[:, 0] * 1e3, color=CCOL[c], label=lab); b.plot(Is * 1e3, res[:, 1], color=CCOL[c], label=lab)
        p1, t1 = lasing(I0, Z, eta)
        a.plot([100], [p1 * 1e3], "o", color=CCOL[c], ms=3.2); b.plot([100], [t1], "o", color=CCOL[c], ms=3.2)
        k = np.argmax(res[:, 0])
        print(f"{c}: Z {Z:.0f} K/W -> P(100 mA) {p1*1e3:.1f} mW, dT {t1:.1f} K; peak {res[k,0]*1e3:.1f} mW at {Is[k]*1e3:.0f} mA")
    a.set_xlim(0, 400); a.set_ylim(0, 118)
    finish(a, "Current (mA)", "Output power (mW)", legend=True, loc="upper left")
    tag(a, "a")
    b.set_xlim(0, 400); b.set_ylim(0, 120)
    finish(b, "Current (mA)", "Active-region temperature rise (K)")
    tag(b, "b")
    print(f"slope efficiency {eta:.3f} W/A (calibrated as in Figure 28.6)")
    save(fig, "ch29_livt")


# ====================================================================== Figure 30.7: stress from heat
CTE = [("epoxy (unfilled)", 55.0), ("copper", 17.0), ("AuSn solder", 16.0), ("gold", 14.2), ("GaAs", 5.7), ("InP", 4.6),
       ("AlN", 4.5), ("silicon", 2.6), ("fused silica", 0.55)]


def fig_stress():
    fig = plt.figure(figsize=(6.3, 2.55))
    a = fig.add_axes([0.14, 0.18, 0.3, 0.74])
    ys = np.arange(len(CTE))[::-1]
    for y, (n, al) in zip(ys, CTE):
        a.barh([y], [al], color=AMBER if al > 10 else "#9DB3CC", height=0.62, edgecolor=INK, lw=0.4)
        a.text(al * 1.18, y, f"{al:g}", va="center", fontsize=6.2, color=INK)
    a.set_xscale("log"); a.set_xlim(0.2, 300); a.set_yticks(ys); a.set_yticklabels([n for n, _ in CTE], fontsize=6.6)
    a.grid(axis="y", visible=False)
    finish(a, "Thermal expansion (ppm/K)")
    tag(a, "a")
    b = fig.add_axes([0.58, 0.18, 0.4, 0.74])
    T = np.linspace(25, 650, 200)
    al = dict(CTE)
    for film, sub, col, lab in (("GaAs", "silicon", RED, "GaAs grown on Si"), ("InP", "silicon", AMBER, "InP bonded on Si"),
                                ("InP", "AlN", TEAL, "InP die on AlN"), ("InP", "copper", BLUE, "InP die on copper")):
        eps = (al[sub] - al[film]) * 1e-6 * (T - 25) * 100          # % ; positive = compressive in the film
        b.plot(T, eps, color=col, label=lab)
    b.axhline(0, color=INK, lw=0.6)
    for x, s in ((280, "AuSn\n280 °C"), (300, ""), (600, "GaAs growth\n~600 °C")):
        if s: b.axvline(x, color=MUTED, lw=0.6, ls=":"); b.text(x + 8, -0.33, s, fontsize=5.8, color=INK, va="bottom")
    b.text(640, 0.025, "compressive", fontsize=6.0, color=MUTED, ha="right"); b.text(640, -0.03, "tensile", fontsize=6.0, color=MUTED, ha="right", va="top")
    b.set_xlim(25, 650); b.set_ylim(-0.35, 0.65)
    finish(b, "Joining or growth temperature (°C)", "Strain in the III–V at 25 °C (%)")
    b.legend(loc="center right", bbox_to_anchor=(1.0, 0.66))
    tag(b, "b")
    save(fig, "ch29_stress")


# ====================================================================== Figure 30.8: STOP analysis
# Worked example: a laser on an AlN submount and a lensed fibre on a common base, aligned at 25 °C.
H_LASER = [("AlN", 250.0, 4.5), ("AuSn", 5.0, 16.0), ("InP", 100.0, 4.6)]        # (layer, thickness um, CTE ppm/K)
FIBRE_R = 62.5
ATTACH = {"thick epoxy column": [("epoxy", 292.5, 55.0)],
          "filled epoxy, 100 µm": [("silicon", 192.5, 2.6), ("filled epoxy", 100.0, 30.0)],
          "thin epoxy on a silicon pedestal": [("silicon", 272.5, 2.6), ("epoxy", 20.0, 55.0)]}
W_MODE = 1.5                                                                    # um, mode radius of laser and lensed fibre


def shift_per_K(stack):
    return sum(t * a for _, t, a in stack) * 1e-6                               # um per K


def fig_stop():
    fig = plt.figure(figsize=(6.3, 4.1))
    # (a) the chain
    a = fig.add_axes([0.0, 0.62, 1.0, 0.38]); frameless(a, (0, 10), (0, 2.6), equal=False)
    bx = [(1.05, "Loads", "drive current, ambient,\ncase temperature"), (3.4, "Thermal model", "temperature field T(x, y, z)\n(Sections 30.2–30.5)"),
          (5.95, "Structural model", "displacements u, stresses σ\n(Section 30.6)"), (8.5, "Optical model", "misalignment, Δn, λ shift,\nthen coupling and wavelength")]
    for x, t, s in bx:
        block(a, x, 1.45, 2.0, 1.25, "", fc="#F3F6FB")
        a.text(x, 1.82, t, ha="center", va="center", fontsize=7.0, color=INK, fontweight="bold")
        a.text(x, 1.22, s, ha="center", va="center", fontsize=6.0, color=INK, linespacing=1.35)
    for x0, x1 in ((2.05, 2.4), (4.4, 4.95), (6.95, 7.5)):
        arrow(a, (x0, 1.45), (x1, 1.45), col=INK, lw=1.0, ms=8)
    # feedback paths: absorbed light heats; temperature changes the optics directly (dn/dT)
    wire(a, [(8.5, 0.82), (8.5, 0.35), (3.4, 0.35), (3.4, 0.82)], col=HEAT, lw=0.9, ls="--")
    a.text(5.95, 0.47, "absorbed light and changed drive feed back as heat", ha="center", va="bottom", fontsize=6.0, color=INK)
    wire(a, [(3.4, 2.08), (3.4, 2.4), (8.5, 2.4), (8.5, 2.08)], col=TEAL, lw=0.9)
    a.text(5.95, 2.43, "dn/dT and the gain peak act on the optics directly", ha="center", va="bottom", fontsize=6.0, color=INK)
    panel(a, "a", x=0.0, y=1.0)
    # (b) side view of the worked example, displacements exaggerated
    b = fig.add_axes([0.0, 0.0, 0.5, 0.58]); frameless(b, (-60, 1260), (-150, 560))
    ex = 120.0; dT = 60.0
    hL = sum(t for _, t, _ in H_LASER); dL = shift_per_K(H_LASER) * dT * ex
    st = ATTACH["thick epoxy column"]; dF = (shift_per_K(st) + FIBRE_R * 0.55e-6) * dT * ex
    box(b, -60, -60, 1320, 60, "sub")
    # laser stack: AlN, solder, InP die (hot = grown by dL, split in proportion)
    y = 0.0; fr = [t * al for _, t, al in H_LASER]; tot = sum(fr)
    for (n, t, al), mat in zip(H_LASER, ("glass", "metal", "inp")):
        x0, w = (0, 420) if n == "AlN" else ((60, 330) if n == "AuSn" else (60, 330))
        th = t + dL * (t * al) / tot
        box(b, x0, y, w, th, mat, ec=INK, lw=0.4, z=2); y += th
    b.plot([60, 390], [y - 2, y - 2], color=MAT["mqw"], lw=1.2, zorder=3)        # active layer: a few um under the top
    # fibre on its epoxy column
    te = st[0][1]; th = te + dF - FIBRE_R * 0.55e-6 * dT * ex
    box(b, 520, 0, 620, th, "epoxy", ec=INK, lw=0.4, z=2)
    box(b, 470, th, 790, 2 * FIBRE_R, "glass", ec=INK, lw=0.5, z=2)
    b.plot([470, 1260], [th + FIBRE_R, th + FIBRE_R], color=MAT["core"], lw=2.2, zorder=3)
    yb = y - 2                                                               # the laser's beam height at +60 K
    b.plot([390, 470], [yb, yb], color=RED, lw=1.0, zorder=3)
    b.plot([470, 1215], [yb, yb], color=RED, lw=0.7, ls=(0, (3, 2)), zorder=4)
    dim(b, (1180, yb), (1180, th + FIBRE_R), "", lw=0.6)
    label(b, 230, 480, f"core rises {(shift_per_K(st) - shift_per_K(H_LASER) + FIBRE_R*0.55e-6)*dT:.2f} µm\nabove the laser at +{dT:.0f} K",
          fs=6.0, ha="center")
    label(b, 210, 120, "AlN submount", fs=6.0); label(b, 225, 300, "InP laser", fs=6.0)
    label(b, 830, 140, "epoxy column", fs=6.0); label(b, 830, th + 2 * FIBRE_R + 30, "lensed fibre", fs=6.0)
    note(b, f"heights to scale, thermal displacements × {ex:.0f}; red dashed: the laser's beam height", loc="lower left", fs=5.6)
    panel(b, "b", x=0.0, y=1.0)
    # (c) coupling loss against case temperature for three attachments
    c = fig.add_axes([0.6, 0.1, 0.38, 0.46])
    Tc = np.linspace(-40, 95, 300)
    for (nm, stck), col in zip(ATTACH.items(), (RED, AMBER, TEAL)):
        rel = shift_per_K(stck) + FIBRE_R * 0.55e-6 - shift_per_K(H_LASER)
        d = rel * (Tc - 25)
        loss = -10 * np.log10(np.exp(-(d / W_MODE) ** 2))
        c.plot(Tc, loss, color=col, label=f"{nm}: {rel*1e3:+.1f} nm/K")
        print(f"STOP: {nm}: relative {rel*1e3:+.2f} nm/K; at 85 C {rel*60:.3f} um -> {-10*np.log10(np.exp(-(rel*60/W_MODE)**2)):.2f} dB;"
              f" at -40 C {rel*65:.3f} um -> {-10*np.log10(np.exp(-(rel*65/W_MODE)**2)):.2f} dB")
    print(f"STOP: laser stack {shift_per_K(H_LASER)*1e3:.3f} nm/K")
    c.set_xlim(-40, 85); c.set_ylim(0, 2.2)
    finish(c, "Case temperature, −40 to 85 °C", "Extra coupling loss (dB)", legend=True, loc="upper center")
    c.legend(loc="upper center", fontsize=6.0)
    tag(c, "c")
    save(fig, "ch29_stop")


if __name__ == "__main__":
    fig_heat(); fig_lumped(); fig_transient(); fig_maps(); fig_cases(); fig_livt(); fig_stress(); fig_stop()
