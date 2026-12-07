"""Figure 2.5 (Brewster's angle and the critical angle) and the numbers of "Where you meet them on a chip".

Run from the repository root:   python -I -X utf8 figsrc/ch02_brewster.py
Writes assets/figs/ch02_brewster.svg and prints every number quoted in Section 2.6.

Indices are the chapter's values at 1550 nm (Table 2.1): Si 3.476, SiO2 1.444 (also the "glass" of panel b).
The angled-facet panel uses the tilted-Gaussian overlap: a facet tilted by theta sends the reflected beam back at
2 theta to the waveguide axis, and a Gaussian mode of 1/e^2 radius w in a medium of index n takes back
    R(theta) = R_F(theta) exp[-(2 pi n w theta / lambda)^2]
of the power (Section 3.5's tilt factor with two equal modes and a tilt of 2 theta; Chapter 17, Worked Example 17.2).
A waveguide tilted in the plane of the chip meets the facet with its TE (in-plane) field in the plane of incidence,
so the chip facets use R_p; the fibre's LP01 mode has no preferred axis, so the APC end uses (R_s + R_p)/2.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: F401,E402
from geomstyle import *     # noqa: F401,E402

LAM = 1.55
N_SI, N_OX, N_AIR = 3.476, 1.444, 1.0
N_INP = 3.2                  # effective index of an InP SOA's ridge mode (Chapter 29)
N_SMF, W_SMF = 1.4462, 5.10  # LP01 of the chapter-3 model fibre at 1550 nm: n_eff and Marcuse radius (Worked Example 3.3)


def fresnel(n1, n2, th):
    """Complex r_s, r_p in the chapter's convention (Section 2.5); beyond the critical angle the e^{jwt} branch."""
    th = np.asarray(th, float)
    s2 = (n1 / n2 * np.sin(th)) ** 2
    c2 = np.where(s2 > 1, -1j * np.sqrt(np.maximum(s2 - 1, 0)), np.sqrt(np.maximum(1 - s2, 0)) + 0j)
    c1 = np.cos(th)
    rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2)
    rp = (n2 * c1 - n1 * c2) / (n2 * c1 + n1 * c2)
    return rs, rp


def tilt_factor(n, w, th):
    return np.exp(-(2 * np.pi * n * w * th / LAM) ** 2)


def angles(n1, n2):
    tb = np.degrees(np.arctan(n2 / n1))
    tc = np.degrees(np.arcsin(n2 / n1)) if n2 < n1 else np.nan
    return tb, tc


def numbers():
    print("Brewster and critical angles (1550 nm indices):")
    for name, n1, n2 in (("Si -> SiO2", N_SI, N_OX), ("SiO2 -> Si", N_OX, N_SI), ("air -> silica", N_AIR, N_OX),
                         ("silica -> air", N_OX, N_AIR), ("InP -> air", N_INP, N_AIR)):
        tb, tc = angles(n1, n2)
        rs, rp = fresnel(n1, n2, np.radians(tb))
        t2 = np.degrees(np.arcsin(n1 * np.sin(np.radians(tb)) / n2))
        print(f"  {name:14s} theta_B {tb:5.1f}°  theta_c {tc:5.1f}°  R(0) {100*((n1-n2)/(n1+n2))**2:5.2f} %  "
              f"R_s at theta_B {100*abs(rs)**2:5.1f} %  refracted {t2:5.1f}° (sum {tb+t2:.1f}°)")
    rs, _ = fresnel(N_AIR, N_OX, np.radians(angles(N_AIR, N_OX)[0]))
    Rs = abs(rs) ** 2
    print(f"  Brewster window (silica): s loses {100*(1-(1-Rs)**2):.1f} % per window (two surfaces), p nothing")
    th8 = np.radians(8.0)
    print("Facets tilted by 8° (in the chip plane, TE = p):")
    for name, n, nout, ws in (("edge coupler, oxide-air", N_OX, N_AIR, (1.5,)), ("InP SOA, InP-air", N_INP, N_AIR, (1.0, 2.0)),
                              ("SMF APC, glass-air", N_SMF, N_AIR, (W_SMF,))):
        rs, rp = fresnel(n, nout, th8)
        R0 = ((n - nout) / (n + nout)) ** 2
        out = np.degrees(np.arcsin(n * np.sin(th8) / nout))
        RF = (abs(rs) ** 2 + abs(rp) ** 2) / 2 if "APC" in name else abs(rp) ** 2
        print(f"  {name}: R(0) {100*R0:.2f} % ({10*np.log10(R0):.1f} dB); at 8° R_s {100*abs(rs)**2:.2f} %, R_p {100*abs(rp)**2:.2f} %; "
              f"beam leaves at {out:.1f}°; reflected beam at 16° in the guide")
        for w in ws:
            T = tilt_factor(n, w, th8)
            print(f"      w = {w} µm: tilt factor {10*np.log10(T):.1f} dB, residual {10*np.log10(RF*T):.1f} dB")
    na = np.sqrt(1.4492 ** 2 - 1.444 ** 2)
    print(f"  SMF acceptance inside the core: asin(NA/n1) = {np.degrees(np.arcsin(na / 1.4492)):.1f}° (NA {na:.3f}) against the 16° reflection")


