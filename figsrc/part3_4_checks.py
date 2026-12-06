"""Checks for the derivations, answers and pitfall boxes added to Chapters 9-17 (Parts III and IV).

Run:  python -I -X utf8 figsrc/part3_4_checks.py
Needs NumPy and SciPy only. Every number quoted in the new text is printed here, next to the book value it reuses,
and every derivation is checked numerically against a brute-force calculation (no sympy on this machine).
Book values reused: Chapter 9 supermodes (n_even 2.4573, n_odd 2.4368 at a 200 nm gap; L_b = 2.5 um;
dn = 0.0205 exp(-8.75 (g - 0.2 um))), Chapter 10 MMI (n_r 2.85, n_c 1.444, W 6 um, sigma = 1), Chapter 11/12 strip
(n_eff 2.446, n_g 4.18), Table 12.1 ring (R 10 um, 2 dB/cm), Chapter 13 grating (kappa 12.6 /mm, 300 periods of
316.8 nm, WE 13.3 cavity), Chapter 15 coupler (n_eff 2.694, Lambda 607 nm, n_g 3.5, w0 5.2 um), Chapter 16 angled facet,
Chapter 17 tolerances, Chapter 18 heater (2 P_pi = 51.2 mW per FSR), Chapter 38 phase errors (0.09 / 0.29 rad).
"""
import numpy as np
from scipy.integrate import solve_ivp
from scipy.special import erf

LAM = 1.55
db = lambda x: 10 * np.log10(x)
ok = lambda c: "ok" if c else "** MISMATCH **"


def head(s):
    print("\n" + "=" * 100 + "\n" + s + "\n" + "=" * 100)


# ================================================================================================ Chapter 9
head("Chapter 9: coupled-mode equations")
rng = np.random.default_rng(1)
for b1, b2, k in ((10.0, 10.0, 0.04155), (10.0, 10.03, 0.04155), (9.9, 10.0, 0.02)):
    rhs = lambda z, y: [-1j * b1 * y[0] - 1j * k * y[1], -1j * b2 * y[1] - 1j * k * y[0]]
    z = np.linspace(0, 120, 400)
    s = solve_ivp(rhs, (0, 120), [1 + 0j, 0j], t_eval=z, rtol=1e-11, atol=1e-13)
    d = (b1 - b2) / 2; psi = np.hypot(k, d); bb = (b1 + b2) / 2
    P2 = k ** 2 / psi ** 2 * np.sin(psi * z) ** 2
    a1 = (np.cos(psi * z) - 1j * d / psi * np.sin(psi * z)) * np.exp(-1j * bb * z)
    a2 = -1j * k / psi * np.sin(psi * z) * np.exp(-1j * bb * z)
    ev = np.sort(np.linalg.eigvals(np.array([[b1, k], [k, b2]])).real)
    print(f"b1 {b1}, b2 {b2}, kappa {k}: max|P2 - formula| = {np.max(np.abs(np.abs(s.y[1])**2 - P2)):.1e}, "
          f"max|a1 - closed| = {np.max(np.abs(s.y[0] - a1)):.1e}, max|a2 - closed| = {np.max(np.abs(s.y[1] - a2)):.1e}; "
          f"supermode betas {ev} vs bbar -/+ psi {bb - psi:.6f}, {bb + psi:.6f}")
ne, no = 2.4573, 2.4368
k9 = np.pi * (ne - no) / LAM
print(f"kappa = pi (n_even - n_odd)/lambda = {k9:.5f} /um;  L_x = pi/(2 kappa) = {np.pi/(2*k9):.2f} um (book 37.8)")
print(f"3 dB coupler: kappa_field = sin(kappa (L + L_b)) = sin({k9:.5f} x 18.9) = {np.sin(k9*18.9):.4f} (1/sqrt 2 = {2**-0.5:.4f})")
Lx = LAM / (2 * (ne - no)); Lb = 2.5
cross = lambda L, lx=Lx: np.sin(np.pi * (L + Lb) / (2 * lx)) ** 2
print(f"Pitfall, bends forgotten: draw L = L_x/2 = {Lx/2:.2f} um, then L + L_b = {Lx/2+Lb:.2f} um: cross = {100*cross(Lx/2):.1f} %")
k2 = cross(Lx / 2)
t1, kk1, t2, kk2 = np.sqrt(.5), np.sqrt(.5), np.sqrt(1 - k2), np.sqrt(k2)
er = ((t1 * kk2 + kk1 * t2) / (t1 * kk2 - kk1 * t2)) ** 2
print(f"  an MZI with this coupler and a perfect one: ER_cross = {er:.0f} = {db(er):.1f} dB")
print(f"  bend share of the 3 dB coupling: L_b/(L + L_b) = {Lb/(Lx/2):.2f}")
for dg in (5, -5):
    lx = Lx * np.exp(8.75e-3 * dg)
    print(f"Answer: gap {dg:+d} nm -> L_x x {lx/Lx:.4f} ({100*(lx/Lx-1):+.2f} %), cross = {100*cross(Lx/2 - Lb, lx):.1f} %")
