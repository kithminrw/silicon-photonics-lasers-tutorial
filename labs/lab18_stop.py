# SPDX-License-Identifier: MIT
# Copyright (c) 2026 the Open-Photonics authors
"""Lab 18: a STOP analysis of a laser package (Open-Photonics, Chapter 29).

Run it from a terminal:
    python lab18_stop.py              # prints every checkpoint and saves lab18_stop.png
    python lab18_stop.py --no-plot    # numbers only

NumPy only (Matplotlib for the figure). The laser is the one of Table 27.1 and Worked Example 27.1 (130 mW of heat over
500 um at 100 mA); the 2D heat-model results it compares against come from figsrc/ch29_thermal.py and are copied below.
Material values are typical room-temperature handbook values, so treat every number as illustrative.
The lab page explains each part: https://www.kithminrw.com/silicon-photonics-lasers-tutorial/labs/lab-18/
"""
import math
import sys

import numpy as np

L = 500e-6                                                 # laser length, m
K = {"si": 148.0, "ox": 1.4, "inp": 68.0, "mqw": 4.4}      # W/m/K
P_MQW, P_JOULE = 0.070, 0.060                              # W, the split of Worked Example 27.1
# 2D finite-volume results (Table 29.1) and Foster fits (tau s, R K/W) of the step response, from figsrc/ch29_thermal.py
MODEL = {"box": 390.4, "slab": 169.9, "shunt": 87.6, "native": 69.2}
FOSTER = {"box": ([1e-8, 3.16e-7, 1e-6, 3.16e-6, 1e-5, 3.16e-4], [4.05, 16.03, 10.99, 201.23, 156.61, 1.27]),
          "slab": ([1e-8, 3.16e-8, 3.16e-7, 1e-6, 3.16e-6, 1e-5, 3.16e-5, 1e-4], [3.69, 1.38, 13.77, 34.72, 86.6, 24.03, 2.98, 2.76])}


# ---------------------------------------------------------------------------------------------------------
# Part A. Thermal resistance from layers, and the transient (Sections 29.1-29.3)
# ---------------------------------------------------------------------------------------------------------
def spreading_length(k_s, t_s, k_b, t_b):
    """Distance (m) over which a conducting sheet (k_s, t_s) over a barrier (k_b, t_b) carries heat sideways."""
    return math.sqrt(k_s * t_s * t_b / k_b)


def layer_estimate(stack):
    """Lumped Z_th (K/W) of the 500 um laser: MQW + bond + BOX (with spreading) + substrate, in series."""
    w_mesa = 3e-6
    r_mqw = 0.30e-6 / (K["mqw"] * w_mesa * L)
    r_mqw *= (0.5 * P_MQW + P_JOULE) / (P_MQW + P_JOULE)  # MQW heat crosses half the layer on average, Joule heat all of it
    if stack == "box":                                     # only the 110 nm n-InP spreads, over 2.53 um of oxide
        ls = spreading_length(K["inp"], 0.11e-6, K["ox"], 2.53e-6); t_ox = 2.53e-6; r_bond = 0.0
    else:                                                  # the 500 nm silicon layer spreads, over the 2 um BOX
        ls = spreading_length(K["si"], 0.5e-6, K["ox"], 2.0e-6); t_ox = 2.0e-6
        r_bond = 0.03e-6 / (K["ox"] * (w_mesa + 2e-6) * L)  # 30 nm bonding oxide under the mesa
    w = w_mesa + 2 * ls
    r_box = t_ox / (K["ox"] * w * L)
    # 100 um silicon substrate, 200 um wide cell: 2D spreading from a strip of width w, plus the uniform part
    r_sub = math.log(4 * 100e-6 / w) / (math.pi * K["si"] * L) + 100e-6 / (K["si"] * 200e-6 * L)
    return dict(ls=ls, w=w, mqw=r_mqw, bond=r_bond, box=r_box, sub=r_sub, total=r_mqw + r_bond + r_box + r_sub)


def foster_step(t, tau, R):
    return sum(r * (1 - np.exp(-t / ta)) for ta, r in zip(tau, R))


def foster_freq(f, tau, R):
    return sum(r / (1 + 2j * np.pi * f * ta) for ta, r in zip(tau, R))


# ---------------------------------------------------------------------------------------------------------
# Part B. Light, voltage and temperature together (Section 29.5)
# ---------------------------------------------------------------------------------------------------------
ITH0, T0, V0, RS = 0.020, 60.0, 0.9, 6.0                  # threshold at the heat-sink temperature, K, V, ohm
ETA = 0.020 / (0.100 - ITH0 * math.exp(80.0 * (0.100 * 1.5 - 0.020) / T0))   # Figure 27.6's calibration: 0.262 W/A


