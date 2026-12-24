"""ch46_figs.py -- Chapter 46 (optical switches and switching networks).

Writes ch46_duty.svg, ch46_cell.svg, ch46_fabrics.svg, ch46_scaling.svg, ch46_mems.svg and prints every number the
chapter quotes. The fabrics are described as columns of 2 x 2 cells on N lines joined by permutations of the lines;
cells, stages, crossings and first-order leakage are counted by following the light, not taken from formulas.
"""
from figstyle import *
from geomstyle import *
from math import log2, log10, pi, sqrt, exp
import itertools, random

LAM = 1.55
CELL, CROSS, XT = 0.3, 0.05, 30.0      # assumed: dB per cell, dB per waveguide crossing, cell extinction in dB
db = lambda x: 10 * log10(x)


# ------------------------------------------------------------------ fabrics as layers
# layer = ("cells", [(a, b), ...]) with a, b the two lines of each cell, or ("perm", p): line i moves to line p[i]
def benes(N):
    if N == 2: return [("cells", [(0, 1)])]
    h = N // 2
    split = [i // 2 + (i % 2) * h for i in range(N)]           # even line -> upper half, odd line -> lower half
    join = [0] * N
    for i, s in enumerate(split): join[s] = i
    inner = benes(h)
    mid = [(k, ([(a, b) for a, b in v] + [(a + h, b + h) for a, b in v]) if k == "cells" else list(v) + [x + h for x in v]) for k, v in inner]
    outer = ("cells", [(i, i + 1) for i in range(0, N, 2)])
    return [outer, ("perm", split)] + mid + [("perm", join), outer]


def planar(N):
    """Spanke's N-stage planar network: neighbours only, no crossings."""
    return [("cells", [(i, i + 1) for i in range(s % 2, N - 1, 2)]) for s in range(N)]


def perm_cross(p):
    """crossings met by each line of a permutation layer (lines drawn as straight or S-shaped guides)"""
    n = len(p)
    return [sum((i < j) != (p[i] < p[j]) for j in range(n) if j != i) for i in range(n)]


def count(net, N):
    cells = sum(len(v) for k, v in net if k == "cells"); stages = sum(k == "cells" for k, v in net)
    best = {i: (0, 0) for i in range(N)}                       # worst crossings (and cells) over all paths
    for k, v in net:
        if k == "perm":
            c = perm_cross(v); new = {}
            for i, (x, s) in best.items(): new[v[i]] = (x + c[i], s)
        else:
            new = dict(best)
            for a, b in v: m = max(best[a], best[b]); new[a] = new[b] = (m[0], m[1] + 1)
        best = new
    return cells, stages, max(x for x, s in best.values()), max(s for x, s in best.values())


def route_planar(N, perm):
    """odd-even transposition sort: exchange neighbours that are in the wrong order"""
    want = list(perm); st = []
    for s in range(N):
        row = []
        for i in range(s % 2, N - 1, 2):
            x = want[i] > want[i + 1]; row.append(x)
            if x: want[i], want[i + 1] = want[i + 1], want[i]
        st.append(row)
    assert want == list(range(N)); return st


def route_benes(N, perm):
    """looping algorithm: returns the cell states (True = cross) in the order of benes(N)"""
    if N == 2: return [[perm[0] == 1]]
    h = N // 2; inv = [0] * N
    for i, o in enumerate(perm): inv[o] = i
    half = [None] * N
    for s in range(0, N, 2):
        i = s
        while half[i] is None:
            half[i] = 0; o = perm[i] ^ 1; j = inv[o]; half[j] = 1; i = j ^ 1
    first = [half[2 * c] == 1 for c in range(h)]
    last = [half[inv[2 * c]] == 1 for c in range(h)]
    up, lo = [0] * h, [0] * h
    for i in range(N): (up if half[i] == 0 else lo)[i // 2] = perm[i] // 2
    a, b = route_benes(h, up), route_benes(h, lo)
    return [first] + [x + y for x, y in zip(a, b)] + [last]


def run(net, N, states, x):
    """power of every input at every output with cells that leak a fraction x (crossings and loss left out)"""
    P = np.eye(N); s = 0                                       # P[line, source]
    for k, v in net:
        Q = P.copy()
        if k == "perm":
            for i in range(N): Q[v[i]] = P[i]
        else:
            for (a, b), cr in zip(v, states[s]):
                t = x if cr else 1 - x
                Q[a] = t * P[a] + (1 - t) * P[b]; Q[b] = t * P[b] + (1 - t) * P[a]
            s += 1
        P = Q
    return P


def crossbar(N, perm, x):
    """N x N grid: row i enters from the left, column j leaves at the bottom; cell (i, j) turns the light when perm[i] = j"""
    col = np.zeros((N, N))                                     # col[j, source]
    for i in range(N):
        row = np.eye(N)[i]
        for j in range(N):
            t = 1 - x if perm[i] == j else x                   # fraction exchanged between row and column
            row, col[j] = (1 - t) * row + t * col[j], (1 - t) * col[j] + t * row
    return col


def tree_split(sig, o, x, n):
    """1 x n tree of 1 x 2 cells set to leaf o; idle cells are parked in their upper state. Returns the leaves."""
    leaves = [sig]; m = n
    while m > 1:
        new = []
        for g, p in enumerate(leaves):
            inside = (o // m) == g; up = (o % m) < m // 2 if inside else True
            new += [(1 - x) * p, x * p] if up else [x * p, (1 - x) * p]
        leaves = new; m //= 2
    return leaves


def select(N, perm, x):
    """switch-and-select: N 1 x N trees, all-to-all wiring, N trees of N x 1"""
    inv = [perm.index(j) for j in range(N)]; mid = [tree_split(np.eye(N)[i], perm[i], x, N) for i in range(N)]
    out = np.zeros((N, N))
    for j in range(N):
        w = tree_split(1.0, inv[j], x, N)                      # by reciprocity the combining tree weights its leaves alike
        out[j] = sum(w[i] * mid[i][j] for i in range(N))
    return out


def worst(M, perm):
    """largest total crosstalk over the outputs, relative to the wanted signal, in dB"""
    r = 0
    for i, o in enumerate(perm): r = max(r, (M[o].sum() - M[o, i]) / M[o, i])
    return db(r)


def pp_er(eps, Q=7.03, er=4.0):
    """penalty in dB with a finite extinction ratio er (dB): the beat noise sits on both levels, the swing is smaller"""
    r = 10**(er / 10); p1, p0 = 2 * r / (r + 1), 2 / (r + 1); u0 = 2 * Q / (p1 - p0)
    f = lambda u: (p1 - p0) * u - Q * (sqrt(1 + 2 * p1 * eps * u * u) + sqrt(1 + 2 * p0 * eps * u * u))
    if (p1 - p0) <= Q * sqrt(eps) * (sqrt(2 * p1) + sqrt(2 * p0)): return float("inf")
    lo = u0; hi = u0
    while f(hi) < 0: hi *= 2
    for _ in range(80):
        m = (lo + hi) / 2; lo, hi = (m, hi) if f(m) < 0 else (lo, m)
    return db(lo / u0)


def wall(Q, er=4.0):
    r = 10**(er / 10); p1, p0 = 2 * r / (r + 1), 2 / (r + 1); return 20 * log10((p1 - p0) / (Q * (sqrt(2 * p1) + sqrt(2 * p0))))


def pp(eps, Q=7.03): return -db(1 - Q * Q * eps) if Q * Q * eps < 1 else float("inf")


def numbers():
    print("== 46.1 duty cycle")
    for name, t in (("mirror 10 ms", 10e-3), ("thermo-optic 16 us", 16e-6), ("MEMS coupler 0.91 us", 0.91e-6), ("injection 5 ns", 5e-9)):
        print(f"  {name:22s} hold for 90 %: {9*t:.3g} s; duty at 1 ms hold {1e-3/(1e-3+t):.4f}")
    print(f"  a 4 kB packet at 200 Gb/s lasts {4096*8/200e9*1e9:.0f} ns; 1500 B {1500*8/200e9*1e9:.0f} ns")
    print("== 46.3 the cell")
    for K in (0.5, 0.45, 0.4): print(f"  coupler {K}: bar leak in the cross state {db(max((1-2*K)**2,1e-12)):.1f} dB")
    for e in (0.063, 0.09, 0.29): print(f"  phase error {e}: {db(np.sin(e/2)**2):.1f} dB")
    L = 250e-4                                                  # cm
    dn = LAM / (2 * L * 1e4); f = lambda N: 8.8e-22 * N + 8.5e-18 * N**0.8
    lo, hi = 1e16, 1e19
    for _ in range(80):
        m = sqrt(lo * hi); lo, hi = (m, hi) if f(m) < dn else (lo, m)
    da = 14.5e-18 * lo; a = exp(-da * L / 2)
    print(f"  injection, 250 um: dn {dn:.2e}, N {lo:.3g} cm-3, dalpha {da:.1f} /cm, arm loss {4.343*da*L:.2f} dB, leak {db(((1-a)/2)**2):.1f} dB, signal {db(((1+a)/2)**2):.2f} dB, ER {db(((1+a)/(1-a))**2):.1f} dB")
    dn2 = dn / 2; lo, hi = 1e16, 1e19
    for _ in range(80):
        m = sqrt(lo * hi); lo, hi = (m, hi) if f(m) < dn2 else (lo, m)
    a2 = exp(-14.5e-18 * lo * L / 2); print(f"    push-pull, pi/2 per arm: N {lo:.3g}, loss {4.343*14.5e-18*lo*L:.2f} dB, ER {db(((1+a2)/(1-a2))**2):.1f} dB, signal {db(((1+a2)/2)**2):.2f}")
    print("== 46.4 fabrics (cells, stages, worst crossings, worst cells)")
    for N in (4, 8, 16, 32, 64):
        n = int(log2(N)); b = count(benes(N), N); p = count(planar(N), N)
        assert b == (N // 2 * (2 * n - 1), 2 * n - 1, 2 * (N - 1 - n), 2 * n - 1) and p[0] == N * (N - 1) // 2 and p[2] == 0, (b, p)
        full = [(i, j) for i in range(N) for j in range(N)]
        ss = max(sum((i < i2) != (j < j2) for i2, j2 in full if i2 != i and j2 != j) for i, j in ((0, N - 1), (0, 0), (N // 2, N // 2)))
        assert ss == (N - 1)**2
        L_ = dict(crossbar=(2 * N - 1) * CELL, benes=b[3] * CELL + b[2] * CROSS, planar=N * CELL, piloss=N * CELL + (N - 1) * CROSS,
                  select=2 * n * CELL, ss1=2 * n * CELL + ss * CROSS)
        print(f"  N={N}: Benes {b}, planar {p}, select cells {2*N*(N-1)} path {2*n} crossings {ss}, crossbar {N*N}, worst {2*N-1};", {k: round(v, 2) for k, v in L_.items()})
    print("== crosstalk, worst output over 400 random permutations, cells", XT, "dB; and the penalty at Q = 7.03")
    rnd = random.Random(1)
    for N in (8, 16, 32):
        w = dict(crossbar=-99, benes=-99, planar=-99, select=-99); x = 10**(-XT / 10)
        for _ in range(400 if N < 32 else 80):
            pm = list(range(N)); rnd.shuffle(pm)
            sb = route_benes(N, pm); M = run(benes(N), N, sb, x)
            assert all(M[o].argmax() == i for i, o in enumerate(pm))
            w["benes"] = max(w["benes"], worst(M, pm)); w["planar"] = max(w["planar"], worst(run(planar(N), N, route_planar(N, pm), x), pm))
            w["crossbar"] = max(w["crossbar"], worst(crossbar(N, pm, x), pm)); w["select"] = max(w["select"], worst(select(N, pm, x), pm))
        print(f"  N={N}:", {k: (round(v, 1), round(pp(10**(v / 10)), 2)) for k, v in w.items()})
    for e in (-15, -20, -25, -30): print(f"  penalty at {e} dB: {pp(10**(e/10)):.2f} dB (Q 7.03), {pp(10**(e/10),3.49):.2f} dB (Q 3.49)")
    for x in (25, 30, 35):
        s = db(5 * 10**(-x / 10)); print(f"  8x8 Benes, cells {x} dB: total {s:.1f} dB, penalty {pp(10**(s/10)):.2f}, loss {5*CELL+8*CROSS:.2f}, sum {5*CELL+8*CROSS+pp(10**(s/10)):.2f}")
    for e in (-20, -23, -25, -28, -30, -33, -35, -55.2): print(f"  4 dB ER, {e} dB: {pp_er(10**(e/10)):.2f} dB (7.03), {pp_er(10**(e/10),3.49):.2f} dB (3.49)")
    print(f"  walls: high ER {-20*log10(7.03):.1f} / {-20*log10(3.49):.1f} dB; 4 dB ER {wall(7.03):.1f} / {wall(3.49):.1f} dB; check pp_er at 40 dB ER, -25 dB: {pp_er(10**-2.5, er=40):.2f} vs {pp(10**-2.5):.2f}")
    print("== 46.5 MEMS")
    k, g, A, t = 1.0, 1e-6, 20e-6 * 20e-6, 0.5e-6; e0 = 8.854e-12
    Vpi = sqrt(8 * k * g**3 / (27 * e0 * A)); m = 2330 * A * t; f0 = sqrt(k / m) / 2 / pi
    C = e0 * A / (g / 3 * 2)
    print(f"  pull-in {Vpi:.2f} V, mass {m:.2e} kg, f0 {f0/1e3:.0f} kHz, quarter period {1e6/4/f0:.2f} us, energy CV2 {C*Vpi**2*1e15:.0f} fJ, C {C*1e15:.1f} fF")
    n = 2.35; dl = LAM / (2 * pi * sqrt(n * n - 1)); print(f"  field decay in air {dl*1e3:.0f} nm; 1 um lift: {-20*log10(exp(1))*1.0/dl:.0f} dB; vs 0.2 um gap {-20*log10(exp(1))*0.2/dl:.0f} dB")
    print("== 46.6 PCM")
    print(f"  Sb2Se3: L_pi at Gamma 0.1 = {LAM/(2*0.1*0.77):.1f} um, loss for pi {pi/29:.2f} dB; GST two orders worse {pi/0.29:.0f} dB; 4000 cycles hourly = {4000/24:.0f} days; heater holding 25.6 mW for 1 h = {25.6e-3*3600:.0f} J")
    print("== 46.7 broadcast and select"); [print(f"  N={N}: split+combine {20*log10(N):.1f} dB") for N in (4, 8, 16, 32)]
    print(f"== heaters: 8x8 Benes, 20 cells, average half on at 25.6 mW: {10*25.6:.0f} mW; undercut 4.3: {10*4.3:.0f} mW; 32x32 PILOSS 32 on: {32*25.6/1e3:.2f} W")


# ------------------------------------------------------------------ figure 46.1: duty cycle
def fig_duty():
    fig, ax = plt.subplots(figsize=(5.2, 2.6)); T = np.logspace(-9, 1, 400)
    for (nm, t), c in zip((("carrier injection, 5 ns", 5e-9), ("MEMS coupler, 0.91 µs", 0.91e-6), ("heater, 16 µs", 16e-6), ("mirror, 10 ms", 10e-3)), (BLUE, TEAL, AMBER, RED)):
        ax.semilogx(T, 100 * T / (T + t), color=c, label=nm); ax.plot(9 * t, 90, "o", color=c, ms=4)
    ax.axhline(90, color=MUTED, lw=0.7, ls="--"); ax.set_ylim(0, 103); ax.set_xlim(1e-9, 10)
    ax.set_xticks([1e-9, 1e-6, 1e-3, 1]); ax.set_xticklabels(["1 ns", "1 µs", "1 ms", "1 s"])
    ax.axvspan(60e-9, 164e-9, color=MUTED, alpha=0.18, lw=0); ax.text(1e-7, 50, "one packet", rotation=90, fontsize=6.5, ha="center", va="center", color=INK)
    finish(ax, "time the connection is held", "time carrying data (%)"); ax.legend(loc="lower right", fontsize=7); save(fig, "ch46_duty")


# ------------------------------------------------------------------ figure 46.2: fabrics with a lit path
def draw_layers(ax, net, N, states, src, col, title, dx=1.0, pw=None):
    x = 0.0; pos = list(range(N)); lit = src; y = lambda i: -i
    seg = lambda x0, x1, i, on: ax.plot([x0, x1], [y(i), y(i)], color=col if on else "#9FB0C6", lw=2.0 if on else 0.9, zorder=4 if on else 2, solid_capstyle="round")
    for i in range(N): seg(-0.6, 0, i, i == lit); ax.text(-0.75, y(i), str(i + 1), ha="right", va="center", fontsize=6.3, color=col if i == lit else INK)
    s = 0
    for k, v in net:
        if k == "cells":
            used = set()
            for (a, b), cr in zip(v, states[s]):
                used |= {a, b}; ax.add_patch(Rectangle((x, y(b) - 0.22), 0.8, y(a) - y(b) + 0.44, fc="#EEF3FA", ec=INK, lw=0.6, zorder=3))
                for i in (a, b):
                    o = (b if i == a else a) if cr else i; on = i == lit
                    xs, ys = sbend_xy(x, y(i), 0.8, float(y(o) - y(i)), 30) if o != i else ([x, x + 0.8], [y(i), y(i)]); ax.plot(xs, ys, color=col if on else "#9FB0C6", lw=2.0 if on else 0.9, zorder=5 if on else 4)
            for i in range(N):
                if i not in used: seg(x, x + 0.8, i, i == lit)
            for (a, b), cr in zip(v, states[s]):
                if lit in (a, b) and cr: lit = b if lit == a else a; break
            s += 1; x += 0.8
            for i in range(N): seg(x, x + 0.25, i, i == lit)
            x += 0.25
        else:
            w = pw or 0.35 + 0.16 * N
            for i in range(N):
                xs, ys = sbend_xy(x, y(i), w, y(v[i]) - y(i), 40); on = i == lit
                ax.plot(xs, ys, color=col if on else "#9FB0C6", lw=2.0 if on else 0.9, zorder=4 if on else 2)
            lit = v[lit]; x += w
    for i in range(N): seg(x, x + 0.35, i, i == lit); ax.text(x + 0.5, y(i), str(i + 1), ha="left", va="center", fontsize=6.3, color=col if i == lit else INK)
    ax.set_xlim(-1.3, x + 1.0); ax.set_ylim(-N + 0.2, 1.35); ax.set_axis_off(); ax.text(-0.6, 0.95, title, fontsize=7.3, fontweight="bold", color=INK, va="center")
    return lit


def fig_fabrics():
    N = 8; perm = [6, 2, 0, 7, 4, 1, 3, 5]; src = 0
    fig = plt.figure(figsize=(6.6, 5.0))
    ax = fig.add_axes([0.0, 0.51, 0.40, 0.49])                  # crossbar
    n = N
    for i in range(n):
        for j in range(n):
            on = perm[i] == j; ax.add_patch(Rectangle((j - 0.24, -i - 0.24), 0.48, 0.48, fc=AMBER if on else "#EEF3FA", ec=INK, lw=0.5, zorder=3))
        ax.plot([-1, n - 0.4], [-i, -i], color="#9FB0C6", lw=0.9, zorder=2); ax.plot([i, i], [0.45, -n + 0.1], color="#9FB0C6", lw=0.9, zorder=2)
        ax.text(-1.15, -i, str(i + 1), ha="right", va="center", fontsize=6.3, color=RED if i == src else INK)
        ax.text(i, -n - 0.05, str(i + 1), ha="center", va="top", fontsize=6.3, color=RED if i == perm[src] else INK)
    j = perm[src]; ax.plot([-1, j, j], [-src, -src, -n + 0.1], color=RED, lw=2.0, zorder=4)
    ax.text(-1, 1.0, "(a) crossbar: 64 cells", fontsize=7.3, fontweight="bold", color=INK, va="center"); ax.set_xlim(-1.7, n); ax.set_ylim(-n - 0.7, 1.4); ax.set_aspect("equal"); ax.set_axis_off()
    ax = fig.add_axes([0.42, 0.51, 0.58, 0.49]); o = draw_layers(ax, benes(N), N, route_benes(N, perm), src, RED, "(b) Beneš: 20 cells in 5 stages"); assert o == perm[src]
    ax = fig.add_axes([0.0, 0.0, 0.5, 0.49]); o = draw_layers(ax, planar(N), N, route_planar(N, perm), src, RED, "(c) planar: 28 cells, no crossings"); assert o == perm[src]
    # switch-and-select, N = 4
    ax = fig.add_axes([0.52, 0.0, 0.48, 0.49]); G, R = "#9FB0C6", RED; N4 = 4; o4 = 2; i4 = 0
    yc = lambda t, l: -(t * 4 + l) * 0.5
    def tree(xr, xl, t, leaf, lab, lit, flip):
        y0 = np.mean([yc(t, 0), yc(t, 3)]); xm = (xr + xl) / 2; s = 1 if xl > xr else -1
        ax.plot([xr - s * 0.7, xr], [y0, y0], color=R if lit else G, lw=2 if lit else 0.9); ax.text(xr - s * 0.85, y0, lab, ha="right" if s > 0 else "left", va="center", fontsize=6.3, color=R if lit else INK)
        for h in (0, 1):
            ym = np.mean([yc(t, 2 * h), yc(t, 2 * h + 1)]); on = lit and leaf // 2 == h
            ax.plot(*sbend_xy(xr, y0, xm - xr, ym - y0), color=R if on else G, lw=2 if on else 0.9, zorder=4 if on else 2)
            for l in (0, 1):
                on2 = lit and leaf == 2 * h + l; ax.plot(*sbend_xy(xm, ym, xl - xm, yc(t, 2 * h + l) - ym), color=R if on2 else G, lw=2 if on2 else 0.9, zorder=4 if on2 else 2)
            ax.add_patch(Rectangle((xm - 0.16, ym - 0.17), 0.32, 0.34, fc="#EEF3FA", ec=INK, lw=0.5, zorder=5))
        ax.add_patch(Rectangle((xr - 0.16, y0 - 0.17), 0.32, 0.34, fc="#EEF3FA", ec=INK, lw=0.5, zorder=5))
    for t in range(4):
        tree(0, 2.2, t, o4, str(t + 1), t == i4, False); tree(8.4, 6.2, t, i4, str(t + 1), t == o4, True)
        for l in range(4):
            on = t == i4 and l == o4; ax.plot(*sbend_xy(2.2, yc(t, l), 4.0, yc(l, t) - yc(t, l)), color=R if on else G, lw=2 if on else 0.7, zorder=4 if on else 1)
    ax.text(-0.7, 0.85, "(d) switch-and-select, 4 × 4: 24 cells", fontsize=7.3, fontweight="bold", color=INK, va="center"); ax.set_xlim(-1.4, 9.8); ax.set_ylim(-8.2, 1.3); ax.set_axis_off()
    save(fig, "ch46_fabrics")


# ------------------------------------------------------------------ figure 46.3: scaling
def fig_scaling():
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.3, 2.7)); Ns = [4, 8, 16, 32, 64]
    n = lambda N: log2(N)
    L = {"crossbar": [(2 * N - 1) * CELL for N in Ns], "path-independent": [N * CELL + (N - 1) * CROSS for N in Ns], "planar": [N * CELL for N in Ns],
         "Beneš": [(2 * n(N) - 1) * CELL + 2 * (N - 1 - n(N)) * CROSS for N in Ns], "switch-and-select*": [2 * n(N) * CELL for N in Ns]}
    for (k, v), c, m in zip(L.items(), (RED, VIOLET, AMBER, BLUE, TEAL), "osD^v"): a.plot(Ns, v, m + "-", color=c, ms=3.5, lw=1.3, label=k)
    a.set_xscale("log", base=2); a.set_yscale("log"); a.set_xticks(Ns); a.set_xticklabels(Ns); a.set_yticks([1, 2, 5, 10, 20, 40]); a.set_yticklabels([1, 2, 5, 10, 20, 40]); a.minorticks_off()
    finish(a, "ports N", "worst-path loss (dB)"); a.legend(fontsize=6.5, loc="upper left"); tag(a, "(a)")
    e = np.linspace(-58, -10, 900)
    for Q, er, c, ls, t in ((7.03, 4, RED, "-", "4 dB extinction, BER 10⁻¹²"), (7.03, None, RED, "--", "high extinction, BER 10⁻¹²"), (3.49, 4, BLUE, "-", "4 dB, KP4 FEC"), (3.49, None, BLUE, "--", "high extinction, KP4 FEC")):
        b.plot(e, [pp_er(10**(x / 10), Q, er) if er else pp(10**(x / 10), Q) for x in e], color=c, ls=ls, lw=1.4, label=t)
    b.set_ylim(0, 5); b.set_xlim(-58, -10)
    finish(b, "total in-band crosstalk (dB)", "power penalty (dB)"); b.legend(fontsize=6.2, loc="upper left", handlelength=1.8); tag(b, "(b)"); fig.tight_layout(w_pad=1.6); save(fig, "ch46_scaling")


# ------------------------------------------------------------------ figure 46.4: MEMS coupler
def fig_mems():
    fig = plt.figure(figsize=(6.4, 2.5))
    for k, (up, t) in enumerate(((True, "(a) off: coupler raised"), (False, "(b) on: coupler pulled down"))):
        ax = fig.add_axes([0.5 * k, 0, 0.5, 1]); ax.set_xlim(-3.4, 3.4); ax.set_ylim(-1.35, 2.35); ax.set_axis_off(); ax.set_aspect("equal")
        box(ax, -3.4, -1.2, 6.8, 0.9, "ox"); box(ax, -3.4, -1.35, 6.8, 0.15, "sub")
        for x in (-0.9, 0.9): cbox(ax, x, -0.3, 0.5, 0.22, "si", z=3)
        z = 1.05 if up else 0.07
        for x in (-0.9, 0.9): cbox(ax, x, z, 0.5, 0.30, "poly", z=4)
        box(ax, -2.0, z + 0.30, 4.0, 0.16, "poly", z=4)
        for s in (-1, 1): box(ax, s * 2.55 - 0.25, -0.3, 0.5, 1.81, "poly", z=2)                        # anchors
        for s in (-1, 1):
            xs = np.linspace(2.0, 2.35, 20); ys = z + 0.38 + (1.43 - z - 0.38) * (1 - np.cos(np.pi * (xs - 2.0) / 0.35)) / 2; ax.plot(s * xs, ys, color=MAT["poly"], lw=3.2, zorder=3, solid_capstyle="butt")
            cbox(ax, s * 1.75, -0.3, 0.34, 0.12, "metal", z=3)
        ax.add_patch(Ellipse((-0.9, -0.19), 0.75, 0.42, fc=RED, alpha=0.55, lw=0, zorder=5))
        if not up: ax.add_patch(Ellipse((-0.9, 0.18), 0.75, 0.42, fc=RED, alpha=0.4, lw=0, zorder=5)); ax.add_patch(Ellipse((0.9, 0.12), 0.75, 0.6, fc=RED, alpha=0.3, lw=0, zorder=5))
        if up: dim(ax, (0, -0.08), (0, z), "about 1 µm", fs=6.3)
        else: callout(ax, (0.7, -0.005), (0, -0.88), "small gap, held by stops", fs=6.3, ha="center")
        label(ax, 0, 2.18, t, bold=True, fs=7.5); label(ax, 0, 1.9, "0 V" if up else "pulled in by a voltage; no holding current", fs=6.5, col=MUTED)
        label(ax, -0.9, -0.55, "input guide", fs=6.3); label(ax, 0.9, -0.55, "output guide", fs=6.3); label(ax, 0, z + 0.62, "movable polysilicon coupler", fs=6.3); label(ax, -2.75 if up else 2.75, -0.75, "SiO₂", fs=6.3)
        if up: label(ax, 1.75, -0.02, "electrode", fs=6.0, col=INK)
    save(fig, "ch46_mems")


if __name__ == "__main__":
    numbers(); fig_duty(); fig_fabrics(); fig_scaling(); fig_mems()
