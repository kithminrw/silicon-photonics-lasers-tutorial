"""Numbers for the pitfall and the design-question answer added to Chapter 26.

Run from the repository root:  python -I -X utf8 figsrc/ch26_checks.py   (NumPy only)
"""
import numpy as np

lam, ng, neff = 1.55, 4.18, 2.446          # um; strip 500 x 220 nm (Chapter 6, femwell)
R1, R2 = 10.0, 11.0


def fsr(n, R): return lam ** 2 / (n * 2 * np.pi * R) * 1e3       # nm


for name, n in (("n_g", ng), ("n_eff", neff)):
    f1, f2 = fsr(n, R1), fsr(n, R2)
    print(f"with {name} = {n}: FSR {f1:.2f} and {f2:.2f} nm, FSR_V {f1*f2/(f1-f2):.1f} nm, gearing {f1/(f1-f2):.1f}")
print(f"ratio n_g/n_eff = {ng/neff:.3f}")
# heater tuning per index change: d lambda = lambda dn_eff / n_g, against lambda dn_eff / n_eff
dn = 1e-3
print(f"dn_eff = 1e-3 moves a resonance by {lam*dn/ng*1e3:.3f} nm (n_g), not {lam*dn/neff*1e3:.3f} nm (n_eff)")
# answer: heater power for a 40 nm range on ring 2 (Lab 11: a hop every 5.15 mW, 9.15 nm per hop; 51 mW per Vernier period)
print(f"40 nm by hops: {40/9.15:.2f} hops x 5.15 mW = {40/9.15*5.15:.1f} mW; or 40/91.5 x 51 mW = {40/91.5*51:.1f} mW")
