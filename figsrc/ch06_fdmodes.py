"""ch06_fdmodes.py -- a full-vector finite-difference mode solver for the Chapter 6 sweeps (hybrid modes, dispersion).

Run  python -I -X utf8 figsrc/ch06_fdmodes.py           validation against the book's femwell values (Table 6.1)
     python -I -X utf8 figsrc/ch06_fdmodes.py conv      grid convergence of the 500 x 220 nm strip

The formulation is the standard one on a Yee grid (as in the book's in-browser mode solver, Section 6.4, and in
Fallahkhair, Li and Murphy's vector solver): with fields varying as exp(-j beta z) the transverse electric field obeys

    beta^2 E_x = k0^2 eps_x E_x + d/dx Phi - d/dy Psi,
    beta^2 E_y = k0^2 eps_y E_y + d/dy Phi + d/dx Psi,
    Phi = [d/dx (eps_x E_x) + d/dy (eps_y E_y)] / eps_z   (= j beta E_z, from div D = 0),
    Psi = d/dx E_y - d/dy E_x                            (proportional to H_z).

E_x sits at (cell centre in x, grid line in y), E_y at (grid line in x, cell centre in y), Phi on the nodes and Psi
at the cell centres. Every material interface lies on a grid line, so each cell holds one material; eps_x and
eps_y are the averages of the two cells beside the sample along the interface they lie on (the field there is
tangential), eps_z of the four cells around a node, and the normal-D condition is carried by Phi. The grid is
non-uniform: cells of h0 at every interface, growing geometrically away from them. Outer walls are perfect
electric conductors, placed far enough out (several decay lengths) not to matter.

Mirror symmetry about x = 0 halves the problem. Class 'pec' (E_y = E_z = 0 on the plane, E_x even) holds TE0,
TM1, TE2, ...; class 'pmc' (E_x odd, E_y even) holds TM0, TE1, TM2, ... TE1 and TM0 share the 'pmc' class, which
is why they can couple when the up-down symmetry is broken.

Materials: the book's Sellmeier models (Appendix B): Si (Li 1980), SiO2 (Malitson 1965), Si3N4 (Luke 2015).
"""
import sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sla


# ------------------------------------------------------------------ materials (Appendix B)
def n_si(l):
    l1 = 1.1071
    return np.sqrt(11.6858 + 0.939816 / l**2 + 0.00810461 * l1**2 / (l**2 - l1**2))


def n_sio2(l):
    return np.sqrt(1 + 0.6961663 * l**2 / (l**2 - 0.0684043**2) + 0.4079426 * l**2 / (l**2 - 0.1162414**2)
                   + 0.8974794 * l**2 / (l**2 - 9.896161**2))


def n_sin(l):
    return np.sqrt(1 + 3.0249 * l**2 / (l**2 - 0.1353406**2) + 40314 * l**2 / (l**2 - 1239.842**2))


MAT = {"Si": n_si, "SiO2": n_sio2, "SiN": n_sin, "air": lambda l: 1.0 + 0 * l}


def nmat(m, lam):
    """Index of material m (a name in MAT, or a number for a constant index) at wavelength lam (um)."""
    return float(m) if isinstance(m, (int, float)) else float(MAT[m](lam))


# ------------------------------------------------------------------ grids
def gridlines(lo, hi, keys, h0, grow, hmax):
    """Grid lines on [lo, hi] through every key point; spacing h0 at the keys, growing by `grow` per cell away from
    them, never more than hmax(x) (a function, so the core can be kept finer than the cladding)."""
    pts = sorted(set([lo, hi] + [k for k in keys if lo + 1e-9 < k < hi - 1e-9]))
    allk = np.array(sorted(set(keys))) if keys else np.array([lo])   # refine at the interfaces only, not at the walls

    def h(x):
        d = np.min(np.abs(allk[:, None] - x[None, :]), axis=0)
        return np.minimum(hmax(x), h0 + (grow - 1.0) * d)
    out = [pts[0]]
    for a, b in zip(pts[:-1], pts[1:]):
        m = 2000
        xm = a + (b - a) * (np.arange(m) + 0.5) / m
        F = np.concatenate([[0.0], np.cumsum((b - a) / m / h(xm))])
        n = max(1, int(np.ceil(F[-1] - 1e-6)))
        xs = np.interp(np.linspace(0, F[-1], n + 1), F, a + (b - a) * np.arange(m + 1) / m)
        out.extend(list(xs[1:-1]) + [b])
    return np.array(out)


