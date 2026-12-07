"""Checks of the derivations and numbers added to Chapter 23 (Einstein relations, cross-section, pitfall).

Run from the repository root:  python -I -X utf8 figsrc/ch22_checks.py   (NumPy only)
"""
import numpy as np

h, c, k = 6.62607e-34, 2.99792e8, 1.380649e-23

# --- Einstein relations: the rate balance reproduces Planck's law at any temperature only with B12 = B21 and
#     A21/B21 = 8 pi n^3 h nu^3 / c^3
n, lam = 1.45, 1.53e-6; nu = c / lam
A21 = 1 / 10e-3                                     # 10 ms (erbium)
B21 = A21 * c ** 3 / (8 * np.pi * n ** 3 * h * nu ** 3)
for T in (300.0, 3000.0, 30000.0):
    r = np.exp(-h * nu / (k * T))                   # N2/N1, Boltzmann (equal degeneracies)
    rho_balance = A21 * r / (B21 * (1 - r))         # from B12 rho N1 = A21 N2 + B21 rho N2 with B12 = B21
    rho_planck = 8 * np.pi * n ** 3 * h * nu ** 3 / c ** 3 / (np.exp(h * nu / (k * T)) - 1)
    print(f"T = {T:7.0f} K: rho from the rates / Planck = {rho_balance/rho_planck:.12f}")
print(f"mode density 8 pi n^3 nu^2/c^3 = {8*np.pi*n**3*nu**2/c**3:.3e} per m^3 per Hz; times h nu = A21/B21 = {A21/B21:.3e} J s/m^3")

# --- cross-section from the lifetime: sigma = B21 h nu n g(nu)/c = lambda^2 g(nu)/(8 pi n^2 tau_sp)
dlam = 30e-9; dnu = c * dlam / lam ** 2
g_peak = 2 / (np.pi * dnu)                          # Lorentzian peak
s1 = B21 * h * nu * n * g_peak / c
s2 = lam ** 2 * g_peak / (8 * np.pi * n ** 2 * 10e-3)
print(f"erbium, 30 nm Lorentzian ({dnu/1e12:.2f} THz): sigma = {s1*1e4:.2e} cm^2 from B21; {s2*1e4:.2e} cm^2 from the formula;"
      f" a Gaussian of the same width peaks {0.9394/0.6366:.2f} x higher")

# --- pitfall: gain needs N2 - N1, not N2 (three-level erbium, equal cross-sections, illustrative 1e20 ions per cm3)
sig = 7e-21; NEr = 1e20
for f2 in (0.4, 0.5, 0.6):
    good = sig * (f2 - (1 - f2)) * NEr; bad = sig * f2 * NEr
    print(f"{f2:.0%} excited: sigma(N2 - N1) = {good:+.3f} /cm ({4.343*good:+.2f} dB/cm); sigma N2 = {bad:+.3f} /cm ({4.343*bad:+.2f} dB/cm)")