def operating_point(I, Z, damping=0.3, tol=1e-9, maxit=2000):
    """Fixed-point iteration: T -> threshold -> light -> dissipated power -> T. Returns (P_out W, dT K, iterations)."""
    dT = 0.0
    for it in range(1, maxit + 1):
        P = ETA * max(0.0, I - ITH0 * math.exp(dT / T0))
        new = Z * (I * (V0 + RS * I) - P)
        if abs(new - dT) < tol:
            return P, new, it
        dT += damping * (new - dT)
    return P, dT, maxit


# ---------------------------------------------------------------------------------------------------------
# Part C. Thermo-mechanics: mismatch strain, bow and stack rise (Section 29.6)
# ---------------------------------------------------------------------------------------------------------
def mismatch_strain(a_sub, a_film, dT):
    """Strain left in a thin film on a thick substrate after cooling by dT (positive = compressive)."""
    return (a_sub - a_film) * 1e-6 * dT


def bimetal(da_ppm, dT, t1, t2, E1, E2, length):
    """Timoshenko curvature (1/m) of two bonded layers and the bow (m) over a length."""
    m, n, h = t1 / t2, E1 / E2, t1 + t2
    kappa = 6 * da_ppm * 1e-6 * dT * (1 + m) ** 2 / (h * (3 * (1 + m) ** 2 + (1 + m * n) * (m * m + 1 / (m * n))))
    return kappa, kappa * length ** 2 / 8


LASER = [("AlN", 250.0, 4.5), ("AuSn", 5.0, 16.0), ("InP", 100.0, 4.6)]
ATTACH = {"epoxy column": [("epoxy", 292.5, 55.0)],
          "filled epoxy, 100 um": [("silicon", 192.5, 2.6), ("filled epoxy", 100.0, 30.0)],
          "Si pedestal + 20 um epoxy": [("silicon", 272.5, 2.6), ("epoxy", 20.0, 55.0)]}
FIBRE_R, FIBRE_CTE = 62.5, 0.55


def rise(stack):
    """Height change of a stack of layers, um per K."""
    return sum(t * a for _, t, a in stack) * 1e-6


def relative_rise(name):
    return rise(ATTACH[name]) + FIBRE_R * FIBRE_CTE * 1e-6 - rise(LASER)


# ---------------------------------------------------------------------------------------------------------
# Part D. Coupling and a Monte Carlo tolerance budget (Section 29.7)
# ---------------------------------------------------------------------------------------------------------
def loss_db(dx, dy, w):
    """Extra loss (dB) between two equal Gaussian modes of radius w offset by (dx, dy)."""
    return 10 * math.log10(math.e) * (dx ** 2 + dy ** 2) / w ** 2


def monte_carlo(name, w=1.5, n=200_000, seed=1, t_align=25.0, t_range=(-40.0, 85.0)):
    """Loss at the worst case temperature for n modules. Random terms are Gaussian, quoted below as 3 sigma:
    alignment residual 0.10 um in each axis, cure-shrinkage scatter 0.1 % and drift over life 0.05 % of the epoxy
    thickness (vertical only)."""
    rng = np.random.default_rng(seed)
    t_ep = sum(t for m, t, _ in ATTACH[name] if "epoxy" in m)
    ex, ey = rng.normal(0, 0.10 / 3, n), rng.normal(0, 0.10 / 3, n)
    shrink, drift = rng.normal(0, 0.001 * t_ep / 3, n), rng.normal(0, 0.0005 * t_ep / 3, n)
    worst = max(t_range, key=lambda T: abs(T - t_align))
    dy = relative_rise(name) * (worst - t_align) + ey + shrink + drift
    loss = 10 * math.log10(math.e) * (ex ** 2 + dy ** 2) / w ** 2
    return worst, loss


