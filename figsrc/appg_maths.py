"""Numbers and figure of Appendix G (Maths Primer).

    python -I -X utf8 figsrc/appg_maths.py           # prints every number quoted in the appendix
    python -I -X utf8 figsrc/appg_maths.py fig       # also draws assets/figs/appg_fourier.svg

Each block below is one worked example of the appendix, in its order. Inputs are the tutorial's own values: the
500 x 220 nm strip (n_eff 2.4459 from femwell, n_g 4.18, Chapters 6 and 34), its width and thickness sensitivities
(Chapter 39), the 0.1 um^2 effective area of Chapter 7, the grating-coupler and fibre beams of Chapters 16 and 18, the
95 fs pulse of Figure 34.7 and the 200 nm-gap coupler of Chapter 9 (supermodes 2.4573 and 2.4368).
"""
import os, sys
import numpy as np
from math import erf, sqrt, pi, log10, exp, log

C0, H, Q, KB = 299792458.0, 6.62607015e-34, 1.602176634e-19, 1.380649e-23
EPS0, MU0 = 8.8541878128e-12, 1.25663706212e-6
ETA0 = sqrt(MU0 / EPS0)
LAM = 1.55            # um
NEFF, NG = 2.4459, 4.18
N_SI = 3.4764
Phi = lambda z: 0.5 * (1 + erf(z / sqrt(2)))
db = lambda r: 10 * log10(r)


def g1():
    print("G.1 phasor along a waveguide")
    L = 100.0
    beta = 2 * pi * NEFF / LAM
    ph = beta * L
    print(f"  beta = {beta:.4f} rad/um; beta L = {ph:.2f} rad = {ph / (2 * pi):.2f} turns; "
          f"remainder {ph % (2 * pi):.3f} rad = {np.degrees(ph % (2 * pi)):.1f} deg")
    a_db = 2.0                                     # dB/cm
    alpha = a_db / (10 * log10(exp(1)))            # 1/cm (power)
    kappa = alpha * 1e-4 * LAM / (4 * pi)          # alpha in 1/um
    amp = exp(-alpha * 1e-4 * L / 2)
    print(f"  2 dB/cm: alpha = {alpha:.4f} /cm; kappa = alpha lambda/(4 pi) = {kappa:.3e}; field after 100 um x {amp:.5f}, "
          f"power x {amp ** 2:.5f} ({db(amp ** 2):.3f} dB)")
    print(f"  half a guided wavelength: lambda/(2 n_eff) = {1000 * LAM / (2 * NEFF):.1f} nm")


def g2():
    print("G.2 field of 1 mW in the strip")
    P, A = 1e-3, 0.1e-12
    I = P / A
    E = sqrt(2 * I * ETA0 / N_SI)
    print(f"  I = {I:.2e} W/m^2 = {I * 1e-4:.2e} W/cm^2; |E| = sqrt(2 I eta0 / n) = {E:.3e} V/m = {E * 1e-6:.2f} V/um; "
          f"eta0 = {ETA0:.2f} ohm")
    for d in (0, 90, 180):
        p = abs(1 + np.exp(1j * np.radians(d))) ** 2
        print(f"  two equal fields, phase difference {d} deg: |E1 + E2|^2 = {p:.2f} |E1|^2")


def g3():
    print("G.3 a small budget")
    steps = [("laser", +10.0), ("grating coupler in", -2.7), ("1 cm at 2 dB/cm", -2.0)]
    steps += [(f"splitter stage {k + 1} (3.01 + 0.2 dB)", -(db(2) + 0.2)) for k in range(3)]
    steps += [("grating coupler out", -2.7)]
    p = 0.0
    for name, v in steps:
        p += v
        print(f"  {name:32s} {v:+7.2f} dB -> {p:+7.2f} dBm")
    lin = 10.0
    for _, v in steps[1:]:
        lin *= 10 ** (v / 10)
    print(f"  received {p:.2f} dBm = {10 ** (p / 10):.3f} mW; linear check {lin:.3f} mW; total loss {10 - p:.2f} dB = factor {10 ** ((10 - p) / 10):.1f}")
    print(f"  3 dB = {10 ** -0.3:.4f}; 10 log10(2) = {db(2):.4f} dB; 1 dB = {10 ** -0.1:.3f}; 0.1 dB = {1 - 10 ** -0.01:.4f} lost")
    print(f"  two 0 dBm sources together: {db(2):.2f} dBm (not 0 + 0)")
    print(f"  margin against a -11.6 dBm sensitivity: {p + 11.6:.2f} dB")


def g4():
    print("G.4 small angles and a first-order expansion")
    for deg in (8, 20):
        t = np.radians(deg)
        print(f"  {deg} deg = {t:.4f} rad; sin = {np.sin(t):.4f} ({100 * (t / np.sin(t) - 1):.2f} % error); "
              f"cos = {np.cos(t):.4f}, 1 - t^2/2 = {1 - t * t / 2:.4f}; tan = {np.tan(t):.4f}")
    dn = 1.58e-3
    print(f"  ring: +1 nm of width, dn_eff = {dn:.2e}: dlambda = lambda dn/n_g = {1550 * dn / NG:.3f} nm; "
          f"with n_eff instead of n_g {1550 * dn / NEFF:.3f} nm")


