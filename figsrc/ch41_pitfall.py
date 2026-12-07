"""Numbers of the pitfall box of Section 42.7 (an extinction penalty counted twice, or not at all).

    python -I -X utf8 figsrc/ch41_pitfall.py

Uses the receiver model of figsrc/ch41_links.py (Chapter 22's receiver: 0.9 A/W, 20 pA/sqrt(Hz), shot noise) and the
budget of Table 42.1 (+10 dBm per lane, 12.7 dB of loss, 3.0 dB of allowances, lasers at 15 % wall plug).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ch41_links import nrz_ber, sensitivity, e_laser, S_REF, LOSS, PEN   # noqa: E402

P_LASER = 10.0
P_RX = P_LASER - LOSS


def main():
    s_ideal = sensitivity(lambda p: nrz_ber(p, r=1e9))
    pen = S_REF - s_ideal
    print(f"sensitivity at 1e-12: 4 dB ER {S_REF:.2f} dBm, ideal ER {s_ideal:.2f} dBm, ER penalty {pen:.2f} dB")
    m_true = P_RX - PEN - S_REF
    m_twice = m_true - pen
    m_none = P_RX - PEN - s_ideal
    print(f"margin: right {m_true:.2f} dB; penalty counted twice {m_twice:.2f} dB; ideal-ER sensitivity used {m_none:.2f} dB")
    extra = 3.0 - m_twice
    e0 = e_laser(P_LASER, 50e9)
    e1 = e_laser(P_LASER + extra, 50e9)
    print(f"to restore 3 dB after double counting: +{extra:.2f} dB of laser, {e0:.3f} -> {e1:.3f} pJ/bit (+{e1 - e0:.2f})")
    # rounded as in the text: 5.9 - 3.7 = 2.2 dB, +0.8 dB of laser
    e08 = e_laser(P_LASER + 0.8, 50e9)
    print(f"with the rounded 0.8 dB: +{e08 - e0:.2f} pJ/bit")


if __name__ == "__main__":
    main()
