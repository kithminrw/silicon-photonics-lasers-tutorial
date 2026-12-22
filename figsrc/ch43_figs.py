"""Numbers and figures for Chapter 44 (nonlinear integrated photonics).

Run from the repository root:   python -I -X utf8 figsrc/ch43_figs.py
Reads figsrc/ch43_modes.json (figsrc/ch43_modes.py), prints every number the chapter quotes, and writes
assets/figs/ch43_modes.svg (power flow and dispersion of the Si strip and the SiN guide) and assets/figs/ch43_rings.svg
(thermal bistability of the 10 um ring, and the comb threshold against Q).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: F401,E402

HERE = os.path.dirname(os.path.abspath(__file__))
M = json.load(open(os.path.join(HERE, "ch43_modes.json")))
C0, LAM, EPS0 = 299792458.0, 1.55e-6, 8.854e-12
N2_SI, N2_SIN, BETA_TPA = 6e-18, 2.5e-19, 0.7e-11          # m^2/W, m^2/W, m/W (Chapter 7, Appendix B)
si, sin, tf = M["si"], M["sin"], M["tfln"]

# ---- Kerr parameters
g_si = 2 * np.pi * N2_SI / (LAM * si["A_eff_core_um2"] * 1e-12)
g_sin = 2 * np.pi * N2_SIN / (LAM * sin["A_eff_core_um2"] * 1e-12)
fom = N2_SI / (LAM * BETA_TPA)
print(f"Si strip: A_eff {si['A_eff_core_um2']:.3f} um2, n_g {si['n_g']:.3f}, beta2 {si['beta2_ps2_per_km']:.0f} ps2/km, gamma {g_si:.0f} /W/m")
print(f"SiN 1600x800: A_eff {sin['A_eff_core_um2']:.3f} um2, n_g {sin['n_g']:.3f}, beta2 {sin['beta2_ps2_per_km']:.0f} ps2/km, gamma {g_sin:.3f} /W/m, ratio {g_si/g_sin:.0f}")
print(f"FOM_TPA = n2/(lambda beta) = {fom:.2f}; max Kerr phase per TPA length 2 pi FOM = {2*np.pi*fom:.2f} rad")
# 100 mW in 1 cm: phases and TPA
for P in (0.1, 1.0):
    print(f"P = {P} W: Si phase in 1 cm {g_si*P*0.01:.3f} rad, SiN phase in 1 cm {g_sin*P*0.01:.5f} rad; "
          f"Si TPA {BETA_TPA*P/(si['A_eff_core_um2']*1e-12)*4.343/100:.2f} dB/cm")
# pi of SPM phase: power x length
print(f"pi phase: Si {np.pi/g_si:.4f} W m, SiN {np.pi/g_sin:.2f} W m")
# with TPA only (no linear loss): phi = 2 pi FOM ln(1 + x), x = beta P L / A; pi needs x =
x = np.exp(np.pi / (2 * np.pi * fom)) - 1
print(f"TPA-limited pi shift needs beta P L / A = {x:.2f}; transmission 1/(1+x) = {1/(1+x):.2f}")

# ---- FWM gain peak in the SiN guide at 1 W
b2 = sin["beta2_ps2_per_km"] * 1e-27
Om = np.sqrt(2 * g_sin * 1.0 / -b2)
print(f"SiN, 1 W: peak parametric gain gamma P = {g_sin:.2f} /m at {Om/2/np.pi/1e12:.2f} THz = {LAM**2*Om/(2*np.pi*C0)*1e9:.1f} nm from the pump")
b2s = si["beta2_ps2_per_km"] * 1e-27
Om_s = np.sqrt(2 * g_si * 0.1 / -b2s)
print(f"Si, 0.1 W: peak gain {g_si*0.1:.1f} /m at {LAM**2*Om_s/(2*np.pi*C0)*1e9:.1f} nm")

# ---- ring build-up, bistability: the 10 um Si ring (Table 13.1, 250 nm gap) and its thermal shift
L10, ng_si, QL, Qi = 2 * np.pi * 10e-6, 4.18, 1.32e5, 3.7e5
Qc = 1 / (1 / QL - 1 / Qi)
B = 2 * LAM * QL ** 2 / (np.pi * ng_si * L10 * Qc)
w = LAM / QL
Tmin = ((1 / Qi - 1 / Qc) / (1 / Qi + 1 / Qc)) ** 2
print(f"10 um ring: Q_c {Qc:.3g}, build-up B {B:.0f}, FWHM {w*1e12:.1f} pm, T_min {10*np.log10(Tmin):.1f} dB")
# thermal resistance, rough: line source of radius (w+t)/4 at 2.11 um above an isothermal substrate in oxide
k_ox, hh, re = 1.38, 2.11e-6, (0.5e-6 + 0.22e-6) / 4
Rp = np.log(2 * hh / re) / (2 * np.pi * k_ox)
Rth = Rp / L10
dldT = 74e-12
print(f"G' {1/Rp:.2f} W/(m K), R_th {Rth/1e3:.1f} K/mW (estimate)")
fabs = 0.25
def shifts(P):
    sT = dldT * Rth * fabs * (1 - Tmin) * P
    sK = LAM * N2_SI * B * P / (ng_si * si["A_eff_core_um2"] * 1e-12)
    return sT, sK
for P in (0.01e-3, 0.1e-3, 0.3e-3, 1e-3):
    sT, sK = shifts(P)
    print(f"P_in {P*1e3:.2f} mW: P_circ {B*P*1e3:.0f} mW, thermal shift {sT*1e12:.1f} pm, Kerr {sK*1e12:.2f} pm, total/FWHM {(sT+sK)/w:.2f}")
Pbist = 0.770 * w / sum(shifts(1.0))
print(f"bistable above P_in = {Pbist*1e6:.0f} uW (shift 0.770 FWHM)")
Pc = B * 0.3e-3; I = Pc / (si["A_eff_core_um2"] * 1e-12)
aT = BETA_TPA * I; N = BETA_TPA * I ** 2 * 1e-9 / (2 * 6.626e-34 * C0 / LAM); aF = 1.45e-21 * N
print(f"at 0.3 mW in: P_circ {Pc*1e3:.0f} mW, TPA {aT/100:.3f} /cm, FCA (1 ns) {aF/100:.2f} /cm vs linear 0.46 /cm")

def sweep(P, up=True, n=1500, span=(-3, 12)):
    """quasi-static sweep, Lorentzian ring, nonlinear red shift S u (u: share of the cold on-resonance build-up)"""
    S = sum(shifts(P)) / w
    d = np.linspace(span[0], span[1], n) if up else np.linspace(span[1], span[0], n)
    u, us = 0.0, []
    for dd in d:   # roots of u (1 + 4 (dd - S u)^2) = 1, pick the one nearest the previous u
        r = np.roots([4 * S ** 2, -8 * dd * S, 1 + 4 * dd ** 2, -1])
        r = r[(abs(r.imag) < 1e-9) & (r.real >= 0)].real
        u = r[np.argmin(abs(r - u))]; us.append(u)
    return d, 1 - (1 - Tmin) * np.array(us)

# ---- comb threshold: P_th = pi n_g^2 V / (4 eta n2 lambda Q_L^2)
def pth(QL_, ng, A, L, n2, eta=0.5):
    return np.pi * ng ** 2 * A * L / (4 * eta * n2 * LAM * QL_ ** 2)
FSR = 400e9
Lr = C0 / (sin["n_g"] * FSR)
P1 = pth(1e6, sin["n_g"], sin["A_eff_core_um2"] * 1e-12, Lr, N2_SIN)
print(f"SiN 400 GHz ring: L {Lr*1e6:.0f} um, R {Lr/2/np.pi*1e6:.1f} um, P_th(Q_L 1e6, critical) {P1*1e3:.1f} mW, at 1e7 {P1*1e1:.3f} mW")
Pch7 = pth(1e6, sin["n_g"], sin["A_eff_core_um2"] * 1e-12, C0 / (sin["n_g"] * 100e9), N2_SIN)
print(f"SiN 100 GHz ring: L {C0/(sin['n_g']*100e9)*1e3:.2f} mm, P_th {Pch7*1e3:.0f} mW")
Psi = pth(QL, ng_si, si["A_eff_core_um2"] * 1e-12, L10, N2_SI, eta=1 - QL / Qi)
print(f"Si 10 um ring at Q_L 1.32e5 (Kerr only): P_th {Psi*1e3:.2f} mW")
kap = 2 * np.pi * C0 / LAM / 1e6
D1 = 2 * np.pi * FSR
D2 = -(C0 / sin["n_g"]) * b2 * D1 ** 2
d2 = 2 * D2 / kap
for eta in (0.5, 0.8):
    QLx = 2e6 * (1 - eta)       # Q_i = 2e6 fixed, Q_L = eta Q_c and 1/Q_L = 1/Q_i + 1/Q_c
    Pt = pth(QLx, sin["n_g"], sin["A_eff_core_um2"] * 1e-12, Lr, N2_SIN, eta)
    d2x = 2 * D2 / (2 * np.pi * C0 / LAM / QLx)
    th = np.sqrt(d2x / (2 * 5.0))
    print(f"eta {eta}: Q_L {QLx:.2g}, P_th {Pt*1e3:.1f} mW, D2/2pi {D2/2/np.pi/1e6:.2f} MHz, d2 {d2x:.3f}, "
          f"line power near centre {eta**2*d2x*Pt*1e3:.3f} mW ({10*np.log10(eta**2*d2x*Pt*1e3):.1f} dBm), "
          f"3 dB width +-{0.8814*2/(np.pi*th):.1f} lines (zeta0 = 5)")

# ---- SHG in the TFLN ridge
d33 = 25e-12; deff = 2 / np.pi * d33
eta_shg = 8 * np.pi ** 2 * deff ** 2 / (EPS0 * C0 * tf["n_w"] ** 2 * tf["n_2w"] * LAM ** 2 * tf["A_ov_um2"] * 1e-12)
P2 = eta_shg * 1e-4 * 0.01 ** 2 * 0.5 ** 2
dng = tf["ng_2w"] - tf["ng_w"]
bw = 0.4429 * LAM ** 2 / (5e-3 * dng)
print(f"TFLN: n {tf['n_w']:.4f} / {tf['n_2w']:.4f}, period {tf['period_um']:.2f} um (bulk {tf['bulk_period_um']:.1f}), A_ov {tf['A_ov_um2']:.3f} um2")
print(f"SHG: eta {eta_shg*1e-4*100:.0f} %/(W cm^2); 10 mW in 5 mm -> {P2*1e3:.2f} mW; with 2600 %/W/cm2 -> {26*1e-4*0.25*1e3:.2f} mW; "
      f"dn_g {dng:.4f}, FWHM {bw*1e9:.1f} nm; period shift per nm {tf['period_um']*1e3/1.55*0:.0f}")

# ================= figures
# (1) modes: power flow of both guides, to one scale, and beta_2 against width
fig, ax = plt.subplots(1, 3, figsize=(6.3, 2.35), gridspec_kw={"width_ratios": [1, 1, 1.15]})
for a, g, lab, wt, col in ((ax[0], si, "Si 500 × 220 nm", (0.5, 0.22), C1), (ax[1], sin, "SiN 1600 × 800 nm", (1.6, 0.8), C2)):
    f = g["field"]; x = np.array(f["x"]); y = np.array(f["y"]); S = np.array(f["Sz"])
    X = np.concatenate([-x[::-1], x]); SS = np.hstack([S[:, ::-1], S])
    a.contourf(X, y, SS, levels=[0.05, 0.25, 0.5, 0.75, 1.01], cmap="Blues" if col == C1 else "Oranges", alpha=0.9)
    a.add_patch(plt.Rectangle((-wt[0] / 2, -wt[1] / 2 + 0.003), wt[0], wt[1], fill=False, ec=INK, lw=0.9))
    a.set_xlim(-1.4, 1.4); a.set_ylim(-1.0, 1.0); a.set_aspect("equal"); a.grid(False)
    a.set_xlabel("x (µm)"); a.set_title(lab, fontsize=8.5, loc="left")
    gm = g_si if col == C1 else g_sin
    a.text(0, -0.93, f"A_eff {g['A_eff_core_um2']:.2f} µm², γ {gm:.3g} /(W·m)", ha="center", fontsize=7, color=INK)
ax[0].set_ylabel("y (µm)"); tag(ax[0], "a"); tag(ax[1], "b")
sw = M["sweep"]
ax[2].plot(sw["widths"], sw["beta2"], "o-", color=C2, ms=3.5)
ax[2].axhline(0, color=MUTED, lw=0.8)
finish(ax[2], xlabel="SiN width (µm), 800 nm thick", ylabel="β₂ at 1550 nm (ps²/km)")
ax[2].set_ylim(-160, 20); tag(ax[2], "c")
ax[2].text(1.7, -30, "anomalous (β₂ < 0)", fontsize=7, color=MUTED, ha="center")
fig.tight_layout(w_pad=0.6)
savefig(fig, "ch43_modes")

# (2) rings: bistable sweeps and comb threshold
fig, ax = plt.subplots(1, 2, figsize=FULL)
for P, col in ((0.01e-3, MUTED), (0.1e-3, C1), (0.3e-3, C2)):
    du, tu = sweep(P, True); dd, td = sweep(P, False)
    lw = w * 1e12
    ax[0].plot(du * lw, 10 * np.log10(tu), color=col, lw=1.5, label=f"{P*1e3:.2f} mW")
    if P > 0.02e-3:
        ax[0].plot(dd * lw, 10 * np.log10(td), color=col, lw=1.1, ls="--")
ax[0].set_xlim(-30, 140); ax[0].set_ylim(-12, 0.5)
finish(ax[0], xlabel="laser − cold resonance (pm)", ylabel="through port (dB)", legend=True, loc="lower right")
ax[0].text(60, -1.6, "solid: sweep up\ndashed: sweep down", fontsize=7, color=MUTED)
tag(ax[0], "a")
q = np.logspace(5, 7.3, 50)
ax[1].loglog(q, pth(q, sin["n_g"], sin["A_eff_core_um2"] * 1e-12, Lr, N2_SIN) * 1e3, color=C2, label="SiN, 400 GHz ring")
ax[1].loglog(q, pth(q, sin["n_g"], sin["A_eff_core_um2"] * 1e-12, C0 / (sin["n_g"] * 100e9), N2_SIN) * 1e3, color=C2, ls="--", label="SiN, 100 GHz ring")
ax[1].plot([1e6], [P1 * 1e3], "o", color=C2, ms=4)
ax[1].axhline(10, color=MUTED, lw=0.8, ls=":"); ax[1].text(1.1e5, 12, "10 mW", fontsize=7, color=MUTED)
finish(ax[1], xlabel="loaded Q (critical coupling)", ylabel="parametric threshold (mW)", legend=True, loc="upper right")
tag(ax[1], "b")
fig.tight_layout()
savefig(fig, "ch43_rings")