print(f"  slope of the split at 3 dB: dP/dlnLx = -pi/4 -> {np.pi/4:.3f} points per % of L_x")

# ================================================================================================ Chapter 10
head("Chapter 10: self-imaging")
nr, nc, W, sig = 2.85, 1.444, 6.0, 1
We = W + LAM / np.pi * (nc / nr) ** (2 * sig) / np.sqrt(nr ** 2 - nc ** 2)
Lpi = 4 * nr * We ** 2 / (3 * LAM)
print(f"W_e = {We:.4f} um, L_pi = {Lpi:.2f} um (book 6.052, 89.8)")
k0 = 2 * np.pi / LAM
nu = np.arange(19)
kx = (nu + 1) * np.pi / We
bex = np.sqrt((k0 * nr) ** 2 - kx ** 2)
bpar = k0 * nr - kx ** 2 / (2 * k0 * nr)
print("beta_0 - beta_nu: exact sqrt vs paraxial nu(nu+2)pi/(3 L_pi) (nu = 1, 4, 10, 18):",
      [f"{bex[0]-bex[i]:.4f}/{nu[i]*(nu[i]+2)*np.pi/(3*Lpi):.4f}" for i in (1, 4, 10, 18)])
print(f"paraxial vs formula identical: {np.allclose(bpar[0]-bpar, nu*(nu+2)*np.pi/(3*Lpi))}")
# images with ideal sine modes and quadratic phases
y = np.linspace(-We / 2, We / 2, 3001)
phi = np.array([np.sin((n + 1) * np.pi * (y + We / 2) / We) for n in nu])
nrm = np.trapezoid(phi[0] ** 2, y)


def prop(E0, z):
    c = np.array([np.trapezoid(E0 * p, y) / nrm for p in phi])
    return (c[:, None] * phi * np.exp(1j * nu[:, None] * (nu[:, None] + 2) * np.pi * z / (3 * Lpi))).sum(0)


def gauss(y0, w=0.6):
    return np.exp(-((y - y0) / w) ** 2)


E0 = gauss(0.85); Ep = prop(E0, 3 * Lpi)
E0p = (np.array([np.trapezoid(E0 * p, y) / nrm for p in phi])[:, None] * phi).sum(0)   # input projected on the modes
mir = E0p[::-1]
print(f"3 L_pi: field equals the mirrored input: {np.allclose(Ep, mir, atol=1e-9)};  6 L_pi direct: {np.allclose(prop(E0, 6*Lpi), E0p, atol=1e-9)}")
E2 = prop(E0, 1.5 * Lpi)
pred = 0.5 * (1 - 1j) * E0p + 0.5 * (1 + 1j) * mir
print(f"3 L_pi/2: field = (1-j)/2 direct + (1+j)/2 mirrored: {np.allclose(E2, pred, atol=1e-9)}; relative phase "
      f"{np.degrees(np.angle((1+1j)/(1-1j))):.0f} deg")
Ew = gauss(We / 6); Ewp = (np.array([np.trapezoid(Ew * p, y) / nrm for p in phi])[:, None] * phi).sum(0)
cw = np.array([np.trapezoid(Ew * p, y) / nrm for p in phi])
print(f"input at W_e/6: |c| of nu = 2, 5, 8, 11: {np.abs(cw[[2,5,8,11]]).round(12)} (not exactly 0: the walls cut the "
      f"Gaussian's tail);  image at L_pi mirrored to max|error| = {np.max(np.abs(prop(Ew, Lpi) - Ewp[::-1])):.1e} "
      f"(peak {np.max(np.abs(Ewp)):.2f})")
