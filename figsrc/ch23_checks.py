"""Numbers for the design-question answer and the pitfall added to Chapter 24.

Run from the repository root:  python -I -X utf8 figsrc/ch23_checks.py   (NumPy and SciPy; uses ch23_gain.py)
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from ch23_gain import gain

QE = 1.602e-19
A, B, C = 1e8, 1e-10, 3e-29          # Section 24.6
g0, Ntr, Gam, eta, Vact = 1500.0, 2e18, 0.06, 0.8, 400e-4 * 2e-4 * 0.05e-4   # the laser demo's fit and the Chapter 25 laser
R = lambda N: A * N + B * N ** 2 + C * N ** 3

# --- answer: where is the peak at the density the Chapter 25 laser needs?
for N in (1.3e18, 2.0e18, 2.7e18, 5.0e18):
    E, g, dF, Eg = gain(N)
    sel = E >= Eg; j = np.where(sel)[0][np.argmax(g[sel])]
    print(f"N = {N:.2e}: peak {g[j]:.0f} /cm at {1239.84/E[j]:.0f} nm, {1000*(E[j]-Eg):.0f} meV above the gap;"
          f" E_Fc - E_Fv - E_g = {1000*(dF-Eg):.0f} meV")
print(f"transparency share of the threshold density: 1.3/2.7 = {1.3/2.7:.2f}")
Nth = Ntr * np.exp(725 / g0)
print(f"demo fit: N_th {Nth:.3e}; shares A:B:C at N_th = {A*Nth/R(Nth):.2f} : {B*Nth**2/R(Nth):.2f} : {C*Nth**3/R(Nth):.2f}")

# --- pitfall: modal gain read as material gain
gm = 43.5                                   # modal gain needed, /cm
N_wrong = Ntr * np.exp(gm / g0)
I_right = QE * Vact * R(Nth) / eta; I_wrong = QE * Vact * R(N_wrong) / eta
print(f"modal 43.5 /cm read as material gain: N = {N_wrong:.3e} (right {Nth:.3e}); I_th {I_wrong*1e3:.1f} mA (right {I_right*1e3:.1f} mA)")
print(f"material 725 /cm demanded as modal gain: g = 725/0.06 = {725/Gam:.0f} /cm, N = {Ntr*np.exp(725/Gam/g0):.2e} cm^-3")
