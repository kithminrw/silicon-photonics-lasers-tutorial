"""Lab 19: turning a life test into a lifetime (Section 30.5).

A synthetic accelerated life test: 30 lasers at each of three junction temperatures (105, 125 and 145 degC) and 1.5
times the use current, for 6000 h, drawn from the wear-out population of Worked Example 30.3 (lognormal, median
1.064e6 h at 40 degC, sigma = 0.618, Ea = 0.61 eV; current exponent 2). Lasers that reach end of life are failures,
the rest are censored at 6000 h. The script

  A  draws the test and plots each group on lognormal probability paper (Bernard's median ranks);
  B  fits each group by maximum likelihood with its survivors, and without them;
  C  fits all three groups at once with an Arrhenius-lognormal model (one sigma, ln t50 = a + (Ea/k)/T) and moves the
     median life to 40 degC, with a one-sided 90 % lower bound from the profile likelihood;
  D  plans a qualification test: how many lasers a zero-failure test at 85 degC needs to show a 10-year B1 life.

NumPy and Matplotlib only.  Run:  python lab19_lifetest.py
"""
import math
import numpy as np
import matplotlib.pyplot as plt

KB, C2K, HYR = 8.617e-5, 273.15, 8766.0
T50_40, SIG, EA = 1.064e6, 0.618, 0.61            # the population (Worked Example 30.3)
I_RATIO, N_CUR = 1.5, 2.0                         # stress current over use current, current exponent
TEMPS, N_EACH, T_TEST, SEED = (105.0, 125.0, 145.0), 30, 6000.0, 6
CL1 = 1.642                                       # chi-square(0.80; 1): one-sided 90 % bound


# ---------------------------------------------------------------------------------------------------------
# helpers: normal distribution, likelihood, a small Nelder-Mead minimiser
# ---------------------------------------------------------------------------------------------------------
_erfc = np.vectorize(math.erfc)


def Phi(z):
    return 0.5 * _erfc(-np.asarray(z, float) / math.sqrt(2))


def log_surv(z):
    """ln(1 - Phi(z)), with the asymptotic form for large z."""
    z = np.asarray(z, float)
    out = np.log(np.clip(1 - Phi(np.minimum(z, 6)), 1e-300, None))
    big = z > 6
    out[big] = -0.5 * z[big] ** 2 - 0.5 * math.log(2 * math.pi) - np.log(z[big])
    return out


def loglik(mu, s, tf, tc):
    """Right-censored lognormal log-likelihood. mu may be one value or one per laser."""
    if s <= 0.02:
        return -1e300
    mu_f, mu_c = (mu, mu) if np.ndim(mu) == 0 else mu
    zf = (np.log(tf) - mu_f) / s
    ll = np.sum(-0.5 * zf ** 2 - 0.5 * math.log(2 * math.pi) - np.log(s * tf))
    if len(tc):
        ll += np.sum(log_surv((np.log(tc) - mu_c) / s))
    return float(ll)


