"""Figure 3.3 and Worked Example 3.3: the Gerchberg-Saxton algorithm (Section 3.4).

Run from the repository root:   python -I -X utf8 figsrc/ch03_gs.py
Writes assets/figs/ch03_gs.svg and prints the numbers the section quotes.

A Gaussian beam of radius w = 1 mm at 1550 nm meets a phase plate of 64 pixels across 4 mm (64 x 64 in 2D) in front of
a 200 mm lens. The field in the focal plane is the Fourier transform of the field on the plate, with the sign that goes
with exp(-jkz): U(u) = sum A exp(j phi) exp(+j 2 pi x u / (lam f)). Lengths in mm.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: F401,E402
from geomstyle import *     # noqa: F401,E402
from matplotlib.font_manager import FontProperties   # noqa: E402
from matplotlib.path import Path                     # noqa: E402
from matplotlib.textpath import TextPath             # noqa: E402

LAM, F, W0, N, DX = 1.55e-3, 200.0, 1.0, 64, 4.0 / 64
X = (np.arange(N) - (N - 1) / 2) * DX
S = LAM * F / (np.pi * W0)                            # radius of the unshaped focus


def lens_phase(r2, W):
    """Phase of a weak lens that sends the ray at x = w to the target's edge, W/2 from the axis."""
    return -np.pi * W * r2 / (2 * W0 * LAM * F)


def iterate(A, B, ph, fwd, inv, K):
    """K rounds of Gerchberg-Saxton; the error is sum(|G| - B)^2 with sum A^2 = sum B^2 = 1."""
    err = []
    for k in range(K + 1):
        G = fwd(A * np.exp(1j * ph))
        err.append(((np.abs(G) - B) ** 2).sum())
        if k < K:
            ph = np.angle(inv(B * np.exp(1j * np.angle(G))))
    err = np.array(err)
    assert (np.diff(err) <= 1e-12).all(), "the error must never rise"
    return ph, G, err


# ------------------------------------------------------------------ one axis: a flat-topped line
def line(W=1.0, K=100, M=1024):
    u = (np.arange(M) - M / 2) * LAM * F / (M * DX)
    c = np.exp(2j * np.pi * np.fft.fftfreq(M) * X[0] / DX)
    A = np.exp(-X ** 2 / W0 ** 2); A /= np.sqrt((A ** 2).sum())
    B = np.exp(-(np.abs(u) / (W / 2)) ** 12 / 2); B /= np.sqrt((B ** 2).sum())

    def fwd(g):
        G = np.zeros(M, complex); G[:N] = g
        return np.fft.fftshift(np.fft.ifft(G) * np.sqrt(M) * c)

    def inv(H):
        return (np.fft.fft(np.fft.ifftshift(H) * c.conj()) / np.sqrt(M))[:N]

    starts = {"flat": np.zeros(N), "lens": lens_phase(X ** 2, W)}
    for s in (1, 2, 3):
        starts["random %d" % s] = np.random.default_rng(s).uniform(-np.pi, np.pi, N)
    out = {}
    mid, on = np.abs(u) < 0.4 * W, B > 0.05 * B.max()
    for name, ph in starts.items():
        G10 = iterate(A, B, ph, fwd, inv, 10)[1]
        ph, G, err = iterate(A, B, ph, fwd, inv, K)
        I = np.abs(G) ** 2; v = I[mid] / B[mid] ** 2; v10 = np.abs(G10[mid]) ** 2 / B[mid] ** 2
        out[name] = (I, err)
        print("line %-8s error %.3f -> %.4f (10) -> %.4f (%d); in target %.1f %%; ripple %.1f %% rms (10), %.1f %% (%d)" %
              (name, err[0], err[10], err[-1], K, 100 * I[on].sum(), 100 * v10.std() / v10.mean(), 100 * v.std() / v.mean(), K))
    gamble(A, B, c, mid, K, M)
    return u, B ** 2, np.abs(fwd(A + 0j)) ** 2, out


def gamble(A, B, c, mid, K, M, R=200):
    """How many of R random first guesses reach the good answer (error below 0.01) in K rounds."""
    ph = np.random.default_rng(0).uniform(-np.pi, np.pi, (R, N))
    for k in range(K + 1):
        G = np.zeros((R, M), complex); G[:, :N] = A * np.exp(1j * ph)
        G = np.fft.fftshift(np.fft.ifft(G, axis=1) * np.sqrt(M) * c, axes=1)
        H = np.fft.ifftshift(B * np.exp(1j * np.angle(G)), axes=1)
        ph = np.angle((np.fft.fft(H * c.conj(), axis=1) / np.sqrt(M))[:, :N])
    err = ((np.abs(G) - B) ** 2).sum(axis=1); v = np.abs(G[:, mid]) ** 2 / B[mid] ** 2; rip = v.std(axis=1) / v.mean(axis=1)
    print("line: %d of %d random guesses below 0.01 after %d rounds; median ripple of the others %.0f %%" %
          ((err < 0.01).sum(), R, K, 100 * np.median(rip[err >= 0.01])))