Ec = gauss(0.0); Ecp = (np.array([np.trapezoid(Ec * p, y) / nrm for p in phi])[:, None] * phi).sum(0)
print(f"centred input: single image at 3 L_pi/4: {np.allclose(prop(Ec, 0.75*Lpi), Ecp, atol=1e-9)}; 3 L_pi/8 = {3*Lpi/8:.2f} um")
print(f"Pitfall: combining 4 incoherent channels through a 2-level Y tree: {db(0.25):.2f} dB + 2 x 0.28 dB = "
      f"{db(0.25)-0.56:.1f} dB per channel (reference-link margin 5.9 dB)")

# ================================================================================================ Chapter 11
head("Chapter 11: MZI")


def C(k2):
    t, k = np.sqrt(1 - k2), np.sqrt(k2)
    return np.array([[t, -1j * k], [-1j * k, t]])


worst = 0
for _ in range(2000):
    k1s, k2s = rng.uniform(0, 1, 2); a1, a2 = rng.uniform(0.3, 1, 2); f1, f2 = rng.uniform(-7, 7, 2)
    b = C(k2s) @ np.diag([a1 * np.exp(-1j * f1), a2 * np.exp(-1j * f2)]) @ C(k1s) @ np.array([1, 0])
    t1, kk1, t2, kk2 = np.sqrt(1 - k1s), np.sqrt(k1s), np.sqrt(1 - k2s), np.sqrt(k2s); dp = f2 - f1
    Pb = (t1 * t2 * a1) ** 2 + (kk1 * kk2 * a2) ** 2 - 2 * t1 * t2 * kk1 * kk2 * a1 * a2 * np.cos(dp)
    Pc = (kk2 * t1 * a1) ** 2 + (kk1 * t2 * a2) ** 2 + 2 * t1 * t2 * kk1 * kk2 * a1 * a2 * np.cos(dp)
    worst = max(worst, abs(abs(b[0]) ** 2 - Pb), abs(abs(b[1]) ** 2 - Pc))
print(f"closed forms for P_bar, P_cross against the matrix product (2000 random cases): max error {worst:.1e}")
for k1s, k2s in ((0.5, 0.55), (0.5, 0.6)):
    t1, kk1, t2, kk2 = np.sqrt(1 - k1s), np.sqrt(k1s), np.sqrt(1 - k2s), np.sqrt(k2s)
    er = ((t1 * kk2 + kk1 * t2) / (t1 * kk2 - kk1 * t2)) ** 2
    print(f"  ER_cross {k1s}/{k2s}: {er:.0f} = {db(er):.1f} dB (book 26 / 20 dB)")
k1s = 0.3; k2s = 0.7
t1, kk1, t2, kk2 = np.sqrt(1 - k1s), np.sqrt(k1s), np.sqrt(1 - k2s), np.sqrt(k2s)
print(f"  bar null with kappa1^2 + kappa2^2 = 1 (0.3, 0.7): t1 t2 - k1 k2 = {t1*t2-kk1*kk2:.1e}")
for dB in (0.02, 0.2, 1.0):
    r = 10 ** (-dB / 20); er = ((1 + r) / (1 - r)) ** 2
    print(f"unequal arm loss {dB} dB (ideal couplers): ER = ((a1 + a2)/(a1 - a2))^2 = {er:.3g} = {db(er):.1f} dB")
print("  (0.02 dB = 100 um and 0.2 dB = 1 mm of extra arm at 2 dB/cm)")
# FSR with dispersion
NE, NG = 2.446, 4.18
ne_l = lambda l: NE - (NG - NE) * (l - LAM) / LAM
dL = 100.0
l = np.linspace(1.54, 1.56, 400001); dphi = 2 * np.pi * ne_l(l) * dL / l
pk = l[1:-1][(np.cos(dphi[1:-1]) > np.cos(dphi[:-2])) & (np.cos(dphi[1:-1]) > np.cos(dphi[2:]))]
i = np.argmin(np.abs(pk - LAM))
print(f"FSR from the phase, dL = 100 um: {1e3*(pk[i+1]-pk[i]):.3f} nm; lambda^2/(n_g dL) = {1e3*LAM**2/(NG*dL):.3f} nm; "
      f"with n_eff: {1e3*LAM**2/(NE*dL):.3f} nm")
