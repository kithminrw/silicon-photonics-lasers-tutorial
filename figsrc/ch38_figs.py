"""Figures of Chapter 39 (fabrication variation).

    python -I -X utf8 figsrc/ch38_figs.py [scales sens sensbars mismatch tolerant]

ch38_scales    the scales of variation: a synthetic 200 mm wafer, one die of it, and how far apart two devices can be
               before their widths differ by how much (wafer bowl, die to die, within the die, sidewall roughness)
ch38_sens      resonance shift over the width-thickness plane; sensitivity against width (femwell, Chapter 6 sweep),
               slab limit for thickness (Figure 38.6 before Chapter 39 was split out of 37)
ch38_sensbars  how much a resonance moves per nanometre for four guides, and the sidewall angle (femwell,
               figsrc/ch38_sims.py)
ch38_mismatch  the phase error between the arms of an MZI against their length and separation, and the mismatch of
               two rings against their distance (formulas checked by Monte Carlo on generated random fields)
ch38_tolerant  a conventional and a width-tolerant MZI with the same free spectral range, under width and thickness
               errors (femwell sensitivities)
"""
import os, sys, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *
from geomstyle import *
from scipy.special import erf

HERE = os.path.dirname(os.path.abspath(__file__))
SIMS = os.path.join(HERE, "ch38_sims.json")
LAM = 1.55                                   # µm

# ------------------------------------------------------------------ the variation model of Section 39.2 (illustrative)
R_W, PITCH = 100.0, 15.0                     # 200 mm wafer, 15 mm dies (as Worked Example 39.1 and Figure 41.6)
SIG_DIE = 1.5                                # nm, die to die (random, one value per die)
SIG_LOC, ELL = 0.5, 1.0                      # nm and mm: smooth variation within a die, Gaussian correlation length
SIG_EDGE, ELL_S = 2.0, 0.05                  # nm and µm: sidewall roughness of each edge (Chapter 7's few nm, tens of nm)
SIG_S = math.sqrt(2) * SIG_EDGE              # the width is the difference of two independent edges
S_W = 1.58e-3                                # dn_eff/dW per nm, 500 x 220 nm strip (Chapter 32)


def bowl(x, y):
    """Wafer-scale width error (nm) of Worked Example 39.1's wafers: a dose bowl of 6 nm centre to edge and a tilt."""
    r = np.hypot(x, y) / R_W
    return -3.0 + 6.0 * r ** 2 + 0.6 * y / R_W


def die_index(x, y):
    return np.floor(x / PITCH + 0.5).astype(int), np.floor(y / PITCH + 0.5).astype(int)


def gauss_field(nx, ny, h, ell, sigma, rng):
    """A stationary Gaussian random field with covariance sigma² exp(-r²/2ell²) on an nx x ny grid of spacing h,
    by filtering white noise (periodic; callers pad the grid by several ell)."""
    kx = 2 * np.pi * np.fft.fftfreq(nx, h); ky = 2 * np.pi * np.fft.fftfreq(ny, h)
    K2 = kx[:, None] ** 2 + ky[None, :] ** 2
    amp = np.sqrt(2 * np.pi * ell ** 2 / h ** 2) * np.exp(-K2 * ell ** 2 / 4)       # sqrt of the spectrum, per grid cell
    w = rng.standard_normal((nx, ny))
    f = np.real(np.fft.ifft2(np.fft.fft2(w) * amp))
    return sigma * f / np.sqrt(np.mean(amp ** 2))


def I2(L, ell):
    """∫∫ exp(-(z - z')²/2ell²) dz dz' over [0, L]²."""
    return L * math.sqrt(2 * math.pi) * ell * erf(L / (math.sqrt(2) * ell)) - 2 * ell ** 2 * (1 - math.exp(-L ** 2 / (2 * ell ** 2)))


def sig_phase(L, d, s=S_W, lam=LAM):
    """σ of the phase difference (rad) between two straight parallel arms of length L (µm), d (µm) apart, from the
    roughness (independent in each arm) and the smooth within-die field (correlated between the arms)."""
    k = 2 * np.pi / lam * s                                 # rad per µm per nm of width
    v_short = 2 * k ** 2 * SIG_S ** 2 * I2(L, ELL_S)
    ellu = ELL * 1000.0
    v_smooth = 2 * k ** 2 * SIG_LOC ** 2 * I2(L, ellu) * (1 - math.exp(-d ** 2 / (2 * ellu ** 2)))
    return math.sqrt(v_short), math.sqrt(v_smooth), math.sqrt(v_short + v_smooth)


