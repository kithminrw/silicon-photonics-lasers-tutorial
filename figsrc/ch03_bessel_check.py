"""Check of the Bessel routines in _includes/demos/lpmodes.html: a line-for-line Python port, compared with SciPy.

Run from the repository root:   python -I -X utf8 figsrc/ch03_bessel_check.py
J_n: power series below x = 12, Hankel asymptotic series for J0, J1 above it with upward recurrence.
K0, K1: power series up to x = 2, trapezoid rule on the integral K_v(x) = int exp(-x cosh t) cosh(vt) dt above it;
K_n by upward recurrence. Expected: J to about 1e-12 absolute (n = 0..12, x to 40), K to about 1e-13 relative.
"""
import numpy as np, math
from scipy.special import jv, kv
EG = 0.5772156649015329
def besJ(n, x):
    if x < 12:
        t = 1.0
        for k in range(1, n+1): t *= x/(2*k)
        s = t; big = abs(t); q = -x*x/4
        for k in range(1, 200):
            t *= q/(k*(k+n)); s += t; big = max(big, abs(t))
            if abs(t) <= 1e-17*big and k > x/2: break
        return s
    j0 = hankelJ(0, x); j1 = hankelJ(1, x)
    if n == 0: return j0
    for k in range(1, n):
        j0, j1 = j1, 2*k/x*j1 - j0
    return j1
def hankelJ(nu, x):
    mu = 4*nu*nu; P = 0; Q = 0; a = 1.0; k = 0; last = 1e300
    while k < 60:
        term = a/x**k
        if abs(term) > last: break
        last = abs(term)
        if k % 2 == 0: P += (-1)**(k//2)*term
        else: Q += (-1)**((k-1)//2)*term
        k += 1; a *= (mu-(2*k-1)**2)/(k*8)
        if a == 0: break
    chi = x - (nu/2 + 0.25)*math.pi
    return math.sqrt(2/(math.pi*x))*(P*math.cos(chi) - Q*math.sin(chi))
def besK01(x):
    if x <= 2:
        y = x*x/4; t0 = 1.0; t1 = 1.0; i0 = 0; i1 = 0; s0 = 0; s1 = 0; H = 0
        for k in range(0, 40):
            if k > 0: t0 *= y/(k*k); t1 *= y/(k*(k+1)); H += 1/k
            i0 += t0; i1 += t1
            s0 += H*t0; s1 += (2*H + 1/(k+1) - 2*EG)*t1
        L = math.log(x/2)
        K0 = -(L + EG)*i0 + s0
        K1 = 1/x + L*(x/2)*i1 - (x/4)*s1
        return K0, K1
    h = min(0.25, 0.7/math.sqrt(x)); s0 = 0.5; s1 = 0.5; k = 1
    while True:
        t = k*h; c = math.cosh(t); e = math.exp(-x*(c-1))
        s0 += e; s1 += e*c
        if e*c < 1e-17: break
        k += 1
    f = h*math.exp(-x)
    return s0*f, s1*f
def besK(n, x):
    k0, k1 = besK01(x)
    if n == 0: return k0
    for i in range(1, n):
        k0, k1 = k1, k0 + 2*i/x*k1
    return k1
# checks
xs = np.concatenate([np.linspace(0, 12, 1201)[1:], np.linspace(12, 40, 561)])
worstJ = 0; wJ = None
for n in range(0, 13):
    for x in xs:
        e = abs(besJ(n, x) - jv(n, x))
        if e > worstJ: worstJ = e; wJ = (n, x)
print("J max abs error", worstJ, wJ)
xk = np.logspace(-5, np.log10(45), 3000)
worstK = 0; wK = None
for n in range(0, 13):
    for x in xk:
        e = abs(besK(n, x)/kv(n, x) - 1)
        if e > worstK: worstK = e; wK = (n, x)
print("K max rel error", worstK, wK)