h = 1e-6
dd = (2 * np.pi * ne_l(LAM + h) * dL / (LAM + h) - 2 * np.pi * ne_l(LAM - h) * dL / (LAM - h)) / (2 * h)
print(f"d(dphi)/dlambda numeric {dd:.2f} rad/um; -2 pi n_g dL/lambda^2 = {-2*np.pi*NG*dL/LAM**2:.2f}")
dLe = LAM ** 2 / (NE * 0.0064)
print(f"Pitfall: interleaver (FSR 6.4 nm) designed with n_eff: dL = {dLe:.1f} um instead of {LAM**2/(NG*0.0064):.1f} um; "
      f"its real FSR = {1e3*LAM**2/(NG*dLe):.2f} nm ({LAM**2/(NG*dLe)/0.0064:.3f} of the target)")
fsr_bad = 1e3 * LAM ** 2 / (NG * dLe)
print(f"  the neighbour 3.2 nm away, meant for the other port, keeps cos^2(pi x 3.2/{fsr_bad:.2f}) = "
      f"{100*np.cos(np.pi*3.2/fsr_bad)**2:.1f} % in this one (designed: {100*np.cos(np.pi*3.2/6.4)**2:.0f} %)")
# coupling angles and maximal flatness of the lattice of Figure 11.4
th = np.radians([45, 60, 75]); print(f"coupling angles 45/60/75 deg -> kappa^2 = sin^2 = {np.round(100*np.sin(th)**2, 1)} %")


def lattice(P, th, m=(1, 2)):
    v = C(np.sin(th[0]) ** 2) @ np.array([1, 0])
    for s in range(2):
        v = C(np.sin(th[s + 1]) ** 2) @ (np.array([np.exp(-1j * m[s] * P), 1]) * v)
    return np.abs(v) ** 2


for e in (0.04, 0.02, 0.01):
    print(f"  Phi = {e}: lattice 1 - P_upper = {1 - lattice(e, th)[0]:.3e}, P at pi+Phi = {lattice(np.pi + e, th)[0]:.3e}; "
          f"single MZI 1 - cos^2 = {np.sin(e/2)**2:.3e}")
e1, e2 = 0.02, 0.01
print(f"  slope exponent of 1 - P near the pass centre: {np.log((1-lattice(e1, th)[0])/(1-lattice(e2, th)[0]))/np.log(2):.2f} "
      f"(single MZI: 2.00); of P near the stop centre: {np.log(lattice(np.pi+e1, th)[0]/lattice(np.pi+e2, th)[0])/np.log(2):.2f}")
# Y-branch MZI
f = np.linspace(0, 2 * np.pi, 9)
Py = np.abs((np.exp(-1j * 0) + np.exp(-1j * f)) / 2) ** 2
print(f"Y-branch MZI: |(e^-j phi1 + e^-j phi2)/2|^2 = cos^2(dphi/2): {np.allclose(Py, np.cos(f/2)**2)}")
# phase error between balanced arms (Chapter 38 numbers) and the heater
for L, s in (("100 um", 0.09), ("1 mm", 0.29)):
    leak = np.sin(s / 2) ** 2; leak3 = np.sin(3 * s / 2) ** 2
    lim = 2 * np.arcsin(np.sqrt(1e-3)); frac = erf(lim / (s * np.sqrt(2)))
    print(f"balanced MZI, arms {L}, sigma {s} rad: leak at 1 sigma {db(leak):.1f} dB, at 3 sigma {db(leak3):.1f} dB; "
          f"30 dB needs |dphi| < {lim:.4f} rad: {100*frac:.0f} % of dies; heater for 3 sigma {3*s/np.pi*25.6:.1f} mW (P_pi 25.6)")

