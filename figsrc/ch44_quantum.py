"""Models and numbers for Chapter 45 (quantum photonics on a chip).

Run from the repository root:   python -I -X utf8 figsrc/ch44_quantum.py
Prints every number the chapter quotes (Sections 45.1-44.7, Worked Examples 45.1-44.4); ch44_figs.py imports the
models from here. NumPy only. The demos _includes/demos/sfwm.html and hom.html use the same formulas.

Silicon ring defaults (as in Chapters 6, 7 and 13): 500 x 220 nm strip, n_g 4.18, A_eff 0.1 um^2, n_2 6e-18 m^2/W,
ring radius 10 um, 1550 nm.
"""
import numpy as np

H, C0 = 6.62607015e-34, 299792458.0
LAM = 1.55e-6
NG = 4.18
N2 = 6e-18                       # m^2/W, silicon (Section 7.6)
AEFF = 0.1e-12                   # m^2
GAMMA = 2 * np.pi * N2 / (LAM * AEFF)     # nonlinear parameter, 1/(W m)
RRING = 10e-6
LRING = 2 * np.pi * RRING

# detectors (illustrative, typical of the classes in Table 45.1): efficiency, dark counts /s, shortest useful window s
DET = {"snspd": dict(eta=0.90, dark=100.0, win=0.1e-9), "spad": dict(eta=0.20, dark=2000.0, win=1.0e-9)}
ETA_CH = 10 ** (-4.0 / 10)      # each arm: output coupler 3 dB + pump-rejection filter 1 dB


def db(x):
    return -10 * np.log10(x)


def lin(d):
    return 10 ** (-d / 10)


# ------------------------------------------------------------------ 44.1 photon statistics
def poisson(n, mu):
    from math import factorial
    return np.exp(-mu) * mu ** n / factorial(n)


def thermal(n, mu):
    return mu ** n / (1 + mu) ** (n + 1)


# ------------------------------------------------------------------ 44.2 SFWM in a ring (coupled-mode theory)
def qi_from_loss(db_cm, ng=NG, lam=LAM):
    alpha = db_cm * 100 / 4.343
    return 2 * np.pi * ng / (lam * alpha)


def ring(P, QL, Qi=None, eta=None, L=LRING, ng=NG, lam=LAM, gamma=GAMMA):
    """Pair rate of a ring for a CW pump P (W) in the bus on resonance, signal and idler on resonances m +/- k.
    Give Qi (intrinsic) or eta (escape efficiency Q_L/Q_c). Returns a dict.
    R_bus = (4/pi^3) eta^4 (gamma P)^2 Q_L^3 lam^3 c / (n_g^4 L^2) = (pi/4) (gamma P L)^2 B^4 dnu."""
    if eta is None:
        eta = 1 - QL / Qi
    B = 2 * eta * QL * lam / (np.pi * ng * L)       # power build-up on resonance
    dnu = C0 / (lam * QL)                           # linewidth (Hz)
    Rbus = np.pi / 4 * (gamma * P * L) ** 2 * B ** 4 * dnu
    Rgen = Rbus / eta ** 2
    Gam = 2 * np.pi * C0 / (lam * QL)               # energy decay rate (1/s)
    return dict(B=B, eta=eta, dnu=dnu, Rbus=Rbus, Rgen=Rgen, Pcirc=B * P, Gam=Gam, tau=1 / Gam)


def ring_airy_check(P, QL, Qi, L=LRING, ng=NG, lam=LAM, gamma=GAMMA, n=200001):
    """The same rate from the ring's exact transfer function (Chapter 13): (gamma P_circ L)^2 times the overlap of
    the signal and idler build-ups, integrated over one FSR. Checks the prefactor of ring()."""
    alpha = 2 * np.pi * ng / (lam * Qi)
    a = np.exp(-alpha * L / 2)
    Qc = 1 / (1 / QL - 1 / Qi)
    k2 = 2 * np.pi * ng * L / (lam * Qc)
    t = np.sqrt(1 - k2)
    Bphi = lambda phi: k2 / np.abs(1 - t * a * np.exp(1j * phi)) ** 2
    fsr = C0 / (ng * L)
    nu = np.linspace(-fsr / 2, fsr / 2, n)
    phi = 2 * np.pi * nu / fsr
    Bp = Bphi(0.0)
    integ = np.trapezoid(Bphi(phi) * Bphi(-phi), nu)    # idler mirrors the signal about the pump
    return (gamma * Bp * P * L) ** 2 * integ, Bp


