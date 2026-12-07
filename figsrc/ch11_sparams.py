"""Numbers and figures for Chapter 12's S-parameter sections (11.7-11.11). Pure NumPy/Matplotlib.
Run from the worktree root: python -I -X utf8 figsrc/ch11_sparams.py   (set FIGPREVIEW=<folder> for PNG previews)

Writes assets/figs/ch11_sdefs.svg (Figure 12.1), ch11_txrx.svg (Figure 12.2) and ch11_rf.svg (Figure 12.3), and prints
every number the text quotes. Conventions: a guided wave goes as e^{-j beta z}; waves a (incident) and b (outgoing)
are normalised so that |a|^2 and |b|^2 are powers; S is referred to stated reference planes.

Book numbers used (not changed here):
  - Table 42.1, one lane: laser +10 dBm in the waveguide; ring modulator -3.0 dB; other rings and routing -0.8 dB;
    grating couplers -3.0 dB each; 2 km fibre -0.4 dB; two connectors -1.0 dB; demux ring and routing -1.5 dB.
  - Chapter 16: grating-coupler back-reflection -15 to -20 dB; strip n_g 4.18; 2 dB/cm strip loss (Chapters 11, 15).
  - Chapter 26 / Figure 26.5: coherence collapse from about -40 to -30 dB of feedback (DFB); 2.1 MHz example linewidth.
  - Chapter 21, Worked Example 21.1: 3 mm Si TW MZM, n_RF 3.6, n_g 3.9, RF-loss-limited to about 30 GHz, 50 ohm.
  - Chapter 22, Worked Example 22.1: Ge PD 22 fF, 70 ohm (50 ohm load + 20 ohm series), f_RC 102 GHz, f_t 54 GHz,
    about 48 GHz together, 0.93 A/W.
Assumptions made here (stated in the text): SMF n_g 1.468; connectors reflect -50 dB (UPC); loaded electrode Z0 = 40 ohm;
electrode loss alpha0 * sqrt(f) chosen to give Chapter 21's 30 GHz; driver return loss 10 dB; bond wire 0.2 nH.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from geomstyle import *
from scipy.optimize import brentq

C = 2.99792458e8
LAM = 1.55e-6
NG_SI, NEFF_SI, NG_SMF = 4.18, 2.446, 1.468
DB = lambda x: 10 * np.log10(x)


def db20(x):
    return 20 * np.log10(np.abs(x))


# ------------------------------------------------------------------------------------------------ helpers
def star(A, B):
    """Redheffer star product of two 2-ports given as 2x2 S-matrices [[S11, S12], [S21, S22]]."""
    d = 1 - A[1, 1] * B[0, 0]
    S11 = A[0, 0] + A[0, 1] * B[0, 0] * A[1, 0] / d
    S12 = A[0, 1] * B[0, 1] / d
    S21 = A[1, 0] * B[1, 0] / d
    S22 = B[1, 1] + B[1, 0] * A[1, 1] * B[0, 1] / d
    return np.array([[S11, S12], [S21, S22]])


def s2t(S):
    """Wave-cascading matrix: [a1; b1] = T [b2; a2]."""
    S11, S12, S21, S22 = S[0, 0], S[0, 1], S[1, 0], S[1, 1]
    return np.array([[1, -S22], [S11, S21 * S12 - S11 * S22]]) / S21


def t2s(T):
    T11, T12, T21, T22 = T[0, 0], T[0, 1], T[1, 0], T[1, 1]
    return np.array([[T21 / T11, T22 - T21 * T12 / T11], [1 / T11, -T12 / T11]])


def sblock(s21_db, s11_db, ph=0.0):
    """A symmetric reciprocal 2-port with |S21|, |S11| given in dB (S11 = S22 real, S21 = S12)."""
    t = 10 ** (s21_db / 20) * np.exp(-1j * ph); r = 10 ** (s11_db / 20)
    return np.array([[r, t], [t, r]], complex)


def gap(length, ng, loss_db=0.0, nu=0.0):
    """Matched delay line: phase 2 pi nu ng L / c (nu = frequency offset; only the offset matters for ripple)."""
    g = 10 ** (-loss_db / 20) * np.exp(-1j * 2 * np.pi * nu * ng * length / C)
    return np.array([[0, g], [g, 0]], complex)


def line_s(Z0, Zref, gammaL):
    """S-matrix of a uniform line of impedance Z0 and propagation gamma*L, referred to Zref at both ports."""
    G = (Z0 - Zref) / (Z0 + Zref); P = np.exp(-gammaL)
    den = 1 - G ** 2 * P ** 2
    return G * (1 - P ** 2) / den, P * (1 - G ** 2) / den


# ------------------------------------------------------------------------------------------------ numbers
def numbers():
    out = {}
    print("=== 11.7 basics ===")
    n1, n2 = 3.476, 1.0
    r = (n1 - n2) / (n1 + n2); t12 = 2 * n1 / (n1 + n2); t21 = 2 * n2 / (n1 + n2); s21 = 2 * np.sqrt(n1 * n2) / (n1 + n2)
    print(f"Si/air facet: field r {r:.3f} (R {r*r:.3f}, RL {-db20(r):.2f} dB); field t Si->air {t12:.3f}, air->Si {t21:.3f};"
          f" S21 = S12 = {s21:.3f} (|S21|^2 {s21**2:.3f}, IL {-db20(s21):.2f} dB); |S11|^2+|S21|^2 = {r*r+s21*s21:.4f}")
    for rl in (10, 15, 20, 30):
        g = 10 ** (-rl / 20)
        print(f"  return loss {rl} dB: |S11| {g:.3f}, reflected {100*g*g:.2f} %, mismatch loss {-DB(1-g*g):.3f} dB")
    G40 = (40 - 50) / 90
    print(f"40 ohm line in a 50 ohm system: Gamma {G40:.3f}, RL {-db20(G40):.1f} dB, mismatch loss {-DB(1-G40**2):.3f} dB")
    beta = 2 * np.pi * NEFF_SI / 1.55        # rad/um
    print(f"reference plane: Si strip beta = {beta:.3f} rad/um -> S21 phase {beta:.2f} rad and S11 {2*beta:.2f} rad per um;"
          f" S11 repeats every {1.55/(2*NEFF_SI)*1000:.0f} nm")
    print(f"  thermal: 1 mm of strip, dn_eff/dT 2.0e-4: S21 phase moves {2*np.pi*2.0e-4*1000/1.55:.2f} rad/K")
    print(f"  RF: 1 mm of line with n 3.6 at 25 GHz: {2*np.pi*25e9*3.6*1e-3/C:.2f} rad = {np.degrees(2*np.pi*25e9*3.6*1e-3/C):.0f} deg")

    print("=== 11.8 constraints ===")
    print(f"Y-branch backwards: half the power, {-DB(0.5):.2f} dB")
    # 2-port lossless: |S12| = |S21| forced; quadrature for symmetric
    t = 0.8; rr = np.sqrt(1 - t * t)
    S = np.array([[rr, -1j * t], [-1j * t, rr]])
    print("symmetric lossless 2-port with |S21| 0.8: S^H S - I max", np.abs(S.conj().T @ S - np.eye(2)).max())

    print("=== 11.9 cascading ===")
    for s11 in (-15, -20, -10):
        rho = 10 ** (2 * s11 / 20)
        print(f"  two facing reflectors {s11} dB, lossless gap: rho {rho:.4f}; ripple p-p {db20((1+rho)/(1-rho)):.3f} dB;"
              f" error of adding dB at one wavelength +{-db20(1-rho):.3f} / -{db20(1+rho):.3f} dB; mean {DB(1/(1-rho**2)):.4f} dB")
    # check star product = T-matrix product
    A = sblock(-3, -15); g = gap(5e-3, NG_SI, 1.0, 3e9); B = sblock(-3, -15)
    S1 = star(star(A, g), B); S2 = t2s(s2t(A) @ s2t(g) @ s2t(B))
    print("  star vs T-matrix max difference", np.abs(S1 - S2).max())

    print("=== 11.10 reference-link worked example ===")
    rows = [("ring modulator", -3.0, None), ("other rings, routing", -0.8, None), ("TX grating coupler", -3.0, -15),
            ("connector", -0.5, -50), ("2 km fibre", -0.4, None), ("connector", -0.5, -50), ("RX grating coupler", -3.0, -15),
            ("demux ring, routing", -1.5, None)]
    s21 = sum(r[1] for r in rows)
    print(f"S21 total {s21:.1f} dB -> {10 + s21:.1f} dBm received")
    acc, refl = 0.0, []
    for name, il, rl in rows:
        if rl is not None:
            refl.append((name, rl + 2 * acc)); print(f"  {name}: S11 {rl} dB, after {acc:.1f} dB each way -> {rl + 2*acc:.1f} dB at the laser")
        acc += il
    tot = DB(sum(10 ** (x / 10) for _, x in refl))
    print(f"  total (powers added) {tot:.1f} dB; worst case (fields in phase) {db20(sum(10**(x/20) for _, x in refl)):.1f} dB")
    out["refl"] = refl; out["refl_tot"] = tot
    # coupler needed with no isolator, for -40 / -35 / -30 dB total
    for target in (-40, -35, -30):
        f = lambda gc: DB(10 ** ((gc - 7.6) / 10) + 10 ** ((gc - 16.4) / 10) + 10 ** ((-50 - 13.6) / 10) + 10 ** ((-50 - 15.4) / 10)) - target
        gc = brentq(f, -80, -5)
        print(f"  both couplers must reflect below {gc:.1f} dB for {target} dB at the laser")
    for iso in (20, 25, 30):
        print(f"  with a {iso} dB isolator: {tot - iso:.1f} dB")
    # ripple between the two couplers
    lw = 2.1e6; tau_c = 1 / (np.pi * lw)
    cases = [("2 m fibre + 2 connectors", 2.0, NG_SMF, 2 * 1.0), ("2 km fibre + 2 connectors", 2000.0, NG_SMF, 2 * 1.4),
             ("5 mm strip at 2 dB/cm", 5e-3, NG_SI, 2 * 1.0)]
    out["ripple"] = {}
    for name, L, ng, rt in cases:
        rho = 10 ** ((-15 - 15 - rt) / 20)
        tau = 2 * ng * L / C; vis = np.exp(-np.pi * lw * tau)
        pp = db20((1 + rho) / (1 - rho)); ppv = db20((1 + rho * vis) / (1 - rho * vis))
        dlam = LAM ** 2 / (2 * ng * L); df = C / (2 * ng * L)
        print(f"  {name}: rho {rho:.4f} ({DB(rho**2):.1f} dB echo); ripple p-p {pp:.2f} dB (with {lw/1e6:.1f} MHz line: {ppv:.2f} dB);"
              f" period {dlam*1e12:.4g} pm = {df/1e6:.4g} MHz; round trip {tau*1e9:.4g} ns (coherence time {tau_c*1e9:.0f} ns), visibility {vis:.3f}")
        out["ripple"][name] = (rho, pp, dlam, df, tau, vis)
    print(f"  coherence length in fibre for {lw/1e6} MHz: {C*tau_c/NG_SMF:.1f} m (one way: {C*tau_c/NG_SMF/2:.1f} m of spacing)")
    print(f"  5 mm echo delay in bits at 50 Gb/s: {2*NG_SI*5e-3/C/20e-12:.1f}")
    print(f"  DFB drift 0.1 nm/K: one 2 m fringe per {0.409e-3/0.1*1000:.1f} mK")

    print("=== 11.10 OVNA / OFDR ===")
    for span_nm in (40, 100):
        B = C / LAM ** 2 * span_nm * 1e-9
        print(f"  sweep {span_nm} nm = {B/1e12:.2f} THz: resolution {C/(2*NG_SI*B)*1e6:.1f} um on chip, {C/(2*NG_SMF*B)*1e6:.1f} um in fibre")
    for step_pm in (0.1, 1.0):
        dnu = C / LAM ** 2 * step_pm * 1e-12
        print(f"  step {step_pm} pm = {dnu/1e6:.1f} MHz: range {C/(2*NG_SMF*dnu):.2f} m in fibre, {C/(2*NG_SI*dnu)*1e3:.0f} mm on chip")

    print("=== 11.11 RF ===")
    L, nrf, ng = 3e-3, 3.6, 3.9
    def eo(f, Z0=50.0, a0=None, Zs=50.0, Zt=50.0):
        """normalised EO response of a TW MZM: average over the light's transit of the drive voltage it sees."""
        f = np.atleast_1d(f).astype(float)
        a = a0 * np.sqrt(f / 1e9) * 100 / 8.686           # Np/m from dB/(cm sqrt(GHz))
        b = 2 * np.pi * f * nrf / C; gam = a + 1j * b
        Gs, Gt = (Zs - Z0) / (Zs + Z0), (Zt - Z0) / (Zt + Z0)
        Vp = Z0 / (Z0 + Zs) / (1 - Gs * Gt * np.exp(-2 * gam * L))
        Vm = Vp * Gt * np.exp(-2 * gam * L)
        ko = 2 * np.pi * f * ng / C                          # light moves with the forward wave
        def avg(k):                                          # (1/L) int_0^L e^{k z} dz
            with np.errstate(invalid="ignore", divide="ignore"):
                v = np.where(np.abs(k) * L < 1e-9, 1.0 + 0j, (np.exp(k * L) - 1) / (k * L))
            return v
        Veff = Vp * avg(-gam + 1j * ko) + Vm * avg(gam + 1j * ko)
        V0 = Zt / (Zs + Zt)
        return Veff / V0
    def f3(Z0, a0, Zt=50.0):
        return brentq(lambda f: db20(eo(f, Z0, a0, 50.0, Zt))[0] + 3, 1e9, 200e9)
    # velocity-matched, matched line: (1 - e^-x)/x = 1/sqrt2
    x = brentq(lambda x: (1 - np.exp(-x)) / x - 1 / np.sqrt(2), 0.1, 3)
    a0 = x * 8.686 / (L * 100) / np.sqrt(30)
    print(f"velocity-matched lossy line: 3 dB (electrical) when alpha L = {x:.3f} Np = {x*8.686:.2f} dB;"
          f" 30 GHz at 3 mm needs {x*8.686/0.3:.1f} dB/cm at 30 GHz, alpha0 = {a0:.2f} dB/(cm sqrt GHz)")
    out["a0"] = a0
    print(f"  with n_RF 3.6 vs n_g 3.9, matched 50 ohm: f3dB {f3(50, a0)/1e9:.1f} GHz; velocity mismatch alone (lossless) "
          f"{brentq(lambda f: db20(eo(f, 50, 1e-9))[0] + 3, 1e9, 400e9)/1e9:.0f} GHz")
    print(f"  40 ohm line, 50 ohm source and termination: f3dB {f3(40, a0)/1e9:.1f} GHz; 40 ohm termination: {f3(40, a0, 40.0)/1e9:.1f} GHz")
    # electrode S-parameters, 40 and 50 ohm
    fr = np.linspace(0.05e9, 67e9, 4000)
    for Z0 in (50, 40):
        gl = (a0 * np.sqrt(fr / 1e9) * 100 / 8.686 + 1j * 2 * np.pi * fr * nrf / C) * L
        s11, s21 = line_s(Z0, 50, gl)
        i25, i30 = np.argmin(abs(fr - 25e9)), np.argmin(abs(fr - 30e9))
        print(f"  electrode Z0 {Z0}: S21 {db20(s21[i25]):.2f} dB at 25 GHz, {db20(s21[i30]):.2f} at 30 GHz, {db20(s21[-1]):.2f} at 67;"
              f" max |S11| {db20(s11).max():.1f} dB (lossless bound {db20(2*abs((Z0-50)/(Z0+50))/(1+((Z0-50)/(Z0+50))**2)) if Z0 != 50 else -np.inf:.1f})")
    print(f"  S11 ripple period c/(2 n L) = {C/(2*nrf*L)/1e9:.2f} GHz; first peak {C/(4*nrf*L)/1e9:.2f} GHz")
    print(f"  electrode loss at 30 GHz over 3 mm: {a0*np.sqrt(30)*0.3:.2f} dB; at 25 GHz {a0*np.sqrt(25)*0.3:.2f} dB")
    # photodiode
    Cpd, Rs, RL = 22e-15, 20.0, 50.0
    for f in (1e9, 25e9, 48e9):
        Z = Rs + 1 / (1j * 2 * np.pi * f * Cpd); s22 = (Z - RL) / (Z + RL)
        print(f"  PD S22 at {f/1e9:.0f} GHz: Z = {Z.real:.0f} {Z.imag:+.0f}j ohm, |S22| {abs(s22):.3f} ({db20(s22):.2f} dB), angle {np.degrees(np.angle(s22)):.0f} deg")
    frc = 1 / (2 * np.pi * (Rs + RL) * Cpd)
    tau = 0.443 / 54e9         # uniform-generation transit response (1 - e^{-jwt})/(jwt) falls 3 dB at 0.443/tau
    def oe(f):
        w = 2 * np.pi * f
        ht = (1 - np.exp(-1j * w * tau)) / (1j * w * tau)
        return ht / (1 + 1j * f / frc)
    fpd = brentq(lambda f: db20(oe(f)) + 3, 1e9, 200e9)
    print(f"  PD f_RC {frc/1e9:.1f} GHz; transit 54 GHz; product of the two responses 3 dB at {fpd/1e9:.1f} GHz "
          f"(rule 1/f^2 sum: {1/np.sqrt(1/54e9**2+1/frc**2)/1e9:.1f}); 20log(0.93 A/W) = {db20(0.93):.2f} dB re 1 A/W")
    # eye closure from driver / bond wire / electrode reflections
    Gd = 10 ** (-10 / 20)
    f = 25e9; Lw = 0.2e-9; XL = 2 * np.pi * f * Lw
    gw = abs(1j * XL / (100 + 1j * XL))
    # load seen through the bond wire: 40 ohm electrode (3 mm, terminated in 50 ohm) in series with the wire
    gl = (a0 * np.sqrt(f / 1e9) * 100 / 8.686 + 1j * 2 * np.pi * f * nrf / C) * L
    Gt = (50 - 40) / 90; Zin = 40 * (1 + Gt * np.exp(-2 * gl)) / (1 - Gt * np.exp(-2 * gl))
    Gload = abs((Zin + 1j * XL - 50) / (Zin + 1j * XL + 50))
    rho = Gd * Gload
    tdel = 2 * (2.2 * 2e-3 + 1.0 * 0.3e-3) / C
    closure = sum(rho ** k for k in range(1, 20))
    print(f"  driver RL 10 dB: |G| {Gd:.3f}; bond wire 0.2 nH alone at 25 GHz: X {XL:.1f} ohm, |S11| {gw:.3f} ({db20(gw):.1f} dB);"
          f" electrode input Zin {Zin.real:.1f}{Zin.imag:+.1f}j; wire + electrode |G| {Gload:.3f} ({db20(Gload):.1f} dB)")
    print(f"  echo {rho:.3f} ({db20(rho):.1f} dB) after {tdel*1e12:.1f} ps = {tdel/20e-12:.2f} UI at 50 Gb/s;"
          f" worst-case eye closure sum rho^k = {100*closure:.1f} % -> {DB(1/(1-closure)):.2f} dB optical")
    out.update(dict(L=L, nrf=nrf, ng=ng, eo=eo, oe=oe, frc=frc))
    return out