# ================================================================================================ Chapter 12
head("Chapter 12: rings")
worst = 0
for _ in range(500):
    a, t, ph = rng.uniform(0.5, 1), rng.uniform(0.0, 1), rng.uniform(-4, 4); k = np.sqrt(1 - t ** 2)
    # brute force: let the ring field circulate 4000 times
    ring = -1j * k; out = t + 0j
    for n in range(4000):
        ring = ring * a * np.exp(-1j * ph)
        out += -1j * k * ring
        ring = t * ring
    closed = (t - a * np.exp(-1j * ph)) / (1 - a * t * np.exp(-1j * ph))
    T = (a ** 2 - 2 * a * t * np.cos(ph) + t ** 2) / (1 - 2 * a * t * np.cos(ph) + (a * t) ** 2)
    worst = max(worst, abs(out - closed), abs(abs(closed) ** 2 - T))
print(f"all-pass: series of round trips = (t - a e^-jphi)/(1 - a t e^-jphi) and |.|^2 = T: max error {worst:.1e}")
worst = 0
for _ in range(500):
    a, t1, t2, ph = rng.uniform(0.5, 1), rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(-4, 4)
    k1, k2 = np.sqrt(1 - t1 ** 2), np.sqrt(1 - t2 ** 2)
    ring = -1j * k1; thr = t1 + 0j; drp = 0j
    for n in range(4000):
        half = ring * np.sqrt(a) * np.exp(-1j * ph / 2)
        drp += -1j * k2 * half
        ring = t2 * half * np.sqrt(a) * np.exp(-1j * ph / 2)
        thr += -1j * k1 * ring
        ring = t1 * ring
    den = 1 - 2 * t1 * t2 * a * np.cos(ph) + (t1 * t2 * a) ** 2
    Tt = (t2 ** 2 * a ** 2 - 2 * t1 * t2 * a * np.cos(ph) + t1 ** 2) / den
    Td = (1 - t1 ** 2) * (1 - t2 ** 2) * a / den
    worst = max(worst, abs(abs(thr) ** 2 - Tt), abs(abs(drp) ** 2 - Td))
print(f"add-drop: series = book formulas: max error {worst:.1e}")
R0 = 10.0; Lr = 2 * np.pi * R0
a0 = np.exp(-2.0 * 100 / 4.343 * Lr * 1e-6 / 2)


def k2ring(g, R=R0):
    dn = 0.0205 * np.exp(-8.75 * (g - 0.2)); lx = LAM / (2 * dn); leff = np.sqrt(2 * np.pi * R / 8.75)
    return np.sin(np.pi * leff / (2 * lx)) ** 2, leff, np.pi / (2 * lx)


for g in (0.2, 0.25, 0.3):
    k2, leff, kap = k2ring(g)
    print(f"gap {1000*g:.0f} nm: kappa_9 = {kap:.5f} /um, L_eff = {leff:.3f} um, kappa^2 = sin^2(kappa_9 L_eff) = {100*k2:.2f} %")
k2, _, _ = k2ring(0.25); t = np.sqrt(1 - k2)
print(f"a = {a0:.5f}, t(250 nm) = {t:.5f}")
alpha_swap = -2 * np.log(t) / (Lr * 1e-4); print(f"Pitfall: swap a and t at 250 nm: loss = {4.343*alpha_swap:.2f} dB/cm (true 2.0), "
                                                 f"kappa^2 = {100*(1-a0**2):.2f} % (true {100*k2:.2f} %)")
Tmin = (a0 - t) ** 2 / (1 - a0 * t) ** 2; print(f"  extinction both ways {-db(Tmin):.1f} dB")
Tmin2 = (t - a0) ** 2 / (1 - a0 * t) ** 2; print(f"  check symmetric: {-db(Tmin2):.1f} dB")
# FWHM for both readings identical (at product)
print(f"  Q_i read from the swapped pair: {2*np.pi*NG/(LAM*1e-6*alpha_swap*100):.3g} (true {2*np.pi*NG/(LAM*1e-6*2.0*100/4.343):.3g})")

