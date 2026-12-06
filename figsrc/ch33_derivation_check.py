"""Checks of the derivation in Section 33.6 (Yee dispersion relation, Courant limit, numerical dispersion).

    python -I -X utf8 figsrc/ch33_derivation_check.py

What it checks, numerically:
 1. A centred difference over one cell multiplies a plane wave e^{-jkx} by -j (2/dx) sin(k dx/2).
 2. The Yee leapfrog in a uniform medium (1D and 3D, periodic grids, the update form of Section 33.5 and of
    figsrc/ch33_figs.py) oscillates each plane-wave eigenmode at exactly the frequency given by
        [sin(w dt/2)/(v dt)]^2 = sum_i [sin(k_i d_i/2)/d_i]^2,
    measured from the three-term recurrence a[n+1] + a[n-1] = 2 cos(w dt) a[n] of the mode amplitude.
 3. Above the Courant limit the step amplification |g| = 2s^2 - 1 + 2s sqrt(s^2 - 1), s = sin(w dt/2) of the
    checkerboard wave: 1.327 at 1.01 of the 3D limit (Figure 33.5a), and 1.20 (field), 1.44 (energy) for the
    2D demo at S = 0.71 against 1/sqrt(2); a 3D run is checked against it.
 4. The third-order expansion delta = (1 - S^2)(pi/N)^2/6 against the exact relation, and the numbers quoted in
    Section 33.6 and Worked Example 33.2 (0.33 % along an axis and 0.10 % along a body diagonal for 20 nm cells
    in silicon at MEEP's S = 0.5; N = 121 cells per wavelength for delta = 1.1e-4).
Units: c = dx = 1 (as in the chapter's 1D listing), so dt equals the vacuum Courant number.
"""
import numpy as np

LAM, N_SI = 1.55, 3.4764


def yee_omega(k, n, S):
    """Grid angular frequency (times dt) of a plane wave with wavevector k (cells^-1, 3 components) in a medium of
    index n, vacuum Courant number S = c dt/dx, from the Yee relation."""
    s = (S / n) * np.sqrt(np.sum(np.sin(np.asarray(k) / 2) ** 2))
    return 2 * np.arcsin(s)


def run_mode(shape, kvec, pol, n, S, steps=400, phase=0.0):
    """Periodic 3D Yee grid (c = dx = 1), uniform index n, initial E = pol * cos(k.r + phase) sampled at each
    component's own staggered position, H = 0. Returns w*dt measured from the mode amplitude's recurrence, and the
    amplitude at every step."""
    nx, ny, nz = shape
    i, j, k = np.meshgrid(np.arange(nx), np.arange(ny), np.arange(nz), indexing="ij")
    # positions: Ex (i+1/2, j, k), Ey (i, j+1/2, k), Ez (i, j, k+1/2)
    pos = [(i + 0.5, j, k), (i, j + 0.5, k), (i, j, k + 0.5)]
    E0 = [pol[c] * np.cos(kvec[0] * p[0] + kvec[1] * p[1] + kvec[2] * p[2] + phase) for c, p in enumerate(pos)]
    E = [e.copy() for e in E0]
    H = [np.zeros(shape) for _ in range(3)]
    fwd = lambda f, ax: np.roll(f, -1, ax) - f
    bwd = lambda f, ax: f - np.roll(f, 1, ax)
    er = n * n
    amp = []
    norm = sum(np.sum(e * e) for e in E0)
    for _ in range(steps):
        amp.append(sum(np.sum(a * b) for a, b in zip(E, E0)) / norm)
        H[0] -= S * (fwd(E[2], 1) - fwd(E[1], 2)); H[1] -= S * (fwd(E[0], 2) - fwd(E[2], 0)); H[2] -= S * (fwd(E[1], 0) - fwd(E[0], 1))
        E[0] += S / er * (bwd(H[2], 1) - bwd(H[1], 2)); E[1] += S / er * (bwd(H[0], 2) - bwd(H[2], 0)); E[2] += S / er * (bwd(H[1], 0) - bwd(H[0], 1))
    a = np.array(amp)
    c = np.sum(a[1:-1] * (a[2:] + a[:-2])) / (2 * np.sum(a[1:-1] ** 2))     # cos(w dt), least squares
    return np.arccos(np.clip(c, -1, 1)), a


def growth(s):
    """Largest |g| per step for a wave whose sin(w dt/2) would be s (> 1 means unstable)."""
    if s <= 1:
        return 1.0
    return 2 * s * s - 1 + 2 * s * np.sqrt(s * s - 1)


def vp_error_exact(N, u, Sn):
    """Phase-velocity error (negative = too slow) from the exact 3D Yee relation, N cells per wavelength in the
    medium, local Courant number Sn = v dt/dx, propagation along unit vector u (as figsrc/ch33_figs.py)."""
    rhs = np.sin(np.pi * Sn / N) ** 2 / Sn ** 2
    lo, hi = 1e-12, np.pi
    for _ in range(200):
        m = (lo + hi) / 2
        if np.sum(np.sin(m * np.asarray(u) / 2) ** 2) < rhs: lo = m
        else: hi = m
    return (2 * np.pi / N) / m - 1


def delta_approx(N, Sn):
    return (1 - Sn ** 2) * (np.pi / N) ** 2 / 6