# ------------------------------------------------------------------ two axes: the letter lambda
def image(h=1.6, K=100, M=256):
    u = (np.arange(M) - M / 2) * LAM * F / (M * DX)
    U, V = np.meshgrid(u, u); XX, YY = np.meshgrid(X, X)
    c = np.exp(2j * np.pi * np.fft.fftfreq(M) * X[0] / DX); C = np.outer(c, c)
    A = np.exp(-(XX ** 2 + YY ** 2) / W0 ** 2); A /= np.sqrt((A ** 2).sum())
    t = TextPath((0, 0), "λ", size=1, prop=FontProperties(family="DejaVu Sans", weight="bold")); bb = t.get_extents()
    p = Path((t.vertices - [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2]) * h / (bb.y1 - bb.y0), t.codes)
    B = p.contains_points(np.c_[U.ravel(), V.ravel()]).reshape(M, M).astype(float)
    blur = np.exp(-(U ** 2 + V ** 2) / 0.05 ** 2)     # soften the edges to half the focus radius
    B = np.fft.ifft2(np.fft.fft2(B) * np.fft.fft2(np.fft.ifftshift(blur / blur.sum()))).real.clip(0); B /= np.sqrt((B ** 2).sum())

    def fwd(g):
        G = np.zeros((M, M), complex); G[:N, :N] = g
        return np.fft.fftshift(np.fft.ifft2(G) * M * C)

    def inv(H):
        return (np.fft.fft2(np.fft.ifftshift(H) * C.conj()) / M)[:N, :N]

    out = {}
    for name, ph in {"lens": lens_phase(XX ** 2 + YY ** 2, 1.2), "random": np.random.default_rng(1).uniform(-np.pi, np.pi, (N, N))}.items():
        ph, G, err = iterate(A, B, ph, fwd, inv, K)
        I = np.abs(G) ** 2; on = B > 0.5 * B.max(); v = I[on] / B[on] ** 2
        # vortices: points of the bright area round which the phase winds by 2 pi
        a = np.angle(G); d = lambda p, q: np.angle(np.exp(1j * (q - p)))
        wind = d(a[:-1, :-1], a[:-1, 1:]) + d(a[:-1, 1:], a[1:, 1:]) + d(a[1:, 1:], a[1:, :-1]) + d(a[1:, :-1], a[:-1, :-1])
        nv = int((np.abs(wind[on[:-1, :-1]]) > np.pi).sum())
        out[name] = (ph, I, err)
        print("image %-7s error %.3f -> %.4f (%d); in target %.1f %%; ripple %.0f %% rms; %d vortices in the bright area" %
              (name, err[0], err[-1], K, 100 * I[B > 0.1 * B.max()].sum(), 100 * v.std() / v.mean(), nv))
    return u, A ** 2, B ** 2, out