def g5():
    print("G.5 Fourier pairs")
    tb = 2 * log(2) / pi
    tau = 95e-15
    dnu = tb / tau
    dlam = (LAM * 1e-6) ** 2 * dnu / C0
    print(f"  Gaussian time-bandwidth product {tb:.4f}; 95 fs -> {dnu / 1e12:.3f} THz -> {dlam * 1e9:.1f} nm")
    T = 550e-6 / C0
    print(f"  run of 550 um/c = {T * 1e12:.2f} ps: resolution 1/T = {1 / T / 1e12:.3f} THz = "
          f"{(LAM * 1e-6) ** 2 / T / C0 * 1e9:.2f} nm")
    for w0 in (5.2, 1.5):
        th = LAM / (pi * w0)
        print(f"  w0 = {w0} um in air: theta0 = {th:.4f} rad = {np.degrees(th):.2f} deg; z_R = {pi * w0 ** 2 / LAM:.1f} um")
    # the same from a numerical Fourier transform of the field profile
    x = np.linspace(-200, 200, 2 ** 16)
    for w0 in (5.2, 1.5):
        E = np.exp(-x ** 2 / w0 ** 2)
        S = np.abs(np.fft.fftshift(np.fft.fft(E))) ** 2
        kx = np.fft.fftshift(np.fft.fftfreq(x.size, x[1] - x[0])) * 2 * pi
        k1 = np.interp(np.exp(-2), S[kx >= 0][::-1] / S.max(), kx[kx >= 0][::-1])
        print(f"  FFT: w0 = {w0}: 1/e^2 half-width kx = {k1:.4f} /um, 2/w0 = {2 / w0:.4f}; "
              f"sin theta = {k1 / (2 * pi / LAM):.4f}")


def g6():
    print("G.6 matrices")
    t = k = 1 / sqrt(2)
    Cm = np.array([[t, -1j * k], [-1j * k, t]])
    M = Cm @ Cm
    print("  C @ C =", np.round(M, 6).tolist())
    w, v = np.linalg.eig(Cm)
    print("  eigenvalues of C:", np.round(w, 4), "phases (deg)", np.round(np.degrees(np.angle(w)), 1), "eigenvectors", np.round(v, 4).tolist())
    print("  unitary:", np.allclose(Cm.conj().T @ Cm, np.eye(2)))
    ne, no = 2.4573, 2.4368
    kap = pi * (ne - no) / LAM
    print(f"  supermodes {ne}, {no}: kappa = pi dn / lambda = {kap:.5f} /um, L_x = pi/(2 kappa) = {pi / (2 * kap):.1f} um")
    K = np.array([[0, kap], [kap, 0]])
    print("  eigenvalues of [[0, k], [k, 0]]:", np.linalg.eigvalsh(K))


def g7():
    print("G.7 overlaps")
    w1, w2 = 5.2, 4.6
    eta0 = (2 * w1 * w2 / (w1 ** 2 + w2 ** 2)) ** 2
    print(f"  fibre {w1} um to grating beam {w2} um: eta = {eta0:.4f} ({db(eta0):.3f} dB)")
    d = 2.35
    off = exp(-2 * d ** 2 / (w1 ** 2 + w2 ** 2))
    print(f"  offset {d} um: factor {off:.4f} ({db(off):.3f} dB); total {eta0 * off:.4f} ({db(eta0 * off):.2f} dB)")
    # orthogonality: an offset Gaussian on the modes of the same Gaussian (Hermite-Gauss), numerically
    w, d = 5.2, 1.0
    x = np.linspace(-40, 40, 40001)
    dx = x[1] - x[0]
    u0 = np.exp(-x ** 2 / w ** 2); u0 /= sqrt(np.sum(u0 ** 2) * dx)
    u1 = x * np.exp(-x ** 2 / w ** 2); u1 /= sqrt(np.sum(u1 ** 2) * dx)
    s = np.exp(-(x - d) ** 2 / w ** 2); s /= sqrt(np.sum(s ** 2) * dx)
    e0, e1, e01 = (np.sum(s * u0) * dx) ** 2, (np.sum(s * u1) * dx) ** 2, np.sum(u0 * u1) * dx
    print(f"  equal {w} um modes offset {d} um: into the fundamental {e0:.4f} (formula {exp(-d * d / w / w):.4f}), "
          f"into the first odd mode {e1:.4f} (formula {d * d / w / w * exp(-d * d / w / w):.4f}); <u0, u1> = {e01:.1e}")