# ------------------------------------------------------------------ Figure 39.1: the scales of variation
def fig_scales():
    rng = np.random.default_rng(38)
    h = 0.25                                                 # mm
    n = int(2 * R_W / h) + 1
    xs = np.linspace(-R_W, R_W, n); X, Y = np.meshgrid(xs, xs, indexing="ij")
    inside = np.hypot(X, Y) <= R_W - 2.0
    ix, iy = die_index(X, Y)
    ids = sorted(set(zip(ix[inside].ravel(), iy[inside].ravel())))
    offs = {k: SIG_DIE * rng.standard_normal() for k in ids}
    D = np.vectorize(lambda a, b: offs.get((a, b), 0.0))(ix, iy)
    loc = gauss_field(n, n, h, ELL, SIG_LOC, rng)
    Wm = np.where(inside, bowl(X, Y) + D + loc, np.nan)
    print(f"scales: {len(ids)} die sites on the map; width error over the wafer {np.nanmin(Wm):+.2f} to {np.nanmax(Wm):+.2f} nm, "
          f"sd {np.nanstd(Wm):.2f} nm; within-die field sd {loc.std():.3f} nm (target {SIG_LOC})")

    # mismatch of two 100 µm long devices against their separation, averaged over random places on the wafer
    Ldev = 100.0
    s_avg = SIG_S * math.sqrt(I2(Ldev, ELL_S)) / Ldev
    dd = np.logspace(0, np.log10(150e3), 60)                  # µm
    comp = {"bowl": [], "die": [], "loc": [], "rough": []}
    m = 40000
    for d in dd:
        p = rng.uniform(-R_W, R_W, (m, 2)); p = p[np.hypot(p[:, 0], p[:, 1]) < R_W - 2]
        th = rng.uniform(0, 2 * np.pi, len(p)); q = p + (d / 1000.0) * np.c_[np.cos(th), np.sin(th)]
        ok = np.hypot(q[:, 0], q[:, 1]) < R_W - 2; p, q = p[ok], q[ok]
        comp["bowl"].append(np.mean((bowl(*p.T) - bowl(*q.T)) ** 2))
        comp["die"].append(2 * SIG_DIE ** 2 if d / 1000.0 >= PITCH else 0.0)     # one die below the pitch, two above
        comp["loc"].append(2 * SIG_LOC ** 2 * (1 - math.exp(-(d / 1000.0) ** 2 / (2 * ELL ** 2))))
        comp["rough"].append(2 * s_avg ** 2)
    tot = np.sqrt(sum(np.array(v) for v in comp.values()))
    for d0 in (10, 100, 1000, 3000, 10e3, 30e3, 100e3):
        i = np.argmin(abs(dd - d0)); print(f"  {dd[i]/1000:7.3f} mm: rms width difference {tot[i]:.3f} nm (rough {math.sqrt(comp['rough'][i]):.3f}, "
                                            f"local {math.sqrt(comp['loc'][i]):.3f}, die {math.sqrt(comp['die'][i]):.3f}, bowl {math.sqrt(comp['bowl'][i]):.3f})")
    print(f"  roughness averaged over {Ldev:.0f} µm: sd {s_avg:.3f} nm per device")

    fig = plt.figure(figsize=(6.3, 2.55))
    vm = 6.0
    ax = fig.add_axes([0.0, 0.10, 0.27, 0.80])
    im = ax.imshow(Wm.T, origin="lower", extent=[-R_W, R_W, -R_W, R_W], cmap=SIGNED_CMAP, vmin=-vm, vmax=vm, interpolation="nearest", rasterized=True)
    ax.add_patch(Circle((0, 0), R_W - 2, fc="none", ec=INK, lw=0.7))
    ex = sorted(ids, key=lambda k: (k[0] - 1) ** 2 + (k[1] - 1) ** 2)[0]
    x0, y0 = ex[0] * PITCH - PITCH / 2, ex[1] * PITCH - PITCH / 2
    ax.add_patch(Rectangle((x0, y0), PITCH, PITCH, fc="none", ec=INK, lw=0.9))
    ax.set_xlim(-R_W - 2, R_W + 2); ax.set_ylim(-R_W - 2, R_W + 2); ax.set_aspect("equal"); ax.axis("off")
    tag(ax, "a")
    cax = fig.add_axes([0.035, 0.035, 0.20, 0.03]); cb = fig.colorbar(im, cax=cax, orientation="horizontal")
    cb.set_ticks([-6, -3, 0, 3, 6]); cb.ax.tick_params(labelsize=6.3, length=2, pad=1); cb.outline.set_linewidth(0.5)
    cax.set_title("width error (nm)", fontsize=6.5, pad=2, color=INK)

    ax2 = fig.add_axes([0.285, 0.18, 0.21, 0.72])
    nx = int(round(PITCH / h))
    i0, j0 = np.argmin(abs(xs - x0)), np.argmin(abs(xs - y0))
    sub = Wm[i0:i0 + nx, j0:j0 + nx]
    mu = np.nanmean(sub)
    im2 = ax2.imshow((sub - mu).T, origin="lower", extent=[0, PITCH, 0, PITCH], cmap=SIGNED_CMAP, vmin=-1.5, vmax=1.5, interpolation="bilinear", rasterized=True)
    ax2.set_xticks([0, 5, 10, 15]); ax2.set_yticks([0, 5, 10, 15]); ax2.grid(False)
    ax2.tick_params(labelsize=6.5)
    ax2.set_xlabel("the outlined die (mm)", fontsize=7, labelpad=1)
    print(f"  the outlined die: mean width error {mu:+.2f} nm, within it sd {np.nanstd(sub):.3f} nm, range {np.nanmax(sub)-np.nanmin(sub):.2f} nm")
    cb2 = fig.colorbar(im2, ax=ax2, fraction=0.06, pad=0.03, ticks=[-1.5, 0, 1.5]); cb2.ax.tick_params(labelsize=6.3)
    tag(ax2, "b")

    ax3 = fig.add_axes([0.64, 0.18, 0.35, 0.72])
    lab = {"rough": ("roughness (100 µm devices)", MUTED, ":"), "loc": ("within the die", C3, "--"),
           "die": ("die to die", C2, "--"), "bowl": ("wafer bowl and tilt", C4, "--")}
    for k, (t, c, ls) in lab.items():
        v = np.sqrt(np.array(comp[k])); v[v <= 0] = np.nan
        ax3.plot(dd / 1000, v, color=c, lw=1.1, ls=ls)
    ax3.plot(dd / 1000, tot, color=C1, lw=2.0)
    ax3.set_xscale("log"); ax3.set_yscale("log"); ax3.set_xlim(1e-3, 150); ax3.set_ylim(0.05, 10)
    ax3.set_xticks([1e-3, 1e-2, 1e-1, 1, 10, 100]); ax3.set_xticklabels(["1 µm", "10 µm", "0.1", "1", "10", "100"])
    finish(ax3, xlabel="separation of the two devices (mm)", ylabel="rms width difference (nm)")
    ax3.text(0.0013, 0.125, "roughness", fontsize=6.3, color=MUTED, va="top")
    ax3.text(4.5, 0.6, "within\nthe die", fontsize=6.3, color=C3, ha="center", va="top")
    ax3.text(13, 2.25, "die to die", fontsize=6.3, color=C2, ha="right", va="bottom")
    ax3.text(70, 0.55, "wafer\nbowl", fontsize=6.3, color=C4, ha="center", va="top")
    ax3.text(0.08, 0.27, "total", fontsize=6.8, color=C1, fontweight="bold")
    ax3.axvline(PITCH, color=MUTED, lw=0.6, ls=(0, (1, 2)))
    ax3.text(PITCH / 1.15, 0.058, "one die", fontsize=6.0, color=MUTED, va="bottom", ha="right")
    ax3.text(PITCH * 1.15, 0.058, "two dies", fontsize=6.0, color=MUTED, va="bottom", ha="left")
    tag(ax3, "c")
    save(fig, "ch38_scales")
    return dict(s_avg=s_avg)


