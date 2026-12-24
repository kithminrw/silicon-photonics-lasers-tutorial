---
title: Tutorial Outline
layout: default
nav_order: 2
permalink: /outline/
---

# Tutorial Outline

The whole tutorial on one page: every part, chapter and section, and the interactive demos (also listed on their own on the [demos page]({% link demos.md %})).
{: .chapterlead }

## Part I · Foundations

Light as an electromagnetic wave, the Gaussian beams and fibres that carry it to a chip, and the materials (silicon, silicon nitride, lithium niobate, barium titanate, indium phosphide) that photonic chips are made of.

### [1. Why Integrated Photonics?]({% link chapters/01_why.md %})

*When does light beat copper, and what does a photonic chip need to do it?*

1.1 Light versus charge · 1.2 Applications · 1.3 Why silicon, and why not only silicon · 1.4 Anatomy of a photonic integrated circuit · 1.5 Optical power and decibels · 1.6 The two running examples · 1.7 How to use this tutorial

Demos: Power budget

### [2. Electromagnetic Theory for Photonics]({% link chapters/02_em.md %})

*What does light do at an interface, and how does that lead to confinement?*

2.1 Maxwell's equations in matter · 2.2 The wave equation and plane waves · 2.3 Refractive index, absorption and dispersion · 2.4 Polarisation and power · 2.5 Reflection and refraction · 2.6 Total internal reflection and evanescent waves · 2.7 Phase velocity, group velocity and group index

Demos: Polarisation ellipse · Snell, Fresnel and total internal reflection · Wave packet

### [3. Gaussian Beams and Optical Fibres]({% link chapters/03_gaussian.md %})

*How much light gets from one Gaussian mode into another?*

3.1 The paraxial wave equation · 3.2 The Gaussian beam · 3.3 Beam transformation with q and ABCD · 3.4 Beam phase and the Gerchberg–Saxton algorithm · 3.5 Optical fibres · 3.6 Mode overlap and coupling efficiency · 3.7 Gaussian beams in photonic chips · 3.8 Step-index fibre modes in detail

Demos: Gaussian beam and lens · Shaping a beam with phase · Fibre modes · LP modes of a step-index fibre

### [4. Materials and Platforms: Si, SiN, TFLN, BTO and InP]({% link chapters/04_platforms.md %})

*Which platform for which job?*

4.1 What a platform must provide · 4.2 The materials · 4.3 Silicon-on-insulator · 4.4 Silicon nitride · 4.5 Thin-film lithium niobate · 4.6 Barium titanate · 4.7 Indium phosphide and other III–Vs · 4.8 Choosing and combining platforms

Demos: Platform comparator

## Part II · Waveguides

How a strip of high-index material guides light: slab and channel waveguides on SOI and other platforms, the losses that limit them, and the bends, tapers and transitions that route light around a chip.

### [5. The Slab Waveguide]({% link chapters/05_slab.md %})

*What sets the number of guided modes and their effective index?*

5.1 The ray picture and transverse resonance · 5.2 TE and TM modes · 5.3 Effective index and normalised parameters · 5.4 Cut-off and the single-mode condition · 5.5 Confinement and the evanescent field · 5.6 Group index of a slab mode · 5.7 What a mode is

Demos: Slab-waveguide mode solver · Launching light into a multimode guide

### [6. Channel Waveguides on SOI and Beyond]({% link chapters/06_soi.md %})

*Which width and etch depth give single-mode, low-loss, compact routing?*

6.1 Geometries · 6.2 The effective-index method · 6.3 Numerical mode solvers · 6.4 Effective and group index of SOI waveguides · 6.5 Single-mode conditions and polarisation · 6.6 Other platforms · 6.7 Sensitivity to fabrication

Demos: Effective-index explorer · Full-vectorial 2D mode solver · TE and TM modes: crossing or mixing

### [7. Loss, Dispersion and Nonlinearity]({% link chapters/07_loss.md %})

*What limits a waveguide's propagation loss, and how do you measure it?*