class Guide:
    """A channel or rib waveguide: core of width W and thickness t on the box (y < 0), with an optional slab of
    thickness s (a rib), under a top cladding. Materials are names in MAT."""
    def __init__(self, W, t, s=0.0, core="Si", box="SiO2", top="SiO2"):
        self.W, self.t, self.s, self.core, self.box, self.top = W, t, s, core, box, top

    def eps_cells(self, xc, yc, lam):
        nc, nb, nt = nmat(self.core, lam), nmat(self.box, lam), nmat(self.top, lam)
        X, Y = np.meshgrid(xc, yc, indexing="ij")
        e = np.where(Y < 0, nb**2, nt**2).astype(float)
        incore = (Y > 0) & (((Y < self.t) & (np.abs(X) < self.W / 2)) | (Y < self.s))
        e[incore] = nc**2
        return e, incore


def make_grid(g, lam, half=True, h0=0.002, grow=1.12, hcx=0.01, hcy=0.006, hclad=0.12, ext_x=None, ext_b=None, ext_t=None):
    """Grid lines for guide g: fine at the core faces, coarse far out. Extents (um beyond the core) default to
    about 2.5 um laterally and 2 um vertically, ample for guided modes more than ~0.01 above the cladding."""
    ext_x = 2.5 if ext_x is None else ext_x
    ext_b = 2.0 if ext_b is None else ext_b
    ext_t = 2.0 if ext_t is None else ext_t
    X1 = g.W / 2 + ext_x
    kx = [g.W / 2] + ([0.0] if not half else [])
    hx = lambda x: np.where(np.abs(x) < g.W / 2, hcx, hclad)
    if half:
        xl = gridlines(0.0, X1, kx, h0, grow, hx)
    else:
        xl = gridlines(-X1, X1, [-g.W / 2, g.W / 2], h0, grow, hx)
    ky = [0.0, g.t] + ([g.s] if 0.002 < g.s < g.t - 0.002 else [])
    hy = lambda y: np.where((y > 0) & (y < g.t), hcy, hclad)
    yl = gridlines(-ext_b, g.t + ext_t, ky, h0, grow, hy)
    return xl, yl


# ------------------------------------------------------------------ operator
def _dfwd(n_lines, d):
    """Forward difference, lines (n_lines) -> cells (n_lines - 1)."""
    nc = n_lines - 1
    r = np.arange(nc)
    return sp.csr_matrix((np.concatenate([-1 / d, 1 / d]), (np.concatenate([r, r]), np.concatenate([r, r + 1]))),
                         shape=(nc, n_lines))


def _dbwd(n_cells, h, row0):
    """Backward difference, cells (n_cells) -> lines (n_cells + 1); rows 1..n_cells-1 interior, row n_cells zero
    (a wall). row0: None (a wall), 'even' (mirror plane, the quantity even: zero row) or 'odd' (2 g0 / h0)."""
    rows, cols, vals = [], [], []
    for i in range(1, n_cells):
        rows += [i, i]; cols += [i, i - 1]; vals += [1 / h[i], -1 / h[i]]
    if row0 == "odd":
        rows.append(0); cols.append(0); vals.append(2 / h[0])
    return sp.csr_matrix((vals, (rows, cols)), shape=(n_cells + 1, n_cells))


