# HANDOFF — Open-Photonics (pick up here)

> **Status on 24 Dec 2026: version 1.3, complete.** 48 chapters in ten parts (I Foundations 1–4, II Waveguides 5–8,
> III Passive Devices 9–15, IV Coupling and Packaging 16–18, V Active Devices 19–22, VI Lasers and Amplifiers 23–29,
> VII Heat, Stress and Reliability 30–31, VIII Design, Simulation and Layout 32–37, IX Fabrication, Testing and Data
> Analysis 38–41, X Systems and Applications 42–48), 74 demos, 19 labs, 144 quiz questions, seven appendices, 400
> references, open-PDK devices and generic concept models in 3D. Before a push: `tools/linkcheck.py`,
> `tools/a11y_audit.py _site`, and a look at the changed pages at phone width. `outline.md`, the counts in `README.md` and
> `index.md`, the glossary, the formula sheet and the symbols list are kept by hand. The notes below record how the site was
> built; their chapter numbers are those of the day each note was written.

> **Checks of 24 Dec 2026.** The three export notebooks were run cell by cell on their example bend: MEEP 1.36 gives 94.0 %
> in mode 0 and 2.3 % in mode 1, beamz 0.7.0 gives 94.2 and 2.3 %, the playground 94.4 and 2.3 %. Tidy3D 2.13 builds and
> plots the set-up; its cloud run needs an account and was not made. All 74 demos were driven with touch events on an
> emulated phone (390 px): sliders drag, buttons take taps, no page scrolls sideways. Buttons are now at least 32 px tall on
> touch screens. Lab 8's table was read again against openEBL-2026-10's workflows. Not done: a real phone.

> **Revision of 23 Dec 2026.** Three new chapters in Part X: 46 Optical Switches and Switching Networks, 47 Beam Steering
> and LiDAR, 48 Electronics Meets Photonics (integration and co-packaging). Now 48 chapters, 74 demos (new: `switchfab`,
> `lidar`, `epic`), 144 quiz questions, 400 references. Figures and all numbers come from `figsrc/ch46_figs.py`,
> `ch47_figs.py` and `ch48_figs.py` (the last imports the receiver of `ch21_rx.py`); each has a `numbers()` function that
> prints what the text quotes. Assumed, not measured: 0.3 dB per switch cell, 0.05 dB per crossing, 10 % LiDAR receiver
> efficiency, 15 fF per micro-bump, 100 FIT per laser. In-band crosstalk is worked out for the reference link's 4 dB
> extinction ratio, which moves the wall to −27 dB (−21 dB with KP4 FEC). The `epic` demo uses a straight-line fit to the
> receiver noise, good to 1 % up to 300 fF.

> **Revision of 8–9 Dec 2026 (version 1.3, commit 5337a7e).** Chapter 30 gained the self-heating notes that the
> ThermoMech session left in `_notes/ch30_self_heating_notes.md` (deleted on 10 Dec, once folded in): in 30.2 fitting a model to the
> wavelength method (fit the voltage too, since the rises fix only Z_th·V_j and Z_th·R_s; dλ/dT sets the scale) and a pitfall
> box on a warm reference (60 mA zero: 13.1 K read for 18.8 K, 30 % low; 1.8 K even at threshold), and the facet versus the
> wavelength; in 30.4 superposed unit solutions (two heat solves per sweep), calibrating the mount as one equivalent layer,
> and a five-step checklist; in 30.5 the loop gain Z_th η I_th/T_0 (below 0.3 for every laser of Fig 30.6, so the iteration
> converges past roll-over; the notes' "stops converging at roll-over" was wrong) and T_1 (illustrative 200 K: slab peak
> 26.1 mW near 204 mA instead of 40.0 near 245). New refs barnes1976, joyce1975, piprek2003 (the book chapter; piprek2002 is
> a different paper), patankar1980; all checked on Crossref. Numbers recomputed with the Fig 28.6 model (η = 0.2624 W/A).
> Ch 30 quiz: the STOP answer said 1.21 µm / 2.8 dB, now 1.28 µm / 3.2 dB as WE 30.3. The scheduled task
> `ch30-self-heating-notes` (one-off, 8 Dec 23:10) was paused because the work was done in the session.
> Also: §2.4 Stokes parameters and the Poincaré sphere, with a sphere panel in the `polar` demo; the `align` demo's
> whole-array mode (eight fibres, loopback on 1 and 8, pitch error and core scatter; 0.3 µm/gap leaves 0.20 dB on the outer
> fibres) and a sentence in §18.1; a new `qpm` demo in §44.9 (field over the first 8 coherence lengths, whole-guide growth,
> spectrum; tanh² depletion, so 1.13 mW at the WE 44.3 point, which WE 44.3 now says too); the `sparams` budget panel's
> reflections had the wrong sign (S11 + 2 × loss; "from 2" read −7.4 dB, now −22.6 as WE 12.1), its RF label stays inside
> narrow panels, and hidden panels are cleared on a mode switch (also in `align`), which was the "labels on a hidden panel"
> note. Fig 34.12 (`figsrc/ch33_adjoint.py run` then `fig`, venv with SciPy) is in §34.14: best binary design 99.5 %, 10 nm
> grid 99.6 %, ±10 nm edges 93.9/93.5 %, ±20 nm 78.8/83.1 %; WE 34.4 now quotes this run (1.0 s factorisation, 1.2 s for
> T and its gradient, about 6 h for central differences, ratio 0.999999985). The MEEP check of the design
> (`ch33_adjoint_meep.py`, Docker `photonics-labs`) is still to run: Docker could not start (the machine had under 1 GB
> free). The Ch 34 quiz's Courant question became one on the adjoint's cost (three questions per chapter is enforced by
> `tools/make_quizzes.py`). Demos checked with `tools/demo_audit.js` at 360–1280 px (a scratch page that loads each demo
> include with its Liquid stripped, served by the scratch dev server, works when Jekyll cannot run).
> **Chapter 6, mode hybridisation** (§6.5, new Fig 6.5 `ch06_hybrid.svg`, old Fig 6.5 → 6.6; demo `hybridmodes` with its field
> maps in `assets/js/demo-hybrid-modes.js`, 0.4 MB, loaded with `defer`): oxide top, TE1/TM0 cross at 662 nm (n_eff 1.860);
> air top, anticrossing at 660 nm, closest approach 0.1035 (fit 0.105, S = 3.13/µm), upper mode 12 → 93 % TE from 600 to
> 750 nm; splitting 0.055 / 0.031 / 0.013 / 0.005 for top index 1.2 / 1.3 / 1.38 / 1.42; Landau–Zener for a 0.6 → 0.8 µm taper:
> 67 % in 10 µm, 89 % in 20, 99 % in 41. Refs zener1932, dai2011psr. `figsrc/ch06_hybrid.py` fixes: guided modes only in the
> labels; the anticrossing is sought within 0.45–0.95 µm (it had picked 310 nm, near cut-off) and fitted to the 5 nm sweep
> with a top index of 1.0 within ±60 nm; the demo file keeps E_x, E_y every 50 nm across; `demo` slims the JSON to the
> figure's field maps (the full sweep, 48 MB, is not kept; `sweep` takes about 2.5 h on two workers when memory is short).
> **Dispersion went to §7.5, not a new §6.8** (Ch 7 already had a short Dispersion section): D and β2, the material and
> waveguide parts, Fig 7.6 `ch06_dispersion.svg`, the demo `dispersion`. Numbers from
> `figsrc/ch06_disp.py` (TE0, 13 wavelengths 1.25–1.85 µm, degree-6 fit; widths Si 0.30–1.20 by 0.05, thicknesses Si 150/220/
> 300/400 nm and SiN 400/800 nm only, to keep the sweep near 3 h): bulk Si −794 ps/(nm·km), SiO2 +22, SiN −7; 500 × 220 nm
> strip n_eff 2.4454, n_g 4.184, D +568, β2 −0.724 ps²/m, zeros 1342 and 1711 nm, peak +593 at 1508 nm, 1310 nm about −310;
> 220 nm silicon anomalous at 1550 for 421–654 nm wide; SiN 800 nm anomalous from about 1 µm (1.6 µm: +108, β2 −0.14);
> L_D of a 1 ps pulse 0.50 m. 69 demos (index, README, demos page).
> **§7.3 absorption spectra** (10 Dec): band edges (Si fades from 12 dB/cm at 1.11 µm to 1e-4 dB/cm at 1.31 µm; Ge
> 8000 /cm at 1310 nm, direct edge 1.55 µm; tensile Ge-on-Si 0.77 eV, to about 1.6 µm; InGaAs about 6000 /cm at 1550 nm,
> calculated), hydrogen overtones in deposited films (N–H and Si–H near 1.51–1.52 µm, Si–OH 1.39–1.40 µm; Henry 1987: 1.2 and
> 2.2 dB/cm as deposited, removed at 1100–1200 °C; deuteration moves them to about 2 µm), free-carrier absorption against
> wavelength (Nedeljković 2011 Table 1: holes at 1e18 5.4 /cm at 1.55 µm, 50 at 5 µm) and the mid-infrared limits (BOX
> 2.6–2.9 and beyond 3.6 µm; Si to 7–8 µm; SiN to 6.7 µm). New Fig 7.4 `ch07_absorption.svg` from `figsrc/ch07_absorption.py`,
> data tables inside it with their sources (Green 2008; Nunley 2016, whose Ge tail beyond 1.57 µm is model output; Adachi
> 1989, calculated); figures after it renumbered, so 7.4 → 7.5 (leakage), 7.5 → 7.6 (dispersion), 7.6 → 7.7, 7.7 → 7.8.
> Not found in an open source: a measured absorption spectrum of tensile Ge-on-Si, measured InGaAs values (Humphreys 1985),
> the Si–H first overtone, and the numbers in Soref 2010 and Bauters 2011 (paywalled). Nine new references.
> **Feedback page** (`feedback.md`, nav_order 14, below References): pre-filled GitHub issue links for errors, demo bugs and
> suggestions (title and body in the URL; parentheses and asterisks percent-encoded so kramdown keeps the links whole).
> Like every top-level page it needs its own `layout: default` entry in `_config.yml` defaults, or it renders unstyled.
> Built with Jekyll in Docker on 9 Dec: 104 pages, 14 155 internal links, 0 broken links or anchors, `tools/a11y_audit.py`
> clean, KaTeX renders on every changed page with no errors. The v1.1 "still open" items are all done. The MEEP check of
> the Fig 34.12 design (`ch33_adjoint_meep.py` in the `photonics-labs` container, now at 50, 100 and 200 px/µm) gives 68.6,
> 91.5 and 97.3 % into TE1 (FDFD 99.5 % on 20 nm, 99.6 % on 10 nm): converging roughly as h², so the pattern's finest
> features are below the optimiser's 20 nm grid; §34.14 and the Fig 34.12 caption say so.
> **10 Dec corrections.** The long Tidy3D ring runs of Table 35.3 lasted 32.0 ps, not the 64 ps the chapter said:
> `--runx` multiplies their code's 3.20 ps, so `--runx=10` is five times the paper's 6.40 ps (both read from the
> `run_time` in Tidy3D's downloaded results). Widths, Q and resonances are unchanged; the text now says five times as long. Chapter 35's
> opening no longer says that no Tidy3D cloud run was made (Section 35.7 reports them), and its three "Lumerical
> could not be run / needs a licence" sentences are gone (the paper's Lumerical numbers are still said to be read
> from its figures). `figsrc/bench/run_tidy3d.py` now has the `--runx` and `--wstep` options those runs used, and
> their two run files in `figsrc/bench/checks` no longer carry Tidy3D task IDs (`ch34_bench_collect.py` drops them). The
> `fdtd-benchmark` checkout (their repository plus `bench/`, 4.8 GB with the Tidy3D downloads) was deleted; its
> results are in `figsrc/bench/`. The internal link check is `tools/linkcheck.py`.

> **Ring check, 7 Dec 2026.** GitHub issue 3 of JPPhotonics/fdtd-pipeline says the paper's 6.4 ps leaves the ring a few % of
> its energy. Run long (Tidy3D 2.13 for 32 ps with `bench/run_tidy3d.py ring N 20 --runx=10 --wstep=0.02`; the playground for
> 40 ps with `&maxps=40&decaydb=50&lmin=1.542&lmax=1.550&nf=401&tag=long`), the width falls from ~0.9 nm to 0.28 nm (Tidy3D, 6
> cells/λ, Q 5 520) and 0.16 nm (Tidy3D and playground at 10, Q 9 660 both); resonances unchanged. Table 35.3 and the text
> of Section 35.7 say so; the run files are in `figsrc/bench/checks/`. Tidy3D billed 0.000 credits (estimates 3.9 and 14.2).