def main(plot=True):
    print("Part A. Thermal resistance from layers, and the transient")
    for s in ("box", "slab"):
        e = layer_estimate(s)
        print(f"  {s}: spreading length {e['ls']*1e6:.1f} um, heated width {e['w']*1e6:.1f} um; MQW {e['mqw']:.0f} + bond {e['bond']:.0f}"
              f" + BOX {e['box']:.0f} + substrate {e['sub']:.0f} = {e['total']:.0f} K/W (2D model {MODEL[s]:.0f} K/W)")
    for s in ("box", "slab"):
        tau, R = FOSTER[s]; t = np.logspace(-9, -1, 4001); z = foster_step(t, tau, R); f = np.logspace(1, 8, 4001)
        zf = np.abs(foster_freq(f, tau, R))
        print(f"  {s}: half the rise at {t[np.argmax(z >= 0.5*z[-1])]*1e6:.2f} us, 90 % at {t[np.argmax(z >= 0.9*z[-1])]*1e6:.1f} us; "
              f"|Z| falls to 1/sqrt(2) at {f[np.argmax(zf <= zf[0]/math.sqrt(2))]/1e3:.0f} kHz; after a 100 ns pulse {100*foster_step(1e-7, tau, R)/sum(R):.1f} %")
    d_box = 1.4 / 1.65e6
    print(f"  BOX diffusion time (2 um)^2/D = {(2e-6)**2/d_box*1e6:.1f} us; substrate (100 um)^2/D = {(100e-6)**2/(148/1.63e6)*1e6:.0f} us")

    print("Part B. Light, voltage and temperature together")
    print(f"  slope efficiency {ETA:.3f} W/A")
    for s, Z in MODEL.items():
        P, dT, it = operating_point(0.100, Z)
        print(f"  {s}: Z_th {Z:.0f} K/W -> {P*1e3:.1f} mW and +{dT:.1f} K at 100 mA ({it} iterations)")

    print("Part C. Thermo-mechanics")
    print(f"  InP on copper after AuSn at 280 C: strain {100*mismatch_strain(17.0, 4.6, 255):.2f} % (compressive); "
          f"on AlN {100*mismatch_strain(4.5, 4.6, 255):+.3f} %; GaAs grown on Si at 600 C {100*mismatch_strain(2.6, 5.7, 575):+.2f} %")
    for nm, a2, E2, t2 in (("copper", 17.0, 120e9, 1.0e-3), ("AlN", 4.5, 330e9, 0.635e-3), ("CuW", 6.5, 250e9, 1.0e-3)):
        kap, bow = bimetal(a2 - 2.6, 255, 0.725e-3, t2, 130e9, E2, 5e-3)
        print(f"  5 mm Si chip soldered to {nm}: curvature {kap:.2f} /m, bow {bow*1e6:.1f} um")
    print(f"  laser stack rises {rise(LASER)*1e3:.3f} nm/K")
    for nm in ATTACH:
        r = relative_rise(nm)
        print(f"  {nm}: core rises {r*1e3:+.2f} nm/K relative to the beam: {r*60:.3f} um at 85 C, {r*-65:.3f} um at -40 C")

    print("Part D. Coupling and a Monte Carlo tolerance budget (w = 1.5 um)")
    res = {}
    for nm in ATTACH:
        worst, loss = monte_carlo(nm); res[nm] = loss
        print(f"  {nm}: worst case at {worst:.0f} C; median loss {np.median(loss):.2f} dB, 99.7th percentile {np.percentile(loss, 99.7):.2f} dB; "
              f"{100*np.mean(loss > 1.0):.1f} % of modules lose more than 1 dB")
    worst, loss = monte_carlo("epoxy column", t_align=22.5)
    print(f"  epoxy column aligned at 22.5 C (mid-range): worst case at {worst:.0f} C, 99.7th percentile {np.percentile(loss, 99.7):.2f} dB")

    if plot:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        fig, (a, b, c) = plt.subplots(1, 3, figsize=(12, 3.6))
        t = np.logspace(-9, -2, 400)
        for s, col in (("box", "C3"), ("slab", "C1")):
            a.semilogx(t * 1e6, foster_step(t, *FOSTER[s]), color=col, label=f"{s}: 2D model {MODEL[s]:.0f} K/W")
            a.axhline(layer_estimate(s)["total"], color=col, ls=":", lw=1)
        a.set_xlabel("Time (us)"); a.set_ylabel("Z_th(t) (K/W)"); a.legend(); a.grid(alpha=0.3); a.set_title("A. transient; dotted: layer estimates")
        Is = np.linspace(0, 0.4, 161)
        for s, col in (("native", "C7"), ("shunt", "C0"), ("slab", "C1"), ("box", "C3")):
            b.plot(Is * 1e3, [operating_point(I, MODEL[s])[0] * 1e3 for I in Is], color=col, label=f"{s}, {MODEL[s]:.0f} K/W")
        b.set_xlabel("Current (mA)"); b.set_ylabel("Output power (mW)"); b.legend(); b.grid(alpha=0.3); b.set_title("B. self-consistent L-I")
        for (nm, loss), col in zip(res.items(), ("C3", "C1", "C2")):
            c.hist(np.clip(loss, 0, 4), bins=80, range=(0, 4), histtype="step", color=col, label=nm, density=True)
        c.axvline(1.0, color="grey", ls=":"); c.set_yscale("log")
        c.set_xlabel("Coupling loss at the worst case temperature (dB)"); c.set_ylabel("Density"); c.legend(fontsize=8); c.grid(alpha=0.3)
        c.set_title("D. Monte Carlo budget")
        fig.tight_layout(); fig.savefig("lab18_stop.png", dpi=150)
        print("saved lab18_stop.png")


if __name__ == "__main__":
    main(plot="--no-plot" not in sys.argv)
