"""Heat flow in a III-V-on-silicon laser (Chapter 30) -> figsrc/ch29_thermal.json.

Run where SciPy's sparse solvers work, from the repository root, for example:
  docker run --rm --entrypoint /bin/bash -v "$PWD":/w -w /w hpretl/iic-osic-tools:2026.10 -lc "python3 figsrc/ch29_thermal.py"

A 2D finite-volume model of the cross-section of the laser of Table 28.1 (y = 0 at the top of the buried oxide), per
unit length: steady conduction k grad^2 T + q = 0 with T = 0 at the bottom of a 100 um silicon substrate (the heat
sink), insulated sides and top; and the transient rho c dT/dt = div(k grad T) + q after the heat is switched on
(implicit Euler, geometric time steps). Heat: the 130 mW of Worked Example 28.1 over a 500 um laser, split as that
example's diode model splits it: 70 mW (0.9 V x 100 mA - 20 mW of light) in the MQW region (non-radiative and
spontaneous recombination, absorbed light) and 60 mW (6 ohm x (100 mA)^2) of Joule heat in the p-InP mesa. Five cases:
on a 500 nm silicon strip surrounded by oxide, on the plain 2 um BOX ("box", the stack of Table 28.1); with the
silicon layer left under the whole laser ("slab", a rib waveguide or planarised silicon); the same with a copper
thermal shunt through the BOX under each n contact ("shunt"); the same on a 1 um BOX ("thin"); and the same laser on
its own InP substrate for comparison ("native"). Conductivities (W/m/K) and heat
capacities (MJ/m^3/K) are textbook room-temperature values; InGaAsP is about 4.4 W/m/K, its alloy disorder making
it some fifteen times worse than InP (Adachi 1983). Illustrative: no contact resistances, no 3D spreading at the
laser's ends, temperature-independent properties.
"""
import json, os
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl
from scipy.optimize import nnls

HERE = os.path.dirname(os.path.abspath(__file__))
K = {"si": 148.0, "ox": 1.4, "inp": 68.0, "mqw": 4.4, "cap": 5.0, "au": 317.0, "cu": 400.0, "air": 0.03}
C = {"si": 1.63, "ox": 1.65, "inp": 1.49, "mqw": 1.50, "cap": 1.55, "au": 2.49, "cu": 3.45, "air": 0.0012}   # MJ/m3/K
L_LASER, P_TOT = 500e-6, 0.130                    # m, W
Q_LIN = P_TOT / L_LASER                           # W per metre of length


def grid():
    def seg(a, b, d0, d1):
        n = max(2, int(np.ceil(abs(b - a) / min(d0, d1)))); return list(np.linspace(a, b, n + 1))
    xs = [0.0]
    def grow(x0, x1, d0, r=1.12, dmax=6.0):
        out, x, d = [], x0, d0
        while x < x1 - 1e-12:
            x = min(x1, x + d); out.append(x); d = min(dmax, d * r)
        return out
    xs = sorted(set([round(v, 6) for v in seg(0, 6.5, 0.05, 0.05)] + [round(v, 6) for v in grow(6.5, 100, 0.05)]))
    xf = np.array(sorted(set([-v for v in xs] + xs)))
    yb = [-100.0] + list(-np.array(grow(2.0, 100.0, 0.05))[::-1][1:]) if False else None
    ys = sorted(set([round(v, 6) for v in ([-100.0] + [-(2 + v) for v in grow(0.0, 98.0, 0.08)][::-1] + list(np.linspace(-2, 0, 21))
                    + list(np.linspace(0, 0.53, 12)) + list(np.linspace(0.53, 0.64, 4)) + list(np.linspace(0.64, 0.94, 11))
                    + list(np.linspace(0.94, 2.44, 31)) + list(np.linspace(2.44, 2.54, 3)) + list(np.linspace(2.54, 2.94, 5))
                    + list(np.linspace(2.94, 4.0, 6)))]))
    return xf, np.array(ys)


