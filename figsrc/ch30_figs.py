"""Figures 31.6 (failure analysis), 30.7 (package reliability and a transceiver's failure-rate budget) and 30.8 (the rest
of the PIC: electromigration in a heater's leads).

    ~/opt/anaconda3/envs/gmid/bin/python3 figsrc/ch30_figs.py

Closed-form models only: the Norris-Landzberg acceleration of temperature cycling (constants of the original tin-lead
flip-chip fits), Peck's humidity model (n = 2.7, Ea = 0.79 eV), and the lognormal wear-out of Worked Example 31.3
(Ea = 0.61 eV, t50 = 1.064e6 h at 40 degC, sigma = 0.618) at the junction temperatures of Chapter 30's heat model
(figsrc/ch29_thermal.json). The non-laser failure rates are illustrative assumptions.

Figure 31.6 uses the laser of Figure 28.6 and Lab 18 (threshold 20 mA, T0 = 60 K, V = 0.9 V + 6 ohm x I, 0.262 W/A,
80 K/W) and a two-diode junction model; the four kinds of damage and their sizes are illustrative. Figure 31.8 uses
Black's equation (current exponent 2, an illustrative 0.7 eV) normalised to an illustrative design rule of 1 MA/cm2 at
105 degC, and the TiN heater of Table 19.1 (P_pi = 26 mW; resistivity 75 uOhm cm and length 100 um illustrative).
"""
from matplotlib.patches import FancyBboxPatch
import os, json, math
import numpy as np
from figstyle import *
from geomstyle import save

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "ch29_thermal.json")))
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
    save(fig, "ch30_package")


# ====================================================================== Figure 31.6: failure analysis
ITH0, T0, V0, RS0, ZTH = 0.020, 60.0, 0.9, 6.0, 80.0
ETA = 0.020 / (0.100 - ITH0 * math.exp(80.0 * (0.100 * 1.5 - 0.020) / T0))     # 0.262 W/A, as in Lab 18
VT = 0.02585


def li(I, ith=ITH0, eta=ETA, Z=ZTH, rs=RS0, rsh=None):
    """Self-consistent output (W) at drive current I (A): self-heating raises the threshold; a shunt steals V0/Rsh."""
    dT = 0.0
    ish = 0.0 if rsh is None else V0 / rsh
    for _ in range(3000):
        P = eta * max(0.0, I - ish - ith * math.exp(dT / T0))
        new = Z * (I * (V0 + rs * I) - P)
        if abs(new - dT) < 1e-10:
            break
        dT += 0.3 * (new - dT)
    return P


def iv(I1=3.3e-17, I2=1e-11, rsh=1e9, rs=RS0):
    """Two-diode junction with a shunt and a series resistance: returns (V, I) for plotting."""
    vj = np.linspace(0.05, 0.95, 400)
    I = I1 * np.expm1(vj / VT) + I2 * np.expm1(vj / (2 * VT)) + vj / rsh
    return vj + I * rs, I


CASES = [("as new", dict(), dict(), INK, "-"),
         ("active region: more non-radiative centres", dict(ith=ITH0 * 1.3), dict(I2=3e-10), AMBER, "-"),
         ("shunt: ESD damage, a leak", dict(rsh=150.0), dict(rsh=150.0), RED, "-"),
         ("facet or absorption: more loss", dict(ith=ITH0 * 1.2, eta=ETA * 0.8), dict(), VIOLET, "-"),
         ("die attach or contact: more heat", dict(Z=ZTH * 2.5, rs=RS0 * 2.5), dict(rs=RS0 * 2.5), TEAL, (0, (3, 2)))]


