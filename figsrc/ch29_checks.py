"""Checks for the numbers added to Chapter 29 in Dec 2026 (pitfall box: T0 measured with continuous current).

Run from the repository root:   python -I -X utf8 figsrc/ch29_checks.py
The self-heating model of Figures 27.6 and 29.6 (lasing() in figsrc/ch29_figs.py): threshold 20 mA without heating,
T0 = 60 K for the gain medium, V = 0.9 V + 6 ohm x I, slope efficiency 0.262 W/A, the thermal impedances of Table 29.1
(figsrc/ch29_thermal.json).

A CW threshold measurement at heat-sink temperature T_s finds the current I that solves
    I = I_th0 exp([T_s - T_ref + Z I V(I)] / T0)            (no light yet at threshold, so P_diss = I V)
and an apparent T0 from two heat-sink temperatures, (T_s2 - T_s1) / ln(I2 / I1). Pulsed thresholds give T0 itself.
Feeding the apparent T0 back into the self-consistent model counts the self-heating twice.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ch29_figs import lasing, ITH0, V0, RS, T0, D     # noqa: E402
import ch29_figs                                       # noqa: E402
import numpy as np                                     # noqa: E402

I0, POUT0 = 0.100, 0.020
ETA = POUT0 / (I0 - ITH0 * math.exp(80.0 * (I0 * (V0 + RS * I0) - POUT0) / T0))     # as in fig_livt: 0.262 W/A


def cw_threshold(Z, dTs, t0=T0):
    """Lowest current solving the threshold condition at a heat sink dTs above the reference; None if none exists."""
    I = np.linspace(1e-4, 0.5, 500001)
    f = ITH0 * np.exp((dTs + Z * I * (V0 + RS * I)) / t0) - I
    k = np.argmax(f <= 0)
    return None if f[k] > 0 else I[k]


print(f"slope efficiency {ETA:.4f} W/A")
apparent = {}
for case in ("native", "shunt", "slab", "box"):
    Z = D[case]["Zth"]
    out = []
    for hi in (30.0, 60.0):                            # heat sink at 20 and 50 C, and at 20 and 80 C
        i1, i2 = cw_threshold(Z, 0.0), cw_threshold(Z, hi)
        if i2 is None:
            out.append(f"20->{20 + hi:.0f} C: no CW threshold at {20 + hi:.0f} C")
            continue
        t0a = hi / math.log(i2 / i1)
        apparent[(case, hi)] = t0a
        out.append(f"20->{20 + hi:.0f} C: I_th {i1 * 1e3:.1f} -> {i2 * 1e3:.1f} mA, apparent T0 {t0a:.1f} K")
    print(f"{case:6s} Z {Z:5.0f} K/W: " + "; ".join(out))

print("Double counting: the self-consistent model with the apparent T0 (20 -> 50 C) instead of 60 K")
for case in ("slab", "box"):
    Z = D[case]["Zth"]
    Is = np.linspace(0.0, 0.4, 801)
    for t0 in (T0, apparent[(case, 30.0)]):
        ch29_figs.T0 = t0                                 # lasing() reads the module's T0
        res = np.array([lasing(I, Z, ETA) for I in Is])
        k = int(np.argmax(res[:, 0]))
        p100 = lasing(I0, Z, ETA)
        print(f"   {case:4s} T0 {t0:4.1f} K: P(100 mA) {p100[0] * 1e3:.1f} mW at +{p100[1]:.1f} K; "
              f"peak {res[k, 0] * 1e3:.1f} mW at {Is[k] * 1e3:.0f} mA")
    ch29_figs.T0 = T0
