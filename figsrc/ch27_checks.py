"""Numbers for the pitfall added to Chapter 27 (reading the temperature rise from a wavelength shift).

Run from the repository root:  python -I -X utf8 figsrc/ch27_checks.py   (no dependencies)
"""
Zth, I, V, Pout = 80.0, 0.100, 1.5, 0.020      # Worked Example 27.1
Pd = I * V - Pout; dT = Zth * Pd
shift = 0.1 * dT                                # a DFB or ring laser follows the index, about 0.1 nm/K
for coef in (0.1, 0.5):
    dTm = shift / coef
    print(f"shift {shift:.2f} nm read with {coef} nm/K: dT {dTm:.1f} K, Z_th {dTm/Pd:.0f} K/W (true {dT:.1f} K, {Zth:.0f} K/W)")