7.1 Loss mechanisms and units · 7.2 Sidewall-roughness scattering · 7.3 Absorption · 7.4 Substrate leakage · 7.5 Dispersion · 7.6 Nonlinear effects · 7.7 Measuring loss · 7.8 Nonlinear devices: frequency conversion and microcombs

Demos: Sidewall-roughness scattering · Dispersion of a strip waveguide · Cutback simulator

### [8. Bends, Tapers and Transitions]({% link chapters/08_bends.md %})

*How tight can a bend be, and how short a taper?*

8.1 Radiation loss in bends · 8.2 Mode mismatch at straight–bend junctions · 8.3 Tapers and adiabaticity · 8.4 Overlap integrals and butt coupling · 8.5 Waveguide crossings · 8.6 Transitions between layers and modes

Demos: Circular and Euler bends · Taper adiabaticity

## Part III · Passive Devices

The building blocks that split, combine, filter and route light without power: directional couplers, Y-branches and MMIs, Mach–Zehnder interferometers, ring resonators, Bragg gratings, and WDM and polarisation devices.

### [9. Coupled-Mode Theory and Directional Couplers]({% link chapters/09_couplers.md %})

*Which length and gap give a 50/50 split, and how robust is it?*

9.1 Coupled-mode equations · 9.2 Supermodes · 9.3 The directional coupler · 9.4 Wavelength, polarisation and fabrication sensitivity · 9.5 Broadband and adiabatic couplers · 9.6 The 2 × 2 scattering matrix

Demos: Directional coupler

### [10. Y-Branches and Multimode Interference Couplers]({% link chapters/10_mmi.md %})

*Y-branch or MMI, and how long must the MMI be?*

10.1 Y-branches · 10.2 Mode excitation at an abrupt junction · 10.3 Self-imaging in a multimode waveguide · 10.4 MMI design · 10.5 Comparing splitters

Demos: MMI self-imaging

### [11. Mach–Zehnder Interferometers]({% link chapters/11_mzi.md %})

*How does the arm-length difference set the spectrum?*

11.1 Interference and optical phase · 11.2 The MZI transfer function · 11.3 Unbalanced MZIs · 11.4 Tuning and switching · 11.5 Cascaded and lattice filters · 11.6 MZIs as test structures

Demos: Mach–Zehnder interferometer

### [12. S-Parameters and Network Analysis]({% link chapters/12_sparams.md %})

*The reference link's power budget closes, but how much of the laser's light comes back to it, what do the chain's reflections do to the transmission, and does the link need an isolator?*

12.1 Scattering parameters · 12.2 Reciprocity and losslessness · 12.3 Cascading two-ports · 12.4 A transmitter-to-receiver chain · 12.5 S-parameters on the RF side

Demos: S-parameters of a link

### [13. Ring Resonators]({% link chapters/13_rings.md %})

*How do coupling and loss shape a ring's resonance?*

13.1 Resonance condition · 13.2 The all-pass ring · 13.3 The add-drop ring · 13.4 Quality factor and finesse · 13.5 Extracting parameters from measurements · 13.6 Non-idealities · 13.7 Applications

Demos: Ring resonator

### [14. Bragg Gratings and Photonic Crystals]({% link chapters/14_bragg.md %})

*How long and how strong must a grating be for a given reflectivity and bandwidth?*

14.1 Periodic waveguides and the Bragg condition · 14.2 Coupled-mode theory of gratings · 14.3 The transfer-matrix method · 14.4 Apodisation and chirp · 14.5 The Fabry–Pérot cavity · 14.6 Phase-shifted gratings · 14.7 Contra-directional couplers and SWG metamaterials · 14.8 Photonic crystals

Demos: Bragg grating · Fabry–Pérot cavity · Bands of a periodic waveguide

### [15. WDM Filters and Polarisation Management]({% link chapters/15_wdm.md %})

*How do you separate four wavelengths with low crosstalk?*

15.1 WDM grids and requirements · 15.2 Ring and MZI-lattice multiplexers · 15.3 Arrayed-waveguide and echelle gratings · 15.4 Crosstalk, flat-top responses and tuning · 15.5 Polarisation splitters and rotators · 15.6 Polarisation diversity · 15.7 Mode-division multiplexing

