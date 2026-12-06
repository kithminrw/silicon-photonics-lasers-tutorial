"""Section 5.7 (what a mode is): numbers, Figure 5.7 and a check of the modedecomp demo.

Run from the repository root:   python -I -X utf8 figsrc/ch05_modes.py
Writes assets/figs/ch05_modedecomp.svg and prints every number that Section 5.7, Worked Example 5.3, Figure 5.7 and
the demo (_includes/demos/modedecomp.html) quote.

The guide is a symmetric slab, 2 um of silicon (3.476) in oxide (1.444) at 1550 nm, TE: V = 25.6, nine guided modes,
solved exactly with slab_modes of part2_figs.py. A launched field E_in(x) is a Gaussian of waist w0 (field
exp(-(x - x0)^2/w0^2)), offset x0 and tilted by alpha inside the silicon (phase exp(-j k0 n1 sin(alpha) (x - x0))).
Its share in mode m is the overlap integral eta_m = |int E_in E_m dx|^2 / (int |E_in|^2 dx int E_m^2 dx); the rest
radiates. Down the guide the guided part is sum_m c_m E_m(x) exp(-j beta_m z).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from geomstyle import MAT, FIELD_CMAP, save
from part2_figs import slab_modes

N1, N2, LAM, D = 3.476, 1.444, 1.55, 2.0
K0 = 2 * np.pi / LAM
A = D / 2


def modes():
    ne = np.array(slab_modes(N1, N2, N2, D, LAM))
    return ne, K0 * ne


def profile(ne, m, x):
    """Normalised TE mode m (int E^2 dx = 1) of the symmetric film |x| <= A, from the exact closed form."""
    ka, g = K0 * np.sqrt(N1**2 - ne**2), K0 * np.sqrt(ne**2 - N2**2)
    if m % 2 == 0:
        f = np.where(np.abs(x) <= A, np.cos(ka * x), np.cos(ka * A) * np.exp(-g * (np.abs(x) - A)))
        nrm = A + np.sin(2 * ka * A) / (2 * ka) + np.cos(ka * A)**2 / g
    else:
        f = np.where(np.abs(x) <= A, np.sin(ka * x), np.sign(x) * np.sin(ka * A) * np.exp(-g * (np.abs(x) - A)))
        nrm = A - np.sin(2 * ka * A) / (2 * ka) + np.sin(ka * A)**2 / g
    return f / np.sqrt(nrm)


def gauss(x, w0, x0=0.0, tilt=0.0):
    return np.exp(-((x - x0) / w0)**2) * np.exp(-1j * K0 * N1 * np.sin(np.radians(tilt)) * (x - x0))


X = np.linspace(-12, 12, 48001)
DX = X[1] - X[0]
NE, BETA = modes()
PHI = np.array([profile(ne, m, X) for m, ne in enumerate(NE)])


def coeffs(w0, x0=0.0, tilt=0.0):
    """Amplitudes c_m (input normalised to int |E|^2 dx = 1) and shares eta_m = |c_m|^2."""
    e = gauss(X, w0, x0, tilt)
    e = e / np.sqrt(np.sum(np.abs(e)**2) * DX)
    c = PHI @ e * DX
    return c, np.abs(c)**2


def field(c, x, z):
    """Guided part of the field on a grid: rows x, columns z."""
    ph = np.exp(-1j * np.outer(BETA, z))                       # modes x z
    pr = np.array([profile(ne, m, x) for m, ne in enumerate(NE)])
    return (pr * c[:, None]).T @ ph


def numbers():
    V = K0 * D * np.sqrt(N1**2 - N2**2)
    print(f"[slab] 2 um Si in SiO2 at 1550 nm, TE: V = {V:.2f} (V/pi = {V/np.pi:.2f}), {len(NE)} guided modes")
    print("       n_eff:", " ".join(f"{n:.4f}" for n in NE))
    ang = np.degrees(np.arccos(NE / N1))
    print("       ray angle from the axis (deg):", " ".join(f"{a:.1f}" for a in ang),
          f"; guided only below {90 - np.degrees(np.arcsin(N2 / N1)):.1f}")
    print(f"       orthogonality: largest |int E_m E_m' dx| for m != m' = {np.abs(PHI @ PHI.T * DX - np.eye(len(NE))).max():.1e}")
    Lpi = np.pi / (BETA[0] - BETA[1])
    print(f"[beat] L_pi = pi/(beta0 - beta1) = lambda/(2 dn) = {LAM:.2f}/(2 x {NE[0]-NE[1]:.4f}) = {Lpi:.2f} um; "
          f"2 L_pi = {2*Lpi:.2f}; 3 L_pi = {3*Lpi:.2f}; TE0-TE2 beat 2pi/(b0-b2) = {2*np.pi/(BETA[0]-BETA[2]):.2f} um")
    We = D + LAM / (np.pi * np.sqrt(N1**2 - N2**2))
    print(f"       quadratic estimate 4 n1 We^2/(3 lambda) with We = {We:.3f} um: {4*N1*We**2/(3*LAM):.2f} um")
    out = {}
    for name, w0, x0, t in (("centred", 0.5, 0.0, 0.0), ("offset", 0.5, 0.5, 0.0), ("tilted", 0.3, 0.0, 20.0),
                            ("demo default", 0.4, 0.4, 0.0)):
        c, s = coeffs(w0, x0, t)
        out[name] = s
        print(f"[launch {name}] w0 {w0} um, x0 {x0} um, tilt {t} deg: guided {100*s.sum():.2f} %, radiated {100*(1-s.sum()):.2f} %")
        print("       shares (%):", " ".join(f"TE{m} {100*v:.1f}" for m, v in enumerate(s) if v > 5e-4))
    from scipy.optimize import minimize_scalar
    r = minimize_scalar(lambda w: -coeffs(w)[1][0], bounds=(0.3, 1.5), method="bounded")
    print(f"[match] best waist for TE0: w0 = {r.x:.3f} um, share {100*coeffs(r.x)[1][0]:.2f} %, "
          f"guided {100*coeffs(r.x)[1].sum():.2f} %")
    for t, w0 in ((60, 0.3), (70, 0.3), (70, 0.6), (75, 0.6)):
        s = coeffs(w0, 0, t)[1]
        print(f"[tilt] {t} deg, w0 {w0}: guided {100*s.sum():.1f} %, radiated {100*(1-s.sum()):.1f} %")
    # how much of the offset beam crosses to the other half of the film after L_pi
    c, s = coeffs(0.5, 0.5, 0.0)
    xx = np.linspace(-3, 3, 6001)
    for z in (0.0, Lpi, 2 * Lpi):
        e = field(c, xx, np.array([z]))[:, 0]; p = np.abs(e)**2
        print(f"[offset beam] z = {z:5.2f} um: share of the guided power in the upper half x > 0: {p[xx > 0].sum()/p.sum()*100:.1f} %")
    return out


def demo_port(w0, x0, tilt):
    """The demo's own arithmetic: grid from -10 to 10 um in 0.005 um steps, rectangle rule."""
    x = np.arange(-10, 10 + 1e-9, 0.005); dx = 0.005
    e = gauss(x, w0, x0, tilt); e /= np.sqrt(np.sum(np.abs(e)**2) * dx)
    pr = np.array([profile(ne, m, x) for m, ne in enumerate(NE)])
    s = np.abs(pr @ e * dx)**2
    return s


