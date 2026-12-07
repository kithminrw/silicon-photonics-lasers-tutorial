"""Numbers for the derivations, the design-question answer and the pitfall added to Chapter 25.

Run from the repository root:  python -I -X utf8 figsrc/ch24_checks.py
NumPy only. The laser is the 400 um Fabry-Perot laser of Worked Example 25.1 (FP in ch2x_lasers.py); the cavity-length
analysis (Figure 25.4, Worked Example 25.2) is in ch24_figs.py (fig_cavity), which also prints the pitfall's numbers.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from ch24_figs import P_, QE, VG, V, AM, TP, GTH, NTH, ITH, HV, HVQ, rrec, cavity_model

print(f"h nu / q = 1.2398 um V / {P_['lam']} um = {HVQ:.4f} V")

# --- threshold from the round trip: R1 R2 exp(2 (Gamma g - alpha_i) L) = 1
L, R = P_["L"], P_["R"]
rt = R * R * np.exp(2 * (P_["Gam"] * GTH - P_["ai"]) * L)
print(f"round trip at threshold: R^2 exp(2(Gamma g_th - alpha_i)L) = {rt:.6f}; Gamma g_th = {P_['Gam']*GTH:.2f} /cm")

# --- from photon density to output power, at 50 mA
I = 50e-3
S = P_["Gam"] * TP * P_["eta"] * (I - ITH) / (QE * V)            # from v_g g_th S = eta_i (I - I_th)/(qV), Gamma v_g g_th = 1/tau_p
nph = S * V / P_["Gam"]
Pout = HV * VG * AM * S * V / P_["Gam"]                          # both facets
Pform = P_["eta"] * AM / (P_["ai"] + AM) * HVQ * (I - ITH)
print(f"50 mA: S = {S:.3e} /cm3, photons in the cavity {nph:.3e}, P_out (both facets) = h nu v_g alpha_m S V/Gamma = {Pout*1e3:.2f} mW;"
      f" eta_d (h nu/q)(I - I_th) = {Pform*1e3:.2f} mW; per facet {Pout/2*1e3:.2f} mW")
print(f"mode volume V/Gamma = {V/P_['Gam']:.3e} cm3; tau_p = {TP*1e12:.2f} ps")

# --- design-question answer: length, and an HR-coated rear facet, for 10 mW from the front
print("length sweep (uncoated, R = 0.32 both ends): I_th, slope per facet, current for 10 mW per facet")
for Lu in (200, 300, 400, 500, 600, 1000):
    Ith, J, etad, Nth = cavity_model(Lu)
    sl = etad / 2 * HVQ
    print(f"   {Lu:5d} um: N_th {Nth:.3e}, I_th {Ith*1e3:5.1f} mA, J_th {J:5.0f} A/cm2, eta_d {etad:.3f}, slope {sl:.3f} W/A,"
          f" 10 mW at {(Ith + 10e-3/sl)*1e3:5.1f} mA")


def coated(Lu, R1, R2):
    Lc = Lu * 1e-4; am = np.log(1 / (R1 * R2)) / (2 * Lc)
    Nth = P_["Ntr"] * np.exp((P_["ai"] + am) / (P_["Gam"] * P_["g0"]))
    Ith = QE * P_["w"] * Lc * P_["d"] * rrec(Nth) / P_["eta"]
    etad = P_["eta"] * am / (P_["ai"] + am)
    f1 = (1 - R1) * np.sqrt(R2) / ((1 - R1) * np.sqrt(R2) + (1 - R2) * np.sqrt(R1))     # share leaving the front facet
    return am, Nth, Ith, etad, f1


for Lu in (300, 400):
    am, Nth, Ith, etad, f1 = coated(Lu, 0.32, 0.90)
    sl = etad * f1 * HVQ
    print(f"   {Lu} um, rear HR 0.90: alpha_m {am:.2f} /cm, N_th {Nth:.3e}, I_th {Ith*1e3:.1f} mA, eta_d {etad:.3f}, front share {f1:.3f},"
          f" front slope {sl:.3f} W/A, 10 mW at {(Ith + 10e-3/sl)*1e3:.1f} mA")