Demos: Four-ring demultiplexer

## Part IV · Coupling and Packaging

Getting light on and off the chip: grating couplers, edge couplers, fibre arrays, photonic wire bonds and the packaging that turns a die into a product.

### [16. Grating Couplers]({% link chapters/16_gc.md %})

*Which period and angle couple 1550 nm TE light into a fibre tilted at 8°, and how much of the light can you expect to get?*

16.1 Phase matching · 16.2 Directionality · 16.3 Mode matching to the fibre · 16.4 Bandwidth and polarisation · 16.5 Back-reflection · 16.6 Focusing, SWG and 2D grating couplers · 16.7 Grating couplers in practice · 16.8 Polarisation diversity with 2D grating couplers

Demos: Grating-coupler phase matching · Grating-coupler efficiency budget

### [17. Edge Couplers and Spot-Size Converters]({% link chapters/17_edge.md %})

*How narrow must the taper tip be to match a 3 µm or a 10 µm spot?*

17.1 Edge-coupling basics · 17.2 Inverse tapers · 17.3 Multi-stage couplers and overlays · 17.4 Facets · 17.5 Fibres at the edge · 17.6 Edge against grating couplers

Demos: Inverse-taper edge coupler

### [18. Fibre Arrays, Photonic Wire Bonds and Packaging]({% link chapters/18_fiberarrays.md %})

*How tolerant is a coupling interface, and how do you find the peak quickly?*

18.1 Fibre arrays · 18.2 Alignment · 18.3 Attaching fibres · 18.4 Photonic wire bonds and micro-optics · 18.5 Facet-attached microlenses · 18.6 Laser and chip assembly · 18.7 Co-packaged optics · 18.8 Design rules for test and packaging · 18.9 Electrical packaging

Demos: Alignment tolerance · Fibre-array alignment · Facet-attached microlenses · Wire bonds and flip-chip bumps

## Part V · Active Devices

Tuning, modulating and detecting light: thermo-optic phase shifters, electro-optic effects in each platform, modulators, and germanium photodetectors and receivers.

### [19. Thermo-Optic Phase Shifters]({% link chapters/19_thermal.md %})

*How many milliwatts for a π shift, and how fast?*

19.1 The thermo-optic effect · 19.2 Heater types · 19.3 Thermal circuits · 19.4 Improving efficiency · 19.5 Crosstalk and stabilisation

Demos: Thermo-optic phase shifter · Ring locking

### [20. Electro-Optic Effects Across Platforms]({% link chapters/20_eo.md %})

*Which effect gives the best VπL for a given loss and bandwidth?*

20.1 Free-carrier plasma dispersion · 20.2 PN, PIN and MOS structures · 20.3 The Pockels effect · 20.4 Electro-absorption · 20.5 Figures of merit

Demos: PN depletion phase shifter · Pockels phase shifter on thin-film LiNbO₃ and BTO

### [21. Modulators]({% link chapters/21_modulators.md %})

*Mach–Zehnder or ring modulator for a four-wavelength link?*

21.1 Modulator metrics · 21.2 Mach–Zehnder modulators · 21.3 Ring modulators · 21.4 Electro-absorption modulators · 21.5 TFLN and BTO modulators · 21.6 Modulation formats · 21.7 Driver and modulator co-design · 21.8 Ring-modulator dynamics · 21.9 Driving, linearising and locking a ring

Demos: MZM and eye diagram · Ring modulator

### [22. Photodetectors and Receivers]({% link chapters/22_pd.md %})

*How much optical power does the receiver need for a target BER?*

22.1 Absorption and responsivity · 22.2 Germanium-on-silicon photodiodes · 22.3 Bandwidth · 22.4 Dark current and noise · 22.5 Avalanche photodiodes · 22.6 Receivers · 22.7 Monitor photodiodes · 22.8 Designing the receiver front end, step by step · 22.9 Equalisation, clock recovery and measuring sensitivity · 22.10 Which noise limits the receiver