# ------------------------------------------------------------------ Figure 39.2 (Figure 38.6 before Chapter 39 was split out)
def n_si(l):        # silicon, wavelength in um (same Sellmeier as femwell_modes.py)
    l1 = 1.1071
    return np.sqrt(11.6858 + 0.939816 / l ** 2 + 0.00810461 * l1 ** 2 / (l ** 2 - l1 ** 2))


def n_sio2(l):      # silica (Malitson), as in femwell_modes.py
    return np.sqrt(1 + 0.6961663 * l ** 2 / (l ** 2 - 0.0684043 ** 2) + 0.4079426 * l ** 2 / (l ** 2 - 0.1162414 ** 2)
                   + 0.8974794 * l ** 2 / (l ** 2 - 9.896161 ** 2))


def slab_te0(t_um, lam_um):
    """TE0 effective index of a symmetric Si slab in SiO2 (bisection on the even-mode equation, first branch)."""
    n1, n2, k0 = n_si(lam_um), n_sio2(lam_um), 2 * np.pi / lam_um
    f = lambda n: np.tan(k0 * np.sqrt(n1 ** 2 - n ** 2) * t_um / 2) - np.sqrt(n ** 2 - n2 ** 2) / np.sqrt(n1 ** 2 - n ** 2)
    lo = max(n2, np.sqrt(max(n1 ** 2 - (np.pi / (k0 * t_um)) ** 2, n2 ** 2))) + 1e-9
    hi = n1 - 1e-9
    for _ in range(200):
        m = (lo + hi) / 2
        if f(m) > 0: lo = m          # f falls from +inf to -inf as n rises
        else: hi = m
    return (lo + hi) / 2