# ================================================================================================ Chapter 13
head("Chapter 13: Bragg gratings and the Fabry-Perot cavity")
worst = 0
for _ in range(300):
    R1, R2, A, ph = rng.uniform(0, .99), rng.uniform(0, .99), rng.uniform(.3, 1), rng.uniform(-4, 4)
    rho = np.sqrt(R1 * R2) * A
    s = sum((rho * np.exp(-1j * ph)) ** m for m in range(5000)) * np.sqrt((1 - R1) * (1 - R2) * A)
    T = (1 - R1) * (1 - R2) * A / ((1 - rho) ** 2 + 4 * rho * np.sin(ph / 2) ** 2)
    worst = max(worst, abs(abs(s) ** 2 - T))
print(f"Airy: geometric series = closed form: max error {worst:.1e}")
for kL in (1.2, 3.0):
    # coupled-mode equations at the Bragg wavelength: A' = -j k B, B' = +j k A, B(L) = 0
    k = 1.0; L = kL
    M = np.array([[0, -1j * k], [1j * k, 0]])
    from scipy.linalg import expm
    T = expm(M * L)        # [A(L), B(L)] = T [A(0), B(0)]
    r = -T[1, 0] / T[1, 1]  # B(0)/A(0) with B(L) = 0
    print(f"kappa L = {kL}: |r|^2 from the CMT boundary problem {abs(r)**2:.5f}, tanh^2 = {np.tanh(kL)**2:.5f}; r = {r:.4f} (-j tanh = {-1j*np.tanh(kL):.4f})")
kap = 12.6e-3; Lg = 300 * 0.3168; Lp = np.tanh(kap * Lg) / (2 * kap); Leff = 100.3 + 2 * Lp
print(f"WE 13.3: L_p = {Lp:.1f} um, L_eff = {Leff:.1f} um, FSR = {1e3*LAM**2/(2*NG*Leff):.2f} nm; "
      f"Pitfall, spacer only: FSR = {1e3*LAM**2/(2*NG*100.3):.2f} nm ({LAM**2/(2*NG*100.3)/(LAM**2/(2*NG*Leff)):.2f} x)")
rho = np.tanh(kap * Lg) ** 2; F = np.pi / (2 * np.arcsin((1 - rho) / (2 * np.sqrt(rho))))
print(f"  FWHM with L_eff {1e6*LAM**2/(2*NG*Leff)/F:.0f} pm; with the spacer alone {1e6*LAM**2/(2*NG*100.3)/F:.0f} pm "
      f"(Q {LAM/(LAM**2/(2*NG*100.3)/F):.0f} vs {LAM/(LAM**2/(2*NG*Leff)/F):.0f})")
for kp in (12.6e-3, 140e-3):
    print(f"kappa {kp*1e3:.1f} /mm: stop band lambda^2 kappa/(pi n_g) = {1e3*LAM**2*kp/(np.pi*NG):.1f} nm; "
          f"kappa L = 3 needs {3/kp:.1f} um = {3/kp/0.3168:.0f} periods; kappa L = 1.2 needs {1.2/kp:.1f} um")

# ================================================================================================ Chapter 14
head("Chapter 14: ring demultiplexer heaters")
FSR, P2PI = 12.8, 51.2
tun = FSR / P2PI
for off in (-0.5, 0.5):                     # landing position relative to the channel (negative = blue)
    need = (-off) / tun if off < 0 else (FSR - off) / tun   # heaters only push red: a red ring goes round an FSR
    print(f"ring lands {abs(off)} nm {'blue' if off < 0 else 'red'} of its channel: heater {need:.1f} mW to reach it ({tun:.3f} nm/mW)")
print(f"design offset 2.0 nm blue (demux demo): {2.0/tun:.1f} mW at nominal; 74 pm/K drift: 10 K = {0.74:.2f} nm = {0.74/tun:.1f} mW")

# ================================================================================================ Chapter 15
head("Chapter 15: grating coupler")
ng, neff0, Lam = 3.5, 2.694, 0.607
nl = lambda l: neff0 - (ng - neff0) * (l - LAM) / LAM
th = lambda l: np.degrees(np.arcsin(nl(l) - l / Lam))
h = 1e-5
num = (np.radians(th(LAM + h)) - np.radians(th(LAM - h))) / (2 * h)
s = np.sin(np.radians(th(LAM)))
print(f"theta(1550) = {th(LAM):.2f} deg; dtheta/dlambda numeric {np.degrees(num)*1e-3:.4f} deg/nm, formula "
      f"{np.degrees(-(ng - s)/(LAM*np.cos(np.arcsin(s))))*1e-3:.4f} deg/nm")