Demos: Photodiode bandwidth · Receiver sensitivity · Which noise limits a receiver

## Part VI · Lasers and Amplifiers

From the physics of gain to working lasers: emission and gain in semiconductors, the Fabry–Pérot laser and its rate equations, noise and linewidth, tunable and narrow-linewidth lasers, lasers on silicon, and semiconductor optical amplifiers.

### [23. Light Meets Matter: Absorption, Emission and Gain]({% link chapters/23_emission.md %})

*What does it take for a material to amplify light?*

23.1 Photons and energy levels · 23.2 Absorption and emission · 23.3 Population inversion and gain · 23.4 Lineshape and gain spectrum · 23.5 Direct and indirect band gaps

Demos: Level-system model

### [24. Semiconductor Gain Media]({% link chapters/24_gain.md %})

*How many carriers does it take to reach gain, and where is the gain peak?*

24.1 Bands, density of states and occupation · 24.2 Quasi-Fermi levels and the condition for gain · 24.3 The gain spectrum · 24.4 Heterostructures, quantum wells and quantum dots · 24.5 Material systems for 1310 and 1550 nm · 24.6 Recombination

Demos: Gain spectrum

### [25. The Fabry–Pérot Laser and the Rate Equations]({% link chapters/25_fp.md %})

*What sets a laser's threshold current and slope efficiency?*

25.1 The optical cavity · 25.2 Threshold · 25.3 Rate equations · 25.4 The L–I curve and efficiency · 25.5 Temperature · 25.6 Transients · 25.7 The Fabry–Pérot spectrum · 25.8 The vertical-cavity surface-emitting laser · 25.9 Inside the chip: layer stacks in 3D

Demos: Laser rate equations, with self-heating · 3D models of laser, SOA and VCSEL stacks

### [26. Laser Dynamics, Noise and Linewidth]({% link chapters/26_dynamics.md %})

*How fast can you modulate a laser directly, and how narrow is its line?*

26.1 Small-signal modulation · 26.2 Chirp and the α-factor · 26.3 Relative intensity noise · 26.4 Phase noise and linewidth · 26.5 Optical feedback · 26.6 Narrowing the linewidth · 26.7 Driving a laser: bias, modulation and extinction ratio · 26.8 The laser as a circuit, and equalisation · 26.9 Output stages and temperature control · 26.10 Laser transmitters compared: VCSELs, DMLs and EMLs

Demos: Modulation response, RIN and linewidth

### [27. Single-Frequency and Tunable Lasers]({% link chapters/27_tunable.md %})

*How do two rings select one lasing mode over a 40 nm range?*

27.1 Why single-frequency · 27.2 DFB lasers · 27.3 DBR lasers and tuning · 27.4 External-cavity lasers on Si and SiN · 27.5 The Vernier effect · 27.6 Self-injection locking · 27.7 Multi-wavelength sources · 27.8 Mode-locked lasers

Demos: Vernier ring laser · Mode-locked laser

### [28. Lasers on Silicon]({% link chapters/28_lasersonsi.md %})

*Which integration approach for which volume and performance?*

28.1 Why the light source is the hard part · 28.2 External and flip-chip lasers · 28.3 Heterogeneous integration · 28.4 Micro-transfer printing · 28.5 Monolithic growth · 28.6 Thermal and reliability · 28.7 Open laser-integration projects · 28.8 Directly modulated microring lasers · 28.9 Reliability: how lasers age and fail · 28.10 Isolators and non-reciprocity

Demos: III–V/Si supermodes · Magneto-optic isolator

### [29. Semiconductor Optical Amplifiers]({% link chapters/29_soa.md %})

*How much gain, at what output power and noise figure?*

29.1 From laser to amplifier · 29.2 Gain and saturation · 29.3 Noise figure · 29.4 Dynamics and patterning · 29.5 Polarisation and reflections · 29.6 SOAs in photonic circuits · 29.7 Erbium and other amplifiers

Demos: SOA gain and noise figure

## Part VII · Heat, Stress and Reliability

