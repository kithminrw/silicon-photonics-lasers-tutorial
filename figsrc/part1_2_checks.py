"""Checks for the additions to Chapters 1-8: the derivations of Chapters 2, 3 and 5, the answers to the design
questions, the pitfall boxes and Worked Example 4.1. Run from the repository root:

    python -I -X utf8 figsrc/part1_2_checks.py

NumPy only. sympy is not installed on this machine, so each derivation is checked numerically: the fields it
produces are put back into the equation they came from, by finite differences, and the residual is printed.
Every number quoted in the new text is printed with the section it belongs to.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from part1_figs import n_si, n_sio2
from part2_figs import slab_modes
from ch05_figs import gamma_conf

N_SI, N_OX, LAM = 3.476, 1.444, 1.55
K0 = 2 * np.pi / LAM
dB = lambda x: 10 * np.log10(x)


def head(s):
    print("\n" + "=" * 8 + " " + s)


# ------------------------------------------------------------------ numerical vector calculus (central differences)
H = 1e-3


def partial(f, i, h=H):
    e = np.zeros(3); e[i] = h
    return lambda p: (f(p + e) - f(p - e)) / (2 * h)


def curl(F):
    return [lambda p: partial(F[2], 1)(p) - partial(F[1], 2)(p),
            lambda p: partial(F[0], 2)(p) - partial(F[2], 0)(p),
            lambda p: partial(F[1], 0)(p) - partial(F[0], 1)(p)]


def div(F):
    return lambda p: sum(partial(F[i], i)(p) for i in range(3))


def grad(f):
    return [partial(f, i) for i in range(3)]


def lap(f):
    return lambda p: sum(partial(partial(f, i), i)(p) for i in range(3))


# ------------------------------------------------------------------ Chapter 2: the wave equation
def ch02():
    head("Ch 2, Section 2.2: wave equation from Maxwell's equations")
    rng = np.random.default_rng(1)
    pts = rng.uniform(-0.5, 0.5, (5, 3))
    # (1) curl curl E = grad div E - lap E, for an arbitrary smooth field
    E = [lambda p: np.sin(1.3 * p[0] + 0.4 * p[1]) * np.exp(0.3 * p[2]),
         lambda p: p[0] ** 2 * np.cos(p[2]) + p[1] * p[2],
         lambda p: np.exp(-p[0] ** 2 - 0.5 * p[1] ** 2) * np.sin(2 * p[2])]
    cc, gd = curl(curl(E)), grad(div(E))
    err = max(abs(cc[i](p) - (gd[i](p) - lap(E[i])(p))) for p in pts for i in range(3))
    print(f"  curl curl E - (grad div E - lap E): max residual {err:.1e}")
    # (2) Gauss's law in an inhomogeneous medium: div(n^2 E) = 0  =>  div E = -E . grad(ln n^2)
    A = [lambda p: np.sin(p[1] * p[2]), lambda p: np.cos(p[0] + p[2]), lambda p: p[0] * p[1] ** 2]
    D = curl(A)                                                       # any curl is divergence-free
    n2 = lambda p: 2.0 + 9.0 * np.exp(-((p[0] - 0.1) ** 2) / 0.08)   # a smooth "core" of index ~3.3 in "cladding" 1.41
    Ef = [lambda p, i=i: D[i](p) / n2(p) for i in range(3)]
    lnn2 = lambda p: np.log(n2(p))
    err = max(abs(div(Ef)(p) + sum(Ef[i](p) * partial(lnn2, i)(p) for i in range(3))) for p in pts)
    print(f"  div E + E.grad(ln n^2) with div(n^2 E) = 0: max residual {err:.1e}")
    # (3) a plane wave with |k| = n k0, k.E0 = 0 and H = k x E / eta satisfies Faraday and Ampere
    n, eps0, mu0 = 3.476, 8.8541878128e-12, 4e-7 * np.pi
    c = 1 / np.sqrt(mu0 * eps0); w = 2 * np.pi * c / 1.55e-6; k0 = w / c
    khat = np.array([0.36, 0.48, 0.8]); kv = n * k0 * khat
    E0 = np.array([0.8, -0.6, 0.0]); E0 = E0 - khat * (khat @ E0)
    eta = np.sqrt(mu0 / eps0) / n; H0 = np.cross(khat, E0) / eta
    p = np.array([0.1e-6, -0.2e-6, 0.05e-6]); ph = np.exp(-1j * kv @ p)
    curlE = -1j * np.cross(kv, E0) * ph; curlH = -1j * np.cross(kv, H0) * ph
    print(f"  plane wave: |curl E + j w mu0 H| / |w mu0 H| = {np.linalg.norm(curlE + 1j * w * mu0 * H0 * ph) / np.linalg.norm(w * mu0 * H0):.1e}, "
          f"|curl H - j w eps0 n^2 E| / |w eps0 n^2 E| = {np.linalg.norm(curlH - 1j * w * eps0 * n**2 * E0 * ph) / np.linalg.norm(w * eps0 * n**2 * E0):.1e}")


# ------------------------------------------------------------------ Chapter 3: paraxial equation and Gaussian beam
def ch03():
    head("Ch 3, Sections 3.1-3.2: paraxial wave equation and Gaussian beam")
    lam0, n, w0 = 1.55, 1.0, 1.5
    k = 2 * np.pi * n / lam0; zR = np.pi * w0**2 * n / lam0

    # (1) E = A exp(-jkz) in the Helmholtz equation: lap E + k^2 E = exp(-jkz)(lapT A + A_zz - 2jk A_z), any A
    A = lambda p: np.exp(-(p[0] ** 2 + 0.5 * p[1] ** 2) / 2.0 + 0.7j * p[2] + 0.2 * p[0] * p[2])
    Ef = lambda p: A(p) * np.exp(-1j * k * p[2])
    pts = [np.array([0.3, -0.2, 0.4]), np.array([-0.5, 0.1, -0.3])]
    res = []
    for p in pts:
        lhs = lap(Ef)(p) + k**2 * Ef(p)
        rhs = np.exp(-1j * k * p[2]) * (partial(partial(A, 0), 0)(p) + partial(partial(A, 1), 1)(p)
                                        + partial(partial(A, 2), 2)(p) - 2j * k * partial(A, 2)(p))
        res.append(abs(lhs - rhs) / abs(k**2 * Ef(p)))
    print(f"  substitution E = A e^(-jkz): relative residual {max(res):.1e}")

    # (2) the trial envelope with dq/dz = 1, dP/dz = -j/q, q0 = j zR, equals the Gaussian beam of the key equation
    def A_q(p):
        r2 = p[0] ** 2 + p[1] ** 2; q = p[2] + 1j * zR
        return (1j * zR / q) * np.exp(-1j * k * r2 / (2 * q))

    def A_gb(p):
        r2 = p[0] ** 2 + p[1] ** 2; z = p[2]
        w = w0 * np.sqrt(1 + (z / zR) ** 2); zeta = np.arctan(z / zR)
        Rinv = z / (z**2 + zR**2)                                     # 1/R, finite at the waist
        return w0 / w * np.exp(-r2 / w**2) * np.exp(-1j * k * r2 * Rinv / 2) * np.exp(1j * zeta)

    pts = [np.array([x, y, z]) for x in (0.0, 0.7, -1.9) for y in (0.0, 1.1) for z in (-12.0, 0.0, 3.0, 25.0)]
    print(f"  (q0/q) exp(-jkr^2/2q) against the key-equation beam: max difference {max(abs(A_q(p) - A_gb(p)) for p in pts):.1e}")
    # (3) it satisfies the paraxial equation lapT A = 2jk dA/dz
    res = max(abs(partial(partial(A_gb, 0), 0)(p) + partial(partial(A_gb, 1), 1)(p) - 2j * k * partial(A_gb, 2)(p))
              / abs(2 * k / w0**2 * A_gb(p) + 1e-300) for p in pts if abs(A_gb(p)) > 1e-3)
    print(f"  paraxial residual of the Gaussian beam, relative to 2k A / w0^2: {res:.1e}")
    # (4) the bracket of the text: the trial envelope with an arbitrary q(z), P(z) leaves
    #     lapT A - 2jk A_z = [k^2 r^2/q^2 (q' - 1) - 2k (P' + j/q)] A; check it for q = 1.05 z + q0, P = 0.3 z
    qa = lambda z: 1.05 * z + 1j * zR; Pa = lambda z: 0.3 * z
    At = lambda p: np.exp(-1j * Pa(p[2]) - 1j * k * (p[0] ** 2 + p[1] ** 2) / (2 * qa(p[2])))
    res = []
    for p in [np.array([0.4, 0.3, 2.0]), np.array([-1.0, 0.2, -5.0])]:
        r2 = p[0] ** 2 + p[1] ** 2; q = qa(p[2])
        num = partial(partial(At, 0), 0)(p) + partial(partial(At, 1), 1)(p) - 2j * k * partial(At, 2)(p)
        txt = (k**2 * r2 / q**2 * (1.05 - 1) - 2 * k * (0.3 + 1j / q)) * At(p)
        res.append(abs(num - txt) / abs(txt))
    print(f"  bracket of the text against direct substitution (wrong q', P on purpose): relative difference {max(res):.1e}")
    # (5) 1/q = 1/R - j lam0/(pi n w^2) and zR = k w0^2 / 2
    z = 7.0; q = z + 1j * zR; w = w0 * np.sqrt(1 + (z / zR) ** 2); R = z * (1 + (zR / z) ** 2)
    print(f"  1/q = {1/q:.6f}; 1/R - j lam0/(pi n w^2) = {1/R - 1j*lam0/(np.pi*n*w**2):.6f}; "
          f"zR = {zR:.4f} um = k w0^2/2 = {k*w0**2/2:.4f} um")


def ch03_boxes():
    head("Ch 3: pitfall (MFD is not w) and answer box")
    lam0 = 1.55
    eta_size = lambda w1, w2: (2 * w1 * w2 / (w1**2 + w2**2)) ** 2
    for wf in (5.2, 10.4):
        print(f"  fibre w = {wf}: to 1.5 um spot {dB(eta_size(wf, 1.5)):.1f} dB, to 2.5 um {dB(eta_size(wf, 2.5)):.1f} dB; "
              f"zR {np.pi*wf**2/lam0:.0f} um; 1 dB offset (equal modes) {np.sqrt(0.1*np.log(10))*wf:.2f} um")
    d = np.sqrt(0.1 * np.log(10)) * 10.4
    print(f"  real loss at that 'tolerance' ({d:.2f} um) between two 5.2 um modes: {-dB(np.exp(-d**2/5.2**2)):.1f} dB")
    zR = np.pi * 5.2**2 / lam0
    z1 = 2 * zR * np.sqrt(10**0.1 - 1)
    print(f"  two fibre modes: zR {zR:.1f} um, 1 dB axial gap {z1:.0f} um; 1 dB tilt {np.degrees(np.sqrt(0.1*np.log(10))*lam0/(np.pi*5.2)):.1f} deg")
    print(f"  d*theta product {0.1*np.log(10)*lam0/np.pi:.3f} um rad; 1.5 um spot: {np.sqrt(0.1*np.log(10))*1.5:.2f} um, "
          f"{np.degrees(np.sqrt(0.1*np.log(10))*lam0/(np.pi*1.5)):.1f} deg")
    print(f"  factor-2 waist mismatch: {dB(eta_size(2, 1)):.2f} dB")


# ------------------------------------------------------------------ Chapter 5: eigenvalue equation from the field ansatz
def ansatz(ne, d, n1, n2, n3, tm, lam=LAM):
    k0 = 2 * np.pi / lam
    ka = k0 * np.sqrt(n1**2 - ne**2); g2 = k0 * np.sqrt(ne**2 - n2**2); g3 = k0 * np.sqrt(ne**2 - n3**2)
    p2 = (n1**2 / n2**2 if tm else 1) * g2
    phi2 = np.arctan(p2 / ka); B = 1.0
    Acoef = B * np.cos(phi2); C = B * np.cos(ka * d - phi2)        # E_y (H_y) continuous by construction
    f = lambda x: np.where(x < 0, Acoef * np.exp(g2 * x), np.where(x <= d, B * np.cos(ka * x - phi2), C * np.exp(-g3 * (x - d))))
    return f, ka, g2, g3


def jumps(ne, d, n1, n2, n3, tm):
    """Jumps of the field and of (1/n^2)^s dF/dx at x = 0 and x = d (s = 1 for TM), by one-sided differences."""
    f, *_ = ansatz(ne, d, n1, n2, n3, tm)
    h = 1e-7; s = 2 if tm else 0
    out = []
    for x0, (nl, nr) in ((0.0, (n2, n1)), (d, (n1, n3))):
        fl, fr = f(np.array(x0 - h)), f(np.array(x0 + h))
        dl = (f(np.array(x0 - h)) - f(np.array(x0 - 2 * h))) / h; dr = (f(np.array(x0 + 2 * h)) - f(np.array(x0 + h))) / h
        out += [abs(fl - fr), abs(dl / nl**s - dr / nr**s) / max(abs(dl / nl**s), 1e-9)]
    return out


def ch05():
    head("Ch 5, Section 5.2: TE and TM eigenvalue equations from the field ansatz")
    for n3, label in ((N_OX, "oxide cover"), (1.0, "air cover")):
        for tm in (False, True):
            ne = slab_modes(N_SI, N_OX, n3, 0.22, LAM, tm)[0]
            j = jumps(ne, 0.22, N_SI, N_OX, n3, tm)
            jw = jumps(ne + 0.01, 0.22, N_SI, N_OX, n3, tm)
            print(f"  {label}, {'TM' if tm else 'TE'}0: n_eff {ne:.4f}; relative derivative jump at x = d: "
                  f"{j[3]:.1e} at the eigenvalue, {jw[3]:.1e} at n_eff + 0.01 (jump at x = 0: {j[1]:.1e})")
    # the eigenvalue equation itself, written out, at the TE0 and TM0 solutions
    for tm in (False, True):
        ne = slab_modes(N_SI, N_OX, N_OX, 0.22, LAM, tm)[0]
        _, ka, g2, g3 = ansatz(ne, 0.22, N_SI, N_OX, N_OX, tm)
        f = (N_SI**2 / N_OX**2) if tm else 1
        print(f"    {'TM' if tm else 'TE'}0: kappa d = {ka*0.22:.6f}, atan(p2/k) + atan(p3/k) = {2*np.arctan(f*g2/ka):.6f}, "
              f"kappa = {ka:.2f} /um, gamma = {g2:.2f} /um")
    ds = np.arange(0.200, 0.400, 0.001)
    dc = next(d for d in ds if gamma_conf(d, True)[2] > gamma_conf(d)[2])
    print(f"  confinement factor: TM exceeds TE above d = {1000*dc:.0f} nm (Section 5.2 forward reference)")


def ch05_boxes():
    head("Ch 5: pitfall (the cover counts) and answer box")
    ox = [slab_modes(N_SI, N_OX, N_OX, 0.22, LAM, tm)[0] for tm in (False, True)]
    air = [slab_modes(N_SI, N_OX, 1.0, 0.22, LAM, tm)[0] for tm in (False, True)]
    ng = []
    for tm in (False, True):
        f = lambda l: slab_modes(n_si(l), n_sio2(l), n_sio2(l), 0.22, l, tm)[0]
        ng.append(f(1.55) - 1.55 * (f(1.555) - f(1.545)) / 0.01)
    for i, nm in enumerate(("TE0", "TM0")):
        dn = ox[i] - air[i]
        print(f"  {nm}: oxide {ox[i]:.4f}, air {air[i]:.4f}, difference {dn:.4f}, n_g {ng[i]:.2f}, "
              f"resonance shift lam*dn/n_g = {1550*dn/ng[i]:.1f} nm")
    for d, lam, n1, n2 in ((0.22, 1.55, N_SI, N_OX), (0.30, 1.55, N_SI, N_OX), (0.22, 1.31, 3.501, 1.447), (0.40, 1.55, 1.996, N_OX)):
        V = 2 * np.pi / lam * d * np.sqrt(n1**2 - n2**2)
        te = slab_modes(n1, n2, n2, d, lam)
        b = (te[0]**2 - n2**2) / (n1**2 - n2**2)
        print(f"  d {1000*d:.0f} nm, lam {lam}, n1 {n1}: V {V:.2f}, floor(V/pi)+1 = {int(V//np.pi)+1} TE modes, "
              f"n_eff {np.round(te, 3)}, b0 {b:.2f}")
    print(f"  single-mode limits: Si {1000*1.55/(2*np.sqrt(N_SI**2-N_OX**2)):.0f} nm, SiN {1000*1.55/(2*np.sqrt(1.996**2-N_OX**2)):.0f} nm")


# ------------------------------------------------------------------ Chapter 1: average power against OMA
def ch01():
    head("Ch 1: pitfall (average power is not OMA) and answer box")
    Pav = 10 ** (-2.7 / 10)
    for er in (4, 3, 2):
        r = 10 ** (er / 10); oma = 2 * Pav * (r - 1) / (r + 1)
        print(f"  ER {er} dB: OMA {oma:.3f} mW = {dB(oma):.2f} dBm = {oma/Pav:.2f} x average; margin vs -12 dBm OMA {dB(oma)+12:.1f} dB")
    print(f"  laser 10 mW at 15 %: {10/0.15:.1f} mW, {10/0.15e3/50e9*1e12:.2f} pJ/bit; 1 dB/cm copper = {1/0.2:.0f} km of fibre")
    print(f"  50 K at 75 pm/K: {0.075*50:.2f} nm against 3.2 nm spacing")


# ------------------------------------------------------------------ Chapter 2: answer box
def ch02_box():
    head("Ch 2: answer box")
    R = lambda a, b: ((a - b) / (a + b)) ** 2
    print(f"  normal incidence: Si/air {100*R(3.476,1):.1f} %, Si/SiO2 {100*R(3.476,1.444):.1f} %")
    print(f"  critical angles: Si/SiO2 {np.degrees(np.arcsin(1.444/3.476)):.1f}, SiN/SiO2 {np.degrees(np.arcsin(1.444/1.996)):.1f} deg")
    ne = 2.848; g = K0 * np.sqrt(ne**2 - N_OX**2)
    print(f"  slab ray angle {np.degrees(np.arcsin(ne/3.476)):.1f} deg, gamma {g:.2f} /um, 1/gamma {1000/g:.0f} nm, power e-fold {500/g:.0f} nm")
    print(f"  power left after 1 um of oxide: {dB(np.exp(-2*g*1.0)):.0f} dB")


# ------------------------------------------------------------------ Chapter 4: Worked Example 4.1 and pitfall
def ch04():
    head("Ch 4: Worked Example 4.1 (a phase shifter for a mesh)")
    lam = 1.55e-6
    for name, dndT in (("Si", 1.8e-4), ("SiN", 2.5e-5)):
        print(f"  heater, {name}: Delta T * L for pi = {lam/(2*dndT)*1e3:.1f} K mm -> over 100 um {lam/(2*dndT)/100e-6:.0f} K")
    g, G = 5e-6, 0.5
    for name, n, r in (("TFLN (n_e 2.14, r33 30 pm/V)", 2.14, 30e-12), ("BTO (n 2.3, r 200 pm/V)", 2.3, 200e-12)):
        VpL = lam * g / (n**3 * r * G)                                   # V m
        dn1V = 0.5 * n**3 * r * (1 / g)
        print(f"  {name}: n^3 {n**3:.2f}, Delta n at 1 V over 5 um (full overlap) {dn1V:.2e}, "
              f"V_pi L (Gamma 0.5) {VpL*100:.2f} V cm -> L_pi at 2 V {VpL/2*1e3:.1f} mm")
    VpL_si, a_si = 1.41, 13.0
    print(f"  Si depletion (Table 20.1, 5e17): L_pi at 2 V {VpL_si/2*10:.1f} mm, loss {a_si*VpL_si/2:.1f} dB")
    Ppi = 25.6
    print(f"  heaters: 100 shifters, phases uniform in [0, 2 pi): mean power P_pi each -> {100*Ppi/1000:.1f} W")
    head("Ch 4: pitfall (two-photon absorption below the gap)")
    for name, Eg in (("Si", 1.12), ("SiN", 5.0), ("InP", 1.34)):
        lg = 1.24 / Eg
        print(f"  {name}: edge {lg:.3f} um, two-photon edge 2*lam_g = {2*lg:.2f} um")
    print(f"  photon at 1550 nm {1.24/1.55:.2f} eV, two photons {2*1.24/1.55:.2f} eV")


# ------------------------------------------------------------------ Chapter 6: pitfall and answer
def ch06():
    head("Ch 6: pitfall (slab numbers for a strip)")
    print(f"  Bragg period lam/(2 n_eff): slab 2.848 -> {1550/(2*2.848):.0f} nm, strip 2.446 -> {1550/(2*2.446):.0f} nm")
    for ng in (3.70, 4.18):
        print(f"  MZI dL 100 um, n_g {ng}: FSR {1550**2/(ng*100e3):.2f} nm")
    print(f"  tail: slab 1/gamma {1000/(K0*np.sqrt(2.848**2-N_OX**2)):.0f} nm, strip {1000/(K0*np.sqrt(2.446**2-N_OX**2)):.0f} nm")


# ------------------------------------------------------------------ Chapter 7: pitfall
def ch07():
    head("Ch 7: pitfall (a ring's Q gives alpha in 1/cm, not dB/cm)")
    Qi, lam = 3.6e5, 1.55e-4
    for name, n in (("n_g 4.18", 4.18), ("n_eff 2.446", 2.446)):
        a = 2 * np.pi * n / (lam * Qi)
        print(f"  Q_i {Qi:.1e} with {name}: alpha {a:.3f} /cm = {4.343*a:.2f} dB/cm")
    print(f"  ratio 4.343; 1 cm spiral budget {0.47:.2f} dB vs {4.343*0.47:.2f} dB")
    print(f"  cutback with two lengths 2 mm apart, 0.15 dB scatter: slope error {0.15*np.sqrt(2)/0.2:.2f} dB/cm")


# ------------------------------------------------------------------ Chapter 8: pitfall and answer
def ch08():
    head("Ch 8: pitfall (junctions, not radiation) and answer box")
    import json
    d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ch08_bend.json")))
    for r in d["runs"]:
        print(f"  R {r['R']:4.1f} um: per junction {r['junction_dB']:.3f} dB, per circular 90 deg bend {2*r['junction_dB']:.3f} dB, "
              f"ten bends {20*r['junction_dB']:.2f} dB, bend length {np.pi*r['R']/2:.2f} um")
    r2 = [r for r in d["runs"] if r["R"] == 2.0][0]
    print(f"  2 um bend as 'dB/cm': {2*r2['junction_dB']/(np.pi*2.0/2*1e-4):.0f} dB/cm")
    print(f"  Love, linear 0.5 -> 3 um (Figure 8.3 margins 1.43 at 20 um, 2.86 at 40 um): margin 1 at "
          f"{20/1.43:.1f} um and {40/2.86:.1f} um")


if __name__ == "__main__":
    ch02(); ch03(); ch05()
    ch01(); ch02_box(); ch03_boxes(); ch04(); ch05_boxes(); ch06(); ch07(); ch08()
