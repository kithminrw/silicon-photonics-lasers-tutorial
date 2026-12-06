"""Checks for the numbers added to Chapter 19 in Dec 2026 (answer box and pitfall box).

Run from the repository root:   python -I -X utf8 figsrc/ch19_checks.py
Reads figsrc/ch19_pn.json (Table 19.1); nothing here changes the PN numbers, it only quotes them.

1. Answer box: the loss-efficiency products of Table 19.1's 5e17 junction and of one TFLN arm (Worked Example 19.2,
   under 0.5 dB/cm from Table 19.2), the length and loss of a single arm that gives pi at 2 V, and the intrinsic Q
   that the 1e18 junction's free-carrier loss alone would allow in a ring, Q_i = 2 pi n_g / (lambda alpha).
2. Pitfall box: a TM mode in an x-cut TFLN ridge is polarised along x (ordinary) and sees the lateral field along z
   through r13 instead of r33. Coefficients: n_e 2.14, r33 30.9 pm/V (Worked Example 19.2); n_o 2.21, r13 9.6 pm/V
   (the usual values for congruent LN at 1550 nm, as tabulated in the TFLN review zhu2021). Same gap and overlap.
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PN = json.load(open(os.path.join(HERE, "ch19_pn.json")))
LAM_CM = 1.55e-4
NG_RIB = 3.89


def row(N, V):
    c = next(c for c in PN["cases"] if c["N"] == N)
    return c, next(r for r in c["rows"] if r["V"] == V)


# ------------------------------------------------------------------ 1. answer box
c5, r5 = row(5e17, 2)
vpil, loss = r5["VpiL_Vcm"], c5["loss_dB_cm"]
print(f"1. Si PN 5e17: VpiL {vpil:.3f} V cm, loss {loss:.2f} dB/cm, product {vpil * loss:.1f} dB V; "
      f"pi at 2 V: L {vpil / 2 * 10:.2f} mm, loss {vpil / 2 * loss:.2f} dB")
vpil_ln, loss_ln = 5.1, 0.5
print(f"   TFLN one arm: VpiL {vpil_ln} V cm, loss < {loss_ln} dB/cm, product < {vpil_ln * loss_ln:.2f} dB V; "
      f"pi at 2 V: L {vpil_ln / 2:.2f} cm, loss < {vpil_ln / 2 * loss_ln:.2f} dB; ratio of products "
      f"{vpil * loss / (vpil_ln * loss_ln):.1f}")
c18 = next(c for c in PN["cases"] if c["N"] == 1e18)
for dbcm in (c18["loss_dB_cm"], 28.0):
    alpha = dbcm / (10 / math.log(10))                  # 1/cm
    qi = 2 * math.pi * NG_RIB / (LAM_CM * alpha)
    print(f"   1e18 junction, {dbcm:.2f} dB/cm ({alpha:.3f} /cm) over the whole ring: Q_i = {qi:.0f}; "
          f"over Q_L 8000: {qi / 8000:.2f}")

# ------------------------------------------------------------------ 2. pitfall: TM in x-cut TFLN
LAM, G, GAM = 1.55e-6, 5e-6, 0.5
ne, r33 = 2.14, 30.9e-12
no, r13 = 2.21, 9.6e-12
te = LAM * G / (ne ** 3 * r33 * GAM) * 100              # V cm
tm = LAM * G / (no ** 3 * r13 * GAM) * 100
print(f"2. n_e^3 r33 = {ne ** 3 * r33 * 1e12:.0f} pm/V, n_o^3 r13 = {no ** 3 * r13 * 1e12:.0f} pm/V, ratio "
      f"{ne ** 3 * r33 / (no ** 3 * r13):.2f}")
print(f"   VpiL one arm: TE {te:.2f} V cm, TM {tm:.2f} V cm; push-pull {te / 2:.2f} -> {tm / 2:.2f} V cm "
      f"(V_pi of a 1 cm push-pull modulator {te / 2:.1f} -> {tm / 2:.1f} V)")
