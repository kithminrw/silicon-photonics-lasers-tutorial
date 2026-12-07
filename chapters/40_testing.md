---
title: "40. Testing Photonic Chips"
parent: "Part IX · Fabrication, Testing and Data Analysis"
nav_order: 40
permalink: /part-9/ch40/
chapter: 40
---

# <span class="chapnum">Chapter 40</span>Testing Photonic Chips

Measurement closes the loop: a design is only as good as the data that comes back from the chip.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- assemble a passive test setup: tunable laser, detectors, polarisation control, fibre array and temperature stage;
- describe automated probe stations and design-for-test rules;
- calibrate and reference measurements;
- test active devices and lasers (IV, LIV, spectra, SMSR, RIN, linewidth);
- measure high-speed behaviour (S-parameters, eye diagrams, BER) and run wafer-scale tests.
- test edge couplers with lensed fibres and lensed fibre arrays, and compare their tolerances with grating couplers and printed lenses.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How do you trust a measured spectrum?

</div>

## <span class="secnum">40.1</span>The passive test setup

A passive photonic chip is characterised by its transmission spectrum. The standard setup has five parts ([Figure 40.1](#fig-40-1)):

- a **tunable laser** that sweeps across the band (for example 1500–1600 nm) in fine steps, a picometre or less, with its wavelength measured or triggered;
- **polarisation control**: a paddle or electronic polarisation controller, or polarisation-maintaining fibre, to put the light in the TE (or TM) mode the grating couplers accept ([Chapter 16]({% link chapters/16_gc.md %}));
- **fibre coupling** to the chip: a fibre array over the grating couplers, or lensed fibres at the edge couplers, on motorised stages ([Chapter 18]({% link chapters/18_fiberarrays.md %}));
- **detectors**: power meters or photodiodes synchronised with the sweep, with a dynamic range of 60 dB or more;
- a **temperature-controlled stage**, because a silicon ring drifts by 75 pm/K ([Chapter 19]({% link chapters/19_thermal.md %})) and a measurement without it drifts with the room.

<figure id="fig-40-1">
  <img src="{{ '/assets/figs/ch39_setup.svg' | relative_url }}" style="width:600px" alt="Block diagram of a passive test setup. A tunable laser sweeping 1500 to 1600 nm feeds a tap to a reference detector and a polarisation controller with three paddles; polarisation-maintaining fibre leads to a fibre array held over the chip's grating couplers. The chip sits on a temperature-controlled stage on motorised XYZ stages, with a temperature controller. The return fibre goes to power meters or photodetectors. A computer below connects to the laser, reference detector, stages, temperature controller and detectors, and a dashed trigger line links the laser to the detectors.">
  <figcaption><span class="capnum">Figure 40.1.</span> <strong>A passive test setup.</strong> Optical paths in red, electrical and control lines in blue. The tap and reference detector record the laser's own power for normalisation; the trigger makes the detectors sample in step with the wavelength sweep, so each reading has its wavelength. Not to scale. Drawn by <code>figsrc/ch39_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">40.2</span>Automated testing and design for test

A chip with dozens of test structures, or a wafer with hundreds of dies, is measured by an automated probe station. It moves the fibre array from one structure to the next using the layout coordinates, aligns to each automatically (a search for first light, then optimisation, as in [Chapter 18]({% link chapters/18_fiberarrays.md %})), runs the sweep the structure's label asks for, and stores the result. The SiEPIC program publishes its probe-station software, SiEPIClab {% include cite.html keys="siepiclab" %}. Automation only works if the layout follows **design-for-test** rules: couplers on the array pitch in a fixed orientation, machine-readable labels, alignment loopbacks, and electrical pads on a probe-card grid ([Chapter 33]({% link chapters/33_flow.md %}), [Figure 40.2](#fig-40-2)).

<figure id="fig-40-2">
  <img src="{{ '/assets/figs/ch39_dft.svg' | relative_url }}" style="width:600px" alt="Top view to scale of six grating couplers in a row at 127 micrometre pitch, each under a fibre of the array drawn as a 125 micrometre cladding circle with a 10 micrometre mode field at its centre; the circles almost touch. Couplers 1 and 2 are joined by a semicircular loopback; couplers 3 and 4 by a tall U-shaped bus with a ring beside it, drawn three times enlarged; couplers 5 and 6 by a double spiral for cutback measurements. Vertical machine-readable labels such as opt_in_TE_1550_ring250 sit beside the input couplers.">
  <figcaption><span class="capnum">Figure 40.2.</span> <strong>A row of test structures designed for test.</strong> The grating couplers sit on the fibre array's 127 µm pitch, under fibres whose 125 µm claddings almost touch, so one placement of the array reaches a whole group of couplers. A loopback (two couplers and a short waveguide) is used to align the array and to calibrate; the device under test, here the 250 nm-gap ring of Table 13.1, and a cutback spiral (one of several lengths) follow, each with a machine-readable label. To scale except the ring and its gap (×3); waveguides drawn as lines. Drawn by <code>figsrc/ch39_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">40.3</span>Calibration and de-embedding

What the detector sees is the device's response multiplied by everything else on the path: the laser's power against wavelength, the fibres and connectors, and above all the two grating couplers, each of which loses a few decibels and has a 30–40 nm wide passband ([Chapter 16]({% link chapters/16_gc.md %})). Removing those is **de-embedding**:

- normalise to the laser's own output (a reference detector);
- measure a **loopback** (two couplers joined by a short waveguide) on the same chip, and divide the device's spectrum by it;
- or fit a smooth envelope to the device's own off-resonance spectrum.

The loopback assumes that its couplers equal the device's. Fabrication variation and slightly different fibre positions make that approximate, a source of a few tenths of a decibel of error in absolute loss. Relative measurements, such as resonance shapes and wavelengths and the slope of a cutback, are far more robust than absolute ones.

**Try it.** Sweep the virtual laser through a ring between two grating couplers; change the polarisation, the coupler reflections and the averaging, and switch to the loopback-calibrated view.

{% include demos/testbench.html %}

Three artefacts appear in real data and in the demo: **fringes** from reflections between the couplers ([Chapter 16]({% link chapters/16_gc.md %})), which can be mistaken for weak resonances; a **polarisation** error, which lowers the whole spectrum and can add a TM resonance series; and **noise** near the band edges, where little light gets through.

## <span class="secnum">40.4</span>Testing active devices

Active devices add electrical probes, a needle or a probe card on the pads ([Figure 40.3](#fig-40-3)):

- **Heaters**: the IV curve gives the resistance; the resonance shift against power gives the tuning efficiency and $$P_\pi$$ ([Chapter 19]({% link chapters/19_thermal.md %})).
- **Modulators and junctions**: the IV curve checks the diode; spectra at several reverse biases give the resonance shift or phase per volt, hence $$V_\pi L$$ and the loss against bias ([Chapter 20]({% link chapters/20_eo.md %})).
- **Photodiodes**: dark current against bias, and photocurrent against known input power, give the responsivity ([Chapter 22]({% link chapters/22_pd.md %})).

<figure id="fig-40-3">
  <img src="{{ '/assets/figs/ch39_probe.svg' | relative_url }}" style="width:600px" alt="Top-view sketch of a chip with a ring modulator beside a U-shaped bus between two grating couplers under a fibre array, connected to a laser and a detector. A heater arc on the ring's left is wired to two square pads touched by two DC needles from a source-measure unit. The ring's PN junction is wired to three pads labelled G, S, G, touched by a GSG probe from the right; the probe connects through a bias tee, fed by a DC bias supply, to a network analyser.">
  <figcaption><span class="capnum">Figure 40.3.</span> <strong>Probing an active device.</strong> DC needles on the heater's pads, driven by a source-measure unit, give its IV curve and the resonance shift against power; a ground–signal–ground (GSG) probe on the junction's pads carries a DC bias, through a bias tee, for IV curves and spectra at several biases, and the RF signal of a network analyser for S-parameters (Section 40.6). The fibre array stays on the grating couplers throughout. Not to scale. Drawn by <code>figsrc/ch39_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">40.5</span>Testing lasers

A laser's characterisation starts with the **LIV** sweep, output power and voltage against current, which gives the threshold, slope efficiency, series resistance and roll-over ([Chapter 25]({% link chapters/25_fp.md %}), [Figure 40.4](#fig-40-4)), at several temperatures for $$T_0$$. Measured on lasers of several cavity lengths, the same sweep also gives the internal loss and internal efficiency ([Figure 25.4]({% link chapters/25_fp.md %}#fig-25-4)). An optical spectrum analyser measures the spectrum and the **side-mode suppression ratio** ([Chapter 27]({% link chapters/27_tunable.md %})). An electrical spectrum analyser on a fast photodiode measures **RIN**, and a delayed self-heterodyne interferometer, or a beat note against a reference laser, the **linewidth** ([Chapter 26]({% link chapters/26_dynamics.md %})). Optical isolation between the laser and the measurement is essential, or the instrument's own reflections disturb what it measures. Reliability testing, from burn-in to accelerated life tests at high temperature and current and the qualification tests built on them, has a chapter of its own, [Chapter 31]({% link chapters/31_reliability.md %}): burn-in in Section 31.2, accelerated testing and its extrapolation in Sections 31.4 and 31.5, qualification in Section 31.6. [Section 40.12](#4012high-speed-and-laser-measurements-in-more-depth) adds pulsed L–I–V, kinks and how the linewidth is measured.

<figure id="fig-40-4">
  <img src="{{ '/assets/figs/ch39_liv.svg' | relative_url }}" style="width:600px" alt="(a) Block diagram: a current source with voltage sense drives a laser on a temperature controller; its light passes a lens and fibre and an isolator, then splits to a power meter, an optical spectrum analyser, a fast photodiode with an electrical spectrum analyser, and a delayed self-heterodyne interferometer. (b) Synthetic output power and voltage against current at 25 degrees C: power is near zero up to a threshold of 19.0 mA and then rises linearly with slope 0.21 W/A; voltage rises steeply to about 0.85 V and then linearly with dV/dI equal to 5.0 ohm. (c) Power against current at 25, 45, 65 and 85 degrees C, thresholds moving right; an inset plots threshold against temperature on a log scale with a straight-line fit giving T0 = 60 K.">
  <figcaption><span class="capnum">Figure 40.4.</span> <strong>Testing a laser.</strong> (a) The instruments behind an isolator: power meter, optical and electrical spectrum analysers, and a delayed self-heterodyne interferometer for the linewidth. (b) A synthetic L–I–V of the Fabry–Pérot laser of Chapter 25 (threshold 19 mA, 0.21 W/A per facet, 0.85 V, 5 Ω; no self-heating), with a little noise. A straight-line fit above threshold returns the threshold where it crosses zero, 19.0 mA, and the slope efficiency; above threshold the junction voltage is clamped, so dV/dI is the series resistance, 5.0 Ω. (c) The same at four heat-sink temperatures; the fitted thresholds against temperature give \(T_0\) = 60 K. Drawn by <code>figsrc/ch39_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">40.6</span>High-speed testing

Modulators and photodiodes are characterised in the frequency domain with a lightwave component analyser, a vector network analyser with a calibrated optical transmitter and receiver, which gives the electro-optic or opto-electronic **S-parameters** and the 3 dB bandwidth ([Figure 40.5](#fig-40-5)). In the time domain, a pattern generator drives the modulator and a sampling oscilloscope records the **eye diagram** ([Chapter 21]({% link chapters/21_modulators.md %})); an error detector counts errors to measure the **bit-error ratio** against received power, the sensitivity curve of [Chapter 22]({% link chapters/22_pd.md %}). RF probes, cables and bias tees must be de-embedded like the grating couplers. [Section 12.5]({% link chapters/12_sparams.md %}#125s-parameters-on-the-rf-side) outlines the S-parameters these instruments measure and the SOLT and TRL calibrations behind them.

<figure id="fig-40-5">
  <img src="{{ '/assets/figs/ch39_rf.svg' | relative_url }}" style="width:600px" alt="Two block diagrams. (a) Frequency domain: a CW laser feeds the modulator under test, driven through a GSG probe from a bias tee that adds DC bias to the swept RF drive from a network analyser's port 1; the modulator's light enters a calibrated photoreceiver whose output returns to port 2; the network analyser and photoreceiver form a lightwave component analyser. (b) Time domain: a pattern generator drives a driver amplifier, a bias tee and the modulator, which a CW laser feeds; its light passes an attenuator and splits to a sampling oscilloscope for the eye and to a receiver and error detector for the bit-error ratio; a dashed clock and pattern reference line runs from the pattern generator to the oscilloscope and error detector.">
  <figcaption><span class="capnum">Figure 40.5.</span> <strong>High-speed tests of a modulator.</strong> (a) In the frequency domain, a lightwave component analyser (a network analyser with a calibrated photoreceiver) sweeps the RF drive and measures the electro-optic \(S_{21}\), hence the 3 dB bandwidth. (b) In the time domain, a pattern generator and driver modulate the light; a sampling oscilloscope records the eye, and an error detector counts errors as the attenuator lowers the received power, giving the sensitivity curve. Optical paths in red, electrical in blue. Not to scale. Drawn by <code>figsrc/ch39_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">40.7</span>Wafer-scale testing

The grating coupler's great advantage is that the whole wafer can be tested before dicing ([Chapter 16]({% link chapters/16_gc.md %})). Measuring the same structures on every die gives **wafer maps** of propagation loss, ring resonance wavelength, coupler efficiency and responsivity. These maps reveal the process variation of [Chapter 39]({% link chapters/39_variation.md %}), screen out bad dies before packaging, and feed the statistics of [Chapter 41]({% link chapters/41_analysis.md %}).

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Your first chip</div>

The openEBL chips are measured on an automated probe station: a swept tunable laser, TE polarisation through a polarisation-maintaining fibre array at 127 µm pitch, a temperature-controlled stage, and a sweep of each labelled structure. Expect the raw spectra of [Chapter 41]({% link chapters/41_analysis.md %}): envelopes from the couplers, fringes, and the devices' responses on top.

</div>

## <span class="secnum">40.8</span>Testing edge couplers: lensed fibre arrays

Grating couplers make testing easy because a fibre array can land on them anywhere on the wafer. Edge couplers ([Chapter 17]({% link chapters/17_edge.md %})) are broadband, polarisation-tolerant and low-loss. But their light leaves through a facet, in a mode only 2.5–3 µm across, so a test needs a facet to reach and a spot that small to meet it.

**Lensed fibres.** A lensed fibre has its end shaped into a lens. It may be polished into a cone with a rounded tip, or carry a short piece of graded-index fibre spliced on and cut to length. Either way it focuses the fibre's 10.4 µm mode to a spot of 2–3 µm a few micrometres to some tens of micrometres in front of the tip. One lensed fibre at the input and one at the output, each on its own six-axis stage, is the classic edge-coupled test. It is slow: each fibre is aligned actively to within a fraction of a micrometre, at the right working distance, for every device.

**Lensed fibre arrays.** A **lensed fibre array** holds a row of such fibres in V-grooves at the array pitch, usually 127 µm, facing a row of edge couplers at the same pitch on the chip's facet. As with grating couplers (Section 18.1), the array is rigid. A loopback between the outermost couplers aligns it, and one alignment then serves every channel. The difficulty is that every spot must sit on its coupler at the same time, within about ±0.6 µm and at the same working distance to within a few micrometres ([Figure 40.6](#fig-40-6), [Table 40.1](#tab-40-1)). Several errors add up: the positions of the cores in their grooves, the pointing and focal length of each lens, and the array's rotation. Over 889 µm of an eight-fibre array, a rotation of only 0.04° costs the far channel 1 dB (Worked Example 18.1). [Lab 14]({% link labs/lab14_coupling.md %}) rebuilds these tolerances from the overlap integrals and simulates how often all eight channels of an array land within 1 dB at once: for its illustrative error sizes, 9 % of lensed arrays against 98 % with printed lenses on both sides. Lensed arrays are built in several ways:

- shaped lensed fibres placed one by one in the grooves;
- a micro-lens array of glass or silicon on the same pitch in front of a standard array, with one lens imaging each core;
- graded-index fibre lenses spliced onto every fibre and polished to length together;
- lenses printed on each fibre by two-photon lithography ([Section 18.5]({% link chapters/18_fiberarrays.md %})).

Back-reflections, which add fringes to the spectrum ([Section 14.5]({% link chapters/14_bragg.md %})), are reduced with anti-reflection coatings on the lenses and with edge couplers that meet an angled facet ([Chapter 17]({% link chapters/17_edge.md %})).

<figure id="fig-40-6">
  <img src="{{ '/assets/figs/ch39_lensedfa.svg' | relative_url }}" style="width:620px" alt="a: to-scale top view of four lensed fibres on a 127 micrometre pitch, each ending in a cone with a rounded tip about 12 micrometres from a chip facet, focusing onto four inverse-taper edge couplers, with a loopback joining the outer pair. b: one channel at the facet, to scale: the 2.5 micrometre coupler mode, a fibre spot offset by half a micrometre, and the 1 dB tolerance circle of radius 0.6 micrometres">
  <figcaption><span class="capnum">Figure 40.6.</span> <strong>A lensed fibre array at a row of edge couplers.</strong> (a) Top view to scale: four lensed fibres on the 127 µm pitch, each tip focusing to a 2.5 µm spot about 12 µm in front of it (illustrative working distance), on four inverse-taper edge couplers; a loopback between the outer pair aligns the array. (b) One channel at the facet, to scale: the coupler's 2.5 µm mode, a fibre spot 0.5 µm off, and the 1 dB circle of ±0.60 µm (Table 40.1). Every channel must sit inside its circle at the same time. Drawn by <code>figsrc/ch39_figs.py</code>.</figcaption>
</figure>

**Lenses on the chip as well.** If the chip's edge couplers also carry printed lenses, the test interface becomes the pair of expanded beams of Section 18.5. The tolerances grow to ±6 µm and hundreds of micrometres of gap, while the angle tolerance falls to about ±1° ([Table 40.1](#tab-40-1)). A station can then place the array passively and step quickly from die to die; angle errors are controlled by flat reference faces. Printed probes that dip into deep-etched trenches go further: they reach edge couplers on the wafer before it is diced {% include cite.html keys="trappen2020" %}.

**Table 40.1. Fibre interfaces for testing at 1550 nm: 1 dB tolerances in air** (Gaussian overlap of Section 18.2; 1/e² mode diameters fibre / chip).
{: .tabcaption #tab-40-1 }

| Interface | Modes | Lateral offset | Tilt | Gap | Array rotation (889 µm) |
|---|---|---|---|---|---|
| cleaved fibre array over grating couplers | 10.4 / 9.2 µm | ±2.35 µm | ±2.8° | 50 µm | 0.15° |
| high-NA fibre array butted to edge couplers | 4.0 / 3.6 µm | ±0.91 µm | ±7.2° | 7.5 µm | 0.06° |
| lensed fibre array at edge couplers | 2.5 / 2.5 µm | ±0.60 µm | ±10.9° | 3.2 µm | 0.04° |
| lenses on the fibres and on the chip | 25 / 25 µm | ±6.0 µm | ±1.1° | 322 µm | 0.39° |

**Calibrating edge-coupled tests.** De-embedding works as in Section 40.3. Loopbacks join neighbouring edge couplers with U-turn waveguides on the array pitch, and the device's spectrum is divided by theirs. Two things differ from grating couplers. The facets, not the couplers, cause the main reflections, so the fringe period gives the distance between the reflectors ([Section 14.5]({% link chapters/14_bragg.md %})). And the response is broadband, so the loopback's spectrum is nearly flat and the de-embedded loss is more reliable.

## <span class="secnum">40.9</span>A sweep you can trust: step, speed and wavelength

A swept measurement samples the transmission at discrete wavelengths, through a detector that averages over time, against a wavelength axis the laser reports. Each of the three can bias what a fit reads from the spectrum, and each has a simple rule. The examples use the narrowest resonance of the first chip, the 300 nm-gap ring of [Table 13.1]({% link chapters/13_rings.md %}#tab-13-1): 7.35 pm wide, 16.7 dB deep, $$Q_L$$ = 211 000.

**Step against linewidth.** A Lorentzian fit needs points on the resonance, not only beside it. Fitting the 300 nm ring with 1 % noise ([Figure 40.7](#fig-40-7)a), 1 pm steps (7 points per linewidth) give $$Q_L$$ within ±0.8 % and an extinction of 16.2–17.2 dB (5 to 95 % of fits); 4 pm steps (1.8 points) give ±2.3 % and 14.9–18.9 dB; and the 8 pm steps of a standard openEBL sweep (0.9 points) give $$Q_L$$ anywhere from 189 000 to 219 000 and an extinction from 9 dB to beyond 30 dB, depending on where the samples fall. The depth is lost first. [Lab 9]({% link labs/lab09_analysis.md %}) (Exercise 1) shows that with a baseline and wavelength jitter fitted too, coarse steps also bias $$Q_L$$ low. Sweep each resonance with at least four to five points per linewidth: 1.5 pm for the 300 nm ring, 2.3 pm and 4.5 pm for the 250 and 200 nm rings. In practice a coarse sweep finds the resonances and a fine sweep of a fraction of a nanometre around each measures it, as Lab 9's ring files do.

**Speed against detector bandwidth.** A detector with bandwidth $$B$$ reports an average over its time constant $$\tau = 1/(2\pi B)$$, during which a sweep at speed $$v$$ moves by $$v\tau$$ in wavelength. The trace is smeared over that length, towards the side the sweep came from. With a 2 kHz detector, 5 nm/s gives $$v\tau$$ = 0.4 pm and a nearly true width (7.40 pm), though already 1.7 dB too shallow; 40 nm/s gives 3.2 pm, which moves the dip 2.0 pm red, widens it to 10.3 pm ($$Q_L$$ 151 000) and leaves it 6.2 dB deep; 100 nm/s halves the Q ([Figure 40.7](#fig-40-7)b). A 10 kHz detector at 40 nm/s still moves the dip by 0.6 pm and costs 2.6 % of $$Q_L$$ and 3 dB of depth. To hold $$Q_L$$ to 1 %, keep $$v\tau$$ below a twentieth of the linewidth, here 0.37 pm: at most 4.6 nm/s with a 2 kHz detector, 23 nm/s with 10 kHz, 230 nm/s with 100 kHz. The depth needs more than twice that margin again. The ring's own photon lifetime, $$Q\lambda/2\pi c$$ = 0.17 ns, never matters at these speeds.

**Wavelength calibration.** A swept laser reports its wavelength from an internal encoder or wavemeter, with absolute errors of picometres and small nonlinearities along the sweep; Lab 9's simulated files carry an offset of a few picometres on each sweep for this reason. A **gas cell** fixes the axis. A tap sends part of the laser through a cell of hydrogen cyanide (lines from 1530 to 1565 nm) or acetylene (1510–1540 nm) to a second detector in every sweep; the centres of the absorption lines are known absolutely, those of NIST's HCN reference SRM 2519a to 0.04–0.24 pm {% include cite.html keys="nistsrm2519a" %}. Fitting the line centres and mapping the reported wavelengths onto them, with an offset and a scale or a low-order polynomial, puts every sweep on the same axis to a fraction of a picometre; a fibre interferometer with a known FSR, recorded alongside, linearises the axis between the lines. Check, too, whether an instrument reports vacuum or air wavelengths: at 1550 nm they differ by about 0.42 nm, more than most of the shifts this chapter discusses.

<figure id="fig-40-7">
  <img src="{{ '/assets/figs/ch39_sweep.svg' | relative_url }}" style="width:660px" alt="(a) Fitted extinction of the 300 nm ring against points per linewidth on a log axis from 0.9 to 15: the median stays at 16.7 dB, but the band holding 90 percent of the fits widens from about 16.4 to 17.0 dB at 15 points to 9 to beyond 30 dB at 0.9 points, the 8 pm step. (b) Transmission in dB against wavelength minus resonance from minus 30 to 30 pm, seen through a 2 kHz detector: at 5 nm per second a sharp dip to about minus 15 dB at zero; at 40 nm per second a dip to about minus 6 dB shifted 2 pm to the red, and the same speed swept back shifted 2 pm to the blue; at 100 nm per second a broad dip to about minus 3 dB. (c) Linear transmission against wavelength minus the cold resonance from minus 20 to 60 pm at three powers in the bus: at 4 microwatts a Lorentzian at zero; at 27 microwatts the dip moves a few picometres red; at 89 microwatts the upward sweep follows a sloping triangle to about 12 pm and jumps back up, while the downward sweep, dashed, drops sharply near 9 pm.">
  <figcaption><span class="capnum">Figure 40.7.</span> <strong>Three ways a sweep misreads a high-Q ring</strong>, all for the 300 nm-gap ring of Table 13.1 (FWHM 7.35 pm, 16.7 dB). (a) Step: the extinction from Lorentzian fits (linear power, 1 % noise) against the number of samples per linewidth; the band holds 90 % of 400 fits with random sample positions. (b) Speed: the trace seen by a single-pole detector of 2 kHz bandwidth, which smears it over \(v/2\pi B\) towards where the sweep came from; sweeping back (dashed) shifts it the other way. (c) Power: the resonance heats itself, with an illustrative 30 % of the ring's loss turned into heat and 6.1 K/mW of thermal resistance; solid lines sweep up in wavelength, dashed lines down. Above about 45 µW in the bus the two directions differ: the ring is bistable. Drawn by <code>figsrc/ch39_extra.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 40.1 · Setting up the sweep for the 300 <span class="nc">nm</span> ring</div>

The 300 nm-gap ring is 7.35 pm wide. Find its resonances first with a coarse sweep: 1500–1600 nm in 8 pm steps at 40 nm/s is 12 500 points in 2.5 s. Then sweep ±0.25 nm around each resonance in 1 pm steps, seven points per linewidth.

For the speed, take a detector of 10 kHz bandwidth ($$\tau$$ = 16 µs). The lag must stay below 0.37 pm, so $$v < 2\pi \times 10^4\ \mathrm{Hz} \times 0.37\ \mathrm{pm} = 23$$ nm/s; at 20 nm/s with 1 pm steps the detector is read 20 000 times a second, every 50 µs, about three time constants, and the fine sweep takes 25 ms. Sweep it both ways once: if the dips differ by more than a fraction of a picometre, slow down.

For the power, keep the ring well below the self-heating threshold of Section 40.10 (45 µW in the bus in that model): 5 µW, −17 dBm at the laser through a 5.9 dB coupler (Lab 9), moves the resonance by about 0.6 pm. The light at the detector is then −28.9 dBm off resonance and −45.6 dBm at the bottom of the notch, still 16 dB above a −62 dBm floor. Record an HCN cell in every sweep, and hold the stage to ±0.01 K (0.74 pm at 74 pm/K). The ring's $$Q_L$$ then comes out to about 1 % and its resonance to about a picometre; with the standard settings (8 pm, 40 nm/s, 0 dBm) neither would.

</div>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A fast sweep that drags every resonance</div>

A sweep at 40 nm/s with a detector averaging over about 80 µs (2 kHz) reads the 300 nm ring 2 pm too red, 40 % too broad and 10 dB too shallow, and the error has the same sign for every resonance on the chip. A designer who fits such data finds Q values that are "consistently low" and resonances that are "consistently red", and blames the process. The test costs one extra sweep: measure in the other direction. A lag reverses sign with the sweep; a real feature does not.

</div>

## <span class="secnum">40.10</span>What else moves a measured spectrum: power, ranges and placement

**Self-heating of high-Q rings.** The light lost in a ring is partly absorbed, and the absorbed power heats the ring and moves its resonance red. A 10 µm strip ring on the openEBL stack (2 µm of buried oxide under 2.2 µm of cladding) has a thermal resistance of about 6.1 K/mW: the conductance of heat made in the strip, 2.6 W/(m·K) from a two-dimensional finite-volume model, around its 63 µm. That is an upper bound, since heat also spreads around the ring. At 74 pm/K ([Section 19.1]({% link chapters/19_thermal.md %})) a milliwatt of heat would move the resonance 450 pm, sixty linewidths of the 300 nm ring. How much of the loss becomes heat depends on how much is absorption rather than scattering; with an illustrative 30 %, the resonance moves 136 pm per milliwatt lost in the ring. At a few microwatts in the bus the resonance simply shifts, by 0.6 pm at 4.5 µW and 3.6 pm at 27 µW. Above about 45 µW (−13.5 dBm in the bus, −7.6 dBm at the laser through Lab 9's 5.9 dB coupler) the ring becomes **bistable** ([Figure 40.7](#fig-40-7)c): sweeping up in wavelength, the laser pushes the resonance ahead of itself and traces a triangle that ends in a jump; sweeping down, the dip appears late and narrow {% include cite.html keys="carmon2004,almeida2004" %}. At the 257 µW that a 0 dBm laser puts in the bus, the up-sweep drags the dip 34 pm and reads $$Q_L$$ as 74 500 instead of 211 000. At higher powers, two-photon absorption and its free carriers add their own loss and shift ([Chapter 7]({% link chapters/07_loss.md %})).

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A Q that depends on the laser power</div>

High-Q rings are measured at the laser power that suits the rest of the chip, often 0 dBm. In the model above that is nearly six times the bistability threshold of the 300 nm ring: its up-sweep drags the dip 34 pm red and reads $$Q_L$$ as 74 500, and the "loss" fitted from it is several times too high. Below the threshold the shape looks right, but the resonance still moves 0.13 pm per microwatt. Measure each high-Q ring at two powers 10 dB apart and in both sweep directions; if anything changes, lower the power until it does not, and quote the power with the result.

</div>

**Detector ranges.** A power meter covers its 60 dB or more in decade-wide gain ranges. If it changes range during a sweep, the trace shows steps of a fraction of a decibel and a glitch while the amplifier settles, and they sit at fixed powers (where the range changes), not at fixed wavelengths; on a fixed range set for the peak, deep notches are clipped at that range's floor and their extinction is underestimated. Sweep on a fixed range, and repeat the sweep on a more sensitive range for the notches, stitching the two where both are valid; most instruments can step the range between repeated sweeps automatically. A step that appears at the same power in every spectrum is the instrument.

**Fibre placement.** Re-landing a fibre array on grating couplers is repeatable because the 1 dB tolerances of [Table 40.1](#tab-40-1) are large: an optimisation that finds the peak to within ±0.25 µm leaves 0.011 dB, 0.5 µm costs 0.045 dB and 0.5° of tilt 0.03 dB. Measure the repeatability once by landing ten times on a loopback; it is typically a few hundredths of a decibel. Edge couplers are another matter: their ±0.6 µm tolerance makes every landing an active alignment, and an array must hold all its channels at once (Section 40.8, [Lab 14]({% link labs/lab14_coupling.md %})).

**An uncertainty budget.** [Table 40.2](#tab-40-2) adds these terms for the two numbers most often read from a passive spectrum. The insertion loss of one device, de-embedded with one loopback, is uncertain by about ±0.4 dB, and almost all of it is the difference between two pairs of couplers, which no care at the bench removes; averaging several loopbacks and reading the fringes over a few nanometres brings it to about ±0.3 dB. A resonance wavelength, with a gas cell on the axis, is limited by the stage temperature (±0.1 K is ±7.4 pm) and by self-heating; held to ±0.01 K at 5 µW in the bus, it is good to about a picometre. Losses are better measured as the slope of a cutback or from a ring's linewidth ([Chapter 41]({% link chapters/41_analysis.md %})), which none of the coupler terms affects.

**Table 40.2. An uncertainty budget for a passive measurement** (one standard deviation; independent terms added in quadrature). Sources: Lab 9 (coupler scatter 0.25 dB per pair, ripple 0.27 dB peak to peak), Table 40.1, Section 19.1, NIST SRM 2519a, Section 40.9 and above; terms marked illustrative are typical of a well-run bench, not instrument specifications.
{: .tabcaption #tab-40-2 }

| Term | Insertion loss of one device | Resonance wavelength |
|---|---|---|
| couplers: device's pair against the loopback's | 0.35 dB | — |
| fringes, read at one wavelength in both spectra | 0.14 dB | — |
| fibre re-landing, twice (illustrative) | 0.04 dB | — |
| laser power, with a reference detector; detector linearity; polarisation (illustrative) | 0.01, 0.02, 0.02 dB | — |
| stage temperature, ±0.1 K | — | 7.4 pm |
| laser wavelength: without a reference (illustrative) / against an HCN cell | — | a few pm / 0.3 pm |
| detector lag, 40 nm/s with 10 kHz, one direction | — | 0.6 pm |
| self-heating at 25 µW in the bus (model of this section) | — | 3.4 pm |
| the fit | — | 0.1 pm |
| **total** (with an HCN cell) | **0.38 dB** | **8.2 pm** |

## <span class="secnum">40.11</span>Electrical measurements on the bench

**Four-wire heater measurements.** A heater's resistance and its power are only as good as the voltage measured across it. Probe needles add a contact resistance of an ohm or more each, which changes as they scrub the pad, and the leads add more. Applied Nanotools' heater layer is 200 nm of TiW at 3.03 Ω per square {% include cite.html keys="antnanosoi" %}, so a heater 2 µm wide and 100 µm long is 50 squares, 152 Ω. With 2 Ω on each of two needles (illustrative), a two-wire reading is 2.6 % high, and so is a $$P_\pi$$ computed from the source's voltage and current, with ±0.9 % of scatter from one landing to the next. A **four-wire** (Kelvin) measurement forces the current through one pair of needles and senses the voltage with another, so the needles and leads drop out: it needs pads large enough for two needles each, or Kelvin probes. It also gives the heater's own resistance at every power, which changes as the heater warms. The same layer allows at most 50 mA/µm², 20 mA in this heater (61 mW), and 25.6 mW needs 13 mA, 65 % of that: set the source's current compliance below the limit before landing.

**A dark box for dark current.** A germanium photodiode's dark current is nanoamperes to microamperes ([Section 22.4]({% link chapters/22_pd.md %}#224dark-current-and-noise)), 100 nA in Worked Example 22.2, and light is easily larger. A probe station's microscope lamp can put of order 1 mW/mm² on the chip (illustrative); on the 15 × 4 µm detector of Worked Example 22.1 that is 60 nW, about 30 nA at an assumed 0.5 A/W for visible light, comparable with the dark current being measured. Light also reaches the detector through the fibre and the grating coupler. Measure dark current in a closed, dark enclosure with the lamp off and the laser off or the fibre lifted, on guarded cables with enough integration time for the nanoampere range, and check by switching the lamp on: if the current moves, it was not dark current.

**ESD.** Junctions are the parts of a chip that static destroys: photodiodes, modulators and above all lasers, whose thin active layers fail at discharges a person does not feel {% include cite.html keys="js001,zhang2023esd" %}. Ground the chuck and yourself (wrist strap, dissipative mat), use an ioniser where the air is dry, land and lift probes with the source outputs off or at zero, discharge cables before connecting them, and never switch a range or a connection with current flowing. For lasers, add a current compliance below the absolute maximum, ramp the current slowly, and keep reverse bias to the few volts the data sheet allows.

## <span class="secnum">40.12</span>High-speed and laser measurements in more depth

**Calibrating the RF path.** A vector network analyser measures at its own ports, not at the probe tips, and everything in between, cables, bias tee and probe, attenuates and delays the signal more at higher frequencies. **Calibration** moves the reference planes to the probe tips by measuring known standards on an impedance-standard substrate. **SOLT** uses a short, an open, a matched load and a thru, lumped standards whose small parasitics are specified. **TRL** uses a thru, a reflect (any well-repeatable short or open) and one or more lines on the same substrate, whose impedance defines the reference; it needs no precisely known lumped standards and suits on-wafer measurements at high frequency, and several lines of different length extend it over a wide band {% include cite.html keys="engen1979,marks1991" %}. For electro-optic and opto-electronic S-parameters, the lightwave component analyser's optical transmitter or receiver comes with the maker's calibration, and the electrical side is calibrated as above. Skipping it is not a small error: an uncorrected path that loses 2 dB at 40 GHz (growing as $$\sqrt{f}$$, like a cable's skin loss) makes a 24 GHz single-pole response read 16.7 GHz, and 1 dB makes it read 20.0 GHz. The calibrated $$S_{11}$$ also gives the device's impedance, and from it the RC limit that [Section 41.12]({% link chapters/41_analysis.md %}#4112laser-and-photodiode-data) uses to separate the RC and transit-time limits of a photodiode.

**Pulsed and CW L–I–V.** A laser measured with direct current heats itself by $$\Delta T = Z_\mathrm{th}(IV - P_\mathrm{out})$$ (Section 28.6). For the laser of [Figure 40.4](#fig-40-4) (19 mA, 0.21 W/A per facet, 0.85 V and 5 Ω) on a silicon chip with the 80 K/W and $$T_0$$ = 60 K of Worked Example 28.1, the CW threshold is 19.47 mA, 2.5 % above the 19.00 mA of a measurement without heating, because the junction is already 1.5 K warm at threshold; at 100 mA it is 8.2 K warm and gives 3.4 % less power, and at higher currents it rolls over. A **pulsed** L–I–V drives short current pulses at a low duty cycle, so that the junction has no time to warm, and samples the light with a gated detector. Comparing the two measures the thermal impedance itself {% include cite.html keys="paoli1975" %}: $$Z_\mathrm{th} = T_0\ln(I_\mathrm{th,CW}/I_\mathrm{th,pulsed})/P_\mathrm{diss}$$ returns the 80 K/W. A **kink** is a sudden change of slope in the L–I curve: a change of lateral mode, a hop between longitudinal modes, spatial hole burning, or light reflected back into the laser ([Section 26.5]({% link chapters/26_dynamics.md %})), including reflections from a silicon circuit. Kinks show far more clearly in the derivative $$dL/dI$$ than in the curve itself (Section 41.12); measure the spectrum at the kink current to find which, and keep an isolator in the path so that the bench's reflections do not make kinks of their own.

**Measuring the linewidth by delayed self-heterodyne.** An optical spectrum analyser resolves a few picometres at best, hundreds of megahertz or more, far coarser than a laser's linewidth. The **delayed self-heterodyne** method splits the laser into two arms, delays one by a long fibre, shifts the frequency of the other by tens of megahertz with an acousto-optic modulator, and beats the two on a photodiode {% include cite.html keys="okoshi1980" %}. If the delay is much longer than the coherence time $$\tau_c = 1/(\pi\Delta\nu)$$, the two fields are uncorrelated, and the beat at the shift frequency, seen on an electrical spectrum analyser, is the autocorrelation of the laser's spectrum: for a Lorentzian line of width $$\Delta\nu$$, a Lorentzian of width $$2\Delta\nu$$. The Chapter 25 laser of Section 26.4, 2.1 MHz wide, has $$\tau_c$$ = 154 ns, so six coherence times need 0.92 µs, 189 m of fibre; with only one coherence time (31 m) the beat carries fringes and its width reads 7.0 MHz instead of 4.2 ([Figure 40.8](#fig-40-8)). A 100 kHz laser needs 3.9 km and a 10 kHz laser 39 km, which is where shorter, sub-coherent delays with a fit to the fringes {% include cite.html keys="richter1986" %}, or a beat against a narrower reference laser, take over. Technical (1/f) frequency noise broadens the centre of the beat into a Gaussian-like core {% include cite.html keys="mercer1991" %}, so the intrinsic width is read from the Lorentzian wings: the full width of the beat at −20 dB is $$2\sqrt{99}\,\Delta\nu$$, so $$\Delta\nu = W_{-20\,\mathrm{dB}}/19.9$$ (41.8 MHz gives 2.10 MHz).

<figure id="fig-40-8">
  <img src="{{ '/assets/figs/ch39_dsh.svg' | relative_url }}" style="width:640px" alt="(a) Beat spectrum in dB against frequency minus the shift frequency from minus 30 to 30 MHz for a 2.1 MHz laser with delays of half, one and six coherence times: the six-coherence-time curve is a smooth Lorentzian; the shorter delays give broader cores with fringes in the wings; a dotted line marks minus 20 dB. (b) Delay fibre needed for six coherence times, on log axes, against laser linewidth from 1 kHz to 20 MHz: a falling straight line, with points at 2.1 MHz, 189 m, and 100 kHz, 3.9 km.">
  <figcaption><span class="capnum">Figure 40.8.</span> <strong>Delayed self-heterodyne linewidth measurement.</strong> (a) The beat spectrum of a 2.1 MHz Lorentzian laser (coherence time 154 ns) for delays of 0.5, 1 and 6 coherence times, from the transform of \(e^{-2\pi\Delta\nu\min(\lvert s\rvert,\tau_d)}\), with the coherent peak at the shift frequency left out. Only the long delay gives the Lorentzian of width \(2\Delta\nu\) = 4.2 MHz; short delays broaden the core and add fringes. The full width at −20 dB, divided by 19.9, gives the linewidth. (b) The fibre (group index 1.468) needed for a delay of six coherence times. Drawn by <code>figsrc/ch39_extra.py</code>.</figcaption>
</figure>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Trust a spectrum when every number read from it has an error bar smaller than the one you need, and each artefact that could bias it has been checked. For the narrowest resonance on the first chip, 7.35 pm wide, that means at least four to five samples per linewidth (1 pm, not the standard 8 pm), a lag $$v/2\pi B$$ below a twentieth of the linewidth (20 nm/s with a 10 kHz detector) checked by sweeping both ways, a power in the bus well below the self-heating threshold (a few microwatts, checked at two powers 10 dB apart), a gas cell on the wavelength axis and the stage temperature held and recorded (0.1 K is 7.4 pm). It also means accepting what the bench cannot remove: one device against one loopback is uncertain by about ±0.4 dB in absolute loss, almost all of it coupler-to-coupler variation. The decision for a tester: set the sweep from the narrowest linewidth on the chip, not from habit; quote resonance wavelengths with the stage temperature and the reference, and losses as slopes of cutbacks or ring widths with their error bars, never as a single de-embedded insertion loss.

</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

- [VM-Lab game: Illuminator (build a sensing circuit)](https://s3.amazonaws.com/vmlab-app-2/Main/index.html) {% include cite.html keys="vmlab" %}
- The facet-attached microlens demo of [Section 18.5]({% link chapters/18_fiberarrays.md %}): compare a lensed fibre with lenses on both the chip and the fibre.
- Foundry services have begun to offer printed lenses on edge-coupler chips, with matching lensed fibres, as a fabrication option; see, for example, [Applied Nanotools: NanoSOI process specifications](https://www.appliednt.com/nanosoi/sys/resources/specs/) (facet-attached micro lens).

</div>

## Reading

{% include reflist.html keys="siepiclab,openebl,phot1x,chrostowski2015,xu2023faml,trappen2020,nistsrm2519a,carmon2004,engen1979,okoshi1980,mercer1991" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Passive setup: swept tunable laser, polarisation control, fibre array, synchronised detectors and a temperature-controlled stage.
- Automated probe stations need design-for-test layouts; SiEPIClab is open source.
- De-embed the couplers with a loopback or a fitted envelope; trust relative quantities more than absolute losses.
- Lasers: LIV, spectrum and SMSR, RIN and linewidth; high-speed devices: S-parameters, eyes and BER.
- Wafer-scale testing with grating couplers maps the process variation before dicing.
- Edge couplers are tested with lensed fibres or lensed fibre arrays: 2.5 µm spots need about ±0.6 µm on every channel at once. Printed lenses on the chip and the fibres widen that to about ±6 µm, at the cost of angle tolerance.
- Sweep with at least four to five points per linewidth, keep the detector's lag $$v/2\pi B$$ below a twentieth of the linewidth and check it by sweeping both ways, and reference the wavelength to a gas cell.
- High-Q rings heat themselves: the 300 nm-gap ring shifts about 0.13 pm per microwatt in the bus and turns bistable at tens of microwatts in an illustrative model; measure at two powers. One device against one loopback is uncertain by about ±0.4 dB; a resonance by 7.4 pm per 0.1 K of stage.
- Measure heaters with four wires, dark currents in the dark, and treat every junction as ESD-sensitive; calibrate the RF path to the probe tips, and compare pulsed and CW L–I–V to see self-heating.
- A delayed self-heterodyne beat is twice the linewidth only if the delay exceeds several coherence times (189 m of fibre for 2.1 MHz); read the width at −20 dB and divide by 19.9.

</div>

## Check yourself

{% include quiz.html %}
