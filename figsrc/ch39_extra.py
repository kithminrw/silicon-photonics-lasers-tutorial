"""Numbers and Figures 39.7 and 39.8 for the new sections of Chapter 39 (sweeps you can trust, what moves a measured
spectrum, the uncertainty budget, electrical measurements, RF calibration, pulsed L-I-V, delayed self-heterodyne).
Every value printed here is quoted in the chapter.

    python -I -X utf8 figsrc/ch39_extra.py      (prints; draws assets/figs/ch39_sweep.svg and ch39_dsh.svg)

Book values used: the rings of Table 12.1 and Lab 9 (300 nm gap: FWHM 7.35 pm, 16.70 dB, Q_L 210 900; 250 nm gap:
11.76 pm, 10.98 dB), 74 pm/K for the strip (Section 18.1), the grating-coupler tolerance of Table 39.1 (1 dB at
2.35 um), Lab 9's coupler scatter (0.25 dB rms per pair) and ripple (0.27 dB peak to peak), the laser of Figure 39.4
(19 mA, 0.21 W/A per facet, 0.85 V + 5 ohm), Z_th = 80 K/W and T0 = 60 K (Worked Example 27.1), the 2.1 MHz laser
and 154 ns coherence time of Section 25.4, the Applied Nanotools heater layer (TiW, 3.03 ohm/sq, at most 50 mA/um^2).
Values called illustrative are round numbers of the size the text explains, not instrument specifications.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from scipy.optimize import curve_fit, brentq
import scipy.sparse as sp
import scipy.sparse.linalg as sla
from ch37_extra import axis, MATK

LAM = 1550.0


def hdr(s):
    print("\n== " + s)


def out(fig, name):
    p = os.environ.get("FIGPREVIEW")
    if p:
        fig.savefig(os.path.join(p, name + ".png"), dpi=130)
    savefig(fig, name)


def lor(x, x0, w, D):
    return 1 - D / (1 + (2 * (x - x0) / w) ** 2)


R300 = dict(w=7.35e-3, D=1 - 10 ** (-1.670))      # nm; Lab 9 truth for the 300 nm-gap ring of Table 12.1
R250 = dict(w=11.76e-3, D=1 - 10 ** (-1.098))


# ------------------------------------------------------------------ A. step size against linewidth
def step_study(rng):
    hdr("A. sweep step against the 300 nm ring's 7.35 pm (Lorentzian fits in linear power, 1 % noise)")
    res = {}
    for step in (0.5, 1.0, 2.0, 4.0, 8.0):
        Qs, Es = [], []
        for k in range(400):
            x = np.arange(-0.25, 0.25, step * 1e-3) + rng.uniform(0, step * 1e-3)
            y = lor(x, 0, R300["w"], R300["D"]) * (1 + 0.01 * rng.standard_normal(x.size))
            i = np.argmin(y)
            try:
                p, _ = curve_fit(lor, x, y, p0=[x[i], max(2 * step * 1e-3, 0.005), 1 - y[i]],
                                 bounds=([-0.05, 1e-4, 0], [0.05, 0.1, 1]))
                Qs.append(LAM / p[1]); Es.append(-10 * np.log10(1 - min(p[2], 0.99999)))
            except RuntimeError:
                pass
        Qs, Es = np.array(Qs), np.array(Es)
        res[step] = (np.median(Qs), np.percentile(Qs, 5), np.percentile(Qs, 95), np.median(Es), np.percentile(Es, 5), np.percentile(Es, 95))
        print(f"  step {step:3.1f} pm ({R300['w']*1000/step:4.1f} points per FWHM): Q median {res[step][0]:,.0f} (5-95 %: {res[step][1]:,.0f}-{res[step][2]:,.0f}; "
              f"true {LAM/R300['w']:,.0f}); extinction {res[step][3]:.1f} dB ({res[step][4]:.1f}-{res[step][5]:.1f}; true 16.7)")
    return res


# ------------------------------------------------------------------ B. sweep speed against detector bandwidth
def lag_trace(x, v_nm_s, B_hz, up=True, **r):
    """Single-pole detector (bandwidth B) reading a sweep at v: the true trace convolved with an exponential of
    length v tau in wavelength, towards the side the sweep came from."""
    tau = 1 / (2 * np.pi * B_hz)
    L = v_nm_s * tau                                     # nm
    s = np.linspace(0, 12 * L, 4000)
    k = np.exp(-s / L); k /= k.sum()
    sign = -1 if up else 1                               # up-sweep: the reading at x reflects earlier, bluer wavelengths
    return np.array([np.sum(k * lor(xx + sign * s, 0, r["w"], r["D"])) for xx in x]), L


def lag_study():
    hdr("B. sweep speed v against detector bandwidth B (300 nm ring); lag v / (2 pi B)")
    x = np.linspace(-0.06, 0.06, 2401)
    out_ = {}
    for B in (2e3, 10e3, 100e3):
        for v in (5.0, 40.0, 100.0):
            y, L = lag_trace(x, v, B, **R300)
            i = np.argmin(y); half = (1 + y[i]) / 2
            above = np.where(y < half)[0]
            fw = x[above[-1]] - x[above[0]]
            out_[(B, v)] = (x, y)
            print(f"  B {B/1e3:5.0f} kHz, v {v:5.0f} nm/s: v tau {L*1000:6.2f} pm; dip moves {x[i]*1000:+6.2f} pm, FWHM {fw*1000:5.2f} pm "
                  f"(Q {LAM/fw:,.0f}), extinction {-10*np.log10(y[i]):4.1f} dB")
    print(f"  openEBL-style sweep, 40 nm/s with 8 pm steps: {40/8e-3:,.0f} samples/s, {8e-3/40*1e6:.0f} us per sample")
    print(f"  ring photon lifetime Q lambda / (2 pi c) = {210900*1.55e-6/(2*np.pi*3e8)*1e9:.2f} ns")
    return out_


# ------------------------------------------------------------------ C. self-heating of a high-Q ring
def strip_G(hmin=0.01):
    """G' (W/(m K)) for heat made in a 500 x 220 nm strip on a 2 um BOX under 2.2 um of oxide (the openEBL stack),
    40 um of silicon below at T = 0, insulating top and sides at +-40 um; mean temperature of the core."""
    top = 2.2
    rects = [(-40, 40, -42, -2.0, "si"), (-40, 40, -2.0, top, "ox"), (-0.25, 0.25, 0, 0.22, "si")]
    xe = axis([-40, -0.25, 0.25, 40], [(-0.25, 0.25)], hmin)
    ye = axis([-42, -2.0, 0, 0.22, top], [(0, 0.22)], hmin)
    xc, yc = (xe[1:] + xe[:-1]) / 2, (ye[1:] + ye[:-1]) / 2
    dx, dy = np.diff(xe), np.diff(ye)
    nx, ny = xc.size, yc.size
    K = np.empty((ny, nx))
    for x0, x1, y0, y1, m in rects:
        K[(yc[:, None] > y0) & (yc[:, None] < y1) & (xc[None, :] > x0) & (xc[None, :] < x1)] = MATK[m]
    idx = np.arange(nx * ny).reshape(ny, nx)
    rows, cols, vals = [], [], []; diag = np.zeros(nx * ny)
    for G, a, b in ((dy[:, None] / (dx[None, :-1] / (2 * K[:, :-1]) + dx[None, 1:] / (2 * K[:, 1:])), idx[:, :-1], idx[:, 1:]),
                    (dx[None, :] / (dy[:-1, None] / (2 * K[:-1, :]) + dy[1:, None] / (2 * K[1:, :])), idx[:-1, :], idx[1:, :])):
        a, b, g = a.ravel(), b.ravel(), G.ravel()
        rows += [a, b]; cols += [b, a]; vals += [-g, -g]; np.add.at(diag, a, g); np.add.at(diag, b, g)
    np.add.at(diag, idx[0, :], dx / (dy[0] / (2 * K[0, :])))
    n = nx * ny
    A = sp.csr_matrix((np.concatenate(vals + [diag]), (np.concatenate(rows + [np.arange(n)]), np.concatenate(cols + [np.arange(n)]))), shape=(n, n))
    area = dx[None, :] * dy[:, None]
    core = (yc[:, None] > 0) & (yc[:, None] < 0.22) & (xc[None, :] > -0.25) & (xc[None, :] < 0.25)
    q = np.where(core, area, 0.0); q /= q.sum()
    T = sla.spsolve(A.tocsc(), q.ravel()).reshape(ny, nx)
    return 1 / (np.sum(T * area * core) / np.sum(area * core))


ETA = 0.3          # share of the ring's loss that turns into heat (illustrative; scattering does not heat)
DLDT = 74.0        # pm/K, strip (Section 18.1)


def thermal_sweep(x, P_mw, Rth, r, up=True):
    """Transmission seen by a slow sweep when the ring heats itself: the resonance moves red by
    s = DLDT * Rth * ETA * P * (1 - T(x - s)); the sweep follows the solution branch it is on."""
    A = DLDT * 1e-3 * Rth * ETA * P_mw                  # nm of shift per unit of (1 - T)
    xs = x if up else x[::-1]
    sgrid = np.linspace(0, A * 1.01 + 1e-9, 6000)
    s_prev, ys = 0.0, []
    for xx in xs:
        f = sgrid - A * (1 - lor(xx - sgrid, 0, r["w"], r["D"]))
        roots = []
        for j in np.where(np.sign(f[:-1]) != np.sign(f[1:]))[0]:
            roots.append(brentq(lambda s: s - A * (1 - lor(xx - s, 0, r["w"], r["D"])), sgrid[j], sgrid[j + 1]))
        if not roots:
            roots = [0.0]
        s = min(roots, key=lambda q: abs(q - s_prev)); s_prev = s
        ys.append(lor(xx - s, 0, r["w"], r["D"]))
    ys = np.array(ys)
    return ys if up else ys[::-1]


def thermal_study():
    hdr("C. self-heating of a high-Q ring (Lorentzian, all of the ring's lost power x ETA turned into heat)")
    G = strip_G(); G2 = strip_G(0.005)
    L = 2 * np.pi * 10e-6
    Rth = 1 / (G * L) / 1e3                               # K/mW
    print(f"  strip on openEBL stack: G' {G:.3f} W/(m K) ({G2:.3f} on a grid twice as fine); 10 um ring (63 um): R_th {Rth:.2f} K/mW "
          f"(2D, an upper bound: heat also spreads around the ring)")
    print(f"  {DLDT:.0f} pm/K x R_th = {DLDT*Rth:.0f} pm per mW of heat; with ETA = {ETA}: {DLDT*Rth*ETA:.0f} pm per mW lost in the ring")
    x = np.linspace(-0.03, 0.08, 1501)
    res = {"Rth": Rth}
    for name, r in (("300 nm", R300), ("250 nm", R250)):
        # threshold: smallest bus power at which up and down sweeps differ
        lo, hi = 1e-3, 5.0
        for _ in range(30):
            mid = np.sqrt(lo * hi)
            u = thermal_sweep(x, mid, Rth, r, True); d = thermal_sweep(x, mid, Rth, r, False)
            if np.max(np.abs(u - d)) > 0.02:
                hi = mid
            else:
                lo = mid
        res[name] = hi
        A_th = DLDT * 1e-3 * Rth * ETA * hi * r["D"]
        print(f"  {name} ring (FWHM {r['w']*1000:.2f} pm): bistable above {hi*1000:.0f} uW in the bus ({10*np.log10(hi):.1f} dBm), "
              f"where the largest self-shift is {A_th*1000:.1f} pm = {A_th/r['w']:.2f} FWHM; "
              f"laser power for that with a 5.9 dB coupler (Lab 9): {10*np.log10(hi)+5.9:.1f} dBm")
        for P in (0.1 * hi, 0.3 * hi, 0.6 * hi):
            u = thermal_sweep(x, P, Rth, r, True)
            i = np.argmin(u); half = (1 + u[i]) / 2; ab = np.where(u < half)[0]
            fw = x[ab[-1]] - x[ab[0]]
            print(f"    at {P*1000:6.1f} uW: up-sweep dip at {x[i]*1000:+.2f} pm, apparent FWHM {fw*1000:.2f} pm ({100*(fw/r['w']-1):+.0f} %), "
                  f"apparent Q {LAM/fw:,.0f}")
    print(f"  Lab 9 bench: 0 dBm laser, 5.9 dB coupler -> {10**(-0.59)*1000:.0f} uW in the bus")
    xw = np.linspace(-0.03, 0.30, 3301)
    for P in (2 * res["300 nm"], 10 ** (-0.59)):
        u = thermal_sweep(xw, P, Rth, R300, True); d = thermal_sweep(xw, P, Rth, R300, False)
        i = np.argmin(u); j = np.argmin(d)
        half = (1 + u[i]) / 2; ab = np.where(u < half)[0]; fw = xw[ab[-1]] - xw[ab[0]]
        print(f"  300 nm ring at {P*1000:.0f} uW: up-sweep dip drags to {xw[i]*1000:+.1f} pm, apparent FWHM {fw*1000:.1f} pm (Q {LAM/fw:,.0f}); "
              f"down-sweep dip at {xw[j]*1000:+.1f} pm")
    return res, x


# ------------------------------------------------------------------ D. placement, budget, electrical
def budget():
    hdr("D. fibre placement (Table 39.1: 1 dB at 2.35 um, 2.8 deg, gap 50 um) and the uncertainty budget")
    for d in (0.1, 0.25, 0.5, 1.0):
        print(f"  lateral {d:.2f} um: {(d/2.35)**2:.3f} dB")
    for a in (0.2, 0.5):
        print(f"  tilt {a:.1f} deg: {(a/2.8)**2:.3f} dB")
    il = {"coupler pairs, device vs loopback (Lab 9: 0.25 dB rms per pair)": np.sqrt(2) * 0.25,
          "fringes read at one wavelength (Lab 9: 0.27 dB p-p, both spectra)": np.sqrt(2) * 0.27 / (2 * np.sqrt(2)),
          "fibre re-landing, twice (illustrative 0.03 dB each)": np.sqrt(2) * 0.03,
          "laser power between sweeps, with a reference detector (illustrative)": 0.01,
          "detector linearity and range (illustrative)": 0.02,
          "polarisation, PM fibre array (illustrative)": 0.02}
    tot = np.sqrt(sum(v ** 2 for v in il.values()))
    for k, v in il.items():
        print(f"  IL  {v:.3f} dB  {k}")
    print(f"  IL total {tot:.2f} dB (1 sigma); without the coupler term {np.sqrt(tot**2 - il[list(il)[0]]**2):.2f} dB; "
          f"with fringes averaged over a few nm and 4 loopbacks: {np.sqrt((0.25*np.sqrt(1+1/4))**2 + 0.02**2 + 0.04**2 + 0.01**2 + 0.02**2*2):.2f} dB")
    lam = {"stage temperature, +-0.1 K (74 pm/K)": 0.1 * DLDT,
           "laser wavelength without a reference (illustrative, a few pm)": 3.0,
           "laser wavelength against an HCN cell (NIST SRM 2519a lines 0.04-0.24 pm, plus the fit)": 0.3,
           "detector lag at 40 nm/s, 10 kHz (B above), sweeping one way": 0.64,
           "self-heating at 25 uW in the bus (C above)": None,
           "fit (Lab 9, Checkpoint C scale)": 0.1}
    lam["self-heating at 25 uW in the bus (C above)"] = 3.59 * 25 / 26.8
    for k, v in lam.items():
        print(f"  lambda {v:5.2f} pm  {k}")
    keys = [k for k in lam if "without a reference" not in k]
    print(f"  resonance total with an HCN reference: {np.sqrt(sum(lam[k]**2 for k in keys)):.1f} pm; "
          f"with the stage held to 0.01 K and 5 uW in the bus: {np.sqrt(0.74**2 + 0.3**2 + 0.64**2 + (3.59*5/26.8)**2 + 0.1**2):.1f} pm")
    n_air = 1 + 0.05792105 / (238.0185 - 1 / 1.55 ** 2) + 0.00167917 / (57.362 - 1 / 1.55 ** 2)     # Ciddor (standard air)
    print(f"  air against vacuum wavelength at 1550 nm: n_air - 1 = {n_air-1:.3e}, difference {1550*(n_air-1):.3f} nm")
    print(f"  Q to 1 %: v tau < 0.37 pm -> v < {2*np.pi*2e3*0.37e-3:.1f} nm/s (2 kHz), {2*np.pi*10e3*0.37e-3:.0f} nm/s (10 kHz), {2*np.pi*100e3*0.37e-3:.0f} nm/s (100 kHz)")
    print(f"  WE 39.1: 20 nm/s with 1 pm steps -> {20/1e-3:,.0f} samples/s; fine sweep 0.5 nm in {0.5/20*1e3:.0f} ms; coarse 100 nm at 8 pm, 40 nm/s: {100/8e-3:,.0f} points in {100/40:.1f} s")
    print(f"  5 uW in the bus: laser {10*np.log10(5e-3)+5.9:.1f} dBm; at the detector off resonance {10*np.log10(5e-3)-5.9:.1f} dBm, bottom of the notch {10*np.log10(5e-3)-5.9-16.7:.1f} dBm")
    return il, tot, lam


def electrical():
    hdr("E. four-wire heater, dark current, current limits (Applied Nanotools TiW: 3.03 ohm/sq, 50 mA/um^2, 200 nm)")
    W, L = 2.0, 100.0
    R = 3.03 * L / W
    Rc = 2.0                                               # per contact, illustrative
    print(f"  heater {W:.0f} x {L:.0f} um: {L/W:.0f} squares, {R:.0f} ohm; two-wire reading adds 2 x {Rc:.0f} ohm = {200*Rc/R:.1f} %")
    print(f"  P_pi from V x I at the source overstates the heater's power by {200*Rc/R:.1f} %; +-1 ohm per contact from landing to landing: "
          f"+-{100*np.sqrt(2)*1/R:.1f} %")
    Imax = 50 * W * 0.2
    print(f"  maximum current {Imax:.0f} mA ({Imax**2*R/1e3:.0f} mW); 25.6 mW needs {np.sqrt(25.6e-3/R)*1e3:.1f} mA ({100*np.sqrt(25.6e-3/R)*1e3/Imax:.0f} % of it)")
    E = 1.0                                                # mW/mm^2 of microscope light at the chip, illustrative
    A = 15 * 4                                             # um^2, Worked Example 21.1
    P = E * A * 1e-6                                       # mW
    print(f"  {E:.0f} mW/mm^2 of lamp light on a {A} um^2 detector: {P*1e6:.0f} nW -> {P*1e6*0.5:.0f} nA at an assumed 0.5 A/W "
          f"(dark current of Worked Example 21.2: 100 nA)")


def rf():
    hdr("F. an RF path left in the measurement: true single pole at 24 GHz (Chapter 41's ring transmitter)")
    f = np.linspace(0.1, 80, 80000)
    true = 10 * np.log10(1 + (f / 24) ** 2)
    for Lp in (1.0, 2.0, 3.0):
        meas = true + Lp * np.sqrt(f / 40)
        f3 = f[np.argmax(meas > 3)]
        print(f"  uncorrected path loss {Lp:.0f} dB at 40 GHz (as sqrt f): 3 dB bandwidth reads {f3:.1f} GHz instead of 24.0")


def liv():
    hdr("G. CW against pulsed L-I (Figure 39.4's laser; Z_th 80 K/W, T0 60 K, Worked Example 27.1)")
    Ith0, eta, Z, T0 = 19.0, 0.21, 80.0, 60.0
    V = lambda I: 0.85 + 5 * I / 1000
    def cw(I):
        dT = 0.0
        for _ in range(200):
            Ith = Ith0 * np.exp(dT / T0)
            Pout = 2 * eta * max(I - Ith, 0)              # mW, both facets
            dT = Z * (I * V(I) - Pout) / 1000
        return Ith, eta * max(I - Ith, 0), dT
    Ith_cw = brentq(lambda I: I - cw(I)[0], 15, 30)
    print(f"  threshold: pulsed {Ith0:.2f} mA, CW {Ith_cw:.2f} mA (+{100*(Ith_cw/Ith0-1):.1f} %), heated by {cw(Ith_cw)[2]:.2f} K at threshold")
    for I in (50.0, 100.0):
        ith, p, dT = cw(I)
        print(f"  {I:.0f} mA: pulsed {eta*(I-Ith0):.2f} mW per facet, CW {p:.2f} mW ({100*(p/(eta*(I-Ith0))-1):+.1f} %), {dT:.1f} K hot")
    dI = Ith_cw - Ith0
    print(f"  Paoli: Z_th = T0 ln(I_cw/I_pulsed) / P_diss = {T0*np.log(Ith_cw/Ith0)/(Ith_cw*V(Ith_cw)/1000):.1f} K/W")


# ------------------------------------------------------------------ H. delayed self-heterodyne
def dsh_spectrum(f, dnu, td):
    """Beat spectrum (two-sided about the shift frequency) for a Lorentzian laser of FWHM dnu and delay td:
    the transform of exp(-D min(|s|, td)), D = 2 pi dnu; the delta function at f = 0 is left out."""
    D = 2 * np.pi * dnu
    w = 2 * np.pi * f
    cont = 2 * np.real((1 - np.exp(-(D + 1j * w) * td)) / (D + 1j * w))
    with np.errstate(invalid="ignore", divide="ignore"):
        sinc = np.where(np.abs(w) > 0, 2 * np.sin(w * td) / w, 2 * td)
    return cont - np.exp(-D * td) * sinc


def dsh_study():
    hdr("H. delayed self-heterodyne")
    dnu = 2.1e6; tc = 154e-9                                # Section 25.4
    ng = 1.468; c = 299792458.0
    for k in (1, 3, 6):
        print(f"  delay {k} x tau_c = {k*tc*1e9:.0f} ns: {k*tc*c/ng:.0f} m of fibre")
    for dn in (100e3, 10e3):
        t = 1 / (np.pi * dn)
        print(f"  {dn/1e3:.0f} kHz laser: tau_c {t*1e6:.2f} us; 6 tau_c needs {6*t*c/ng/1000:.1f} km")
    f = np.linspace(-30e6, 30e6, 24001)
    res = {}
    for k in (0.5, 1.0, 6.0):
        S = dsh_spectrum(f, dnu, k * tc)
        S /= S.max()
        i = f > 0
        h = f[i][np.argmax(S[i] < 0.5)]
        res[k] = S
        print(f"  delay {k} tau_c: beat FWHM {2*h/1e6:.2f} MHz (2 x linewidth = {2*dnu/1e6:.1f})")
    # the -20 dB rule on the long-delay (Lorentzian) beat
    S = res[6.0]; i = f > 0
    w20 = 2 * f[i][np.argmax(S[i] < 0.01)]
    print(f"  long delay: -20 dB full width {w20/1e6:.1f} MHz -> linewidth {w20/(2*np.sqrt(99))/1e6:.2f} MHz (rule W20 / (2 sqrt 99) = W20 / 19.9)")
    return f, res, dnu


# ------------------------------------------------------------------ figures
def fig_sweep(steps, lags, th, xth):
    fig = plt.figure(figsize=(6.3, 2.5))
    a = fig.add_axes([0.075, 0.18, 0.24, 0.72])
    st = sorted(steps)
    ppf = np.array([R300["w"] * 1000 / s for s in st])
    e = np.array([steps[s][3] for s in st]); el = np.array([steps[s][4] for s in st]); eh = np.array([steps[s][5] for s in st])
    a.fill_between(ppf, el, np.minimum(eh, 30), color=C1, alpha=0.18, lw=0, label="5–95 % of fits")
    a.plot(ppf, e, "o-", color=C1, ms=3.5, label="median")
    a.axhline(16.7, color=INK, lw=0.7, ls=":")
    a.text(15, 16.0, "true 16.7 dB", fontsize=6.2, color=INK, ha="right", va="top")
    a.set_xscale("log"); a.set_xticks([1, 2, 5, 10]); a.set_xticklabels(["1", "2", "5", "10"])
    a.set_xlim(0.8, 16); a.set_ylim(8, 30)
    for s_, p_ in zip(st, ppf):
        if s_ in (1.0, 8.0):
            a.annotate(f"{s_:g} pm steps", (p_, steps[s_][3]), textcoords="offset points", xytext=(-8 if s_ == 1.0 else 4, 6), fontsize=6.0,
                       color=C1, ha="right" if s_ == 1.0 else "left")
    finish(a, xlabel="points per linewidth", ylabel="fitted extinction (dB)")
    a.legend(loc="upper right", fontsize=5.8, handlelength=1.2)
    tag(a, "a")
    b = fig.add_axes([0.41, 0.18, 0.24, 0.72])
    x0 = None
    for (B, v), col in (((2e3, 5.0), INK), ((2e3, 40.0), C1), ((2e3, 100.0), C2)):
        x, y = lags[(B, v)]
        b.plot(x * 1000, 10 * np.log10(y), color=col, lw=1.0, label=f"{v:g} nm/s")
    x = lags[(2e3, 40.0)][0]
    y, _ = lag_trace(x, 40.0, 2e3, up=False, **R300)
    b.plot(x * 1000, 10 * np.log10(y), color=C1, lw=0.9, ls="--", label="40 nm/s, back")
    b.set_xlim(-30, 30); b.set_ylim(-18, 1)
    finish(b, xlabel="laser wavelength − resonance (pm)", ylabel="transmission (dB)")
    b.legend(loc="lower left", fontsize=5.8, handlelength=1.4, title="2 kHz detector", title_fontsize=5.8)
    tag(b, "b")
    c = fig.add_axes([0.745, 0.18, 0.24, 0.72])
    thr = th["300 nm"]
    for P, col in ((0.1 * thr, INK), (0.6 * thr, C1), (2.0 * thr, C4)):
        u = thermal_sweep(xth, P, th["Rth"], R300, True); d = thermal_sweep(xth, P, th["Rth"], R300, False)
        c.plot(xth * 1000, u, color=col, lw=1.0, label=f"{P*1000:.0f} µW")
        c.plot(xth * 1000, d, color=col, lw=0.8, ls="--")
    c.set_xlim(-20, 60); c.set_ylim(-0.03, 1.05)
    finish(c, xlabel="laser wavelength − cold resonance (pm)", ylabel="transmission")
    c.legend(loc="lower right", fontsize=5.8, handlelength=1.4, title="in the bus", title_fontsize=5.8)
    tag(c, "c")
    out(fig, "ch39_sweep")


def fig_dsh(f, res, dnu):
    fig = plt.figure(figsize=(6.3, 2.45))
    a = fig.add_axes([0.08, 0.18, 0.40, 0.72])
    for k, col in ((0.5, C2), (1.0, C1), (6.0, INK)):
        S = res[k]
        a.plot(f / 1e6, 10 * np.log10(np.maximum(S, 1e-6)), color=col, lw=0.9, label=f"delay {k:g} τ$_c$")
    a.axhline(-20, color=MUTED, lw=0.6, ls=":")
    a.text(29, -19.2, "−20 dB", fontsize=6.0, color=MUTED, ha="right", va="bottom")
    a.set_xlim(-30, 30); a.set_ylim(-32, 2)
    finish(a, xlabel="frequency − shift frequency (MHz)", ylabel="beat spectrum (dB)")
    a.legend(loc="upper left", fontsize=6.0, handlelength=1.4)
    tag(a, "a")
    b = fig.add_axes([0.6, 0.18, 0.38, 0.72])
    dn = np.logspace(3, 7.3, 200)
    L = 6 / (np.pi * dn) * 299792458.0 / 1.468
    b.loglog(dn / 1e3, L / 1e3, color=C1)
    for v, lab in ((2.1e6, "Chapter 24 laser,\n2.1 MHz"), (100e3, "100 kHz")):
        Lv = 6 / (np.pi * v) * 299792458.0 / 1.468
        b.plot([v / 1e3], [Lv / 1e3], "o", ms=4, mfc="white", mec=INK)
        b.annotate(f"{lab}: {Lv/1e3:.2g} km" if Lv > 1e3 else f"{lab}: {Lv:.0f} m", (v / 1e3, Lv / 1e3), textcoords="offset points",
                   xytext=(6, 4), fontsize=6.2, color=INK)
    b.set_xlim(1, 2e4)
    finish(b, xlabel="laser linewidth (kHz)", ylabel="delay fibre for 6 τ$_c$ (km)")
    tag(b, "b")
    out(fig, "ch39_dsh")


if __name__ == "__main__":
    rng = np.random.default_rng(39)
    steps = step_study(rng)
    lags = lag_study()
    th, xth = thermal_study()
    il, tot, lam = budget()
    electrical()
    rf()
    liv()
    f, res, dnu = dsh_study()
    fig_sweep(steps, lags, th, xth)
    fig_dsh(f, res, dnu)
