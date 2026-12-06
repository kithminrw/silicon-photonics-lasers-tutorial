"""Figure 15.8 and the numbers of Section 15.8 (polarisation diversity). Pure NumPy/Matplotlib.
Run from the repository root:   python -I -X utf8 figsrc/ch15_diversity.py   (FIGPREVIEW=<folder> for a PNG preview)

(a) A polarisation-diversity circuit between two 2D grating couplers: each coupler splits the fibre's two polarisations
    into two TE waveguides; two identical ring filters; the second coupler sends the two arms back out in orthogonal
    polarisations, so their powers add whatever their phases.
(b) The same with edge couplers and polarisation splitter-rotators (Chapter 14, Figure 14.5).
(c) The PDL the two arms' mismatch causes: one arm's ring on the laser line, the other detuned by d, Lorentzian drop
    responses T = 1 / (1 + (2 d / FWHM)^2): the reference link's demux ring (FWHM 0.64 nm, Q_L ~ 2400, Chapter 14) and a
    narrower ring (FWHM 0.1 nm, Q_L ~ 15 500).
Numbers: the receiver's PDL is the difference of the two arms' transmissions in dB; doubling the reference link's demux
(Table 41.1: 8 rings, heaters 0.80 pJ/bit); two photodiodes in parallel against one fed from both ends (Chapter 21,
Worked Example 21.1: 17 fF junction + 5 fF pads, 70 ohm, 54 GHz transit).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from geomstyle import *

LAM = 1.55
ETCHED = "#7C93B0"


def numbers():
    print("=== Section 15.8 ===")
    for fwhm in (0.64, 0.1):
        q = LAM / fwhm * 1000 / 1000
        for d in (0.01, 0.05, 0.1):
            pdl = 10 * np.log10(1 + (2 * d / fwhm) ** 2)
            print(f"  FWHM {fwhm*1000:.0f} pm (Q_L {LAM*1000/(fwhm*1000)*1000/1:.0f}): arms {d*1000:.0f} pm apart -> PDL {pdl:.3f} dB")
        dd = fwhm / 2 * np.sqrt(10 ** 0.01 - 1)
        print(f"    PDL 0.1 dB at {dd*1000*1:.1f} pm apart; 0.5 dB at {fwhm/2*np.sqrt(10**0.05-1)*1000:.0f} pm")
    # energy: Table 41.1 heaters 0.80 pJ/bit for 8 rings (4 modulators + 4 demux)
    h8 = 0.80; e = 3.65
    print(f"  doubling the demux rings: heaters {h8:.2f} -> {h8*12/8:.2f} pJ/bit; total {e:.2f} -> {e + h8*4/8:.2f} pJ/bit")
    # photodiodes
    Cj, Cp, R, ft = 17e-15, 5e-15, 70.0, 54e9
    for name, Ctot in (("one PD", Cj + Cp), ("one PD fed from both ends", Cj + Cp), ("two PDs in parallel", 2 * Cj + Cp)):
        frc = 1 / (2 * np.pi * R * Ctot)
        print(f"  {name}: {Ctot*1e15:.0f} fF, f_RC {frc/1e9:.0f} GHz, with transit {1/np.sqrt(1/ft**2 + 1/frc**2)/1e9:.1f} GHz")
    # margin if the 2D coupler is 1 dB worse than Table 41.1's receive coupler
    print(f"  margin 5.9 dB -> {5.9 - 1.0:.1f} dB with a 2D coupler 1 dB worse than the 3.0 dB receive coupler")


def gc2d(ax, x, y, s, rot=0, holes=True):
    """A small 2D grating (square of holes) with two orthogonal tapers. rot = 0: tapers leave to +x and -y;
    rot = 1: mirror image (tapers to -x and -y). s: half-size of the grating."""
    box(ax, x - s, y - s, 2 * s, 2 * s, "si", z=2)
    if holes:
        n = 6; xs = np.linspace(-s, s, n + 2)[1:-1]
        for xi in xs:
            for yi in xs:
                ax.add_patch(Circle((x + xi, y + yi), 0.13 * s, fc=ETCHED, ec="none", zorder=3))
    sx = 1 if rot == 0 else -1
    poly(ax, [(x + sx * s, y - s), (x + sx * s, y + s), (x + sx * 3.2 * s, y + 0.12 * s), (x + sx * 3.2 * s, y - 0.12 * s)], "si", z=2)
    poly(ax, [(x - s, y - s), (x + s, y - s), (x + 0.12 * s, y - 3.2 * s), (x - 0.12 * s, y - 3.2 * s)], "si", z=2)
    ax.add_patch(Circle((x, y), 0.85 * s, fc="none", ec=RED, lw=0.9, ls=(0, (2.5, 1.5)), zorder=5))


def ring_filter(ax, x, y, r, bus_y, w=0.32, col="si"):
    """A ring of radius r above (or below) a bus at bus_y, centred at x; drop port not drawn."""
    wg_ring(ax, x, y, r, w, col)


def fig_diversity():
    fig = plt.figure(figsize=(6.3, 4.3))
    # ---------------- (a) 2D grating couplers
    ax = fig.add_axes([0.0, 0.47, 1.0, 0.53]); frameless(ax, (0, 100), (0, 40), equal=False)
    s = 3.0; w = 0.45
    xg1, xg2, yg = 12, 88, 29
    gc2d(ax, xg1, yg, s, 0); gc2d(ax, xg2, yg, s, 1)
    xa1, xa2 = xg1 + 3.2 * s, xg2 - 3.2 * s            # end of the horizontal tapers
    yb = yg - 3.2 * s                                     # end of the downward tapers
    # arm 1: straight across the top with a ring
    wg_straight(ax, xa1, xa2, yg, w)
    wg_ring(ax, 50, yg - 3.3, 2.6, w)
    # arm 2: down, across the bottom with an identical ring, up
    ylow = 7.0; rc = 3.0
    xs = np.linspace(0, 1, 30)
    ax.plot([xg1, xg1], [yb, ylow + rc], color=MAT["si"], lw=2.0, solid_capstyle="butt")
    th = np.linspace(np.pi, 1.5 * np.pi, 20)
    ax.plot(xg1 + rc + rc * np.cos(th), ylow + rc + rc * np.sin(th), color=MAT["si"], lw=2.0)
    ax.plot([xg1 + rc, xg2 - rc], [ylow, ylow], color=MAT["si"], lw=2.0, solid_capstyle="butt")
    th = np.linspace(1.5 * np.pi, 2 * np.pi, 20)
    ax.plot(xg2 - rc + rc * np.cos(th), ylow + rc + rc * np.sin(th), color=MAT["si"], lw=2.0)
    ax.plot([xg2, xg2], [ylow + rc, yb], color=MAT["si"], lw=2.0, solid_capstyle="butt")
    wg_ring(ax, 50, ylow + 3.3, 2.6, w)
    for xr, yr in ((50, yg - 3.3), (50, ylow + 3.3)):
        box(ax, xr - 2.2, yr - 0.5, 4.4, 1.0, "tin", z=4, alpha=0.8)
    label(ax, 50, yg + 2.6, "arm 1: TE from polarisation x", fs=FS_SMALL, col=C1)
    label(ax, 50, ylow - 2.6, "arm 2: TE from polarisation y, identical ring and length", fs=FS_SMALL, col=C2)
    label(ax, xg1, yg + 6.4, "2D grating 1", fs=FS_SMALL); label(ax, xg2, yg + 6.4, "2D grating 2", fs=FS_SMALL)
    label(ax, xg1 - 5.0, yg - 13.5, "fibre in:\nany\npolarisation", fs=5.9, col=RED, ha="center")
    label(ax, xg2 + 5.5, yg - 13.5, "fibre out:\npowers of the\ntwo arms add", fs=5.9, col=RED, ha="center")
    arrow(ax, (xa1 + 2, yg + 1.0), (xa1 + 8, yg + 1.0), col=C1, lw=1.0, ms=6)
    arrow(ax, (xg1 + 1.4, yb - 1), (xg1 + 1.4, yb - 6), col=C2, lw=1.0, ms=6)
    note(ax, "schematic, not to scale", "lower right")
    panel(ax, "a", 0.0, 1.0)
    # ---------------- (b) edge coupler + PSR
    bx = fig.add_axes([0.0, 0.0, 0.56, 0.44]); frameless(bx, (0, 60), (0, 34), equal=False)
    ym, yt, ybt = 19, 27, 9
    block(bx, 6.5, ym, 9, 5.2, "edge\ncoupler", fs=6.0, fc="#E8EEF7")
    block(bx, 17.5, ym, 7.5, 5.2, "PSR", fs=6.4, fc="#F3F6FB")
    block(bx, 42.5, ym, 7.5, 5.2, "PSR", fs=6.4, fc="#F3F6FB")
    block(bx, 53.5, ym, 9, 5.2, "edge\ncoupler", fs=6.0, fc="#E8EEF7")
    wire(bx, [(11.0, ym), (13.75, ym)], col=OPT, lw=0.9, ms=5)
    wire(bx, [(46.25, ym), (49.0, ym)], col=OPT, lw=0.9, ms=5)
    for yy, lab, col in ((yt, "TE0 → identical TE circuit", C1), (ybt, "TM0 → TE0 → identical TE circuit", C2)):
        wire(bx, [(21.25, ym + (1.2 if yy > ym else -1.2)), (23, ym + (1.2 if yy > ym else -1.2)), (23, yy), (24.5, yy)], col=col, lw=0.9, arrow_end=False)
        block(bx, 30, yy, 11, 3.6, "", fc="#F3F6FB")
        wg_ring(bx, 30, yy, 1.2, 0.35)
        wire(bx, [(35.5, yy), (37, yy), (37, ym + (1.2 if yy > ym else -1.2)), (38.75, ym + (1.2 if yy > ym else -1.2))], col=col, lw=0.9, ms=5)
        label(bx, 30, yy + (2.9 if yy > ym else -2.9), lab, fs=5.8, col=col)
    label(bx, 6.5, ym - 4.3, "TE + TM", fs=5.8, col=RED); label(bx, 53.5, ym - 4.3, "TE + TM", fs=5.8, col=RED)
    note(bx, "block diagram", "lower right")
    panel(bx, "b", 0.0, 1.0)
    # ---------------- (c) PDL against the arms' detuning
    cx = fig.add_axes([0.66, 0.09, 0.33, 0.31])
    d = np.linspace(0, 150, 400)
    for fwhm, col, lab in ((640, C1, "FWHM 0.64 nm (Ch 14 demux)"), (100, C2, "FWHM 0.10 nm")):
        cx.plot(d, 10 * np.log10(1 + (2 * d / fwhm) ** 2), color=col, label=lab)
    cx.set_xlim(0, 150); cx.set_ylim(0, 3)
    finish(cx, "Detuning between the arms' rings (pm)", "PDL (dB)")
    cx.legend(loc="upper right", fontsize=5.8)
    tag(cx, "c")
    save(fig, "ch15_diversity")


if __name__ == "__main__":
    numbers()
    fig_diversity()
