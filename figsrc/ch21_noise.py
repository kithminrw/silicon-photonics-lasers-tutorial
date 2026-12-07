"""Numbers and figure for Section 22.10 (noise regimes): which noise limits the receiver at each received power.

Run from the repository root:   python -I -X utf8 figsrc/ch21_noise.py
Writes assets/figs/ch21_regimes.svg (and a PNG preview if $FIGPREVIEW is set) and prints every number that
Section 22.10 and Figure 22.10 use.

Model (the same as _includes/demos/noise.html), all noises as one-sided current densities at the photodiode, in A^2/Hz,
for a photocurrent I = R G P (P the optical power at the receiver's input, G the gain of an optional optical
pre-amplifier, G = 1 without one):
    thermal (TIA, input-referred)   i_n^2
    shot                            2 q (I + I_d + I_ASE),     I_ASE = R 2 S_ASE dnu_o  (ASE in both polarisations)
    laser RIN                       RIN I^2                     (RIN as a plain number per hertz)
    signal-ASE beat                 4 R^2 G P S_ASE             (the ASE in the signal's polarisation)
    ASE-ASE beat                    4 R^2 S_ASE^2 (dnu_o - B/2) (both polarisations)
with S_ASE = h nu (F G - 1)/2 per polarisation, the ASE density of an amplifier of noise figure F (Chapter 29's
F = 2 S_ASE/(G h nu), with the amplified signal's own shot noise, 1/G, added back). Each noise is integrated over the
noise bandwidth B. NRZ levels as in Worked Example 22.2: I_1, I_0 from the average power and the extinction ratio
r, each level with its own noise; Q = (I_1 - I_0)/(sigma_1 + sigma_0), BER = erfc(Q/sqrt 2)/2. The "SNR" is that of
the average photocurrent, SNR = I^2/(S B). The book's receiver: R = 0.9 A/W, i_n = 20 pA/sqrt(Hz), B = 35 GHz,
ER 4 dB, I_d = 100 nA; laser RIN -140 dB/Hz (Chapter 26's requirement); optical filter: the drop ring of Worked
Example 15.1 (0.64 nm FWHM at 1550 nm), a Lorentzian whose noise bandwidth is pi/2 times its FWHM.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *      # noqa: E402,F401
from geomstyle import *     # noqa: E402,F401

QE, HP, C0 = 1.602176634e-19, 6.62607015e-34, 2.99792458e8
LAM = 1550e-9
HNU = HP * C0 / LAM
RESP, IN, B, ER_DB, ID = 0.9, 20e-12, 35e9, 4.0, 1e-7
RIN_DB = -140.0
FWHM = C0 * 0.64e-9 / LAM ** 2                 # drop ring passband (Hz)
DNU = math.pi / 2 * FWHM                       # its noise-equivalent optical bandwidth
SOA = (13.0, 6.5)                              # gain, noise figure (dB): the 1 mm SOA of Chapter 29
EDFA = (20.0, 4.5)                             # an EDFA pre-amplifier (noise figure 4-5 dB in Chapter 29)
QT = 7.034                                     # BER 1e-12


def s_ase(g_db, nf_db):
    G, F = 10 ** (g_db / 10), 10 ** (nf_db / 10)
    return max(0.0, HNU * (F * G - 1) / 2)


def parts(p_w, resp=RESP, i_n=IN, rin_db=RIN_DB, amp=None, b=B):
    """Noise densities (A^2/Hz) at optical input power p_w (W, may be an array); amp = (gain dB, NF dB) or None."""
    G = 10 ** (amp[0] / 10) if amp else 1.0
    S = s_ase(*amp) if amp else 0.0
    p = np.asarray(p_w, float)
    I = resp * G * p
    i_ase = resp * 2 * S * DNU
    rin = 0.0 if rin_db is None else 10 ** (rin_db / 10)
    return dict(thermal=np.full_like(p, i_n ** 2), shot=2 * QE * (I + ID + i_ase), rin=rin * I ** 2,
                sase=4 * resp ** 2 * G * p * S, aseae=np.full_like(p, 4 * resp ** 2 * S ** 2 * max(0.0, DNU - b / 2)), I=I)


def total(d):
    return d["thermal"] + d["shot"] + d["rin"] + d["sase"] + d["aseae"]


def q_of(p_dbm, er_db=ER_DB, **kw):
    b = kw.get("b", B)
    P = 1e-3 * 10 ** (np.asarray(p_dbm, float) / 10)
    r = 10 ** (er_db / 10)
    p1, p0 = 2 * P * r / (r + 1), 2 * P / (r + 1)
    d1, d0 = parts(p1, **kw), parts(p0, **kw)
    s1, s0 = np.sqrt(total(d1) * b), np.sqrt(total(d0) * b)
    return (d1["I"] - d0["I"]) / (s1 + s0)


def ber(q):
    return 0.5 * math.erfc(q / math.sqrt(2))


def sens(**kw):
    lo, hi = -60.0, 20.0
    if q_of(hi, **kw) < QT: return float("nan")
    for _ in range(80):
        m = (lo + hi) / 2
        if q_of(m, **kw) < QT: lo = m
        else: hi = m
    return (lo + hi) / 2


def dbm(p_w): return 10 * np.log10(p_w / 1e-3)


def numbers():
    o = {}
    o["Sth"] = IN ** 2
    o["sig_th"] = IN * math.sqrt(B)
    o["P_th_shot"] = dbm(IN ** 2 / (2 * QE * RESP))
    rin = 10 ** (RIN_DB / 10)
    o["P_th_rin"] = dbm(IN / (RESP * math.sqrt(rin)))
    o["P_shot_rin"] = dbm(2 * QE / (RESP * rin))
    for rr in (-150.0, -160.0):
        o[f"P_th_rin{rr:.0f}"] = dbm(IN / (RESP * math.sqrt(10 ** (rr / 10))))
        o[f"P_shot_rin{rr:.0f}"] = dbm(2 * QE / (RESP * 10 ** (rr / 10)))
    for pd in (-11.6, -2.7):
        d = parts(1e-3 * 10 ** (pd / 10))
        o[f"frac{pd}"] = dict(shot=float(d["shot"] / d["thermal"]), rin=float(d["rin"] / d["thermal"]),
                             snr=float(10 * np.log10(d["I"] ** 2 / (total(d) * B))))
        o[f"q{pd}"] = float(q_of(pd)); o[f"q{pd}_norin"] = float(q_of(pd, rin_db=None))
    r = 10 ** (ER_DB / 10)
    for rr in (-140.0, -130.0):
        o[f"qmax{rr:.0f}"] = (r - 1) / (r + 1) / math.sqrt(10 ** (rr / 10) * B)
        o[f"snrfloor{rr:.0f}"] = -10 * math.log10(10 ** (rr / 10) * B)
    o["snr_needed"] = 20 * math.log10(QT * (r + 1) / (r - 1))
    o["sens_norin"] = sens(rin_db=None); o["sens_rin"] = sens(); o["sens_rin135"] = sens(rin_db=-135.0)
    for name, amp in (("soa", SOA), ("edfa", EDFA)):
        S = s_ase(*amp); G = 10 ** (amp[0] / 10)
        o[name] = dict(S=S, nsp=S / (HNU * (G - 1)), sens=sens(amp=amp), sens_norin=sens(amp=amp, rin_db=None),
                       P_sase_th=dbm(IN ** 2 / (4 * RESP ** 2 * G * S)),
                       aseae_th=4 * RESP ** 2 * S ** 2 * (DNU - B / 2) / IN ** 2, Pase_pd=dbm(2 * S * DNU))
        ps = 1e-3 * 10 ** (o[name]["sens"] / 10)
        d = parts(ps, amp=amp)
        o[name]["at_sens"] = {k: float(d[k] / total(d)) for k in ("thermal", "shot", "rin", "sase", "aseae")}
        o[name]["Ppd"] = float(dbm(G * ps))
        # where the signal-ASE beat noise overtakes everything else from below, and where RIN takes over
        o[name]["P_sase_rin"] = dbm(4 * S / (G * RESP ** 0 * 10 ** (RIN_DB / 10)) / RESP ** 0 / G * 1) if False else \
            dbm(4 * S / (10 ** (RIN_DB / 10) * G))
    # where the dominant noise changes for the PIN receiver
    p = np.linspace(-40, 10, 5001); d = parts(1e-3 * 10 ** (p / 10))
    keys = ["thermal", "shot", "rin"]
    dom = np.argmax(np.vstack([d[k] for k in keys]), axis=0)
    o["pin_changes"] = [(keys[dom[i - 1]], keys[dom[i]], p[i]) for i in range(1, len(p)) if dom[i] != dom[i - 1]]
    o["dnu"] = DNU; o["fwhm"] = FWHM; o["hnu"] = HNU
    return o


REG = dict(thermal=("TIA thermal", C1), shot="shot", rin="laser RIN", sase="signal–ASE", aseae="ASE–ASE")
COL = dict(thermal=C1, shot=C2, rin=C4, sase=C3, aseae=C5)
NAME = dict(thermal="TIA thermal", shot="shot", rin="laser RIN", sase="signal–ASE", aseae="ASE–ASE")


def _psd_panel(ax, amp, title):
    p = np.linspace(-35, 5, 801); P = 1e-3 * 10 ** (p / 10)
    d = parts(P, amp=amp)
    keys = ["thermal", "shot", "rin"] + (["sase", "aseae"] if amp else [])
    for k in keys:
        ax.semilogy(p, d[k], color=COL[k], lw=1.4, label=NAME[k])
    ax.semilogy(p, total(d), color=INK, lw=0.9, ls=(0, (3, 2)), label="total")
    dom = np.argmax(np.vstack([d[k] for k in keys]), axis=0)
    y0, y1 = 1e-25, 1e-17
    for i in range(len(p) - 1):                 # a strip along the top coloured by the dominant noise
        ax.fill_between([p[i], p[i + 1]], y1 / 2.2, y1, color=COL[keys[dom[i]]], lw=0, alpha=0.6)
    ax.set_xlim(-35, 5); ax.set_ylim(y0, y1)
    ax.text(4.3, 1.6e-25, title, fontsize=6.3, color=INK, ha="right", va="bottom")
    finish(ax, "Received power (dBm)", "Noise density (A²/Hz)")
    return d


def fig_regimes():
    N = numbers()
    fig, ax = plt.subplots(1, 3, figsize=(6.3, 2.75))
    fig.subplots_adjust(left=0.085, right=0.99, bottom=0.17, top=0.84, wspace=0.42)
    _psd_panel(ax[0], None, "PIN receiver\nRIN −140 dB/Hz")
    ax[0].axvline(N["sens_rin"], color=MUTED, lw=0.6, ls=":")
    tag(ax[0], "a")
    _psd_panel(ax[1], SOA, f"SOA pre-amplifier\n{SOA[0]:g} dB, NF {SOA[1]:g} dB")
    ax[1].axvline(N["soa"]["sens"], color=MUTED, lw=0.6, ls=":")
    tag(ax[1], "b")
    h, lab = ax[1].get_legend_handles_labels()
    fig.legend(h, lab, loc="upper left", bbox_to_anchor=(0.06, 1.0), ncol=6, fontsize=6.3, handlelength=1.6, columnspacing=1.0)
    c = ax[2]
    p = np.linspace(-35, 5, 801)
    for kw, col, ls_, lab in ((dict(rin_db=None), C1, "-", "PIN, no RIN"), (dict(), C1, (0, (3, 2)), "PIN, RIN −140"),
                              (dict(rin_db=-130.0), C4, (0, (3, 2)), "PIN, RIN −130"),
                              (dict(amp=SOA), C3, "-", "SOA"), (dict(amp=EDFA), C5, "-", "EDFA")):
        c.semilogy(p, q_of(p, **kw), color=col, ls=ls_, lw=1.3, label=lab)
    c.axhline(QT, color=MUTED, lw=0.7, ls=":")
    c.text(-34.5, QT * 1.08, "Q = 7.03 ($10^{-12}$)", fontsize=6.0, color=MUTED, va="bottom")
    for v, col in ((N["sens_norin"], C1), (N["soa"]["sens"], C3), (N["edfa"]["sens"], C5)):
        c.plot([v], [QT], "o", color=col, ms=3.5, zorder=5)
    c.set_xlim(-35, 5); c.set_ylim(0.5, 100)
    c.set_yticks([1, 2, 5, 10, 20, 50, 100]); c.set_yticklabels(["1", "2", "5", "10", "20", "50", "100"])
    finish(c, "Received power (dBm)", "Q")
    c.legend(loc="lower right", fontsize=6.0)
    tag(c, "c")
    save(fig, "ch21_regimes")
    return N


if __name__ == "__main__":
    N = fig_regimes()
    print(f"[21.10] hnu {N['hnu']:.4e} J; drop ring FWHM {N['fwhm']/1e9:.1f} GHz, noise bandwidth {N['dnu']/1e9:.1f} GHz")
    print(f"[21.10] thermal density {N['Sth']:.2e} A^2/Hz, sigma {N['sig_th']*1e6:.2f} uA over 35 GHz")
    print(f"[21.10] PIN crossings (average photocurrent): shot = thermal at {N['P_th_shot']:.1f} dBm; RIN -140 = thermal at {N['P_th_rin']:.1f} dBm; "
          f"RIN -140 = shot at {N['P_shot_rin']:.1f} dBm")
    print(f"        RIN -150: = thermal {N['P_th_rin-150']:.1f} dBm, = shot {N['P_shot_rin-150']:.1f} dBm; RIN -160: = thermal {N['P_th_rin-160']:.1f}, = shot {N['P_shot_rin-160']:.1f} dBm")
    print(f"        dominant-noise changes (PIN, RIN -140): {[(a, b, round(float(x), 2)) for a, b, x in N['pin_changes']]}")
    for pd in (-11.6, -2.7):
        f = N[f"frac{pd}"]
        print(f"[21.10] at {pd} dBm: shot/thermal {f['shot']:.3f}, RIN/thermal {f['rin']:.3f}, SNR {f['snr']:.1f} dB; Q {N[f'q{pd}']:.2f} "
              f"(no RIN {N[f'q{pd}_norin']:.2f}); BER {ber(N[f'q{pd}']):.1e}")
    print(f"[21.10] RIN floor (4 dB ER): Q_max {N['qmax-140']:.1f} at -140 dB/Hz, {N['qmax-130']:.2f} at -130 (BER {ber(N['qmax-130']):.1e}); "
          f"SNR floor {N['snrfloor-140']:.1f} / {N['snrfloor-130']:.1f} dB")
    print(f"[21.10] SNR needed for Q = 7.03 at 4 dB ER, thermal-limited: {N['snr_needed']:.1f} dB")
    print(f"[21.10] sensitivity: no RIN {N['sens_norin']:.2f} dBm; RIN -140 {N['sens_rin']:.2f} dBm (penalty {N['sens_rin']-N['sens_norin']:.2f} dB); "
          f"RIN -135 {N['sens_rin135']:.2f} dBm")
    for name in ("soa", "edfa"):
        a = N[name]
        print(f"[21.10] {name}: S_ASE {a['S']:.3e} W/Hz (n_sp {a['nsp']:.2f}); ASE at the PD {a['Pase_pd']:.1f} dBm; sensitivity {a['sens']:.2f} dBm "
              f"(no RIN {a['sens_norin']:.2f}), {N['sens_rin']-a['sens']:.1f} dB better than the PIN; signal at the PD then {a['Ppd']:.1f} dBm")
        print(f"        signal-ASE = thermal at {a['P_sase_th']:.1f} dBm; ASE-ASE / thermal {a['aseae_th']:.2f}; RIN = signal-ASE at {a['P_sase_rin']:.1f} dBm")
        print("        shares of the noise at the sensitivity: " + ", ".join(f"{k} {100*v:.0f} %" for k, v in a["at_sens"].items()))
