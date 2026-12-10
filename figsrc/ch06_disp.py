"""ch06_disp.py -- chromatic dispersion of silicon and silicon-nitride strips (Chapter 7, Section 7.5, Figure 7.5).

    python -I -X utf8 figsrc/ch06_disp.py sweep   TE0 n_eff on a wavelength grid for every width and height of the
                                                  demo's tables (figsrc/ch06_fdmodes.py) -> figsrc/ch06_disp.json
    python -I -X utf8 figsrc/ch06_disp.py check   grid and step convergence of D for the 500 x 220 nm strip
    python -I -X utf8 figsrc/ch06_disp.py demo    prints the inline table of _includes/demos/dispersion.html
    python -I -X utf8 figsrc/ch06_disp.py fig     assets/figs/ch06_dispersion.svg and every number quoted in the text

Definitions (Chapter 2): beta = 2 pi n_eff / lam, n_g = n_eff - lam dn_eff/dlam, beta_2 = d^2 beta / d omega^2 and
D = -(lam / c) d^2 n_eff / dlam^2 = -(2 pi c / lam^2) beta_2, in ps/(nm km). Each geometry is solved on one grid at
every wavelength, so the grid's small error in n_eff is smooth in lam and drops out of the derivatives; n_eff(lam)
is fitted by a polynomial of degree 6 over the 13 wavelengths 1.25-1.85 um and differentiated.
"""
import os, sys, json, time
import numpy as np
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ch06_fdmodes import Guide, Problem, make_grid, pick, n_si, n_sio2, n_sin

C = 299792458.0
LAMS = np.round(np.arange(1.25, 1.8501, 0.05), 3)
PLAT = {
    # the thicknesses the figure and the demo show (the demo offers them as buttons and interpolates only in width)
    "si": {"core": "Si", "W": np.round(np.arange(0.30, 1.2001, 0.05), 3), "H": np.array([0.15, 0.22, 0.30, 0.40])},
    "sin": {"core": "SiN", "W": np.round(np.arange(0.6, 2.4001, 0.2), 3), "H": np.array([0.4, 0.8])},
}
JSON = os.path.join(HERE, "ch06_disp.json")
DEG = 6


def solve_geom(args):
    """TE0 n_eff of one strip at every wavelength of LAMS, on one grid."""
    core, W, H, kw = args
    g = Guide(W, H, core=core)
    hcx = max(0.01, W / 100); hcy = max(0.006, H / 40)
    gk = dict(hcx=hcx, hcy=hcy, ext_x=3.0 if core == "SiN" else 2.5, ext_b=2.5 if core == "SiN" else 2.0, ext_t=2.5 if core == "SiN" else 2.0)
    gk.update(kw)
    xl, yl = make_grid(g, 1.55, **gk)
    out = []
    for lam in LAMS:
        m = pick(Problem(g, lam, xl, yl, "pec").solve(2), True)
        out.append(float(m.neff) if m is not None else float("nan"))
    return core, W, H, out


def derive(lams, ne, lam0=None):
    """n_g(lam), D(lam) in ps/(nm km) and beta_2 in ps^2/m from a polynomial fit of n_eff(lam), lam in um."""
    x = np.asarray(lams) - 1.55
    p = np.polyfit(x, ne, DEG)
    lam = np.asarray(lams if lam0 is None else lam0, dtype=float)
    xx = lam - 1.55
    n = np.polyval(p, xx); d1 = np.polyval(np.polyder(p), xx); d2 = np.polyval(np.polyder(p, 2), xx)   # per um, per um^2
    ng = n - lam * d1
    D = -(lam * 1e-6 / C) * d2 * 1e12 * 1e6        # s/m^2 -> ps/(nm km): x 1e6
    b2 = -(lam * 1e-6) ** 2 * D * 1e-6 / (2 * np.pi * C) * 1e24   # D in s/m^2 -> beta_2 in s^2/m -> ps^2/m
    return n, ng, D, b2


def material_D(nf, lam):
    """Material dispersion -(lam/c) n'' of a bulk material, ps/(nm km)."""
    h = 1e-3
    d2 = (nf(lam + h) - 2 * nf(lam) + nf(lam - h)) / h**2
    return -(lam * 1e-6 / C) * d2 * 1e18


def material_ng(nf, lam):
    h = 1e-4
    return nf(lam) - lam * (nf(lam + h) - nf(lam - h)) / (2 * h)