def car(Rbus, eta_s, eta_i, dark, win, Gam):
    """Coincidences, accidentals and CAR for a CW pair source; window win (s) centred on the pair peak, which
    falls as exp(-Gam |dt|), so the window keeps 1 - exp(-Gam win / 2) of the true pairs."""
    cap = 1 - np.exp(-Gam * win / 2)
    Ss, Si = Rbus * eta_s + dark, Rbus * eta_i + dark
    Cc = Rbus * eta_s * eta_i * cap
    A = Ss * Si * win
    return Cc, A, Cc / A, Ss, Si


def window(det, Gam):
    return max(DET[det]["win"], 6 / Gam)


# ------------------------------------------------------------------ 44.2 spectral purity of a pulsed ring source
def jsa(dp, span=20.0, n=401):
    """Joint spectral amplitude of a ring pumped by a Gaussian pulse whose intensity FWHM is dp (in units of the
    resonance's FWHM Gam). All three resonances have the same Gam; detunings in units of Gam."""
    w = np.linspace(-span, span, n)
    sig = dp / (2 * np.sqrt(np.log(2)))            # |phi|^2 = exp(-W^2/sig^2)
    ell = lambda W: 0.5 / (0.5 - 1j * W)           # field response, amplitude decay Gam/2
    phi = lambda W: np.exp(-W ** 2 / (2 * sig ** 2))
    # g(S) = integral of phi(W) l(W) phi(S - W) l(S - W) dW on a fine grid
    Wf = np.linspace(-span - 6 * sig - 10, span + 6 * sig + 10, 8001)
    S = w[:, None] + w[None, :]
    Su = np.unique(np.round(S.ravel(), 9))
    pf = phi(Wf) * ell(Wf)
    g = np.array([np.trapezoid(pf * phi(s - Wf) * ell(s - Wf), Wf) for s in Su])
    G = np.interp(S.ravel(), Su, g.real) + 1j * np.interp(S.ravel(), Su, g.imag)
    F = ell(w)[:, None] * ell(w)[None, :] * G.reshape(S.shape)
    return w, F


def purity(F):
    s = np.linalg.svd(F, compute_uv=False)
    p = s ** 2 / np.sum(s ** 2)
    return float(np.sum(p ** 2))


# ------------------------------------------------------------------ 44.3 HOM interference
def hom(R, M):
    """Two photons, one in each input of a coupler with power cross-coupling R (T = 1 - R) and mode overlap M.
    Returns P(1,1), P(2,0) = P(0,2)."""
    T = 1 - R
    return T * T + R * R - 2 * T * R * M, T * R * (1 + M)


def hom_vis(R, M0):
    T = 1 - R
    return 2 * T * R * M0 / (T * T + R * R)


# ------------------------------------------------------------------ 44.4 meshes: phase errors and loss
def coupler():
    return np.array([[1, -1j], [-1j, 1]]) / np.sqrt(2)


def mzi(th, ph):
    Cm = coupler()
    return Cm @ np.diag([np.exp(-1j * th), 1]) @ Cm @ np.diag([np.exp(-1j * ph), 1])


def layout(N, kind):
    if kind == "rect":
        return [(i, i + 1) for c in range(N) for i in range(c % 2, N - 1, 2)]
    return [(j, j + 1) for d in range(N - 1) for j in range(d, -1, -1)]      # triangle (Reck)


def mesh(N, kind, th, ph, out, eta_mzi=1.0, balance=False):
    U = np.eye(N, dtype=complex)
    cells = layout(N, kind)
    if kind == "rect" and balance:            # a dummy loss on every waveguide a column passes by
        cols = [[(i, i + 1) for i in range(c % 2, N - 1, 2)] for c in range(N)]
        k = 0
        for col in cols:
            used = set()
            for (i, j) in col:
                Tm = np.eye(N, dtype=complex)
                Tm[np.ix_([i, j], [i, j])] = np.sqrt(eta_mzi) * mzi(th[k], ph[k]); k += 1
                U = Tm @ U; used |= {i, j}
            for m in set(range(N)) - used:
                U[m, :] *= np.sqrt(eta_mzi)
    else:
        for k, (i, j) in enumerate(cells):
            Tm = np.eye(N, dtype=complex)
            Tm[np.ix_([i, j], [i, j])] = np.sqrt(eta_mzi) * mzi(th[k], ph[k])
            U = Tm @ U
    return np.diag(np.exp(-1j * out)) @ U


