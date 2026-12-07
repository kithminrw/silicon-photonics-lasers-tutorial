"""Numbers for the two pitfalls added to Chapter 39 (printed only; no figure).

    python -I -X utf8 figsrc/ch38_extra.py

1. Which width was measured: top and bottom widths of a strip with sloped walls (Applied Nanotools quotes about 88 deg
   now and 82 deg before January 2021), and the ring error if either is taken for the width a vertical-wall model uses.
2. Width and thickness treated as independent: Section 32.5's ring on the wafers of Chapter 39 spreads +-7.1 nm (3 sigma)
   if the two are independent and +-9.0 nm with their correlation of 0.66; the share of dies a +-7.1 nm budget misses.
"""
import json, os
import numpy as np
from scipy.stats import norm

HERE = os.path.dirname(os.path.abspath(__file__))
s = json.load(open(os.path.join(HERE, "ch38_sims.json")))["guides"]["strip500"]

print("1. top and bottom widths, 220 nm strip")
for a in (88.0, 82.0):
    d = 2 * 220 / np.tan(np.radians(a))
    shift = 1550 * s["dW"] * (d / 2) / s["ng"]
    print(f"  {a:.0f} deg: top and bottom differ by {d:.1f} nm; either is {d/2:.1f} nm from the width at mid-height, "
          f"which moves a 500 nm strip ring by {shift:.1f} nm")

print("2. a tuning budget from independent statistics")
sig_true = 9.0 / 3
for budget in (7.1, 9.0):
    z = budget / sig_true
    print(f"  budget +-{budget} nm against a true sigma of {sig_true:.1f} nm: z = {z:.2f}, dies outside {100*2*norm.sf(z):.2f} %")
print(f"  designed for: {100*2*norm.sf(3):.2f} %")
