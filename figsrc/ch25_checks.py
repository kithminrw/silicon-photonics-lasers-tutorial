"""Check of the small-signal derivation added to Chapter 26 (Section 26.1), for the Chapter 25 laser at 50 mA.

Run from the repository root:  python -I -X utf8 figsrc/ch25_checks.py   (NumPy only)
Linearises the rate equations of Section 25.3 (spontaneous emission into the mode left out), solves the 2 x 2 system
numerically at each frequency, and compares it with the closed form H = w_r^2/(w_r^2 - w^2 + j w gamma).
Also prints the linewidth numbers of the pitfall box.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from ch2x_lasers import FP, fp_op

q, c = 1.602e-19, 3e10
p = FP; vg = c / p["ng"]; V = p["L"] * p["w"] * p["d"]
am = np.log(1 / p["R"] ** 2) / (2 * p["L"]); tp = 1 / (vg * (p["ai"] + am))
Nth = p["Ntr"] * np.exp((p["ai"] + am) / p["Gam"] / p["g0"])
Ith = q * V / p["eta"] * (p["A"] * Nth + p["B"] * Nth ** 2 + p["C"] * Nth ** 3)
I = 50e-3; eps = p["eps"]; G = p["Gam"]

# operating point with gain compression: Gamma v_g g0 ln(N/Ntr)/(1 + eps S) = 1/tau_p and the carrier balance
S = G * tp * p["eta"] * (I - Ith) / (q * V)
for _ in range(50):
    N = p["Ntr"] * np.exp((1 + eps * S) / (G * vg * tp * p["g0"]))
    Rn = p["A"] * N + p["B"] * N ** 2 + p["C"] * N ** 3
    S = (p["eta"] * I / (q * V) - Rn) * G * tp
a = p["g0"] / N                                    # differential gain d g_N / dN of the logarithmic fit
inv_tdn = p["A"] + 2 * p["B"] * N + 3 * p["C"] * N ** 2
gNN = inv_tdn + vg * a * S / (1 + eps * S)
gNS = 1 / (G * tp * (1 + eps * S))
gSN = G * vg * a * S / (1 + eps * S)
gSS = eps * S / (tp * (1 + eps * S))
wr2 = gNS * gSN + gNN * gSS; gam = gNN + gSS
wr2_box = vg * a * S / (tp * (1 + eps * S))
K = 4 * np.pi ** 2 * (tp + eps / (vg * a))
print(f"operating point: N {N:.4e} (N_th without compression {Nth:.4e}), S {S:.3e} /cm3, a = g0/N {a:.3e} cm2, tau_dn {1e9/inv_tdn:.3f} ns")
print(f"f_r exact {np.sqrt(wr2)/2/np.pi/1e9:.3f} GHz, box formula {np.sqrt(wr2_box)/2/np.pi/1e9:.3f} GHz;"
      f" left-over term / box = {(wr2-wr2_box)/wr2_box*100:.2f} %  (eps/(tau_dn v_g a) = {eps*inv_tdn/(vg*a)*100:.2f} %)")
print(f"damping exact {gam/1e9:.3f} /ns; K f_r^2 + gamma_0 = {(K*wr2_box/(4*np.pi**2) + inv_tdn)/1e9:.3f} /ns; K = {K*1e12:.1f} ps;"
      f" gamma_0 = 1/tau_dn = {inv_tdn/1e9:.2f} /ns")
print(f"f_r from fp_op (the demo's formula, no compression in N): {fp_op(I)['fr']/1e9:.3f} GHz")

# numerical response of the linearised system against the closed form
f = np.linspace(1e6, 20e9, 4000); w = 2 * np.pi * f
J = np.array([[-gNN, -gNS], [gSN, -gSS]])
Hn = np.array([np.linalg.solve(1j * wi * np.eye(2) - J, [1.0, 0.0])[1] for wi in w]); Hn /= Hn[0]
Hc = wr2 / (wr2 - w ** 2 + 1j * w * gam)
print(f"max |H_numerical - H_closed| = {np.max(abs(Hn - Hc)):.2e}")
f3 = f[np.argmax(20 * np.log10(abs(Hc)) < -3)]
print(f"3 dB bandwidth {f3/1e9:.2f} GHz; cap 2 pi sqrt2 / K = {2*np.pi*np.sqrt(2)/K/1e9:.1f} GHz")

# pitfall: linewidth numbers (Section 26.4: 2.1 MHz with alpha = 4 at 6.5 mW per facet)
dnu_h, alpha = 2.1e6, 4.0
print(f"1 + alpha^2 = {1+alpha**2:.0f}: Schawlow-Townes {dnu_h/(1+alpha**2)/1e6:.3f} MHz; self-heterodyne beat 2 x {dnu_h/1e6:.1f} = {2*dnu_h/1e6:.1f} MHz;"
      f" total power used for P0: {dnu_h/2/1e6:.2f} MHz; coherence time 1/(pi dnu) {1/(np.pi*dnu_h)*1e9:.0f} ns = {1/(np.pi*dnu_h)*2e8:.0f} m of fibre")
