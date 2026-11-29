"""Figure 39.5 (package reliability and a transceiver's failure-rate budget).

    ~/opt/anaconda3/envs/gmid/bin/python3 figsrc/ch39_figs.py

Closed-form models only: the Norris-Landzberg acceleration of temperature cycling (constants of the original tin-lead
flip-chip fits), Peck's humidity model (n = 2.7, Ea = 0.79 eV), and the lognormal wear-out of Worked Example 39.3
(Ea = 0.61 eV, t50 = 1.064e6 h at 40 degC, sigma = 0.618) at the junction temperatures of Chapter 38's heat model
(figsrc/ch38_thermal.json). The non-laser failure rates are illustrative assumptions.
"""
import os, json, math
import numpy as np
from figstyle import *
from geomstyle import save

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "ch38_thermal.json")))
KB, C2K, H_YR = 8.617e-5, 273.15, 8766.0
EA, T50_40, SIG = 0.61, 1.064e6, 0.618
CASE_T, N_LASERS, RANDOM_FIT, OTHER_FIT = 40.0, 4, 10.0, 70.0      # 50 FIT electronics + 20 FIT joints (illustrative)


def nl(dT_test, dT_use, f_test, f_use, Tmax_test, Tmax_use, n=1.9, m=1 / 3, EK=1414.0):
    """Norris-Landzberg: field cycles per test cycle."""
    return (dT_test / dT_use) ** n * (f_use / f_test) ** m * np.exp(EK * (1 / (Tmax_use + C2K) - 1 / (Tmax_test + C2K)))


def peck(RH_test, RH_use, T_test, T_use, n=2.7, Ea=0.79):
    return (RH_test / RH_use) ** n * np.exp(Ea / KB * (1 / (T_use + C2K) - 1 / (T_test + C2K)))


def Phi(z):
    return 0.5 * np.vectorize(math.erfc)(-np.asarray(z) / math.sqrt(2))


def hazard_fit(t_h, Tj):
    t50 = T50_40 / math.exp(EA / KB * (1 / (40 + C2K) - 1 / (Tj + C2K)))
    z = np.log(t_h / t50) / SIG
    return np.exp(-z * z / 2) / math.sqrt(2 * math.pi) / (SIG * t_h * (1 - Phi(z))) * 1e9, Phi(z)


def fig_package():
    fig = plt.figure(figsize=(6.3, 2.45))
    a = fig.add_axes([0.075, 0.2, 0.25, 0.7]); b = fig.add_axes([0.41, 0.2, 0.25, 0.7]); c = fig.add_axes([0.745, 0.2, 0.25, 0.7])
    dT = np.linspace(10, 100, 200)
    for Tm, col in ((60.0, TEAL), (85.0, RED)):
        a.semilogy(dT, nl(125, dT, 24, 1, 85, Tm), color=col, label=f"field peak {Tm:.0f} °C")
    for x, Tm, col in ((20, 60.0, TEAL), (50, 85.0, RED)):
        v = float(nl(125, x, 24, 1, 85, Tm)); a.plot([x], [v], "o", color=col, ms=3.5)
        a.annotate(f"×{v:.1f}", xy=(x, v), xytext=(x + 8, v * 1.6), fontsize=6.0, color=INK)
    a.axhline(1, color=MUTED, lw=0.6, ls=":")
    a.set_xlim(10, 100); a.set_ylim(0.3, 300)
    finish(a, "Daily field swing ΔT (K)", "Field cycles per test cycle", legend=True, loc="upper right")
    tag(a, "a")
    Tu = np.linspace(20, 60, 200)
    for RH, col in ((30, BLUE), (60, AMBER), (90, RED)):
        b.semilogy(Tu, peck(85, RH, 85, Tu), color=col, label=f"{RH} % RH in use")
    v = float(peck(85, 60, 85, 30)); b.plot([30], [v], "o", color=AMBER, ms=3.5)
    b.annotate(f"×{v:.0f}", xy=(30, v), xytext=(33, v * 1.8), fontsize=6.0, color=INK)
    b.set_xlim(20, 60); b.set_ylim(1, 2e4)
    finish(b, "Use temperature (°C)", "Acceleration of 85 °C / 85 % RH", legend=True, loc="upper right")
    tag(b, "b")
    yrs = np.linspace(0.25, 15, 300); th = yrs * H_YR
    for case, lab, col in (("native", "InP substrate", MUTED), ("shunt", "slab + Cu shunts", TEAL), ("slab", "Si slab, 2 µm BOX", AMBER),
                           ("box", "Si strip, 2 µm BOX", RED)):
        Tj = CASE_T + D[case]["dT_mqw"]
        h, F = hazard_fit(th, Tj)
        tot = N_LASERS * (h + RANDOM_FIT) + OTHER_FIT
        c.semilogy(yrs, tot, color=col, label=f"{lab}, {Tj:.0f} °C")
        h5, F5 = hazard_fit(np.array([5 * H_YR]), Tj)
        print(f"{case}: Tj {Tj:.1f} C; per laser at 5 y {h5[0]:.1f} FIT (F {F5[0]*1e6:.0f} ppm); module {N_LASERS*(h5[0]+RANDOM_FIT)+OTHER_FIT:.0f} FIT"
              f"; at 10 y module {N_LASERS*(hazard_fit(np.array([10*H_YR]), Tj)[0][0]+RANDOM_FIT)+OTHER_FIT:.0f} FIT")
    c.axhline(N_LASERS * RANDOM_FIT + OTHER_FIT, color=INK, lw=0.7, ls="--")
    c.text(14.8, (N_LASERS * RANDOM_FIT + OTHER_FIT) * 0.62, "no wear-out", ha="right", fontsize=6.0, color=INK)
    c.axvline(5, color=MUTED, lw=0.6, ls=":")
    c.set_xlim(0, 15); c.set_ylim(50, 1.5e7)
    finish(c, "Years in service", "Module failure rate (FIT)")
    c.legend(loc="upper left", fontsize=5.6, handlelength=1.4)
    tag(c, "c")
    print(f"NL: 50 K, 85 C peak: {float(nl(125, 50, 24, 1, 85, 85)):.2f}; 20 K, 60 C: {float(nl(125, 20, 24, 1, 85, 60)):.2f}; "
          f"Peck 30 C/60 %: {float(peck(85, 60, 85, 30)):.0f}")
    save(fig, "ch39_package")


if __name__ == "__main__":
    fig_package()
