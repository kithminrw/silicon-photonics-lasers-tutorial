"""Numbers and figure for Section 17.9 (electrical packaging): wire bonds, ribbons and flip-chip bumps.

Run from the repository root:   python -I -X utf8 figsrc/ch17_package.py
Writes assets/figs/ch17_bonds.svg (and a PNG preview if $FIGPREVIEW is set) and prints every number that
Section 17.9, Worked Example 17.3 and Figure 17.10 use.

Model (the same as _includes/demos/wirebond.html): a pi network, the pad capacitance C at each end, the bond's
inductance L in series, between a source of resistance R1 and a load of resistance R2. S-parameters are power waves
referred to R1 and R2 (both real), from the ABCD matrix:
    S21 = 2 sqrt(R1 R2) / (A R2 + B + C R1 R2 + D R1),  S11 = (A R2 + B - C R1 R2 - D R1) / (same).
The 3 dB bandwidth is where |S21| first falls 3 dB below its value at DC. Losses (skin effect, substrate) are left
out, so the resonances are sharper than in a real package. Wire bond: about 1 nH per mm, the usual rule of thumb;
ribbon: the same rule scaled by the ratio of the straight-conductor inductances computed below; flip-chip bump:
20 pH (an assumed value; tens of pH including the return path).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: E402,F401
from geomstyle import *     # noqa: E402,F401

MU0, EPS0 = 4e-7 * math.pi, 8.854e-12
L_WIRE = 1.0e-9            # H per mm of bond (rule of thumb)
L_BUMP = 20e-12            # H, one flip-chip bump with its return path (assumed)
C_PAD = 50e-15             # F, one bond pad (see pad_cap below)
R0 = 50.0                  # ohm
F_LANE = 25e9              # Hz: Nyquist frequency of 50 Gb/s NRZ
F_RX = 32.1e9              # Hz: the receiver chain of Worked Example 21.3


def wire_L(l, r):
    """Partial self-inductance of a straight round wire, length l, radius r (m), high-frequency (no internal term)."""
    return MU0 * l / (2 * math.pi) * (math.log(2 * l / r) - 1)


def ribbon_L(l, w, t):
    """Partial self-inductance of a straight flat conductor (Grover's formula for a rectangular bar)."""
    return MU0 * l / (2 * math.pi) * (math.log(2 * l / (w + t)) + 0.5 + 0.2235 * (w + t) / l)


def pad_cap(side, d, er=3.9):
    return EPS0 * er * side * side / d


def sparams(f, L, C1, C2, R1=R0, R2=R0):
    """S21, S11 of shunt C1 - series L - shunt C2 between real R1 and R2; f may be an array (Hz)."""
    w = 2 * np.pi * np.asarray(f, float)
    y1, z, y2 = 1j * w * C1, 1j * w * L, 1j * w * C2
    A = 1 + z * y2; B = z; Cm = y1 + y2 + y1 * z * y2; D = 1 + y1 * z     # [1 0; y1 1][1 z; 0 1][1 0; y2 1]
    den = A * R2 + B + Cm * R1 * R2 + D * R1
    return 2 * math.sqrt(R1 * R2) / den, (A * R2 + B - Cm * R1 * R2 - D * R1) / den


def f3db(L, C1, C2, R1=R0, R2=R0, fmax=400e9):
    """First frequency where |S21| falls 3 dB below its DC value (scan, then bisect)."""
    s0 = abs(sparams(1.0, L, C1, C2, R1, R2)[0])
    fs = np.linspace(1e8, fmax, 4000)
    s = np.abs(sparams(fs, L, C1, C2, R1, R2)[0]) / s0
    k = np.nonzero(s < 10 ** (-3 / 20))[0]
    if len(k) == 0: return float("inf")
    lo, hi = fs[k[0] - 1], fs[k[0]]
    for _ in range(50):
        m = (lo + hi) / 2
        if abs(sparams(m, L, C1, C2, R1, R2)[0]) / s0 > 10 ** (-3 / 20): lo = m
        else: hi = m
    return (lo + hi) / 2


def s11_max(L, C1, C2, fmax, R1=R0, R2=R0):
    fs = np.linspace(1e8, fmax, 2000)
    return 20 * np.log10(np.max(np.abs(sparams(fs, L, C1, C2, R1, R2)[1])))


def peaking(L, C1, C2, R1=R0, R2=R0):
    fs = np.linspace(1e8, 400e9, 4000)
    s0 = abs(sparams(1.0, L, C1, C2, R1, R2)[0])
    return 20 * np.log10(np.max(np.abs(sparams(fs, L, C1, C2, R1, R2)[0])) / s0)


def max_len(cond, hi=5.0):
    """Longest bond (mm) for which cond(L) holds, by bisection (cond true at 0)."""
    lo = 0.0
    for _ in range(60):
        m = (lo + hi) / 2
        if cond(m * L_WIRE): lo = m
        else: hi = m
    return lo


def numbers():
    out = {}
    out["Lwire1"] = wire_L(1e-3, 12.5e-6)
    out["Lwire05"] = wire_L(0.5e-3, 12.5e-6)
    out["Lrib1"] = ribbon_L(1e-3, 250e-6, 25e-6)
    out["rib_ratio"] = out["Lrib1"] / out["Lwire1"]
    out["Cpad"] = pad_cap(75e-6, 4e-6)
    out["fLC1"] = 1 / (2 * math.pi * math.sqrt(L_WIRE * 1 * C_PAD))
    out["fLC05"] = 1 / (2 * math.pi * math.sqrt(L_WIRE * 0.5 * C_PAD))
    out["Lmax_noC"] = 2 * R0 / (2 * math.pi * F_LANE)
    out["len25_noC"] = out["Lmax_noC"] / L_WIRE
    out["len25"] = max_len(lambda L: f3db(L, C_PAD, C_PAD) >= F_LANE)
    out["len50"] = max_len(lambda L: f3db(L, C_PAD, C_PAD) >= 2 * F_LANE)
    out["len25_s11"] = max_len(lambda L: s11_max(L, C_PAD, C_PAD, F_LANE) <= -10)
    for l in (0.25, 0.5, 1.0, 2.0):
        out[f"f3_{l}"] = f3db(l * L_WIRE, C_PAD, C_PAD)
        out[f"s11_{l}"] = 20 * math.log10(abs(sparams(F_LANE, l * L_WIRE, C_PAD, C_PAD)[1]))
        out[f"s21_{l}"] = 20 * math.log10(abs(sparams(F_LANE, l * L_WIRE, C_PAD, C_PAD)[0]))
        out[f"pk_{l}"] = peaking(l * L_WIRE, C_PAD, C_PAD)
        out[f"f3noC_{l}"] = f3db(l * L_WIRE, 0, 0)
    out["f3_bump"] = f3db(L_BUMP, C_PAD, C_PAD)
    out["f3_bump15"] = f3db(L_BUMP, 7.5e-15, 7.5e-15, fmax=3e12)
    out["f3_RC"] = 1 / (2 * math.pi * (R0 / 2) * 2 * C_PAD)
    out["casc25"] = 1 / math.sqrt(1 / F_LANE ** 2 + 1 / F_RX ** 2)
    out["casc50"] = 1 / math.sqrt(1 / (2 * F_LANE) ** 2 + 1 / F_RX ** 2)
    out["len25_100f"] = max_len(lambda L: f3db(L, 100e-15, 100e-15) >= F_LANE)
    out["len25_25f"] = max_len(lambda L: f3db(L, 25e-15, 25e-15) >= F_LANE)
    out["len25_rib"] = out["len25"] / out["rib_ratio"]
    # Butterworth pi (C L C) for a 25 GHz 3rd-order low-pass in 50 ohm: g = 1, 2, 1
    out["bw_C"] = 1 / (2 * math.pi * F_LANE * R0)
    out["bw_L"] = 2 * R0 / (2 * math.pi * F_LANE)
    return out


def fig_bonds():
    N = numbers()
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.3, 2.75))
    fig.subplots_adjust(left=0.085, right=0.985, bottom=0.17, top=0.9, wspace=0.32)
    f = np.linspace(0.05e9, 100e9, 1000)
    cols = {0.25: C3, 0.5: C1, 1.0: C2, 2.0: C4}
    for l, col in cols.items():
        s21, s11 = sparams(f, l * L_WIRE, C_PAD, C_PAD)
        a.plot(f / 1e9, 20 * np.log10(np.abs(s21)), color=col, lw=1.5, label=f"{l:g} mm wire bond")
        a.plot(f / 1e9, 20 * np.log10(np.abs(s11)), color=col, lw=0.9, ls=(0, (3, 2)))
    s21, s11 = sparams(f, L_BUMP, C_PAD, C_PAD)
    a.plot(f / 1e9, 20 * np.log10(np.abs(s21)), color=INK, lw=1.2, label="flip-chip bump")
    a.axhline(-3, color=MUTED, lw=0.7, ls=":"); a.axvline(F_LANE / 1e9, color=MUTED, lw=0.7, ls=":")
    a.plot([], [], color=MUTED, lw=0.9, ls=(0, (3, 2)), label="|S11| (dashed)")
    a.set_xlim(0, 100); a.set_ylim(-40, 2); a.set_xticks([0, 25, 50, 75, 100])
    finish(a, "Frequency (GHz)", "|S21|, |S11| (dB)")
    a.legend(loc="lower left", fontsize=6.3, bbox_to_anchor=(0.33, 0.0))
    tag(a, "a")
    ls = np.linspace(0.02, 3.0, 150)
    for C, col, lab in ((0.0, INK, "no pads"), (25e-15, C3, "25 fF"), (50e-15, C1, "50 fF"), (100e-15, C2, "100 fF"), (200e-15, C4, "200 fF")):
        fb = [f3db(l * L_WIRE, C, C) / 1e9 for l in ls]
        b.semilogy(ls, fb, color=col, lw=1.4 if C != 50e-15 else 1.9, label=lab)
    b.axhline(F_LANE / 1e9, color=MUTED, lw=0.7, ls=":"); b.axhline(2 * F_LANE / 1e9, color=MUTED, lw=0.7, ls=":")
    b.text(2.95, 26.5, "25 GHz", fontsize=6.5, color=MUTED, ha="right", va="bottom")
    b.text(2.95, 53, "50 GHz", fontsize=6.5, color=MUTED, ha="right", va="bottom")
    b.plot([N["len25"]], [F_LANE / 1e9], "o", color=C1, ms=4, zorder=5)
    b.plot([N["len50"]], [2 * F_LANE / 1e9], "o", color=C1, ms=4, zorder=5)
    b.set_xlim(0, 3); b.set_ylim(8, 400)
    b.set_yticks([10, 20, 50, 100, 200, 400]); b.set_yticklabels(["10", "20", "50", "100", "200", "400"])
    finish(b, "Bond length (mm), at 1 nH/mm", "3 dB bandwidth (GHz)")
    b.legend(loc="upper right", fontsize=6.3, title="pad capacitance, each end", title_fontsize=6.3)
    tag(b, "b")
    save(fig, "ch17_bonds")
    return N