def fig_sens():
    LAM_NM, NG = 1550.0, 4.18
    DW, DT = 0.6, 1.4                        # nm/nm, the chapter's rounded values (Chapter 6 femwell numbers)
    print(f"check: 1550 x 1.6e-3 / 4.18 = {LAM_NM*1.6e-3/NG:.3f} nm/nm (width); 1550 x 3.7e-3 / 4.18 = {LAM_NM*3.7e-3/NG:.3f} (thickness)")
    print(f"worked example: 1.4 x 6 + 0.6 x 6 = {DT*6 + DW*6:.1f} nm; random 1.5 nm width -> +-{DW*1.5:.1f} nm; channel spacing 1549.32 - 1546.12 = {1549.32-1546.12:.2f} nm")
    s6 = json.load(open(os.path.join(HERE, "ch06_sweep.json")))          # femwell: Chapter 6 width sweep at 220 nm
    w6 = np.array(s6["widths"]) * 1000; n6 = np.array([r[0][0] for r in s6["neff1550"]]); g6 = np.array(s6["ng_te1550"])
    sel = w6 >= 400
    dn6 = np.gradient(n6, w6)
    sw = LAM_NM * dn6 / g6                                               # nm of shift per nm of width
    n0 = slab_te0(0.22, 1.55); dndt = (slab_te0(0.225, 1.55) - slab_te0(0.215, 1.55)) / 10.0
    ngs = n0 - 1.55 * (slab_te0(0.22, 1.56) - slab_te0(0.22, 1.54)) / 0.02
    st_slab = LAM_NM * dndt / ngs
    print(f"slab 220 nm: n_eff {n0:.3f}, n_g {ngs:.2f}, dn/dt {dndt:.2e} per nm -> {st_slab:.2f} nm per nm of thickness")
    for i in np.where(sel)[0]:
        print(f"  W {w6[i]:5.0f} nm: n_g {g6[i]:.3f}, dn/dW {dn6[i]:.2e} -> {sw[i]:.3f} nm per nm of width")

    fig = plt.figure(figsize=(6.3, 2.75))
    ax = fig.add_axes([0.08, 0.15, 0.38, 0.75])
    g = np.linspace(-8, 8, 321); X, Y = np.meshgrid(g, g)
    Z = DW * X + DT * Y
    m = ax.pcolormesh(X, Y, Z, cmap=SIGNED_CMAP, vmin=-16, vmax=16, shading="auto", rasterized=True)   # red = red shift
    cs = ax.contour(X, Y, Z, levels=[-9.6, -6.4, -3.2, 3.2, 6.4, 9.6], colors=INK, linewidths=0.5, linestyles="solid")
    ax.contour(X, Y, Z, levels=[0], colors=INK, linewidths=0.9)
    ax.clabel(cs, fmt=lambda v: f"{v:+.1f}", fontsize=6.2, inline_spacing=2)
    ax.plot([6], [6], "o", ms=5, mfc="white", mec=INK, mew=1.0)
    ax.annotate(f"+{DT*6 + DW*6:.0f} nm", xy=(6, 6), xytext=(1.6, 7.0), fontsize=7, color=INK,
                arrowprops=dict(arrowstyle="-", color=INK, lw=0.6))
    ax.add_patch(Ellipse((0, 0), 2 * 1.5, 0.35, fc="none", ec=INK, lw=0.8, ls=(0, (2, 1.5))))
    ax.annotate("random width, σ = 1.5 nm", xy=(-1.5, 0.1), xytext=(-7.6, 1.6), fontsize=6.3, color=INK,
                bbox=dict(boxstyle="square,pad=0.1", fc="white", ec="none", alpha=0.8),
                arrowprops=dict(arrowstyle="-", color=INK, lw=0.6))
    ax.set_xlim(-8, 8); ax.set_ylim(-8, 8); ax.set_aspect("equal"); ax.grid(False)
    ax.set_xticks([-8, -4, 0, 4, 8]); ax.set_yticks([-8, -4, 0, 4, 8])
    finish(ax, xlabel="width error ΔW (nm)", ylabel="thickness error Δt (nm)")
    cb = fig.colorbar(m, ax=ax, fraction=0.05, pad=0.03); cb.set_label("resonance shift (nm)", fontsize=7.5)
    cb.ax.tick_params(labelsize=7)
    tag(ax, "a")
    ax2 = fig.add_axes([0.64, 0.15, 0.34, 0.75])
    ax2.plot(w6[sel], sw[sel], color=C2, marker="s", ms=3.5, label="per nm of width")
    ax2.plot([500], [LAM_NM * 3.7e-3 / NG], "o", ms=5, color=C1, label="per nm of thickness")
    ax2.axhline(st_slab, color=C1, lw=0.9, ls="--")
    ax2.text(1000, st_slab + 0.05, "thickness: wide-guide (slab) limit", fontsize=6.4, color=C1, ha="right", va="bottom")
    ax2.set_xlim(380, 1020); ax2.set_ylim(0, 1.75)
    finish(ax2, xlabel="waveguide width (nm)", ylabel="resonance shift (nm per nm)")
    ax2.legend(loc="center right", fontsize=6.6, bbox_to_anchor=(1.0, 0.55))
    tag(ax2, "b")
    save(fig, "ch38_sens")


