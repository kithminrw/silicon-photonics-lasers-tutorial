"""Inverse design by the adjoint method, for Chapter 34 (Section 34.14, Worked Example 34.4, Figure 34.12).

    python -I -X utf8 figsrc/ch33_adjoint.py run      # the computations; writes figsrc/ch33_adjoint.json (minutes)
    python -I -X utf8 figsrc/ch33_adjoint.py fig      # draws assets/figs/ch33_adjoint.svg from the JSON files
    python -I -X utf8 figsrc/ch33_adjoint.py numbers  # prints the numbers quoted in the chapter

The solver: 2D frequency-domain finite differences (FDFD) on a Yee grid for E_z, the electric field out of the plane,
in the chapter's 2D effective-index model (core 2.848 in oxide 1.444, 1550 nm), with stretched-coordinate PMLs on all
four sides. Because E_z is parallel to every wall, a cell cut by a wall takes the area-weighted mean permittivity.
Maxwell's equations become one sparse linear system,

    A(eps) x = b,   A = (1/s_x) d/dx (1/s_x) d/dx + (1/s_y) d/dy (1/s_y) d/dy + k0^2 diag(eps),

with x the field at every cell and b a current sheet shaped like the input guide's fundamental mode. The figure of
merit F is the power fraction carried by one mode m of the output guide,

    F = T_m = (beta_m / beta_0) |c_m . x|^2 / |a_ref|^2,

c_m the mode's profile on the monitor column (times the cell size) and a_ref the input mode's amplitude in a straight
reference guide. Its gradient with respect to the permittivity of every cell p follows from one more solve:

    A^T x_adj = dF/dx = (beta_m / beta_0) conj(c_m . x) c_m / |a_ref|^2,    dF/d eps_p = -2 k0^2 Re(x_adj,p x_p),

and one LU factorisation of A serves both solves.

run:
 1. a uniform grey start (every design cell half core): the field is even, the output mode odd, so T and its
    gradient vanish;
 2. gradient check at a random grey design: the adjoint dF/d eps against central finite differences at 12 cells, and
    the whole chain (filter and projection) against finite differences in the design variables at 6 cells;
 3. cost: the time of one factorisation and of one solve, and what finite differences for every cell would take;
 4. topology optimisation of a TE0 -> TE1 mode converter (0.5 um guide in, 1.0 um guide out) in a 2 x 2 um region:
    one density per 20 nm cell (10 000), conic filter of radius 100 nm, tanh projection with beta 1 -> 64 (seven
    stages), L-BFGS-B on each stage, from three random starts;
 5. the best binary design again on a 10 nm grid, with every edge of the pattern moved by -20 ... +20 nm, and the
    smallest solid and void features of the pattern measured by morphological opening and closing.
The design is written to the JSON so that figsrc/ch33_adjoint_meep.py can check it in MEEP (2D FDTD).
"""
import json, os, sys, time
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.optimize import minimize
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "ch33_adjoint.json")
OUT_MEEP = os.path.join(HERE, "ch33_adjoint_meep.json")
LAM, N_CORE, N_CLAD = 1.55, 2.8482, 1.4440
K0 = 2 * np.pi / LAM
E_HI, E_LO = N_CORE ** 2, N_CLAD ** 2
LX, LY, PML = 5.0, 4.0, 0.5                     # window and PML thickness (um)
YC, W_IN, W_OUT = 2.0, 0.5, 1.0                 # guide axis and widths
RX0, RX1, RY0, RY1 = 1.5, 3.5, 1.0, 3.0         # design region
X_SRC, X_REF, X_MON = 0.9, 1.2, 4.2             # source, reflection monitor, output monitor
R_FILT = 0.10                                   # conic filter radius
BETAS = [1, 2, 4, 8, 16, 32, 64]
ITERS = [20, 20, 20, 20, 20, 20, 20]            # L-BFGS-B iterations per projection stage
SEEDS = [1, 2, 3]
R_PML = 1e-8


def overlap1d(c, h, a, b):
    """Fraction of each cell [c - h/2, c + h/2] inside [a, b]."""
    return np.clip((np.minimum(c + h / 2, b) - np.maximum(c - h / 2, a)) / h, 0, 1)