What keeps a laser on a chip working: how to model its heat and the stresses it causes, what they do to its light, and how lasers age, fail and are qualified.

### [30. Self-Heating, Stress and STOP Analysis]({% link chapters/30_thermal.md %})

*How hot does a laser on silicon run, and what does that heat do to its light and to its alignment?*

30.1 Where the heat comes from · 30.2 Lumped models and measuring Zth · 30.3 Thermal transients · 30.4 The heat equation in the laser · 30.5 Light, voltage and temperature together · 30.6 Stress from heat · 30.7 STOP analysis

Demos: STOP analysis of a laser package

### [31. Laser Reliability]({% link chapters/31_reliability.md %})

*How long will the lasers of a transceiver live, and what in its design sets that?*

31.1 How lasers fail · 31.2 Life statistics: the bathtub curve · 31.3 End of life and automatic power control · 31.4 Accelerated testing · 31.5 Turning a life test into a lifetime · 31.6 Qualification · 31.7 Failure analysis · 31.8 Heat and life on silicon · 31.9 Package and assembly reliability · 31.10 Reliability of the rest of the PIC · 31.11 A reliability budget for a transceiver

Demos: Turning a life test into a lifetime

## Part VIII · Design, Simulation and Layout

From a specification to a verified layout: design principles, how the simulators work, how to use them, layout in KLayout and GDSII, and the checks before tape-out.

### [32. Design Principles and Simulation Workflows]({% link chapters/32_design.md %})

*How do you get from a system specification to a design that works on most of the dies, with the least simulation?*

32.1 From specification to component targets · 32.2 Architecture and margins · 32.3 Choosing the level of model · 32.4 Simulations are experiments · 32.5 Corners, Monte Carlo and yield · 32.6 Optimisation and inverse design · 32.7 Compact models and their validity · 32.8 Closing the loop with measurement · 32.9 Reproducible simulation · 32.10 Design for manufacturing and for test

Demos: Corners or Monte Carlo

### [33. Design Flow and Open PDKs]({% link chapters/33_flow.md %})

*What happens between a simulation and a manufacturable layout?*

33.1 The design flow · 33.2 Process design kits · 33.3 Layout with KLayout and SiEPIC-Tools · 33.4 Layout as code with gdsfactory · 33.5 Component simulation · 33.6 Circuit simulation · 33.7 Verification · 33.8 Tape-out through openEBL

Demos: Circuit simulator

### [34. How Photonic Simulators Work]({% link chapters/34_simulators.md %})

*Which solver, and how fine a grid, gives an answer you can trust in a time you can afford?*

34.1 What every simulator does · 34.2 Mode solvers · 34.3 Eigenmode expansion · 34.4 Beam propagation · 34.5 FDTD: the Yee grid and the leapfrog · 34.6 Stability and numerical dispersion · 34.7 Absorbing boundaries: the perfectly matched layer · 34.8 Sources, monitors and the Fourier transform · 34.9 Materials, meshes and symmetry · 34.10 Convergence and cost · 34.11 2D, 2.5D and frequency-domain solvers · 34.12 Semi-analytic, circuit and multiphysics solvers · 34.13 Choosing a method · 34.14 Inverse design and the adjoint method

Demos: FDTD in the browser

### [35. Simulation Tools in Practice]({% link chapters/35_simtools.md %})

*You need the loss of a 2 µm-radius silicon bend to within 0.01 dB. Which tool, which settings, and how do you know the answer is right?*

35.1 From a solver to a tool · 35.2 Ansys Lumerical · 35.3 Tidy3D · 35.4 Open tools · 35.5 Setting up a run, step by step · 35.6 One problem, three tools: a 2 µm bend · 35.7 Benchmarks: six devices, five tools · 35.8 Choosing a tool

### [36. Layout with KLayout and GDSII]({% link chapters/36_layout.md %})

*How does a drawing become masks, and what do the file format and its grid do to a curved waveguide?*