# ------------------------------------------------------------------ Figure 39.3: sensitivities of four guides
def gc_numbers():
    """Centre wavelength of the Chapter 16 grating coupler (220 nm film, 70 nm etch, 50 % fill, 8° in air) and how
    it moves with the film thickness and the etch depth: λ/Λ = n_avg(λ) - sin θ, so dλ/dx = λ ∂n_avg/∂x / (n_g,avg - sin θ)."""
    lam, s8 = 1.55, math.sin(math.radians(8))
    def navg(t, e, l): return 0.5 * (slab_te0(t, l) + slab_te0(t - e, l))
    n = navg(0.22, 0.07, lam); ng_ = n - lam * (navg(0.22, 0.07, lam + 0.01) - navg(0.22, 0.07, lam - 0.01)) / 0.02
    dt = (navg(0.225, 0.07, lam) - navg(0.215, 0.07, lam)) / 10
    de = (navg(0.22, 0.075, lam) - navg(0.22, 0.065, lam)) / 10
    k = 1000 * lam / (ng_ - s8)
    out = dict(n=n, ng=ng_, t=k * dt, e=k * de)
    print(f"grating coupler: n_avg {n:.3f}, n_g,avg {ng_:.3f}; centre moves {out['t']:+.2f} nm per nm of film, {out['e']:+.2f} nm per nm of etch depth")
    return out