def fig_modedecomp(shares):
    Lpi = np.pi / (BETA[0] - BETA[1]); Lz = 3 * Lpi
    fig = plt.figure(figsize=(6.3, 4.6))
    gs = fig.add_gridspec(3, 1, height_ratios=[1.25, 1, 1], hspace=0.62)
    a = fig.add_subplot(gs[0])
    cats = list(range(len(NE))) + [len(NE)]
    sets = (("centred, $w_0$ = 0.5 µm", shares["centred"], C1), ("offset 0.5 µm", shares["offset"], C2),
            ("tilted 20°, $w_0$ = 0.3 µm", shares["tilted"], C3))
    bw = 0.27
    for k, (lab, s, col) in enumerate(sets):
        vals = np.r_[s, 1 - s.sum()] * 100
        a.bar(np.array(cats) + (k - 1) * bw, vals, bw, color=col, label=lab, lw=0)
    a.set_xticks(cats); a.set_xticklabels([f"TE{m}" for m in range(len(NE))] + ["rad."])
    a.set_ylim(0, 100); a.set_yticks([0, 25, 50, 75, 100])
    a.grid(axis="x", visible=False)
    finish(a, None, "Power (%)", legend=True, loc="upper right")
    tag(a, "a")
    x = np.linspace(-1.6, 1.6, 321); z = np.linspace(0, Lz, 1201)
    for ax, key, w0, x0, t, lt in ((fig.add_subplot(gs[1]), "offset", 0.5, 0.5, 0.0, "b"),
                                   (fig.add_subplot(gs[2]), "tilted", 0.3, 0.0, 20.0, "c")):
        c, s = coeffs(w0, x0, t)
        I = np.abs(field(c, x, z))**2
        ax.imshow(I / I.max(), extent=(0, Lz, x[0], x[-1]), origin="lower", aspect="auto", cmap=FIELD_CMAP,
                  interpolation="bilinear", vmin=0, vmax=1)
        for xe in (-A, A): ax.axhline(xe, color=AMBER, lw=0.8, ls=(0, (4, 2)))
        ax.plot([0], [x0], marker=">", color=RED, ms=6, clip_on=False, zorder=5)
        if t:   # the geometric ray at the tilt angle, reflected at the film's faces
            zs, xs, zz, xx, sl = [0.0], [x0], 0.0, x0, np.tan(np.radians(t))
            while zz < Lz:
                xt = A if sl > 0 else -A
                dz = (xt - xx) / sl
                zz, xx = zz + dz, xt; zs.append(zz); xs.append(xx); sl = -sl
            ax.plot(zs, xs, color=RED, lw=0.9, ls=(0, (3, 2)))
            ax.set_xlim(0, Lz)
        for k in (1, 2, 3):
            ax.axvline(k * Lpi, color=MUTED, lw=0.6, ls=":")
            ax.text(k * Lpi, x[-1] + 0.12, ["$L_\\pi$", "$2L_\\pi$", "$3L_\\pi$"][k - 1], fontsize=6.8, ha="center", va="bottom", color=INK)
        ax.set_ylim(x[0], x[-1]); ax.set_yticks([-1, 0, 1]); ax.grid(False)
        ax.text(Lz - 0.4, 1.32, "SiO$_2$", fontsize=6.6, ha="right", va="center", color=INK)
        ax.text(Lz - 0.4, 0.82, "Si", fontsize=6.6, ha="right", va="center", color=INK)
        finish(ax, "Distance along the film z (µm)" if lt == "c" else None, "x (µm)")
        tag(ax, lt)
    save(fig, "ch05_modedecomp")


if __name__ == "__main__":
    sh = numbers()
    print("[demo port] shares at the demo's default (w0 0.4, x0 0.4, tilt 0):",
          " ".join(f"{100*v:.2f}" for v in demo_port(0.4, 0.4, 0.0)))
    for st in ((0.763, 0.0, 0.0), (0.3, 0.0, 20.0), (0.15, -1.2, -80.0), (2.5, 1.2, 80.0), (0.5, 1.0, 30.0)):
        s = demo_port(*st)
        print(f"[demo port] w0 {st[0]}, x0 {st[1]}, tilt {st[2]}: guided {100*s.sum():.2f} %;", " ".join(f"{100*v:.2f}" for v in s))
    fig_modedecomp(sh)