class Grid:
    def __init__(self, h):
        self.h = h
        self.nx, self.ny = round(LX / h), round(LY / h)
        self.x = (np.arange(self.nx) + 0.5) * h
        self.y = (np.arange(self.ny) + 0.5) * h
        fin = overlap1d(self.y, h, YC - W_IN / 2, YC + W_IN / 2)
        fout = overlap1d(self.y, h, YC - W_OUT / 2, YC + W_OUT / 2)
        gin = overlap1d(self.x, h, -1, RX0)
        gout = overlap1d(self.x, h, RX1, LX + 1)
        self.eps0 = E_LO + (E_HI - E_LO) * (np.outer(gin, fin) + np.outer(gout, fout))     # guides, empty region
        self.eps_ref = E_LO + (E_HI - E_LO) * np.outer(np.ones(self.nx), fin)            # straight input guide
        self.i0, self.i1 = round(RX0 / h), round(RX1 / h)
        self.j0, self.j1 = round(RY0 / h), round(RY1 / h)
        self.L = (sp.kron(self.lap1(self.nx), sp.identity(self.ny)) +
                  sp.kron(sp.identity(self.nx), self.lap1(self.ny))).tocsc()
        # modes of the two guides, on the same grid (no PML: the tails are negligible there)
        self.b_in, self.e_in = self.modes(E_LO + (E_HI - E_LO) * fin)
        self.b_out, self.e_out = self.modes(E_LO + (E_HI - E_LO) * fout)
        self.isrc, self.iref, self.imon = [int(round(v / h - 0.5)) for v in (X_SRC, X_REF, X_MON)]
        b = np.zeros((self.nx, self.ny), complex)
        b[self.isrc] = self.e_in[0]
        self.b = b.ravel()
        xr = self.solve(self.eps_ref)[0].reshape(self.nx, self.ny)
        self.a_ref = h * self.e_in[0] @ xr[self.imon]
        self.a_ref_r = h * self.e_in[0] @ xr[self.iref]
        self.x_ref = xr

    def lap1(self, n):
        h = self.h
        e = np.ones(n)
        Df = sp.diags([-e, e[:-1]], [0, 1], shape=(n, n), format="csr") / h
        Db = -Df.T
        smax = 4 * np.log(1 / R_PML) / (2 * N_CLAD * PML)          # cubic grading, R = 1e-8 at normal incidence
        def s(pos):
            d = np.maximum(PML - pos, 0) + np.maximum(pos - (n * h - PML), 0)
            return 1 - 1j * smax * (d / PML) ** 3 / K0
        sf, sc = s((np.arange(n) + 1.0) * h), s((np.arange(n) + 0.5) * h)
        return sp.diags(1 / sc) @ Db @ sp.diags(1 / sf) @ Df

    def modes(self, eps_col):
        h, n = self.h, len(eps_col)
        e = np.ones(n)
        Df = sp.diags([-e, e[:-1]], [0, 1], shape=(n, n)).toarray() / h
        M = -Df.T @ Df + K0 ** 2 * np.diag(eps_col)
        w, v = np.linalg.eigh(M)
        keep = w > K0 ** 2 * E_LO
        w, v = w[keep][::-1], v[:, keep][:, ::-1]
        v = v / np.sqrt(h * np.sum(v ** 2, axis=0))
        for k in range(v.shape[1]):                                 # first lobe positive
            jj = np.argmax(np.abs(v[:, k]) > 0.3 * np.abs(v[:, k]).max())
            v[:, k] *= np.sign(v[jj, k])
        return np.sqrt(w), v.T

    def solve(self, eps):
        A = (self.L + K0 ** 2 * sp.diags(eps.ravel())).tocsc()
        lu = splu(A, permc_spec="COLAMD")
        return lu.solve(self.b), lu

    def amps(self, x):
        """Power fractions in each output mode, and the TE0 power reflected."""
        X = x.reshape(self.nx, self.ny)
        a = self.h * self.e_out @ X[self.imon]
        T = (self.b_out / self.b_in[0]) * np.abs(a) ** 2 / abs(self.a_ref) ** 2
        ar = self.h * self.e_in[0] @ (X[self.iref] - self.x_ref[self.iref])
        return T, abs(ar) ** 2 / abs(self.a_ref_r) ** 2

    def fom_grad(self, eps, m=1):
        """F = T_m and dF/d eps at every cell: one factorisation, a forward and an adjoint solve."""
        x, lu = self.solve(eps)
        c = np.zeros((self.nx, self.ny))
        c[self.imon] = self.h * self.e_out[m]
        c = c.ravel()
        a = c @ x
        kap = (self.b_out[m] / self.b_in[0]) / abs(self.a_ref) ** 2
        F = kap * abs(a) ** 2
        xa = lu.solve(kap * np.conj(a) * c, trans="T")
        g = -2 * K0 ** 2 * np.real(xa * x)
        return F, g.reshape(self.nx, self.ny), x

    def embed(self, rho):
        eps = self.eps0.copy()
        eps[self.i0:self.i1, self.j0:self.j1] = E_LO + rho * (E_HI - E_LO)
        return eps