def fig_gs():
    print("focus of the unshaped beam: %.0f µm radius; field of the pixels: ±%.2f mm" % (1e3 * S, LAM * F / DX / 2))
    u, T, I0, L = line()
    v, A2, B2, Q = image()
    fig = plt.figure(figsize=(6.3, 6.3))
    # (a) the loop. Primes are typed as ′: matplotlib draws an apostrophe in $...$ from a font whose prime a browser shows as 0
    a = fig.add_axes([0.0, 0.70, 1.0, 0.30]); frameless(a, xlim=(0, 10), ylim=(0, 3.0), equal=False)
    BL, AM = "#E7EEFB", "#FBF1DC"
    xl, xr, yt, yb = 2.0, 8.0, 2.25, 0.55
    block(a, xl, yt, 3.3, 0.86, "field on the plate\n$A\\,e^{j\\varphi}$", fc=BL, ec=BLUE)
    block(a, xr, yt, 3.3, 0.86, "field in the focal plane\n$G = |G|\\,e^{j\\psi}$", fc=AM, ec=AMBER)
    block(a, xr, yb, 3.3, 0.86, "the wanted amplitude\n$B\\,e^{j\\psi}$", fc=AM, ec=AMBER)
    block(a, xl, yb, 3.3, 0.86, "back on the plate\n$g′ = |g′|\\,e^{j\\varphi′}$", fc=BL, ec=BLUE)
    wire(a, [(3.72, yt), (6.28, yt)]); wire(a, [(xr, 1.77), (xr, 1.03)]); wire(a, [(6.28, yb), (3.72, yb)]); wire(a, [(xl, 1.03), (xl, 1.77)])
    label(a, 5.0, yt + 0.2, "1 · Fourier transform"); label(a, 5.0, yb + 0.2, "3 · inverse transform")
    label(a, xr - 0.15, 1.4, "2 · keep ψ, replace $|G|$ by $B$", ha="right"); label(a, xl + 0.15, 1.4, "4 · keep φ′, replace $|g′|$ by $A$", ha="left")
    panel(a, "a")
    # (b-e) the letter
    s, y0 = 0.205, 0.415
    ims = [("b", "beam on the plate", A2, FIELD_CMAP, 2.0, None), ("c", "phase found", Q["lens"][0], "twilight", 2.0, (-np.pi, np.pi)),
           ("d", "focal plane, lens start", Q["lens"][1], FIELD_CMAP, 1.1, None), ("e", "focal plane, random start", Q["random"][1], FIELD_CMAP, 1.1, None)]
    top = np.percentile(Q["lens"][1][B2 > 0.25 * B2.max()], 99)
    for i, (k, t, im, cm, half, lim) in enumerate(ims):
        b = fig.add_axes([0.012 + i * 0.2557, y0, s, s])
        e = 2.0 if i < 2 else -v[0]
        if i >= 2: lim = (0, top)
        b.imshow(im, extent=(-e, e, -e, e), origin="lower", cmap=cm, vmin=lim and lim[0], vmax=lim and lim[1], interpolation="nearest" if i == 1 else "bilinear")
        b.set(xlim=(-half, half), ylim=(-half, half), xticks=[], yticks=[]); b.grid(False)
        for sp in b.spines.values(): sp.set_visible(True); sp.set_color(MUTED); sp.set_linewidth(0.6)
        b.set_title(t, fontsize=6.9, color=INK, pad=3); b.text(-0.02, 1.05, k, transform=b.transAxes, fontweight="bold", fontsize=9.5, color=INK, ha="right")
        if i == 1: b.add_patch(Rectangle((-half * 0.94, -half * 0.94), 1.24, 0.62, fc="white", ec="none", alpha=0.88, zorder=3))
        b.plot([-half * 0.88, -half * 0.88 + (1.0 if i < 2 else 0.5)], [-half * 0.86] * 2, color=INK, lw=1.6, zorder=4)
        b.text(-half * 0.88, -half * 0.8, "1 mm" if i < 2 else "0.5 mm", fontsize=6.2, color=INK, va="bottom", zorder=4)
    # (f) the flat-topped line, (g) the error
    n = T.max()
    c = fig.add_axes([0.075, 0.07, 0.40, 0.27])
    c.plot(u, I0 / n, color=MUTED, lw=1.0, ls=":", label="no plate")
    c.plot(u, L["random 1"][0] / n, color=AMBER, lw=1.0, label="random start")
    c.plot(u, L["lens"][0] / n, color=BLUE, label="lens start")
    c.plot(u, T / n, color=INK, lw=0.9, ls="--", label="target")
    c.set(xlim=(-1, 1), ylim=(0, 2.4)); finish(c, "Position in the focal plane (mm)", "Intensity (target = 1)"); c.legend(fontsize=6.4, loc="upper left", handlelength=1.5, borderaxespad=0.1)
    tag(c, "f")
    print("peak of the unshaped focus: %.1f times the flat top" % (I0.max() / n))
    d = fig.add_axes([0.585, 0.07, 0.40, 0.27]); k = np.arange(len(L["lens"][1]))
    for i in (1, 2, 3): d.semilogy(k, L["random %d" % i][1], color=AMBER, lw=1.0, label="random starts" if i == 1 else None)
    d.semilogy(k, L["flat"][1], color=TEAL, lw=1.0, label="flat phase"); d.semilogy(k, L["lens"][1], color=BLUE, label="lens start")
    d.set(xlim=(0, 100), ylim=(3e-3, 2)); finish(d, "Iteration", "Error ε"); d.legend(fontsize=6.4, loc="upper right", handlelength=1.5)
    tag(d, "g")
    save(fig, "ch03_gs")


if __name__ == "__main__":
    fig_gs()