if __name__ == "__main__":
    N = fig_bonds()
    print(f"[17.9] straight 25 um gold wire: {N['Lwire1']*1e9:.3f} nH for 1 mm, {N['Lwire05']*1e9:.3f} nH for 0.5 mm; "
          f"ribbon 250 x 25 um, 1 mm: {N['Lrib1']*1e9:.3f} nH ({100*N['rib_ratio']:.0f} % of the wire)")
    print(f"[17.9] pad 75 um square over 4 um oxide: {N['Cpad']*1e15:.1f} fF; LC resonance with 50 fF: 1 mm {N['fLC1']/1e9:.1f} GHz, "
          f"0.5 mm {N['fLC05']/1e9:.1f} GHz")
    print(f"[WE17.3] L alone between 50 ohm: 25 GHz needs L <= {N['Lmax_noC']*1e9:.3f} nH ({N['len25_noC']:.2f} mm)")
    print(f"[WE17.3] with 50 fF pads: f3dB >= 25 GHz up to {N['len25']:.3f} mm; >= 50 GHz up to {N['len50']:.3f} mm; "
          f"|S11| <= -10 dB to 25 GHz up to {N['len25_s11']:.3f} mm")
    for l in (0.25, 0.5, 1.0, 2.0):
        print(f"   {l} mm: f3dB {N[f'f3_{l}']/1e9:.1f} GHz (no pads {N[f'f3noC_{l}']/1e9:.1f}); at 25 GHz |S21| {N[f's21_{l}']:.2f} dB, "
              f"|S11| {N[f's11_{l}']:.1f} dB; peaking {N[f'pk_{l}']:.2f} dB")
    print(f"[WE17.3] flip-chip bump 20 pH, 50 fF pads: {N['f3_bump']/1e9:.1f} GHz (RC limit 25 ohm x 100 fF: {N['f3_RC']/1e9:.1f} GHz); "
          f"with 7.5 fF at each end (15 fF in all): {N['f3_bump15']/1e9:.0f} GHz")
    print(f"[WE17.3] cascade with the 32.1 GHz receiver chain: 25 GHz bond -> {N['casc25']/1e9:.1f} GHz; 50 GHz bond -> {N['casc50']/1e9:.1f} GHz")
    print(f"[17.9] 25 GHz max length: 25 fF pads {N['len25_25f']:.2f} mm, 100 fF {N['len25_100f']:.2f} mm; ribbon with 50 fF {N['len25_rib']:.2f} mm")
    print(f"[17.9] 25 GHz Butterworth pi in 50 ohm: C {N['bw_C']*1e15:.0f} fF each end, L {N['bw_L']*1e9:.3f} nH")