# ------------------------------------------------------------------ Figure 2.5
def fig_brewster():
    th = np.linspace(0, 89.95, 1800)
    thr = np.radians(th)
    fig = plt.figure(figsize=(6.3, 4.75))
    axa = fig.add_axes([0.075, 0.585, 0.255, 0.36])
    axb = fig.add_axes([0.405, 0.585, 0.255, 0.36])
    axc = fig.add_axes([0.735, 0.585, 0.255, 0.36])
    for ax, (nh, nl, hname, lname, ch, cl) in ((axa, (N_SI, N_OX, "from Si", "from SiO$_2$", C1, C2)),
                                                (axb, (N_OX, N_AIR, "from glass", "from air", C3, C5))):
        for n1, n2, col, nm in ((nh, nl, ch, hname), (nl, nh, cl, lname)):
            rs, rp = fresnel(n1, n2, thr)
            ax.plot(th, abs(rs) ** 2, color=col, lw=1.4, label=nm + ", s")
            ax.plot(th, abs(rp) ** 2, color=col, lw=1.2, ls="--", label=nm + ", p")
            tb, tc = angles(n1, n2)
            ax.plot([tb], [0], "o", color=col, ms=3.6, zorder=6, clip_on=False)
            if np.isfinite(tc):
                ax.axvline(tc, color=col, lw=0.6, ls=":")
        ax.set_xlim(0, 90); ax.set_ylim(0, 1.0)
        ax.set_xticks([0, 30, 60, 90])
        finish(ax, "Angle of incidence θ$_1$ (°)", "Reflectance $R$" if ax is axa else None)
    tbs, tcs = angles(N_SI, N_OX); tbo, _ = angles(N_OX, N_SI)
    axa.text(88, 0.97, "Si / SiO$_2$", ha="right", va="top", fontsize=7, color=INK)
    axa.text(28, 0.80, f"from Si:\nθ$_B$ {tbs:.1f}°, θ$_c$ {tcs:.1f}°", fontsize=6.2, color=C1, va="top")
    axa.text(28, 0.56, f"from SiO$_2$:\nθ$_B$ {tbo:.1f}°", fontsize=6.2, color=C2, va="top")
    tbg, tcg = angles(N_OX, N_AIR); tba, _ = angles(N_AIR, N_OX)
    axb.text(3, 0.97, "glass / air\nsolid s, dashed p", ha="left", va="top", fontsize=6.6, color=INK)
    axb.text(3, 0.72, f"from glass:\nθ$_B$ {tbg:.1f}°, θ$_c$ {tcg:.1f}°", fontsize=6.2, color=C3, va="top")
    axb.text(47, 0.62, f"from air:\nθ$_B$ {tba:.1f}°", fontsize=6.2, color=C5, va="top")
    tag(axa, "a"); tag(axb, "b")
    # (c) phases from the high-index side
    for n1, n2, col, nm in ((N_SI, N_OX, C1, "Si → SiO$_2$"), (N_OX, N_AIR, C3, "glass → air")):
        rs, rp = fresnel(n1, n2, thr)
        ps = np.mod(np.angle(rs), 2 * np.pi) / np.pi
        pp = np.mod(np.angle(rp), 2 * np.pi) / np.pi
        ps[ps > 1.999] = 0; pp[pp > 1.999] = 0
        axc.plot(th, ps, color=col, lw=1.4)
        axc.plot(th, pp, color=col, lw=1.2, ls="--")
        tb, tc = angles(n1, n2)
        axc.axvline(tc, color=col, lw=0.6, ls=":")
    axc.set_xlim(0, 90); axc.set_ylim(-0.04, 1.06); axc.set_xticks([0, 30, 60, 90])
    axc.set_yticks([0, 0.5, 1]); axc.set_yticklabels(["0", "π/2", "π"])
    finish(axc, "Angle of incidence θ$_1$ (°)", "Phase of $r$")
    axc.text(2, 0.86, "p: π below θ$_B$", fontsize=6.2, color=INK)
    from matplotlib.lines import Line2D
    axc.legend(handles=[Line2D([], [], color=C1, lw=1.4, label="Si → SiO$_2$"), Line2D([], [], color=C3, lw=1.4, label="glass → air")],
               loc="lower right", bbox_to_anchor=(1.0, 0.0), fontsize=6.0, handlelength=1.4, borderaxespad=0.2)
    tag(axc, "c")
    # (d) the ray picture at Brewster's angle, air above glass
    d = fig.add_axes([0.0, 0.0, 0.40, 0.47])
    frameless(d, xlim=(-2.05, 2.05), ylim=(-1.7, 1.75))
    tb = np.radians(tba); tt = np.arcsin(N_AIR * np.sin(tb) / N_OX)
    box(d, -2.05, -1.7, 4.1, 1.7, "glass")
    box(d, -2.05, -1.7, 4.1, 1.7, "ox", alpha=0.6)
    d.plot([-2.05, 2.05], [0, 0], color=INK, lw=0.7)
    d.plot([0, 0], [-1.55, 1.6], color=MUTED, lw=0.5, ls=(0, (3, 3)))
    L = 1.55
    ui = np.array([np.sin(tb), -np.cos(tb)]); ur = np.array([np.sin(tb), np.cos(tb)]); ut = np.array([np.sin(tt), -np.cos(tt)])
    arrow(d, tuple(-L * ui), (0, 0), col=RED, lw=1.4, ms=9, z=5)
    arrow(d, (0, 0), tuple(1.35 * ut), col=RED, lw=1.4, ms=9, z=5)
    d.plot([0, L * ur[0]], [0, L * ur[1]], color=RED, lw=0.9, ls=(0, (3, 2)), zorder=4)
    # p field on the incident and refracted rays: normal to each ray, in the plane
    for p0, u, s in ((-L * ui, ui, 0.55), (np.zeros(2), ut, 0.38), (np.zeros(2), ut, 0.72)):
        c = p0 + s * (1.55 if u is ui else 1.35) * u
        nrm = np.array([-u[1], u[0]]) * 0.2
        arrow(d, tuple(c - nrm), tuple(c + nrm), col=C1, lw=0.9, ms=5, style="<|-|>", z=7)
    # right angle between the refracted ray and the reflected direction
    q = 0.22
    pts = np.array([q * ur, q * ur + q * ut, q * ut])
    d.plot(pts[:, 0], pts[:, 1], color=INK, lw=0.6, zorder=6)
    t = np.linspace(np.pi / 2, np.pi / 2 + tb, 30)
    d.plot(0.5 * np.cos(t), 0.5 * np.sin(t), color=INK, lw=0.6)
    label(d, -0.33, 0.68, f"θ$_B$ = {tba:.1f}°", fs=6.4, ha="right")
    t = np.linspace(-np.pi / 2, -np.pi / 2 + tt, 30)
    d.plot(0.5 * np.cos(t), 0.5 * np.sin(t), color=INK, lw=0.6)
    label(d, 0.04, -0.76, f"{np.degrees(tt):.1f}°", fs=6.4, ha="left")
    label(d, 1.35, 1.38, "no p reflection", fs=6.4, ha="center", col=RED)
    label(d, 0.45, 0.13, "90°", fs=6.4, ha="left")
    label(d, -1.9, 1.3, "air", fs=6.6, ha="left", va="top")
    label(d, -1.95, -1.6, "glass, $n$ = 1.444", fs=6.6, ha="left", va="bottom")
    label(d, -1.95, -0.72, "the field in the glass points\nalong the reflected ray, and\nno dipole radiates along\nits own axis", fs=6.0, ha="left", va="center", col=INK)
    note(d, "p polarisation; field arrows blue", loc="upper right")
    panel(d, "d", 0.0, 1.0)
    # (e) angled facets: residual reflection into the mode
    e = fig.add_axes([0.535, 0.095, 0.445, 0.36])
    tf = np.linspace(0, 12, 601); tfr = np.radians(tf)
    cases = [("edge coupler: oxide–air, $w$ = 1.5 µm", N_OX, N_AIR, 1.5, C1, "-", "p"),
             ("InP SOA, $w$ = 1 µm", N_INP, N_AIR, 1.0, C4, "-", "p"),
             ("InP SOA, $w$ = 2 µm", N_INP, N_AIR, 2.0, C4, "--", "p"),
             ("fibre, APC end: $w$ = 5.1 µm", N_SMF, N_AIR, W_SMF, C2, "-", "avg")]
    for nm, n, nout, w, col, ls, pol in cases:
        rs, rp = fresnel(n, nout, tfr)
        RF = abs(rp) ** 2 if pol == "p" else (abs(rs) ** 2 + abs(rp) ** 2) / 2
        e.plot(tf, 10 * np.log10(RF * tilt_factor(n, w, tfr)), color=col, ls=ls, label=nm)
    e.axvline(8, color=MUTED, lw=0.6, ls=":")
    for n, w, col, rf in ((N_OX, 1.5, C1, "p"), (N_INP, 1.0, C4, "p")):
        rs, rp = fresnel(n, N_AIR, np.radians(8.0))
        v = 10 * np.log10(abs(rp) ** 2 * tilt_factor(n, w, np.radians(8.0)))
        e.plot([8], [v], "o", color=col, ms=3.5, zorder=6)
        t = f"{v:.1f} dB".replace("-", "−")
        if n == N_OX: e.text(7.7, v - 2.5, t, fontsize=6.2, color=col, va="top", ha="right")
        else: e.text(8.3, v + 2.5, t, fontsize=6.2, color=col, va="bottom", ha="left")
    rs, rp = fresnel(N_SMF, N_AIR, np.radians(8.0))
    v = 10 * np.log10((abs(rs) ** 2 + abs(rp) ** 2) / 2 * tilt_factor(N_SMF, W_SMF, np.radians(8.0)))
    e.text(10.6, -72, f"APC end at 8°:\n{v:.1f} dB".replace("-", "−"), fontsize=6.2, color=C2, ha="center", va="center")
    e.set_xlim(0, 12); e.set_ylim(-80, 0); e.set_xticks([0, 2, 4, 6, 8, 10, 12])
    finish(e, "Facet tilt θ (°)", "Reflected into the mode (dB)")
    e.legend(loc="lower left", fontsize=6.0, handlelength=1.6, borderaxespad=0.2)
    tag(e, "e")
    save(fig, "ch02_brewster")


if __name__ == "__main__":
    numbers()
    fig_brewster()
