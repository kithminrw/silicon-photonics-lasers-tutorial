---
title: "41. Data Analysis"
parent: "Part IX · Fabrication, Testing and Data Analysis"
nav_order: 41
permalink: /part-9/ch41/
chapter: 41
---

# <span class="chapnum">Chapter 41</span>Data Analysis

Turning raw spectra into numbers you can trust: loss, group index, Q and coupling, with their statistics.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- remove the grating-coupler envelope from measured spectra;
- extract propagation loss from cutback data with uncertainties;
- extract the group index from interferometers and rings;
- fit ring resonances and Bragg gratings, and recognise when a fit is ambiguous;
- analyse variability across a wafer and feed it back into compact models;
- read the width and thickness back from the measured indices, and thresholds, slopes, responsivities and bandwidths from laser and photodiode data.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How do you extract physical parameters, with error bars, from measured spectra?

</div>

## <span class="secnum">41.1</span>Data formats and open datasets

A passive measurement is a table of wavelength against detected power, usually in dBm, for each detector channel and each structure, with metadata: the structure's label and position, the laser power, the temperature, the polarisation. The openEBL runs return their data this way, as files on a UBC file share linked from each run's repository, next to the layouts that produced them {% include cite.html keys="openebl" %}. Because the designs are open too, anyone can compare measurement with intent: the most useful dataset there is for learning analysis. The UBC ELEC 413 repositories add laser data ([Chapter 28]({% link chapters/28_lasersonsi.md %})). [Lab 9]({% link labs/lab09_analysis.md %}) does the work of Sections 41.2 to 41.5 step by step, on simulated openEBL files whose true values are known, and shows how to run the same code on a real run's data.

## <span class="secnum">41.2</span>Calibrating out the grating couplers

