"""Section 30.5: turning a life test into a lifetime (Worked Example 30.4 and Figure 30.5).

    ~/opt/anaconda3/envs/gmid/bin/python3 figsrc/ch30_lifetest.py

NumPy and math only. A synthetic high-stress test: 30 lasers drawn from the wear-out population of Worked Example 30.3
(lognormal, t50 = 1.064e6 h at 40 degC, sigma = 0.618, Ea = 0.61 eV), run at a 125 degC junction and 1.5 times the use
current (current exponent n = 2) for 3000 h. Lasers that reach end of life during the test are failures; the rest are
right-censored at 3000 h. The script fits the lognormal by maximum likelihood with the survivors included, compares a
fit to the failures alone, finds a one-sided 90 % lower bound on t50 from the profile likelihood, and translates both
to 40 degC. Panel (b) is a test plan: how many lasers a zero-failure test needs to demonstrate a 10-year B1 life.
Writes figsrc/ch30_lifetest.json (the sample, for the demo) and assets/figs/ch30_lifetest.svg.
"""
import os, json, math
import numpy as np
from figstyle import *
from geomstyle import save

HERE = os.path.dirname(os.path.abspath(__file__))
KB, C2K, H_YR = 8.617e-5, 273.15, 8766.0
EA, T50_40, SIG = 0.61, 1.064e6, 0.618                 # Worked Example 30.3
T_STRESS, I_RATIO, N_CUR = 125.0, 1.5, 2.0
N_LASERS, T_TEST, SEED = 30, 3000.0, 7
CL1 = 1.642                                            # chi-square(0.80; 1): one-sided 90 % profile bound


def Phi(z):
    return 0.5 * np.vectorize(math.erfc)(-np.asarray(z, float) / math.sqrt(2))


def phi(z):
    return np.exp(-np.asarray(z, float) ** 2 / 2) / math.sqrt(2 * math.pi)


def af_temp(T_use, T_stress, Ea=EA):
    return math.exp(Ea / KB * (1 / (T_use + C2K) - 1 / (T_stress + C2K)))


AF = af_temp(40.0, T_STRESS) * I_RATIO ** N_CUR


def loglik(mu, s, tf, tc):
    """Right-censored lognormal log-likelihood: failures at tf, survivors at tc."""
    if s <= 0:
        return -np.inf
    zf = (np.log(tf) - mu) / s
    zc = (np.log(tc) - mu) / s
    return float(np.sum(np.log(phi(zf)) - np.log(s * tf)) + np.sum(np.log(np.clip(1 - Phi(zc), 1e-300, None))))


def nelder_mead(f, x0, step, iters=400):
    """Minimise f by the Nelder-Mead simplex (enough for two or three parameters)."""
    n = len(x0); pts = [np.array(x0, float)] + [np.array(x0, float) + np.eye(n)[i] * step[i] for i in range(n)]
    vals = [f(p) for p in pts]
    for _ in range(iters):
        order = np.argsort(vals); pts = [pts[i] for i in order]; vals = [vals[i] for i in order]
        c = np.mean(pts[:-1], axis=0); xr = c + (c - pts[-1]); fr = f(xr)
        if fr < vals[0]:
            xe = c + 2 * (c - pts[-1]); fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]:
            pts[-1], vals[-1] = xr, fr
        else:
            xc = c + 0.5 * (pts[-1] - c); fc = f(xc)
            if fc < vals[-1]:
                pts[-1], vals[-1] = xc, fc
            else:
                pts = [pts[0]] + [pts[0] + 0.5 * (p - pts[0]) for p in pts[1:]]; vals = [f(p) for p in pts]
    i = int(np.argmin(vals)); return pts[i], vals[i]


def mle(tf, tc):
    x, v = nelder_mead(lambda p: -loglik(p[0], p[1], tf, tc), [math.log(np.median(np.r_[tf, tc])), 0.8], [0.5, 0.2])
    return x[0], x[1], -v


