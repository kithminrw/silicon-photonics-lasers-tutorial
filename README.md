# Open-Photonics: Silicon Photonics and Lasers, from Waveguides to Tested Chips

An open, interactive tutorial on integrated photonics. It starts from Maxwell's equations and builds up
to waveguides, passive devices, fibre coupling, modulators and detectors, semiconductor lasers and lasers
on silicon, and the fabrication, testing and data analysis that turn a layout into a working chip,
across the **Si, SiN, thin-film LiNbO₃ (TFLN), BaTiO₃ (BTO) and InP** platforms.

**Read it online:** <https://www.kithminrw.com/silicon-photonics-lasers-tutorial/>

> **Status: version 1.3 (December 2026), complete.** 48 chapters in ten parts, 74 interactive demos, 19 labs, a quiz at
> the end of every chapter, seven appendices and 44 explorable 3D models. Corrections are very welcome (see [Contributing](#contributing)).

## What makes it different

- **Interactive demos in every chapter.** Small physical models that run in the browser with no
  installation: change a slider and watch the light. There are seventy-four, including a slab-waveguide
  mode solver, a full-vectorial 2D mode solver, sidewall roughness loss, taper adiabaticity, exact fibre LP modes, Fresnel reflection and evanescent fields, Gaussian-beam coupling,
  directional couplers, MMI self-imaging, Mach–Zehnder interferometers, ring resonators, Bragg gratings by
  transfer matrix, a four-ring demultiplexer, grating-coupler phase matching and efficiency budget, an inverse-taper edge coupler from
  femwell modes, Gaussian alignment tolerances, a fibre-array alignment game, heater cross-sections
  with computed temperature maps, ring locking, a Pockels phase shifter, a PN depletion phase shifter, MZM eye diagrams, a ring
  modulator, photodiode bandwidth, receiver sensitivity, level systems, semiconductor gain spectra, laser
  dynamics and linewidth, III–V/Si supermodes, an SOA, a wafer-map Monte Carlo, a circuit simulator, a virtual
  test bench, ring fitting, the full link budget, a biosensor, an optical phased array, optical switch fabrics, an FMCW LiDAR, the joint between a photonic and an electronic chip, a laser rate-equation
  simulator, a Vernier tunable laser, a STOP analysis of a laser package, the analysis of a life test with survivors and a 2D FDTD simulation that runs in the browser. All of them are listed on the
  [demos page](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/demos/).
- **A photonics playground.** The [Photonics Playground](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/playground/)
  is a full-screen 2D FDTD solver that runs on the graphics card through WebGPU (or on the CPU): bends, directional
  couplers, rings, MMIs, Y-branches, crossings, Bragg gratings, tapers, slot and subwavelength-grating waveguides, a
  photonic-crystal nanobeam cavity (Q ≈ 670 at 1551 nm) and scenes of your own written as JSON, with a
  one-way mode source, port monitors that split the power into the guide's modes, a whole spectrum from one pulse,
  and the set-up shared as a link. It reproduces converged MEEP results for a 90° bend to 0.1 %. Real layer stacks
  (SOI strip and rib, SiN, thin-film LiNbO₃) set the 2D indices and their dispersion; parameter sweeps; the 3D
  cross-section solved by femwell running in Python in the browser; and a Python tab that scripts it all (the
  FDTD, femwell, the active devices and the circuits: `pg.active('pd')` then `pg.photodiode(r, L)` sweeps a
  detector's length against its bandwidth). It works on a phone: pinch to zoom the pictures. GDS
  layouts import straight into a scene (a SiEPIC Y-branch splits 48 % / 48 %), and any scene exports as a MEEP, beamz
  or Tidy3D script or opens in a Colab notebook (`notebooks/`). A 3D tab runs the same device in a full-vector 3D
  FDTD on the layer stack (a 1.4-million-cell bend in under a minute on a laptop GPU), with a normalization run so
  that transmission and reflection are exact fractions, shows the device and its field as a 3D scene you can turn and
  zoom, and sets the result beside the 2D model's. A layout editor draws and reshapes devices with the mouse; an
  inverse-design tab shapes a region by the adjoint method (a 2 × 2 µm bend to 93 %, a TE0-to-TE1 converter to 98 %,
  a 1310/1550 nm splitter to 94 % in under a minute on the GPU; from the side, the teeth of a shallow-etched grating
  coupler, −2.2 dB into the fibre against the uniform grating's −2.7 dB) and exports GDS; and a circuits tab wires compact
  models, or the FDTD device's measured S-matrix, into rings, Mach–Zehnders and lattice filters (with MMIs, crossings,
  ring and add-drop blocks, contra-directional couplers, an AWG, edge couplers, attenuators, taps, isolators, tunable
  Mach–Zehnder meshes, a polarisation splitter-rotator, a GeSi EAM, an SOA, CW lasers, a 90° hybrid and balanced
  photodiodes: a QPSK or 16-QAM coherent link shows its constellation; examples show an isolator keeping a reflection
  out of a laser, an SOA rippling between two reflections and patterning a 10 Gb/s signal, a polarisation-diverse
  ring filter, crosstalk adding up over ten crossings and a second-order coupled-ring filter), reads each output's
  fringes or resonance (FSR, extinction, width and loaded Q, Table 13.1's ring to 1 %), shows the group delay, and
  sweeps any number of any part into a map of the spectrum. An active-devices
  tab solves a waveguide cross-section with a heater (heat equation, steady and in time), a PN junction (Poisson's
  equation and Soref–Bennett) or Pockels electrodes on thin-film LiNbO₃, weighted by a full-vector mode solver
  (femwell's 500 × 220 nm strip to 0.02 %), or a germanium photodiode on the waveguide (its mode's absorption, then its
  responsivity, capacitance and bandwidth, as in Chapter 22), and turns it into a circuit part: drag heaters, PN and Pockels phase
  shifters, gain sections and mirrors from a palette, tune them with sliders, run a modulator's eye diagram in the
  time domain, or build a laser (Fabry–Pérot, or a reflective SOA butt-coupled to a Bragg or Vernier-ring external
  cavity, its die drawn against the edge coupler in the layout) and get its lasing mode,
  threshold, L–I curve and side-mode suppression from the rate equations of Chapter 25, with its modulation response,
  RIN, linewidth and chirp from Chapter 26. Add fibre and a photodiode to make a link and read its BER, sensitivity
  and margin (the reference lane of Chapter 42 and a directly modulated laser over 25 km are presets), and run the
  circuit over hundreds of dies with Chapter 32's process spread for its yield.
- **Real devices in 3D.** Devices from open process design kits (SiEPIC EBeam, CORNERSTONE, Luxtelligence
  TFLN) extruded from their layouts with their PDK layer stacks, which you can rotate, slice by layer
  and stretch vertically, with credit to the people who designed them. Generic concept models of the
  devices themselves (waveguides, couplers, rings, gratings, couplers to fibre, phase shifters, modulators,
  photodiodes, lasers and SOAs, among them a quantum-dot DFB laser, a reflective SOA and four germanium photodiodes)
  close the device chapters, in the same explorable viewer; zoom in on a laser facet to find its quantum wells.
- **One design–fabrication–test thread.** A first passive chip in 220 nm SOI, of the kind made in the
  SiEPIC openEBL runs, is laid out, submitted and analysed with free tools; a four-wavelength reference
  link (4 × 50 Gb/s over 2 km) ties the active devices and lasers together.
- **From the device to its life.** Self-heating, stress and a STOP analysis of a laser package, then laser
  reliability: failure physics, life tests with survivors, failure analysis, the rest of the PIC and a
  transceiver's failure-rate budget.
- **Worked examples, labs and quizzes.** Every chapter works its numbers through, ends with three quiz
  questions, and points to labs that run with free Python tools.
- **Open material only.** Built from open-source PDKs and tools, open-access papers and public datasets.
  Textbooks, courses and papers that are not open are cited and linked, never copied.

## Contents

| Part | Chapters | State |
|---|---|---|
| Preface and tutorial outline | audience, reading paths, the whole outline on one page | written |
| I. Foundations | 1 Why integrated photonics · 2 Electromagnetic theory · 3 Gaussian beams and fibres · 4 Materials and platforms | **written** |
| II. Waveguides | 5 Slab waveguide · 6 Channel waveguides · 7 Loss, dispersion, nonlinearity · 8 Bends, tapers, transitions | **written** |
| III. Passive devices | 9 Couplers · 10 Y-branches and MMIs · 11 MZIs · 12 S-parameters · 13 Rings · 14 Bragg gratings · 15 WDM and polarisation | **written** |
| IV. Coupling and packaging | 16 Grating couplers · 17 Edge couplers · 18 Fibre arrays and packaging | **written** |
| V. Active devices | 19 Thermo-optic tuning · 20 Electro-optic effects · 21 Modulators · 22 Photodetectors | **written** |
| VI. Lasers and amplifiers | 23 Absorption, emission, gain · 24 Semiconductor gain · 25 Fabry–Pérot laser · 26 Dynamics and noise · 27 Tunable lasers · 28 Lasers on silicon · 29 SOAs | **written** |
| VII. Heat, stress and reliability | 30 Self-heating, stress and STOP analysis · 31 Laser reliability | **written** |
| VIII. Design, simulation, layout | 32 Design principles and workflows · 33 Design flow and open PDKs · 34 How simulators work · 35 Simulation tools in practice · 36 KLayout and GDSII · 37 Verification and tape-out | **written** |
| IX. Fabrication, testing, data | 38 Fabrication · 39 Fabrication variation · 40 Testing · 41 Data analysis | **written** |
| X. Systems | 42 Links and transceivers · 43 Sensing, LiDAR, quantum, computing · 44 Nonlinear photonics · 45 Quantum photonics · 46 Optical switching · 47 Beam steering and LiDAR · 48 Electronics and co-packaging | **written** |
| Hands-on labs | 19 labs: simulate, make (openEBL), lasers and links, Fabry–Pérot fringes, coupling, laser heating, ring-modulator drive, SOAs, a STOP analysis, a life test | **written** |
| PDK devices in 3D | 15 devices from three open PDKs | **complete** |
| Device concepts in 3D | 29 generic models at the ends of the device chapters and in Sections 25.9 and 38.4 | **complete** |
| Appendices | A formulas · B materials · C glossary · D open tools, PDKs, data · E reading and free simulations · F symbols · G maths primer | **complete** |

## Run it locally

The site is plain Markdown built with [Jekyll](https://jekyllrb.com) and the
[just-the-docs](https://just-the-docs.com) theme. With Ruby 3.1 or newer:

```bash
bundle install
bundle exec jekyll serve
```

Or with Docker, without installing Ruby:

```bash
docker run --rm -p 4000:4000 -v "$PWD":/site -w /site ruby:3.3 bash -c "bundle install && bundle exec jekyll serve --host 0.0.0.0"
```

Then open <http://localhost:4000/silicon-photonics-lasers-tutorial/>. (An arm64 container may add an
`aarch64-linux` platform to `Gemfile.lock`; leave that change out of commits.)

## Repository layout

```
index.md, preface.md, outline.md      home page, preface, the whole outline on one page
chapters/NN_name.md                   one page per chapter
parts/part-N.md                       one page per part
appendices/                           appendices A–G
labs.md, labs/                        the hands-on labs: one page and one script each; Labs 2, 6, 7 and 8 also have a
                                      *_playground.py version that swaps a tool with no browser build (gmsh, MEEP,
                                      gdsfactory and KLayout), so that all nineteen run in the playground
demos.md                              every demo, linked to its chapter (written by tools/make_demos_page.py)
devices-3d.md                         the 3D gallery (reads _data/devices3d.json)
references.md, _data/references.yml   the reference list; a citation's number is its position in the file
_includes/demos/*.html                the interactive demos (plain JavaScript, no dependencies)
playground/index.html                 the Photonics Playground: a full-screen page with its own layout
assets/playground/                    its code: pg-core.js (2D FDTD, dispersion, modes, monitors, CPU engine), pg-gpu.js
                                      (WebGPU engine), pg-3d.js / pg-3d-gpu.js / pg-3dtab.js / pg-3dview.js (the 3D FDTD,
                                      its WebGPU engine, its tab and the three.js view), pg-3drun.js and run3d.html (a 3D
                                      run in a browser with no window, from a terminal), pg-materials.js (Sellmeier library,
                                      slab solver, layer stacks), pg-presets.js (the devices), pg-editor.js (layout editor),
                                      pg-inverse.js / pg-invtab.js (adjoint inverse design), pg-circuit.js / pg-circtab.js
                                      (circuits, eye diagrams, lasers, links, yield; pg-yield.js and pg-yield-worker.js run
                                      the dies off the main thread), pg-layout.js / pg-laytab.js / pg-layedit.js (netlist to
                                      routed layout, DRC and LVS, their tab and its layout editor), pg-fde.js (mode solver), pg-active.js /
                                      pg-active-worker.js / pg-acttab.js (heat, carrier, Pockels and photodiode cross-sections and their
                                      tab), pg-headless.js, pg-sweep.js, pg-chart.js, pg-py.js and pg-py-worker.js
                                      (Pyodide + femwell; pg-labs.js lists the Hands-On Labs that run there), pg-gc.js (a grating coupler's
                                      fibre coupling from its side-view run), pg-checks.js (the self-check page,
                                      playground/checks/), pg-tour.js (the first-visit tour), pg-gds.js
                                      (GDSII import and export), pg-export.js, pg-app.js (the
                                      page), playground.css
assets/playground/export/             Python converters from a playground scene to MEEP, beamz and Tidy3D
notebooks/                            Colab notebooks that run a playground scene in MEEP, beamz or Tidy3D
assets/js/demos.js                    shared plotting and slider helpers for the demos
assets/figs/                          figures (SVG)
assets/models/*.glb                   3D models: open-PDK devices and the generic concept models
_data/stacks3d.json                   legends and captions of the concept models (written by the exporters)
_data/quizzes.json                    the end-of-chapter quizzes (written by tools/make_quizzes.py)
figsrc/                               Python scripts that draw the figures (style: figstyle.py)
figsrc/bench/                         Section 35.7's benchmark: the layouts, the paper's numbers, every solver's results,
                                      the playground harness and the Tidy3D runner (ch34_bench_*.py collect and draw them)
tools/export_3d.py                    exports PDK devices to glTF with gdsfactory
tools/export_stacks.py, export_devices.py   generic device and layer-stack models (numpy, trimesh, shapely)
tools/a11y_audit.py                   static accessibility check of the built site
tools/linkcheck.py                    internal link and anchor check of the built site
redirects/                            old chapter addresses that point to the new ones
HANDOFF.md                            working notes: conventions, sources and the history of the build
_config.yml, _sass/, _includes/       site settings, "Wafer" colour theme, dark mode, KaTeX maths
.github/workflows/pages.yml           builds and deploys the site on every push to main
```

## Contributing

Spotted a mistake, a broken demo or a missing credit? Please
[open an issue](https://github.com/kithminrw/silicon-photonics-lasers-tutorial/issues) or a pull request.

When writing a page:

- **Maths** goes in `$$...$$` (KaTeX). Inside inline maths, write `\lvert x \rvert` rather than `|x|`:
  a bare `|` makes the Markdown parser read the line as a table. Inside raw-HTML figure captions, write
  `\(...\)` instead of `$$...$$`, which the parser leaves untouched there.
- **Boxes** use `<div class="tbox tbox-TYPE" markdown="1">` with a `<div class="tbox-title">` line;
  types are `keyeq`, `example`, `insight`, `pitfall`, `tryit`, `derivation`, `specnote`, `objectives`, `takeaways`.
- **Links** between pages use `{% link chapters/06_soi.md %}`, so a broken link fails the build.
- **Citations** use `{% include cite.html keys="key1,key2" %}`; add new references at the end of
  `_data/references.yml` so existing numbers stay the same.
- **Every device demo shows its geometry**: a top view or cross-section that redraws as the sliders move,
  to scale where possible (label any stretched axis), drawn with `BD.wg`, `BD.sbend`, `BD.dim` and `BD.scalebar`.
- **Demos** are self-contained `_includes/demos/NAME.html` files that use the helpers in
  `assets/js/demos.js` (`BD.bind` for sliders, `BD.seg` for buttons, `BD.frame` and `BD.line` for plots,
  `BD.observe` to redraw on resize). Keep the models simple, and say in the caption when a number comes
  from an illustrative fit rather than a solver.
- **Sources:** cite and link; do not copy text or figures from books, courses or papers. Use only
  openly licensed PDKs, code and data, and credit their authors.

### Regenerating figures and 3D models

```bash
python3.12 -m venv .venv && .venv/bin/pip install numpy matplotlib gdsfactory ubcpdk cspdk trimesh
.venv/bin/python figsrc/part1_figs.py            # Part I figures -> assets/figs/
.venv/bin/python tools/export_3d.py              # SiEPIC EBeam and CORNERSTONE models -> assets/models/
python3 -I tools/export_stacks.py                # generic laser, SOA, VCSEL, silicon-chip and photodiode stacks (numpy, trimesh, shapely)
python3 -I tools/export_devices.py               # generic passive and active device models for the chapters' "In 3D" sections
python3 -I tools/make_quizzes.py                 # end-of-chapter quizzes -> _data/quizzes.json
python3 -I tools/make_demos_page.py              # the demos page -> demos.md
python3 -I tools/a11y_audit.py _site             # after a build: accessibility check of every page
python3 -I tools/linkcheck.py _site              # ... and every internal link and #anchor
python3 -I figsrc/ch34_bench_collect.py          # Section 35.7: gather figsrc/bench/*/ into results.json (needs NumPy, SciPy)
python3 -I figsrc/ch34_bench_figs.py             # ... and draw Figure 35.9
```

Each figure script prints the numbers its figure and caption use. A few solves need SciPy (the facet
cross-section modes and the laser heat model of Chapter 30, `figsrc/ch29_thermal.py`); the rest need only
NumPy and Matplotlib 3.11 or newer (older versions write an SVG font declaration that browsers draw in Times).

The Luxtelligence TFLN models need that PDK in its own environment, because it pins its own gdsfactory
version: clone [Luxtelligence/lxt_pdk_gf](https://github.com/Luxtelligence/lxt_pdk_gf), install it with
`pip install -e .` into `.venv-lxt`, and run `.venv-lxt/bin/python tools/export_3d.py --pdk lxt`.

## Credits

The tutorial's organisation draws on the open teaching material of the field, in particular
L. Chrostowski and M. Hochberg's *Silicon Photonics Design* (Cambridge University Press) and the UBCx
edX course built around it, the SiEPIC openEBL design–fabrication–test program, the MIT Virtual
Manufacturing Lab simulations, and the open PDKs and tools of the SiEPIC and gdsfactory communities. These are cited and linked, not reproduced; the full list is on the
[References](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/references/) page.

The 3D models are derived from:

- [SiEPIC EBeam PDK](https://github.com/SiEPIC/SiEPIC_EBeam_PDK) (MIT), via [ubcpdk](https://github.com/gdsfactory/ubc) (MIT);
- [CORNERSTONE PDK for gdsfactory](https://github.com/gdsfactory/cspdk) (MIT);
- [Luxtelligence LNOI400 PDK](https://github.com/Luxtelligence/lxt_pdk_gf) (MIT).

Each device keeps its licence, and its designers and papers are named on the 3D page.

## AI assistance

This tutorial was written with the help of AI tools, and its numbers were recomputed and checked, but it may
still contain mistakes. Please report any you find through an issue.

## Licence

Text, figures and pages: [CC BY 4.0](LICENSE). Code (demos, scripts, site configuration):
[MIT](LICENSE-CODE). Neither covers the works the tutorial cites or the third-party PDK devices in
`assets/models/`, which keep their own licences.