36.1 What a layout is for · 36.2 GDSII as data · 36.3 KLayout · 36.4 Layout as code with gdsfactory · 36.5 Curves on a grid · 36.6 Floorplans, routing and labels · 36.7 Hierarchy hygiene and version control

### [37. Verification and Tape-Out]({% link chapters/37_verification.md %})

*How do you know, before the chips come back, that the file you send is the chip you meant?*

37.1 What can go wrong · 37.2 Design rules · 37.3 How a DRC engine works · 37.4 Running DRC in KLayout · 37.5 Curved geometry, grids and waivers · 37.6 Connectivity and layout versus schematic · 37.7 Design-for-test rules · 37.8 Foundry sign-off · 37.9 A pre-fabrication checklist

## Part IX · Fabrication, Testing and Data Analysis

How photonic chips are made and measured: fabrication and its variations, test setups and data analysis.

### [38. Fabrication]({% link chapters/38_fab.md %})

*Which process step sets which dimension of a device, and how well can it be held?*

38.1 SOI wafers · 38.2 Lithography · 38.3 Etching and cladding · 38.4 Doping, metals and germanium · 38.5 Other platforms · 38.6 Access · 38.7 Which step sets which dimension · 38.8 Alignment, gap fill and polishing · 38.9 Electron-beam lithography in practice · 38.10 Measuring what was made

### [39. Fabrication Variation]({% link chapters/39_variation.md %})

*Which variations must a design survive, and which can it be made blind to?*

39.1 Where variation comes from · 39.2 Scales and correlations · 39.3 How devices feel it · 39.4 Mismatch: devices side by side · 39.5 Measuring the variation · 39.6 Designing for variation

Demos: Wafer-map Monte Carlo

### [40. Testing Photonic Chips]({% link chapters/40_testing.md %})

*How do you trust a measured spectrum?*

40.1 The passive test setup · 40.2 Automated testing and design for test · 40.3 Calibration and de-embedding · 40.4 Testing active devices · 40.5 Testing lasers · 40.6 High-speed testing · 40.7 Wafer-scale testing · 40.8 Testing edge couplers: lensed fibre arrays · 40.9 A sweep you can trust: step, speed and wavelength · 40.10 What else moves a measured spectrum: power, ranges and placement · 40.11 Electrical measurements on the bench · 40.12 High-speed and laser measurements in more depth

Demos: Virtual test bench

### [41. Data Analysis]({% link chapters/41_analysis.md %})

*How do you extract physical parameters, with error bars, from measured spectra?*

41.1 Data formats and open datasets · 41.2 Calibrating out the grating couplers · 41.3 Propagation loss by cutback · 41.4 Group index from interferometers and rings · 41.5 Fitting ring resonances · 41.6 Bragg-grating parameters · 41.7 Statistics across a wafer · 41.8 Back to compact models · 41.9 Fitting a ring resonance step by step · 41.10 Error bars for the group index, the couplers and the splitters · 41.11 Width and thickness from the measured indices · 41.12 Laser and photodiode data

Demos: Ring-fit playground

## Part X · Systems and Applications

Everything together: optical links and transceivers, and the sensing, LiDAR, quantum and computing systems built from the same blocks.

### [42. Optical Links and Transceivers]({% link chapters/42_links.md %})

*Does the reference link close, and what does each block contribute?*

42.1 Link architectures · 42.2 Power budget and penalties · 42.3 WDM transceivers · 42.4 Coherent transceivers · 42.5 Energy per bit · 42.6 Co-packaged optics · 42.7 The reference link, block by block · 42.8 NRZ or PAM4 · 42.9 Drivers and equalisation · 42.10 Clocking, jitter and the timing budget · 42.11 Optimising for energy

Demos: Link budget · Coherent transmission

### [43. Beyond Datacom: Sensing, LiDAR, Quantum and Computing]({% link chapters/43_apps.md %})

*What changes when the chip is a sensor, a beam steerer or a processor instead of a transceiver?*

43.1 Biosensing with evanescent fields · 43.2 LiDAR and optical phased arrays · 43.3 Quantum photonics · 43.4 Photonic computing · 43.5 Microwave photonics and frequency combs · 43.6 On-chip spectrometers · 43.7 Optical gyroscopes · 43.8 Visible and mid-infrared photonics