from scipy.optimize import brentq
lm = brentq(lambda l: nl(l) + np.sin(np.radians(8)) - l / Lam, 1.4, 1.9)
print(f"Pitfall: fibre tilted the other way (-8 deg): peak moves to {1e3*lm:.0f} nm (+{1e3*(lm-LAM):.0f} nm)")
acc = lambda dth: np.exp(-(np.pi * 5.2 * np.radians(dth) / LAM) ** 2)
print(f"  acceptance at 1550 nm with a 16 deg error: {db(acc(16)):.1f} dB (2.6 deg -> {db(acc(2.6)):.2f} dB)")
print(f"  period for a backward-leaning 8 deg fibre: {1e3*LAM/(neff0 + np.sin(np.radians(8))):.0f} nm")

# ================================================================================================ Chapter 16
head("Chapter 16: angled facet with a straight fibre")
tair = np.arcsin(1.444 * np.sin(np.radians(8)))
for wspot in (3.0, 4.8):
    w = wspot / 2
    eta = np.exp(-(np.pi * w * tair / LAM) ** 2)
    print(f"spot {wspot} um, beam at {np.degrees(tair):.1f} deg in air, fibre on the axis: {db(eta):.2f} dB")

# ================================================================================================ Chapter 17
head("Chapter 17: Gaussian overlap and tolerances")
x = np.linspace(-40, 40, 8001)
for w1, w2, d, tdeg, n in ((5.2, 4.6, 2.0, 0.0, 1.0), (5.2, 4.6, 0.0, 1.5, 1.0), (1.25, 1.25, 0.3, 4.0, 1.0), (3.0, 2.0, 1.0, 2.0, 1.444)):
    tt = np.radians(tdeg); kk = 2 * np.pi * n / LAM
    E1 = np.exp(-x ** 2 / w1 ** 2); E2 = np.exp(-(x - d) ** 2 / w2 ** 2) * np.exp(-1j * kk * tt * x)
    E1y = np.exp(-x ** 2 / w1 ** 2); E2y = np.exp(-x ** 2 / w2 ** 2)
    ov = lambda A, B: abs(np.trapezoid(A * np.conj(B), x)) ** 2 / (np.trapezoid(abs(A) ** 2, x) * np.trapezoid(abs(B) ** 2, x))
    num = ov(E1, E2) * ov(E1y, E2y)
    s2 = w1 ** 2 + w2 ** 2
    form = (2 * w1 * w2 / s2) ** 2 * np.exp(-2 * d ** 2 / s2) * np.exp(-2 * np.pi ** 2 * n ** 2 * tt ** 2 / LAM ** 2 * w1 ** 2 * w2 ** 2 / s2)
    print(f"w {w1}/{w2}, d {d}, tilt {tdeg} deg, n {n}: overlap integral {num:.6f}, key equation {form:.6f} {ok(abs(num-form)<1e-6)}")
c = 0.1 * np.log(10) / 2; print(f"1 dB offset: d^2 = {c:.4f} (w1^2 + w2^2)  (book 0.115)")
print(f"equal waists W: d_1dB = {np.sqrt(2*c):.3f} W, theta_1dB = {np.sqrt(0.1*np.log(10))/np.pi:.4f} lambda/W, "
      f"g_1dB = {2*np.sqrt(10**0.1-1):.4f} pi W^2/lambda (book 0.48, 0.153, 1.02)")
print(f"WE 17.1: d_1dB = {np.sqrt(c*2*(5.2**2+4.6**2)/2):.2f} um (GC), {np.sqrt(c*2*(2*1.25**2)/2):.2f} um (lensed)")
tpol = np.degrees(np.arcsin(1.444 * np.sin(np.radians(8))))
print(f"Pitfall: array polished at 8 deg launches at {tpol:.2f} deg in air; error {tpol-8:.2f} deg; peak moves "
      f"{(tpol-8)/0.1255:.0f} nm to the blue; loss at 1550 nm {db(acc(tpol-8)):.2f} dB")
print(f"  polish angle for 8 deg in air: {np.degrees(np.arcsin(np.sin(np.radians(8))/1.444)):.2f} deg")