def do_sweep():
    t0 = time.time()
    jobs = [(PLAT[p]["core"], float(W), float(H), {}) for p in PLAT for W in PLAT[p]["W"] for H in PLAT[p]["H"]]
    with Pool(int(os.environ.get("NPROC", 4))) as pool:
        res = pool.map(solve_geom, jobs, chunksize=2)
    data = {"lams": LAMS.tolist()}
    for p in PLAT:
        W, H = PLAT[p]["W"], PLAT[p]["H"]
        tab = np.full((len(W), len(H), len(LAMS)), np.nan)
        for core, w, h, ne in res:
            if core != PLAT[p]["core"]:
                continue
            tab[int(np.argmin(abs(W - w))), int(np.argmin(abs(H - h)))] = ne
        data[p] = {"W": W.tolist(), "H": H.tolist(), "neff": np.round(tab, 7).tolist()}
    json.dump(data, open(JSON, "w"), separators=(",", ":"))
    print(f"wrote {JSON} ({time.time() - t0:.0f} s)")


def do_check():
    """D of the 500 x 220 strip at 1550: default grid, finer grid, and central differences at two steps."""
    for kw in ({}, {"h0": 0.001, "hcy": 0.003, "hcx": 0.005, "grow": 1.08}):
        _, _, _, ne = solve_geom(("Si", 0.5, 0.22, kw))
        n, ng, D, b2 = derive(LAMS, ne, [1.55])
        print(f"grid {kw or 'default'}: n_eff {n[0]:.4f}  n_g {ng[0]:.3f}  D {D[0]:.0f} ps/(nm km)  beta2 {b2[0]:.3f} ps^2/m")
    g = Guide(0.5, 0.22); xl, yl = make_grid(g, 1.55)
    for h in (0.05, 0.02, 0.01):
        v = [pick(Problem(g, l, xl, yl, "pec").solve(2), True).neff for l in (1.55 - h, 1.55, 1.55 + h)]
        d2 = (v[2] - 2 * v[1] + v[0]) / h**2
        print(f"central difference, step {1000*h:.0f} nm: D {-(1.55e-6 / C) * d2 * 1e18:.0f} ps/(nm km)")
    _, _, _, ne = solve_geom(("SiN", 1.6, 0.8, {}))
    _, _, D1, _ = derive(LAMS, ne, [1.55])
    _, _, _, ne = solve_geom(("SiN", 1.6, 0.8, {"h0": 0.001, "hcy": 0.01, "hcx": 0.008, "grow": 1.08}))
    _, _, D2, _ = derive(LAMS, ne, [1.55])
    print(f"SiN 1.6 x 0.8: D {D1[0]:.1f} (default grid), {D2[0]:.1f} (fine)")


def table(data, p):
    W, H = np.array(data[p]["W"]), np.array(data[p]["H"]); ne = np.array(data[p]["neff"]); lams = np.array(data["lams"])
    return W, H, ne, lams