def fig_fa():
    fig = plt.figure(figsize=(6.3, 2.7))
    a = fig.add_axes([0.07, 0.17, 0.27, 0.74]); b = fig.add_axes([0.42, 0.17, 0.25, 0.74])
    c = fig.add_axes([0.70, 0.02, 0.30, 0.96]); c.set_xlim(0, 1); c.set_ylim(0, 1); c.axis("off")
    Is = np.linspace(0, 0.2, 201)
    for name, kl, ki, col, ls in CASES:
        P = np.array([li(x, **kl) for x in Is])
        a.plot(Is * 1e3, P * 1e3, color=col, ls=ls, lw=1.1, label=name)
        ith = next(x for x, p in zip(Is, P) if p > 1e-4)
        k = int(np.argmax(P))
        print(f"FA {name}: threshold {ith*1e3:.0f} mA; P at 100 mA {li(0.1, **kl)*1e3:.1f} mW; peak {P[k]*1e3:.1f} mW at {Is[k]*1e3:.0f} mA")
        V, I = iv(**ki)
        b.semilogy(V, I, color=col, ls=ls, lw=1.1)
    for vq in (0.3,):
        for name, kl, ki, col, ls in CASES[:3]:
            V, I = iv(**ki); print(f"FA {name}: current at {vq} V {np.interp(vq, V, I):.3g} A")
    a.set_xlim(0, 200); a.set_ylim(0, 50)
    finish(a, "Drive current (mA)", "Output power (mW)")
    a.legend(loc="upper left", fontsize=5.2, handlelength=1.6, borderaxespad=0.2)
    tag(a, "a")
    b.set_xlim(0, 1.4); b.set_ylim(1e-10, 0.3)
    b.axvspan(0.15, 0.55, color=GRID, alpha=0.6, lw=0, zorder=0)
    b.text(0.35, 2e-10, "below turn-on", ha="center", fontsize=5.6, color=MUTED)
    finish(b, "Forward voltage (V)", "Current (A)")
    tag(b, "b")
    steps = [("1  Record and measure", "history; L–I–V, spectrum, far field;\nfront and rear power; heat from λ shift"),
             ("2  Look without opening", "facet microscope; near-field and EL\nimaging; IR hot spots; X-ray, acoustic"),
             ("3  Open it", "remove lid or substrate; plan-view\nEL and CL; EBIC"),
             ("4  Cut it", "FIB cross-section at the defect;\nSEM, TEM")]
    y = 0.93
    for k, (t, sub) in enumerate(steps):
        c.add_patch(FancyBboxPatch((0.10, y - 0.17), 0.86, 0.17, boxstyle="round,pad=0.006,rounding_size=0.02", fc="#F3F6FB", ec=INK, lw=0.7))
        c.text(0.14, y - 0.045, t, fontsize=6.4, color=INK, fontweight="bold", va="center")
        c.text(0.14, y - 0.115, sub, fontsize=5.4, color=INK, va="center", linespacing=1.25)
        if k < 3:
            c.annotate("", xy=(0.53, y - 0.225), xytext=(0.53, y - 0.17), arrowprops=dict(arrowstyle="-|>", color=INK, lw=0.8))
        y -= 0.225
    c.annotate("", xy=(0.02, 0.06), xytext=(0.02, 0.93), arrowprops=dict(arrowstyle="-|>", color=RED, lw=1.0))
    c.text(0.062, 0.5, "each step can destroy the evidence for the next", rotation=90, fontsize=5.6, color=RED, ha="center", va="center")
    c.text(0.0, 0.995, "c", fontsize=9, fontweight="bold", color=INK, va="top")
    save(fig, "ch30_fa")


# ====================================================================== Figure 31.8: electromigration in a heater's leads
EA_EM, J_RULE, T_RULE = 0.7, 1.0, 105.0             # eV; MA/cm2 at degC (illustrative rule)
R_HEAT = 75e-6 * 1e-2 / (2e-4 * 1.2e-5)            # ohm: TiN 75 uOhm cm, 100 um long, 2 um x 120 nm
P_PI, DT_PI, T_CHIP, T_M1 = 0.026, 41.0, 70.0, 0.6e-4   # W; K of the waveguide per pi (Ch 19, 100 um heater); degC; cm


def life_rel(J, T):
    """Black's equation relative to the design rule: (J_rule/J)^2 exp[Ea/k (1/T - 1/T_rule)]."""
    return (J_RULE / J) ** 2 * np.exp(EA_EM / KB * (1 / (T + C2K) - 1 / (T_RULE + C2K)))