def fidelity(U0, A):
    N = U0.shape[0]
    return float(np.abs(np.trace(U0.conj().T @ A)) ** 2 / (N * np.real(np.trace(A.conj().T @ A))))


def mesh_phase_fid(N, sig, trials=400, kind="rect", seed=1):
    rg = np.random.default_rng(seed)
    nc = N * (N - 1) // 2
    F = []
    for _ in range(trials):
        th, ph, out = rg.uniform(0, np.pi, nc), rg.uniform(0, 2 * np.pi, nc), rg.uniform(0, 2 * np.pi, N)
        U0 = mesh(N, kind, th, ph, out)
        U = mesh(N, kind, th + sig * rg.standard_normal(nc), ph + sig * rg.standard_normal(nc), out + sig * rg.standard_normal(N))
        F.append(fidelity(U0, U))
    return float(np.mean(F))


def mesh_loss_fid(N, loss_db, kind, balance=False, trials=200, seed=2):
    rg = np.random.default_rng(seed)
    nc = N * (N - 1) // 2
    F, Ps = [], []
    for _ in range(trials):
        th, ph, out = rg.uniform(0, np.pi, nc), rg.uniform(0, 2 * np.pi, nc), rg.uniform(0, 2 * np.pi, N)
        U0 = mesh(N, kind, th, ph, out)
        A = mesh(N, kind, th, ph, out, eta_mzi=lin(loss_db), balance=balance)
        F.append(fidelity(U0, A)); Ps.append(np.real(np.trace(A.conj().T @ A)) / N)
    return float(np.mean(F)), float(np.mean(Ps))


# ------------------------------------------------------------------ 44.7 decoy-state BB84 (asymptotic, Lo-Ma-Chen 2005)
def h2(x):
    x = np.clip(x, 1e-15, 1 - 1e-15)
    return -x * np.log2(x) - (1 - x) * np.log2(1 - x)


def bb84_rate(Lkm, eta_bob, Y0, ed=0.01, f=1.16, a_db=0.2, q=0.5):
    """Secure bits per pulse, optimised over the signal's mean photon number mu (infinite decoys)."""
    eta = eta_bob * lin(a_db * Lkm)
    best, bmu = 0.0, np.nan
    for mu in np.linspace(0.02, 1.0, 197):
        Qm = Y0 + 1 - np.exp(-eta * mu)
        Em = (0.5 * Y0 + ed * (1 - np.exp(-eta * mu))) / Qm
        Y1 = Y0 + eta
        Q1 = Y1 * mu * np.exp(-mu)
        e1 = (0.5 * Y0 + ed * eta) / Y1
        r = q * (-Qm * f * h2(Em) + Q1 * (1 - h2(e1)))
        if r > best:
            best, bmu = r, mu
    return best, bmu


QKD = {"snspd": dict(eta_bob=0.90 * lin(2.0), Y0=2 * 100 * 0.1e-9), "spad": dict(eta_bob=0.20 * lin(2.0), Y0=2e-6)}