class Problem:
    """The discrete operator for guide g at wavelength lam on grid (xl, yl); cls = 'pec' | 'pmc' (half domain,
    mirror at xl[0] = 0) or 'full'."""
    def __init__(self, g, lam, xl, yl, cls="pec"):
        self.g, self.lam, self.xl, self.yl, self.cls = g, lam, xl, yl, cls
        Nx, Ny = len(xl) - 1, len(yl) - 1
        self.Nx, self.Ny = Nx, Ny
        dx, dy = np.diff(xl), np.diff(yl)
        xc, yc = 0.5 * (xl[:-1] + xl[1:]), 0.5 * (yl[:-1] + yl[1:])
        hx = np.zeros(Nx + 1); hx[1:Nx] = np.diff(xc)
        hy = np.zeros(Ny + 1); hy[1:Ny] = np.diff(yc)
        half = cls in ("pec", "pmc")
        if half:
            hx[0] = 2 * xc[0]
        self.dx, self.dy, self.xc, self.yc, self.hx, self.hy = dx, dy, xc, yc, hx, hy
        k0 = 2 * np.pi / lam
        self.k0 = k0
        e, incore = g.eps_cells(xc, yc, lam)
        self.e, self.incore = e, incore
        # averaged permittivities at the samples (tangential averages; mirror: the cell beyond x = 0 is cell 0)
        ex = np.zeros((Nx, Ny + 1))
        ex[:, 1:Ny] = (dy[:-1] * e[:, :-1] + dy[1:] * e[:, 1:]) / (dy[:-1] + dy[1:])
        ex[:, 0], ex[:, Ny] = e[:, 0], e[:, -1]
        ey = np.zeros((Nx + 1, Ny))
        ey[1:Nx, :] = (dx[:-1, None] * e[:-1, :] + dx[1:, None] * e[1:, :]) / (dx[:-1, None] + dx[1:, None])
        ey[0, :], ey[Nx, :] = e[0, :], e[-1, :]
        ez = np.zeros((Nx + 1, Ny + 1))
        ez[:, 1:Ny] = (dy[:-1] * ey[:, :-1] + dy[1:] * ey[:, 1:]) / (dy[:-1] + dy[1:])
        ez[:, 0], ez[:, Ny] = ey[:, 0], ey[:, -1]
        self.ex, self.ey, self.ez = ex, ey, ez
        par = {"pec": "even", "pmc": "odd", "full": None}[cls]
        Dfx, Dfy = _dfwd(Nx + 1, dx), _dfwd(Ny + 1, dy)
        Dbx, Dby = _dbwd(Nx, hx, par), _dbwd(Ny, hy, None)
        Ix, Ix1, Iy, Iy1 = sp.identity(Nx), sp.identity(Nx + 1), sp.identity(Ny), sp.identity(Ny + 1)
        # node mask for Phi: zero on the walls (and on the mirror plane in the pec class, where E_z is odd)
        mN = np.ones((Nx + 1, Ny + 1)); mN[Nx, :] = 0; mN[:, 0] = 0; mN[:, Ny] = 0
        if cls in ("pec", "full"):
            mN[0, :] = 0
        Mphi = sp.diags((mN / ez).ravel())
        # unknowns: E_x on interior y lines; E_y on x lines i0 .. Nx-1
        i0 = 0 if cls == "pmc" else 1
        ixx = np.array([[i * (Ny + 1) + j for j in range(1, Ny)] for i in range(Nx)]).ravel()
        iyy = np.array([[i * Ny + j for j in range(Ny)] for i in range(i0, Nx)]).ravel()
        nEx, nEy = (Nx) * (Ny + 1), (Nx + 1) * Ny
        Px = sp.csr_matrix((np.ones(len(ixx)), (ixx, np.arange(len(ixx)))), shape=(nEx, len(ixx)))
        Py = sp.csr_matrix((np.ones(len(iyy)), (iyy, np.arange(len(iyy)))), shape=(nEy, len(iyy)))
        self.Px, self.Py, self.ixx, self.iyy, self.i0 = Px, Py, ixx, iyy, i0
        # full-array operators
        PhiX = Mphi @ sp.kron(Dbx, Iy1) @ sp.diags(ex.ravel())     # (nodes) <- Ex
        PhiY = Mphi @ sp.kron(Ix1, Dby) @ sp.diags(ey.ravel())     # (nodes) <- Ey
        PsiX = -sp.kron(Ix, Dfy)                                    # (cells) <- Ex
        PsiY = sp.kron(Dfx, Iy)                                     # (cells) <- Ey
        dPhi_x = sp.kron(Dfx, Iy1)                                  # Ex rows <- Phi
        dPsi_y = sp.kron(Ix, Dby)                                   # Ex rows <- Psi
        dPhi_y = sp.kron(Ix1, Dfy)                                  # Ey rows <- Phi
        dPsi_x = sp.kron(Dbx, Iy)                                   # Ey rows <- Psi
        Axx = k0**2 * sp.diags(ex.ravel()) + dPhi_x @ PhiX - dPsi_y @ PsiX
        Axy = dPhi_x @ PhiY - dPsi_y @ PsiY
        Ayx = dPhi_y @ PhiX + dPsi_x @ PsiX
        Ayy = k0**2 * sp.diags(ey.ravel()) + dPhi_y @ PhiY + dPsi_x @ PsiY
        self.A = sp.bmat([[Px.T @ Axx @ Px, Px.T @ Axy @ Py], [Py.T @ Ayx @ Px, Py.T @ Ayy @ Py]]).tocsc()
        self.nx_u = len(ixx)
        self.PhiX, self.PhiY = PhiX, PhiY
        # dual-cell areas of the unknowns (the E_y on the mirror plane owns half a cell)
        wx = (dx[:, None] * hy[None, :]).ravel()[ixx]
        hxw = hx.copy()
        if half:
            hxw[0] = xc[0]
        wy = (hxw[:, None] * dy[None, :]).ravel()[iyy]
        self.wx, self.wy = wx, wy

    def solve(self, nmodes=2, ntop=None):
        """The nmodes modes of highest index (eigenvalues nearest a shift above the core index)."""
        nc = nmat(self.g.core, self.lam)
        sig = (self.k0 * (ntop if ntop is not None else nc)) ** 2
        n = self.A.shape[0]
        lu = sla.splu((self.A - sig * sp.identity(n, format="csc")).tocsc(), permc_spec="MMD_AT_PLUS_A")
        op = sla.LinearOperator((n, n), matvec=lu.solve, dtype=float)
        vals, vecs = sla.eigs(self.A, k=nmodes, sigma=sig, which="LM", OPinv=op, tol=1e-12, maxiter=5000)
        del lu
        vals, vecs = np.real(vals), np.real(vecs)
        o = np.argsort(-vals)
        out = []
        for k in o:
            b2 = vals[k]
            v = vecs[:, k]
            ne = np.sqrt(max(b2, 0)) / self.k0
            a = np.sum(self.wx * v[:self.nx_u] ** 2); b = np.sum(self.wy * v[self.nx_u:] ** 2)
            out.append(Mode(self, ne, a / (a + b), v))
        return out