# ------------------------------------------------------------------------------------------------ Figure 12.1
def fig_defs():
    fig = plt.figure(figsize=(6.3, 2.75))
    # (a) a two-port with waves and reference planes
    ax = fig.add_axes([0.0, 0.0, 0.40, 1.0]); frameless(ax, (0, 10), (0, 8), equal=False)
    block(ax, 5, 4.6, 2.6, 2.2, "S", fs=11, fc="#F3F6FB", bold=True)
    for x in (2.6, 7.4):
        ax.plot([x, x], [2.6, 6.6], color=MUTED, lw=0.8, ls=(0, (3, 2)))
    ax.plot([0.6, 3.7], [4.6, 4.6], color=MAT["si"], lw=3.0, solid_capstyle="butt", zorder=1)
    ax.plot([6.3, 9.4], [4.6, 4.6], color=MAT["si"], lw=3.0, solid_capstyle="butt", zorder=1)
    arrow(ax, (0.9, 5.25), (2.4, 5.25), col=OPT, lw=1.1); label(ax, 1.65, 5.75, r"$a_1$", col=OPT, fs=8.5)
    arrow(ax, (2.4, 3.95), (0.9, 3.95), col=BLUE, lw=1.1); label(ax, 1.65, 3.4, r"$b_1$", col=BLUE, fs=8.5)
    arrow(ax, (9.1, 3.95), (7.6, 3.95), col=OPT, lw=1.1); label(ax, 8.35, 3.4, r"$a_2$", col=OPT, fs=8.5)
    arrow(ax, (7.6, 5.25), (9.1, 5.25), col=BLUE, lw=1.1); label(ax, 8.35, 5.75, r"$b_2$", col=BLUE, fs=8.5)
    label(ax, 2.6, 7.0, "port 1\nplane", fs=FS_SMALL, col=MUTED); label(ax, 7.4, 7.0, "port 2\nplane", fs=FS_SMALL, col=MUTED)
    label(ax, 5, 1.55, r"$b_1 = S_{11}a_1 + S_{12}a_2$" + "\n" + r"$b_2 = S_{21}a_1 + S_{22}a_2$", fs=7.6)
    label(ax, 5, 0.25, "red: incident, blue: outgoing", fs=5.8, col=MUTED, italic=True)
    panel(ax, "a", 0.0, 1.0)
    # (b) the 2 x 2 coupler as a four-port
    ax = fig.add_axes([0.40, 0.0, 0.32, 1.0]); frameless(ax, (0, 10), (0, 8), equal=False)
    for s in (1, -1):
        y0 = 4.6 + s * 1.9; yc = 4.6 + s * 0.35
        xs = np.linspace(0, 1, 40); bend = (1 - np.cos(np.pi * xs)) / 2
        ax.plot(np.r_[0.8, 2.0], [y0, y0], color=MAT["si"], lw=2.4, solid_capstyle="butt")
        ax.plot(2.0 + 1.8 * xs, y0 + (yc - y0) * bend, color=MAT["si"], lw=2.4)
        ax.plot([3.8, 6.2], [yc, yc], color=MAT["si"], lw=2.4, solid_capstyle="butt")
        ax.plot(6.2 + 1.8 * xs, yc + (y0 - yc) * bend, color=MAT["si"], lw=2.4)
        ax.plot([8.0, 9.2], [y0, y0], color=MAT["si"], lw=2.4, solid_capstyle="butt")
    label(ax, 0.5, 6.5, "1", fs=8); label(ax, 0.5, 2.7, "2", fs=8); label(ax, 9.5, 6.5, "3", fs=8); label(ax, 9.5, 2.7, "4", fs=8)
    label(ax, 5.0, 7.35, r"$S_{31} = t$ (bar)", fs=FS_SMALL); label(ax, 5.0, 1.85, r"$S_{41} = -j\kappa$ (cross)", fs=FS_SMALL)
    label(ax, 5.0, 0.95, r"$b_3 = t\,a_1 - j\kappa\,a_2$" + "\n" + r"$b_4 = -j\kappa\,a_1 + t\,a_2$", fs=7.0)
    panel(ax, "b", 0.0, 1.0)
    # (c) the Y-branch as a three-port and its radiation
    ax = fig.add_axes([0.72, 0.0, 0.28, 1.0]); frameless(ax, (0, 10), (0, 8), equal=False)
    ax.plot([0.6, 3.0], [4.6, 4.6], color=MAT["si"], lw=2.4, solid_capstyle="butt")
    ax.add_patch(Polygon([(3.0, 4.45), (5.0, 4.15), (5.0, 5.05), (3.0, 4.75)], closed=True, fc=MAT["si"], ec="none"))
    xs = np.linspace(0, 1, 40); bend = (1 - np.cos(np.pi * xs)) / 2
    for s in (1, -1):
        ax.plot(5.0 + 2.8 * xs, 4.6 + s * (0.3 + 1.6 * bend), color=MAT["si"], lw=2.4)
        ax.plot([7.8, 9.4], [4.6 + s * 1.9] * 2, color=MAT["si"], lw=2.4, solid_capstyle="butt")
    label(ax, 0.35, 4.6, "1", fs=8); label(ax, 9.7, 6.5, "2", fs=8); label(ax, 9.7, 2.7, "3", fs=8)
    arrow(ax, (9.3, 7.05), (7.6, 7.05), col=OPT, lw=1.1); label(ax, 8.5, 7.5, "1 W in", fs=FS_SMALL, col=OPT)
    arrow(ax, (2.6, 5.15), (0.8, 5.15), col=OPT, lw=1.1); label(ax, 1.7, 5.65, "0.5 W", fs=FS_SMALL, col=OPT)
    tt = np.linspace(0, 1, 60)
    ax.plot(4.0 - 1.6 * tt, 3.9 - 1.9 * tt + 0.18 * np.sin(2 * np.pi * 4 * tt), color=OPT, lw=0.9)
    arrow(ax, (2.55, 2.07), (2.35, 1.95), col=OPT, lw=0.9, ms=6)
    label(ax, 3.6, 1.35, "0.5 W radiated\n(odd mode)", fs=FS_SMALL, col=OPT)
    label(ax, 5.0, 0.25, r"$S_{12} = S_{13} = 1/\sqrt{2}$", fs=6.6)
    panel(ax, "c", 0.0, 1.0)
    save(fig, "ch11_sdefs")


