"""Checks for the numbers added to Chapter 31 in Dec 2026 (answer box).

Run from the repository root:   python -I -X utf8 figsrc/ch30_checks.py
The lognormal wear-out of Worked Example 31.3 (Ea 0.61 eV, t50 1.064e6 h at 40 C, sigma 0.618) at the junction
temperatures of Worked Example 31.9 (case 40 C plus the MQW rise of Table 30.1 at 130 mW, figsrc/ch29_thermal.json),
with 10 FIT of random failures per laser and 70 FIT for the rest of the module, as in figsrc/ch30_figs.py.
"""
import json
import math
import os

from scipy.optimize import brentq
from scipy.stats import norm

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "ch29_thermal.json")))
KB, C2K, H_YR = 8.617e-5, 273.15, 8766.0
EA, T50_40, SIG = 0.61, 1.064e6, 0.618
CASE_T, N_LASERS, RANDOM_FIT, OTHER_FIT = 40.0, 4, 10.0, 70.0


def t50(Tj):
    return T50_40 / math.exp(EA / KB * (1 / (40 + C2K) - 1 / (Tj + C2K)))


def hazard(t_h, Tj):
    z = math.log(t_h / t50(Tj)) / SIG
    return norm.pdf(z) / (SIG * t_h * norm.sf(z)) * 1e9


print(f"t50 at 40 C: {T50_40 / H_YR:.0f} years; wear-out at 10 years {hazard(10 * H_YR, 40.0):.1f} FIT")
for case, lab in (("native", "InP substrate"), ("shunt", "slab + Cu shunts"), ("slab", "Si slab"), ("box", "Si strip")):
    Tj = CASE_T + D[case]["dT_mqw"]
    b1 = t50(Tj) * math.exp(norm.ppf(0.01) * SIG)
    t10 = brentq(lambda y: hazard(y * H_YR, Tj) - RANDOM_FIT, 0.01, 200)
    mod5 = N_LASERS * (hazard(5 * H_YR, Tj) + RANDOM_FIT) + OTHER_FIT
    print(f"{lab:17s}: Tj {Tj:5.1f} C (rise {D[case]['dT_mqw']:.1f} K); median life {t50(Tj) / H_YR:6.1f} years; "
          f"B1 {b1 / H_YR:5.1f} years; wear-out reaches 10 FIT per laser after {t10:5.1f} years; module at 5 years {mod5:.0f} FIT")

# the hottest junction that still gives a ten-year B1 life (1 % worn out), and the thermal impedance that allows it
t50_need = 10 * H_YR / math.exp(norm.ppf(0.01) * SIG)
Tj_max = 1 / (1 / (40 + C2K) - math.log(T50_40 / t50_need) * KB / EA) - C2K
print(f"ten-year B1 needs t50 >= {t50_need:.3g} h: junction at most {Tj_max:.1f} C, a rise of {Tj_max - CASE_T:.1f} K at a "
      f"{CASE_T:.0f} C case, so Z_th <= {(Tj_max - CASE_T) / 0.130:.0f} K/W at 130 mW")