class Mode:
    def __init__(self, pb, neff, te, v):
        self.pb, self.neff, self.te, self.v = pb, neff, te, v

    def fields(self):
        """E_x, E_y, E_z (E_z as Phi / beta, the part in quadrature) at the cell centres (Nx, Ny), peak |E| = 1."""
        pb = self.pb
        Nx, Ny = pb.Nx, pb.Ny
        ExF = (pb.Px @ self.v[:pb.nx_u]).reshape(Nx, Ny + 1)
        EyF = (pb.Py @ self.v[pb.nx_u:]).reshape(Nx + 1, Ny)
        Phi = (pb.PhiX @ ExF.ravel() + pb.PhiY @ EyF.ravel()).reshape(Nx + 1, Ny + 1)
        beta = self.neff * pb.k0
        Ex = 0.5 * (ExF[:, :-1] + ExF[:, 1:])
        Ey = 0.5 * (EyF[:-1, :] + EyF[1:, :])
        Ez = 0.25 * (Phi[:-1, :-1] + Phi[1:, :-1] + Phi[:-1, 1:] + Phi[1:, 1:]) / beta
        m = np.sqrt(np.max(Ex**2 + Ey**2 + Ez**2))
        return Ex / m, Ey / m, Ez / m


def modes(g, lam, cls="pec", nmodes=2, grid=None, **gk):
    xl, yl = grid if grid is not None else make_grid(g, lam, half=cls != "full", **gk)
    return Problem(g, lam, xl, yl, cls).solve(nmodes)


def pick(ms, te=True):
    """The first mode of the wanted polarisation (TE fraction above or below one half)."""
    for m in ms:
        if (m.te > 0.5) == te:
            return m
    return None


def neff_ng(g, lam, cls, te, nmodes=2, dl=0.005, **gk):
    """n_eff and the group index n_g = n - lam dn/dlam (central difference, the grid held fixed)."""
    grid = make_grid(g, lam, half=True, **gk)
    vals = []
    for l in (lam - dl, lam, lam + dl):
        m = pick(Problem(g, l, *grid, cls).solve(nmodes), te)
        vals.append(m.neff if m else np.nan)
    return vals[1], vals[1] - lam * (vals[2] - vals[0]) / (2 * dl)