def fig_sensbars():
    S = json.load(open(SIMS))["guides"]
    order = [("strip500", "Si strip\n500 × 220 nm"), ("strip1000", "Si strip\n1000 × 220 nm"),
             ("rib500", "Si rib 500 nm,\n90 nm slab"), ("sin1200", "SiN strip\n1200 × 400 nm")]
    for k, _ in order:
        g = S[k]; print(f"{k}: n_eff {g['neff']:.4f} n_g {g['ng']:.3f}  dn/dW {g['dW']:.2e} dn/dt {g['dt']:.2e}" + (f" dn/de {g['de']:.2e}" if 'de' in g else "")
                        + f"  -> {g['shift_W']:.3f} / {g['shift_t']:.3f}" + (f" / {g['shift_e']:.3f}" if 'shift_e' in g else "") + " nm per nm")
    gc = gc_numbers()
    fig = plt.figure(figsize=(6.3, 2.7))
    ax = fig.add_axes([0.17, 0.17, 0.42, 0.75])
    ys = np.arange(len(order))[::-1] * 1.0; bh = 0.26
    for j, (key, c, lab) in enumerate([("shift_W", C1, "width"), ("shift_t", C2, "thickness"), ("shift_e", C3, "etch depth")]):
        for i, (k, _) in enumerate(order):
            v = S[k].get(key)
            if v is None: continue
            y = ys[i] + (1 - j) * bh
            ax.barh(y, v, height=bh * 0.86, color=c, label=lab if i == 0 or (key == "shift_e" and k == "rib500") else None)
            ax.text(v + (0.03 if v >= 0 else -0.03), y, f"{v:.2f}".replace("-", "−"), va="center", ha="left" if v >= 0 else "right", fontsize=6.4, color=INK)
    ax.set_yticks(ys); ax.set_yticklabels([t for _, t in order], fontsize=6.8)
    ax.set_xlim(-1.0, 2.1); ax.axvline(0, color=INK, lw=0.8); ax.grid(axis="y", visible=False)
    h_, l_ = ax.get_legend_handles_labels(); seen = {}
    for hh, ll in zip(h_, l_): seen.setdefault(ll, hh)
    ax.legend(seen.values(), [f"per nm of {k}" for k in seen.keys()], loc="lower right", fontsize=6.5)
    finish(ax, xlabel="resonance shift (nm per nm)")
    tag(ax, "a")
    g = S["strip500"]
    ax2 = fig.add_axes([0.72, 0.17, 0.27, 0.75])
    a = np.array(g["angles"]); nb = np.array(g["n_bottom"]); nm = np.array(g["n_mid"])
    ax2.plot(a, (nb - nb[0]) * 1e3, "o-", color=C4, ms=4, label="bottom width held")
    ax2.plot(a, (nm - nm[0]) * 1e3, "s-", color=C1, ms=3.5, label="mid-height width held")
    # what a width change of the mid-height width alone would give
    dwm = 220 * (1 / np.tan(np.radians(a)))
    ax2.plot(a, -g["dW"] * dwm * 1e3, color=MUTED, lw=0.9, ls="--", label="width change at mid-height")
    ax2.set_xlim(91, 83); ax2.set_xticks([90, 87, 84])
    finish(ax2, xlabel="sidewall angle (°)", ylabel=r"$\Delta n_\mathrm{eff}$ ($\times 10^{-3}$)")
    ax2.legend(loc="lower left", fontsize=6.2)
    tag(ax2, "b")
    per_deg = (nb[-1] - nb[0]) / (a[0] - a[-1])
    print(f"sidewall: {per_deg:.2e} per degree with the bottom width held ({1550*per_deg/g['ng']:.2f} nm of resonance per degree); "
          f"mid-height held: {(nm[-1]-nm[0])/(a[0]-a[-1]):.1e} per degree")
    save(fig, "ch38_sensbars")
    return gc


# ------------------------------------------------------------------ Figure 39.4: mismatch between neighbours
def mc_phase(L, d, trials, rng):
    """Monte Carlo of the two terms of sig_phase: the roughness along each arm (1D Gaussian-correlated noise, 10 nm
    steps) and the smooth within-die field (2D, generated on a grid around both arms)."""
    k = 2 * np.pi / LAM * S_W
    # roughness: two independent arms
    out_s = []
    if L <= 1000:
        hz = 0.01; nz = int(L / hz); pad = int(10 * ELL_S / hz)
        for _ in range(trials):
            ph = []
            for arm in range(2):
                w = rng.standard_normal(nz + pad)
                kz = 2 * np.pi * np.fft.fftfreq(nz + pad, hz)
                f = np.real(np.fft.ifft(np.fft.fft(w) * np.exp(-kz ** 2 * ELL_S ** 2 / 4)))
                f *= SIG_S / f.std()
                ph.append(k * f[:nz].sum() * hz)
            out_s.append(ph[0] - ph[1])
    # smooth field along the two arms: the Gaussian covariance is separable, so the field under the second arm is
    # ρ times that under the first plus an independent process with the same covariance along z, ρ = exp(-d²/2ℓ²)
    ellu = ELL * 1000.0; h = min(ellu / 20, L / 20); n = int(round(L / h)); pad = int(8 * ellu / h)
    kz = 2 * np.pi * np.fft.fftfreq(n + pad, h); filt = np.exp(-kz ** 2 * ellu ** 2 / 4)
    nrm = math.sqrt(np.sum(filt ** 2) / (n + pad)); rho = math.exp(-d ** 2 / (2 * ellu ** 2))
    out_l = []
    for _ in range(trials):
        f1, g = (SIG_LOC * np.real(np.fft.ifft(np.fft.fft(rng.standard_normal(n + pad)) * filt))[:n] / nrm for _ in range(2))
        f2 = rho * f1 + math.sqrt(1 - rho ** 2) * g
        out_l.append(k * h * (f1.sum() - f2.sum()))
    return (np.std(out_s) if out_s else np.nan), np.std(out_l)