# ------------------------------------------------------------------------------------------------ Figure 12.2
def fig_txrx(nb):
    fig = plt.figure(figsize=(6.3, 4.5))
    # (a) block diagram
    ax = fig.add_axes([0.0, 0.55, 1.0, 0.45]); frameless(ax, (0, 100), (0, 30), equal=False)
    items = [("DFB\nlaser", 4.5, None, None, "#FFFFFF"), ("ring mod.\n+ routing", 17, "−3.8", None, "#F3F6FB"),
             ("TX\ngrating", 30, "−3.0", "−15", "#E8EEF7"), ("connector", 42, "−0.5", "−50", "#F3F6FB"),
             ("2 km\nSMF", 54, "−0.4", None, "#FFFFFF"), ("connector", 66, "−0.5", "−50", "#F3F6FB"),
             ("RX\ngrating", 78, "−3.0", "−15", "#E8EEF7"), ("demux\n+ PD", 92, "−1.5", None, "#F3F6FB")]
    yb = 15
    for name, x, s21, s11, fc in items:
        w = 8.6 if "SMF" not in name else 7.4
        block(ax, x, yb, w, 6.4, name, fs=6.2, fc=fc)
    for (n0, x0, *_), (n1, x1, *_) in zip(items[:-1], items[1:]):
        wire(ax, [(x0 + 4.4, yb), (x1 - 4.4, yb)], col=OPT, lw=0.9, ms=6)
    label(ax, 0.3, 25.0, r"$S_{21}$ (dB)", fs=FS_SMALL, ha="left"); label(ax, 0.3, 21.6, r"$S_{11}$ (dB)", fs=FS_SMALL, ha="left")
    for name, x, s21, s11, fc in items:
        if s21: label(ax, x, 25.0, s21, fs=FS_SMALL)
        if s11: label(ax, x, 21.6, s11, fs=FS_SMALL, col=BLUE)
    # reflections back to the laser
    refl = nb["refl"]
    xs = {"TX grating coupler": 30, "RX grating coupler": 78}
    for (name, lev), yy in zip([r for r in refl if "grating" in r[0]], (7.6, 3.6)):
        x = xs[name]
        wire(ax, [(x, yb - 3.4), (x, yy), (6.0, yy), (6.0, yb - 3.4)], col=BLUE, lw=0.8, ms=5)
        label(ax, x - 1.0, yy + 1.15, f"{lev:.1f} dB at the laser".replace("-", "−"), fs=5.9, col=BLUE, ha="right")
    label(ax, 100, 0.6, f"one lane of Table 42.1: $S_{{21}}$ = −12.7 dB, +10 → −2.7 dBm", fs=FS_SMALL, ha="right", col=MUTED)
    panel(ax, "a", 0.0, 1.0)
    # (b) ripple: 5 mm on chip and 2 m of fibre, two couplers at -15 dB with 2 dB of round-trip loss between them
    def ripple(L, ng, rt_db, nu):
        A, B = sblock(-3, -15), sblock(-3, -15)
        s = np.array([abs(star(star(A, gap(L, ng, rt_db / 2, v)), B)[1, 0]) for v in nu])
        return db20(s) - (-6 - rt_db / 2)
    ax1 = fig.add_axes([0.07, 0.09, 0.25, 0.34]); ax2 = fig.add_axes([0.38, 0.09, 0.25, 0.34])
    for a, (L, ng, nm, span, unit, scale) in zip((ax1, ax2), ((5e-3, NG_SI, "5 mm strip, 2 dB/cm", 200, "pm", 1e12),
                                                              (2.0, NG_SMF, "2 m fibre, 2 connectors", 2.0, "pm", 1e12))):
        dl = np.linspace(-span / 2, span / 2, 1601) / scale       # m
        nu = -C / LAM ** 2 * dl
        a.plot(dl * scale, ripple(L, ng, 2.0, nu), color=C1, lw=1.2)
        a.set_xlim(-span / 2, span / 2); a.set_ylim(-0.32, 0.5)
        rho, pp, dlam, df, tau, vis = nb["ripple"]["5 mm strip at 2 dB/cm" if ng == NG_SI else "2 m fibre + 2 connectors"]
        a.text(0.5, 0.97, f"{nm}\nperiod {dlam*1e12:.3g} pm", transform=a.transAxes, ha="center", va="top", fontsize=6.4, color=INK,
               bbox=dict(boxstyle="square,pad=0.15", fc="white", ec="none"))
        finish(a, f"Wavelength − 1550 nm ({unit})", r"$S_{21}$ − mean (dB)" if a is ax1 else None)
    ax1.text(0.02, 0.04, f"{nb['ripple']['5 mm strip at 2 dB/cm'][1]:.2f} dB peak to trough", transform=ax1.transAxes, fontsize=6.2, color=MUTED)
    tag(ax1, "b")
    # (c) feedback at the laser
    ax3 = fig.add_axes([0.72, 0.09, 0.27, 0.34])
    names = ["TX grating", "RX grating", "connector 1", "connector 2", "sum"]
    vals = [r[1] for r in refl if "TX" in r[0]] + [r[1] for r in refl if "RX" in r[0]] + [r[1] for r in refl if r[0] == "connector"] + [nb["refl_tot"]]
    vals = [vals[0], vals[1], vals[2], vals[3], vals[4]]
    y = np.arange(len(names))[::-1]
    ax3.axvspan(-40, -30, color=RED, alpha=0.12, lw=0)
    ax3.text(-35, 4.75, "DFB limit", ha="center", va="center", fontsize=6.0, color=RED)
    ax3.barh(y, [v + 70 for v in vals], left=-70, height=0.55, color=[C1, C1, MUTED, MUTED, INK])
    for yy, v in zip(y, vals):
        ax3.text(v + 1.0, yy, f"{v:.1f}".replace("-", "−"), va="center", fontsize=6.2, color=INK)
    ax3.set_yticks(y); ax3.set_yticklabels(names, fontsize=6.6); ax3.set_xlim(-70, -10); ax3.set_ylim(-0.6, 5.2)
    ax3.grid(axis="y", visible=False)
    finish(ax3, "Reflected power at the laser (dB)")
    tag(ax3, "c")
    save(fig, "ch11_txrx")


