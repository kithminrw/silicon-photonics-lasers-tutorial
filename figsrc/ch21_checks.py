"""Checks for the numbers added to Chapter 22 in Dec 2026 (pitfall box: thinning an RC-limited photodiode).

Run from the repository root:   python -I -X utf8 figsrc/ch21_checks.py
The photodiode model of Worked Example 22.1, Figure 22.2 and the pdbw demo (pd_model in figsrc/ch21_figs.py):
v_sat 6e4 m/s, eps_r 16.2, 5 fF of parasitics, 70 ohm, f_t = 0.45 v_sat/d, f_RC = 1/(2 pi R C),
1/f^2 = 1/f_t^2 + 1/f_RC^2, waveguide detectors 4 um wide, 3000 /cm with half the mode in the germanium (assumed).
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ch21_figs import pd_model, WWG                     # noqa: E402

for L in (15.0, 50.0):
    for d in (0.3, 0.5, 0.6):
        f, frc, ft, C, R = pd_model(np.array([d]), L * WWG, length_um=L)
        lim = "RC" if frc[0] < ft[0] else "transit"
        print(f"{L:4.0f} x 4 um, d {d:.1f} um: C {C[0] * 1e15:5.1f} fF, f_RC {frc[0] / 1e9:5.1f} GHz, f_t {ft[0] / 1e9:5.1f} GHz "
              f"-> {f[0] / 1e9:5.1f} GHz ({lim}-limited); responsivity {float(np.atleast_1d(R)[0]):.3f} A/W")
d = np.linspace(0.1, 2.0, 1901)
for L in (15.0, 50.0):
    f = pd_model(d, L * WWG, length_um=L)[0]
    j = np.argmax(f)
    print(f"{L:4.0f} x 4 um: optimum d {d[j]:.2f} um, {f[j] / 1e9:.1f} GHz")