def profile_low(tf, tc, mu_hat, ll_max):
    """One-sided 90 % lower bound on mu = ln t50 from the profile likelihood."""
    def prof(mu):
        x, v = nelder_mead(lambda p: -loglik(mu, p[0], tf, tc), [0.7], [0.2], iters=200)
        return -v
    lo, hi = mu_hat - 3.0, mu_hat
    for _ in range(50):
        mid = (lo + hi) / 2
        (lo, hi) = (mid, hi) if 2 * (ll_max - prof(mid)) > CL1 else (lo, mid)
    return (lo + hi) / 2


def hazard(t, t50, s):
    z = math.log(t / t50) / s
    return float(phi(z) / (s * t * (1 - Phi(z)))), float(Phi(z))


def n_zero_fail(T_test, af, s, t_b=10 * H_YR, frac=0.01, cl=0.90):
    """Lasers a zero-failure test of T_test hours (acceleration af) needs to show B(frac) >= t_b with confidence cl."""
    zq = -2.3263478740 if frac == 0.01 else float(np.interp(frac, [0.001, 0.01], [-3.0902, -2.3263]))
    t50_req = t_b * math.exp(-s * zq)
    F = Phi(np.log(np.asarray(T_test) * af / t50_req) / s)
    return math.log(1 - cl) / np.log(1 - F), t50_req