def g8():
    print("G.8 statistics")
    sW, sT = 1.5, 1.0
    kW, kT = 1550 * 1.58e-3 / NG, 1550 * 3.71e-3 / NG
    s = sqrt((kW * sW) ** 2 + (kT * sT) ** 2)
    Y = 2 * Phi(1.6 / s) - 1
    print(f"  sensitivities {kW:.3f} and {kT:.3f} nm/nm; sigma = sqrt(({kW * sW:.3f})^2 + ({kT * sT:.3f})^2) = {s:.3f} nm; "
          f"within +-1.6 nm: {Y:.4f}")
    rng = np.random.default_rng(38)
    N = 1000
    dl = kW * rng.normal(0, sW, N) + kT * rng.normal(0, sT, N)
    Ym = np.mean(np.abs(dl) < 1.6)
    print(f"  Monte Carlo, {N} dies: mean {dl.mean():+.3f} nm, sample std {dl.std(ddof=1):.3f} nm, "
          f"inside {Ym:.3f} +- {sqrt(Ym * (1 - Ym) / N):.3f}")
    print(f"  Gaussian: within 1, 2, 3 sigma {2 * Phi(1) - 1:.4f}, {2 * Phi(2) - 1:.4f}, {2 * Phi(3) - 1:.4f}")
    print(f"  dies needed for +-0.5 % at Y = 0.67: {0.67 * 0.33 / 0.005 ** 2:.0f}")


def g9():
    print("G.9 units and conversions")
    lam = 1550e-9
    nu = C0 / lam
    E = H * nu
    print(f"  1550 nm: nu = {nu / 1e12:.2f} THz; E = {E / Q:.4f} eV (1.2398/lambda = {1.23984 / 1.55:.4f})")
    print(f"  100 GHz at 1550 nm: {lam ** 2 * 100e9 / C0 * 1e9:.4f} nm; 1 nm = {C0 / lam ** 2 * 1e-9 / 1e9:.1f} GHz")
    print(f"  photons per second in 1 mW: {1e-3 / E:.3e}; ideal responsivity q/(h nu) = {Q / E:.4f} A/W")
    print(f"  1 um/c = {1e-6 / C0 * 1e15:.4f} fs; kT/q at 300 K = {KB * 300 / Q * 1000:.2f} mV")
    print(f"  2 dB/cm = {2 / (10 * log10(exp(1))):.4f} /cm; 4.343 = {10 * log10(exp(1)):.4f}")
    print(f"  eta0 = {ETA0:.3f} ohm; c = {C0}; eps0 = {EPS0}; mu0 = {MU0}")


def fig():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from figstyle import plt, finish, tag, C1, C2, MUTED, INK
    from geomstyle import save
    fig, axs = plt.subplots(1, 4, figsize=(6.3, 1.95))
    plt.subplots_adjust(wspace=0.55, left=0.07, right=0.99, bottom=0.25, top=0.86)
    tb = 2 * log(2) / pi
    nu0 = C0 / (LAM * 1e-6)
    t = np.linspace(-400e-15, 400e-15, 2001)
    lam = np.linspace(1450, 1650, 801)
    for tau, col in ((50e-15, C1), (200e-15, C2)):
        axs[0].plot(t * 1e15, np.exp(-4 * log(2) * (t / tau) ** 2), color=col, label=f"{tau * 1e15:.0f} fs")
        dnu = tb / tau
        nu = C0 / (lam * 1e-9)
        axs[1].plot(lam, np.exp(-4 * log(2) * ((nu - nu0) / dnu) ** 2), color=col,
                    label=f"{(LAM * 1e-6) ** 2 * dnu / C0 * 1e9:.0f} nm")
    finish(axs[0], xlabel="time (fs)", ylabel="intensity")
    axs[0].set_xlim(-400, 400); axs[0].set_xticks([-400, 0, 400])
    axs[0].legend(loc="upper right", fontsize=6.0, handlelength=1.0, borderaxespad=0.1)
    finish(axs[1], xlabel="wavelength (nm)", ylabel="spectrum")
    axs[1].set_xticks([1450, 1550, 1650])
    axs[1].legend(loc="upper right", fontsize=6.0, handlelength=1.0, borderaxespad=0.1)
    x = np.linspace(-12, 12, 1201)
    th = np.linspace(-30, 30, 1201)
    for w0, col in ((1.5, C1), (5.2, C2)):
        axs[2].plot(x, np.exp(-2 * x ** 2 / w0 ** 2), color=col, label=f"$w_0$ = {w0} µm")
        kx = 2 * pi / LAM * np.sin(np.radians(th))
        axs[3].plot(th, np.exp(-kx ** 2 * w0 ** 2 / 2), color=col, label=f"±{np.degrees(LAM / (pi * w0)):.1f}°")
    finish(axs[2], xlabel="x (µm)", ylabel="beam intensity")
    axs[2].set_xticks([-10, 0, 10])
    axs[2].legend(loc="upper right", fontsize=6.0, handlelength=1.0, borderaxespad=0.1)
    finish(axs[3], xlabel="angle (°)", ylabel="angular spectrum")
    axs[3].set_xticks([-30, 0, 30])
    axs[3].legend(loc="upper right", fontsize=6.0, handlelength=1.0, borderaxespad=0.1)
    for a, s in zip(axs, "abcd"):
        a.set_ylim(0, 1.25); a.set_yticks([0, 0.5, 1])
        tag(a, s)
    save(fig, "appg_fourier")


if __name__ == "__main__":
    for f in (g1, g2, g3, g4, g5, g6, g7, g8, g9):
        f()
    if sys.argv[1:] == ["fig"]:
        fig()