def fig_mismatch():
    rng = np.random.default_rng(380)
    Ls = np.logspace(1, 4, 60)
    fig = plt.figure(figsize=(6.3, 2.7))
    ax = fig.add_axes([0.09, 0.17, 0.40, 0.75])
    cols = {10: C3, 100: C2, 1000: C4}
    for d, c in cols.items():
        ax.plot(Ls / 1000, [sig_phase(L, d)[2] for L in Ls], color=c, lw=1.7, label=f"arms {d:g} µm apart" if d < 1000 else "arms 1 mm apart")
    ax.plot(Ls / 1000, [sig_phase(L, 0)[0] for L in Ls], color=MUTED, lw=1.2, ls=":", label="roughness alone")
    checks = []
    for L in (100, 1000, 10000):
        for d in (10, 100, 1000):
            ss, sl = mc_phase(L, d, 1500 if L <= 1000 else 3000, rng)
            a_s, a_l, a_t = sig_phase(L, d)
            tot = math.sqrt((ss if np.isfinite(ss) else a_s) ** 2 + sl ** 2)
            checks.append((L, d, ss, a_s, sl, a_l))
            ax.plot(L / 1000, tot, "o", ms=4, mfc="white", mec=cols[d], mew=1.1, zorder=5)
    for L, d, ss, a_s, sl, a_l in checks:
        print(f"  MZI L {L:6.0f} µm, d {d:5.0f} µm: roughness MC {ss:.4f} vs {a_s:.4f} rad; smooth MC {sl:.4f} vs {a_l:.4f} rad")
    ax.set_xscale("log"); ax.set_yscale("log"); ax.set_xlim(0.01, 10); ax.set_ylim(0.01, 10)
    ax.axhline(math.pi, color=INK, lw=0.6, ls=(0, (2, 2)))
    ax.text(0.012, math.pi * 1.12, "π: the output swings fully", fontsize=6.2, color=INK)
    ax.legend(loc="lower right", fontsize=6.3)
    finish(ax, xlabel="arm length (mm)", ylabel="σ of the phase difference (rad)")
    tag(ax, "a")

    # two rings of radius R, d apart: their resonance difference
    ax2 = fig.add_axes([0.62, 0.17, 0.37, 0.75])
    dd = np.logspace(0, 4, 80)
    for R, c, ls in ((5.0, C1, "-"), (20.0, C5, "-")):
        Lc = 2 * np.pi * R
        s_avg = SIG_S * math.sqrt(I2(Lc, ELL_S)) / Lc
        ellu = ELL * 1000.0
        tot = [LAM * 1000 * S_W / 4.18 * math.sqrt(2 * s_avg ** 2 + 2 * SIG_LOC ** 2 * (1 - math.exp(-d ** 2 / (2 * ellu ** 2)))) for d in dd]
        ax2.plot(dd / 1000, tot, color=c, lw=1.7, ls=ls)
        ax2.text(1.2e-3, tot[0] * 1.06, f"rings of R = {R:g} µm", fontsize=6.4, color=c, va="bottom")
        print(f"  rings R {R} µm: roughness averages to {s_avg:.3f} nm per ring; resonance mismatch {tot[0]:.3f} nm close by, "
              f"{tot[np.argmin(abs(dd-100))]:.3f} at 100 µm, {tot[np.argmin(abs(dd-1000))]:.3f} at 1 mm, {tot[-1]:.3f} at 10 mm")
    ax2.text(0.9, 0.5, "the within-die field\ndecorrelates (ℓ = 1 mm)", fontsize=6.2, color=INK, ha="right", va="bottom")
    ax2.text(1.2e-3, 0.205, "close together only the roughness differs,\naveraged around each ring", fontsize=6.2, color=INK, va="bottom")
    ax2.set_xscale("log"); ax2.set_xlim(1e-3, 10); ax2.set_ylim(0, 0.65)
    ax2.set_xticks([1e-3, 1e-2, 1e-1, 1, 10]); ax2.set_xticklabels(["1 µm", "10 µm", "0.1", "1", "10"])
    finish(ax2, xlabel="distance between the rings (mm)", ylabel="σ of the resonance difference (nm)")
    tag(ax2, "b")
    save(fig, "ch38_mismatch")