# ------------------------------------------------------------------------------------------------ Figure 12.3
def fig_rf(nb):
    a0, L, nrf = nb["a0"], nb["L"], nb["nrf"]
    fr = np.linspace(0.05e9, 67e9, 2000)
    fig, (a, b) = plt.subplots(1, 2, figsize=FULL)
    for Z0, ls, lab in ((50, "-", "50 Ω line"), (40, (0, (4, 2)), "40 Ω line")):
        gl = (a0 * np.sqrt(fr / 1e9) * 100 / 8.686 + 1j * 2 * np.pi * fr * nrf / C) * L
        s11, s21 = line_s(Z0, 50, gl)
        a.plot(fr / 1e9, db20(s21), color=C1, ls=ls, label=r"$S_{21}$, " + lab)
        if Z0 != 50:                     # a matched line reflects nothing: its S11 is off the scale
            a.plot(fr / 1e9, db20(s11), color=C2, ls=ls, label=r"$S_{11}$, " + lab)
    Cpd, Rs = 22e-15, 20.0
    Z = Rs + 1 / (1j * 2 * np.pi * fr * Cpd); s22 = (Z - 50) / (Z + 50)
    a.plot(fr / 1e9, db20(s22), color=C3, label=r"photodiode $S_{22}$")
    a.set_xlim(0, 67); a.set_ylim(-40, 2)
    finish(a, "Frequency (GHz)", "Electrical S-parameter (dB)")
    a.legend(loc="lower left", fontsize=6.0, ncol=1)
    tag(a, "a")
    eo, oe = nb["eo"], nb["oe"]
    b.plot(fr / 1e9, db20(eo(fr, 50, a0)), color=C1, label="MZM, EO, 50 Ω line")
    b.plot(fr / 1e9, db20(eo(fr, 40, a0)), color=C1, ls=(0, (4, 2)), label="MZM, EO, 40 Ω line, 50 Ω end")
    b.plot(fr / 1e9, db20(eo(fr, 40, a0, 50.0, 40.0)), color=C2, ls=(0, (1.5, 1.5)), label="MZM, EO, 40 Ω line, 40 Ω end")
    b.plot(fr / 1e9, db20(oe(fr)), color=C3, label="Ge photodiode, O/E")
    b.axhline(-3, color=MUTED, lw=0.7, ls=":")
    b.set_xlim(0, 67); b.set_ylim(-8, 1)
    finish(b, "Frequency (GHz)", "Normalised response (dB, electrical)")
    b.legend(loc="lower left", fontsize=6.0)
    tag(b, "b")
    fig.tight_layout(w_pad=1.5)
    save(fig, "ch11_rf")


if __name__ == "__main__":
    nb = numbers()
    fig_defs()
    fig_txrx(nb)
    fig_rf(nb)
