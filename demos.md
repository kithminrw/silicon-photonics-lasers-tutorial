---
title: Interactive Demos
nav_order: 2.5
permalink: /demos/
---

# Interactive Demos

All 74 demos of the tutorial on one page. Each runs in your browser with no installation, computes its pictures and numbers from a small model of the device, and reproduces the chapter's own numbers at its default settings. The link takes you to the demo in its chapter or appendix, where the text explains what it shows.
{: .chapterlead }

To go beyond a demo, open the [Photonics Playground]({{ '/playground/' | relative_url }}): a full-screen 2D FDTD solver on your graphics card, with bends, couplers, rings, MMIs, crossings, Bragg gratings, tapers and scenes of your own, spectra from one pulse, and a link that shares the set-up.

## Part I · Foundations

### [1. Why Integrated Photonics?]({{ '/part-1/ch1/' | relative_url }})

- [Power budget]({{ '/part-1/ch1/' | relative_url }}#bdBudget): Follow one wavelength of the reference link from laser to receiver and see where the decibels go.

### [2. Electromagnetic Theory for Photonics]({{ '/part-1/ch2/' | relative_url }})

- [Polarisation ellipse and Poincaré sphere]({{ '/part-1/ch2/' | relative_url }}#bdPolar): Combine two field components with any amplitude and phase, and watch linear, circular and elliptical polarisation appear, as an ellipse and as a point on the Poincaré sphere.
- [Snell, Fresnel and total internal reflection]({{ '/part-1/ch2/' | relative_url }}#bdFresnel): Reflection and transmission at an interface for both polarisations, with Brewster's angle and the critical angle.
- [Wave packet]({{ '/part-1/ch2/' | relative_url }}#bdPacket): Phase and group velocity of a pulse travelling through a dispersive medium.

### [3. Gaussian Beams and Optical Fibres]({{ '/part-1/ch3/' | relative_url }})

- [Gaussian beam and lens]({{ '/part-1/ch3/' | relative_url }}#bdGauss): Focus a Gaussian beam into a fibre and see how waist, distance and wavefront curvature set the coupling.
- [Shaping a beam with phase]({{ '/part-1/ch3/' | relative_url }}#bdGs): Turn a Gaussian beam into a flat top or several spots with the Gerchberg–Saxton algorithm, and see the plate’s phase, the beam and the error change with every iteration.
- [Fibre modes]({{ '/part-1/ch3/' | relative_url }}#bdFiber): The guided modes of a step-index fibre against the V number, and the single-mode cut-off.
- [LP modes of a step-index fibre]({{ '/part-1/ch3/' | relative_url }}#bdLPmodes): Pick a V number and see which LP modes are guided, their b on the b–V chart, and the intensity pattern of each, drawn to scale against the core.

### [4. Materials and Platforms: Si, SiN, TFLN, BTO and InP]({{ '/part-1/ch4/' | relative_url }})

- [Platform comparator]({{ '/part-1/ch4/' | relative_url }}#bdPlat): Put two photonic platforms side by side: index contrast, loss, bend radius and what each can do.

## Part II · Waveguides

### [5. The Slab Waveguide]({{ '/part-2/ch5/' | relative_url }})

- [Slab-waveguide mode solver]({{ '/part-2/ch5/' | relative_url }}#bdSlab): Solve the TE and TM modes of an asymmetric slab and watch new modes appear as the film thickens.
- [Launching light into a multimode guide]({{ '/part-2/ch5/' | relative_url }}#bdModeDecomp): Send a Gaussian beam of any width, offset and tilt into a 2 µm silicon film and see how its power divides among the guided modes and how they beat along the guide.

### [6. Channel Waveguides on SOI and Beyond]({{ '/part-2/ch6/' | relative_url }})

- [Effective-index explorer]({{ '/part-2/ch6/' | relative_url }}#bdEim): Reduce a strip or rib waveguide to two slab problems and find where it turns multimode.
- [Full-vectorial 2D mode solver]({{ '/part-2/ch6/' | relative_url }}#bdModeSolver): A finite-difference eigenmode solver running in your browser: effective and group index, field components and mode area of strips and ribs.
- [TE and TM modes: crossing or mixing]({{ '/part-2/ch6/' | relative_url }}#bdHybMd): Widen a 220 nm silicon strip under oxide or under air and watch TE1 and TM0 cross or anticross, see a mode’s E_x and E_y trade places, and find the taper length that turns TM0 into TE1.

### [7. Loss, Dispersion and Nonlinearity]({{ '/part-2/ch7/' | relative_url }})

- [Sidewall-roughness scattering]({{ '/part-2/ch7/' | relative_url }}#bdRough): How the field at the sidewalls sets the scattering loss, and why wider waveguides lose less.
- [Dispersion of a strip waveguide]({{ '/part-2/ch7/' | relative_url }}#bdDisp): Change the width and thickness of a silicon or silicon-nitride strip and see its dispersion D against wavelength, where it turns anomalous, and what that means for a pulse.
- [Cutback simulator]({{ '/part-2/ch7/' | relative_url }}#bdCut): Extract propagation loss from noisy measurements of waveguides of different lengths.

### [8. Bends, Tapers and Transitions]({{ '/part-2/ch8/' | relative_url }})

- [Circular and Euler bends]({{ '/part-2/ch8/' | relative_url }}#bdBend): Compare bend shapes, their curvature and the mode mismatch at the junctions.
- [Taper adiabaticity]({{ '/part-2/ch8/' | relative_url }}#bdAdia): Test a taper against the adiabatic criterion and see how its shape sets the length it needs.

## Part III · Passive Devices

### [9. Coupled-Mode Theory and Directional Couplers]({{ '/part-3/ch9/' | relative_url }})

- [Directional coupler]({{ '/part-3/ch9/' | relative_url }}#bdDc): Watch power move between two waveguides as the gap, length and wavelength change.

### [10. Y-Branches and Multimode Interference Couplers]({{ '/part-3/ch10/' | relative_url }})

- [MMI self-imaging]({{ '/part-3/ch10/' | relative_url }}#bdMmi): Find the lengths at which a multimode section reproduces its input as one, two or more images.

### [11. Mach–Zehnder Interferometers]({{ '/part-3/ch11/' | relative_url }})

- [Mach–Zehnder interferometer]({{ '/part-3/ch11/' | relative_url }}#bdMzi): Path difference, free spectral range and extinction of an unbalanced interferometer.

### [12. S-Parameters and Network Analysis]({{ '/part-3/ch12/' | relative_url }})

- [S-parameters of a link]({{ '/part-3/ch12/' | relative_url }}#bdSpar): Cascade couplers, fibre and detector, or an RF chain, set each block’s S21 and S11, and see the total transmission, the ripple between reflections and the power sent back to the source; or force a lossless 2 × 2 into shape.

### [13. Ring Resonators]({{ '/part-3/ch13/' | relative_url }})

- [Ring resonator]({{ '/part-3/ch13/' | relative_url }}#bdRing): Exact through and drop spectra: coupling, loss, Q, extinction and critical coupling.

### [14. Bragg Gratings and Photonic Crystals]({{ '/part-3/ch14/' | relative_url }})

- [Bragg grating]({{ '/part-3/ch14/' | relative_url }}#bdBragg): The reflection spectrum of a waveguide grating by transfer matrices, with apodisation and phase shifts.
- [Fabry–Pérot cavity]({{ '/part-3/ch14/' | relative_url }}#bdFp): Two mirrors and many round trips: the Airy spectrum, finesse, Q, peak transmission and the approach to threshold, with the transmitted fields added up pass by pass.
- [Bands of a periodic waveguide]({{ '/part-3/ch14/' | relative_url }}#bdBands): Change the period and duty cycle of a grating waveguide and watch its Bloch bands move through the subwavelength, Bragg and radiating regimes.

### [15. WDM Filters and Polarisation Management]({{ '/part-3/ch15/' | relative_url }})

- [Four-ring demultiplexer]({{ '/part-3/ch15/' | relative_url }}#bdDemux): Separate the reference link's four wavelengths with cascaded rings, then heat, detune and lock them.

## Part IV · Coupling and Packaging

### [16. Grating Couplers]({{ '/part-4/ch16/' | relative_url }})

- [Grating-coupler phase matching]({{ '/part-4/ch16/' | relative_url }}#bdGc): Period, angle and wavelength of a grating coupler, and how the top cladding changes them.
- [Grating-coupler efficiency budget]({{ '/part-4/ch16/' | relative_url }}#bdGcEff): Directionality, mode overlap and apodisation: where the light of a grating coupler goes.

### [17. Edge Couplers and Spot-Size Converters]({{ '/part-4/ch17/' | relative_url }})

- [Inverse-taper edge coupler]({{ '/part-4/ch17/' | relative_url }}#bdTaper): Narrow a silicon tip to expand the mode and match it to lensed, high-NA or standard fibre.

### [18. Fibre Arrays, Photonic Wire Bonds and Packaging]({{ '/part-4/ch18/' | relative_url }})

- [Alignment tolerance]({{ '/part-4/ch18/' | relative_url }}#bdCouple): Coupling between two Gaussian modes against lateral offset, tilt and gap.
- [Fibre-array alignment]({{ '/part-4/ch18/' | relative_url }}#bdAlign): Align a fibre array to two grating couplers by hand, as on a probe station, then align a whole eight-fibre array on its loopback and see what pitch and core errors leave behind.
- [Facet-attached microlenses]({{ '/part-4/ch18/' | relative_url }}#bdFaml): Expand an edge coupler's mode with printed lenses and compare the alignment tolerances with a lensed fibre.
- [Wire bonds and flip-chip bumps]({{ '/part-4/ch18/' | relative_url }}#bdWb): Lengthen a bond wire or switch to a flip-chip bump and see what its inductance does to the transmission, the reflection and the bandwidth of the link it carries.

## Part V · Active Devices

### [19. Thermo-Optic Phase Shifters]({{ '/part-5/ch19/' | relative_url }})

- [Thermo-optic phase shifter]({{ '/part-5/ch19/' | relative_url }}#bdHeater): Heater power, temperature rise, phase and response time of a heated waveguide.
- [Ring locking]({{ '/part-5/ch19/' | relative_url }}#bdLock): Keep a ring on its laser line with a heater and a feedback loop while the room temperature drifts.

### [20. Electro-Optic Effects Across Platforms]({{ '/part-5/ch20/' | relative_url }})

- [PN depletion phase shifter]({{ '/part-5/ch20/' | relative_url }}#bdPn): Doping, bias and junction position against phase efficiency, loss and capacitance.
- [Pockels phase shifter]({{ '/part-5/ch20/' | relative_url }}#bdPockels): Electrode gap, field overlap and push–pull drive of thin-film lithium niobate and barium titanate shifters.

### [21. Modulators]({{ '/part-5/ch21/' | relative_url }})

- [MZM and eye diagram]({{ '/part-5/ch21/' | relative_url }}#bdMzm): Drive a Mach–Zehnder modulator at speed and watch the eye open and close.
- [Ring modulator]({{ '/part-5/ch21/' | relative_url }}#bdRingMod): Detuning, drive and Q of a silicon ring modulator: extinction, loss, linewidth and modulation bandwidth.

### [22. Photodetectors and Receivers]({{ '/part-5/ch22/' | relative_url }})

- [Photodiode bandwidth]({{ '/part-5/ch22/' | relative_url }}#bdPdBw): Transit time, capacitance and responsivity of a germanium photodiode.
- [Receiver sensitivity]({{ '/part-5/ch22/' | relative_url }}#bdRx): Noise, Q factor and bit-error ratio of an optical receiver.
- [Which noise limits a receiver]({{ '/part-5/ch22/' | relative_url }}#bdNoise): Move the received power and the receiver, laser and amplifier settings, and see shot, thermal, RIN and ASE noise trade places, with the SNR, Q and bit-error ratio they give.

## Part VI · Lasers and Amplifiers

### [23. Light Meets Matter: Absorption, Emission and Gain]({{ '/part-6/ch23/' | relative_url }})

- [Level-system model]({{ '/part-6/ch23/' | relative_url }}#bdLevels): Pump two-, three- and four-level systems and see when inversion and gain appear.

### [24. Semiconductor Gain Media]({{ '/part-6/ch24/' | relative_url }})

- [Gain spectrum]({{ '/part-6/ch24/' | relative_url }}#bdGainSpec): Semiconductor gain against carrier density and temperature.

### [25. The Fabry–Pérot Laser and the Rate Equations]({{ '/part-6/ch25/' | relative_url }})

- [Laser rate equations]({{ '/part-6/ch25/' | relative_url }}#bdLaser): Light–current curve, switch-on transient and temperature of a Fabry–Pérot laser, with self-heating.

### [26. Laser Dynamics, Noise and Linewidth]({{ '/part-6/ch26/' | relative_url }})

- [Modulation response, RIN and linewidth]({{ '/part-6/ch26/' | relative_url }}#bdDyn): Small-signal response, relative intensity noise and linewidth of a laser against bias.

### [27. Single-Frequency and Tunable Lasers]({{ '/part-6/ch27/' | relative_url }})

- [Vernier ring laser]({{ '/part-6/ch27/' | relative_url }}#bdVern): Tune a laser over a wide range with two rings of slightly different size.
- [Mode-locked laser]({{ '/part-6/ch27/' | relative_url }}#bdMll): Lock the phases of a laser's modes and watch them add up to a pulse train: repetition rate, pulse width, chirp and the comb they form.

### [28. Lasers on Silicon]({{ '/part-6/ch28/' | relative_url }})

- [III–V/Si supermodes]({{ '/part-6/ch28/' | relative_url }}#bdHybrid): How light is shared between III–V gain and silicon as the silicon width changes, drawn as signed fields.
- [Magneto-optic isolator]({{ '/part-6/ch28/' | relative_url }}#bdIso): An MZI or ring isolator on silicon: non-reciprocal phase, delay order, arm loss and the magnet, with forward and backward spectra and the isolation window.

### [29. Semiconductor Optical Amplifiers]({{ '/part-6/ch29/' | relative_url }})

- [SOA gain and noise figure]({{ '/part-6/ch29/' | relative_url }}#bdSoa): Gain saturation and noise figure of a semiconductor optical amplifier.

## Part VII · Heat, Stress and Reliability

### [30. Self-Heating, Stress and STOP Analysis]({{ '/part-7/ch30/' | relative_url }})

- [STOP analysis of a laser package]({{ '/part-7/ch30/' | relative_url }}#bdStop): Drive a laser on four stacks, change the case temperature and the fibre attachment, and watch its self-heating, the package's expansion and the coupling loss follow.

### [31. Laser Reliability]({{ '/part-7/ch31/' | relative_url }})

- [Turning a life test into a lifetime]({{ '/part-7/ch31/' | relative_url }}#bdLife): Run a life test that ends with failures and survivors, fit it with and without the survivors, and see what it predicts at 40 °C and how the assumed activation energy moves it.

## Part VIII · Design, Simulation and Layout

### [32. Design Principles and Simulation Workflows]({{ '/part-8/ch32/' | relative_url }})

- [Corners or Monte Carlo]({{ '/part-8/ch32/' | relative_url }}#bdYield): Will a ring coupler meet its window? Compare process corners with a Monte Carlo yield and its error bar, and centre the design.

### [33. Design Flow and Open PDKs]({{ '/part-8/ch33/' | relative_url }})

- [Circuit simulator]({{ '/part-8/ch33/' | relative_url }}#bdCircuit): Chain S-parameter models of couplers, delays and rings into circuits and see their spectra.

### [34. How Photonic Simulators Work]({{ '/part-8/ch34/' | relative_url }})

- [FDTD in the browser]({{ '/part-8/ch34/' | relative_url }}#bdFdtd): A real 2D finite-difference time-domain simulation: resolution, the Courant limit and absorbing boundaries.

## Part IX · Fabrication, Testing and Data Analysis

### [39. Fabrication Variation]({{ '/part-9/ch39/' | relative_url }})

- [Wafer-map Monte Carlo]({{ '/part-9/ch39/' | relative_url }}#bdWafer): Thickness and width variation across a wafer, and the ring wavelengths and heater power it costs.

### [40. Testing Photonic Chips]({{ '/part-9/ch40/' | relative_url }})

- [Virtual test bench]({{ '/part-9/ch40/' | relative_url }}#bdBench): Sweep a laser across a ring and measure it as in the lab, with real instrument limits.

### [41. Data Analysis]({{ '/part-9/ch41/' | relative_url }})

- [Ring-fit playground]({{ '/part-9/ch41/' | relative_url }}#bdRingFit): Fit ring spectra to extract loss and coupling, and meet the coupling ambiguity.

## Part X · Systems and Applications

### [42. Optical Links and Transceivers]({{ '/part-10/ch42/' | relative_url }})

- [Coherent transmission]({{ '/part-10/ch42/' | relative_url }}#bdCoh): Drive an IQ modulator, add noise, I–Q phase error and phase noise, and watch the QPSK or 16QAM constellation and its bit errors.
- [Link budget]({{ '/part-10/ch42/' | relative_url }}#bdLink): Close the reference link's power budget with its penalties and margin.

### [43. Beyond Datacom: Sensing, LiDAR, Quantum and Computing]({{ '/part-10/ch43/' | relative_url }})

- [Ring biosensor]({{ '/part-10/ch43/' | relative_url }}#bdBio): The shift of a ring resonance with the analyte's refractive index, and the limit of detection.
- [Optical phased array]({{ '/part-10/ch43/' | relative_url }}#bdOpa): Steer a beam by setting the phases of an array of emitters.
- [Programmable MZI mesh]({{ '/part-10/ch43/' | relative_url }}#bdMesh): Set a 4 × 4 to 8 × 8 mesh for a target matrix, add phase and splitter errors, and watch the fidelity fall.

### [44. Nonlinear Integrated Photonics]({{ '/part-10/ch44/' | relative_url }})

- [A bistable ring]({{ '/part-10/ch44/' | relative_url }}#bdBistable): Sweep a laser up and down across a ring that heats itself, and watch the resonance drag into a triangle and jump back, with hysteresis above a threshold power.
- [A periodically poled frequency doubler]({{ '/part-10/ch44/' | relative_url }}#bdQpm): Pole a thin-film lithium-niobate guide, pump it near 1550 nm and watch the second harmonic grow step by step; trade its power against its bandwidth with the length, the poling period and the duty cycle.

### [45. Quantum Photonics on a Chip]({{ '/part-10/ch45/' | relative_url }})

- [A photon-pair source]({{ '/part-10/ch45/' | relative_url }}#bdSfwm): Pump a silicon ring and see the pair rate, the heralded rate and the coincidence-to-accidental ratio, and how many photons survive a circuit.
- [Two photons on a beam splitter]({{ '/part-10/ch45/' | relative_url }}#bdHom): Change a coupler’s split, the photons’ delay and how alike they are, and watch the Hong–Ou–Mandel dip open and close.

### [46. Optical Switches and Switching Networks]({{ '/part-10/ch46/' | relative_url }})

- [Optical switch fabrics]({{ '/part-10/ch46/' | relative_url }}#bdSwitchfab): Route light through a Beneš, planar, crossbar or switch-and-select fabric, follow one path, and see its loss and crosstalk eat into the margin of the reference link.

### [47. Beam Steering and LiDAR]({{ '/part-10/ch47/' | relative_url }})

- [An FMCW LiDAR]({{ '/part-10/ch47/' | relative_url }}#bdLidar): Point a chip-scale LiDAR at a moving target and look for its two echoes in the noise, as range, speed, aperture, sweep and laser linewidth change.

### [48. Electronics Meets Photonics: Integration and Co-Packaging]({{ '/part-10/ch48/' | relative_url }})

- [Joining photonics to electronics]({{ '/part-10/ch48/' | relative_url }}#bdEpic): Connect a photodiode to its amplifier by wire bond, micro-bump, hybrid bond or on one chip, and follow the capacitance through to sensitivity and energy per bit.

## Appendices

### [G. Maths Primer]({{ '/appendices/g/' | relative_url }})

- [Adding two phasors]({{ '/appendices/g/' | relative_url }}#bdPhasor): Add two waves of any amplitude and phase as arrows, and see their sum and the interference it makes.