Demos: Ring biosensor · Optical phased array · Programmable MZI mesh

### [44. Nonlinear Integrated Photonics]({% link chapters/44_nonlinear.md %})

*Could one laser and a high-Q ring replace the four lasers of the reference link, and what waveguide, Q and pump power would that take?*

44.1 Second- and third-order nonlinearity · 44.2 The Kerr effect and the nonlinear parameter · 44.3 Two-photon and free-carrier absorption · 44.4 Self-phase modulation · 44.5 Four-wave mixing and phase matching · 44.6 Resonant enhancement in rings · 44.7 Thermal and Kerr bistability · 44.8 Kerr microcombs · 44.9 Second-harmonic generation in thin-film lithium niobate · 44.10 Electro-optic combs and supercontinuum

Demos: A bistable ring · A periodically poled frequency doubler

### [45. Quantum Photonics on a Chip]({% link chapters/45_quantum.md %})

*A six-photon experiment sends one photon from each of six silicon ring sources through 30 components to six detectors. What do the sources, the components and the detectors each have to achieve for it to record events at a usable rate?*

45.1 What changes when light is quantum · 45.2 Photon pairs from a silicon ring · 45.3 Two photons on a beam splitter · 45.4 Linear-optical circuits for qubits · 45.5 Single-photon detectors · 45.6 Loss budgets for quantum circuits · 45.7 Quantum key distribution and quantum computers

Demos: A photon-pair source · Two photons on a beam splitter

### [46. Optical Switches and Switching Networks]({% link chapters/46_switching.md %})

*Eight transmitters like the reference link's sit on one chip. We want each of them to reach any of eight receivers, and to change the connections later. Which switch can we put in front of the fibres, and still keep 3 dB of margin?*

46.1 Why switch light · 46.2 What makes a good switch · 46.3 The 2 × 2 cell · 46.4 Joining cells into a fabric · 46.5 MEMS switches: moving the waveguide · 46.6 Switches that remember: phase-change materials · 46.7 Switching by wavelength, and by gain · 46.8 Control, and choosing a technology

Demos: Optical switch fabrics

### [47. Beam Steering and LiDAR]({% link chapters/47_beams.md %})

*A robot must see a dark object, one that reflects 10 % of the light, at 100 m, and place it to better than 15 cm. Can a photonic chip do this with a 10 mW beam and an aperture of 5 × 5 mm? How many points can it measure in a second?*

47.1 How much light comes back · 47.2 Eye safety sets the power · 47.3 From aperture to beam · 47.4 Phase errors and what they cost · 47.5 Fewer emitters: varied pitch · 47.6 Focal-plane switch arrays · 47.7 The FMCW measurement in detail · 47.8 FMCW or pulses, and a whole sensor

Demos: An FMCW LiDAR

### [48. Electronics Meets Photonics: Integration and Co-Packaging]({% link chapters/48_electronics.md %})

*A switch chip needs 51.2 Tb/s of optical data in each direction. The reference link's design, four wavelengths of 50 Gb/s on each fibre, is to provide it from the same package. How should the photonic and electronic chips be joined, and do the fibres fit?*

48.1 Why the last millimetre matters · 48.2 Four ways to join two chips · 48.3 What a femtofarad costs · 48.4 Getting the light in and out · 48.5 A thousand heaters · 48.6 Next to a hot processor · 48.7 One chip or two · 48.8 Test, yield and choosing

Demos: Joining photonics to electronics

## Hands-On Labs

Nineteen labs in three tracks, using free tools only: simulate (mode solvers, FDTD, circuit models), make (lay out, verify and submit an openEBL chip, then analyse its measurements), and lasers and links (rate equations, a Vernier laser, the reference-link budget), plus seven that cross the tracks (Fabry–Pérot fringes, coupling, laser heating, ring-modulator drive, SOAs, a STOP analysis of a laser package, a life test). See [the labs page]({% link labs.md %}).