def cutoff_width(t, lam, cls, te, order, w_lo, w_hi, top="SiO2", tol=0.002, **gk):
    """Width at which the mode (the order-th of its polarisation in class cls) reaches the larger cladding index."""
    ncl = max(n_sio2(lam), nmat(top, lam))

    def f(w):
        ms = modes(Guide(w, t, top=top), lam, cls, nmodes=order + 3, **gk)
        sel = [m for m in ms if (m.te > 0.5) == te]
        return (sel[order].neff if len(sel) > order else ncl - 0.05) - ncl
    a, b = w_lo, w_hi
    fa, fb = f(a), f(b)
    while b - a > tol:
        c = 0.5 * (a + b); fc = f(c)
        if (fc > 0) == (fb > 0):
            b, fb = c, fc
        else:
            a, fa = c, fc
    return 0.5 * (a + b)


if __name__ == "__main__":
    import time
    if len(sys.argv) > 1 and sys.argv[1] == "conv":
        for h0, hc in ((0.004, 0.012), (0.002, 0.006), (0.001, 0.003)):
            t0 = time.time()
            g = Guide(0.5, 0.22)
            ms = modes(g, 1.55, "pec", 2, h0=h0, hcy=hc, hcx=4 * hc)
            mt = modes(g, 1.55, "pmc", 2, h0=h0, hcy=hc, hcx=4 * hc)
            xl, yl = make_grid(g, 1.55, h0=h0, hcy=hc, hcx=4 * hc)
            print(f"h0 {h0}: grid {len(xl)-1} x {len(yl)-1}; pec {[(round(m.neff,5), round(m.te,3)) for m in ms]}"
                  f"  pmc {[(round(m.neff,5), round(m.te,3)) for m in mt]}  {time.time()-t0:.1f} s")
        sys.exit()
    t0 = time.time()
    print("Validation against femwell (Table 6.1, Section 6.5):")
    g = Guide(0.5, 0.22)
    ne, ng = neff_ng(g, 1.55, "pec", True)
    print(f"  strip 500 x 220, 1550, TE0: n_eff {ne:.4f}  n_g {ng:.3f}   (femwell 2.446 / 4.18)")
    ne, ng = neff_ng(g, 1.55, "pmc", False)
    print(f"  strip 500 x 220, 1550, TM0: n_eff {ne:.4f}  n_g {ng:.3f}   (femwell 1.771 / 3.74)")
    ne, ng = neff_ng(g, 1.31, "pec", True)
    print(f"  strip 500 x 220, 1310, TE0: n_eff {ne:.4f}  n_g {ng:.3f}   (femwell 2.712 / 4.16)")
    ne, ng = neff_ng(g, 1.31, "pmc", False)
    print(f"  strip 500 x 220, 1310, TM0: n_eff {ne:.4f}  n_g {ng:.3f}   (femwell 2.165 / 4.67)")
    ne, ng = neff_ng(Guide(0.5, 0.22, 0.09), 1.55, "pec", True)
    print(f"  rib 500/220/90, 1550, TE0:  n_eff {ne:.4f}  n_g {ng:.3f}   (femwell 2.568 / 3.89)")
    m1 = modes(g, 1.55, "pmc", 3)
    te1 = pick(m1, True)
    print(f"  strip 500 x 220, 1550, TE1: n_eff {te1.neff:.4f}   (femwell 1.493)")
    te1 = pick(modes(Guide(0.45, 0.22), 1.55, "pmc", 3, ext_x=3.5), True)
    print(f"  strip 450 x 220, 1550, TE1: n_eff {te1.neff:.4f}   (femwell 1.4495)")
    wc = cutoff_width(0.22, 1.55, "pmc", True, 0, 0.38, 0.50, ext_x=3.5)
    print(f"  TE1 cut-off width (n_eff = n_ox): {1000*wc:.0f} nm   (femwell: guided from about 450 nm; 1.4495 at 450)")
    print(f"  ({time.time()-t0:.0f} s)")