def fig_pic():
    fig = plt.figure(figsize=(6.3, 2.6))
    a = fig.add_axes([0.085, 0.18, 0.37, 0.72]); b = fig.add_axes([0.6, 0.18, 0.38, 0.72])
    J = np.logspace(-1, 0.7, 200)
    for T, col in ((70.0, BLUE), (105.0, INK), (111.0, AMBER), (152.0, RED)):
        a.loglog(J, life_rel(J, T), color=col, lw=1.1, label=f"{T:.0f} °C" + ("  (the rule)" if T == 105 else ""))
    I_pi = math.sqrt(P_PI / R_HEAT); I_2pi = math.sqrt(2 * P_PI / R_HEAT)
    pts = [("A", I_pi, 1.0, T_CHIP + DT_PI), ("B", I_pi, 2.0, T_CHIP + DT_PI), ("C", I_2pi, 2.0, T_CHIP + 2 * DT_PI)]
    print(f"heater: R {R_HEAT:.1f} ohm; I at pi {I_pi*1e3:.2f} mA, at 2pi {I_2pi*1e3:.2f} mA; TiN J at pi {I_pi/(2e-4*1.2e-5)/1e6:.2f} MA/cm2")
    for lab, I, w, T in pts:
        Jm = I / (w * 1e-4 * T_M1) / 1e6; L = float(life_rel(Jm, T))
        a.plot([Jm], [L], "o", color=INK, ms=3.5, zorder=5)
        a.annotate(lab, xy=(Jm, L), xytext=(4, 4), textcoords="offset points", fontsize=6.4, fontweight="bold", color=INK)
        print(f"lead {lab}: {w:.0f} um, {T:.0f} C: J {Jm:.2f} MA/cm2, life {L:.3f} of the rule's")
    a.axhline(1, color=MUTED, lw=0.6, ls=":")
    a.set_xlim(0.1, 5); a.set_ylim(0.01, 300)
    a.set_xticks([0.1, 0.2, 0.5, 1, 2, 5]); a.set_xticklabels(["0.1", "0.2", "0.5", "1", "2", "5"]); a.xaxis.set_minor_formatter(plt.NullFormatter())
    finish(a, "Current density in the lead (MA/cm²)", "Life relative to the design rule")
    a.legend(loc="upper right", fontsize=5.6)
    tag(a, "a")
    ph = np.linspace(0.02, 2, 200)                      # phase in units of pi
    I = np.sqrt(ph * P_PI / R_HEAT); T = T_CHIP + DT_PI * ph
    Jallow = J_RULE * np.sqrt(np.exp(EA_EM / KB * (1 / (T + C2K) - 1 / (T_RULE + C2K))))
    b.fill_between(ph, Jallow, 3, color=RED, alpha=0.10, lw=0)
    b.plot(ph, Jallow, color=RED, lw=1.1, label="allowed (the rule at the hot end)")
    for w, col in ((1.0, INK), (2.0, AMBER), (4.0, TEAL), (7.0, BLUE)):
        Jl = I / (w * 1e-4 * T_M1) / 1e6
        b.plot(ph, Jl, color=col, lw=1.0, label=f"{w:g} µm lead")
        cross = ph[np.argmax(Jl > Jallow)] if np.any(Jl > Jallow) else None
        print(f"lead {w:g} um: crosses the allowed density at {cross if cross is None else round(float(cross), 2)} pi")
    b.set_xlim(0, 2); b.set_ylim(0, 2.6)
    b.set_xticks([0, 0.5, 1, 1.5, 2]); b.set_xticklabels(["0", "π/2", "π", "3π/2", "2π"])
    finish(b, "Heater drive (phase shift)", "Current density (MA/cm²)")
    b.legend(loc="upper left", fontsize=5.6)
    tag(b, "b")
    w_need = I_2pi / (float(J_RULE * math.sqrt(math.exp(EA_EM / KB * (1 / (T_CHIP + 2 * DT_PI + C2K) - 1 / (T_RULE + C2K))))) * 1e6 * T_M1) * 1e4
    print(f"width needed for 2pi at {T_CHIP + 2*DT_PI:.0f} C: {w_need:.1f} um")
    save(fig, "ch30_pic")


if __name__ == "__main__":
    fig_fa(); fig_package(); fig_pic()
