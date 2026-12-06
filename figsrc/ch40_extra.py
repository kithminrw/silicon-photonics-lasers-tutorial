"""Numbers and Figures 40.7-40.9 for the new sections of Chapter 40: fitting a ring step by step (weighting, intrinsic Q,
doublets), error bars for the group index, the couplers and the splitters, width and thickness from n_eff and n_g, a
compact model of the coupler, and laser and photodiode data. All data are synthetic, generated here from the book's
models and numbers. Every value printed is quoted in the chapter.

    python -I -X utf8 figsrc/ch40_extra.py     (prints; draws assets/figs/ch40_ringfit.svg, ch40_geom.svg, ch40_active.svg)

Book values used: the rings of Table 12.1 (Lab 9's true values), Lab 9's noise model (1 % of the power, 0.1 pm of
wavelength jitter) and couplings (1.250, 0.520, 0.214 %, loss 2.01 +- 0.01 dB/cm), the synthetic MZI and loopback of
Figures 40.1 and 40.3 (figsrc/ch40_figs.py), the finite-difference sensitivities of figsrc/ch40_fde.py (n_eff and n_g of
the 500 x 220 nm strip against W and t), the laser of Figure 39.4 (19 mA, 0.21 W/A per facet, 0.85 V, 5 ohm) and the
photodiode of Worked Example 21.1 (f_RC 102 GHz, transit 54 GHz, 0.9 A/W, 100 nA dark current).
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from scipy.optimize import least_squares
import ch40_figs as F

HERE = os.path.dirname(os.path.abspath(__file__))
LAM = 1550.0


def hdr(s):
    print("\n== " + s)


def out(fig, name):
    p = os.environ.get("FIGPREVIEW")
    if p:
        fig.savefig(os.path.join(p, name + ".png"), dpi=130)
    savefig(fig, name)


def lor(x, x0, w, D, b=1.0):
    return b * (1 - D / (1 + (2 * (x - x0) / w) ** 2))


RINGS = {200: (22.33e-3, 4.12, 69514), 250: (11.76e-3, 10.98, 132001), 300: (7.35e-3, 16.70, 210879)}   # Lab 9 truth


# ------------------------------------------------------------------ A. weighting: linear power against decibels
def fit_lor(x, y, db, sig=None):
    i = np.argmin(y); D0 = 1 - y[i] / np.median(y)
    half = np.median(y) * (1 - D0 / 2); ab = np.where(y < half)[0]
    w0 = max(x[ab[-1]] - x[ab[0]], 2e-3) if ab.size > 1 else 5e-3
    p0 = [x[i], w0, min(D0, 0.999), np.median(y)]
    if sig is not None:          # weighted: each point by its own noise, 1 % of the power and the jitter times the slope
        def res(p):
            m = lor(x, *p)
            sl = np.gradient(m, x)
            return (m - y) / np.sqrt((sig[0] * m) ** 2 + (sig[1] * sl) ** 2 + sig[2] ** 2)
    elif db:
        res = lambda p: 10 * np.log10(np.maximum(lor(x, *p), 1e-12)) - 10 * np.log10(y)
    else:
        res = lambda p: lor(x, *p) - y
    r = least_squares(res, p0, bounds=([x[0], 1e-4, 0, 0.5], [x[-1], 0.2, 0.99999, 2]))
    return r.x, r


def weighting(rng):
    hdr("A. fitting in linear power or in dB (Lab 9 noise: 1 % of power, 0.1 pm jitter; 1 pm steps, +-12 FWHM)")
    out_ = {}
    for name, (w, ext, Q) in (("300 nm", RINGS[300]), ("deep (30 dB)", (8.5e-3, 30.0, None))):
        D = 1 - 10 ** (-ext / 10)
        rec = {False: [], True: [], "w": []}
        for k in range(400):
            x = np.arange(-12 * w, 12 * w, 1e-3)
            xt = x + 1e-4 * rng.standard_normal(x.size)           # the laser was really here
            y = lor(xt, 0, w, D) * (1 + 0.01 * rng.standard_normal(x.size)) + 1e-5 * np.abs(rng.standard_normal(x.size))
            for db in (False, True, "w"):
                p, _ = fit_lor(x, y, db is True, sig=(0.01, 1e-4, 1e-5) if db == "w" else None)
                rec[db].append((p[1], -10 * np.log10(1 - p[2])))
        out_[name] = {}
        for db in (False, True, "w"):
            a = np.array(rec[db])
            out_[name][db] = a
            print(f"  {name:12s} {'weighted' if db == 'w' else ('dB      ' if db else 'linear  ')}: FWHM {np.mean(a[:,0])*1000:.3f} +- {np.std(a[:,0])*1000:.3f} pm (true {w*1000:.2f}), "
                  f"extinction {np.mean(a[:,1]):.2f} +- {np.std(a[:,1]):.2f} dB (true {ext:.2f})")
    return out_


# ------------------------------------------------------------------ B. loaded and intrinsic Q
def intrinsic():
    hdr("B. intrinsic Q from the loaded Q and the depth: Q_i = 2 Q_L / (1 +- sqrt(T_min)), + under-, - over-coupled")
    ng, L = 4.1836, 2 * np.pi * 10e-6
    out_ = {}
    for g, (w, ext, QL) in RINGS.items():
        Tm = 10 ** (-ext / 10)
        qu, qo = 2 * QL / (1 + np.sqrt(Tm)), 2 * QL / (1 - np.sqrt(Tm))
        al = lambda Qi: 2 * np.pi * ng / (1.55e-6 * Qi) * 4.343 / 100      # dB/cm
        qc_u, qc_o = 1 / (1 / QL - 1 / qu), 1 / (1 / QL - 1 / qo)
        out_[g] = (qu, al(qu), qo, al(qo))
        print(f"  {g} nm: Q_L {QL:,}, T_min {Tm:.4f}: under-coupled Q_i {qu:,.0f} ({al(qu):.2f} dB/cm, Q_c {qc_u:,.0f}); "
              f"over-coupled Q_i {qo:,.0f} ({al(qo):.2f} dB/cm, Q_c {qc_o:,.0f})")
    return out_


# ------------------------------------------------------------------ C. doublets from backscatter
def doublet(d, w, Qc_over_QL, mu):
    """Through-port transmission of a resonance split by backscatter (coupled-mode theory), wavelength units:
    FWHM w, external share ke = w QL/Qc, coupling between the two counter-propagating modes mu (splitting 2 mu)."""
    ke = w / Qc_over_QL
    g = w / 2 - 1j * d
    return np.abs(1 - ke * g / (g ** 2 + mu ** 2)) ** 2


def doublets(rng):
    hdr("C. a doublet fitted as one Lorentzian (300 nm ring: Q_L 210 900, Q_i 368 000 -> Q_c 494 000)")
    w, _, QL = RINGS[300]
    Qi = 2 * QL / (1 + np.sqrt(10 ** (-1.670)))
    Qc = 1 / (1 / QL - 1 / Qi)
    res = []
    x = np.arange(-12 * w, 12 * w, 0.5e-3)
    for split in (0.0, 0.25, 0.5, 0.75, 1.0, 1.5, 2.0):
        mu = split * w / 2
        y = doublet(x, w, Qc / QL, mu) * (1 + 0.003 * rng.standard_normal(x.size))
        p, _ = fit_lor(x, y, False)
        Tm = 1 - p[2]
        qi_u = 2 * (LAM / p[1]) / (1 + np.sqrt(Tm))
        res.append((split, p[1], -10 * np.log10(Tm), qi_u))
        print(f"  splitting {split:.2f} FWHM: one-Lorentzian fit FWHM {p[1]*1000:.2f} pm (Q_L {LAM/p[1]:,.0f}, {100*(w/p[1]-1):+.0f} %), "
              f"extinction {-10*np.log10(Tm):.1f} dB, under-coupled Q_i {qi_u:,.0f} (true {Qi:,.0f})")
    # the doublet model recovers it
    mu = 0.5 * w / 2
    y = doublet(x, w, Qc / QL, mu) * (1 + 0.003 * rng.standard_normal(x.size))
    model = lambda p: doublet(x - p[0], p[1], p[2], p[3]) - y
    r = least_squares(model, [0, 1.3 * w, 2.0, 0.2 * w], bounds=([-0.01, 1e-4, 1.0, 0], [0.01, 0.1, 20, 0.05]))
    print(f"  doublet model on the 0.5 FWHM case: FWHM {r.x[1]*1000:.2f} pm (true {w*1000:.2f}), Q_c/Q_L {r.x[2]:.3f} (true {Qc/QL:.3f}), "
          f"splitting {2*r.x[3]/w:.2f} FWHM")
    return res, (x, w, Qc / QL)


# ------------------------------------------------------------------ D. group index, couplers, splitters
def troughs():
    rng = np.random.default_rng(321)
    lam, dev, lb, m = F.mzi_measurement(rng)
    env, win = F.envelope_fit(lam, lb)
    cal = dev - env
    sm = np.convolve(cal, np.ones(9) / 9, mode="same")
    idx = [i for i in range(5, lam.size - 5) if win[i] and sm[i] == sm[i - 40:i + 41].min() and sm[i] < -10]
    tr = []
    for i in idx:
        j = np.arange(i - 6, i + 7)
        c = np.polyfit(lam[j] - lam[i], sm[j], 2)
        tr.append(lam[i] - c[1] / (2 * c[0]))
    return np.array(tr), lam, cal, lb, win


def line_fit(x, y):
    n, xm = x.size, x.mean(); sxx = ((x - xm) ** 2).sum()
    c1 = ((x - xm) * (y - y.mean())).sum() / sxx; c0 = y.mean() - c1 * xm
    sy = np.sqrt(((y - c0 - c1 * x) ** 2).sum() / (n - 2))
    return c0, c1, sy / np.sqrt(n), sy / np.sqrt(sxx), sy


def group_index():
    hdr("D1. group index with an error bar (the MZI of Figures 40.1 and 40.3, Delta L = 100 um)")
    tr, lam, cal, lb, win = troughs()
    fsr = np.diff(tr); lc = (tr[1:] + tr[:-1]) / 2
    ng = lc ** 2 / (fsr * F.DL * 1000)
    c0, c1, s0, s1, sy = line_fit(lc - 1550, ng)
    print(f"  {tr.size} troughs; single-pair n_g scatter {np.std(ng, ddof=1):.4f}; line fit: n_g(1550) {c0:.4f} +- {s0:.4f}, "
          f"slope {c1*1000:.3f} +- {s1*1000:.3f} per um (femwell 4.184, 0.17 per um)")
    print(f"  (neighbouring pairs share a trough, so the scatter of single pairs overstates sigma / sqrt(N) only modestly here)")
    # trough position error that this scatter implies
    sl = np.std(ng, ddof=1) / 4.184 * 5.74 / np.sqrt(2)
    print(f"  implied trough-position scatter {sl*1000:.1f} pm")
    # a group-delay offset not in the drawn Delta L: two MZIs
    ngt, off = 4.184, 4.184 * 1.0                              # 1 um of extra strip in one arm: 4.18 um of group length
    for dl in (100.0, 200.0):
        print(f"  with 1 um of extra strip in one arm (offset {off:.2f} um): Delta L {dl:.0f} um alone gives n_g {(ngt*dl + off)/dl:.4f}")
    sg = 0.0004 * 100                                          # um: error of lambda^2/FSR for one MZI (Lab 9: n_g +- 0.0004 at 100 um)
    print(f"  two MZIs, 100 and 200 um: slope n_g {ngt:.4f} +- {np.sqrt(2)*sg/100:.4f}, intercept (= 2 y1 - y2) {off:.2f} +- {np.sqrt(5)*sg:.2f} um")
    print(f"  wavelength-scale error of 1e-5 changes n_g by {4.184e-5:.5f}")
    return tr, ng, lc, (c0, c1, s0, s1)


def coupler_eff():
    hdr("D2. grating-coupler efficiency from the loopback (Figure 40.1's loopback: 4.1 dB per coupler, 30.6 nm 1 dB width)")
    tr, lam, cal, lb, win = troughs()
    top = lb > lb.max() - 6
    x = lam[top] - 1550
    A = np.vstack([x ** 2, x, np.ones_like(x)]).T
    c, *_ = np.linalg.lstsq(A, lb[top], rcond=None)
    r = lb[top] - A @ c; s2 = r @ r / (x.size - 3)
    cov = s2 * np.linalg.inv(A.T @ A)
    xc = -c[1] / (2 * c[0]); peak = c[2] - c[1] ** 2 / (4 * c[0])
    J = np.array([-c[1] ** 2 / (4 * c[0] ** 2) * -1, -c[1] / (2 * c[0]), 1.0])   # d peak / d (c2, c1, c0)
    J = np.array([c[1] ** 2 / (4 * c[0] ** 2), -c[1] / (2 * c[0]), 1.0])
    sp = np.sqrt(J @ cov @ J)
    bw = np.sqrt(-8 / c[0])                                    # one coupler's 1 dB width (loopback falls 2 dB)
    wg = 0.03 * 0.02                                           # 300 um at 2 dB/cm? the loopback guide; illustrative 0.06 dB
    print(f"  parabola on the top 6 dB: peak {peak:.3f} +- {sp:.3f} dBm at {xc+1550:.2f} nm; per coupler {-peak/2:.3f} +- {sp/2:.3f} dB (fit only); "
          f"1 dB width {bw:.1f} nm; residual rms {np.sqrt(s2):.3f} dB (the fringes)")
    for n in (1, 4):
        print(f"  coupler-to-coupler scatter 0.25 dB per pair (Lab 9): one coupler from {n} loopback(s) +- {0.125/np.sqrt(n):.3f} dB; "
              f"if the two couplers of a pair differ by 0.2 dB, each estimate is off by 0.1 dB")
    return -peak / 2, sp / 2


def splitter():
    hdr("D3. splitter ratio from the MZI's extinction (Figure 40.1's MZI: Y-branches 0.48/0.52)")
    tr, lam, cal, lb, win = troughs()
    lin = 10 ** (cal / 10)
    F_ = 5.74
    def local(c0, sign):
        sel = win & (np.abs(lam - c0) <= F_ / 4)
        ph = 2 * np.pi * (lam[sel] - c0) / F_
        A = np.vstack([np.ones_like(ph), np.cos(ph), np.sin(ph)]).T
        a, b, c = np.linalg.lstsq(A, lin[sel], rcond=None)[0]
        return a + sign * np.hypot(b, c)
    ers = []
    for t in tr:
        if win[np.argmin(np.abs(lam - (t + F_ / 2)))]:
            ers.append(10 * np.log10(local(t + F_ / 2, +1) / local(t, -1)))
    ers = np.array(ers)
    er, se = ers.mean(), ers.std(ddof=1) / np.sqrt(ers.size)
    s = (1 + 10 ** (-er / 20)) / 2
    ss = np.log(10) / 40 * 10 ** (-er / 20) * se
    print(f"  {ers.size} fringes: extinction {er:.2f} +- {se:.2f} dB (spread {ers.std(ddof=1):.2f}); true 20 log10(1/0.04) = {20*np.log10(1/0.04):.2f}")
    print(f"  s = (1 + 10^(-ER/20)) / 2 = {s:.4f} +- {ss:.4f}  (true 0.48 or 0.52: the extinction cannot tell s from 1 - s)")
    for e in (20, 30, 40):
        print(f"  ER {e} dB -> s = {0.5 + 10**(-e/20)/2:.4f}; 1 dB of ER error there is {np.log(10)/40*10**(-e/20)*100:.3f} % of s")
    # two different splitters
    s1, s2 = 0.48, 0.50
    tmin = (np.sqrt(s1 * s2) - np.sqrt((1 - s1) * (1 - s2))) ** 2
    print(f"  splitters 0.48 and 0.50: extinction {-10*np.log10(tmin):.1f} dB, read as two equal splitters of {(1 + np.sqrt(tmin))/2:.4f}")
    # floor: noise floor 40 dB below the peak caps the readable extinction
    return er, se, s, ss


# ------------------------------------------------------------------ E. width and thickness from n_eff and n_g
def geometry():
    hdr("E. width and thickness from n_eff and n_g (finite-difference sensitivities, figsrc/ch40_fde.py)")
    d = json.load(open(os.path.join(HERE, "ch40_fde.json")))["sens"]
    s = d["sens"]
    S = np.array([[s["dneff_dW"], s["dneff_dt"]], [s["dng_dW"], s["dng_dt"]]])
    print(f"  dn_eff/dW {S[0,0]:.3e}, dn_eff/dt {S[0,1]:.3e}, dn_g/dW {S[1,0]:.3e}, dn_g/dt {S[1,1]:.3e} per nm "
          f"(femwell: {s['femwell_table38_2']['dneff_dW']:.2e}, {s['femwell_table38_2']['dneff_dt']:.2e}; Chapter 6 sweep dn_g/dW {s['femwell_dng_dW_ch06']:.3e})")
    print(f"  model at 500 x 220 nm: n_eff {d['runs']['nominal']['n_eff']:.4f}, n_g {d['runs']['nominal']['n_g']:.4f} (femwell 2.4458, 4.184)")
    dW, dt = -4.0, 3.0                                          # the chip of Figure 31.8
    dn = S @ np.array([dW, dt])
    print(f"  a chip {dW:+.0f} nm in width and {dt:+.0f} nm in thickness: Delta n_eff {dn[0]:+.5f}, Delta n_g {dn[1]:+.5f}")
    print(f"  resonance shift lambda Delta n_eff / n_g = {LAM*dn[0]/4.184:+.2f} nm")
    sl = 7.4e-3                                                 # nm: resonance known to 7.4 pm (0.1 K of stage)
    sne = 2.4458 * sl / LAM
    sng = 0.0004                                                # Lab 9's MZI
    Si = np.linalg.inv(S)
    cov = Si @ np.diag([sne ** 2, sng ** 2]) @ Si.T
    print(f"  measured with sigma n_eff {sne:.2e} (7.4 pm of resonance) and sigma n_g {sng}: sigma W {np.sqrt(cov[0,0]):.2f} nm, "
          f"sigma t {np.sqrt(cov[1,1]):.2f} nm, correlation {cov[0,1]/np.sqrt(cov[0,0]*cov[1,1]):+.2f}; det S {np.linalg.det(S):.3e}")
    for sng2 in (0.001, 0.002):
        c2 = Si @ np.diag([sne ** 2, sng2 ** 2]) @ Si.T
        print(f"  with sigma n_g {sng2}: sigma W {np.sqrt(c2[0,0]):.2f}, sigma t {np.sqrt(c2[1,1]):.2f} nm")
    # systematic: the model's n_g off by 0.002, or the silicon index off by 1e-3 (about 5 K)
    b = Si @ np.array([0.0, 0.002])
    print(f"  model n_g too high by 0.002: the solution moves by W {-b[0]:+.2f}, t {-b[1]:+.2f} nm")
    b2 = Si @ np.array([1.06e-3, 0.0])
    print(f"  silicon index off by 1e-3 (dn_eff ~ 1.06e-3): W {b2[0]:+.2f}, t {b2[1]:+.2f} nm")
    print(f"  a wrong resonance order in a 10 um ring moves n_eff by lambda/L = {1.55/(2*np.pi*10):.4f}")
    return S, dn, cov, Si, sne, sng


# ------------------------------------------------------------------ F. a compact model of the coupler from the gap series
def coupler_model():
    hdr("F. coupler compact model: ln kappa^2 = c0 - b g through Lab 9's three couplings")
    g = np.array([200.0, 250.0, 300.0]); k2 = np.array([1.250, 0.520, 0.214]) / 100
    rel = np.array([0.012, 0.012, 0.03])                        # relative errors of kappa^2 (illustrative, from the fits' scatter)
    y = np.log(k2); W = np.diag(1 / rel ** 2)
    A = np.vstack([np.ones(3), g]).T
    cov = np.linalg.inv(A.T @ W @ A); c = cov @ A.T @ W @ y
    print(f"  ln kappa^2 = {c[0]:.4f} {c[1]:+.6f} g;  falls {np.exp(-100*c[1]):.2f} times per 100 nm (+- {100*np.exp(-100*c[1])*np.sqrt(cov[1,1]):.2f})"
          f" (Chapter 9 model 5.75)")
    a = 10 ** (-2.01 * 2 * np.pi * 10e-4 / 20)
    k2c = 1 - a ** 2
    gc = (np.log(k2c) - c[0]) / c[1]
    J = np.array([-1 / c[1], -(np.log(k2c) - c[0]) / c[1] ** 2])
    sgc = np.sqrt(J @ cov @ J)
    sa = 10 ** (-2.02 * 2 * np.pi * 10e-4 / 20); dgl = (np.log(1 - sa ** 2) - np.log(k2c)) / c[1]
    print(f"  critical coupling at 2.01 dB/cm: kappa^2 {100*k2c:.3f} % at gap {gc:.1f} +- {sgc:.1f} nm (fit); +-0.01 dB/cm of loss moves it {abs(dgl):.1f} nm")
    for gg in (225.0, 275.0):
        v = np.array([1, gg]); pr = np.exp(v @ c); sp_ = pr * np.sqrt(v @ cov @ v)
        print(f"  predicted kappa^2 at {gg:.0f} nm: {100*pr:.3f} +- {100*sp_:.3f} %")
    # what a die-to-die thickness of 1.4 nm does to it (Chapter 31: d ln L_x / dt = 0.70 % per nm -> kappa^2 2 x)
    print(f"  thickness sigma 1.4 nm: kappa^2 x exp(-+2 x 0.00696 x 1.4) = {np.exp(2*0.00696*1.4):.3f}; width bias 5 nm per edge "
          f"(gap -10, width +10): kappa^2 x {np.exp(2*0.00065*10):.3f}")
    print(f"  equivalent gap error of the thickness term: {2*0.00696*1.4/(-c[1]):.1f} nm")
    return c, cov


# ------------------------------------------------------------------ G. laser L-I and photodiode
def laser(rng):
    hdr("G. laser L-I fits (Figure 39.4's model; measured through a fibre with -3 dB coupling known to +-0.5 dB)")
    ITH, ETA, V0, RS = 19.0, 0.21, 0.85, 5.0
    I = np.arange(0, 80.01, 0.25)
    s = 0.35
    Pf = ETA * s * np.log1p(np.exp((I - ITH) / s)) + 2e-4 * I
    kink = -0.25 * np.exp(-((I - 58) / 1.2) ** 2) * (I > 0)    # a small kink near 58 mA (illustrative)
    Pf = Pf + kink
    cpl = 10 ** (-0.3)
    Pm = cpl * Pf + rng.normal(0, 0.006, I.size)
    res = {}
    for lo, hi in ((1.2, 2.0), (1.3, 3.5), (1.05, 1.3), (1.6, 2.4)):
        sel = (I > lo * ITH) & (I < hi * ITH) & (np.abs(I - 58) > 4)
        A = np.vstack([I[sel], np.ones(sel.sum())]).T
        c, *_ = np.linalg.lstsq(A, Pm[sel], rcond=None)
        r = Pm[sel] - A @ c; s2 = r @ r / (sel.sum() - 2); cov = s2 * np.linalg.inv(A.T @ A)
        ith = -c[1] / c[0]
        J = np.array([c[1] / c[0] ** 2, -1 / c[0]]); sith = np.sqrt(J @ cov @ J)
        res[(lo, hi)] = (ith, sith, c[0], np.sqrt(cov[0, 0]))
        print(f"  fit {lo:.2f}-{hi:.1f} I_th: threshold {ith:.2f} +- {sith:.2f} mA, slope in the fibre {c[0]*1000:.1f} +- {np.sqrt(cov[0,0])*1000:.1f} mW/A")
    k = res[(1.3, 3.5)][2]
    print(f"  slope at the facet = slope in fibre / coupling: {k/cpl:.3f} W/A, +-0.5 dB of coupling -> {k/cpl*10**(-0.05):.3f}-{k/cpl*10**(0.05):.3f} W/A (+-12 %)")
    # second derivative
    Ps = np.convolve(Pm, np.ones(9) / 9, mode="same")
    d2 = np.gradient(np.gradient(Ps, I), I)
    sel = (I > 10) & (I < 30)
    print(f"  peak of d2L/dI2 (9-point smoothing): {I[sel][np.argmax(d2[sel])]:.2f} mA")
    Pc = np.convolve(cpl * Pf, np.ones(9) / 9, mode="same")
    d2c = np.gradient(np.gradient(Pc, I), I)
    print(f"  the same without noise: {I[sel][np.argmax(d2c[sel])]:.2f} mA; spread of the noisy peak over 200 noise draws:")
    pk = []
    for _ in range(200):
        Pn = np.convolve(cpl * Pf + rng.normal(0, 0.006, I.size), np.ones(9) / 9, mode="same")
        pk.append(I[sel][np.argmax(np.gradient(np.gradient(Pn, I), I)[sel])])
    print(f"    mean {np.mean(pk):.2f} mA, sd {np.std(pk):.2f} mA (the linear fit: +-0.01 mA)")
    dL = np.gradient(Ps, I)
    sel2 = (I > 30) & (I < 75)
    print(f"  dL/dI above threshold: {np.median(dL[sel2])*1000:.1f} mW/A, dipping to {dL[sel2].min()*1000:.1f} mW/A at {I[sel2][np.argmin(dL[sel2])]:.1f} mA (the kink)")
    return I, Pm, dL, res, cpl


def photodiode(rng):
    hdr("H. photodiode: responsivity through a coupler, and the bandwidth fit (Worked Example 21.1)")
    R, Id, gc, sgc = 0.9, 100e-9, 4.1, 0.125
    Pf = 10 ** (np.arange(-20, 1, 4) / 10) * 1e-3              # W in the fibre
    Pd = Pf * 10 ** (-gc / 10)
    Iph = R * Pd + Id + rng.normal(0, 2e-9, Pf.size)
    c = np.polyfit(Pf, Iph, 1)
    Rf = c[0]; Rc = Rf * 10 ** (gc / 10)
    print(f"  slope against fibre power {Rf:.4f} A/W; /coupler (4.1 dB) {Rc:.3f} A/W; intercept {c[1]*1e9:.0f} nA (dark current 100 nA)")
    print(f"  coupler known to +-{sgc} dB (one loopback) -> responsivity +-{100*(10**(sgc/10)-1):.1f} %; from Lab 9-style coupler scatter alone")
    # bandwidth: transit sinc and RC pole
    f = np.linspace(0.5, 80, 160)
    def H(f, frc, ft):
        tau = 0.443 / ft
        x = np.pi * f * tau
        return 10 * np.log10(np.sinc(x / np.pi) ** 2 / (1 + (f / frc) ** 2))
    meas = H(f, 102, 54) + rng.normal(0, 0.1, f.size)
    f3 = f[np.argmax(H(f, 102, 54) < -3)]
    r = least_squares(lambda p: H(f, *p) - meas, [60, 60], bounds=([5, 5], [500, 500]))
    J = r.jac; s2 = np.sum(r.fun ** 2) / (f.size - 2); cov = s2 * np.linalg.inv(J.T @ J)
    rho = cov[0, 1] / np.sqrt(cov[0, 0] * cov[1, 1])
    print(f"  model 3 dB bandwidth {f3:.1f} GHz (Chapter 21's root-sum-square estimate 48)")
    print(f"  fit to 0.1 dB noise, 0.5-80 GHz: f_RC {r.x[0]:.0f} +- {np.sqrt(cov[0,0]):.0f} GHz, f_t {r.x[1]:.1f} +- {np.sqrt(cov[1,1]):.1f} GHz, correlation {rho:+.2f}")
    f2 = np.linspace(0.5, 40, 80)
    meas2 = H(f2, 102, 54) + rng.normal(0, 0.1, f2.size)
    r2 = least_squares(lambda p: H(f2, *p) - meas2, [60, 60], bounds=([5, 5], [500, 500]))
    J = r2.jac; s2 = np.sum(r2.fun ** 2) / (f2.size - 2); cov2 = s2 * np.linalg.inv(J.T @ J)
    print(f"  fit only to 40 GHz: f_RC {r2.x[0]:.0f} +- {np.sqrt(cov2[0,0]):.0f} GHz, f_t {r2.x[1]:.1f} +- {np.sqrt(cov2[1,1]):.1f} GHz, "
          f"correlation {cov2[0,1]/np.sqrt(cov2[0,0]*cov2[1,1]):+.2f}")
    r3 = least_squares(lambda p: H(f2, 102, p[0]) - meas2, [60], bounds=([5], [500]))
    print(f"  fit to 40 GHz with f_RC fixed at 102 GHz (C and R from S11): f_t {r3.x[0]:.1f} GHz")
    for name, ff, fix in (("0.5-80 GHz", f, False), ("0.5-40 GHz", f2, False), ("0.5-40 GHz, f_RC fixed", f2, True)):
        rr = []
        for _ in range(200):
            m_ = H(ff, 102, 54) + rng.normal(0, 0.1, ff.size)
            if fix:
                q = least_squares(lambda p: H(ff, 102, p[0]) - m_, [60], bounds=([5], [500])).x
                rr.append((102.0, q[0]))
            else:
                rr.append(least_squares(lambda p: H(ff, *p) - m_, [60, 60], bounds=([5, 5], [500, 500])).x)
        rr = np.array(rr)
        print(f"  200 noise draws, {name}: f_RC {np.mean(rr[:,0]):.0f} +- {np.std(rr[:,0]):.0f} GHz, f_t {np.mean(rr[:,1]):.1f} +- {np.std(rr[:,1]):.1f} GHz")
    return f, meas, r.x, H


# ------------------------------------------------------------------ figures
def fig_ringfit(wt, dbl, dres):
    fig = plt.figure(figsize=(6.3, 2.5))
    a = fig.add_axes([0.075, 0.18, 0.24, 0.72])
    d = wt["deep (30 dB)"]
    bins = np.linspace(18, 42, 37)
    a.hist(d[False][:, 1], bins=bins, color=C1, alpha=0.75, label="fit in mW")
    a.hist(d[True][:, 1], bins=bins, color=C2, alpha=0.6, label="fit in dB")
    a.hist(d["w"][:, 1], bins=bins, histtype="step", color=INK, lw=0.9, label="weighted fit")
    a.axvline(30, color=INK, lw=0.7, ls=":")
    a.set_xlim(18, 42)
    finish(a, xlabel="fitted extinction (dB)", ylabel="number of fits")
    a.legend(loc="upper left", fontsize=6.0, handlelength=1.2)
    a.text(30.4, a.get_ylim()[1] * 0.97, "true 30 dB", fontsize=6.0, color=INK, va="top")
    tag(a, "a")
    b = fig.add_axes([0.41, 0.18, 0.24, 0.72])
    x, w, qq = dbl
    for split, col in ((0.0, INK), (0.5, C1), (1.5, C4)):
        y = doublet(x, w, qq, split * w / 2)
        b.plot(x * 1000, y, color=col, lw=1.0, label=f"split {split:g} FWHM")
    y = doublet(x, w, qq, 0.5 * w / 2)
    p, _ = fit_lor(x, y, False)
    b.plot(x * 1000, lor(x, *p), color=C1, lw=0.8, ls="--", label="one-Lorentzian fit")
    b.set_xlim(-20, 20); b.set_ylim(-0.03, 1.05)
    finish(b, xlabel="detuning (pm)", ylabel="transmission")
    b.legend(loc="lower left", fontsize=5.6, handlelength=1.4)
    tag(b, "b")
    c = fig.add_axes([0.745, 0.18, 0.24, 0.72])
    sp_ = np.array([r[0] for r in dres]); fw = np.array([r[1] for r in dres]); qi = np.array([r[3] for r in dres])
    c.plot(sp_, RINGS[300][0] / fw, "o-", color=C1, ms=3.5, label="fitted $Q_L$ / true")
    Qi_true = 2 * RINGS[300][2] / (1 + np.sqrt(10 ** (-1.670)))
    c.plot(sp_, qi / Qi_true, "s--", color=C2, ms=3.5, mfc="white", label="fitted $Q_i$ / true")
    c.axhline(1, color=INK, lw=0.6, ls=":")
    c.set_ylim(0.3, 1.1)
    finish(c, xlabel="splitting (linewidths)", ylabel="ratio")
    c.legend(loc="lower left", fontsize=5.8, handlelength=1.4)
    tag(c, "c")
    out(fig, "ch40_ringfit")


def fig_geom(S, dn, cov, Si, sne, sng):
    fig = plt.figure(figsize=(6.3, 2.6))
    a = fig.add_axes([0.08, 0.17, 0.4, 0.74])
    W = np.linspace(-9, 1, 50)
    # n_eff line: S00 W + S01 t = dn0 ;  n_g line: S10 W + S11 t = dn1
    t_ne = (dn[0] - S[0, 0] * W) / S[0, 1]; t_ng = (dn[1] - S[1, 0] * W) / S[1, 1]
    a.plot(W, t_ne, color=C1, label="$n_\\mathrm{eff}$ from the resonance")
    a.plot(W, t_ng, color=C2, label="$n_g$ from the FSR")
    for k in (-3, 3):
        a.plot(W, (dn[1] + k * sng - S[1, 0] * W) / S[1, 1], color=C2, lw=0.6, ls=":")
    ev, evec = np.linalg.eigh(cov)
    th = np.linspace(0, 2 * np.pi, 200)
    ell = (evec @ (3 * np.sqrt(ev)[:, None] * np.vstack([np.cos(th), np.sin(th)]))) + np.array([[-4.0], [3.0]])
    b_ = Si @ np.array([0.0, 0.002])
    a.plot([-4.0], [3.0], "o", ms=3.5, color=INK)
    a.plot([-4.0 - b_[0]], [3.0 - b_[1]], "s", ms=3.5, mfc="white", mec=C4)
    a.annotate("model $n_g$ 0.002 high", (-4.0 - b_[0], 3.0 - b_[1]), textcoords="offset points", xytext=(5, -8), fontsize=6.0, color=C4)
    a.set_xlim(-9, 1); a.set_ylim(-1, 7)
    finish(a, xlabel="width error ΔW (nm)", ylabel="thickness error Δt (nm)")
    a.legend(loc="upper right", fontsize=6.0)
    tag(a, "a")
    b = fig.add_axes([0.62, 0.17, 0.36, 0.74])
    lab = ["$n_\\mathrm{eff}$ per nm W", "$n_\\mathrm{eff}$ per nm t", "$n_g$ per nm W", "$n_g$ per nm t"]
    v = np.array([S[0, 0], S[0, 1], S[1, 0], S[1, 1]]) * 1e3
    yy = np.arange(4)[::-1]
    b.barh(yy, v, color=[C1, C1, C2, C2], height=0.55)
    for y_, v_ in zip(yy, v):
        b.text(v_ + (0.1 if v_ > 0 else -0.1), y_, f"{v_:+.2f}", va="center", ha="left" if v_ > 0 else "right", fontsize=6.3, color=INK)
    b.set_yticks(yy); b.set_yticklabels(lab, fontsize=6.6); b.axvline(0, color=INK, lw=0.6); b.grid(axis="y", visible=False)
    b.set_xlim(-2.8, 5.0)
    finish(b, xlabel="sensitivity (× 10$^{-3}$ per nm)")
    tag(b, "b")
    out(fig, "ch40_geom")


def fig_active(I, Pm, dL, lres, cpl, f, meas, fit, H):
    fig = plt.figure(figsize=(6.3, 2.6))
    a = fig.add_axes([0.08, 0.17, 0.36, 0.74])
    a.plot(I, Pm, ".", ms=1.6, color=C1, label="in the fibre")
    ith, sith, k, sk = lres[(1.3, 3.5)]
    xx = np.linspace(ith, 80, 10)
    a.plot(xx, k * (xx - ith), color=INK, lw=0.8, ls="--", label=f"fit: {ith:.2f} mA, {k*1000:.0f} mW/A")
    a.set_xlim(0, 80); a.set_ylim(-0.3, 7.5)
    finish(a, xlabel="current (mA)", ylabel="power (mW)")
    a2 = a.twinx()
    zz = (I > 22) & (I < 78)
    a2.plot(I[zz], 1000 * dL[zz], color=C4, lw=0.8)
    a2.set_ylim(0, 300); a2.set_ylabel("dL/dI (mW/A)", color=C4); a2.tick_params(axis="y", colors=C4); a2.grid(False)
    a2.spines["right"].set_visible(True); a2.spines["right"].set_color(C4)
    a2.annotate("kink", (58, 1000 * dL[np.argmin(np.abs(I - 58))]), textcoords="offset points", xytext=(6, -12), fontsize=6.2, color=C4)
    a.legend(loc="upper left", fontsize=6.0, handlelength=1.2)
    tag(a, "a")
    b = fig.add_axes([0.6, 0.17, 0.38, 0.74])
    b.plot(f, meas, ".", ms=2.2, color=C1, label="measured (synthetic)")
    b.plot(f, H(f, *fit), color=INK, lw=0.9, label=f"fit: $f_{{RC}}$ {fit[0]:.0f}, $f_t$ {fit[1]:.0f} GHz")
    b.plot(f, H(f, 1e6, fit[1]), color=C2, lw=0.8, ls="--", label="transit part")
    b.plot(f, H(f, fit[0], 1e6), color=C3, lw=0.8, ls=":", label="RC part")
    b.axhline(-3, color=MUTED, lw=0.6, ls=":")
    b.set_xlim(0, 80); b.set_ylim(-9, 1)
    finish(b, xlabel="frequency (GHz)", ylabel="O/E response (dB)")
    b.legend(loc="lower left", fontsize=5.8, handlelength=1.4)
    tag(b, "b")
    out(fig, "ch40_active")


if __name__ == "__main__":
    rng = np.random.default_rng(40)
    wt = weighting(rng)
    intrinsic()
    dres, dbl = doublets(rng)
    tr, ng, lc, gfit = group_index()
    coupler_eff()
    splitter()
    S, dn, cov, Si, sne, sng = geometry()
    coupler_model()
    I, Pm, dL, lres, cpl = laser(rng)
    f, meas, fit, H = photodiode(rng)
    fig_ringfit(wt, dbl, dres)
    fig_geom(S, dn, cov, Si, sne, sng)
    fig_active(I, Pm, dL, lres, cpl, f, meas, fit, H)