# ------------------------------------------------------------------ Figure 39.5: a width-tolerant MZI
def fig_tolerant():
    S = json.load(open(SIMS))["guides"]; A, B = S["strip500"], S["strip1000"]
    FSR = 10.0; D = (LAM * 1000) ** 2 / FSR / 1000          # µm of group-delay difference (λ²/FSR)
    # conventional: both arms 500 nm; tolerant: arm A 500 nm, arm B 1000 nm, s_A L_A = s_B L_B
    dL = D / A["ng"]
    LA = D / (B["ng"] * A["dW"] / B["dW"] - A["ng"]); LB = LA * A["dW"] / B["dW"]
    shift = lambda sA, sB, la, lb: LAM * 1000 * (sB * lb - sA * la) / D            # nm of fringe per nm of error
    conv = dict(W=shift(A["dW"], A["dW"], 0.0, dL), t=shift(A["dt"], A["dt"], 0.0, dL))
    tol = dict(W=shift(A["dW"], B["dW"], LA, LB), t=shift(A["dt"], B["dt"], LA, LB))
    print(f"MZI, FSR {FSR} nm (group-delay difference {D:.1f} µm): conventional ΔL {dL:.1f} µm: fringes move {conv['W']:.3f} nm per nm of width, {conv['t']:.3f} per nm of thickness")
    print(f"  tolerant: arm A {LA:.1f} µm of 500 nm, arm B {LB:.1f} µm of 1000 nm: {tol['W']:.4f} nm per nm of width, {tol['t']:.3f} per nm of thickness")
    lam = np.linspace(1.540, 1.560, 2001)
    def spectrum(la, lb, ga, gb, dW=0.0, dt=0.0):
        na = ga["neff"] - (ga["ng"] - ga["neff"]) * (lam - LAM) / LAM + ga["dW"] * dW + ga["dt"] * dt
        nb = gb["neff"] - (gb["ng"] - gb["neff"]) * (lam - LAM) / LAM + gb["dW"] * dW + gb["dt"] * dt
        ph = 2 * np.pi / lam * (nb * lb - na * la)
        return ph
    fig = plt.figure(figsize=(6.3, 2.75))
    cases = [(0, 0, C1, "-", "as designed"), (5, 0, C2, "--", "width +5 nm"), (0, 2, C4, ":", "thickness +2 nm")]
    for i, (la, lb, ga, gb, title) in enumerate([(0.0, dL, A, A, f"(a) conventional: arm lengths differ by {dL:.1f} µm"),
                                                  (LA, LB, A, B, f"(b) width-tolerant: {LA:.1f} µm of 500 nm against {LB:.1f} µm of 1 µm")]):
        ax = fig.add_axes([0.07 + 0.475 * i, 0.27, 0.42, 0.62])
        ph0 = spectrum(la, lb, ga, gb)[1000]                    # trim the nominal so that a peak sits at 1550 nm
        for dW, dt, c, ls, lab in cases:
            ph = spectrum(la, lb, ga, gb, dW, dt) - ph0
            ax.plot(lam * 1000, np.cos(ph / 2) ** 2, color=c, lw=1.5, ls=ls, label=lab)
        ax.set_xlim(1540, 1560); ax.set_ylim(0, 1.05); ax.set_xticks([1540, 1545, 1550, 1555, 1560])
        ax.set_title(title, fontsize=7.2, loc="left", color=INK)
        finish(ax, xlabel="wavelength (nm)", ylabel="transmission" if i == 0 else None)
        if i == 0: ax.legend(loc="upper left", fontsize=6.5, ncol=3, bbox_to_anchor=(0.0, -0.2), frameon=False)
    save(fig, "ch38_tolerant")
    return dict(dL=dL, LA=LA, LB=LB, conv=conv, tol=tol)


if __name__ == "__main__":
    which = sys.argv[1:] or ["scales", "sens", "sensbars", "mismatch", "tolerant"]
    for k in which:
        globals()["fig_" + k]()