def materials(xc, yc, shunt, tbox=2.0, nhalf=6.0, s1=5.6, native=False, slab=False):
    X, Y = np.meshgrid(xc, yc)
    m = np.full(X.shape, "air", dtype=object)
    ax = np.abs(X)
    m[Y < -tbox] = "si"; m[(Y >= -tbox) & (Y < 0.53)] = "ox"
    m[(Y >= 0) & (Y < 0.5) & ((ax < 0.25) | slab)] = "si"
    if native:                                                              # the same laser on its own InP substrate
        m[Y < 0.53] = "inp"
    m[(Y >= 0.53) & (Y < 0.64) & (ax < nhalf)] = "inp"
    m[(Y >= 0.64) & (Y < 0.94) & (ax < 1.5)] = "mqw"
    m[(Y >= 0.94) & (Y < 2.44) & (ax < 1.5)] = "inp"
    m[(Y >= 2.44) & (Y < 2.54) & (ax < 1.5)] = "cap"
    m[(Y >= 2.54) & (Y < 2.94) & (ax < 1.4)] = "au"
    m[(Y >= 0.64) & (Y < 1.14) & (ax >= 3.6) & (ax < s1)] = "au"             # n contacts on the n-InP layer
    if shunt:
        m[(Y >= -tbox) & (Y < 0.53) & (ax >= 3.6) & (ax < s1)] = "cu"       # copper through the BOX under each n contact
    q = np.zeros(X.shape)
    mq = (m == "mqw"); pc = (m == "inp") & (Y >= 0.94) & (ax < 1.5)
    return m, mq, pc


def build(xf, yf, shunt, **kw):
    xc, yc = 0.5 * (xf[1:] + xf[:-1]), 0.5 * (yf[1:] + yf[:-1]); dx, dy = np.diff(xf) * 1e-6, np.diff(yf) * 1e-6
    m, mq, pc = materials(xc, yc, shunt, **kw)
    k = np.vectorize(K.get)(m).astype(float); c = np.vectorize(C.get)(m).astype(float) * 1e6
    ny, nx = k.shape; N = nx * ny; idx = np.arange(N).reshape(ny, nx)
    DX, DY = np.meshgrid(dx, dy)
    rows, cols, vals = [], [], []
    diag = np.zeros((ny, nx))
    # x-faces
    gx = 1.0 / (0.5 * DX[:, :-1] / k[:, :-1] + 0.5 * DX[:, 1:] / k[:, 1:]) * DY[:, :-1]
    gy = 1.0 / (0.5 * DY[:-1, :] / k[:-1, :] + 0.5 * DY[1:, :] / k[1:, :]) * DX[:-1, :]
    for (a, b, g) in ((idx[:, :-1], idx[:, 1:], gx), (idx[:-1, :], idx[1:, :], gy)):
        rows += [a.ravel(), b.ravel()]; cols += [b.ravel(), a.ravel()]; vals += [-g.ravel(), -g.ravel()]
    np.add.at(diag, (slice(None), slice(0, nx - 1)), gx); np.add.at(diag, (slice(None), slice(1, nx)), gx)
    np.add.at(diag, (slice(0, ny - 1), slice(None)), gy); np.add.at(diag, (slice(1, ny), slice(None)), gy)
    diag[0, :] += 2 * k[0, :] / DY[0, :] * DX[0, :]                          # T = 0 at the bottom face (heat sink)
    rows.append(idx.ravel()); cols.append(idx.ravel()); vals.append(diag.ravel())
    G = sp.csc_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(N, N))
    area = (DX * DY)
    q = np.zeros((ny, nx))
    q[mq] = (70 / 130) * Q_LIN / area[mq].sum(); q[pc] = (60 / 130) * Q_LIN / area[pc].sum()
    Qv = (q * area).ravel()
    Cv = (c * area).ravel()
    return dict(G=G, Q=Qv, Cv=Cv, xc=xc, yc=yc, m=m, mq=mq, ny=ny, nx=nx)


def steady(M):
    T = spl.spsolve(M["G"], M["Q"]).reshape(M["ny"], M["nx"])
    return T