# ------------------------------------------------------------------ density, filter, projection
def kernel(h):
    n = int(np.ceil(R_FILT / h))
    t = np.arange(-n, n + 1) * h
    X, Y = np.meshgrid(t, t, indexing="ij")
    return np.maximum(0, 1 - np.hypot(X, Y) / R_FILT)


def make_design(G):
    K = kernel(G.h)
    shape = (G.i1 - G.i0, G.j1 - G.j0)
    norm = ndimage.convolve(np.ones(shape), K, mode="constant")
    filt = lambda th: ndimage.convolve(th, K, mode="constant") / norm
    filt_T = lambda v: ndimage.convolve(v / norm, K, mode="constant")
    def proj(r, beta, eta=0.5):
        return (np.tanh(beta * eta) + np.tanh(beta * (r - eta))) / (np.tanh(beta * eta) + np.tanh(beta * (1 - eta)))
    def proj_d(r, beta, eta=0.5):
        return beta * (1 - np.tanh(beta * (r - eta)) ** 2) / (np.tanh(beta * eta) + np.tanh(beta * (1 - eta)))
    def fg(th, beta):
        rt = filt(th)
        rb = proj(rt, beta)
        F, gE, _ = G.fom_grad(G.embed(rb))
        gR = gE[G.i0:G.i1, G.j0:G.j1] * (E_HI - E_LO)
        return F, filt_T(gR * proj_d(rt, beta)), rb
    return shape, filt, proj, fg


def opening_size(sol, h, region):
    """Largest disk diameter (nm) whose opening leaves the solid unchanged inside the region (to one cell per
    10 000), and the same for the void by closing."""
    out = {}
    for name, img in (("solid", sol), ("void", ~sol)):
        best = 0
        for r in range(1, 30):
            t = np.arange(-r, r + 1)
            disk = (t[:, None] ** 2 + t[None, :] ** 2) <= r * r
            op = ndimage.binary_opening(img, structure=disk, border_value=0)
            changed = np.count_nonzero((op != img)[region])
            if changed > 1e-4 * np.count_nonzero(region):
                break
            best = 2 * r + 1
        out[name] = round(1000 * best * h)
    return out


def shifted(sol_full, region, r):
    """The pattern inside the region with every edge moved by r cells (r > 0 outwards), guides untouched."""
    if r == 0:
        return sol_full
    t = np.arange(-abs(r), abs(r) + 1)
    disk = (t[:, None] ** 2 + t[None, :] ** 2) <= r * r
    new = (ndimage.binary_dilation(sol_full, structure=disk) if r > 0 else
           ndimage.binary_erosion(sol_full, structure=disk, border_value=1))
    out = sol_full.copy()
    out[region] = new[region]
    return out


