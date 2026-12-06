"""Checks for the numbers added to Chapter 20 in Dec 2026 (pitfall box: a V_pi L taken at the wrong bias).

Run from the repository root:   python -I -X utf8 figsrc/ch20_checks.py
Uses the static ring model of figsrc/ch20_rrm.py (Worked Example 20.2's ring: 7.2 um, n_g 3.89, Q_i 15 000,
Q_L 8000, 2 Vpp, 80 % of the ring covered) and the 1e18 junction of figsrc/ch19_pn.json (Table 19.1).

Table 19.1's V_pi L is the large-signal figure lambda V / (2 dn(0 -> V)); a modulator biased at 2 V and swung +/-1 V
responds to the slope dn/dV at 2 V (central difference over 1-3 V, the 5.6e-5 per volt of Worked Example 20.2).
For each efficiency the laser is placed where the insertion loss is 3.0 dB, as in Worked Example 20.2.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ch20_rrm as R                                     # noqa: E402

PN = json.load(open(os.path.join(HERE, "ch19_pn.json")))
c18 = next(c for c in PN["cases"] if c["N"] == 1e18)
dn = {0: 0.0}
dn.update({r["V"]: r["dneff"] for r in c18["rows"]})
F, LAM_NM = 0.8, 1550.0


def pm_per_V(dndv):
    return LAM_NM * F * dndv / R.NG * 1e3


def er_at_il(eff, il_target=3.0):
    lo, hi = -600e-12, 0.0                               # laser blue of the resonance
    for _ in range(100):
        m = (lo + hi) / 2
        if R.er_il(m, eff)[1] > il_target: hi = m
        else: lo = m
    return R.er_il((lo + hi) / 2, eff), (lo + hi) / 2


rows = [("slope at 2 V (1-3 V)", (dn[3] - dn[1]) / 2),
        ("average 0 -> 2 V (Table 19.1's 1.09 V cm)", dn[2] / 2),
        ("average 0 -> 0.5 V (0.88 V cm)", dn[0.5] / 0.5)]
for lab, d in rows:
    e = pm_per_V(d)
    (er, il), det = er_at_il(e * 1e-12)
    print(f"{lab:42s}: dn/dV {d:.3e} /V -> {e:.1f} pm/V; at IL {il:.2f} dB, ER {er:.2f} dB (laser {det * 1e12:.0f} pm blue)")
print(f"VpiL from the 0 -> 2 V average: {LAM_NM * 1e-7 / (2 * dn[2] / 2):.3f} V cm; from the slope at 2 V: "
      f"{LAM_NM * 1e-7 / (2 * (dn[3] - dn[1]) / 2):.3f} V cm")
for e in (40.0, 50.0):                                   # Worked Example 20.2's other two cases, as a check of the model
    (er, il), det = er_at_il(e * 1e-12)
    print(f"check {e:.0f} pm/V: ER {er:.2f} dB at IL {il:.2f} dB")