def transient(M, t_end=0.05, t0=1e-9, r=1.35):
    T = np.zeros(M["G"].shape[0]); t = 0.0; dt = t0; out = []
    while t < t_end:
        A = sp.diags(M["Cv"] / dt) + M["G"]; lu = spl.splu(A.tocsc())
        T = lu.solve(M["Cv"] / dt * T + M["Q"]); t += dt
        out.append((t, float(T.reshape(M["ny"], M["nx"])[M["mq"]].mean())))
        dt *= r
    return out


def pack(T, xc, yc, xr=(-12, 12), yr=(-4, 3.2)):
    ix = np.where((xc >= xr[0]) & (xc <= xr[1]))[0]; iy = np.where((yc >= yr[0]) & (yc <= yr[1]))[0]
    xi = np.linspace(xr[0], xr[1], 121); yi = np.linspace(yr[0], yr[1], 73)
    from scipy.interpolate import RegularGridInterpolator
    f = RegularGridInterpolator((yc, xc), T, bounds_error=False, fill_value=None)
    Yi, Xi = np.meshgrid(yi, xi, indexing="ij")
    Ti = f(np.stack([Yi.ravel(), Xi.ravel()], 1)).reshape(Yi.shape)
    return dict(x=[round(float(v), 3) for v in xi], y=[round(float(v), 3) for v in yi], T=[[round(float(v), 3) for v in row] for row in Ti])


if __name__ == "__main__":
    xf, yf = grid(); out = {}
    cases = (("box", False, {}), ("slab", False, dict(slab=True)), ("shunt", True, dict(slab=True)), ("thin", True, dict(slab=True, tbox=1.0)), ("native", False, dict(native=True)))
    for name, sh, kw in cases:
        M = build(xf, yf, sh, **kw); T = steady(M)
        tm = float(T[M["mq"]].mean()); tmax = float(T.max())
        zl = tm / Q_LIN                                   # K m / W
        row = np.argmin(np.abs(M["yc"] - 0.25)); surf = T[row, :]
        xs = M["xc"]; keep = (xs >= 0)
        out[name] = dict(dT_mqw=tm, dT_max=tmax, Zth_per_len=zl, Zth=zl / L_LASER, map=pack(T, M["xc"], M["yc"]),
                         surf=dict(x=[round(float(v), 3) for v in xs[keep]], T=[round(float(v), 4) for v in surf[keep]]))
        print(f"{name}: MQW rise {tm:.2f} K (max {tmax:.2f} K) for {P_TOT*1e3:.0f} mW over {L_LASER*1e6:.0f} um; "
              f"Z_th {zl*1e3:.3f} K mm/W -> {zl/L_LASER:.1f} K/W for {L_LASER*1e6:.0f} um")
        for d in (10, 20, 50, 100):
            i = np.argmin(np.abs(xs - d)); print(f"   at the silicon layer, {d} um from the laser: {surf[i]:.3f} K")
        if True:                                          # transient and Foster fit for every stack (the stop demo uses them)
            tr = transient(M)
            ts = np.array([a for a, _ in tr]); zs = np.array([b for _, b in tr]) / P_TOT
            taus = np.logspace(-8, -1.5, 14)
            Amat = 1 - np.exp(-ts[:, None] / taus[None, :]); Rf, res = nnls(Amat, zs)
            keepR = Rf > 1e-3 * Rf.sum()
            out.setdefault("transient", {})[name] = dict(t=[float(v) for v in ts], Z=[float(v) for v in zs], tau=[float(v) for v in taus[keepR]], R=[float(v) for v in Rf[keepR]])
            print(f"   transient: Z_th(t) reaches 50 % at {ts[np.argmin(np.abs(zs - 0.5*zs[-1]))]*1e6:.2f} us, 90 % at "
                  f"{ts[np.argmin(np.abs(zs - 0.9*zs[-1]))]*1e6:.1f} us; Foster terms (tau, R): "
                  + ", ".join(f"({t:.2e} s, {r:.2f} K/W)" for t, r in zip(taus[keepR], Rf[keepR])))
    json.dump(out, open(os.path.join(HERE, "ch29_thermal.json"), "w"), separators=(",", ":"))
    print("wrote figsrc/ch29_thermal.json")