# ------------------------------------------------------------------ the computations
def run():
    res = {}
    t0 = time.time()
    G = Grid(0.02)
    print(f"grid {G.nx} x {G.ny} = {G.nx * G.ny} unknowns; input n_eff {G.b_in[0] / K0:.4f}; "
          f"output n_eff {[round(b / K0, 4) for b in G.b_out]}")
    res["grid"] = dict(h=G.h, nx=G.nx, ny=G.ny, unknowns=G.nx * G.ny, ncells=(G.i1 - G.i0) * (G.j1 - G.j0),
                       neff_in=list(G.b_in / K0), neff_out=list(G.b_out / K0))
    shape, filt, proj, fg = make_design(G)

    # 1. a uniform grey start
    F, gE, _ = G.fom_grad(G.embed(0.5 * np.ones(shape)))
    res["symmetric"] = dict(T=F, maxgrad=float(np.abs(gE).max()))
    print("uniform grey start: T", F, "max |dT/deps|", np.abs(gE).max())

    # 2. gradient check at a random grey design
    rng = np.random.default_rng(7)
    rho = np.clip(0.5 + 0.25 * rng.standard_normal(shape), 0, 1)
    rho = filt(rho)
    eps = G.embed(rho)
    tf = time.perf_counter()
    A = (G.L + K0 ** 2 * sp.diags(eps.ravel())).tocsc()
    lu = splu(A, permc_spec="COLAMD")
    t_fact = time.perf_counter() - tf
    ts = time.perf_counter()
    for _ in range(5):
        lu.solve(G.b)
    t_solve = (time.perf_counter() - ts) / 5
    tg = time.perf_counter()
    F0, gE, _ = G.fom_grad(eps)
    t_grad = time.perf_counter() - tg
    print(f"T at the random grey design {F0:.5f}; factorisation {t_fact:.3f} s, solve {t_solve:.4f} s, "
          f"F and its gradient {t_grad:.3f} s")
    reg = gE[G.i0:G.i1, G.j0:G.j1]
    flat = np.argsort(np.abs(reg).ravel())[::-1]
    picks = list(flat[[0, 3, 30, 300]]) + list(rng.choice(reg.size, 8, replace=False))
    d = 1e-4
    chk = []
    for q in picks:
        i, j = np.unravel_index(q, shape)
        ep, em = eps.copy(), eps.copy()
        ep[G.i0 + i, G.j0 + j] += d
        em[G.i0 + i, G.j0 + j] -= d
        Fp = G.amps(G.solve(ep)[0])[0][1]
        Fm = G.amps(G.solve(em)[0])[0][1]
        fd = (Fp - Fm) / (2 * d)
        chk.append(dict(i=int(i), j=int(j), adj=float(reg[i, j]), fd=float(fd)))
        print(f"  cell ({i:3d}, {j:3d}): adjoint {reg[i, j]: .6e}  finite difference {fd: .6e}  "
              f"ratio {reg[i, j] / fd:.7f}")
    # the whole chain at beta = 8, in the design variables
    th = np.clip(0.5 + 0.25 * rng.standard_normal(shape), 0, 1)
    Fth, gth, _ = fg(th, 8)
    chk2 = []
    dth = 1e-4
    for q in rng.choice(th.size, 6, replace=False):
        i, j = np.unravel_index(q, shape)
        tp, tm = th.copy(), th.copy()
        tp[i, j] += dth
        tm[i, j] -= dth
        fd = (fg(tp, 8)[0] - fg(tm, 8)[0]) / (2 * dth)
        chk2.append(dict(i=int(i), j=int(j), adj=float(gth[i, j]), fd=float(fd)))
        print(f"  theta ({i:3d}, {j:3d}): adjoint {gth[i, j]: .6e}  finite difference {fd: .6e}  "
              f"ratio {gth[i, j] / fd:.7f}")
    res["check"] = dict(T=F0, delta_eps=d, cells=chk, theta=chk2, delta_theta=dth, beta=8,
                        t_fact=t_fact, t_solve=t_solve, t_grad=t_grad)

    # 4. optimisation from three random starts
    runs = []
    for seed in SEEDS:
        r = np.random.default_rng(seed)
        th = np.clip(0.5 + 0.1 * r.standard_normal(shape), 0, 1).ravel()
        hist, stage_end = [], []
        nev = 0
        ts = time.time()
        for beta, it in zip(BETAS, ITERS):
            def fun(v):
                nonlocal nev
                F, g, _ = fg(v.reshape(shape), beta)
                nev += 1
                hist.append(F)
                return -F, -g.ravel()
            sol = minimize(fun, th, jac=True, method="L-BFGS-B", bounds=[(0, 1)] * th.size,
                           options=dict(maxiter=it, maxfun=3 * it))
            th = sol.x
            rb = proj(filt(th.reshape(shape)), beta)
            grey = float(np.mean((rb > 0.05) & (rb < 0.95)))
            stage_end.append(dict(beta=beta, nev=nev, T=float(-sol.fun), grey=grey))
            print(f"  seed {seed} beta {beta:3d}: T {-sol.fun:.4f}, {nev} evaluations, grey fraction {grey:.3f}")
        rb = proj(filt(th.reshape(shape)), BETAS[-1])
        binary = rb > 0.5
        T, R = G.amps(G.solve(G.embed(binary.astype(float)))[0])
        print(f"  seed {seed}: binary design T {list(np.round(T, 4))}, R {R:.2e}  ({time.time() - ts:.0f} s)")
        runs.append(dict(seed=seed, hist=hist, stages=stage_end, binary=binary.astype(int).tolist(),
                         T_bin=list(T), R_bin=R, time=time.time() - ts))
    res["runs"] = runs
    best = max(runs, key=lambda q: q["T_bin"][1])
    binary = np.array(best["binary"], bool)
    _, _, xb = G.fom_grad(G.embed(binary.astype(float)))
    res["best"] = dict(seed=best["seed"], field=xb.reshape(G.nx, G.ny)[::2, ::2].real.round(5).tolist(),
                       field_abs=np.abs(xb.reshape(G.nx, G.ny))[::2, ::2].round(5).tolist())

    # 5. the best design on a 10 nm grid, edges moved, and its smallest features
    G2 = Grid(0.01)
    fine = np.kron(binary, np.ones((2, 2), bool))
    full = G2.eps0 > 0.5 * (E_HI + E_LO)
    region = np.zeros_like(full)
    region[G2.i0:G2.i1, G2.j0:G2.j1] = True
    full[region] = fine.ravel()
    shifts = []
    for r in (-2, -1, 0, 1, 2):
        pat = shifted(full, region, r)
        eps = G2.eps0.copy()
        eps[region] = np.where(pat[region], E_HI, E_LO)
        T, R = G2.amps(G2.solve(eps)[0])
        shifts.append(dict(shift_nm=10 * r, T=list(T), R=R))
        print(f"  10 nm grid, edges moved {10 * r:+d} nm: T {list(np.round(T, 4))}, R {R:.2e}")
    res["fine"] = dict(h=0.01, unknowns=G2.nx * G2.ny, shifts=shifts,
                       neff_in=list(G2.b_in / K0), neff_out=list(G2.b_out / K0))
    sizes = opening_size(full, 0.01, region)
    res["features"] = sizes
    print("smallest features (nm):", sizes)
    res["time"] = time.time() - t0
    json.dump(res, open(OUT, "w"), indent=1)
    json.dump(dict(h=0.02, region=[RX0, RY0, RX1, RY1], lx=LX, ly=LY, pml=PML, yc=YC, w_in=W_IN, w_out=W_OUT,
                   x_src=X_SRC, x_mon=X_MON, n_core=N_CORE, n_clad=N_CLAD, lam=LAM, binary=best["binary"]),
              open(OUT_MEEP.replace(".json", "_design.json"), "w"))
    print(f"wrote {OUT} ({time.time() - t0:.0f} s)")