> **Renumbering of 6 Dec 2026 (version 1.2).** At the user's request S-Parameters and Network Analysis moved from
> Chapter 45 (Part X) to Chapter 12 (Part III, after the MZI), and the old Chapters 12–44 became 13–45: every chapter,
> section, figure, table and worked-example number, heading anchor, file name, page address and quiz key from 12 on moved
> up by one (old 45 became 12). Parts now: III 9–15, IV 16–18, V 19–22, VI 23–29, VII 30–31, VIII 32–37, IX 38–41,
> X 42–45. Redirect pages keep the old addresses that are now free (part-4/ch15, part-5/ch18, part-6/ch22, part-7/ch29,
> part-8/ch31, part-9/ch37, part-10/ch41); the others now hold the next chapter. The benchmark section is now 35.7
> (/part-8/ch35/#benchmarks). Notes below this one use the numbering of their own day, including the 1.1 note.

> **Revision of 6 Dec 2026 (version 1.1).** 45 chapters (new: 43 Nonlinear Integrated Photonics, 44 Quantum Photonics on
> a Chip, 45 S-Parameters and Network Analysis, all in Part X), 66 demos (new: `lpmodes` Ch 3, `modedecomp` Ch 5,
> `bands` Ch 13, `wirebond` Ch 17, `noise` Ch 21, `bistable` Ch 43, `hom` and `sfwm` Ch 44, `sparams` Ch 45; `phasor` in Appendix G), 132 quiz questions,
> seven appendices (new: F Symbols, G Maths Primer). Every chapter now answers its opening design question in an
> "Answer to the design question" box, and every chapter has a pitfall box; derivations promised by "derive" objectives
> were filled in (Ch 2, 3, 5, 9–12, 13, 17, 18, 22, 24, 25, 28, 33). Part IX was rebuilt to practitioner depth (Ch 37
> 2.1k → 6.3k words, Ch 39 3.3k → 7.5k, Ch 40 2.6k → 7.5k: tolerance tables, e-beam practice, metrology, sweep and
> calibration, uncertainty budgets, the ring-fit procedure, geometry from n_eff and n_g, active-device analysis). Ch 24
> was trimmed (III–V/Si cross-section → Fig 27.2, two SOAs → Fig 28.3) and gained cavity-length analysis (Fig 24.4,
> WE 24.2). New sections: 2.6 Brewster and critical angles (Fig 2.5), 3.7 step-index fibre modes (Figs 3.6–3.7),
> 5.7 what a mode is, Chapter 45 S-parameters and network analysis (first written as Ch 11 §11.7–11.11 and moved to
> its own chapter at the user's request; Figs 45.1–45.3, WE 45.1; numbered 45 so that Chapters 12–44 kept their numbers),
> 18.1 the thermo-optic coefficient expanded (origin, negative-coefficient materials, modal weights, athermal design,
> lasers, a pitfall box; glossary and formula-sheet entries), 13.7 periodic-waveguide
> regimes and effective-medium theory (Figs 13.8–13.9), 15.8 polarisation diversity, 17.1 fibre-array detail (Fig 17.3),
> 33.14 inverse design and the adjoint method. Stale chapter numbers left by the Ch 38 insertion were fixed (27 links in
> Appendices A/C and elsewhere; Ch 36's "34.8" → 36.8). Link-preview images (`figsrc/social/card.html` →
> `assets/images/social-card.png`, `social-playground.png`) and a Liquid `sitemap.xml` were added; submit the sitemap in
> Google Search Console, since a project site cannot have a root robots.txt.
> **Still open from that revision** (each has its script ready): Ch 6 mode hybridisation and dispersion sections and their
> demos (`figsrc/ch06_fdmodes.py` is a validated full-vector solver; `ch06_hybrid.py`, `ch06_disp.py` are untested
> drafts; first numbers: oxide top TE1/TM0 cross at ≈ 662 nm, air top anticross at ≈ 655 nm; run the sweeps only when
> no long GPU benchmark is running, as the machine has little memory to spare); the Poincaré sphere in the `polar` demo;
> the `align` demo's whole-array mode; a `qpm` (frequency-doubler) demo for Ch 43; Fig 33.12 from
> `figsrc/ch33_adjoint.py run` and its MEEP check; a quiz question on §33.14; the `sparams` demo still draws a few labels
> on its hidden panel and one at a non-finite position at the 2 km spacing (invisible). Fixed on 6 Dec: Worked Example
> 29.3 (worst case at −40 °C, 1.28 µm, 3.2 dB), Worked Example 29.2 (a 1310 nm ring, 63 pm/K, 0.26 nm), Ch 16's
> reference-link box (now grating couplers, as Table 41.1). Still flagged: WE 33.2 "formula" → "relation"; Ch 10's 6 µm
> guide has 20 guided modes, not 19 (the 20th at cut-off).
> Cross-links still worth adding: Ch 20.2, 21, 25.5, 27.10 and 39.6 to Chapter 45 (Sections 45.4–45.5).

> **Photonics Playground (2 Dec 2026, phase 1).** A new full-screen section at /playground/ (`playground/index.html`,
> `layout: null`, its own CSS and the site's theme key `oph-theme`; sidebar entry from `nav_order: 2.6`). The user chose
> the name "Photonics Playground", knowing an unrelated MIT-licensed project of that name exists
> (github.com/Photonics-Playground: FD mode solver, 2D FDFD, adjoint inverse design); none of its code is used here.
> Code in `assets/playground/`: `pg-core.js` (2D TE-like Yee FDTD in cell units, dx = 1, dt = Courant number; sub-pixel
> smoothing and the split-field PML taken over from the `fdtd` demo; materials painted on a 4x lattice; a TF/SF mode source
> from the grid's own eigenmode, one-way to -88 dB at 1550 nm and -44 dB at the band edges; port monitors that record
> Et and the averaged Hz every K steps and split the DFT into forward and backward modes; the CPU engine), `pg-gpu.js`
> (the same update in WGSL, one dynamic-offset uniform per step; matches the CPU to 5 digits), `pg-presets.js` (straight,
> bend, dc, ring, mmi, ybranch, crossing, bragg, taper; JSON scene format), `pg-app.js` (UI, run loop, chart, state in
> the URL hash as deflate-raw base64url). Checks: straight guide T = 1.0000, R = -90 dB; the bend at N = 12 gives 88.35 %
> (R = 1 µm) and 96.58 % (1.5 µm) against converged MEEP 88.3 % and 96.6 %; n_g 3.184 against the exact 2D slab 3.140 at
> 16 cells per λ. The Bragg preset couples far more weakly than an n_eff transfer matrix predicts (17.5 % at 60 periods,
> Δw = 0.1 µm, against 97 %) and almost not at all at Δw = 0.2 µm: an independent eigenmode-expansion (mode matching,
> S-matrix cascade on the same transverse grid) gives the same (single step -42.6 dB both ways; grating 15.5 %; ~0 at
> 0.2 µm), so it is the physics of abrupt teeth with E normal to them (most of the reflection goes into radiation), not
> a bug. Defaults were retuned: MMI L 5.3 µm with 0.8 µm access guides (97 %), Y-branch arms 10 µm, Bragg 150 periods
> of 0.304 µm. Without Jekyll, the page was tested with a small Python server that strips front matter. Links in: the
> `fdtd` demo (Chapter 33), the demos page (`tools/make_demos_page.py`) and the README.
> **Phase 2 (2 Dec 2026).** `pg-materials.js`: the Appendix B Sellmeier fits (Li Si, Malitson SiO₂, Luke SiN, Zelmon LN),
> an analytic three-layer slab solver (220 nm SOI: TE0 2.8482, TM0 2.0536, TE1 cut-off 246 nm, as in Chapter 5) and five
> platforms flattened by the effective-index method (a rib's sides take the slab's index; a strip's sides the cladding as
> the core slab's mode sees it). Materials in a scene are now numbers, names in `scene.materials`, library names or
> {lam, n} tables / {sellmeier}. Dispersion: one lossless Lorentz pole shared by all materials, fitted over the band
> with the grid's own w~ (so the ADE reproduces the fit exactly) and epsInf >= 1 for stability; mixed cells get their
> epsInf and dEps from the smoothed eps at the two band edges. The PML damps D = epsInf E + P (without the s P term it
> reflected -14 dB; with it -90 dB). Checks: FDTD phase against the dispersive mode solver to 1e-6 at every λ; the
> SOI 500 nm strip in 2D gets n_g 4.08 with dispersion against 3.19 without (femwell 3D: 4.18). New tabs: Sweep
> (`pg-sweep.js`, `pg-headless.js` runs a scene to the end, `pg-chart.js` line chart and heat map), Mode solver (first called Cross-section)
> (`pg-py.js` + `pg-py-worker.js`: Pyodide 0.28.3 from jsDelivr in a module worker, scikit-fem and femwell from PyPI
> with deps=False, a graded tensor mesh instead of gmsh; 500 × 220 nm at 1550 nm gives TE0 2.4458 / n_g 4.184 and TM0
> 1.7705 / 3.740 in ~12 s, as in Chapter 6) and Python (`import playground as pg`: preset, scene, run on the page's GPU
> engine, waveguide/xsec with femwell, n; plt.show() sends PNGs).
> **Phase 3, first part (2 Dec 2026).** The femwell tab is now called Mode solver (the user's request). GDS import
> (`pg-gds.js`): a GDSII reader that flattens SREF/AREF (mirror, magnification, rotation) and turns paths into polygons;
> the chosen layer becomes polygon structures, and waveguide ends on the layout's bounding box become ports, extended
> out to the region's edge. An end must have core 1.2 widths inwards and none just beside it along the box; without
> that test an arm running along the box was taken for a port. SiEPIC's ebeam_y_1550 gives 48.1 / 48.6 % and
> ebeam_bdc_te1550 50.7 / 47.7 % in the 2D model. Export (`pg-export.js`, `assets/playground/export/`): Python
> converters pg_scene.py (scene -> boxes, disks, polygons), pg_meep.py (EVEN_Z eigenmode source = Hz in 2D, mode
> coefficients and flux), pg_beamz.py (2D TE; its PML sits inside the region, so it is padded; flux sign calibrated at
> the source port) and pg_tidy3d.py (z size 0; TE modes picked with ModeSortSpec(filter_key='TE_fraction') and two
> spare modes, else Tidy3D takes the Ez mode, n_eff 2.616 instead of 2.504). Checked in a scratch venv: Tidy3D builds
> every preset and its source mode matches the playground (2.504 vs 2.5029); beamz runs the bend at 94.28 % mode 0 /
> 2.82 % mode 1 against the playground's 94.4 / 2.3; MEEP is conda-only (run on 24 Dec 2026, see the top). A standalone script is
> the two modules and the scene in one file; the Colab notebooks (`notebooks/playground_*.ipynb`, opened from GitHub)
> fetch the converters from the site and take the scene from the clipboard. Next: a small 3D FDTD on WebGPU (and
> fdtdx, which is 3D-native, as an export for it).
> **Phase 3, 3D (2 Dec 2026).** A 3D tab (`pg-3dtab.js`) runs the current device in a full-vector 3D FDTD:
> `pg-3d.js` (grid, source, ports, CPU reference engine, analysis) and `pg-3d-gpu.js` (WGSL; F 6N + split parts 12N +
> 1/eps 3N floats, about 84 bytes a cell; 9 million cells at most). The 2D outline is extruded into the core layer of
> the layer stack (box below, slab for ribs, cladding above, `s3.pad` µm each); the cubic grid has d = t / round(t/d0)
> so the core's faces lie on grid planes; side walls take the 2D anisotropic smoothing, layers are averaged exactly in
> z (arithmetic for Ex, Ey, harmonic for Ez), corners arithmetic for Ez; split-field PML on all six faces; constant
> indices at the band centre. Source: a TF/SF quasi-TE profile, the 2D lateral eigenmode (on the EIM-mapped cut) times
> the vertical slab mode. Ports record Et1, Et2 and H averaged across the plane every K steps; the flux through a plane
> is exact, the "in the mode" split uses the separable profile (approximate, but its error cancels between like
> cross-sections). A normalization run (`buildRef3D`: the source's cross-section extruded along its normal, one port
> at the source port's distance) gives the incoming power, so T = flux / incoming and R = 1 - net / incoming are exact
> (without it the separable profile leaves a reflection floor of about 3e-3). GDS slab polygons (`layer: 'slab'`) are
> dropped in 3D: the stack's slab is uniform. Checks: CPU and GPU agree to 3.7e-8 (rib, air cladding, an x- and a
> y-normal port); 500 × 220 nm strip: n_eff from the phase between two ports 2.4499 against femwell's 2.4458, flux
> T 0.9984, R 1.1e-5 with the normalization run; a weak ten-tooth grating R 1.8 % peak (the 2D model 1.2 %) with
> T + R = 0.989 (the rest radiates); the bend preset (R 1.5 µm) 97.6 % through the output plane, 96.0 % in the mode,
> against the 2D model's 96.7 %, 1.41 M cells in 44 s at ~280 M cell updates/s; the MMI on the rib stack 47.4 / 47.5 %.
> The table shows the FDTD tab's 2D result beside the 3D one when the geometry is the same.
> **Verification pass (2 Dec 2026).** Every preset on the GPU: energy closes (sum of ports + R <= 1 except within
> 0.2 % at sharp Bragg side lobes at the default grid, 0.02 % at 24 cells per λ), symmetric devices split symmetrically
> (MMI and Y-branch within 0.1 %, crossing up = down), GPU = CPU to 3e-8. Against an independent 1D TM-like mode solver
> (written for the check, exact to 1e-6 against the analytic slab): MMI 96.86 % in the two outputs vs 96.85 % by
> eigenmode expansion at L = 5.3 µm; coupler crossover length 25.1 µm vs 25.2 µm from the supermodes; Bragg stop-band
> centre 1549.8 nm (16 cells/λ) and 1545.8 nm (24) vs 1546.6 nm; ring FSR 47.97 nm = λ²/(n_g L) with the grid's own
> n_g 3.184. Sweep tab vs MEEP over R = 1–3 µm: all within 0.1 %. femwell: 500 × 220 nm 2.4458 / 4.184, TM 1.7705;
> wide guides extrapolate (1/w²) to 2.84818, the slab index the 2.5D model uses. Stack mode: n_eff and n_g carry the same
> grid offsets as plain 2D (+0.44 %, +1.4 % at 16 cells/λ). Python's pg.run equals the page; the share link restores
> the exact scene and the 3D settings; SiEPIC Y-branch 48.1 / 48.6 % again, and ebeam_bdc_te1550 50.3 / 48.3 % on both GPU and
> CPU (the 50.7 / 47.7 % noted for phase 3 above came from an earlier build of that scene); at 24 cells/λ it splits
> 53.7 / 45.0 % (a long coupler's split follows the supermode splitting, which the grid shifts by about 1 %). The 3D
> strip's n_eff converges onto femwell: 2.4548 at 44 nm cells, 2.4472 at 27.5 nm (femwell 2.4458), T 0.998, R 4e-6. Tidy3D's mode solver converges at first order
> in the 2D set-up (2.50099 at 10 nm, 2.49633 at 5 nm), extrapolating to 2.49167 against the exact 2.49166.
> Fixes from it: the ring preset stops at 14 ps (it needs ~10 ps to decay 50 dB; at 8 ps the spectrum was truncated);
> Python's pg.preset now takes the preset's own run settings (ring time, Bragg points), as the page does; the preset
> reference line is not shown for layer-stack runs (it describes the 2D indices); the Bragg preset shows its
> convergence (peak R 54 % at 16 cells/λ, 60 % at 24, 65 % at 32, 71 % at 48: the 50 nm teeth are 1.5 cells deep and
> smoothing is least accurate at their corners), and Δw = 0.2 µm reflects ~0 at every grid. GPU robustness: a fixed
> 2000-step batch on a 0.7 M-cell grid ran past the Windows GPU watchdog (DXGI_ERROR_DEVICE_HUNG; Chromium then gives no
> adapter until the browser restarts). Batches are now sized to ~150 ms (headless), ~22 ms after a grid-sized first
> batch (page) and ~250 ms (3D); the shared device asks for the adapter's largest buffers once and is never destroyed
> under another engine; a lost device gets one fresh GPU start before falling back to the CPU.
> **Phase 4 (2 Dec 2026).** The 3D tab's top view is now a 3D scene (`pg-3dview.js`, three.js 0.170.0 from jsDelivr's
> `+esm` builds, so OrbitControls and three share one module and the page needs no import map; it loads when the tab
> first opens and falls back to the flat view if the CDN fails). It draws the stack, the core (walls along a
> marching-squares outline of the structures' coverage, top and bottom faces cut by an alpha map), the source and ports
> to scale, the power through each output port on its plane, and the field either as a ray-marched volume (an R8 3D
> texture of H_z now or of its DFT magnitude at λ0, every node inside the PML up to 1.5 M, else every second) or as the
> slice through the core; drag to turn, right-drag to pan, wheel or pinch to zoom, arrow keys and +/- when focused.
> `pg-3d-gpu.js` gained a running DFT of H_z over that volume (kernels `vdft`, `vout`; 16 bytes a voxel); the bend run
> is unchanged (97.6 % / 96.0 % in the mode, 264 M cell updates/s). The volume is read back only while the view shows
> it, and once at the end. Layout editor (`pg-editor.js`, Edit layout in the FDTD tab): a canvas over the field in its
> coordinates; tools for paths (waveguides), boxes, rings, disks and ports; handles for box corners, radii, arc angles,
> S-bend ends and path/polygon points (double-click an edge to add one); snapping, undo/redo, a numbers panel that
> also works from the keyboard; the first change turns a preset into a custom scene and every release re-runs it. It
> notices a scene changed elsewhere (preset, JSON, GDS) by comparing with its last commit. Inverse design
> (`pg-inverse.js`, `pg-invtab.js`): density per grid cell in a rectangle, Gaussian filter (smallest feature),
> tanh projection with β 1 → 32 in six steps, Adam (lr 0.05), E nodes take the mean of the two cells beside them.
> Its own compact 2D engine (GPU and CPU; non-dispersive; coefficients and source swapped between runs) records the
> DFT of Ex, Ey over the region at up to four wavelengths. Gradient: dx = C E_fwd·E_adj d(eps) with one adjoint run
> per goal port (that port's mode launched inwards); C is measured once per goal and wavelength by one small change
> along Re(E_fwd·E_adj). Checked against central finite differences of the full forward run at three places: ratios
> 0.9988, 1.0058, 0.9998. Several goals are met together through a soft minimum of T_k / w_k (τ = 0.02), so equal
> weights split evenly (a plain weighted sum left the symmetric splitter at 48.4 / 50.5 % because the grid is not
> exactly mirror-symmetric). 60 iterations on this laptop's GPU at 14 cells/λ: 2 × 2 µm bend 93.2 % (28 s; as polygons
> in the FDTD tab at 16 cells/λ 92.8 %), 1 × 2 splitter 49.3 / 49.6 % (41 s), TE0 → TE1 converter 97.9 % (33 s),
> 1310 / 1550 nm splitter 94.4 / 94.3 % (40 s); the reported numbers are the thresholded design run again. Results go
> to the FDTD tab as polygons (marching squares on the upsampled density, loops linked, holes joined by a zero-width
> cut, Douglas–Peucker) or out as GDS (`writeGds` in `pg-gds.js`, 1 nm units; it reads back exactly through
> `parseGds`). Circuits (`pg-circuit.js`, `pg-circtab.js`): waveguide (n_eff, n_g, loss), directional coupler,
> Y-branch, phase shifter, grating coupler, terminator, pins, and the FDTD device (one headless run from each port,
> S_ij = x_i √N_i / (x_in √N_j), linear in λ between samples; `pg-headless.js` now returns its Analyzer). Solve:
> (I − S C) b = S e by complex LU per wavelength. Checks: all-pass ring, add-drop ring (through and drop) and MZI
> against their closed forms to 1e-12; ring FSR 9.16 nm against λ²/(n_g L) 9.14 nm; the MMI preset measured from
> the FDTD tab is reciprocal to 0.001 and gives −3.15 dB to the upper port and −42.25 dB back, as the FDTD tab's
> own run (−3.15 dB, −42.24 dB). Not in the share link yet: the circuit and the inverse-design set-up.
> **Phase 5 (2 Dec 2026): active devices and lasers.** Mode solver (`pg-fde.js`): full-vector finite differences on a
> Yee grid (β² E_t = P Q E_t), non-uniform grid with every material edge on a line, per-component cell averages
> (harmonic across an interface), diagonal anisotropy; TE0 by inverse iteration on a banded LU (shift from the slab
> index); mirror-symmetric guides solved on x ≥ 0 behind an electric wall. 500 × 220 nm strip: n_eff 2.4452, n_g 4.183
> (femwell 2.4458, 4.184); rib 2.5674 (femwell 2.5679); about 0.3 s. Perturbation Δn_eff = ∫ Δε |E|² / (2 Re ∫ E × H*),
> through the exact linearisation of the cell averages: Si index + 1e-3 against a re-solve 1.06547 vs 1.06556; the
> geometric n_g from it equals a finite difference in λ (4.0515). With dn/dT Si 1.86e-4, SiO₂ 1.0e-5 the rib gives
> 1.889e-4 /K and the strip 2.006e-4, the book's 1.89 and 2.0 (so those were the coefficients the book used).
> `pg-active.js` (run in `pg-active-worker.js`): heat equation by cell-centred finite volumes (banded Cholesky; implicit
> Euler with the step doubling every 6 steps from 1 ns); Poisson in the silicon with Boltzmann carriers whose
> quasi-Fermi levels are their contacts' (Newton, log-damped, bias stepped by 0.25 V), Soref–Bennett at 1550 nm;
> Laplace with x-cut LN's ε (27.9 across, 44.3 vertical) for Pockels. Checks against the chapters: plain TiN heater
> P_π 25.5 mW, 10–90 % 17.6 µs, ΔT·L 4.10 K·mm, 13.7 K at 300 µm, crosstalk 37 / 8 % at 5 / 10 µm (Table 18.1:
> 26.0 mW, 17 µs, 4.1, 13.7, 37 / 9). Trenched: G′ 3.976 vs 3.994, rise 1.81/10.2/23.0 µs vs 1.82/10.2/22.9.
> **Book issue found:** Table 18.1's scikit-fem G′ is 2–6 % high because its mesh grows to 3 µm elements a few
> micrometres from the waveguide. Re-running `figsrc/ch18_heater.py` with finer meshes (max element 3 → 0.3 µm) moves
> plain TiN 6.37 → 6.245, undercut 1.107 → 1.050 and doped 5.40 → 5.262 W/(m·K), towards this solver's converged
> 6.234 / 1.031 (so P_π 26.0 → ~25.6, 4.5 → ~4.3, 22.1 → ~21.6 mW). Fixed in the book on 3 Dec 2026 (25.6 / 4.3 / 21.6 mW; see Section 2). PN, 5e17 lateral:
> V_bi 0.917 V, V_πL at 2 V 1.361 V·cm (book 1.37), 13.3 dB/cm (13), 0.188 fF/µm at 2 V (0.19). **Second book
> issue:** `figsrc/ch19_pn.py` bins femwell's perturbation weights on mesh-element centroids into 20 nm bins, and
> they scatter ±15 % from bin to bin (2.12 vs 2.78 at x = −0.07 µm, where this solver is smooth). The 2 V figures
> survive (5e17 1.37 vs 1.36; 1e18 1.13 vs 1.11), but 2e17 at 2 V is 2.05 in the book against 1.89 here, and the
> high-bias end of Figure 19.3 is off by up to 8 % (5e17 at 4 V: 1.73 vs 1.59). The depletion approximation with
> this solver's own weights agrees with the Poisson solution to 1–3 %, so the scatter is the binning, not the
> physics. Binning fixed in the book on 3 Dec 2026 (exact per-element weights, Section 2), but the 2e17 gap stays:
> smooth femwell weights still give 2.04 V·cm at 2 V, so this solver's weights are the next thing to check. TFLN (BOX 2 µm, vertical walls, one GS gap of 5 µm): Γ 0.524, 0.50 V/g at
> the ridge centre, V_πL 4.90 V·cm one arm (the book assumes Γ = 0.5 → 5.1; its field picture with sloped walls and
> GSG gives 0.56). The tab (`pg-acttab.js`): cross-section picture (temperature, carriers with the depletion gap,
> field, or the mode), phase and second charts, numbers with the matching table's values, CSV, and "Use in the
> Circuits tab". Circuits: `act` parts (Δn_eff table against the drive, or π P/P_π for heaters, and loss) with a drive
> slider that re-solves live; a parts palette (drag onto the schematic or press); presets for a heater-tuned MZI
> (FSR 12.34 nm) and ring (9.79 nm, half an FSR at P_π), a 3 mm push-pull Si MZM, a 7.2 µm PN ring modulator (Q_L
> 9834, 19.6 pm/V) and a 1 cm TFLN MZM. Time domain (`simulate` in `pg-circuit.js`): waveguides and active sections
> are delay lines (n_g L / c, linearly interpolated) with their exact phase at the laser line; the instant parts are
> one precomputed matrix; drive through a single pole. Checks: with the drive held, six presets settle to the
> frequency-domain answer to 6 digits; the Chapter 20 reference ring (Q_i 15 000, Q_L 8000, 50 pm/V, laser 109 pm
> blue) gives edges of 5.69 ps / 42 % and 11.31 ps / 6 % (coupled-mode theory: 5.8 / 42 %, 11.4 / 6 %); Worked
> Example 20.1's MZM 6.35 dB static, 6.17 dB with a 30 GHz drive, IL 6.29 dB (book 6.3, 6.1, 6.3). Lasers (`gain`,
> `mirror`, `facet`, `dbr` parts; `laserAnalysis`): the rest of the circuit seen from the gain section's ports is a
> 2 × 2 matrix E(λ); modes where an eigenvalue of J E times e^{−iφ_gain} is real and positive, threshold single-pass
> gain 1/|μ|²; the mode needing the fewest carriers (parabolic gain 70 nm either side of 1550) lases; rate equations
> of `figsrc/ch2x_lasers.py` (β 1e-4, ε 2e-17) for the L–I; the eigenvector gives each pin's share; side modes from
> the multimode steady state. Worked Example 24.1 as a circuit: Γg_th 43.49 /cm, N_th 3.242e18, I_th 19.21 mA, 0.2096
> W/A per facet, 6.40 mW at 50 mA, 38 nW per facet at 5 mA (book 43.5, 3.24e18, 19, 0.21, about 6.5, 39 nW). The
> Vernier ECL (rings trimmed to 9.988 and 10.997 µm so both resonate at 1550 nm; FSRs 9.16 / 8.32 nm): lases at
> 1549.98 nm, I_th 27.5 mA, SMSR 43 dB, and hops by about 9 nm every 4.0 mW on ring 2's strip heater (P_π 19.7 mW
> from this solver; the book's 4.6 mW used the rib heater's 26 mW). The Bragg ECL hops by one 0.36 nm mode every
> 20 mW of phase heater (P_π: a round trip passes it twice). Laser analysis 50–180 ms. Not done: the time domain
> treats a gain section as passive (transparent), and share links still do not save circuits.
> **Phase 6 (3 Dec 2026): laser dynamics, links, variability and yield.** Dynamics (`dynamics` in `pg-circuit.js`):
> the share of the round-trip group delay spent in the gain, Γ_z (from the branch phase, a finite difference in λ),
> sets τ_p = 1 / (v_g g_th Γ_z) and Γ_eff = Γ Γ_z; then f_r, K, the damping, H(f), the Langevin RIN and the linewidth
> R_sp (1 + α²) / (4π N_p) of Chapter 25. Worked Example 24.1's laser at 50 mA: f_r 4.69 GHz, 3 dB 7.18 GHz, K 314 ps,
> D 0.855 GHz/√mA, linewidth 2.10 MHz (Schawlow–Townes 0.123), RIN peak −130.8, at 100 MHz with shot −161.7 dB/Hz;
> at 120 mA 8.37 / 12.54 GHz (book 4.7, 7.2, 314, 0.85, 2.1, 0.12, −131, −162; 8.4 / 12.6). Worked Example 25.4's
> DML (`DML_MEDIUM`): f_r 12.60 / 21.70 GHz at 20 / 60 mA, D 3.03, K 195 ps (book 12.6, 21.7, 3.0, 195). The Vernier
> ECL at 60 mA: Γ_z 0.39 (12.0 of 30.7 ps in the gain), f_r 2.17 GHz, linewidth 70 kHz. A circuit with a gain section
> is now its own source in the time domain (`simulateLaser`): the single-mode rate equations by RK4 (≤ 0.1 ps steps),
> the current following the data, chirp (α/4π)(Γ_eff v_g g − 1/τ_p) with the uncompressed gain (adiabatic and
> transient), each pin's share from the mode's field. Figure 25.2 (30 / 70 mA, 2.5 Gb/s): steady 2.24 / 10.55 mW a
> facet (book 2.3 / 10.6); chirp −10.4 to +13.0 GHz with 25 ps raised-cosine edges (book −8.7 to +14.2: the same
> 23 GHz span, 1.5 GHz apart, so the zero of frequency is taken differently). The drive can now have raised-cosine
> edges (`edge: 'rc'`, `rise` in symbols) instead of the single pole. Links: `fiber` (loss, D) and `pd` (responsivity,
> its own pole, dark current, TIA noise, a fourth-order Bessel–Thomson receiver at 0.75 × the symbol rate) parts. The
> record is one period of the pattern, so filters act exactly through an FFT of any length (radix 2, Bluestein for
> the rest); dispersion is exp(−j β₂L ω²/2) on the field; noise σ² = i_n² B_n + 2q(I + I_d) B_n with B_n 0.7 × the
> symbol rate; the BER from the noiseless samples with each threshold placed where it errs least (Gray PAM4 halves
> the symbol errors); the sensitivity by attenuating until 10⁻¹² (and 2.4 × 10⁻⁴, KP4). Worked Example 21.2: −11.68 /
> −11.57 dBm thermal / with shot and dark, KP4 −14.67, perfect extinction −15.29 (book −11.7, −11.6, −14.7, −15.3).
> Dispersion penalty by the book's method (an α = 0 EAM between −3 and −13 dB behind 56.3 GHz, the 0.75 × Bessel):
> 10 Gb/s reaches 1 dB at 997 ps/nm (book 995). 50 Gb/s at 34 ps/nm: 0.71 dB (book 0.71; fixed on 3 Dec, see below).
> Worked Example 25.4's link (`dmlink`, 20 / 60 mA at 10 Gb/s, 25 km, raised-cosine edges): penalty 1.27 dB
> at 425 ps/nm (book 1.35), extinction back to back 5.46 dB (5.1). The reference lane of Table 41.1 (`reflink`: the
> Chapter 20 ring, 50 pm/V, Q_i 15 000, Q_L 8000, laser 109 pm blue, +10 dBm, 0.8 dB of other rings, two 3 dB
> grating couplers, 2 km, 1.5 dB demux, 20 pA/√Hz): received −2.39 dBm (Table 41.1: −2.7 with a 3 dB ring), ER
> 3.6 dB at 2 V_pp, sensitivity −9.37 dBm, margin 6.97 dB, dispersion 0.53 dB. With the Active devices tab's L-shaped
> junction (about 20 pm/V) instead, the lane fails, as Chapter 20 warns. Variability (`perturb`, `SENS`, `CPL`): each
> waveguide, active part and grating takes Δn_eff = s_W ΔW + s_t Δt (strip 1.58e-3 / 3.7e-3 per nm from Chapter 31's
> femwell differences; rib 8.28e-4 / 2.658e-3 from this playground's solver, slab fixed), each coupler ln κ² from
> Chapter 31's tornado chart (−0.0013 width, −0.013 thickness, −0.017 gap, per nm). Chapter 31.5's strip ring, 1000
> dies, σ_W 2.1, σ_t 1.4 nm: ρ 0.66 gives σ 2.863 nm, ±8.59 at 3σ (the linear sum: 2.90, ±8.71; book ±9.0); ρ 0
> ±6.94 (±7.1); corners −9.40 / +9.52 (±9.8). About 1 s per 1000 dies for a ring; a laser die 140 ms. The tab:
> the eye card takes a photodiode as the output (BER, Q, sensitivities, margin, noise, dispersion cost), a gain
> section's current as the drive, the laser's power in dBm, and draws the output (and a laser's chirp) in time; the
> Laser card adds the response or RIN against frequency and the dynamics; a Variability and yield card runs the dies
> in chunks (notch shift, power at the laser, heater power to lock with the FSR wrap, or a laser's wavelength,
> threshold, SMSR, power) with a histogram, the yield ± 95 % confidence, the 3σ corners and a CSV. Palette: fibre,
> photodiode, a gain section for direct modulation (and a medium choice on any gain section). Notches are chosen by
> prominence, so a grating coupler's slope does not pull the choice to the band edge. Later on 3 Dec: the tabs are
> called 2D FDTD and 3D FDTD; Active devices and Circuits hide the FDTD side columns (`.pg-main.pg-wide`, set in
> `selectTab`); the cross-section card spans the grid, its height follows the window, heaters get a Whole / Near the
> guide zoom, the heat map is interpolated and lines are clipped to it. Circuits: parts turn by 90° (`c.rot`, applied
> in `portsOf`/`sizeOf` about the box centre; R / Shift+R, buttons), undo/redo of netlist snapshots (Ctrl+Z / Ctrl+Y,
> 80 steps, a settled change is one step), joined ports snap into line while dragging (Alt to place freely), Load
> netlist reads a saved JSON, and share links carry the open tab and the circuit (`circShare`/`circRestore`: the
> preset, the netlist once changed, the card settings; never the 2D FDTD device's S-matrix). Also: the 2D FDTD run
> pauses while another tab is open and resumes on return (`pausedByTab`); the header's Controls / Results buttons hide
> the side columns (`.pg-noctl`, `.pg-nores`, kept in localStorage `oph-panels`); the 2D FDTD view and the Active devices
> cross-section zoom with the wheel, pan by dragging, fit on double-click, and save as PNG (`savePng`, also the
> schematic and the eye); Inverse design puts its picture beside the controls when the panel is 820 px or wider (a
> container query) and first otherwise; Sweep and Mode solver show what to do while empty (`data-empty`); the yield
> card's dies run in `pg-yield-worker.js` (the engine moved to `pg-yield.js`; same dies, same numbers), with the page
> kept for a fallback.
> Later still on 3 Dec, a **Layout tab** (Chapters 35–36): `pg-layout.js` is the engine (no DOM), `pg-laytab.js` the tab.
> `buildLayout(net, opt, pos)` turns the Circuits netlist into cells on the SiEPIC EBeam layers (Si 1/0, M1_heater
> 11/0, M2_router 12/0, DevRec 68/0, PinRec 1/10, Text 10/0, FloorPlan 99/0; P, N, Ge and III–V on generic 20/0, 21/0,
> 40/0, 30/0). Rings are found as cycles through couplers and drawn as racetracks: coupler straights from the gap,
> Lc = (2Lx/π)·asin(√k), Lx = 37.8·exp(0.0089(g − 200 nm)) µm, and radius from the circuit's loop. Each waveguide part
> becomes a Manhattan route of gdsfactory-style partial Euler bends (p = 0.5; a 10 µm footprint gives 16.637 µm per
> bend and 7.061 µm tightest radius, as in Chapter 35), S-bends, and a trombone meander up to the netlist length.
> Arm pairs between the same two parts are then rebalanced, so the drawn ΔL is the circuit's even when the absolute
> lengths cannot be met. `compactScale` finds the tightest placement that still meets the lengths. Fibres, and parts
> sitting only between fibres, are off the chip. DRC: SI.W.1 width ≥ 150 nm, SI.S.1 space ≥ 200 nm (merged overlaps are
> not spacing errors), WG.R.1 bend radius ≥ 5 µm. LVS reads the joins from the drawing (pins that coincide, face each
> other and are equally wide) and compares nets, missing joins, open ports the circuit joins, pin widths, cell
> overlaps, waveguide lengths, ring loops and arm differences with the netlist. Cells drag, turn (R), mirror (M) and
> nudge by 50 nm; with "routes follow" off, the old routes stay put (`o.frozen`), so Chapter 36's 50 nm-offset
> experiment shows up as missing joins. Placements live in the netlist as `c.lay`, so they ride in Save netlist, undo
> and share links. GDS goes through `writeGds` (cell PLAYGROUND). Checked on all 16 presets: DRC clear, rings and arm
> ΔL as in the circuit (MZI 50, lattice 20/40, tmzi 50, MZM and switch 0). The only length LVS flags is the ECL's
> `lp` (circuit 40 µm, drawn 90.55 µm: no route between those ports is that short with 10 µm bends), which is correct.
> **The 50 Gb/s dispersion penalty (3 Dec).** The book said 0.47 dB for 34 ps/nm at 50 Gb/s; the playground gave 0.72.
> Two faults in the book's `figsrc/ch25_tx.py`: the 50 Gb/s number was the 25 Gb/s run at 136 ps/nm (same B²·DL),
> which ignores that the EAM's 56 GHz RC pole does not scale with the bit rate (and 0.47 was stale even for that run);
> and `eye()` searched the sampling instant over one bit only, while the pole and the Bessel receiver delay the eye's
> centre by 1.05–1.12 bits at 25–50 Gb/s, so it cut off the top of the eye (that is also why the result jumped about
> with the samples per bit). `eye()` now searches two bits; a direct 50 Gb/s run gives 0.71 dB behind the EAM and
> 0.48 dB for an ideal transmitter, the same at 64 to 512 samples a bit, and the playground agrees (0.710). The fix
> moved Chapter 25's 25 Gb/s numbers: 1 dB reach 40 / 103 / 156 / 240 ps/nm (was 34 / 105 / 157 / 230), 978 ps/nm
> scaled (982), DML 1 dB at −79 / +40 ps/nm (−56 / +34), O band 10 km at 1264.5 nm 0.44 dB (0.66), the 10 Gb/s DML
> within 1 dB to at least −600 ps/nm (was −549); 10 Gb/s chirp-free 995 (994). Figure 25.9 redrawn. The playground's
> penalty (`dispersionPenalty` in `pg-circuit.js`, exported) now reads the eye between samples (linear interpolation,
> 1/32 sample) over every symbol of the periodic record. Lab 12's `eye_opening` (`labs/lab12_link.py`) had the same
> one-bit window and now searches two bits too. Its eye peaks at sample 30 of 32 without a ring, so 0.57 dB at
> 34 ps/nm, the reaches and Figure L12.1 are unchanged (the plotted curves agree exactly); the drop ring's delay had
> pushed the eye past the window, so its filtering penalty is 0.65 dB, not 1.13 (0.38 with a perfect transmitter, not
> 0.96), the 40.2 GHz ring of answer 5 costs 2.1 dB, not 4.0, and the eye closes at 98 ps/nm, not 97 (answer 3).
> Also on 3 Dec: Active devices' three cards under the cross-section share the whole width (a 0.8 : 1 : 1 grid at
> 1000 px and wider); the 3D FDTD view removes the last device's labels when it draws a new one (`replaceChildren`,
> `pg-3dview.js`); the Layout tab has a side column with the layer list (what each layer is for, a toggle each, show
> all) and a cross-section along a cut X–X′ (Draw X–X′ or X, then drag; Shift keeps it straight; by default a vertical
> cut through the middle): the silicon, implants, Ge, III–V, heater and routing metal crossed, on an illustrative stack
> (220 nm Si on 2 µm BOX, heater 1.68 µm above the silicon, routing metal on the oxide), widths written over the
> silicon, a read-out with widths and gaps under the pointer, PNG. The LVS table's text now wraps (a `.pg-table`
> rule had kept it on one line). The side columns' cards fold under their headings (`pg-app.js` turns each card's
> h3 into a button with a triangle like the Scene-as-JSON details; `.pg-folded` hides the rest): Device, Materials,
> Simulation, Spectrum, At λ0 and Grid and checks start open, Source mode, Import GDS, Run it in MEEP and About
> folded; choices are kept in localStorage `oph-folds`. Tabs now run 2D FDTD, 3D FDTD, Sweep, Mode solver, Python,
> Inverse design, Active devices, Circuits, Layout (`TABS` in `pg-app.js` sets the arrow-key order). Below 1100 px
> the 2D FDTD picture used to run over the results on short screens; the stage now scrolls and the results take 40vh.
> **The labs in the playground (3 Dec).** Each lab page has a box (`_includes/lab-playground.html`, placed before its
> "Run it from a terminal" line) with a button to `playground/?lab=N`, which opens the Python tab with the lab's own
> script (fetched from `labs/`, the published copy) in the editor; the tab's menu lists the labs too (`pg-labs.js`).
> A lab runs as `python labNN_x.py` would (`labRun` in `pg-py-worker.js`): in /home/pyodide/labs with `__file__`,
> `sys.argv` and its own namespace, Lab 9's ten CSV files fetched into data/ beside it; a figure saved to a file is also
> drawn on the page (Figure.savefig is wrapped; plt.show() skips a figure already sent). All fifteen runnable labs
> (1, 3–5, 9–19) run in Chrome in 1–6 s after Python has loaded, with the same printout as on a computer (Lab 9
> checked line by line). Labs 2, 6, 7 and 8 run a version of their script with the missing tool swapped (below).
> If a lab script starts importing a package Pyodide lacks, its button will fail: check `pg-labs.js` when adding labs.
> **Grating couplers in the 2D FDTD tab (3 Dec).** A scene with `pol: 'TE'` runs the out-of-plane-E polarisation that a
> side view of a slab needs (`pg-core.js` header): the same Yee update by duality (the Hz array holds E_z, Ex/Ey hold
> -H_x/-H_y; `G.iz` = 1/eps at the E_z nodes, the plain cell average of eps, on the Hz update and in the PML; in-plane
> nodes vacuum; `colMode` takes eps on its w^2 term; source and flux formulas unchanged), in both engines (`pg-gpu.js`:
> `te` flag, 1/eps after cex/cey in CO). TE scenes use indices at the centre wavelength. The preset `gc` (side: its own
> Si 3.476 / SiO2 1.444, the cladding menu above the chip; band 1450–1650 nm, 24 cells per λ) is Lab 6's cell: source in
> the slab, a mode port for R, flux-only lines (`flux: true`, no mode decomposition) up and down, a port past the end.
> `pg-gc.js` reads the fibre from the up line (Lab 6's overlap formula, fibre placed where the best wavelength couples
> most; the playground's DFT phasors are the conjugates of MEEP's, hence exp(-j k x) for a forward wave): peak, 1 dB
> bandwidth, directionality, overlap, α. Grid study: 16 / 24 / 32 cells per λ give 1554.8 / 1551.8 / 1551.1 nm, −2.69 /
> −2.70 / −2.70 dB, 43.0 nm, directionality 65.8 %, overlap 83.7 %; Lab 6's MEEP converges to 1550.2–1550.9 nm, −2.68 dB,
> 43.0 nm, 65.9 %, 83.5 % (Table L6.1). CPU and GPU agree to 0.02 nm. The bend still gives 96.66 %. `pg.run` returns
> the fields on flux-only lines (`fields`), the playground's reading (`gc`) and, with `scene['run']['fieldMap']`, the
> field at λ0 (`map`). `labs/lab06_gc_playground.py` (written by a script from `lab06_gc_meep.py`: only `simulate`,
> the awaits, the title and the file name differ) runs Lab 6 in the browser in about 80 s, same checkpoints and figure.
> **Self-check page (3 Dec).** `playground/checks/` (`pg-checks.js`) runs 27 checks of the playground against the book
> or converged MEEP, each with a tolerance set by how well the two models should agree: 2D FDTD (straight 100 %, bend
> 96.6 %, grating coupler against Lab 6's Table L6.1), layout (Euler bend 16.637 / 7.061 µm, every circuit preset DRC-
> and LVS-clean, MZI ΔL 50 µm), receiver sensitivities (WE 21.2), dispersion (10 Gb/s 995 ps/nm, 50 Gb/s 0.71 dB), the
> Chapter 24 laser (WE 25.1), the heater (Table 18.1), the ring Monte Carlo (31.5) and, optionally, femwell (Ch 6).
> All pass (26 s without Python, about 45 s with). Add a check there whenever a model is compared with the book. The
> heater's step response moved from implicit Euler to variable-step BDF2 (the 10-90 % rise was about 10 % long: now
> 16.2 µs, Table 18.1 16; trench 19.5, Table 20), and the Active devices tab quotes the corrected Table 18.1.
> **More on 3 Dec, all in the playground.** Layout: a click on silicon in the X–X′ cross-section chooses it (the nearest
> within 8 px) and *Solve … in the Mode solver* sends its width on 220 nm SOI to femwell (`solveWaveguide` in `pg-py.js`,
> via `ctx`). *Open GDS* reads a file (`checkGds` in `pg-layout.js`): its cell on the known layers (others counted),
> SI.W.1 on every silicon polygon (inward rays from edge points; an edge with silicon just beyond it is a seam and is
> skipped, so a ring cut in two halves is one shape) and SI.S.1 between merged regions; no bend rule, no LVS. The card
> *Fabrication variation on the drawn arms* (`armVariation`): var(Δφ) = kW² [σd² (L1 − L2)² + σl² (G11 + G22 − 2 G12)
> + σs² (I(L1, ℓs) + I(L2, ℓs))] along the arms' drawn centre lines (`lvs` arms now carry `paths`), defaults from
> Chapter 38 (1.5 nm die, 0.5 nm over 1 mm, 2.8 nm over 50 nm); straight parallel arms reproduce Section 38.4. Readable
> links: `?device=gc&per=0.6`, `?circuit=`, `?layout=`, `?active=`, `?tab=`, `?lab=`, applied once then dropped from the
> address (`readQuery`, `applyQuery`); 25 worked examples in Chapters 6–41 end with `_includes/try-playground.html`.
> *Save* / *Open* in the header write and read a project file (`stateObject(true)`, `applyState`: the share-link state
> with the circuit always, plus the Python editor's code and lab). `pg-tour.js`: a four-stop tour on a first visit with
> no link (localStorage `oph-tour`), replayed from About. The self-check now has 30 checks (all pass).
> **Section 34.7, benchmarks (4 Dec).** Liu & Poon's FDTD benchmark (arXiv:2506.16665; their scripts
> JPPhotonics/fdtd-pipeline, commit 622e0a9, key `fdtdpipeline`) repeated beside their Lumerical 2025 R1 and Tidy3D
> 2.7.7 numbers: Tidy3D 2.13.0 through their scripts (all six devices, 6–25 cells/λ; contour-path averaging), the
> playground's 3D FDTD (coupler, MMI at 6.1/10.1/14.2, mode converter at 6.1/10.1, ring at 6.1), MEEP 1.35.1 MPI
> (coupler and MMI at 6 and 10, mode converter at 6) and femwell mode models (coupled-mode theory for the coupler and
> mode converter, mode propagation for the MMI). Lumerical could not run here (Ansys sign-in licence), so its numbers
> and Tidy3D 2.7.7's are read from the paper's figures (`figsrc/bench/reference.json`, ±0.002–0.005). Everything in
> `figsrc/bench/`: layouts (`gds/`), each solver's results (`tidy3d/`, `playground/`, `meep/`, `femwell.json`),
> `results.json` (`figsrc/ch34_bench_collect.py`; `--from <fdtd-benchmark checkout>` copies the Tidy3D and playground
> files in, without the cloud task ids), Figure 34.9 (`figsrc/ch34_bench_figs.py`), the playground harness
> (`playground_harness.html/.js`: `?run=device:k,...`, POSTs to `/__save/`), the Tidy3D runner (`run_tidy3d.py`, run
> inside their checkout). The playground's `build3D` takes `maxCells` (the tab keeps 9e6; the harness used 4e7 for the first runs, 1.7e8 since 5 Dec). The
> playground header has a Benchmarks link (`#pg-bench`, `a.pg-btn`) to `../part-8/ch34/#benchmarks`. Choosing a tool is
> now 34.8 and its table 34.3; the ch34 quiz's first question is now about the benchmark. Findings: MMI and crossing
> agree from 10–15 cells/λ; the coupler spreads ±0.02 even at 25; the mode converter is detuned as drawn (femwell:
> δ = 0.053 ≈ κ = 0.054 /µm, ceiling 0.51) and scatters 0.24–0.96 below 15 cells/λ; the ring's λ0 moves ±1 nm with the
> grid; the playground on the Radeon 840M runs 0.21–0.29 Gcell-updates/s, Tidy3D 4.9.
> **Section 34.7, more playground points (5–6 Dec).** The 3D engine gained what the finer and harder cases needed, all
> off by default (the tab uses none of it): `build3D(..., { mirrorZ })`, a mirror plane at the core's mid-height for
> TE-like light in a symmetric stack (odd kt: `mz` 1, the plane at a half-integer height where Ez, Hx, Hy vanish; even
> kt: `mz` 2, the plane on layer `kM`, with the image dHy/dz = −2 Hy(below), and monitors weigh that layer ½, `G.monW`);
> `localSlab`, the slab of `st.slab` drawn only where layer 2/0 is (a second `buildGrid`; the crossing's 150 nm slab);
> a TM source (`scene.source.pol = 'TM'`, `planeModeTM`: the TM slab profile of Hy times a lateral Ez profile; +x
> only). That source radiates about 7 % of its power in the first 5 µm (the TE one 0.8 %), so the harness's `tmref`
> pseudo-device (a straight 0.542 µm guide under the nitride, ports at 0.55, 5.55, 15.55 µm) measures the guided
> share at each k and `ch34_bench_collect.py` divides the splitter-rotator's result by it (`T_raw`, `guided`). GPU
> storage: split-field parts only in the PML (`pmlCells(G)`, `sIdx`; S holds 12·nS floats), E and H in separate
> buffers (`F`, `H`, each under the 2 GiB binding limit), so the Radeon 840M's shared memory takes about 170 M cells;
> `Gpu3D.wg` sets the workgroup (the harness uses 32×4×2, 5–9 % faster than 8×8×4). The CPU engine refuses a mirror
> or a TM source. Harness: `?run=dev:k[:m]` (`m` for the mirror), `&log=name.txt`, `&tag=` (checkpoint files),
> `maxCells` 1.7e8, per-device options in `DEV` (crossing slab; splitter-rotator nitride and TM),
> `window.bench.speed(device, k, wg, n)`. The runs went through headless Edge (`msedge --headless=new
> --enable-unsafe-webgpu --user-data-dir=<scratch profile>` on the harness page), one at a time: 0.4–0.5
> Gcell-updates/s, about twice the browser pane, while two GPU jobs at once starve each other.
> *Progress, 5 Dec 17:20:* 14 new points done (crossing at k = 3, 5, 7, 10, 12; splitter-rotator 3, 5, 7; coupler
> and MMI 10, 12; ring 5; mode converter 7), the ring at k = 7 (38 M cells) running; still queued: mode converter 10,
> ring 10 (queue `q1_log`), then `tmref` 3, 5, 7 (`q2_log`), expected done about Monday midday. Copies of the finished
> files sit uncommitted in `figsrc/bench/playground/`; `results.json`, Figure 34.9 and the text of 34.7 (the table,
> caption, costs and findings, and its "40 million") are redone once the queue ends.
> *Done, 6 Dec:* all runs finished on 6 Dec (ring k = 10 at 20:14, 100.9 M cells, 12.8 h; `tmref` k = 7 last, 20:22); final playground points: coupler, MMI and crossing k = 3, 5, 7, 10, 12; mode converter and ring 3, 5, 7, 10; splitter-rotator 3, 5, 7 (divided by `tmref` 0.936, 0.928, 0.924); `results.json`, Figure 35.9 and Section 35.7 redone from them.
> **3D tab: runs headless (5 Dec).** The *Run it headless* section under the grid estimate folds like the side cards
> (starts folded, remembers being opened in localStorage `oph-hl`) and holds a one-line terminal command (Windows Edge or
> Chrome in PowerShell, macOS Chrome or Edge, Linux Chrome with `--enable-unsafe-webgpu --enable-features=Vulkan`):
> the browser with `--headless=new`, a profile of its own (`$env:TEMP\pg-headless`, `/tmp/pg-headless`),
> `--enable-logging=stderr --v=0`, on `assets/playground/run3d.html#close=1&s=<set-up>`, piped through a filter that
> keeps the `PG3D …` console lines. `pg-3drun.js`: `packSetup` (the tab's scene, stack, grid, decay and time limit as
> deflate-raw JSON in base64url), `runSetup` (normalization then device, as the tab's loop; `HEADLESS_MAX` 2e8 cells,
> below which the card's memory decides), `packResult` / `unpackResult` (a `pg3d-result` v1 JSON: a grid holding only
> what the drawing reads, the permittivity of the core plane and of each port plane, the monitors' sums at λ0 only
> (`A.fcOnly`), the spectra, the slices as base64 Float32, the view's volume at most 1.5 M samples as bytes). The page
> logs every 10 s, downloads `pg3d-<device>-<d>nm.json` and, with `close=1`, closes itself (`window.close()` works on
> a tab the command line opened, and the browser then exits, so the command returns). `&save=1` on localhost POSTs to
> `/__save/` instead (the test server). *Open result…* draws a file as a run of the tab (`openResult`; `R.loaded`
> keeps the 3D view on its device, and the stale note says so if the set-up differs). Two finer grids (22, 18 nm) for
> it. Tested on Windows Edge: WebGPU works headless without the unsafe flag, the download lands in the Downloads
> folder without any setting (a `download.default_directory` seeded into a new profile was overwritten), the bend at
> 55 nm round trip gave 97.7 % out, 96.1 % in the mode. The macOS and Linux commands are untested.
> **Layout tab: a layout editor (5 Dec).** Tools above the drawing (`#pg-ly-tools`): select (V), box (B), polygon (P),
> path (W; width, and Euler bends of a given footprint at 90° corners via `eulerLine` = `fillet` in `pg-layout.js`, the
> segments then kept Manhattan), label (T) and ruler (K); a layer list, a grid (1 nm to 1 µm), snapping to corners and
> pins (Alt stops it), undo and redo. Select: click (Shift adds), Shift+drag a box, drag to move (the pressed shape's
> nearest corner snaps), corner handles of a single shape (Alt+click removes one, double-click an edge adds one), arrows
> nudge by a grid step (Shift 1 µm), R / Shift+R turn, M / Shift+M mirror, Ctrl+C / X / V / D / A, Delete; the panel
> under the drawing has the layer, place, box size, path width and bends, label text, and an array (rows and columns at
> a pitch). Middle button or Space+drag pans in any tool. `pg-layedit.js` holds the geometry, no DOM: a shape is
> `{ id, kind: box|poly|path|text, layer, pts, w, bend, text }`, replaced on every edit, never changed in place (outlines
> and bounding boxes are cached per object in a WeakMap); a layer is a `LAYERS` name or `"l/d"` for any other GDS layer.
> On the circuit's layout the shapes live in the netlist as `net.shapes` (`setLayoutShapes` in `pg-circtab.js`; in the
> undo snapshots, `loadNet`, the netlist file and the link; read back through `sanitize`), go to `buildLayout` as
> `opt.extra` records (outline, narrowest width if silicon), so `finish` puts them on the chip and `drc` checks them
> (SI.W.1, SI.S.1 with the rest; a shape inside another is not a gap; SI.S.1 markers now sit at the middle of the gap,
> `gapAt`), plus `pathMarkers` for paths with bends (WG.R.1). Layout undo is the netlist's history (`layoutUndo`).
> *Edit every polygon* turns the layout into a drawing (`DOC`, its own undo stack of whole arrays) of plain polygons
> (rings split as for GDS, pins as labels on 10/0); *Open GDS* now opens a file as such a drawing, every layer shown
> (others in a palette colour) and edited, labels read (`pg-gds.js` reads TEXT/STRING and `writeGds` writes `texts`),
> and *GDS* writes it back flat (`<name>-edited.gds`). Leaving an edited, unsaved drawing takes a second press. Its
> silicon is checked with `checkGds` (now taking `{ pts, owner }`), a moment after an edit once a check takes over
> 250 ms (11 400 shapes: a move 80 ms, the check 1.8 s). Tested in the tab: drawing, moving, corners, undo, labels,
> a path snapped to a pin, an opened file with layer 7/3 and a label, the GDS round trip.
> **Circuits: lasers and links rebuilt from the new parts (3 Dec).** A part `rsoa` (reflective SOA: L, drive, R of
> the HR rear facet; one port, `out`; c.data a gain medium). `expandNet(net)` (pg-circuit.js, run first by `solve`,
> `simulate` and `laserAnalysis`) turns each into a `gain` part of the same id (so the eye still drives its current)
> behind a `facet` id·hr whose far side is open (+√R from inside, as the old presets' HR facet; a `mirror`'s −√R moved
> the ECL's modes half a spacing and its SMSR to 35 dB). `isGain(c)` replaces `c.type === 'gain'` in the Circuits tab.
> ecl and dbrl are now an RSOA butt-coupled to an edge coupler (1.5 dB, in place of the rear pin, the HR facet and a
> 1.5 dB phase section): ECL 1549.9841 nm, 27.448 mA, SMSR 42.8 dB, as before; Bragg laser 1550.065 nm, 17.588 mA
> (17.587). dmlink has an isolator (0.5 dB) after the laser: 0.5 dB less at the photodiode. reflink's source is a CW
> laser part (+10 dBm, RIN none: an empty RIN field means none); `setLaserLam` lets steepest/detune move a laser
> part's wavelength, and a preset with a laser part keeps its own unless it asks for a detuning. Layout: the RSOA a
> die of its own (outline on FloorPlan, ridge on III–V, HR facet and contact on M2), placed after `pushApart` against
> the tip of the edge coupler it is joined to; the chip's floorplan leaves dies out and runs through an outer edge
> coupler's tip; `L.bbox` covers both, `L.chip` the chip. All 32 presets lay out clean.
> **Circuits: six more examples (3 Dec).** isoreflect (a laser, an isolator, 1 mm and a 4 % reflection: −45 dB back to
> the laser, −15 dB with the isolation at 0; the read-out now lists the light back to the input pin down to −100 dB),
> soaripple (Worked Example 28.1's SOA between two 2 % reflections and an isolator: 0.2 dB of ripple at 30 dB of
> isolation, 2.0 dB at 10, 6.5 dB at 0, every 0.375 nm), booster (+13 dBm, the EAM at 10 Gb/s, the SOA as a booster
> between isolators: its gain falls from 13 to 6.5 dB, the extinction from 4.4 to 3.1 dB, the ones scatter ±9 %, the
> first one after zeros tall in the output against time; ±3 % with 15 dB of attenuation before it), polfilter (two
> splitter-rotators around two identical add-drop rings: both polarisations drop 1551.32 nm at Q 4 994, the other at
> −20 dB), xchain (ten crossings, B snaking down and up through them: A loses 1.4 dB, B's ends get −21 dB in phase),
> ring2nd (two 10 µm rings, 10 % to the buses and 0.4 % to each other, from couplers and half rings: a flat top with
> 0.1 dB of ripple, the −1 dB width a quarter of the −20 dB width against a twentieth for one ring; its layout draws
> the first ring as a ring cell and the second as routed loops through the top coupler, clean but not pretty). A
> ring-assisted Mach–Zehnder (ring circumference 2ΔL, κ² 0.7 to 0.95) came out no flatter than a plain one and was
> left out. All 32 presets lay out clean. Chapters 14, 27, 28 and 35 link the new ones.
> **Circuits: twenty new parts and ten presets (3 Dec).** `pg-circuit.js` TYPES gain mmi12, mmi22 (as a 3 dB coupler,
> imbalance and phase error), cross, ring and ring2 (one-part rings: (t − A)/(1 − tA), and Section 12.3's add-drop with
> its drop beside the input; a `phase` in π tunes them), cdc (the Bragg grating's coupled modes into the other guide),
> awg (four Gaussian channels, cyclic, a crosstalk floor), ec, voa, tap, iso (the one non-reciprocal S), mzi22 (C·Pθ·C·Pφ:
> θ = 0 crosses, 1 is the bar state), psr (TE and TM as two ports: one mode per port), hyb (S ± L, S ± jL), bpd (an
> output with two inputs, p and n: `outList`/`outNames` number outputs port by port, bpd as id+ and id−), soa, and the
> act kind 'eam' (DEFAULT_ACT.eam: 40 µm GeSi Franz–Keldysh, 1000 + 312.5 V² dB/cm, chirp-free). A CW laser is a pin
> with `c.laser` { dBm, lam (nm), rin }: the eye takes its λ, power and RIN (σ² += RIN·Bn·i²). `simulate` was rewritten
> around `outList`: an SOA is a delay line of ten slices of Agrawal's reservoir model (dh/dt = (h₀ − h)/τ − P(e^h − 1)/
> (P_sat τ), α_i per slice, the α-factor's phase), its ASE (n_sp Γg₀/(Γg₀ − α_i)(G − 1)hν, scaled by what the signal
> loses after it, over the gain or an AWG's band) adding signal–ASE and ASE–ASE beat noise and its own current; a
> balanced photodiode subtracts; `mods` take a `stream` (an IQ modulator's Q parts follow the PRBS a quarter of the
> record on); `cfg.toQ` makes it coherent (`finishCoherent`: I and Q through each pair's pole and filter, the delay,
> instant, rotation and mirror that best fit I + jQ to the symbols, EVM, and a Gray-coded BER per quadrature against TIA
> and shot noise). Checked: every part ≤ 1 in power and reciprocal but the isolator; the old presets' eyes unchanged
> (PN MZM ER 5.33 dB, the reference lane's sensitivity −9.45 dBm); `soaGain` (dP/dz integrated) and `soaNF` give
> Worked Example 28.1's 13.03 dB, 8.73 dBm at −3 dB (−1.29 dBm in) and 6.47 dB (three self-checks); QPSK EVM 1.03 %
> (1.41 % with noise), 16-QAM 4.5 % (the MZMs' sine), the carrier turned 11° and Q mirrored by the hybrid; the
> amplified link 13.7 dB of margin, 3.4 dB with 10 dB more loss before the SOA, −5 dB with 15. Presets: mmimzi,
> ringdemux (R 7.14 µm, κ² 0.12, phases 0 to 1½π: 3.21 nm channels, Q ≈ 2 950, a self-check), cdcfilt, awgrx, ecloop,
> amplink, coherent (`c.iq` roles 'I+', 'I-', 'Q+', 'Q-' on its arms; the eye card's modulate menu offers "IQ" and a "Q
> from" output), mesh (Clements 4 × 4, in1 → out3 at −0.8 dB), psrrx. A feedback preset (a 4 % reflection 2 mm from the
> Fabry–Pérot, behind an isolator) was dropped: the static laser analysis moved the SMSR between 9.8 and 18.3 dB with
> sub-micrometre changes even with 30 dB of isolation, so it does not show what weak feedback does. The read-out:
> strong features only (half the most prominent, peaks within 6 dB of the highest), a notch whose shoulders lie 10 dB
> under the top is another channel's, candidates tried sharpest first until one resolves; "Q" not "loaded Q". Layout:
> cells for every new part (`mmiCell`, `dcLines`, `ringShape`, `fan`; the AWG drawn schematically), the edge coupler's
> port a fibre port; route ends snapped to the grid within 3° (a sampled S-bend's first chord leaned 1.8° and LVS missed
> the join): all 26 presets lay out with no marker and every join found. Schematic sketches for each part, sliders for
> numbers with a range (θ, φ, attenuation, ring phase), the constellation and I/Q in time on the eye card, the SOA's
> gain and ASE in its table. Python: `pg.eye(net)` drives IQ and reads a coherent receiver, and takes a laser part's
> numbers. Chapters 10, 14, 16, 20, 28, 41 and 42 link the presets. 41 self-checks.
> **Circuits: resonances read, group delay, part sweeps (3 Dec).** `fringes(net, r, k, m)` in `pg-yield.js` reads one
> output: notches and peaks at least 0.3 dB proud (`features`); the FSR from their median spacing; a kind is a
> resonance when narrower than a quarter of its FSR (a Mach–Zehnder's fringes are not: `kind: 'fringes'`; a single
> broad hump is a `'band'` with its 3 dB width), and then the one nearest the middle of those at least half as
> prominent as the most is solved again around itself (1201 points, wider if needed) for its centre (parabola), depth
> and full width at half depth (in power, halfway between the bottom and the level within half an FSR), and the FSR
> again from its neighbour (`extremum`), since a dip narrower than the step can hide. Table 12.1's 250 nm gap (κ² 0.52 %):
> 11.81 pm, Q 131 321, 10.87 dB against 11.7 pm, 132 000, 11.0 dB (three self-checks, 37 in all); the default ring's
> 1 dB over-coupled dips Q 19 652 (formula 19 690); the add-drop's through and drop Q 4 994 at 1551.322 nm; the
> reference lane's ring 8 045 (its preset says 8 000). The tab's read-out gains an FSR column and a sentence per
> output (`readFringes`, 120 ms after the last change, so a dragged slider does not wait), with dashed marks on the
> chart. The spectrum's third view, delay: τ = λ²/(2πc) dφ/dλ from the unwrapped phase (e^{−iβL}: a waveguide gives
> n_g L/c), blank where under 10⁻⁷ arrives, and a warning when the optical length (`delayNote`: wg, act, gain, dbr,
> fibre) turns the phase more than a radian per step. The add-drop's under-coupled through port shows the negative delay
> it should. *Sweep a part* steps any number of any part (κ², drive, L, R, φ, …; defaults from `swRange`) over its own
> wavelengths (2001), as a heat map whose ≤ 700 columns each keep the value furthest from the row's mean (narrow dips
> survive) and a curve solved exactly at one wavelength (the read-out's resonance by default); CSV; the part's value
> is restored. Touch: ports 18 px, parts 8 px, wires 14 px. The intro splits what the tab is from how to edit it.
> `heatMap` widens its left margin to its labels. Python: `pg.fringes(net, to)`.
> **Three presets, |E|, Python for active devices and circuits, a phone pass (3 Dec).** `pg-presets.js` gains `slot`
> (Figure 6.2's rails, 250 nm with a 100 nm gap, reached through wedge converters: 3 µm 99.9 %, 1 µm 98.7 %, 0.2 µm
> 92 %; 24 cells/λ), `swg` (segments behind bridges that taper to a point; 0.2 µm period 99.9 %, the stop band's red
> edge at 1550 nm for 0.37 µm, the whole band reflected (> 92 %) at 0.4 µm, radiated at 0.45 µm; 24 cells/λ, 201
> points) and `phc` (a nanobeam: holes of 0.1 µm radius, the spacing squeezed quadratically from 0.84 a in the middle
> over 5 holes, 6 mirror holes a side; at a = 0.34 µm, 20 cells/λ: 95.7 % at 1550.65 nm, 2.33 nm wide, Q ≈ 670,
> about 6 ps to ring down; 16 cells/λ puts it at 1552.0 nm). They sit last in PRESETS because `presetById` falls back
> to PRESETS[1]. A fourth picture, "|E| at λ0" (`eMagnitude` in `pg-app.js`), takes E from the DFT of H_z, ∂H_z over
> ε at the Yee edges averaged to the cell (hidden for side views, whose field is E_z already): across the slot |E_y| is
> 0.99 of the peak with the slot mode's cosh shape against 0.29 just inside the rails, a jump of 3.4 on 23 nm cells
> where (2.848/1.444)² = 3.9. The 3D tab keeps a structure in the scene's background index (a hole, the slot) as
> cladding, in the run (`build3D`) and the picture (`coverage`: the last shape over a point decides); the nanobeam
> runs in 3D but rings down slowly. Python (`pg-py-worker.js`): `pg.active(effect, **p)` runs the Active devices
> tab's solvers in the worker with the tab's defaults (heater, pn, eo, pd; lengths and λ in µm), `pg.photodiode(r, L)`
> gives Section 21.3's numbers at any length (Worked Example 21.1 again: 17.2 fF, 47.8 GHz, and at Γ = 0.5 89.5 % and
> 0.926 A/W), `pg.circuit(id)` / `await pg.circuit_now()` / `pg.part(net, id)` give circuits as dicts,
> `pg.spectrum`, `pg.eye` and `pg.laser` run the Circuits tab's models (the reference lane from Python: −9.45 dBm
> sensitivity, the tab −9.37 with its finer notch search); two new examples (detector length against bandwidth for
> 0.3 / 0.5 / 0.8 µm of germanium: 54.0 / 47.8 / 32.9 GHz at 15 µm; a heater-tuned Mach–Zehnder). Phones
> (`pg-touch.js`): two fingers zoom the 2D field, the active cross-section and the layout (`addPinch`, a zoom about the
> pinch that also pans); the field and the cross-section are `touch-action: pan-x pan-y` (one finger scrolls the page)
> until zoomed, then `none` (one finger pans); the inverse-design region takes a finger within 20 px of a corner and
> lets the page scroll while it cannot move; under `pointer: coarse` buttons, menus and fields are 36–38 px tall. No
> tab is wider than a 375 px screen. `niceTicks` counts k × step (a running sum labelled a zero tick −5.6e-17). A
> self-check: the SWG passes 99.9 % (Section 13.7). Chapters 6 and 13 link the new presets.
> **Inverse-designed grating couplers (3 Dec).** `pg-inverse.js` now optimises side views. With `G.te` the engine's H
> array holds E_z (eps on the E_z nodes, `iz` = 1/eps in CO[2N..3N]; the in-plane nodes are vacuum), the region is per
> cell (`regionTE`: a cell's change reaches its one E_z node in full, where a TM cell gives half to each of two E nodes)
> and the DFT records E_z. `columns`: the density depends on x only, replicated down each column and its gradient summed
> per column, so the result is one etch. `beam`: the forward source is the fibre's Gaussian (w0 5.2 µm, 8° in air,
> refracted into the oxide), injected TF/SF along a horizontal line with a delay per node (SR stride 6, `pulse()` in the
> WGSL, the Step uniform's tS / tS2); the goal is the 'in' port's TE0 going back, which by reciprocity is pg-gc's
> chip-to-fibre CE. Pin: one homogeneous run (n_lo everywhere) through the 'up' port, scaled from the line's clipped
> part of the Gaussian to the whole (as pg-gc's overlap). Template "Grating coupler: the teeth for a fibre (side view)"
> (`gcTemplate` in `pg-invtab.js`): the gc preset with its 70 nm etch layer opened over the 30 periods, 24 cells/λ,
> 100 nm features, the uniform teeth as first guess (`initFn`), the fibre at xg + 4.26 µm. Checked: the uniform
> grating's binary T −2.75 dB against the FDTD tab's −2.71 dB at 1550 nm; CPU = GPU to 0.3 % (where each run stops);
> 40 iterations (392 s on this laptop's GPU) reach −2.43 dB at that fibre, and as 32 polygon teeth in the FDTD tab
> −2.23 dB at 1550 nm with the fibre slid to 5.93 µm (peak 1553.0 nm −2.22 dB, 1 dB band 38.6 nm, up 65.2 %, overlap
> 92.0 %), past the 16-period apodisation's −2.33 dB. A looser stop (decay 1e-4) spoils the gradient (T fell to 36 %).
> Top views unchanged: the bend 93.2 % at 60 iterations (23 s). The picture marks the fibre and names the side-view field
> |E_z|; the template sets N, the first guess and the feature size, and passes N on to the FDTD tab (`ctx.useScene`);
> `?inverse=gc` opens it (Chapter 15 links there, Chapter 31 links `?inverse=bend`).
> **Side views follow n(λ); apodised gratings; a germanium photodiode (3 Dec).** TE (side-view) scenes now take part
> in the shared-Lorentz-pole dispersion (`pg-core.js` header): per E_z node 1/epsInf (`G.iz`), dEps (`G.dez`) and eps at
> the centre (`G.ezz`) from the cell's average eps at the band edges; the CPU H loop and the GPU's `updHD` carry the ADE,
> one P inside and one per split part in the PML (F[5N..8N]); `cutEps` gives the TE cut eps(ω). Checked on a 220 nm Si
> slab in SiO2 from the side, ports 8 µm apart: n_g 3.713 against the exact 3.695 (constant indices: 3.594 / 3.577, the
> same grid offset), dispersion's share 0.119 against 0.118, T 1.0000 across 1450–1650 nm, CPU = GPU to 1e-6; Lab 1's
> 3.70 is now a self-check. The grating preset takes 'Si'/'SiO2' when `state.sideDisp` (the Materials card's "silicon and
> oxide follow n(λ)", in links and project files) and then drops Lab 6's comparison; its peak stays 1551.8 nm and
> −2.69 dB, the 1 dB band narrows 43.0 → 41.5 nm. Apodisation: `Na` periods ramp the fill factor from `ff0` (0.9) to ff
> at a constant period; 16 from 0.9: 1550.1 nm, −2.33 dB, overlap 91.1 %, up 64.3 % (uniform: −2.70, 83.7, 64.1); a
> period chirp from Lab 6's slab model moved the peak 24 nm blue, longer ramps drift red (20: 1557.5, 30: 1569.6 nm).
> Active devices → Germanium photodiode (`solvePD`, `pdNumbers` in `pg-active.js`): Figure 21.1(a)'s vertical PIN (p-Si
> 220 nm, 1 µm wider than the Ge each side; i-Ge d; 100 nm n⁺ cap; Ge n = 4.3 from Appendix B), the mode solved, Γ =
> Σ_Ge 2 n_Ge ∂n_eff/∂ε (1.00 for 4 µm × 0.5 µm: the mode is a Ge mode; the chart also draws Worked Example 21.1's
> Γ = 0.5), then Section 21.3 on the page for any length. Worked Example 21.1 reproduced: 17.2 + 5 fF, 102 / 54 GHz,
> 47.8 GHz, and at Γ = 0.5 89.5 % and 0.926 A/W (four self-checks). *Use in the Circuits tab* puts R, bw and dark into
> the circuit's photodiode (the chosen or first one, keeping its wiring and receiver), else adds one: the reference link
> at 1.024 A/W gains 0.56 dB of sensitivity (−9.37 → −9.93 dBm). `?active=pd` and `?device=gc&Na=16` open them; Chapters
> 15 and 21 link there. pg-fde.js: the mode picture's |E|² on the symmetry line now mirrors E_x (it was half there).
> **All nineteen labs in the browser (3 Dec).** The four labs whose tools have no browser build run a version of their
> script beside the original (the originals are unchanged; `pg-labs.js` `orig`, the lab box's `script`/`swap`/`what`):
> `lab02_femwell_playground.py` meshes with `mesh_from_boxes` (a graded scikit-fem tensor grid, femwell's own spacing
> rule: `resolution` across a box, rising linearly to the maximum at `distance`; 1380 triangles against gmsh's 1464),
> every n_eff within 3e-4 of `lab02_femwell.py`, leakage within ~5 %, 19 s in Chrome; it runs on a computer too.
> `lab07_layout_playground.py` carries a layout kit (Cell/Ref/Port, gdsfactory's Euler bend point for point, arcs,
> Bezier S-bend, Manhattan routes, ubcpdk's ring_single and spiral_racetrack, SiEPIC DevRec/PinRec, a GDS reader and
> writer) and reads the PDK's coupler and Y-branch from `labs/data/*.gds` (copied unchanged from ubcpdk 3.3.5, MIT:
> `labs/data/EBeam_PDK_LICENSE.txt`). Against gdsfactory 9.51 + ubcpdk 3.3.5 (a scratch venv on Python 3.12, which
> ubcpdk requires): the same 35 cells and placements, labels identical, silicon XOR 0.2 um^2 of 9322 (1 nm slivers),
> every checkpoint the same but dL 100.000 against 100.001 (kfactory counts a routed 90-degree bend as 16.637178 um,
> the curve is 16.636705); 2 s in Chrome. `lab08_checks_playground.py` imports it and does KLayout's region work with
> shapely; width/space are KLayout-style edge pairs (closer than the limit, not neighbours, facing across silicon or
> gap, directions within 80 degrees of opposite; vectorised with STRtree `dwithin`): the same 40 passes and the same
> FAILs on `--break all` (one distance 63 against 64 nm); `--break overlap` counts 12 space violations where KLayout
> counts 26 (crossing shapes). `--siepic` is computer-only. The worker now loads Pyodide packages a lab imports
> (`loadPackagesFromImports` on the lab and its `files`), installs femwell first for `fem` labs, fetches sibling
> scripts (`files`), and sends back every file a lab writes, which the page offers as a save link (the GDS).


> **Out of date in places.** These working notes were last written on 18 Nov 2026. On 19 Nov a new Part VII
> (Design, Simulation and Layout, Ch 29–34) was added and the later chapters renumbered (Fabrication 35, Testing 36,
> Data Analysis 37, Links 38, Applications 39); 171 figures, Labs 2–12, six more demos (48 in all), sections 25.10
> and 27.9, number checks of every chapter and an IP audit followed. Chapter numbers below use the old numbering;
> the git log from 19 Nov onwards has the details.
> On 27 Nov three sections were added: 13.5 The Fabry–Pérot cavity (demo `fp`; old 13.5–13.7 became 13.6–13.8), 17.5
> Facet-attached microlenses (demo `faml`, from open papers only; old 17.5–17.7 became 17.6–17.8) and 24.9 Inside the chip:
> layer stacks in 3D (generic ridge, BH-DFB, III–V-on-Si, SOA and VCSEL models from `tools/export_stacks.py`, shown with
> `_includes/stack3d.html`), 36.8 lensed fibre arrays, and Lab 13 (Fabry–Pérot cavities, `labs/lab13_fp.py`). 50 demos, 13 labs. On 28 Nov: 7.8 nonlinear devices, 14.7 mode-division multiplexing, 27.10 isolators, a deeper 38.4 with the `coherent` demo, the 3D SOI chip in 35.4, Figure 36.6, Labs 14 (coupling) and 15 (laser heating), a three-question quiz at the end of every chapter (`tools/make_quizzes.py` -> `_data/quizzes.json`, `_includes/quiz.html`), print styles with a print/PDF button, and a static accessibility audit (`tools/a11y_audit.py`, clean). 51 demos, 15 labs. Then the `isolator` demo in 27.10: 52 demos. Later on 28 Nov: 26.8 mode-locked lasers (`mll` demo, Figure 26.8), the `mesh` demo in 39.4, 39.6 on-chip spectrometers and 39.7 optical gyroscopes (Figures 40.7–40.8), the `yield` demo in 29.5, five dimensioned facet cross-sections with computed modes in 24.9 (Figures 24.9–24.13; `figsrc/xsec_devices.py`, `figsrc/xsec_modes.py` -> `figsrc/xsec_modes.json`, run in a container with working SciPy, and `figsrc/xsec_figs.py`), 3D models of the heater, PN phase shifter and Ge photodiode in 18.4, 19.2 and 21.2 (`tools/export_stacks.py heater pn ge` exports only those and merges the manifest), Labs 16 (ring-modulator drive) and 17 (SOAs), and worked problems for Chapters 1–8. 55 demos, 17 labs. Then generic concept models of the devices (`tools/export_devices.py`: waveguides, routing, dc, mmi, mzi, ring, bragg, gc, edge, faml, tfln, mzm, ringmod, ecl, flipchip; it imports `Model` and `MAT` from `export_stacks.py` and merges `_data/stacks3d.json`), shown in an unnumbered "In 3D" section before the Explore-further box or the reading list of Chapters 6, 8–13, 15–21 and 26–28; the heater, PN and Ge cards moved there from mid-chapter. Regenerate figures with Matplotlib 3.11 or newer: Matplotlib 3.5 writes an SVG font declaration that browsers draw in Times. Sparse eigen-solves (`figsrc/xsec_modes.py`) ran in `hpretl/iic-osic-tools` with `--entrypoint /bin/bash`. The same day a review of all 267 figures fixed about 100 broken or overlapping drawings, and the Chapter 10 lateral-mode solver's eigenvector scaling (H = S·V, not V/S), which moved a few Figure 10.2 and 10.5 numbers. Later on 28 Nov a new part, Heat, Stress and Reliability, was added and then placed before Systems and Applications, so that applications end the book: Part IX is now Heat, Stress and Reliability (`parts/part-9.md`, Chapters 39–40) and Part X Systems and Applications (`parts/part-10.md`, Chapters 41–42). Old Chapter 39 (links) became 40 (`chapters/41_links.md`, /part-10/ch41/) and old 39 (applications) became 41 (`chapters/42_apps.md`, /part-10/ch42/); their figures and scripts were renamed to ch41_* and ch42_*, every cross-reference was remapped, and the /part-8/ch33/ and /part-8/ch34/ redirects now point at the new addresses. Chapter 39 (`chapters/38_thermal.md`) covers self-heating models, measuring Z_th, Foster and Cauer transients, a 2D finite-volume heat model of the Table 27.1 laser on five stacks (`figsrc/ch39_thermal.py`, run in the container, written to `figsrc/ch39_thermal.json`), coupled L–I–V–T, thermal stress and bow, and a STOP analysis (figures from `figsrc/ch39_figs.py`, demo `stop`). Chapter 40 (`chapters/39_reliability.md`) holds laser reliability, moved out of Section 27.9 (now a short pointer), plus 39.7 package reliability and 39.8 a transceiver failure-rate budget (Figure 40.5 from `figsrc/ch40_figs.py`; the older reliability figures still come from `figsrc/ch27_rel.py` with their ch27_rel_* names). Lab 18 (`labs/lab18_stop.py`) is a STOP analysis. Chapter 27's isolator figure became Figure 27.7. 56 demos, 18 labs, 41 chapters in ten parts. Then five more models in `tools/export_stacks.py`: `qddfb` (1.3 µm quantum-dot laterally coupled DFB laser on GaAs after the open-access `li2018qd`; the dots are drawn only on the front facet), `rsoa` (the Figure 26.4 gain chip: HR rear facet, 200 µm bend, 7° AR front), and the photodiodes `gelat` (`vivien2012`), `gesic` (`chen2016pd`) and `geapd` (`martinez2016`), shown in Chapters 21, 24, 26 and 28. The 3D cards now zoom to 50 nm (`min-camera-orbit` in `_includes/stack3d.html`), and the exploded PN and Ge-photodiode models lift the cladding together with its plugs and metal. Figures 17.2b (reflected beam starts on the polished face), 38.3 (legend) and 38.8 (beam-height line) were tidied. Later still on 28 Nov, Heat, Stress and Reliability moved to Part VII, right after Lasers and Amplifiers, because its chapters build on Chapters 24–27 and on nothing in the design and fabrication parts: old Chapters 39–40 are now 29–30 (`chapters/29_thermal.md`, `chapters/30_reliability.md`, /part-7/), Design, Simulation and Layout is Part VIII (Ch 31–36, /part-8/) and Fabrication, Testing and Data Analysis Part IX (Ch 37–39, /part-9/). Figures and scripts were renamed to match (`ch29_*` … `ch40_*`; the heat model is now `figsrc/ch29_thermal.py` and its figures `figsrc/ch29_figs.py`), every reference, anchor and URL was remapped, redirects cover the five freed addresses (/part-7/ch31/ to /part-7/ch34/ and /part-8/ch37/), and the old /part-8/ch33/ and /part-8/ch34/ redirects were removed because those addresses are chapters again. Chapter numbers 29–39 elsewhere in these notes use older numbering. Then three new sections in Chapter 30: 30.5 Turning a life test into a lifetime (censored maximum likelihood, profile-likelihood bounds, zero-failure test plans; Figure 30.5 and Worked Example 30.4 from `figsrc/ch30_lifetest.py`, which also writes the sample the `lifetest` demo starts from; Lab 19, `labs/lab19_lifetest.py`), 30.7 Failure analysis (Table 30.1, Figure 30.6 from `fig_fa` in `figsrc/ch30_figs.py`, Worked Example 30.5) and 30.10 Reliability of the rest of the PIC (Black's equation, Table 30.2, Figure 30.8 from `fig_pic`, Worked Example 30.8 on a heater's leads; reference `black1969`). Old 30.5–30.8 became 30.6, 30.8, 30.9 and 30.11, Worked Examples 30.4–30.6 became 30.6, 30.7 and 30.9, and the package figure became Figure 30.7. The outline's section lists are now regenerated from the chapters. 57 demos, 19 labs.
> On 3 Dec a new **Chapter 38, Fabrication Variation**, went in after Chapter 37, and the old 38–41 became 39–42
> (files, permalinks, figure and table numbers, figsrc scripts and SVG names, quizzes, labs, playground text; old URLs
> /part-9/ch38/ to /part-10/ch41/ now open the chapter that took the number, so no redirects were possible).
> Sections 37.6–37.7 (process variation, DFM, Figure 37.6, Worked Example 37.1, the `wafermc` demo) moved into it as
> Figure 38.2 and Worked Example 38.1; 37.8 Access is now 37.6. New: 38.1 sources (Table 38.1; Selvaraja 2010's 2.6 nm
> across a 200 mm wafer and < 0.6 nm within a chip), 38.2 scales and correlation lengths (Figure 38.1, an illustrative
> model: Worked Example 38.1's bowl, σ 1.5 nm die to die, σ 0.5 nm within a die over 1 mm, 2 nm edge roughness over
> 50 nm), 38.3 sensitivities from femwell (`figsrc/ch38_sims.py`, Table 38.2: 500 nm strip 1.583e-3 / 3.714e-3 per
> nm, 1 µm strip 2.02e-4 / 3.43e-3, rib and SiN; sidewall angle = width at mid-height; grating coupler +2.0 nm per nm
> of film, −1.3 per nm of etch), 38.4 mismatch (MZI phase error √L from roughness, L·d from the within-die field, checked
> by Monte Carlo to ~2 %; ring pairs), 38.5 measuring, 38.6 design (Worked Example 38.3: a width-tolerant MZI). Three
> references added (selvaraja2010, xing2018, bogaerts2019layout); quizzes regenerated (126 questions).

Last updated: 18 November 2026 (layout pass over all 42 demos; numbers in Ch 22–34 checked). Repository scaffolded, full outline, **Part I (Ch 1–4) written**, 17 demos and
the 3D gallery working; pushed to `main` and live at https://www.kithminrw.com/silicon-photonics-lasers-tutorial/
(the user decided to keep the repository name; a rename to photonics-tutorial was considered and dropped).

## 1. The goal

An open, interactive tutorial website on silicon photonics and lasers (Jekyll + just-the-docs, Markdown
pages, no LaTeX book), with
**many interactive demos** and **open-PDK devices in 3D** (like skillsurf.org/art_of_aicd/devices-3d/),
crediting their designers. Use only material that is open source or already shared publicly; cite and
link everything else, never copy.

Topics the user asked for, and where they live: waveguide fundamentals on SOI (Part II), EM theory (Ch 2),
passive devices (Part III), active devices (Part V), fibre arrays (Ch 17), laser fundamentals and deep dive
(Part VI, Ch 22–27), SOAs and PDs (Ch 28, 21), Gaussian beams (Ch 3), fabrication (Ch 29), testing (Ch 31),
data analysis (Ch 32), platforms Si/SiN/BTO/InP/TFLN (Ch 4, plus platform sections in Ch 6, 19, 20, 27).

## 2. Where we stopped

| Item | State |
|---|---|
| Site (just-the-docs, "Wafer" theme: indigo + teal; dark mode; KaTeX; no logo) | builds cleanly |
| Home, preface, course map, references | written |
| Part I, Ch 1–4 | **written** (17 Nov 2026): full text, 5 figures (`figsrc/part1_figs.py` + `assets/figs/ch01_reflink.svg`), worked examples, reference-link targets (Table 1.3) |
| Part II, Ch 5–8 | **written** (18 Nov 2026): slab theory with exact TE/TM solver numbers (220 nm: TE0 2.848, TM0 2.053, TE1 cut-off 245 nm, 1/γ 101 nm, Γ 0.81, n_g 3.70/3.96); strips from **femwell** (`figsrc/femwell_modes.py`, `ch06_sweep.py`): 500 × 220 TE0 2.446 / n_g 4.18, TM0 1.771 / 3.74, 1310 TE0 2.712 / 4.16, rib 500/220/90 TE0 2.568 / 3.89, TE1 guided from ~450 nm; loss (scaling, FCA, BOX leakage 7 dB/100 nm TE vs 3.6 TM, TPA); bends (caustic γx_r: Si 2 µm ≈ SiN 20 µm), tapers, crossings; new demos eim, cutback, bend |
| Part III, Ch 9–14 | **written** (18 Nov 2026): supermodes from femwell (`figsrc/ch09_supermodes.py`): L_x 37.8 µm at 200 nm gap, ×2.4 per 100 nm, Δn ∝ λ^7.7, 3 dB coupler 16.4 µm + bends, drift 0.35 %/nm; dc and ring demos refitted to it; MMI (L_π 89.8 µm for 6 µm, σ = 1 for TE-like modes; corrected 18 Nov from 94.3 µm with σ = 0); MZI (cross-port ER formula, bar null when κ1²+κ2²=1); rings (Table 12.1: 10 µm ring, gaps 200/250/300 nm); Bragg (Λ 316.8 nm, κL, PDK κ up to 1.4e5 /m); WDM demux design for the reference link (R ≈ 7.2 µm, FSR 12.8 nm, Q_L ≈ 2400) |
| Part IV, Ch 15–17 | **written** (Nov 2026): grating couplers (Λ ≈ 607 nm averaged-index / ~630 nm full sim for 8°; BOX directionality period 0.54 µm, thin-sheet model 29–71 %, 62 % at 2 µm; uniform overlap ≤ 80 % at 1/α = 1.46 w₀; Table 15.1 budget; 1 dB BW ≈ 42 nm model, SiEPIC wiki 4.1 dB / 30.6 nm for an apodised SWG design); edge couplers from **femwell** inverse-taper sweep (`figsrc/ch16_taper.py` → `ch16_taper.json`, moments and overlaps on quadrature points; TE mode spreads below ~140 nm, TM below ~100 nm); fibre arrays, Gaussian tolerances (±2.35 µm GC, ±0.60 µm lensed), epoxy, PWB, CPO, SiEPIC DFT rules |
| Part V, Ch 18–21 | **written** (Nov 2026): femwell dn_eff/dT 2.0e-4 (strip, 74 pm/K) and 1.89e-4 (rib); heater cross-sections by **scikit-fem** (`figsrc/ch18_heater.py` → `ch18_heater.json`: TiN plain/trench/undercut P_pi 25.6/16.3/4.3 mW, 10–90 % 16/20/184 µs; doped 21.6/15.6/4.1 mW (corrected 3 Dec 2026, see below); undercut modelled as a continuous oxide membrane); PN depletion from femwell perturbation weights (`figsrc/ch19_pn.py` → `ch19_pn.json`; 5e17: VpiL 1.41 V·cm at 2 V, 13 dB/cm; 1e18: 1.09, 28); TFLN VpiL 2.6 V·cm push-pull (g 5 µm, Γ 0.5); Si TW MZM 3 mm: Vpi 4.7 V, ER 6.1 dB at 2 Vpp, IL 6.3 dB, 0.4 pJ/bit; ring modulator target (≥ 4 dB at 2 Vpp, ≤ 3 dB IL) needs ~50 pm/V and Q_L ≈ 8000 (24 GHz): tight; Ge PD 15×4 µm, 0.5 µm: 48 GHz; receiver −11.6 dBm at 1e-12 (ER 4 dB, 20 pA/√Hz), −14.7 dBm with KP4 |
| Part VI, Ch 22–28 | **written** (Nov 2026): levels/Einstein/Er example; bulk gain model `figsrc/ch23_gain.py` (N_tr 1.3e18, dg/dN 4.7e-16 cm², 725 /cm at 2.7e18; laser demo's log fit gives 3.2e18); FP laser (I_th 19 mA, 0.21 W/A/facet, T0 60 K, τ_d 0.9 ns at 40 mA); dynamics at 50 mA (f_r 4.7 GHz, f3dB 7.2 GHz, K 314 ps → 28 GHz, Henry linewidth 2.1 MHz at 6.5 mW, α = 4); Vernier 10/11 µm Si rings FSR_V 92 nm, gearing 11; III–V/Si supermodes by femwell `figsrc/ch27_hybrid.py` (fundamental: MQW 52 % → 14 %, Si 1 % → 78 % from 0.4 → 1.5 µm, equal near 0.85 µm; partner mode erratic, drawn as points); SOA 1 mm: 13 dB, 8.7 dBm at −3 dB, NF 6.5 dB |
| Part VII, Ch 29–32 | **written**: fab and variation (0.6/1.4 nm per nm); design flow and open PDKs; testing; analysis (Worked Example 32.1 uses illustrative fit numbers) |
| Part VIII, Ch 33–34 | **written**: reference link closed in Table 33.1 (−2.7 dBm received, 5.9 dB margin after 3.0 dB penalties, dispersion included, 3.65 pJ/bit vs 5 target); sensors by femwell `figsrc/ch34_sensor.py` (strip in water: S 54 nm/RIU TE, 206 TM), OPA, FMCW worked example |
| Appendices | A (formula sheet), B (materials, Sellmeier sources, thermal and laser-model constants), C (glossary) now **written**; D and E written earlier |
| Demos (`_includes/demos/`) | **42 built**: budget (Ch 1), polar, fresnel, packet (2), gaussian, fiber (3), platforms (4), slab (5), eim, cutback (6–7), bend (8), dc (9), mmi (10), mzi (11), ring (12), bragg (13), gc, gceff (15), taper (16), couple, align (17), heater, lock (18), pn (19), mzm, ringmod (20), pdbw, rx (21), levels (22), gainspec (23), laser (24), dyn (25), vernier (26), hybrid (27), soa (28), wafermc (29), circuit (30), testbench (31), ringfit (32), linkbudget (33), biosensor, opa (34) |
| 3D gallery (`devices-3d.md`) | 13 devices: SiEPIC EBeam ×6, CORNERSTONE ×4 (Si 220 rib, SiN 300), Luxtelligence TFLN ×3 |
| Appendices | D (open tools/PDKs/data) and E (reading + free simulations) written; A, B, C started |

Checks done: every demo loads without console errors; numbers checked by hand (slab n_eff 2.847 for
220 nm Si, TE1 cut-off 245–250 nm; Si/SiO₂ critical angle 24.4°; FP laser I_th 19 mA, 0.21 W/A per
facet; ring FSR 9.1 nm at R = 10 µm; Bragg peak R = tanh²κL). No horizontal scroll at 375 px; light
and dark themes both checked.

Layout check of all 42 demos, 18 Nov 2026, with `tools/demo_audit.js` (every slider at both ends, every mode
button) at window widths 375, 414, 700, 900 and 1280 px, plus a screenshot of every demo at 375 px: no script
errors, no horizontal scroll, no label cut off at a panel edge or overlapping another label or a panel tag, and
every panel tag on one line. The Vernier demo (Ch 26) used to throw on panels under 300 px (it reserved a fixed
300 px); it now sizes its drawing from the room it needs and has a compact layout under 520 px. At 320 px
(first-generation iPhone SE) a few labels still crowd: ringfit's two-ring sketch, the link margin bars,
gainspec's density axis. Left as they are (readable, but a label sits on a drawn shape at phone width): the MMI's
"upper/lower %" over the MMI body's corner, the photodiode's "intrinsic Ge" over a contact, the grating-coupler
efficiency side view's "grating 20 µm" over the teeth, and legends crossing curves in a few plots. Slider moves cost 2–17 ms (ringfit's χ² grid is the slowest, 34 ms at
worst); gainspec's Fermi table now takes 6 ms instead of 35 ms (substitution x = t², range −10 < η < 30;
readouts unchanged except 632 → 631 /cm at 2.5 × 10¹⁸, 300 K).

**Chapters 18–19 numerics corrected (3 Dec 2026).** Found while checking the Photonics Playground's heat and
carrier solvers against the book.

- **Ch 18 heaters (`figsrc/ch18_heater.py`).** The mesh grew to 3 µm a few micrometres from the waveguide, with
  linear elements, so G′ came out 0.3–6 % high. The step response used implicit Euler (first order), which left
  t63 and t90 2.6 % and 5 % high. Now: quadratic elements, 0.02 µm at the core and heater and nowhere larger than
  0.3 µm (G′ agrees with a mesh twice as fine to 0.01 %), and BDF2 time steps (agree with four times as many steps
  to 0.5 %). The JSON also stores the crosstalk profile at the waveguide's mid-height every 0.1 µm; the old profile,
  interpolated from the coarse map, read about 1 point low at 5 µm. dn_eff/dT unchanged (1.889e-4 /K).
  Table 18.1, old → new (TiN plain / trench / undercut; doped plain / trench / undercut):
  - G′ (W/m·K): 6.35 / 3.99 / 1.11; 5.40 / 3.81 / 1.05 → 6.24 / 3.98 / 1.05; 5.26 / 3.79 / 0.99
  - P_π (mW): 26.0 / 16.4 / 4.5; 22.1 / 15.6 / 4.3 → 25.6 / 16.3 / 4.3; 21.6 / 15.6 / 4.1
  - 10–90 % rise (µs): 17 / 21 / 180; 14 / 19 / 177 → 16 / 20 / 184; 13 / 18 / 181
  - P_π × rise (mW·µs): 450 / 350 / 810; 310 / 290 / 760 → 420 / 320 / 790; 290 / 270 / 730
  - Also: 0.158 → 0.160 K per mW/mm (WE 18.1); τ 7.7 → 7.5 µs (Fig 18.2); crosstalk of plain TiN 37 / 9 → 37 / 8 %
    at 5 / 10 µm, undercut 29 → 32 % at 10 µm (Section 18.5, Fig 18.4). Figures 18.2–18.4 redrawn.
- **Knock-on.** 2P_π 52 → 51 mW and tuning 0.26 → 0.27 nm/mW: WE 18.2, Ch 26 (ring 2: 8.32 nm per 51 mW), Ch 29
  (heater correction 1.2 → 1.1 mW), Ch 31 (99 % of dies: 61 → 59 mW per ring own channel, 27 → 26 mW nearest; means
  32 → 31 mW; 0.25 → 0.24 pJ/bit; tuning axis 10–77 → 9–75 mW; Figures 31.2 and 31.7 redrawn), and the constants in
  `figsrc/ch31_figs.py`, `ch29_figs.py` (unused there) and `ch20_rrm.py` (printout only). Undercut heater budget
  0.14 → 0.13 pJ/bit (WE 18.2, Ch 41). Lab 11 (`P_PI` 26 → 25.6): Vernier period 52 → 51 mW, ring tuning
  0.176 / 0.160 → 0.179 / 0.162 nm/mW, a hop every 5.23 → 5.15 mW, answers re-run, `assets/figs/lab11_expected.png`
  redrawn. Demos: heater (data and try-it), lock (0.27 nm/mW, τ 8 → 7.5 µs, 11.2 mW), demux (51.2 mW per FSR;
  70 °C: 44 / 178 mW own channel, 6.0–6.1 mW nearest). Quiz (`tools/make_quizzes.py` and `_data/quizzes.json`):
  4.5 mW / 180 µs → 4.3 mW / 184 µs.
- **Ch 19 PN weights (`figsrc/ch19_pn.py`).** The femwell weights were binned by element centroid, which scattered
  them by ±15 %. Now each element's weight is integrated exactly and split exactly at the junction and depletion
  edges. Checks run every time and are stored in the JSON: the weights reproduce femwell's own
  `calculate_pertubated_neff`, and a direct solve with the perturbed permittivity agrees to 0.01–0.02 % (the text
  said 0.2 %). Old → new: V_πL at 2 V 2.05 / 1.37 / 1.13 → 2.04 / 1.41 / 1.09 V·cm (2e17 / 5e17 / 1e18; Table 19.1,
  WE 19.1); Δn_eff 0 → 2 V at 5e17 1.13 → 1.10 × 10⁻⁴; V_π of 3 mm 4.6 → 4.7 V; 1e18 loss–efficiency 31 → 30 dB·V;
  Fig 19.3 caption 1.21 / 1.73 → 1.23 / 1.71 V·cm at 1 / 4 V (figure redrawn); Ch 20 WE 20.2 5.7 → 5.6 × 10⁻⁵ per
  volt (still 18 pm/V); injection ring 172 → 173 µA, 155 → 156 µW. Demos: pn (weights and try-it), Pockels (the
  silicon reference curve; "silicon's 1.37" → 1.41).
- **Open: book vs playground for the PN shifter.** V_πL (V·cm) at 0.5 / 1 / 2 / 3 / 4 V, book (depletion
  approximation) against playground (Poisson): 2e17 1.57 / 1.74 / 2.04 / 2.31 / 2.56 against 1.42 / 1.55 / 1.89 /
  2.20 / 2.47; 5e17 1.12 / 1.23 / 1.41 / 1.57 / 1.71 against 1.12 / 1.23 / 1.36 / 1.45 / 1.59; 1e18 0.88 / 0.96 /
  1.09 / 1.21 / 1.31 against 0.89 / 0.97 / 1.11 / 1.23 / 1.32. Within 2 % at 1e18 and at low bias for 5e17, but the
  book is 8–12 % higher at 2e17 below 2 V and 8 % higher at 5e17 at 3–4 V. The book's weights check out against
  femwell directly, so look at the playground's mode weights and its depletion edges first.
  **Resolved 6 Dec 2026: the playground's weights aliased.** `weightsOn()` in `pg-active.js` dropped each of the mode
  solver's sub-samples whole into the PN grid cell holding its centre. The rib mode's samples are 19.2 nm / 4 = 4.81 nm
  apart and the PN grid's cells 5 nm, so most cells got 96 % of their share and one cell in every 125 nm (at |x| ≈ 0.06
  and 0.19 µm) got 192 %. A depletion edge crossing such a cell made Δn_eff jump: 2e17 sweeps its edges over
  0.05–0.13 µm, 5e17 reaches 0.06 µm only above 2 V, and 1e18 stays inside 0.025–0.056 µm, which is the pattern above.
  Now `forEachSample()` (`pg-fde.js`) passes each sample's footprint (hx × hy) and `weightsOn()` shares it between the
  cells it overlaps; the contacts' share beyond the grid takes the rest. Playground after the fix: 2e17 1.53 / 1.70 /
  2.00 / 2.27 / 2.52; 5e17 1.09 / 1.20 / 1.39 / 1.55 / 1.69; 1e18 0.86 / 0.94 / 1.07 / 1.19 / 1.29, a steady 1.2–2.8 %
  below the book: Poisson's soft depletion edges against the depletion approximation's abrupt ones. The 5e17 loss at
  0 V moved 13.28 → 13.18 dB/cm (book 13); the capacitance does not use the weights; the heater's P_π (25.50 mW) and
  rise (16.2 µs) did not move, its temperature map being smooth. Two checks in `pg-checks.js` (Table 19.1 at 2 V,
  2e17 and 5e17) guard it.
- **Left as they are on purpose.** Ch 30 and `figsrc/ch30_figs.py` "P_π = 26 mW" (25.6 still rounds to 26); Table
  19.2's ranges; the 3D stack labels (16 / 26 mW); the wafer Monte-Carlo demo's 0.18 nm/mW (Ch 26's 9.15 nm FSR
  ring: 9.15 / 51.2 = 0.179); Lab 12's 20 mW. Figures 18.1, 18.5, 19.x junctions and 20.8 not redrawn: their
  content does not change, and redrawing only adds matplotlib-version noise to the SVGs.

## 3. Decisions made

- **Markdown site, no LaTeX book.** Site name "Open-Photonics" (not "Open-Photonics Tutorial"; changed at the user's request 2026-11-17). Personal project: no organisation branding.
- **Uppercase labels:** demo headers (`.bd-head`) and some box titles are CSS-uppercased, which turns `µ` into a capital Mu ("127 MM"). Wrap units there as `<span class="nc">µm</span>`.
- **Maths:** never put a bare `|` inside inline `$$...$$` (kramdown reads the line as a table); use `\lvert \rvert`.
  In raw-HTML figcaptions write `\(...\)` instead of `$$...$$`.
- **Two running examples:** (1) "your first chip", an openEBL-style passive 220 nm SOI chip at 1550 nm,
  which the labs lay out, submit and analyse; (2) "the reference link": 4 λ on the 400 GHz grid
  (1546.12–1555.75 nm), 4 × 50 Gb/s NRZ, 2 km SMF, BER < 1e-12, margin ≥ 3 dB, ≤ 5 pJ/bit (Table 1.3, draft).
  First-pass budget (Ex. 1.1): 10 dBm laser, 12.7 dB loss, −2.7 dBm received, 9.3 dB margin vs −12 dBm
  sensitivity. Dispersion: 34 ps/nm at 2 km is inside the ~40–60 ps/nm tolerance of chirp-free 50G NRZ (Ex. 2.5).
- **Demo models are deliberately simple** and say so in their captions when a number comes from an
  illustrative fit (directional-coupler Δn(g, λ) anchored to L_x ≈ 30 µm at 200 nm gap; grating coupler
  uses averaged slab indices, so its period comes out ~607 nm instead of the ~630 nm of real 70 nm-etch
  couplers; laser uses textbook InGaAsP parameters).
- **External simulations are linked, not embedded**: MIT VM-Lab / AIM Photonics Academy sims (from the
  ETOP 2023 handout), PhET, mustafa.sh tools.

- **Every device demo shows its 2D geometry** (user request, 17 Nov 2026): a top view or cross-section that
  redraws with the sliders, to scale where possible (say so when an axis is stretched), using the helpers
  `BD.wg`, `BD.sbend`, `BD.dim`, `BD.scalebar`, `BD.label` and `BD.GEO` colours in `assets/js/demos.js`.
  Done for slab, MMI, MZI, ring (slider is now the gap; κ² from the Ch 9 coupler model), coupler, Bragg,
  grating coupler, fibre, Vernier and Fabry–Pérot demos.
- **Demo layout rules** (18 Nov 2026). Panels as narrow as 298 px must work (a 360 px phone; also each of
  the two side-by-side panels just above the stacking width). So: a panel tag (`.bd-tag`) is one line of at most
  ~48 characters; a label near an edge measures itself and flips or slides inwards (see levels, opa, gainspec,
  hybrid); long names get a short form on narrow panels (testbench, linkbudget). Shared fixes in
  `assets/js/demos.js` and `demos.css`: `BD.frame` skips ticks outside the axis range and slides end tick labels
  inside the canvas; `BD.hline`/`BD.vline` draw nothing off the plot, and a `vline` label flips left near the
  right edge; `BD.vline(f, x, col, dash, label, dy)` moves a label down a row when two lines are close (Fresnel
  θc/θB, coupler); the default plot top `pad.t` is 30 (was 22), so the top tick label clears the panel tag;
  `.bd-row` stacks by the demo's own width (container query, 640 px), not the window's, so 800–960 px
  windows with the sidebar open no longer squeeze each panel to ~220 px; readout values do not break inside.
  Watch for name clashes when adding a `var` inside a demo's `draw()`: a `var` is visible in the whole function,
  so reusing an existing name (`cross` and `lx` in the coupler demo) silently breaks the demo.
- **Labs layout** (18 Nov 2026): each lab is a page in `labs/` (`parent: Hands-On Labs`, permalink `/labs/lab-NN/`,
  title "Lab N. …") beside its script; `labs/` is now part of the build (only `labs/*.png` excluded), so the
  scripts download from the site, and `_config.yml` gives the lab pages the default layout. Checkpoints use the
  `tbox-specnote` box; answers sit in `<details markdown="1">`.
- **Hands-On Labs is its own section** (`labs.md`, nav after Part X and before the 3D gallery), not a chapter.
  Current parts: VI Lasers and Amplifiers (Ch 22–28), VII Heat, Stress and Reliability (Ch 29–30), VIII Design,
  Simulation and Layout (Ch 31–36), IX Fabrication, Testing and Data Analysis (Ch 37–39), X Systems and Applications
  (Ch 41–42). The reference link closes in **Ch 41**.

## 4. Sources and what may be used

| Source | Use |
|---|---|
| Chrostowski & Hochberg, *Silicon Photonics Design* (Cambridge) | cite only; organisation guide |
| UBCx Phot1x edX course, AIM Photonics Academy courses | cite/link only |
| SiEPIC EBeam PDK, ubcpdk, cspdk, gvtt, Luxtelligence lxt_pdk_gf | **MIT**: 3D models and layouts may be shown, with credit |
| openEBL repos, UBC ELEC 413 repos (SiEPIC GitHub) | **MIT**: designs and measurement data usable for Ch 32 / labs |
| IEEE 11030682 = Hammood, Shekhar, Chrostowski, "SiEPIC openEBL", ETOP 2025 | cite |
| MIT VM-Lab simulations (ETOP 2023 handout) | link only |
| Lecture slides and handouts that are not openly licensed | topic coverage only; not reproduced |
| OpenLight PASIC PDK | not public: describe only from public press/website; no 3D |

## 5. Next steps

**Stopped here on 18 Nov 2026 at the user's request, after writing Parts VI–VIII and appendices A–C.** What remains:

1. **Numbers in Chapters 22–34: checked 18 Nov 2026** (every calculated value recomputed in Python, demos ported
   and compared at their defaults; ~280 numbers). Fixed: Ch 23 peak-wavelength range (1480→1357 nm) and the
   absorption reference point; Ch 24 facet reflectivity (0.30 at n = 3.4); the laser demo now gives the threshold
   itself T₀ = 60 K (transparency density scaled with 143 K; it used to give an effective ~25 K); Ch 25 linewidth
   formula uses the modal gain Γg_th; Ch 26 Vernier FSR 91 nm and the demo's "supermodes compete" caption now
   tests the gain at the next coincidence; Ch 27 self-heating 10.4 K / 19 %, "MQW region" not "wells"; Ch 28 P_sat's
   A, n_sp = 2, margin before/after penalties; Ch 29 and the wafer demo: the reddest die sets the offset, the bluest
   needs the most heater power (the demo now marks the bluest die); Ch 31 test bench: 250 nm-gap ring of Table 12.1
   and 1 pm steps in the zoom (measured extinction 11.1 dB, true 10.9); Ch 30 circuit demo: -1 dB width
   interpolated (1.73 nm); Ch 32 mirror "losses" 8.6/3.6/1.5 dB/cm; Ch 33 adds the 0.5 dB dispersion penalty that
   Example 2.5 promises (margin 5.9 dB; −4 dB couplers 3.9 dB; laser cut 2.9 dB saves 0.65 pJ/bit), says which
   Table 33.1 values are Chapter 1 estimates or allowances, and calls the 0.5 dB crosstalk penalty generous
   (estimate ≈ 0.1 dB); Ch 34 beam width 0.886 λ/(Nd), N output phase shifters in an MZI mesh, oxide to 3.5 µm,
   both LODs; Ch 15 link label to Ch 25. Untouched on purpose: values that are illustrative choices.
2. **Labs** (`labs.md`): **Lab 1 written** (18 Nov 2026): `labs/lab01_slab.md` + `labs/lab01_slab.py`, NumPy only,
   reproduces the Ch 5–6 numbers (2.8478 / 2.0533, 101 nm, Γ 0.810, 245.1 nm, n_g 3.70 / 3.96; EIM 2.491 against
   femwell 2.446) and draws `assets/figs/lab01_expected.png`. Write the other eleven the same way: a page with
   checkpoints, exercises and answers, beside a script that prints each checkpoint next to the chapter's value.
   Next easiest without new installs: Labs 5 (Bragg transfer matrices), 10 (rate equations), 11 (Vernier) and
   12 (link budget), all NumPy. Lab 9 needs openEBL measurement data from the SiEPIC GitHub (MIT): ask the user
   before downloading it. Labs 2–4 and 6 need femwell, SAX and MEEP, which are not installed on this machine.
3. Optional extras: a Pockels demo for Ch 19; a 2D MEEP FDTD check of the grating coupler (Ch 15); a self-heating
   option in the laser demo (Ch 27 text covers it with a worked example).
4. 3D gallery: add VTT once etch depths can be sourced publicly (gvtt has no layer stack); add SiEPIC Bragg gratings,
   contra-DCs, Shuksan laser cells; check the CORNERSTONE "laser_full" cells.
5. Hosting: the user's personal GitHub Pages, https://www.kithminrw.com/silicon-photonics-lasers-tutorial/
   (a personal project: no organisation name, logo or links). Pushing to `main` deploys.

## 6. Environment notes

- Preview: a `photonics-jekyll` entry in the session-root `.claude/launch.json` (Docker `ruby:3.3`,
  port 4002, gems in a named Docker volume). An arm64 container adds `aarch64-linux` to
  `Gemfile.lock`; revert that line before committing. On an x86_64 machine `Gemfile.lock` stays unchanged.
  Docker must be running; the repository is mounted at `/srv/jekyll`, `--force_polling` makes regeneration
  notice edits; the site is at http://localhost:4002/silicon-photonics-lasers-tutorial/.
- Python: `.venv` (Python 3.12: gdsfactory 9.51, ubcpdk, cspdk, trimesh) and `.venv-lxt` (Luxtelligence PDK,
  installed editable from `../.photonics-src/lxt_pdk_gf`, next to this repository). Both gitignored.
- Outline pages were generated once by a throw-away script; edit the Markdown directly from now on.