def main():
    t50_s = T50_40 / AF
    rng = np.random.default_rng(SEED)
    z = rng.standard_normal(N_LASERS)
    t = t50_s * np.exp(SIG * z)
    tf = np.sort(t[t <= T_TEST]); tc = np.full(int(np.sum(t > T_TEST)), T_TEST)
    r = len(tf)
    mu, s, llmax = mle(tf, tc)
    mu_lo = profile_low(tf, tc, mu, llmax)
    mu_n, s_n = float(np.mean(np.log(tf))), float(np.std(np.log(tf), ddof=1))
    print(f"AF to 40 C: temperature {af_temp(40.0, T_STRESS):.1f} x current {I_RATIO**N_CUR:.2f} = {AF:.1f}; true t50 at stress {t50_s:.0f} h")
    print(f"sample: {r} failures in {T_TEST:.0f} h, {len(tc)} survivors; failure times {np.round(tf).astype(int).tolist()}")
    print(f"failures only: t50 {math.exp(mu_n):.0f} h, sigma {s_n:.3f}")
    print(f"MLE with survivors: t50 {math.exp(mu):.0f} h, sigma {s:.3f}; 90 % lower bound on t50 {math.exp(mu_lo):.0f} h")
    for nm, m_, s_ in (("true", math.log(t50_s), SIG), ("MLE", mu, s), ("lower", mu_lo, s), ("naive", mu_n, s_n)):
        t50_40 = math.exp(m_) * AF
        h10, F10 = hazard(10 * H_YR, t50_40, s_)
        print(f"  {nm:6s}: t50 at 40 C {t50_40:.3g} h ({t50_40/H_YR:.0f} y); at 10 y {h10*1e9:.2f} FIT, {F10*100:.4f} % failed")
    # planning numbers
    af85 = af_temp(40.0, 85.0)
    for s_ in (0.5, SIG, 1.0):
        n5, t50r = n_zero_fail(5000.0, af85, s_)
        print(f"plan: sigma {s_}: t50 needed {t50r:.3g} h; zero-failure lasers for 5000 h at 85 C (AF {af85:.1f}): {float(n5):.0f}")
    for TT in (1000.0, 2000.0, 5000.0, 10000.0):
        print(f"plan T={TT:.0f} h at 85 C:", ", ".join(f"sigma {s_}: {float(n_zero_fail(TT, af85, s_)[0]):.0f}" for s_ in (0.5, SIG, 1.0)),
              f"| 0.4 eV (AF {af_temp(40.0, 85.0, 0.4):.1f}): {float(n_zero_fail(TT, af_temp(40.0, 85.0, 0.4), SIG)[0]):.0f}")
    json.dump({"af": AF, "t_test": T_TEST, "n": N_LASERS, "fail": [round(float(x), 1) for x in tf], "t50_true_stress": t50_s,
               "mle": [math.exp(mu), s], "low": math.exp(mu_lo), "naive": [math.exp(mu_n), s_n], "z": [round(float(x), 5) for x in z]},
              open(os.path.join(HERE, "ch30_lifetest.json"), "w"), indent=1)

    fig = plt.figure(figsize=(6.3, 2.75))
    a = fig.add_axes([0.085, 0.17, 0.39, 0.74]); b = fig.add_axes([0.6, 0.17, 0.38, 0.74])
    # (a) lognormal probability plot (probit scale)
    pp = (np.arange(1, r + 1) - 0.3) / (N_LASERS + 0.4)                         # Bernard's median ranks, n = 30
    zq = lambda F: np.sqrt(2) * np.vectorize(lambda x: _erfinv(2 * x - 1))(F)
    a.plot(tf, zq(pp), "o", color=RED, ms=3.5, zorder=4, label=f"{r} failures")
    tt = np.logspace(2.5, 5, 200)
    a.plot(tt, (np.log(tt) - mu_n) / s_n, color=MUTED, lw=1.0, ls=(0, (3, 2)), label="fit to failures only")
    a.plot(tt, (np.log(tt) - mu) / s, color=INK, lw=1.2, label="fit with survivors (MLE)")
    a.plot(tt, (np.log(tt) - math.log(t50_s)) / SIG, color=TEAL, lw=0.8, ls=(0, (1, 1.5)), label="population drawn from")
    a.axvspan(T_TEST, 1e5, color=GRID, alpha=0.6, lw=0, zorder=0)
    a.annotate(f"{len(tc)} still running\nat {T_TEST:.0f} h", xy=(T_TEST * 1.04, zq(0.12)), xytext=(T_TEST * 3.3, zq(0.12)),
               fontsize=6.0, color=INK, va="center", arrowprops=dict(arrowstyle="<|-", color=INK, lw=0.6))
    ticks = [0.01, 0.05, 0.2, 0.5, 0.8, 0.95, 0.99]
    a.set_yticks(zq(np.array(ticks))); a.set_yticklabels([f"{100*x:g}" for x in ticks])
    a.set_xscale("log"); a.set_xlim(300, 1e5); a.set_ylim(zq(0.005), zq(0.995))
    finish(a, "Time to end of life at the stress (h)", "Failed (%)", legend=True, loc="upper left")
    a.legend(loc="upper left", fontsize=5.6)
    tag(a, "a")
    # (b) zero-failure test plan
    T = np.logspace(3, 4.3, 120)
    for s_, col in ((0.5, BLUE), (SIG, INK), (1.0, RED)):
        n_, _ = n_zero_fail(T, af85, s_)
        b.loglog(T, n_, color=col, label=f"85 °C, σ = {s_:g}")
    n_, _ = n_zero_fail(T, af_temp(40.0, 85.0, 0.4), SIG)
    b.loglog(T, n_, color=INK, ls=(0, (3, 2)), lw=1.0, label=f"85 °C, σ = {SIG:g}, 0.4 eV")
    n5, _ = n_zero_fail(5000.0, af85, SIG)
    b.plot([5000], [float(n5)], "o", color=INK, ms=3.5)
    b.annotate(f"{float(n5):.0f} lasers", xy=(5000, float(n5)), xytext=(5600, float(n5) * 2.4), fontsize=6.0, color=INK,
               arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.6, shrinkB=2))
    b.set_xlim(1e3, 2e4); b.set_ylim(30, 3e5)
    finish(b, "Test time with no failure (h)", "Lasers needed for a 10-year B1 life", legend=True, loc="upper right")
    b.legend(loc="upper right", fontsize=5.6)
    tag(b, "b")
    save(fig, "ch30_lifetest")


def _erfinv(y):
    """Inverse error function by Newton steps on math.erf (adequate for plotting)."""
    x = 0.0 if abs(y) < 0.5 else math.copysign(math.sqrt(-math.log((1 - abs(y)) / 2)), y)
    for _ in range(60):
        x -= (math.erf(x) - y) / (2 / math.sqrt(math.pi) * math.exp(-x * x))
    return x


if __name__ == "__main__":
    main()