# ------------------------------------------------------------------ numbers
if __name__ == "__main__":
    E = H * C0 / LAM
    print("== 44.1 photons")
    print(f"photon energy {E:.4e} J = {E / 1.602176634e-19:.3f} eV; 1 mW = {1e-3 / E:.3e} photons/s; 1 pW = {1e-12 / E:.3e} /s")
    for mu in (0.1, 0.5):
        p0, p1 = poisson(0, mu), poisson(1, mu)
        pm = 1 - p0 - p1
        print(f"coherent mu {mu}: P0 {p0:.4f} P1 {p1:.4f} P>=2 {pm:.5f}; multi/non-empty {pm / (1 - p0):.4f}")
    mu = 0.1
    t1, t2 = thermal(1, mu), 1 - thermal(0, mu) - thermal(1, mu)
    print(f"thermal mu 0.1: P1 {t1:.4f} P>=2 {t2:.5f}; multi/non-empty {t2 / (1 - thermal(0, mu)):.4f}")
    for eta in (0.5, 0.9):
        print(f"N photons through eta {eta}: N=1 {eta:.3f}, N=6 {eta ** 6:.4f}")

    print("\n== 44.2 ring source")
    print(f"gamma = {GAMMA:.1f} /(W m); ring L = {LRING * 1e6:.2f} um; FSR {C0 / (NG * LRING) / 1e9:.0f} GHz = {LAM ** 2 / (NG * LRING) * 1e9:.2f} nm")
    QL = 1e5
    r = ring(1e-3, QL, eta=0.5)
    Qi = 2 * QL
    loss = 2 * np.pi * NG / (LAM * Qi) * 4.343 / 100
    print(f"WE 44.1: Q_L 1e5 critical (Q_i 2e5 = {loss:.2f} dB/cm), 1 mW: B {r['B']:.1f}, P_circ {r['Pcirc'] * 1e3:.0f} mW, "
          f"linewidth {r['dnu'] / 1e9:.3f} GHz ({LAM / QL * 1e12:.1f} pm), lifetime 1/Gam {r['tau'] * 1e12:.1f} ps")
    print(f"   R_bus {r['Rbus']:.3e} pairs/s; R_gen {r['Rgen']:.3e}; gammaPL {GAMMA * 1e-3 * LRING:.3e}, (gPL)^2 {(GAMMA * 1e-3 * LRING) ** 2:.3e}")
    Rn, Bp = ring_airy_check(1e-3, QL, Qi)
    print(f"   check with the exact ring transfer function: {Rn:.3e} (B {Bp:.1f}); ratio {Rn / r['Rbus']:.4f}")
    for P in (1e-4, 3e-4):
        print(f"   at {P * 1e3:.1f} mW: R_bus {ring(P, QL, eta=0.5)['Rbus']:.3e}, P_circ {ring(P, QL, eta=0.5)['Pcirc'] * 1e3:.1f} mW")
    print("   Q scaling at 1 mW, critical:", ", ".join(f"Q {q:.0e}: {ring(1e-3, q, eta=0.5)['Rbus']:.2e}" for q in (1e4, 3e4, 1e5, 3e5)))
    # best coupling for a given intrinsic Q
    x = np.linspace(0.01, 0.99, 9801)
    f = (1 - x) ** 4 * x ** 3
    print(f"   brightest at Q_L/Q_i = {x[np.argmax(f)]:.4f} (3/7 = {3 / 7:.4f}), eta {1 - x[np.argmax(f)]:.4f}; gain over critical "
          f"{f.max() / (0.5 ** 4 * 0.5 ** 3):.3f}")
    # same ring, Q_i of the 2 dB/cm ring of Chapter 13
    Qi2 = qi_from_loss(2.0)
    r2 = ring(1e-3, 1e5, Qi=Qi2)
    print(f"   Q_i at 2 dB/cm {Qi2:.3e}; Q_L 1e5 there: eta {r2['eta']:.3f}, R_bus {r2['Rbus']:.3e}")
    # CAR, WE 44.1 continued
    print("   CAR (each arm 4 dB of channel loss):")
    for det in ("snspd", "spad"):
        d = DET[det]
        for P in (1e-4, 3e-4, 1e-3):
            rr = ring(P, QL, eta=0.5)
            w = window(det, rr["Gam"])
            Cc, A, CAR, Ss, Si = car(rr["Rbus"], ETA_CH * d["eta"], ETA_CH * d["eta"], d["dark"], w, rr["Gam"])
            print(f"     {det} {P * 1e3:.1f} mW: window {w * 1e9:.2f} ns, singles {Ss:.3e}, coinc {Cc:.3e}, acc {A:.3e}, CAR {CAR:.1f}, "
                  f"pairs per window {rr['Rbus'] * w:.4f}")
        # best CAR
        Ps = np.logspace(-6, -2, 4001)
        cars = []
        for P in Ps:
            rr = ring(P, QL, eta=0.5)
            cars.append(car(rr["Rbus"], ETA_CH * d["eta"], ETA_CH * d["eta"], d["dark"], window(det, rr["Gam"]), rr["Gam"])[2])
        k = int(np.argmax(cars)); rr = ring(Ps[k], QL, eta=0.5)
        Cc = car(rr["Rbus"], ETA_CH * d["eta"], ETA_CH * d["eta"], d["dark"], window(det, rr["Gam"]), rr["Gam"])[0]
        print(f"     {det}: best CAR {cars[k]:.0f} at {Ps[k] * 1e6:.1f} uW (R_bus {rr['Rbus']:.3e}, coinc {Cc:.1f}/s); "
              f"eta/(4 D tau) {ETA_CH * d['eta'] / (4 * d['dark'] * window(det, rr['Gam'])) * (1 - np.exp(-3)):.0f}")
    # heralding with the same 4 dB arm
    print(f"   heralding efficiency (channel x SNSPD) {ETA_CH * 0.9:.3f}; with eta_esc 0.5 inside the ring: signal leaves only if it escapes")

    print("\n   purity of a pulsed ring source (equal linewidths):")
    for dp in (0.1, 0.3, 0.5, 1.0, 2.0, 3.0, 4.0, 6.0, 10.0, 30.0):
        print(f"     pump FWHM {dp:4.1f} Gam: purity {purity(jsa(dp)[1]):.4f}")
    w = np.linspace(-40, 40, 1601)                 # the limit of a very short pump: l(x) l(y) / (1 - j(x + y))
    lw = 0.5 / (0.5 - 1j * w)
    Flim = lw[:, None] * lw[None, :] / (1 - 1j * (w[:, None] + w[None, :]))
    print(f"     short-pulse limit {purity(Flim):.4f} (grid checked at 2x span and resolution: rises monotonically, no peak)")
    PUR3 = purity(jsa(3.0)[1])
    # share of a pump pulse that enters a critically coupled ring: |l|^2 averaged over the pulse spectrum
    for dp in (1.0, 3.0, 10.0):
        sig = dp / (2 * np.sqrt(np.log(2))); Wf = np.linspace(-60, 60, 24001)
        sp = np.exp(-Wf ** 2 / sig ** 2)
        print(f"     pump FWHM {dp} Gam: share of pump energy within the resonance's Lorentzian {np.trapezoid(sp * 0.25 / (0.25 + Wf ** 2), Wf) / np.trapezoid(sp, Wf):.3f}")
    # multiplexing
    p = 0.05
    for Nm, sw in ((1, 0.0), (16, 0.5), (16, 0.0), (64, 0.5)):
        st = int(np.log2(Nm)) if Nm > 1 else 0
        P1 = (1 - (1 - p) ** Nm) * lin(sw * st)
        print(f"   multiplex N {Nm}, {sw} dB per switch stage x {st}: P(photon out per pulse) {P1:.3f}")
    print(f"   multi-pair: thermal P(>=2)/P(1) at mu 0.05 {thermal(2, .05) / thermal(1, .05):.4f}")

    print("\n== 44.3 HOM")
    for Rr in (0.5, 0.45, 0.43, 0.40, 0.48):
        print(f"   split {100 * (1 - Rr):.0f}:{100 * Rr:.0f}: V {hom_vis(Rr, 1):.4f}; 1 - 8 eps^2 {1 - 8 * (0.5 - Rr) ** 2:.4f}")
    print(f"   distinguishable 50:50: P11 {hom(0.5, 0)[0]:.3f}; indistinguishable P11 {hom(0.5, 1)[0]:.3f}, P20 {hom(0.5, 1)[1]:.3f}")
    pur = PUR3
    print(f"   WE 44.2: two ring sources (purity {pur:.4f}, pump 3 linewidths), 48:52 MMI: V = {hom_vis(0.48, pur):.4f}; perfect coupler {pur:.4f}")
    print(f"   purity needed for V 0.99 on the 48:52 MMI: {0.99 / hom_vis(0.48, 1):.4f}")
    # filtering the heralded photon's partner... the delay at which the Gaussian dip is back to 1/e and half depth
    print(f"   Gaussian dip half depth at delay {np.sqrt(np.log(2)):.3f} tau_c; exponential {np.log(2):.3f} tau_c")
    Gam = ring(1e-3, 1e5, eta=0.5)["Gam"]
    print(f"   ring photon at Q_L 1e5: tau_c = 1/Gam = {1e12 / Gam:.1f} ps, coherence length in fibre (n 1.468) {C0 / Gam / 1.468 * 1e3:.1f} mm, "
          f"in silicon wire (n_g 4.18) {C0 / Gam / NG * 1e3:.2f} mm")
    print(f"   same photons on a 43:57 directional coupler: {hom_vis(0.43, pur):.4f}")
    # coupler drift: 0.35 %/nm (Chapter 9)
    for dl in (10, 20):
        Rr = 0.5 - 0.0035 * dl
        print(f"   DC at {dl} nm from design: {100 * (1 - Rr):.1f}:{100 * Rr:.1f}, V {hom_vis(Rr, 1):.4f}")

    print("\n== 44.4 meshes")
    for d in (0.01, 0.05, 0.1):
        print(f"   single MZI phase error {d} rad: F = cos^2(d/2) = {np.cos(d / 2) ** 2:.5f}")
    for N in (4, 8, 16):
        for s in (0.01, 0.03, 0.05):
            Fm = mesh_phase_fid(N, s, trials=300 if N < 16 else 120)
            print(f"   rect mesh N {N}, sigma {s}: F {Fm:.5f}; (1-F)/(N sigma^2) {(1 - Fm) / (N * s * s):.3f}")
    for N in (6,):
        for ldb in (0.1, 0.2, 0.5):
            fr, pr = mesh_loss_fid(N, ldb, "rect")
            fb, pb = mesh_loss_fid(N, ldb, "rect", balance=True)
            ft, pt = mesh_loss_fid(N, ldb, "tri")
            print(f"   N {N}, {ldb} dB per MZI: rect F {fr:.5f} (mean T {pr:.3f}); balanced rect F {fb:.6f} (T {pb:.3f}); "
                  f"triangle F {ft:.5f} (T {pt:.3f})")

    print("\n== 44.5 detectors")
    for dbum in (0.1, 0.25):
        for Lw in (20, 40, 80):
            print(f"   nanowire absorbing {dbum} dB/um over {Lw} um: {1 - lin(dbum * Lw):.4f}")
    for det in DET:
        d = DET[det]
        print(f"   {det}: dark counts per 1 ns window {d['dark'] * 1e-9:.1e}; 6-photon detection {d['eta'] ** 6:.4f}")

    print("\n== 44.6 loss budgets")
    for ldb in (0.05, 0.1, 0.2, 0.5):
        Pk = lin(ldb * 30)
        print(f"   30 components at {ldb} dB: one photon {Pk:.4f} ({ldb * 30:.1f} dB); 6 photons {Pk ** 6:.4e} ({6 * ldb * 30:.0f} dB)")
    # WE 44.3: six photons through 30 components, then couplers and detectors
    for ldb in (0.2, 0.1, 0.05):
        eta_c = lin(1.5) * lin(ldb * 30) * lin(1.5) * 0.9      # couplers in and out 1.5 dB each, 30 parts, SNSPD 0.9
        eta_o = lin(ldb * 30) * lin(1.5) * 0.9                  # sources on the chip: no input coupler
        print(f"   WE 44.3 {ldb} dB: circuit alone {lin(ldb * 30) ** 6:.3e}; with couplers and SNSPD: photon {eta_c:.4f} ({db(eta_c):.2f} dB), "
              f"six {eta_c ** 6:.3e} = {eta_c ** 6 * 1e6:.1f} per million; sources on chip: {db(eta_o):.2f} dB, six {eta_o ** 6 * 1e6:.0f} per million")
    # probabilistic sources: six heralded sources at p = 0.05 per pulse, 100 MHz, heralds through 4 dB + SNSPD
    frep, p, eh = 1e8, 0.05, ETA_CH * 0.9
    six = frep * (p * eh) ** 6
    print(f"   six heralds at once (p {p}, herald arm {eh:.3f}, 100 MHz): {six:.3e}/s = one every {1 / six / 60:.1f} min; "
          f"times the 0.2 dB path ({(lin(1.5) * lin(6) * lin(1.5) * 0.9) ** 6:.2e}): one every {1 / (six * (lin(1.5) * lin(6) * lin(1.5) * 0.9) ** 6) / 86400 / 365:.1f} years")
    for Pm in (0.353, 0.56):
        print(f"   with multiplexed sources delivering {Pm} per pulse (herald arm on chip): six at once {frep * Pm ** 6:.3e}/s")

    print("\n== 44.7 QKD")
    nph = 1e-3 / (E * 1e9)
    print(f"   1 mW at 1 GHz: {nph:.3e} photons per pulse; to mu 0.5: {10 * np.log10(nph / 0.5):.1f} dB of attenuation")
    for det, prm in QKD.items():
        out = []
        for Lk in (0, 50, 100, 150, 200, 250):
            r_, mu_ = bb84_rate(Lk, **prm)
            out.append(f"{Lk} km {r_ * 1e9:.3g} b/s (mu {mu_:.2f})")
        Ls = np.arange(0, 400, 1.0)
        rr = np.array([bb84_rate(Lk, **prm)[0] for Lk in Ls])
        print(f"   {det}: eta_Bob {prm['eta_bob']:.3f}, Y0 {prm['Y0']:.1e}: " + "; ".join(out) + f"; reach {Ls[rr > 0].max():.0f} km")
