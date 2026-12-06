"""Checks of the noise-figure derivation and the numbers of the pitfall added to Chapter 28.

Run from the repository root:  python -I -X utf8 figsrc/ch28_checks.py   (NumPy only)
The amplifier is that of Worked Example 28.1 (modal gain 35 /cm, alpha_i 5 /cm, 1 mm, n_sp 2) with the illustrative
parabolic gain spectrum of the ASE figure (Figure 28.4a: 40 nm half-width, one polarisation).
"""
import numpy as np

h, c = 6.626e-34, 2.998e8
G0, AI, NSP, L = 35.0, 5.0, 2.0, 0.1
lam0 = 1550e-9; hnu = h * c / lam0
G = np.exp((G0 - AI) * L)

# ASE from dS/dz = (Gamma g - alpha_i) S + n_sp Gamma g h nu, integrated along z (RK4)
n = 2000; dz = L / n; Sa = 0.0
f = lambda s: (G0 - AI) * s + NSP * G0 * hnu
for _ in range(n):
    k1 = f(Sa); k2 = f(Sa + dz / 2 * k1); k3 = f(Sa + dz / 2 * k2); k4 = f(Sa + dz * k3)
    Sa += dz / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
Sa_cf = NSP * hnu * (G - 1) * G0 / (G0 - AI)
print(f"ASE density at the peak: integrated {Sa:.5e} W/Hz, closed form {Sa_cf:.5e} W/Hz; in 0.1 nm "
      f"{10*np.log10(Sa_cf*c*0.1e-9/lam0**2*1e3):.1f} dBm")
# noise figure from the SNR ratio (signal-ASE beat against the input shot noise), with and without the signal shot noise
F = 2 * Sa_cf / (G * hnu)
print(f"F = 2 S_ASE/(G h nu) = {F:.3f} = {10*np.log10(F):.2f} dB; with the signal's own shot noise (+1/G) {10*np.log10(F + 1/G):.2f} dB;"
      f" ideal (n_sp 1, no loss) at this gain {10*np.log10(2*(G-1)/G):.2f} dB, high-gain limit {10*np.log10(2):.2f} dB")

# pitfall: gain measured with a broadband power meter, which also collects the ASE
lam = np.linspace(1450e-9, 1650e-9, 40001)
gl = G0 * np.clip(1 - ((lam * 1e9 - 1550) / 40) ** 2, 0, None)
Gl = np.exp((gl - AI) * L)
dg = np.where(np.abs(gl - AI) < 1e-9, 1e-9, gl - AI)
Sl = np.where(gl > 0, NSP * (h * c / lam) * (Gl - 1) * gl / dg, 0.0)
nu = c / lam
Pase = abs(np.trapezoid(Sl, nu))
print(f"total ASE (one polarisation, whole band): {Pase*1e3:.4f} mW = {10*np.log10(Pase*1e3):.1f} dBm;"
      f" ASE inside a 1 nm filter {10*np.log10(Sa_cf*c*1e-9/lam0**2*1e3):.1f} dBm")
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ch28_figs import amp                       # the saturating amplifier of Worked Example 28.1
for pin in (-30.0, -25.0, -20.0, -10.0):
    ps = amp(np.array([10 ** (pin / 10)]), 1.0)[0]  # mW, with saturation (the ASE is taken as unsaturated)
    meas = 10 * np.log10((ps + Pase * 1e3) / 10 ** (pin / 10))
    print(f"   input {pin:.0f} dBm: signal out {10*np.log10(ps):.1f} dBm (gain {10*np.log10(ps)-pin:.2f} dB); power meter reads"
          f" {10*np.log10(ps + Pase*1e3):.1f} dBm, apparent gain {meas:.1f} dB")
