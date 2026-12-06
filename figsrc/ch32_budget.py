"""Numbers of Worked Example 32.1 (a budget for the first chip) and of the pitfall box of Section 32.7.

    python -I -X utf8 figsrc/ch32_budget.py

Inputs, all from elsewhere in the book:
  openEBL design area 605 x 410 um, couplers on a 127 um pitch, >= 60 um between circuits (Ch 36, Lab 7);
  PDK grating coupler 4.1 dB at its peak, 30.6 nm 1 dB bandwidth (Ch 15, Fig 32.5); PDK Y-branch 0.28 dB (Ch 10);
  strip waveguide n_g 4.18, 2 dB/cm (Ch 6); routed lengths of Lab 7's devices (Lab 7, Checkpoint D);
  10 um rings, FSR 9.15 nm, extinction 4.1 / 11.0 / 16.7 dB at gaps 200 / 250 / 300 nm (Table 12.1, Lab 7);
  detector dynamic range 60 dB (Ch 39); gdsfactory's default 90-degree Euler bend, p = 0.5, 10 um footprint
  (Ch 35: 16.637 um long, 7.061 um minimum radius), recomputed here.
"""
import numpy as np
from scipy.integrate import quad

LAM = 1.55          # um
NG = 4.18
LOSS = 2.0          # dB/cm
GC, GC_BW = 4.1, 30.6
YB = 0.28


def db_wg(L_um):
    return LOSS * L_um * 1e-4


def budget():
    print("Area")
    H, W, P = 410.0, 605.0, 127.0
    n_col = int(H // P) + 1
    print(f"  couplers per {H:.0f} um column: {n_col}, spanning {(n_col - 1) * P:.0f} um -> {n_col // 2} two-coupler circuits")
    print(f"  Lab 7 places them at y = 20, 147, 263, 390 um: gap between circuits {263 - 147:.0f} um (>= 60 um)")

    print("Signal at the coupler peak (Lab 7 routed lengths)")
    two_gc = 2 * GC
    loop = db_wg(140.3)
    mzi_wg = (db_wg(10.0 + 229.9 + 50.0), db_wg(10.0 + 229.9 + 150.0))
    mzi = 2 * YB + np.mean(mzi_wg)
    ring = db_wg(230.3)
    spirals = [db_wg(L) for L in (1299.0, 3006.7, 4871.9)]
    print(f"  two couplers {two_gc:.1f} dB")
    print(f"  loopback 140.3 um: +{loop:.3f} dB -> {two_gc + loop:.2f} dB")
    print(f"  MZI: Y-branches {2*YB:.2f} dB + waveguide {mzi_wg[0]:.3f}-{mzi_wg[1]:.3f} dB = {mzi:.2f} dB -> {two_gc + mzi:.2f} dB")
    print(f"  ring routing 230.3 um: +{ring:.3f} dB; at resonance +4.1 / 11.0 / 16.7 dB -> "
          + ", ".join(f"{two_gc + ring + e:.1f}" for e in (4.1, 11.0, 16.7)) + " dB")
    print(f"  spirals: " + ", ".join(f"{s:.2f}" for s in spirals) + f" dB -> worst {two_gc + spirals[-1]:.2f} dB")
    print(f"  deepest feature {two_gc + ring + 16.7:.1f} dB, against a 60 dB detector range: {60 - (two_gc + ring + 16.7):.0f} dB to spare")

    print("Band")
    fsr_mzi = LAM ** 2 / (NG * 100.0) * 1e3
    print(f"  MZI dL = 100 um: FSR {fsr_mzi:.2f} nm, {GC_BW / fsr_mzi:.1f} fringes in the 1 dB band")
    fsr_ring = LAM ** 2 / (NG * 2 * np.pi * 10.0) * 1e3
    print(f"  10 um ring: FSR {fsr_ring:.2f} nm, {GC_BW / fsr_ring:.1f} FSRs in the 1 dB band")


def euler_bend(R=10.0, angle=90.0, p=0.5):
    """gdsfactory-style partial Euler bend: clothoid, circular arc, clothoid; scaled so that its end point is that
    of a circular bend of radius R (with_arc_floorplan=True). Returns (length, minimum radius)."""
    a = np.radians(angle)
    sp = np.sqrt(p * a)                 # clothoid length for A = 1 (curvature = s)
    Rp = 1 / sp                         # radius where the clothoid meets the arc
    s0 = 2 * sp + Rp * a * (1 - p)
    def theta(s):
        if s < sp:
            return s * s / 2
        if s < s0 - sp:
            return sp * sp / 2 + (s - sp) / Rp
        return a - (s0 - s) ** 2 / 2
    x = quad(lambda s: np.cos(theta(s)), 0, s0, points=[sp, s0 - sp], limit=200)[0]
    y = quad(lambda s: np.sin(theta(s)), 0, s0, points=[sp, s0 - sp], limit=200)[0]
    # end point of a circular bend of radius R through the same angle
    xc, yc = R * np.sin(a), R * (1 - np.cos(a))
    scale = np.hypot(xc, yc) / np.hypot(x, y)
    return s0 * scale, Rp * scale


def pitfall():
    L_e, R_min = euler_bend()
    L_c = np.pi / 2 * 10.0
    print("Pitfall: Euler bends drawn, circular arcs in the sketch")
    print(f"  Euler 90-degree bend, 10 um footprint: length {L_e:.3f} um, minimum radius {R_min:.3f} um (Ch 35: 16.637, 7.061)")
    print(f"  circular: {L_c:.3f} um; difference per bend {L_e - L_c:.3f} um")
    dL0 = 100.0
    extra = 4 * (L_e - L_c)
    dL = dL0 + extra
    fsr0 = LAM ** 2 / (NG * dL0) * 1e3
    fsr = LAM ** 2 / (NG * dL) * 1e3
    ng_wrong = LAM ** 2 / (fsr * 1e-3 * dL0)
    print(f"  four extra bends: drawn dL = {dL:.2f} um ({extra:.2f} um long); FSR {fsr:.3f} nm instead of {fsr0:.3f} nm")
    print(f"  n_g extracted with the sketch's 100 um: {ng_wrong:.3f} ({100 * (ng_wrong / NG - 1):.1f} % high)")


if __name__ == "__main__":
    budget()
    pitfall()