# ------------------------------------------------------------------ the figure
def fig():
    sys.path.insert(0, HERE)
    from figstyle import plt, finish, tag, INK, MUTED, BLUE, AMBER, TEAL, RED, VIOLET, GRID, C1, C2, C3
    from geomstyle import save, SIGNED_CMAP
    from matplotlib.colors import ListedColormap
    from matplotlib.patches import Rectangle
    res = json.load(open(OUT))
    meep = json.load(open(OUT_MEEP)) if os.path.exists(OUT_MEEP) else None
    fig = plt.figure(figsize=(6.3, 4.7))
    # (a) the design and the field
    a = fig.add_axes([0.035, 0.53, 0.45, 0.43])
    best = [r for r in res["runs"] if r["seed"] == res["best"]["seed"]][0]
    binary = np.array(best["binary"], bool)
    h = res["grid"]["h"]
    xs = np.arange(0, LX + 1e-9, h)
    ys = np.arange(0, LY + 1e-9, h)
    core = np.zeros((round(LX / h), round(LY / h)))
    xc, yc = (xs[:-1] + xs[1:]) / 2, (ys[:-1] + ys[1:]) / 2
    core += np.outer(xc < RX0, np.abs(yc - YC) < W_IN / 2) + np.outer(xc > RX1, np.abs(yc - YC) < W_OUT / 2)
    i0, j0 = round(RX0 / h), round(RY0 / h)
    core[i0:i0 + binary.shape[0], j0:j0 + binary.shape[1]] = binary
    F = np.array(res["best"]["field"])
    hf = 2 * h
    vmax = np.abs(F[round(PML / hf):-round(PML / hf), round(PML / hf):-round(PML / hf)]).max()
    a.imshow(F.T, origin="lower", extent=(0, LX, 0, LY), cmap=SIGNED_CMAP, vmin=-vmax, vmax=vmax,
             interpolation="bilinear", zorder=1)
    a.contour(xc, yc, core.T, levels=[0.5], colors=INK, linewidths=0.6, zorder=3)
    a.add_patch(Rectangle((RX0, RY0), RX1 - RX0, RY1 - RY0, fill=False, ec=AMBER, lw=1.0, ls=(0, (4, 2)), zorder=4))
    for xv, lab in ((X_SRC, "source"), (X_MON, "monitor")):
        a.plot([xv, xv], [YC - 0.8, YC + 0.8], color=MUTED, lw=0.8, ls=(0, (2, 1.5)), zorder=4)
        a.text(xv, YC + 0.88, lab, ha="center", va="bottom", fontsize=6.2, color=MUTED, zorder=5)
    a.add_patch(Rectangle((0, 0), LX, LY, fill=False, ec=MUTED, lw=0.5))
    for (x0, y0, w, hh) in ((0, 0, PML, LY), (LX - PML, 0, PML, LY), (0, 0, LX, PML), (0, LY - PML, LX, PML)):
        a.add_patch(Rectangle((x0, y0), w, hh, fc="#57647A", ec="none", alpha=0.10, zorder=2))
    a.text(RX0 + 0.03, RY1 + 0.06, "design region 2 × 2 µm", fontsize=6.2, color=AMBER, va="bottom", zorder=5)
    a.text(0.55, 0.6, "TE0 in", fontsize=6.4, color=INK, zorder=5)
    a.text(LX - 0.55, 0.6, "TE1 out", fontsize=6.4, color=INK, ha="right", zorder=5)
    a.text(0.08, LY - 0.08, "PML", fontsize=5.8, color=MUTED, va="top", zorder=5)
    a.set_xlim(0, LX); a.set_ylim(0, LY); a.set_aspect("equal")
    a.set_xticks([0, 1, 2, 3, 4, 5]); a.set_yticks([0, 1, 2, 3, 4])
    a.grid(False)
    finish(a, xlabel="x (µm)", ylabel="y (µm)")
    tag(a, "a")
    # (b) convergence from three starts
    b = fig.add_axes([0.585, 0.585, 0.40, 0.375])
    cols = [C1, C2, C3]
    for r, col in zip(res["runs"], cols):
        hh = np.array(r["hist"])
        b.plot(np.arange(1, len(hh) + 1), hh, color=col, lw=0.9, label=f"start {r['seed']}: {100 * r['T_bin'][1]:.1f} %")
        b.plot([len(hh) + 4], [r["T_bin"][1]], "o", color=col, ms=3.2, mfc="white", mew=1.0, clip_on=False)
    for s in res["runs"][0]["stages"][:-1]:
        b.axvline(s["nev"] + 0.5, color=GRID, lw=0.8, zorder=0)
    ymax = 1.0
    for k, s in enumerate(res["runs"][0]["stages"]):
        x0 = 0 if k == 0 else res["runs"][0]["stages"][k - 1]["nev"]
        b.text((x0 + s["nev"]) / 2, 1.03, f"β={s['beta']}", fontsize=5.4, color=MUTED, ha="center", va="bottom",
               clip_on=False)
    b.set_ylim(0, 1.0); b.set_xlim(0, max(len(r["hist"]) for r in res["runs"]) + 8)
    b.set_yticks([0, 0.25, 0.5, 0.75, 1.0]); b.set_yticklabels(["0", "25", "50", "75", "100"])
    finish(b, xlabel="forward + adjoint solves", ylabel="power into TE1 (%)")
    b.legend(loc="lower right", fontsize=6.0, handlelength=1.4, title="circles: binary design", title_fontsize=5.8)
    tag(b, "b")
    # (c) gradient check
    c = fig.add_axes([0.095, 0.09, 0.36, 0.33])
    ck = res["check"]
    ad = 1e5 * np.array([q["adj"] for q in ck["cells"]]); fd = 1e5 * np.array([q["fd"] for q in ck["cells"]])   # in units of 1e-5
    lim = 1.15 * max(np.abs(ad).max(), np.abs(fd).max())
    c.plot([-lim, lim], [-lim, lim], color=MUTED, lw=0.7, ls=(0, (3, 2)), zorder=1)
    c.plot(fd, ad, "o", color=C1, ms=3.6, mfc="white", mew=1.0, zorder=3, label="d$T$/d$\\varepsilon$, 12 cells")
    ad2 = np.array([q["adj"] for q in ck["theta"]]); fd2 = np.array([q["fd"] for q in ck["theta"]])
    s2 = lim / max(np.abs(ad2).max(), np.abs(fd2).max()) * 0.8
    c.plot(fd2 * s2, ad2 * s2, "s", color=C2, ms=3.2, mfc="white", mew=1.0, zorder=3,
           label="d$T$/d$\\theta$ through filter\nand projection (scaled), 6 cells")
    rel = max(np.max(np.abs(ad / fd - 1)), np.max(np.abs(ad2 / fd2 - 1)))
    c.text(0.04, 0.96, f"largest difference\n{rel:.0e} of the value".replace("e-0", "e−"), transform=c.transAxes,
           fontsize=6.0, va="top", color=INK)
    c.set_xlim(-lim, lim); c.set_ylim(-lim, lim); c.set_aspect("equal")
    finish(c, xlabel="central finite difference (×10⁻⁵)", ylabel="adjoint (×10⁻⁵)")
    c.legend(loc="lower right", fontsize=5.6, handlelength=1.0)
    tag(c, "c")
    # (d) robustness and verification
    d = fig.add_axes([0.585, 0.09, 0.40, 0.33])
    sh = res["fine"]["shifts"]
    xsft = [q["shift_nm"] for q in sh]
    d.plot(xsft, [100 * q["T"][1] for q in sh], "o-", color=C1, ms=3.4, lw=1.1, label="FDFD, 10 nm grid")
    T20 = 100 * best["T_bin"][1]
    d.plot([0], [T20], "D", color=C3, ms=3.6, label="FDFD, 20 nm (optimiser's grid)")
    if meep:
        for rr, mk, col in ((50, "^", C2), (100, "v", RED), (200, "s", VIOLET)):
            q = [m for m in meep["runs"] if m["res"] == rr]
            if q:
                d.plot([0], [100 * q[0]["T"][1]], mk, color=col, ms=4.0, mfc="white", mew=1.0,
                       label=f"MEEP, {rr} px/µm ({1000 // rr} nm)")
    d.set_xticks(xsft)
    d.set_xlabel("every edge of the pattern moved (nm)")
    d.set_ylabel("power into TE1 (%)")
    lo = min([100 * q["T"][1] for q in sh] + ([100 * m["T"][1] for m in meep["runs"]] if meep else []))
    d.set_ylim(10 * np.floor(lo / 10) - 20, 100)   # room for the legend below the lowest point
    d.legend(loc="lower left", fontsize=5.6, handlelength=1.0)   # the MEEP points sit low at x = 0
    tag(d, "d")
    save(fig, "ch33_adjoint")