def report(data):
    lam = 1.55
    for name, nf in (("Si (Li)", n_si), ("SiO2 (Malitson)", n_sio2), ("SiN (Luke)", n_sin)):
        print(f"bulk {name}: n {nf(lam):.4f}  n_g {material_ng(nf, lam):.4f}  D {material_D(nf, lam):.0f} ps/(nm km)"
              f"  beta2 {-(lam*1e-6)**2*material_D(nf, lam)*1e-6/(2*np.pi*C)*1e24:.3f} ps^2/m")
    W, H, ne, lams = table(data, "si")
    i, j = int(np.argmin(abs(W - 0.5))), int(np.argmin(abs(H - 0.22)))
    n, ng, D, b2 = derive(lams, ne[i, j], [1.31, 1.55])
    print(f"Si 500 x 220 TE0: n_eff {n[1]:.4f}, n_g {ng[1]:.3f}, D {D[1]:.0f} ps/(nm km), beta2 {b2[1]:.3f} ps^2/m at 1550;"
          f" at 1310: n_g {ng[0]:.3f}, D {D[0]:.0f}")
    lf = np.linspace(1.3, 1.8, 501)
    n, ng, D, b2 = derive(lams, ne[i, j], lf)
    print(f"   D over 1.30-1.80: {D.min():.0f} to {D.max():.0f}; n_g {ng.min():.3f}-{ng.max():.3f}")
    # waveguide contribution: D minus the core's material dispersion (a common rough split)
    print(f"   material (Si) {material_D(n_si, 1.55):.0f}, so waveguide part roughly {D[250] - material_D(n_si, 1.55):.0f}")
    for h in (0.15, 0.22, 0.25, 0.3, 0.34, 0.4):
        j2 = int(np.argmin(abs(H - h)))
        Ds = [derive(lams, ne[k, j2], [1.55])[2][0] for k in range(len(W))]
        s = "  ".join(f"{W[k]:.2f}:{Ds[k]:.0f}" for k in range(0, len(W), 2))
        an = [W[k] for k in range(len(W)) if Ds[k] > 0]
        print(f"Si H {H[j2]:.3f}: D(1550) by width: {s}" + (f"   anomalous for W {min(an):.2f}-{max(an):.2f}" if an else "   normal everywhere"))
    # width at which D crosses zero for 220 nm, and the 220 nm curve's extreme
    j2 = int(np.argmin(abs(H - 0.22)))
    Ds = np.array([derive(lams, ne[k, j2], [1.55])[2][0] for k in range(len(W))])
    k = int(np.argmax(Ds)); print(f"Si 220: D(1550) largest {Ds[k]:.0f} at W {W[k]:.2f}; smallest {Ds.min():.0f} at {W[int(np.argmin(Ds))]:.2f}")
    zc = [W[q] - Ds[q] * (W[q + 1] - W[q]) / (Ds[q + 1] - Ds[q]) for q in range(len(W) - 1) if Ds[q] * Ds[q + 1] < 0]
    print("   zero crossings in width:", [round(z, 3) for z in zc])
    W, H, ne, lams = table(data, "sin")
    for h in (0.3, 0.4, 0.6, 0.7, 0.8, 1.0):
        j2 = int(np.argmin(abs(H - h)))
        Ds = [derive(lams, ne[k, j2], [1.55])[2][0] for k in range(len(W))]
        s = "  ".join(f"{W[k]:.1f}:{Ds[k]:.0f}" for k in range(0, len(W), 2))
        an = [W[k] for k in range(len(W)) if Ds[k] > 0]
        print(f"SiN H {H[j2]:.2f}: D(1550) by width: {s}" + (f"   anomalous for W {min(an):.1f}-{max(an):.1f}" if an else "   normal everywhere"))
    for w_, h_ in ((1.2, 0.4), (1.6, 0.8), (2.0, 0.8), (1.8, 0.7)):
        i = int(np.argmin(abs(W - w_))); j = int(np.argmin(abs(H - h_)))
        n, ng, D, b2 = derive(lams, ne[i, j], lf)
        k0 = 250
        zd = [lf[q] for q in range(len(lf) - 1) if D[q] * D[q + 1] < 0]
        print(f"SiN {w_} x {h_}: n_eff {n[k0]:.4f} n_g {ng[k0]:.3f} D {D[k0]:.0f} beta2 {b2[k0]:.3f} ps^2/m; zero-D wavelengths {[round(z, 3) for z in zd]}")
    # the smallest anomalous SiN thickness at 1550 for any width in the table
    for j in range(len(H)):
        Ds = [derive(lams, ne[k, j], [1.55])[2][0] for k in range(len(W))]
        if max(Ds) > 0:
            print(f"SiN: thinnest film with anomalous D at 1550 in the table: H = {H[j]:.2f} (largest D {max(Ds):.0f} at W {W[int(np.argmax(Ds))]:.1f})")
            break
    # pulse broadening (Worked Example)
    pulse_examples(data)


def pulse_examples(data):
    W, H, ne, lams = table(data, "si")
    i, j = int(np.argmin(abs(W - 0.5))), int(np.argmin(abs(H - 0.22)))
    n, ng, D, b2 = derive(lams, ne[i, j], [1.55])
    D, b2, ng = D[0], b2[0], ng[0]
    for tfwhm, L in ((25.0, 0.01), (1.0, 0.01), (1.0, 1.0), (0.2, 0.01)):
        T0 = tfwhm / (2 * np.sqrt(np.log(2)))          # 1/e half-width of the intensity's field, ps (Gaussian)
        LD = T0**2 / abs(b2)                            # m
        bro = np.sqrt(1 + (L / LD) ** 2)
        dnu = 0.441 / (tfwhm * 1e-12); dlam = (1.55e-6) ** 2 * dnu / C * 1e9   # nm, transform-limited
        print(f"pulse {tfwhm} ps over {100*L:.0f} cm: bandwidth {dnu/1e9:.1f} GHz = {dlam:.3f} nm; |D| L dlam = {abs(D)*L*1e-3*dlam:.2e} ps;"
              f" L_D = {LD:.3g} m; width x {bro:.6f} -> {tfwhm*bro:.4f} ps; delay n_g L/c = {ng*L/C*1e12:.1f} ps")
    print(f"  fibre (SMF, D = 17): a 25 ps pulse over 10 km spreads by {17*10*0.1408:.1f} ps")


# ------------------------------------------------------------------ demo table
def demo_table(data):
    """Per platform: W and H axes, then for each (W, H) n_eff and n_g at 1550 and D at 1.30-1.80 um in 25 nm steps."""
    out = {"lam": [1.30, 1.80, 21]}
    lq = np.linspace(1.30, 1.80, 21)
    for p in PLAT:
        W, H, ne, lams = table(data, p)
        rows = []
        for i in range(len(W)):
            for j in range(len(H)):
                n, ng, D, b2 = derive(lams, ne[i, j], lq)
                n0, ng0, _, _ = derive(lams, ne[i, j], [1.55])
                rows.append([round(float(n0[0]), 4), round(float(ng0[0]), 3)] + [int(round(float(d))) for d in D])
        out[p] = {"W": [round(float(w), 3) for w in W], "H": [round(float(h), 3) for h in H], "d": rows}
    # bulk materials for the dashed reference lines
    out["mat"] = {"si": [int(round(material_D(n_si, l))) for l in lq], "sin": [int(round(material_D(n_sin, l))) for l in lq],
                  "ox": [int(round(material_D(n_sio2, l))) for l in lq]}
    return out