The first step is always the same ([Chapter 40]({% link chapters/40_testing.md %})): subtract, in decibels, the loopback measured on the same chip, or a smooth envelope fitted to the device's own spectrum away from its features. A low-order polynomial (in dB against wavelength) fitted to the loopback's peak region works well ([Figure 41.1](#fig-41-1)); outside the couplers' band, where the signal approaches the noise floor, the data are discarded. What remains is the device's response, with residual fringes and noise. Fitting the envelope to the device itself needs care: it must follow only the slow variation, never the features being measured.

<figure id="fig-41-1">
  <img src="{{ '/assets/figs/ch40_calib.svg' | relative_url }}" style="width:600px" alt="(a) Synthetic detected power from 1500 to 1600 nm: the loopback is a smooth arch peaking at minus 8 dBm near 1550 nm, with a dashed third-order fit over 1512 to 1581 nm; the device spectrum follows the same arch with deep MZI fringes about 5.7 nm apart; outside the fit window the regions are shaded and marked discarded. (b) The device minus the fit, plotted only inside the window: fringes peaking near 0 dB and dipping to about minus 28 dB, with peaks drifting from slightly above 0 dB at short wavelengths to about minus 1 dB at long ones.">
  <figcaption><span class="capnum">Figure 41.1.</span> <strong>Calibrating a measured spectrum</strong> (synthetic data). (a) An unbalanced MZI (\(\Delta L\) = 100 µm, as in Chapter 33) between two grating couplers, and the loopback on the same chip, swept with 0 dBm of laser power. A third-order polynomial is fitted to the loopback where it is within 10 dB of its peak (1512–1581 nm); outside, little light passes and the MZI's troughs sink towards the detector floor, so those data are discarded. (b) The device spectrum minus the fit, in dB: the MZI alone, with residual fringes and a tilt of about 1 dB, because the device's couplers here differ slightly from the loopback's (centre 1.5 nm away, 0.15 dB more loss). Drawn by <code>figsrc/ch40_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">41.3</span>Propagation loss by cutback

Measure waveguides of several lengths with the same couplers and bends; the insertion loss grows linearly with length, and the slope is the propagation loss ([Chapter 7]({% link chapters/07_loss.md %})). A least-squares fit of loss against length gives the slope with a standard error

$$\sigma_\alpha = \frac{\sigma_y}{\sqrt{\sum_i (L_i - \bar L)^2}},$$

where $$\sigma_y$$ is the scatter of the points about the line, mostly coupler-to-coupler variation. The lever is the spread of lengths: a few centimetres of spiral resolve a few tenths of a dB/cm where a few millimetres cannot. Fitting at each wavelength gives the loss spectrum ([Figure 41.2](#fig-41-2)). The cutback demo of [Chapter 7]({% link chapters/07_loss.md %}) shows the error bar shrinking as the lengths spread.

<figure id="fig-41-2">
  <img src="{{ '/assets/figs/ch40_cutback.svg' | relative_url }}" style="width:600px" alt="(a) Synthetic transmission spectra from 1520 to 1580 nm of four spirals 0.5, 1.5, 2.5 and 3.5 cm long: parabolic grating-coupler envelopes peaking near 1550 nm, about 2 dB apart per centimetre, with small fringes. (b) Loss fitted at each wavelength: for spirals of 0.5 to 3.5 cm a blue line near 2 dB/cm with a narrow error band; for spirals of 1 to 4 mm an amber line wandering between 0 and 2 dB/cm inside a band several dB/cm wide; a dotted line marks the true 2.0 dB/cm.">
  <figcaption><span class="capnum">Figure 41.2.</span> <strong>Cutback, wavelength by wavelength</strong> (synthetic data). (a) Four spirals with the same couplers; each structure's couplers differ a little in loss and centre wavelength (0.3 dB scatter, illustrative). (b) A least-squares fit of loss against length at every wavelength gives the loss spectrum, shown ±1 standard error. With lengths of 0.5–3.5 cm, \(\sum(L_i-\bar L)^2\) = 5 cm² and \(\sigma_\alpha\) ≈ 0.13 dB/cm, so the 2.0 dB/cm loss is resolved; with 1–4 mm it is 0.05 cm², \(\sigma_\alpha\) ≈ 1.3 dB/cm, and the coupler scatter, which varies slowly with wavelength, biases the whole spectrum. Drawn by <code>figsrc/ch40_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">41.4</span>Group index from interferometers and rings

The fringe spacing of an unbalanced MZI and the free spectral range of a ring both give the group index directly:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Group index from a measured FSR</div>

$$n_g = \frac{\lambda^2}{\mathrm{FSR}\cdot\Delta L}\ \ \text{(MZI)}, \qquad n_g = \frac{\lambda^2}{\mathrm{FSR}\cdot L}\ \ \text{(ring of circumference } L\text{)}$$

</div>

Finding the peaks or troughs automatically, measuring their spacing, and plotting $$n_g$$ against wavelength gives the dispersion too ([Figure 41.3](#fig-41-3)). The measured group index is one of the best checks of the fabricated cross-section, since it depends on the width and thickness ([Chapter 6]({% link chapters/06_soi.md %})). Two MZIs with different $$\Delta L$$ separate the arms' drawn length difference from any extra delay that the splitters, bends or routing add to one arm.

**Why two MZIs.** The fringe spacing measures the whole difference in group delay between the arms, $$\lambda^2/\mathrm{FSR} = n_g\Delta L + \delta$$, where $$\delta$$ (a length times an index) collects everything besides the drawn extra length that delays one arm more than the other: bends or tapers that differ between the arms, a splitter or combiner whose two outputs differ in phase dispersion, an arm that came out a little wider. One MZI cannot tell $$n_g$$ from $$\delta$$: a single micrometre of extra strip in one arm ($$\delta$$ = 4.18 µm) makes an MZI with $$\Delta L$$ = 100 µm read $$n_g$$ = 4.226 and one with 200 µm read 4.205, instead of 4.184. Plotted against $$\Delta L$$, the two values of $$\lambda^2/\mathrm{FSR}$$ lie on a line whose slope is $$n_g$$ and whose intercept is $$\delta$$ ([Section 41.10](#4110error-bars-for-the-group-index-the-couplers-and-the-splitters)). The splitters' imbalance, by contrast, does not move the fringes at all: it sets their depth, which measures the split ratio instead. [Lab 9]({% link labs/lab09_analysis.md %}) (Checkpoint B) finds $$n_g$$ = 4.1840 ± 0.0004 from one MZI of simulated data.

<figure id="fig-41-3">
  <img src="{{ '/assets/figs/ch40_ng.svg' | relative_url }}" style="width:600px" alt="(a) The calibrated MZI response from 1535 to 1565 nm with five troughs near minus 28 dB marked by open red circles, and an arrow marking the spacing between two troughs as the FSR. (b) Group index against wavelength from 1515 to 1580 nm: points from the measured FSRs scatter between 4.176 and 4.188 around a rising straight femwell line through 4.184 at 1550 nm.">
  <figcaption><span class="capnum">Figure 41.3.</span> <strong>Group index from the fringe spacing</strong> (synthetic data, the calibrated MZI of Figure 41.1). (a) Troughs are found automatically as local minima of the lightly smoothed trace, refined with a parabola. (b) Each pair of neighbouring troughs gives \(n_g = \lambda^2/(\mathrm{FSR}\cdot\Delta L)\): 13 troughs, FSRs of 5.5–5.95 nm, \(n_g\) between 4.176 and 4.188, scattered about the femwell group index of the 500 × 220 nm strip (4.184 at 1550 nm, rising by 0.17 per µm of wavelength). The scatter of a few thousandths comes from locating the troughs; the dispersion is just visible above it. Drawn by <code>figsrc/ch40_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">41.5</span>Fitting ring resonances

A ring's through-port resonance contains its round-trip loss $$a$$ and its self-coupling $$t$$ ([Chapter 13]({% link chapters/13_rings.md %})). Fitting the all-pass formula, after calibration, extracts them, and from them the propagation loss, the coupling and the Q, from a device a fraction of a millimetre long {% include cite.html keys="shi2012" %}. The fit has a catch: the formula is symmetric in $$a$$ and $$t$$, so every resonance has two equally good solutions, one under-coupled and one over-coupled. Section 13.5 lists the ways to resolve it: a series of rings with different gaps (the coupling changes, the loss does not; [Figure 41.4](#fig-41-4)), an add-drop ring, or the phase response. [Section 41.9](#419fitting-a-ring-resonance-step-by-step) sets out the fit itself {% include cite.html keys="mckinnon2009" %}, step by step: window and baseline, starting guesses, weighting, loaded and intrinsic Q, and split resonances; Lab 9 (Checkpoints C and D) runs it on three simulated rings.

**Try it.** Fit a noisy resonance and look at the misfit map: two valleys, mirrored about critical coupling. Add noise and see the valleys broaden.

{% include demos/ringfit.html %}

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 41.1 · Telling the two solutions apart</div>

Suppose three rings of 10 µm radius with gaps of 200, 250 and 300 nm are fitted (illustrative numbers). Each gives two solutions. In one set the losses are 2.1, 1.9 and 2.0 dB/cm and the couplings fall steeply with the gap; in the other the "losses" are 8.6, 3.6 and 1.5 dB/cm and the "couplings" barely change. Loss cannot depend on a coupling gap several micrometres from most of the ring, so the first set is the physical one, here close to the 2 dB/cm and the couplings of [Table 13.1]({% link chapters/13_rings.md %}#tab-13-1).

</div>

<figure id="fig-41-4">
  <img src="{{ '/assets/figs/ch40_ringgap.svg' | relative_url }}" style="width:600px" alt="(a) Synthetic through-port resonances of three 10 micrometre rings over plus and minus 40 pm: the 200 nm gap gives a broad dip to about 0.37, the 250 nm gap a narrower dip to about 0.1, the 300 nm gap the narrowest and deepest dip, near 0.02; noisy points with fitted curves. (b) Fitted loss against gap for the two solutions: solution 1 flat at 2.1, 1.9 and 2.0 dB/cm; solution 2 falling from 8.6 to 3.6 to 1.5 dB/cm. (c) Fitted power coupling against gap: solution 1 falling from 1.24 to 0.52 to 0.22 percent; solution 2 nearly flat near 0.3 percent.">
  <figcaption><span class="capnum">Figure 41.4.</span> <strong>Telling the two solutions apart with a gap series</strong> (Worked Example 41.1, illustrative numbers, synthetic data). (a) Through-port resonances of the three rings with their fits: the 200 nm gap is over-coupled (broad, 4 dB deep), the 300 nm gap slightly under-coupled (narrow, 17 dB deep). Each curve is fitted equally well by \((a, t)\) and by \((t, a)\). (b) The fitted loss: solution 1 stays near 2 dB/cm, solution 2 changes nearly six-fold with the gap. (c) The fitted coupling: solution 1 falls steeply with the gap, from 1.24 to 0.22 %, as a coupler should; solution 2 barely changes. Solution 1 is the physical one. Drawn by <code>figsrc/ch40_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">41.6</span>Bragg-grating parameters

A Bragg grating's reflection or transmission spectrum gives its centre wavelength, which tracks $$n_\mathrm{eff}$$, and its stop-band width, which gives the coupling coefficient ([Chapter 14]({% link chapters/14_bragg.md %}), [Figure 41.5](#fig-41-5)):

$$\kappa \approx \frac{\pi n_g\,\Delta\lambda}{\lambda^2}\quad (\kappa L \gg 1).$$

Fitting the full transfer-matrix model to the spectrum extracts κ, $$n_\mathrm{eff}$$ and the loss together, and checks the assumption of a uniform grating. A sidewall grating's measured κ is usually smaller than the drawn corrugation predicts, because lithography rounds the small teeth.

<figure id="fig-41-5">
  <img src="{{ '/assets/figs/ch40_bragg.svg' | relative_url }}" style="width:600px" alt="(a) Synthetic reflection spectrum in dB of a uniform Bragg grating from 1530 to 1560 nm: a flat-topped stop band at 0 dB between dotted lines at its first nulls, 7.5 nm apart, with many side lobes falling from minus 10 dB on either side and nulls cut by a noise floor near minus 40 dB. Labels: centre 1547.4 nm gives n_eff = lambda over 2 Lambda = 2.441; kappa approximately pi n_g delta lambda over lambda squared = 41 per mm. (b) The ratio of the simple estimate of kappa to the true kappa against kappa L on a log axis, falling from above 3.5 near kappa L of 0.8 towards 1; marked points: Example 14.2 at kappa L 1.2 with a factor 2.81, and panel a at kappa L 12.7 with 1.03.">
  <figcaption><span class="capnum">Figure 41.5.</span> <strong>Reading κ and \(n_\mathrm{eff}\) from a Bragg spectrum</strong> (synthetic data, illustrative grating: 1000 periods of 317 nm, κ = 40 mm⁻¹, \(n_\mathrm{eff}\) 0.008 below the plain strip's). (a) The first nulls beside the stop band are 7.5 nm apart; their centre, 1547.4 nm, gives \(n_\mathrm{eff} = \lambda/2\Lambda\) = 2.441, and the simple formula with \(n_g\) = 4.18 gives κ ≈ 41 mm⁻¹. (b) The formula overestimates κ by \(\sqrt{1 + (\pi/\kappa L)^2}\), the finite-length factor of Chapter 14: 3 % for this grating (κL = 12.7), but a factor 2.8 for the weak grating of Example 14.2 (κL = 1.2), where \(\kappa = \sqrt{(\pi n_g\Delta\lambda/\lambda^2)^2 - (\pi/L)^2}\) must be used instead. Drawn by <code>figsrc/ch40_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">41.7</span>Statistics across a wafer

One device is an anecdote; a wafer map is data. Measuring the same structure on every die gives distributions of resonance wavelength, loss, coupling and group index ([Chapter 39]({% link chapters/39_variation.md %})). Their means show the fabrication bias, their spreads the variation, and their spatial patterns the cause. Splitting the variation into wafer-scale and within-die parts tells the designer what tuning must absorb and what matching can achieve ([Figure 41.6](#fig-41-6)). Correlations matter too: if the group index and the resonance shift together, both point to the thickness.

<figure id="fig-41-6">
  <img src="{{ '/assets/figs/ch40_wafer.svg' | relative_url }}" style="width:600px" alt="(a) Synthetic ring-resonance shifts of 113 dies against their distance from the wafer centre, rising from about minus 6 nm at the centre to plus 5 nm at the edge, with a fitted parabolic bowl and a shaded band of plus and minus 1.1 nm around it. (b) Histograms of the shifts about their mean: all variation spreads from minus 6 to plus 6 nm with sigma 2.9 nm; after the bowl is removed the residuals cluster within about plus and minus 2.5 nm with sigma 1.1 nm.">
  <figcaption><span class="capnum">Figure 41.6.</span> <strong>Splitting wafer variation</strong> (synthetic data). Ring resonances on 113 dies of a 200 mm wafer, generated with the variations of Worked Example 39.1 (6 nm of thickness and of width from centre to edge, plus a random width scatter of σ = 1.5 nm) and the sensitivities 0.6 and 1.4 nm per nm. (a) A bowl fitted against the die's radius captures the wafer-scale part, 11.6 nm from centre to edge, which tuning must absorb. (b) What remains, σ = 1.1 nm, is mostly the random width scatter (0.9 nm alone) plus small tilts: the die-to-die part, which matching and tuning margins must cover. Drawn by <code>figsrc/ch40_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">41.8</span>Back to compact models

The final step closes the loop of [Chapter 33]({% link chapters/33_flow.md %}). The measured effective and group indices, losses and coupling against gap are fitted into compact models with their variation (means, spreads, corners), which the next design uses. The extracted width bias goes into the layout itself, as a corrected drawing. Each tape-out makes the models better, and the next design more likely to work first time.

**What goes into the models.** Each compact model of [Section 32.7]({% link chapters/32_design.md %}#327compact-models-and-their-validity) has a few parameters that the structures of this chapter measure. A waveguide needs $$n_\mathrm{eff}(\lambda)$$ and $$n_g(\lambda)$$, two or three polynomial coefficients about 1550 nm from ring resonances and fringe spacings, and a loss from cutbacks and ring fits. A coupler needs $$\kappa^2$$ against gap and wavelength, from a gap series; a grating coupler its peak loss, centre and 1 dB width, from loopbacks (Section 41.10); a ring all of these. Each parameter is stored with its mean, its spread split by scale (wafer, die and within die, Section 41.7) and its correlations with the others, because one width or thickness error moves $$n_\mathrm{eff}$$, $$n_g$$ and $$\kappa^2$$ together. A circuit Monte Carlo then draws them consistently, with neighbouring devices correlated as their separation dictates ([Section 39.5]({% link chapters/39_variation.md %}#395measuring-the-variation)) {% include cite.html keys="lu2017variability" %}.

**Fit with error bars, then predict before you use.** A compact model is a fit, and its parameters carry the error bars and the covariance of that fit. Its value lies in predicting devices that were not measured, so test it on one before relying on it: fit on some of the structures, predict another, measure it (Worked Example 41.2).

**Bias back into the layout.** What the layout can correct, it should. A width found 4 nm narrower than drawn (Section 41.11) becomes a drawn bias of +4 nm in the next layout, or a corrected width in the PDK's cells; a coupler barely needs it, since a bias widens its strips as it narrows its gap and the two nearly cancel ([Section 39.3]({% link chapters/39_variation.md %}#393how-devices-feel-it)). The thickness cannot be drawn away; it goes into the models, and into the tuning budget.

**Validate and record.** Keep with every model the conditions it was fitted under: temperature, polarisation, sweep settings, the fit and its weighting, the run and the wafer. A model holds for the process it came from until the process changes: Applied Nanotools' sidewalls went from 82° to 88° in 2021 {% include cite.html keys="antnanosoi" %}, which, had the bottom width stayed the same, moved the width at mid-height of every waveguide by about 23 nm, and with it every width-sensitive device.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 41.2 · A coupler model from the gap series</div>

The three rings of [Lab 9]({% link labs/lab09_analysis.md %}) (Checkpoint D) give couplings of 1.250, 0.520 and 0.214 % at gaps of 200, 250 and 300 nm, with error bars of about 1 % (3 % for the weakest). Coupling falls exponentially with the gap ([Chapter 9]({% link chapters/09_couplers.md %})), so fit a straight line to $$\ln\kappa^2$$, weighting each point by its error:

$$\ln\kappa^2 = -0.861 - 0.01760\,g\ [\mathrm{nm}],$$

a fall of 5.81 ± 0.15 times per 100 nm (the Chapter 9 model gives 5.75). The fit's covariance gives each prediction an error bar: $$\kappa^2$$ = 0.806 ± 0.007 % at 225 nm and 0.334 ± 0.005 % at 275 nm. With the measured loss of 2.01 dB/cm, critical coupling needs $$\kappa^2 = 1 - a^2$$ = 0.29 %, at a gap of 283.0 ± 0.9 nm; ±0.01 dB/cm of loss moves it by only 0.3 nm.

Across a wafer the model holds well. Section 39.3's sensitivities change $$\kappa^2$$ by 2 % for one sigma of thickness (1.4 nm), the same as 1.1 nm of gap, and by 1.3 % for a bias of 5 nm on each edge. The decision: draw the next run's critical-coupling ring at 283 nm, with neighbours at 275 and 290 nm in case the loss differs, and keep one ring at a gap the model has not seen as a check on it.

</div>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Your first chip</div>

From one openEBL chip: the coupler envelope from the loopback; the propagation loss from the cutback spirals; the group index from the MZIs' fringes and the rings' FSRs; the loss and coupling of each ring gap, resolved by the gap series; the Bragg grating's κ. Then compare each with the femwell numbers of [Chapter 6]({% link chapters/06_soi.md %}) and the models of Chapters 9–14.

</div>

## <span class="secnum">41.9</span>Fitting a ring resonance step by step

Section 41.5 fits the all-pass formula to a resonance. In practice the fit is a procedure, and each step changes the answer. [Lab 9]({% link labs/lab09_analysis.md %}) codes it; here are the reasons and the numbers, for the rings of [Table 13.1]({% link chapters/13_rings.md %}#tab-13-1) with Lab 9's noise: 1 % of the power on every point and 0.1 pm of wavelength jitter.

**Window and baseline.** Cut a window of about ±10 to 12 linewidths around the resonance, and fit a baseline with it, a straight line or a parabola in decibels, because the couplers' envelope and the end of a fringe tilt it. A narrower window leaves the baseline undefined; a much wider one lets in fringes and neighbouring features.

**Starting guesses.** Take them from the data: the lowest point of a lightly smoothed trace gives the position and the depth $$D$$, the width where it crosses half the depth gives the FWHM $$w$$, and the window's edges the baseline. For the all-pass model the width and the depth give both $$(a, t)$$ pairs directly. With $$F = \pi w/\mathrm{FSR}$$, $$\sqrt{at} = (\sqrt{F^2 + 4} - F)/2$$ and $$\lvert a - t\rvert = \sqrt{T_\mathrm{min}}\,(1 - at)$$, and the larger root is $$a$$ for one solution and $$t$$ for the other ([Lab 9]({% link labs/lab09_analysis.md %}), Section L9.4). Start one fit from each: a nonlinear fit converges to the solution nearest its start, and the two fit equally well.

**Weighting.** A fit in linear power and a fit in decibels weight the points differently, and each is good at a different parameter ([Figure 41.7](#fig-41-7)a). For the 300 nm ring, 400 fits in linear power give the FWHM to ±0.069 pm and the extinction to ±1.4 dB; in decibels, ±0.16 pm and ±0.61 dB. For a 30 dB notch the linear fit's extinction scatters by ±13 dB and averages 35 dB, while the decibel fit's scatters by ±2.7 dB. In linear power the few points at the bottom of a deep notch carry almost no weight; in decibels the jitter on the steep sides gives them large errors that steer the width. The cure is to weight each point by its own noise, $$\sigma_i^2 = (0.01\,T_i)^2 + (0.1\ \mathrm{pm}\times dT/d\lambda)^2 + \sigma_\mathrm{floor}^2$$: the 300 nm ring then gives ±0.058 pm and 16.65 ± 0.54 dB (true 16.70), and the 30 dB notch ±0.055 pm and 28.7 ± 1.7 dB, the best of both.

**Error bars.** At the solution, $$s^2(J^\mathsf{T}J)^{-1}$$, with $$J$$ the Jacobian and $$s^2$$ the variance of the residuals, is the covariance of the parameters (Lab 9). Those are statistical errors only. The FSR, and so the group index, enters the loss and the coupling but not Q: an $$n_g$$ 10 % too low gives a loss and a coupling 10 % too low (Lab 9, Exercise 3).

**Loaded and intrinsic Q.** The loaded Q is $$\lambda/w$$. The intrinsic Q follows from it and the depth, $$Q_i = 2Q_L/(1 \pm \sqrt{T_\mathrm{min}})$$, with + for an under-coupled ring and − for an over-coupled one, and the loss from $$Q_i = 2\pi n_g/(\lambda\alpha)$$ ([Section 13.4]({% link chapters/13_rings.md %}#134quality-factor-and-finesse)). The ± is the same ambiguity as the two all-pass solutions (Worked Example 41.3).

**Split resonances.** Sidewall roughness scatters a little light backwards, which couples the ring's two counter-propagating modes; once the coupling is a sizeable fraction of the linewidth, each resonance splits into a doublet ([Section 13.6]({% link chapters/13_rings.md %}#136non-idealities)) {% include cite.html keys="little1997rough,li2016backscatter" %}. A splitting smaller than the linewidth shows no doublet, but it widens and fills the dip. Fitted with one Lorentzian, a splitting of a quarter of the linewidth lowers $$Q_L$$ by 4 %, half a linewidth by 15 % (and the extinction from 16.7 to 13.0 dB), a whole linewidth by 42 % ([Figure 41.7](#fig-41-7)b and c); the intrinsic Q inferred from it falls by 21 % at half a linewidth. A coupled-mode model of the doublet, with the splitting as one more parameter, recovers the half-linewidth case: FWHM 7.36 pm (true 7.35), $$Q_c/Q_L$$ 2.346 (2.343) and the splitting. Backscatter grows with Q and with the ring's length, so high-Q rings should be fitted with the doublet model by default; light reflected back towards the input ([Figure 13.6]({% link chapters/13_rings.md %}#fig-13-6)b) confirms it.

<figure id="fig-41-7">
  <img src="{{ '/assets/figs/ch40_ringfit.svg' | relative_url }}" style="width:660px" alt="(a) Histograms of the fitted extinction of a 30 dB ring resonance from 400 noisy spectra: the fit in linear power spreads from below 20 to above 40 dB with a cluster near 22 dB; the fit in dB clusters near 29 to 30 dB; the weighted fit, an outline, peaks sharply at 29 to 30 dB. (b) Through-port transmission against detuning from minus 20 to 20 pm for splittings of zero, half and one and a half linewidths: a single dip, a slightly broader dip, and a doublet with two minima near plus and minus 5 pm; a dashed one-Lorentzian fit lies on the half-linewidth curve. (c) Ratio of fitted to true Q against splitting from 0 to 2 linewidths: loaded Q falls from 1 to about 0.85 at half a linewidth and 0.3 at two, the intrinsic Q faster.">
  <figcaption><span class="capnum">Figure 41.7.</span> <strong>Fitting a high-Q resonance</strong> (synthetic data, Lab 9's noise model: 1 % of the power and 0.1 pm of wavelength jitter). (a) The extinction of a 30 dB notch (FWHM 8.5 pm) from 400 fits each: in linear power, in decibels, and weighted by each point's own noise. (b) The 300 nm-gap ring of Table 13.1 (\(Q_L\) = 211 000, \(Q_i\) = 368 000) split by backscatter into two modes, from coupled-mode theory, and a single Lorentzian fitted to the half-linewidth case. (c) What the single-Lorentzian fit makes of the loaded Q, and of the intrinsic Q inferred from it as an under-coupled ring, against the splitting. Drawn by <code>figsrc/ch40_extra.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 41.3 · Both intrinsic Qs of the three rings</div>

The rings of Table 13.1 have loaded Qs of 69 500, 132 000 and 210 900 and dips that leave $$T_\mathrm{min}$$ = 0.387, 0.080 and 0.021 of the light (Lab 9's true values). Each gives two intrinsic Qs, $$2Q_L/(1 \pm \sqrt{T_\mathrm{min}})$$:

| Gap | Under-coupled ($$+$$) | Over-coupled ($$-$$) |
|---|---|---|
| 200 nm | 85 700 (8.59 dB/cm) | 368 100 (2.00 dB/cm) |
| 250 nm | 205 900 (3.58 dB/cm) | 367 900 (2.00 dB/cm) |
| 300 nm | 368 000 (2.00 dB/cm) | 494 000 (1.49 dB/cm) |

The rings share their loss, so only one choice per ring can be right, and only one set agrees: over, over and under, with $$Q_i$$ = 3.68 × 10⁵ and 2.00 dB/cm, the value of Chapter 13. The other set changes the "loss" six-fold with the gap. This is Worked Example 41.1 again in the language of Q: a Lorentzian holds no more information than the all-pass formula, and the gap series is what decides. The decision: report $$Q_L$$, which is unambiguous, for every ring, and an intrinsic Q only for rings whose regime the gap series (or a drop port) has fixed.

</div>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">One weighting for every number</div>

A fit in linear power gives the width of a resonance two to three times more precisely than a fit in decibels, and its extinction far less: for a 30 dB notch, ±13 dB of scatter and an average of 35 dB, against ±2.7 dB in decibels. A fit in decibels does the reverse. Quoting both Q and extinction from whichever fit the script happens to do gets one of them wrong, and the error grows with the depth, so the critically coupled rings, the ones designers care most about, are the worst. Weight each point by its own noise (power noise, wavelength jitter times the slope, and the detector floor), and the same fit gives both: ±0.055 pm and 28.7 ± 1.7 dB for the 30 dB notch.

</div>

## <span class="secnum">41.10</span>Error bars for the group index, the couplers and the splitters

**Group index.** Each pair of neighbouring troughs in [Figure 41.3](#fig-41-3) gives a group index, and the twelve values scatter by 0.004, because each trough is located only to about 4 pm. A straight line through all of them against wavelength uses every trough at once: $$n_g$$ = 4.1832 ± 0.0006 at 1550 nm, rising by 0.163 ± 0.029 per micrometre of wavelength (femwell: 4.184 and 0.17), with the standard errors of Section 41.3. Two systematic terms remain. A wavelength scale wrong by 10⁻⁵ changes $$n_g$$ by the same fraction, 4 × 10⁻⁵, negligible once a gas cell fixes the axis ([Section 40.9]({% link chapters/40_testing.md %}#409a-sweep-you-can-trust-step-speed-and-wavelength)). The group-delay offset $$\delta$$ of Section 41.4 does not shrink with more fringes at all; with two MZIs of 100 and 200 µm, each giving $$\lambda^2/\mathrm{FSR}$$ to ±0.04 µm (Lab 9's precision), the slope gives $$n_g$$ to ±0.0006 and the intercept gives $$\delta$$ to ±0.09 µm. For a ring, $$n_g = \lambda^2/(\mathrm{FSR}\cdot L)$$ is the group index of the bent guide and its coupler averaged around the ring, slightly different from a straight guide's ([Chapter 8]({% link chapters/08_bends.md %})).

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">One MZI, one group index</div>

A single unbalanced MZI gives a beautifully precise group index, ±0.0004 from a dozen fringes, and a precise number is easy to trust. But one micrometre of strip that one arm has and the other has not, an extra bend section or a longer taper, adds 4.18 µm of group length and makes an MZI with $$\Delta L$$ = 100 µm read 4.226 instead of 4.184: a hundred times its error bar, and the same as a waveguide 24 nm narrower than drawn ($$\partial n_g/\partial W = -1.73\times10^{-3}$$ per nm, Section 41.11). Put two MZIs with different $$\Delta L$$ on the chip, identical apart from the delay line, and fit the line through both.

</div>

**Grating-coupler efficiency from the loopback.** A Gaussian passband is a parabola in decibels, so fit one to the top 6 dB of the loopback. For the synthetic loopback of [Figure 41.1](#fig-41-1), swept with 0 dBm, the peak is −8.229 ± 0.004 dBm at 1548.92 nm and the 1 dB width of one coupler 31.1 nm; per coupler that is 4.115 ± 0.002 dB from the fit alone (the couplers were made with 4.1 dB at 1550 nm and a slight skew). The fit's error bar is the smallest term in the budget. A loopback holds two couplers and cannot tell them apart: if they differ by 0.2 dB, each estimate is off by 0.1 dB. And it is one pair among many: with the 0.25 dB rms of pair-to-pair scatter of Lab 9, one coupler from one loopback is known to ±0.125 dB, and from four to ±0.06 dB. Subtract the loopback's own waveguide (Lab 9's 300 µm at 2 dB/cm is 0.06 dB; this synthetic loopback has none), add the uncertainty of the laser-power calibration, and quote about 4.12 ± 0.13 dB per coupler. A cutback's intercept is an independent check: Lab 9 finds 6.05 ± 0.06 dB per coupler there, against 5.91 dB from its loopback.

**Splitter ratio from the MZI's extinction.** With two identical splitters dividing the power $$s : 1 - s$$, the fringes' extinction is $$\mathrm{ER} = 20\log_{10}[1/(2s - 1)]$$ ([Chapter 11]({% link chapters/11_mzi.md %}), Lab 9), so $$s = (1 + 10^{-\mathrm{ER}/20})/2$$. Fitting a sinusoid locally at each trough and the next peak of the calibrated MZI of Figure 41.1 gives 28.7 ± 1.1 dB over 12 fringes, with 4.0 dB of scatter between them, from the noise near the floor and the residual fringes; that is $$s$$ = 0.518 ± 0.002, against the 0.52 the data were made with. Three cautions. The extinction gives $$\lvert 2s - 1\rvert$$, not which arm gets more. A deep extinction is limited by the detector floor, the step size and residual fringes, so a measured value is a lower bound on the extinction and an upper bound on the imbalance. And two different splitters, 0.48 and 0.50, give 34.0 dB, which reads as two equal splitters of 0.510: the extinction measures a combination of both. The sensitivity falls as the extinction grows: 1 dB of error is 0.58 % of $$s$$ at 20 dB and 0.18 % at 30 dB.

## <span class="secnum">41.11</span>Width and thickness from the measured indices

[Section 39.5]({% link chapters/39_variation.md %}#395measuring-the-variation) promised that the effective and group indices of a few test structures recover the fabricated width and thickness {% include cite.html keys="xing2018" %}. A ring measures both: its resonance wavelength gives $$n_\mathrm{eff} = m\lambda_m/L$$ once the order $$m$$ is known, and its FSR, or a pair of MZIs, gives $$n_g$$. Near the nominal 500 × 220 nm strip both are linear in the errors:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Width and thickness from the two indices</div>

$$\begin{pmatrix}\Delta n_\mathrm{eff}\\ \Delta n_g\end{pmatrix} = \begin{pmatrix}\partial n_\mathrm{eff}/\partial W & \partial n_\mathrm{eff}/\partial t\\ \partial n_g/\partial W & \partial n_g/\partial t\end{pmatrix}\begin{pmatrix}\Delta W\\ \Delta t\end{pmatrix} = \begin{pmatrix}1.58 & 3.72\\ -1.73 & 0.92\end{pmatrix}\times10^{-3}\ \mathrm{nm}^{-1}\begin{pmatrix}\Delta W\\ \Delta t\end{pmatrix}$$

</div>

The sensitivities come from a full-vectorial finite-difference mode solver with dispersive silicon and oxide ([Figure 41.8](#fig-41-8)b); its $$n_\mathrm{eff}$$ derivatives agree with femwell's of Table 39.2 to 0.3 %, and its $$\partial n_g/\partial W$$ with Chapter 6's femwell sweep to 3 %. The two rows differ in kind: a wider strip raises $$n_\mathrm{eff}$$ but lowers $$n_g$$, while a thicker one raises both. Their lines in the width–thickness plane cross at a steep angle ([Figure 41.8](#fig-41-8)a), so the system is well conditioned, more so than two rings of different widths, whose resonances both depend on the thickness almost equally ([Section 32.8]({% link chapters/32_design.md %}#328closing-the-loop-with-measurement)). The order $$m$$ must be right: a wrong integer moves $$n_\mathrm{eff}$$ by $$\lambda/L$$, 0.025 for a 10 µm ring, about 16 nm of width; a model good to ±0.01 picks the order without doubt. The indices measured are those of the guide as it is in the ring, bends included, and the model must be of the same guide.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 41.4 · How wide and how thick is the first chip?</div>

Suppose the chip's strips came out 4 nm narrower and 3 nm thicker than drawn, as in Figure 32.8. The key equation gives $$\Delta n_\mathrm{eff} = +0.00481$$, a resonance 1.78 nm to the red, and $$\Delta n_g = +0.00971$$. Measured with the resonance known to 7.4 pm (0.1 K of stage), so $$n_\mathrm{eff}$$ to 1.2 × 10⁻⁵, and $$n_g$$ to ±0.0004 (Lab 9's MZI), inverting the matrix returns the errors with $$\sigma_W$$ = 0.19 nm and $$\sigma_t$$ = 0.08 nm. The two are almost fully correlated: the error in $$n_g$$ slides the answer along the $$n_\mathrm{eff}$$ line. With $$n_g$$ known only to ±0.002, they grow to 0.94 and 0.40 nm.

That is the precision. The accuracy is the model's. If the model's $$n_g$$ is 0.002 too high, about the difference between careful mode solvers and dispersion models, the answer moves 0.94 nm in width and 0.40 nm in thickness; a silicon index wrong by 10⁻³ (about 5 K of temperature) moves it by 0.12 and 0.23 nm. A sloped sidewall that the model leaves out moves it further (Section 39.3). The decision: draw +4 nm of bias into the next layout and take the 3 nm of thickness into the models and the tuning budget, after checking the model once against an SEM cross-section ([Section 38.10]({% link chapters/38_fab.md %}#3810measuring-what-was-made)).

</div>

<figure id="fig-41-8">
  <img src="{{ '/assets/figs/ch40_geom.svg' | relative_url }}" style="width:640px" alt="(a) Thickness error against width error, from minus 9 to plus 1 nm of width and minus 1 to 7 nm of thickness. A shallow blue line falling to the right shows the errors that explain the measured effective index; a steep amber line rising to the right, with dotted lines either side, those that explain the measured group index. They cross at minus 4 nm of width and plus 3 nm of thickness, marked with a dot; an open square on the blue line near minus 3 nm and plus 2.6 nm marks where the answer moves if the model's group index is 0.002 too high. (b) Bars of sensitivity in thousandths per nanometre: effective index per nm of width plus 1.58, per nm of thickness plus 3.72; group index per nm of width minus 1.73, per nm of thickness plus 0.92.">
  <figcaption><span class="capnum">Figure 41.8.</span> <strong>Width and thickness from one ring's two indices</strong> (Worked Example 41.4, illustrative errors: 4 nm narrower and 3 nm thicker than drawn). (a) Each measured index allows a line of width and thickness errors; the effective index (from the resonance, known to 1.2 × 10⁻⁵) and the group index (from the FSR, dotted ±3 × 0.0004) cross at the chip's errors. The open square is the answer from a model whose group index is 0.002 too high: precision is not accuracy. (b) The sensitivities of the 500 × 220 nm strip at 1550 nm, from a full-vectorial finite-difference mode solver with dispersive indices (\(n_\mathrm{eff}\) 2.4460, \(n_g\) 4.1834; femwell 2.4458, 4.184). Drawn by <code>figsrc/ch40_extra.py</code> from <code>figsrc/ch40_fde.py</code>.</figcaption>
</figure>

## <span class="secnum">41.12</span>Laser and photodiode data

**Threshold and slope.** Fit a straight line to the L–I curve above threshold, from about 1.3 to 3.5 times the threshold as in [Figure 40.4]({% link chapters/40_testing.md %}#fig-40-4); its zero crossing is the threshold, its slope the slope efficiency, and its covariance the error bars. For the laser of Figure 40.4, measured through a fibre that couples −3 dB, the fit gives 18.99 ± 0.01 mA and 105.4 mW/A in the fibre ([Figure 41.9](#fig-41-9)a). Moving the window from 1.05–1.3 to 1.6–2.4 times the threshold changes the threshold by only 0.04 mA here, because this synthetic laser does not heat itself; a CW curve that bends over with current (Section 40.12) lowers the slope and raises the threshold of any window that reaches into the bend, so fit low on the curve, or measure pulsed. The other common method, the peak of $$d^2L/dI^2$$, is unbiased but amplifies the noise: with nine-point smoothing its peak wanders by ±0.34 mA from one noise draw to the next, against ±0.01 mA for the line.

The slope is only as good as the coupling. 105.4 mW/A in the fibre is 0.210 W/A at the facet if the coupling is exactly −3 dB; known to ±0.5 dB, it is anywhere from 0.187 to 0.236 W/A, ±12 %. The threshold does not depend on the coupling at all. Measure absolute slopes with a large-area detector or an integrating sphere at the facet, or quote the fibre-coupled slope as such. The series resistance is $$dV/dI$$ above threshold (5.0 Ω in Figure 40.4), and $$T_0$$ comes from the thresholds at several temperatures. Kinks show in the derivative: the small kink built into Figure 41.9a, 0.25 mW deep at the facet and hard to see in the curve, halves $$dL/dI$$ near 57 mA.

**Photodiode responsivity.** Measure the photocurrent at several powers and fit a line against the power in the fibre: for the detector of [Worked Example 22.1]({% link chapters/22_pd.md %}) behind a 4.1 dB grating coupler, the slope is 0.350 A/W and the intercept 98 nA, the dark current (100 nA). Divided by the coupler's transmission, the responsivity is 0.900 A/W. The coupler's uncertainty passes straight into it: ±0.125 dB from one loopback (Section 41.10) is ±2.9 % of responsivity, far more than the fit's.

**Photodiode bandwidth.** A photodiode's response is the product of its RC pole and its transit-time response, $$\lvert\mathrm{sinc}(\pi f\tau)\rvert^2$$ for carriers generated evenly across the intrinsic layer, which falls 3 dB at $$f_t = 0.443/\tau$$ ([Section 22.3]({% link chapters/22_pd.md %}#223bandwidth)). For Worked Example 22.1's detector, $$f_{RC}$$ = 102 GHz and $$f_t$$ = 54 GHz, the product falls 3 dB at 46.5 GHz (Chapter 22's root-sum-square estimate gives 48). Fitting both limits to a response measured to 80 GHz with 0.1 dB of noise returns 102 ± 2 and 54.0 ± 0.3 GHz (spread over 200 noise draws; [Figure 41.9](#fig-41-9)b), but the two are 98 % correlated. Measured only to 40 GHz, short of the 3 dB point, they cannot be separated at all: $$f_{RC}$$ comes out as 175 ± 158 GHz. Take the RC limit from the device's own $$S_{11}$$ (its capacitance and resistance, Section 40.12) and fit only the transit time, and 40 GHz of data give 54.1 ± 0.4 GHz again.

<figure id="fig-41-9">
  <img src="{{ '/assets/figs/ch40_active.svg' | relative_url }}" style="width:640px" alt="(a) Power in the fibre against current from 0 to 80 mA: near zero up to about 19 mA, then a straight rise to about 6.4 mW at 80 mA, with a dashed fitted line labelled 18.99 mA, 105 mW per A. On a right axis, the derivative dL/dI sits flat near 105 mW per A above threshold except for a sharp dip to about 55 and a rebound near 57 mA, labelled kink. (b) Photodiode response in dB against frequency from 0 to 80 GHz: noisy points falling to about minus 8.7 dB at 80 GHz, a fitted curve through them, a dashed transit-time part falling to about minus 7.6 dB, and a dotted RC part falling to about minus 1.9 dB; a dotted line at minus 3 dB.">
  <figcaption><span class="capnum">Figure 41.9.</span> <strong>Laser and photodiode data</strong> (synthetic). (a) The L–I curve of the Figure 40.4 laser through a fibre coupling −3 dB, with a small kink added near 57 mA; the line fitted from 1.3 to 3.5 times the threshold gives 18.99 mA and 105 mW/A, and the derivative (right axis) shows the kink that the curve hides. (b) The opto-electronic response of the photodiode of Worked Example 22.1 (\(f_{RC}\) = 102 GHz, \(f_t\) = 54 GHz) with 0.1 dB of noise, the fit of both limits (this noise draw: 109 and 53 GHz) and its two parts. Drawn by <code>figsrc/ch40_extra.py</code>.</figcaption>
</figure>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Fit a model that contains the parameter, weighted by each point's own noise, and take the statistical error bar from the fit's covariance; then add every systematic term the fit cannot see, and quote the total. For the first chip that gives the group index from a line through all the fringes, 4.1832 ± 0.0006, plus an offset only a second MZI can reveal (1 µm of extra arm reads as +0.042); the propagation loss from a cutback slope (±0.06 dB/cm in Lab 9) or from ring fits resolved by the gap series (2.01 ± 0.01 dB/cm); Q from a weighted fit to about 1 %, with a doublet model wherever backscatter may split the line; grating-coupler losses to ±0.13 dB, set by coupler-to-coupler scatter and not by the ±0.002 dB of the fit; and the width and thickness to 0.2 and 0.1 nm statistically, but only as accurately as the model allows (about 1 nm of width per 0.002 of model group index). The decision: report every extracted parameter with both its statistical and its systematic error, prefer slopes, widths and spacings to absolute levels, and lay out the next test chip with the structures that turn the largest systematic error into a statistical one: a second MZI, a gap series, several loopbacks and rings of two widths.

</div>

## Reading

{% include reflist.html keys="phot1x,chrostowski2015,shi2012,openebl,mckinnon2009,li2016backscatter,xing2018,lu2017variability" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Calibrate first: subtract the loopback or a fitted envelope; drop data near the noise floor.
- Cutback: loss is the slope of insertion loss against length; its error bar shrinks with the spread of lengths.
- $$n_g = \lambda^2/(\mathrm{FSR}\cdot L)$$ from rings and MZIs checks the fabricated cross-section.
- Ring fits give loss and coupling but have two mirror solutions; a gap series resolves them.
- Wafer statistics separate bias, wafer-scale and within-die variation; the results become the next design's compact models, each parameter with its error bar and correlations, tested on a device the fit has not seen.
- Fit resonances weighted by each point's own noise: linear power alone gets the width right and the depth wrong, decibels the reverse. A splitting of half a linewidth, invisible by eye, lowers a single-Lorentzian $$Q_L$$ by 15 %.
- A single MZI's group index is precise but biased by any delay one arm adds; two MZIs separate them. A loopback gives a coupler to ±0.13 dB, limited by coupler-to-coupler scatter; an MZI's extinction gives the splitters' imbalance, not which arm.
- One ring's $$n_\mathrm{eff}$$ and $$n_g$$ give the width and thickness to fractions of a nanometre, as accurately as the model allows. Laser thresholds are robust, slopes only as good as the coupling; a photodiode's RC and transit limits separate only with data past the 3 dB point or the RC from $$S_{11}$$.

</div>

## Check yourself

{% include quiz.html %}