def numbers():
    res = json.load(open(OUT))
    g, ck = res["grid"], res["check"]
    print("grid", g)
    print("symmetric start", res["symmetric"])
    ratios = [q["adj"] / q["fd"] for q in ck["cells"]] + [q["adj"] / q["fd"] for q in ck["theta"]]
    print("ratios min/max", min(ratios), max(ratios), "largest |ratio - 1|", max(abs(r - 1) for r in ratios))
    tf, tsol = ck["t_fact"], ck["t_solve"]
    print(f"factorisation {tf:.3f} s, solve {tsol:.4f} s, F and gradient {ck['t_grad']:.3f} s")
    n = g["ncells"]
    print(f"finite differences, one-sided, for {n} cells: {n + 1} factorisations = {(n + 1) * (tf + tsol) / 60:.1f} min;"
          f" central {2 * n} = {2 * n * (tf + tsol) / 60:.1f} min")
    print(f"adjoint: one factorisation and two solves = {tf + 2 * tsol:.3f} s; extra cost of the gradient over the "
          f"forward solve {tsol / (tf + tsol) * 100:.1f} %")
    for r in res["runs"]:
        print("seed", r["seed"], "evaluations", len(r["hist"]), "stages", [(s["beta"], round(s["T"], 4), round(s["grey"], 3)) for s in r["stages"]],
              "binary T", [round(v, 4) for v in r["T_bin"]], "R", r["R_bin"], f"time {r['time']:.0f} s")
    print("fine", res["fine"]["unknowns"], [(q["shift_nm"], [round(v, 4) for v in q["T"]], q["R"]) for q in res["fine"]["shifts"]])
    print("features", res["features"])
    if os.path.exists(OUT_MEEP):
        print("meep", json.load(open(OUT_MEEP)))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "fig"
    {"run": run, "fig": fig, "numbers": numbers}[what]()