def main():
    print("1. Centred difference of exp(-jkx) over one cell")
    for kdx in (0.1, 0.5, 1.0, 2.0, np.pi):
        x, dx = 0.37, 1.0
        lhs = (np.exp(-1j * kdx * (x + dx / 2)) - np.exp(-1j * kdx * (x - dx / 2))) / dx
        rhs = -1j * (2 / dx) * np.sin(kdx * dx / 2) * np.exp(-1j * kdx * x)
        print(f"   k dx = {kdx:5.3f}: |lhs - rhs| = {abs(lhs - rhs):.1e}; effective k/k = {2*np.sin(kdx/2)/kdx:.5f}")

    print("\n2. Measured mode frequency on the Yee grid against the dispersion relation")
    cases = [
        ("1D, axis, vacuum, S=0.5, 40 cells/wl", (40, 1, 1), (2 * np.pi / 40, 0, 0), (0, 0, 1), 1.0, 0.5),
        ("1D, axis, silicon, S=0.5, 22.3 cells/wl", (223, 1, 1), (2 * np.pi * 10 / 223, 0, 0), (0, 0, 1), N_SI, 0.5),
        ("1D, axis, vacuum, S=0.99, 6 cells/wl", (6, 1, 1), (2 * np.pi / 6, 0, 0), (0, 0, 1), 1.0, 0.99),
        ("3D, face diagonal, silicon, S=0.5", (40, 40, 1), (2 * np.pi / 40, 2 * np.pi / 40, 0), (0, 0, 1), N_SI, 0.5),
        ("3D, body diagonal, silicon, S=0.5", (40, 40, 40), (2 * np.pi / 40,) * 3, (1 / np.sqrt(2), -1 / np.sqrt(2), 0), N_SI, 0.5),
        ("3D, body diagonal, vacuum, S=0.57", (12, 12, 12), (2 * np.pi / 12,) * 3, (1 / np.sqrt(2), -1 / np.sqrt(2), 0), 1.0, 0.57),
    ]
    for name, shape, kv, pol, n, S in cases:
        wm, _ = run_mode(shape, kv, pol, n, S, steps=300)
        wt = yee_omega(kv, n, S)
        kmag = np.linalg.norm(kv)
        vp_err = (wt / S) / (kmag / n) - 1       # phase velocity (w/k) against v = 1/n, grid units
        print(f"   {name:42s} w dt measured {wm:.10f}, relation {wt:.10f}, diff {abs(wm - wt):.1e}; "
              f"v_p/v - 1 = {100*vp_err:+.3f} %")

    print("\n3. Growth per step above the limit")
    s3 = 1.01                     # 1.01 x the 3D limit: the checkerboard's sin(w dt/2) = 1.01
    print(f"   3D, S = 1.01/sqrt(3): |g| = {growth(s3):.4f} (text: 1.327)")
    s2 = 0.71 * np.sqrt(2)        # 2D demo, Courant number against oxide's speed, limit 1/sqrt(2)
    print(f"   2D demo, S = 0.71: s = {s2:.5f}, field x{growth(s2):.4f} per step, energy x{growth(s2)**2:.4f} "
          f"(text: 1.20 and 1.44)")
    # a 3D vacuum run at 1.01 x the limit, checkerboard initial field: the growth rate of the run
    # (the half-cell offsets put cos(k.r) of the checkerboard on its zeros, so it is started as a sine: phase pi/2)
    Smax = 1 / np.sqrt(3)
    cb = dict(shape=(8, 8, 8), kvec=(np.pi,) * 3, pol=(1 / np.sqrt(2), -1 / np.sqrt(2), 0), n=1.0, phase=np.pi / 2)
    _, a = run_mode(S=1.01 * Smax, steps=80, **cb)
    rate = np.exp(np.polyfit(np.arange(40, 80), np.log(np.abs(a[40:80])), 1)[0])
    print(f"   3D run, checkerboard, S = 1.01/sqrt(3): measured growth {rate:.4f} per step")
    _, a = run_mode(S=0.99 * Smax, steps=400, **cb)
    print(f"   3D run, checkerboard, S = 0.99/sqrt(3): largest |amplitude| in steps 0-99 {np.abs(a[:100]).max():.3f}, "
          f"in steps 300-399 {np.abs(a[300:]).max():.3f} (bounded: no growth)")

    print("\n4. Numerical dispersion: expansion against the exact relation")
    Sn = 0.5 / N_SI
    N20 = LAM / N_SI / 0.020
    for N in (6, 10, 22.3, 40, 121):
        for S in (Sn, 0.5, 0.9):
            ex = -vp_error_exact(N, (1, 0, 0), S)
            ap = delta_approx(N, S)
            print(f"   N = {N:6.1f}, S = {S:.4f}: exact {100*ex:.4f} %, (1-S^2)(pi/N)^2/6 = {100*ap:.4f} %")
    print(f"\n   20 nm cells in silicon: N = {N20:.2f}, local S = {Sn:.4f}")
    for nm, u in (("axis", (1, 0, 0)), ("face diagonal", (1 / np.sqrt(2), 1 / np.sqrt(2), 0)),
                  ("body diagonal", (1 / np.sqrt(3),) * 3)):
        print(f"   {nm:14s}: exact {100*vp_error_exact(N20, u, Sn):+.3f} %")
    print(f"   axis, expansion: {100*delta_approx(N20, Sn):.3f} % (Worked Example 33.2 rounds to 0.33 %)")
    d = 0.1 / (LAM * 1e3 * 2.45 / 4.18)      # 0.1 nm / (lambda n_eff / n_g)
    N_req = np.pi * np.sqrt((1 - 0.144 ** 2) / (6 * 1.1e-4))
    print(f"   WE 33.2: delta for 0.1 nm = {d:.2e}; N = {N_req:.1f}; cell = {1550/N_SI/N_req:.2f} nm; "
          f"refinement {N_req/N20:.2f}, work x{(N_req/N20)**4:.0f}")
    print(f"   check, exact relation at N = {N_req:.0f}: worst direction {100*vp_error_exact(N_req, (1,0,0), 0.144):+.4f} %")


if __name__ == "__main__":
    main()