def nelder_mead(f, x0, step, iters=400):
    n = len(x0); P = [np.array(x0, float)] + [np.array(x0, float) + np.eye(n)[i] * step[i] for i in range(n)]
    V = [f(p) for p in P]
    for _ in range(iters):
        o = np.argsort(V); P = [P[i] for i in o]; V = [V[i] for i in o]
        c = np.mean(P[:-1], axis=0); xr = 2 * c - P[-1]; fr = f(xr)
        if fr < V[0]:
            xe = 3 * c - 2 * P[-1]; fe = f(xe); P[-1], V[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < V[-2]:
            P[-1], V[-1] = xr, fr
        else:
            xc = 0.5 * (c + P[-1]); fc = f(xc)
            if fc < V[-1]:
                P[-1], V[-1] = xc, fc
            else:
                P = [P[0]] + [P[0] + 0.5 * (p - P[0]) for p in P[1:]]; V = [f(p) for p in P]
    i = int(np.argmin(V)); return P[i], V[i]


def af_temp(T_use, T_stress, ea=EA):
    return math.exp(ea / KB * (1 / (T_use + C2K) - 1 / (T_stress + C2K)))


def hazard(t, t50, s):
    z = math.log(t / t50) / s
    return math.exp(-z * z / 2) / math.sqrt(2 * math.pi) / (s * t * math.exp(float(log_surv([z])[0])))


def ranks(r, n):
    return (np.arange(1, r + 1) - 0.3) / (n + 0.4)          # Bernard's approximation to the median ranks


# ---------------------------------------------------------------------------------------------------------
# Part A. Draw the test
# ---------------------------------------------------------------------------------------------------------
def draw_test(seed=SEED):
    rng = np.random.default_rng(seed)
    groups = []
    for T in TEMPS:
        t50 = T50_40 / (af_temp(40.0, T) * I_RATIO ** N_CUR)
        t = t50 * np.exp(SIG * rng.standard_normal(N_EACH))
        groups.append(dict(T=T, t50_true=t50, tf=np.sort(t[t <= T_TEST]), tc=np.full(int(np.sum(t > T_TEST)), T_TEST)))
    return groups


# ---------------------------------------------------------------------------------------------------------
# Part B. One group at a time
# ---------------------------------------------------------------------------------------------------------
def fit_group(tf, tc):
    x, v = nelder_mead(lambda p: -loglik(p[0], p[1], tf, tc), [math.log(np.median(np.r_[tf, tc])), 0.7], [0.5, 0.2])
    return x[0], x[1], -v


def fit_failures_only(tf):
    lt = np.log(tf); return float(np.mean(lt)), float(np.std(lt, ddof=1))


# ---------------------------------------------------------------------------------------------------------
# Part C. All groups together: ln t50(T) = mu40 + b (1/T - 1/T40), one sigma
# ---------------------------------------------------------------------------------------------------------
X40 = 1 / (40.0 + C2K)


def joint_ll(mu40, b, s, groups):
    ll = 0.0
    for g in groups:
        mu = mu40 + b * (1 / (g["T"] + C2K) - X40)
        ll += loglik(mu, s, g["tf"], g["tc"])
    return ll


def fit_joint(groups):
    x, v = nelder_mead(lambda p: -joint_ll(p[0], p[1], p[2], groups), [math.log(1e5), 7000.0, 0.7], [1.0, 1000.0, 0.2], iters=800)
    return x, -v


def profile_low_mu40(groups, x, llmax):
    def prof(mu40):
        y, v = nelder_mead(lambda p: -joint_ll(mu40, p[0], p[1], groups), [x[1], x[2]], [500.0, 0.1], iters=300)
        return -v
    lo, hi = x[0] - 3.0, x[0]
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if 2 * (llmax - prof(mid)) > CL1 else (lo, mid)
    return (lo + hi) / 2


# ---------------------------------------------------------------------------------------------------------
# Part D. A zero-failure qualification plan
# ---------------------------------------------------------------------------------------------------------
def lasers_needed(T_test_h, af, s, t_b=10 * HYR, z_b=-2.3263, cl=0.90):
    """Zero-failure lasers to show that at most 1 % fail by t_b (B1 life), with confidence cl."""
    t50_req = t_b * math.exp(-s * z_b)
    F = float(Phi(math.log(T_test_h * af / t50_req) / s))
    return math.log(1 - cl) / math.log(1 - F)


def _erfinv(y):
    x = 0.0 if abs(y) < 0.5 else math.copysign(math.sqrt(-math.log((1 - abs(y)) / 2)), y)
    for _ in range(60):
        x -= (math.erf(x) - y) / (2 / math.sqrt(math.pi) * math.exp(-x * x))
    return x


if __name__ == "__main__":
    groups = draw_test()
    print("Checkpoint A")
    for g in groups:
        print(f"  {g['T']:.0f} C: true t50 at the stress {g['t50_true']:.0f} h; {len(g['tf'])} failures, {len(g['tc'])} survivors")
    print("Checkpoint B")
    for g in groups:
        mu, s, _ = fit_group(g["tf"], g["tc"]); mn, sn = fit_failures_only(g["tf"])
        g["fit"] = (mu, s)
        print(f"  {g['T']:.0f} C: with survivors t50 {math.exp(mu):.0f} h, sigma {s:.3f}; failures only t50 {math.exp(mn):.0f} h, sigma {sn:.3f}")
    x, llmax = fit_joint(groups)
    mu40_lo = profile_low_mu40(groups, x, llmax)
    ea_fit, s_fit = x[1] * KB, x[2]
    t40 = math.exp(x[0]) * I_RATIO ** N_CUR; t40_lo = math.exp(mu40_lo) * I_RATIO ** N_CUR
    print("Checkpoint C")
    print(f"  Ea {ea_fit:.3f} eV, sigma {s_fit:.3f}; t50 at 40 C and the use current {t40:.3g} h ({t40/HYR:.0f} years), "
          f"90 % lower bound {t40_lo:.3g} h ({t40_lo/HYR:.0f} years)")
    for nm, t50, s in (("estimate", t40, s_fit), ("lower bound", t40_lo, s_fit), ("true", T50_40, SIG)):
        print(f"  {nm}: wear-out at 10 years {hazard(10*HYR, t50, s)*1e9:.2f} FIT, at 15 years {hazard(15*HYR, t50, s)*1e9:.1f} FIT")
    print("Checkpoint D")
    af85 = af_temp(40.0, 85.0, ea_fit)
    for TT in (2000.0, 5000.0, 10000.0):
        print(f"  zero-failure test at 85 C for {TT:.0f} h (AF {af85:.1f}): {lasers_needed(TT, af85, s_fit):.0f} lasers")

    fig, (a, b, c) = plt.subplots(1, 3, figsize=(12, 3.8))
    zq = lambda F: math.sqrt(2) * np.vectorize(_erfinv)(2 * np.asarray(F) - 1)
    tt = np.logspace(2.5, 5, 200)
    for g, col in zip(groups, ("tab:blue", "tab:orange", "tab:red")):
        r = len(g["tf"]); a.plot(g["tf"], zq(ranks(r, N_EACH)), "o", color=col, ms=4, label=f"{g['T']:.0f} °C: {r} of {N_EACH} failed")
        mu = x[0] + x[1] * (1 / (g["T"] + C2K) - X40); a.plot(tt, (np.log(tt) - mu) / x[2], color=col, lw=1)
    a.axvline(T_TEST, color="gray", ls=":"); a.set_xscale("log"); a.set_xlim(300, 1e5)
    ticks = [0.01, 0.1, 0.5, 0.9, 0.99]; a.set_yticks(zq(ticks)); a.set_yticklabels([f"{100*v:g}" for v in ticks]); a.set_ylim(zq(0.005), zq(0.995))
    a.set_xlabel("Time to end of life (h)"); a.set_ylabel("Failed (%)"); a.set_title("A. Three groups, joint fit"); a.legend(fontsize=8)
    invT = np.linspace(1 / (150 + C2K), X40, 100)
    b.semilogy(1000 * invT, np.exp(x[0] + x[1] * (invT - X40)) * I_RATIO ** N_CUR, "k-", lw=1, label=f"joint fit, Ea = {ea_fit:.2f} eV")
    for g, col in zip(groups, ("tab:blue", "tab:orange", "tab:red")):
        b.plot(1000 / (g["T"] + C2K), math.exp(g["fit"][0]) * I_RATIO ** N_CUR, "o", color=col)
    b.plot(1000 * X40, t40_lo, "v", color="k", label="90 % lower bound at 40 °C")
    b.plot(1000 * X40, T50_40, "s", mfc="none", color="g", label="true, 40 °C")
    b.set_xlabel("1000 / T (1/K)"); b.set_ylabel("Median life at the use current (h)"); b.set_title("B. Arrhenius extrapolation"); b.legend(fontsize=8)
    yrs = np.linspace(1, 25, 100)
    for nm, t50, s, st in (("estimate", t40, s_fit, "-"), ("90 % lower bound", t40_lo, s_fit, "--"), ("true", T50_40, SIG, ":")):
        c.semilogy(yrs, [hazard(y * HYR, t50, s) * 1e9 for y in yrs], st, label=nm)
    c.set_ylim(0.01, 1e4); c.set_xlabel("Years at 40 °C"); c.set_ylabel("Wear-out rate (FIT)"); c.set_title("C. What the test predicts"); c.legend(fontsize=8)
    fig.tight_layout(); fig.savefig("lab19_lifetest.png", dpi=110); print("wrote lab19_lifetest.png")