# ------------------------------------------------------------------ figure
def do_fig(data):
    from figstyle import plt, finish, tag, savefig, INK, MUTED, BLUE, AMBER, TEAL, RED, VIOLET, GRID
    fig, (axa, axb) = plt.subplots(1, 2, figsize=(6.3, 3.4))
    fig.subplots_adjust(bottom=0.36, wspace=0.32)
    lf = np.linspace(1.3, 1.8, 201)
    W, H, ne, lams = table(data, "si")
    i, j = int(np.argmin(abs(W - 0.5))), int(np.argmin(abs(H - 0.22)))
    _, _, D, _ = derive(lams, ne[i, j], lf)
    axa.plot(lf, D, color=BLUE, label="Si strip 500 × 220 nm")
    i2 = int(np.argmin(abs(W - 0.9)))
    _, _, D9, _ = derive(lams, ne[i2, j], lf)
    axa.plot(lf, D9, color=TEAL, label="Si strip 900 × 220 nm")
    axa.plot(lf, [material_D(n_si, l) for l in lf], color=BLUE, ls=":", lw=1.2, label="bulk Si")
    Ws, Hs, nes, _ = table(data, "sin")
    for (w_, h_, col, ls) in ((1.6, 0.8, AMBER, "-"), (1.2, 0.4, RED, "-")):
        a, b = int(np.argmin(abs(Ws - w_))), int(np.argmin(abs(Hs - h_)))
        _, _, Dn, _ = derive(lams, nes[a, b], lf)
        axa.plot(lf, Dn, color=col, ls=ls, label=f"SiN strip {w_:.1f} × {h_:.1f} µm")
    axa.plot(lf, [material_D(n_sin, l) for l in lf], color=AMBER, ls=":", lw=1.2, label="bulk SiN")
    axa.axhline(0, color=INK, lw=0.7)
    axa.text(1.795, 330, "anomalous ↑", fontsize=7, color=MUTED, ha="right", va="bottom"); axa.text(1.795, -90, "normal ↓", fontsize=7, color=MUTED, ha="right", va="top")
    finish(axa, xlabel="Wavelength (µm)", ylabel="D (ps/(nm·km))")
    axa.legend(fontsize=6.3, loc="upper left", bbox_to_anchor=(-0.02, -0.2), ncol=2, frameon=False)
    axa.set_xlim(1.3, 1.8)
    tag(axa, "a")
    # (b) D at 1550 against width for several thicknesses
    for h_, col in ((0.15, VIOLET), (0.22, BLUE), (0.3, TEAL), (0.4, INK)):
        jj = int(np.argmin(abs(H - h_)))
        Ds = [derive(lams, ne[k, jj], [1.55])[2][0] for k in range(len(W))]
        axb.plot(W, Ds, color=col, label=f"Si, {1000*H[jj]:.0f} nm")
    for h_, col in ((0.4, RED), (0.8, AMBER)):
        jj = int(np.argmin(abs(Hs - h_)))
        Ds = [derive(lams, nes[k, jj], [1.55])[2][0] for k in range(len(Ws))]
        axb.plot(Ws, Ds, color=col, ls="--", label=f"SiN, {1000*Hs[jj]:.0f} nm")
    axb.axhline(0, color=INK, lw=0.7)
    axb.set_ylim(-3000, 2500)                       # the thinnest silicon plunges far below at narrow widths
    finish(axb, xlabel="Width (µm)", ylabel="D at 1550 nm (ps/(nm·km))")
    axb.legend(fontsize=6.3, loc="upper left", bbox_to_anchor=(-0.02, -0.2), ncol=3, frameon=False)
    tag(axb, "b")
    savefig(fig, "ch06_dispersion")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "fig"
    if cmd == "sweep":
        do_sweep()
    if cmd == "check":
        do_check(); sys.exit()
    data = json.load(open(JSON))
    report(data)
    if cmd == "demo":
        t = demo_table(data)
        s = json.dumps(t, separators=(",", ":"))
        print(f"inline table: {len(s)/1024:.1f} kB")
        open(os.path.join(os.environ.get("TMP", HERE), "ch06_disp_table.json"), "w").write(s)
    if cmd == "fig":
        do_fig(data)
