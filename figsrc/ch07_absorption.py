"""Absorption spectra for Chapter 7 (Section 7.3, Figure 7.4). Run from the repository root:
    python -I -X utf8 figsrc/ch07_absorption.py
Writes assets/figs/ch07_absorption.svg and prints the numbers quoted in the text.

(a) Interband absorption near the telecom bands, alpha = 4 pi k / lambda from tabulated k (300 K):
    silicon       M. A. Green, Sol. Energy Mater. Sol. Cells 92:1305 (2008), band-to-band only, table ends at 1.45 um;
    germanium     T. N. Nunley et al., J. Vac. Sci. Technol. B 34:061205 (2016), an oscillator model fitted to
                  ellipsometry: beyond the direct edge (about 1.57 um) its weak tail is model output, not a measurement;
    InGaAs        S. Adachi, J. Appl. Phys. 66:6030 (1989), calculated for In0.52Ga0.48As (dashed); cut at 1.6 um,
                  beyond which the model's broadening gives an unphysical tail.
    Values as read from the refractiveindex.info database (polyanskiy/refractiveindex.info-database, Dec 2026).
(b) What else absorbs, against wavelength, as loss in dB/cm:
    free carriers in silicon at 1e18 cm^-3, from the fit of M. Nedeljkovic, R. Soref and G. Z. Mashanovich, IEEE Photon. J.
    3:1171 (2011), Table 1, delta_alpha = a N_e^b (electrons) and c N_h^d (holes), interpolated on log axes between their
    wavelengths 1.3, 1.55, 2, 3 and 5 um; the hydrogen peaks of as-deposited films, 1.2 dB/cm at 1.52 um in an Si3N4 core and
    2.2 dB/cm at 1.40 um in an SiO2 cladding (C. H. Henry et al., Appl. Opt. 26:2621 (1987)), which annealing at 1100-1200 C
    largely removes; and where the buried oxide absorbs strongly, 2.6-2.9 um and beyond 3.6 um (Y. Zou et al., Photon. Res.
    6:254 (2018), after Soref).
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import plt, finish, tag, savefig, INK, MUTED, BLUE, AMBER, TEAL, RED, VIOLET, GRID

SI = [(0.90, 303), (0.91, 271), (0.92, 240), (0.93, 209), (0.94, 183), (0.95, 156), (0.96, 134), (0.97, 113), (0.98, 96), (0.99, 79),
      (1.00, 64), (1.01, 51.1), (1.02, 39.9), (1.03, 30.2), (1.04, 22.6), (1.05, 16.3), (1.06, 11.1), (1.07, 8.0), (1.08, 6.2), (1.09, 4.7),
      (1.10, 3.5), (1.11, 2.7), (1.12, 2.0), (1.13, 1.5), (1.14, 1.0), (1.15, 0.68), (1.16, 0.42), (1.17, 0.22), (1.18, 0.065), (1.19, 0.036),
      (1.20, 0.022), (1.21, 0.013), (1.22, 8.2e-3), (1.23, 4.7e-3), (1.24, 2.4e-3), (1.25, 1.0e-3), (1.26, 3.6e-4), (1.27, 2.0e-4),
      (1.28, 1.2e-4), (1.29, 7.1e-5), (1.30, 4.5e-5), (1.31, 2.7e-5), (1.32, 1.6e-5), (1.33, 8.0e-6), (1.34, 3.5e-6), (1.35, 1.7e-6),
      (1.36, 9.5e-7), (1.37, 6.0e-7), (1.38, 3.8e-7), (1.39, 2.3e-7), (1.40, 1.4e-7), (1.41, 8.5e-8), (1.42, 5.0e-8), (1.43, 2.5e-8),
      (1.44, 1.8e-8), (1.45, 1.2e-8)]
GE = [(1.204, 1.11e4), (1.216, 1.08e4), (1.228, 1.04e4), (1.240, 1.01e4), (1.252, 9730), (1.265, 9390), (1.278, 9050), (1.292, 8710),
      (1.305, 8380), (1.319, 8050), (1.333, 7720), (1.348, 7400), (1.362, 7090), (1.378, 6780), (1.393, 6480), (1.409, 6180),
      (1.425, 5890), (1.442, 5600), (1.459, 5330), (1.476, 5060), (1.494, 4790), (1.512, 4490), (1.531, 3750), (1.550, 2040),
      (1.569, 613), (1.590, 218), (1.610, 149), (1.631, 113), (1.653, 84.1), (1.675, 61.5), (1.698, 44.2), (1.722, 31.1),
      (1.746, 21.5), (1.771, 14.5), (1.797, 9.62), (1.823, 6.25), (1.851, 3.96), (1.879, 2.46)]
INGAAS = [(0.987, 1.77e4), (1.011, 1.67e4), (1.036, 1.61e4), (1.062, 1.56e4), (1.090, 1.50e4), (1.119, 1.43e4), (1.150, 1.35e4),
          (1.182, 1.24e4), (1.217, 1.13e4), (1.253, 1.09e4), (1.292, 1.04e4), (1.333, 9920), (1.377, 9340), (1.424, 8650),
          (1.474, 7820), (1.528, 6770), (1.586, 5310)]


def at(tab, lam):
    x, y = np.array(tab).T
    return float(np.exp(np.interp(lam, x, np.log(y))))


def numbers():
    for lam in (1.06, 1.11, 1.20, 1.31, 1.45):
        a = at(SI, lam); print(f"Si  {lam:.2f} um: alpha {a:.3g} /cm = {4.343 * a:.3g} dB/cm, 1/alpha = {1e4 / a:.3g} um")
    for lam in (1.31, 1.55, 1.60):
        a = at(GE, lam); print(f"Ge  {lam:.2f} um: alpha {a:.4g} /cm, 1/alpha = {1e4 / a:.3g} um")
    for lam in (1.31, 1.55):
        a = at(INGAAS, lam); print(f"InGaAs {lam:.2f} um (Adachi, calc.): alpha {a:.4g} /cm, 1/alpha = {1e4 / a:.3g} um")


def panel_a(ax):
    for tab, col, ls, lab in ((SI, BLUE, "-", "silicon (Green 2008)"), (GE, AMBER, "-", "germanium (Nunley 2016)"),
                              (INGAAS, TEAL, "--", "In$_{0.53}$Ga$_{0.47}$As (calculated, Adachi 1989)")):
        x, y = np.array(tab).T
        ax.semilogy(x, y, color=col, ls=ls, label=lab)
    for lo, hi, nm in ((1.26, 1.36, "O"), (1.53, 1.565, "C")):
        ax.axvspan(lo, hi, color=GRID, alpha=0.9, lw=0, zorder=0)
        ax.text((lo + hi) / 2, 4e5, nm, ha="center", va="top", fontsize=7, color=MUTED)
    ax.axvline(1.107, color=BLUE, lw=0.7, ls=":")
    ax.text(1.12, 40, "Si edge\n1.12 eV", fontsize=6.5, color=BLUE, va="bottom")
    ax.axvline(1.55, color=AMBER, lw=0.7, ls=":")
    ax.text(1.565, 0.05, "Ge direct\nedge 0.80 eV", fontsize=6.5, color=AMBER, va="bottom")
    ax.set_xlim(0.9, 1.9); ax.set_ylim(1e-8, 1e6)
    ax.set_yticks([1e-8, 1e-6, 1e-4, 1e-2, 1, 1e2, 1e4, 1e6])
    finish(ax, "Wavelength (µm)", "Absorption coefficient (cm$^{-1}$)")
    # labels beside the curves (a legend box would sit on one of them)
    ax.text(1.29, 1e-3, "silicon (Green 2008)", fontsize=6.5, color=BLUE, va="bottom")
    ax.text(1.63, 1.5e3, "germanium\n(Nunley 2016)", fontsize=6.5, color=AMBER, va="bottom")
    ax.text(0.92, 6e4, "In$_{0.53}$Ga$_{0.47}$As (calculated,\nAdachi 1989)", fontsize=6.5, color=TEAL, va="bottom")


NED = {1.3: (3.48e-22, 1.229, 1.02e-19, 1.089), 1.55: (8.88e-21, 1.167, 5.84e-20, 1.109), 2.0: (3.22e-20, 1.149, 6.21e-20, 1.119),
       3.0: (6.29e-21, 1.193, 3.40e-20, 1.151), 5.0: (9.28e-23, 1.299, 6.65e-20, 1.160)}


def fca(N=1e18):
    """Electron and hole absorption (1/cm) at the five wavelengths of the fit."""
    lams = sorted(NED)
    e = [NED[l][0] * N ** NED[l][1] for l in lams]; h = [NED[l][2] * N ** NED[l][3] for l in lams]
    return np.array(lams), np.array(e), np.array(h)


def panel_b(ax):
    lams, e, h = fca()
    lf = np.linspace(1.3, 5.0, 300)
    for v, col, lab in ((e, BLUE, "free electrons, 10$^{18}$ cm$^{-3}$"), (h, RED, "free holes, 10$^{18}$ cm$^{-3}$")):
        ax.semilogy(lf, 4.343 * np.exp(np.interp(np.log(lf), np.log(lams), np.log(v))), color=col, label=lab)
        ax.semilogy(lams, 4.343 * v, "o", color=col, ms=3, mfc="white", mew=1.0)
    for x0, x1 in ((2.6, 2.9), (3.6, 5.2)):
        ax.axvspan(x0, x1, color="#F3D9D3", alpha=0.7, lw=0, zorder=0)
    ax.text(4.35, 0.15, "buried oxide\nabsorbs", ha="center", va="bottom", fontsize=6.5, color=RED)
    ax.text(2.75, 0.15, "SiO$_2$", ha="center", va="bottom", fontsize=6.5, color=RED)
    for x, y, lab, col in ((1.40, 2.2, "H in SiO$_2$\n1.40 µm", AMBER), (1.52, 1.2, "N–H in Si$_3$N$_4$\n1.52 µm", TEAL)):
        ax.plot([x], [y], "D", color=col, ms=4.5)
    ax.annotate("H in SiO$_2$, 1.40 µm", (1.40, 2.2), (1.75, 4.5), fontsize=6.5, color=AMBER, arrowprops=dict(arrowstyle="-", color=AMBER, lw=0.6))
    ax.annotate("N–H in Si$_3$N$_4$, 1.52 µm\n(as deposited; annealing\nremoves both)", (1.52, 1.2), (1.95, 0.45), fontsize=6.5, color=TEAL,
                arrowprops=dict(arrowstyle="-", color=TEAL, lw=0.6), va="center")
    ax.set_xlim(1.2, 5.2); ax.set_ylim(0.1, 1000)
    finish(ax, "Wavelength (µm)", "Loss (dB/cm)")
    ax.legend(loc="upper left", fontsize=6.2)


def fig():
    fg, (a, b) = plt.subplots(1, 2, figsize=(6.3, 2.9))
    fg.subplots_adjust(wspace=0.3)
    panel_a(a); tag(a, "a")
    panel_b(b); tag(b, "b")
    savefig(fg, "ch07_absorption")


if __name__ == "__main__":
    numbers()
    lams, e, h = fca()
    for l, ee, hh in zip(lams, e, h):
        print(f"FCA at 1e18: {l:.2f} um  electrons {ee:.1f} /cm ({4.343 * ee:.0f} dB/cm)  holes {hh:.1f} /cm ({4.343 * hh:.0f} dB/cm)")
    fig()
