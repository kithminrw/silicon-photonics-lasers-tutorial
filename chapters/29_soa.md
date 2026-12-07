---
title: "29. Semiconductor Optical Amplifiers"
parent: "Part VI · Lasers and Amplifiers"
nav_order: 29
permalink: /part-6/ch29/
chapter: 29
---

# <span class="chapnum">Chapter 29</span>Semiconductor Optical Amplifiers

An SOA is a laser without mirrors: it amplifies light passing through it, and on a chip it makes up for loss.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- compute single-pass gain and the saturation output power;
- derive the noise figure and its 3 dB limit;
- explain gain dynamics, patterning and polarisation dependence;
- place SOAs in a PIC power budget (booster, in-line, pre-amplifier);
- compare SOAs with erbium-doped amplifiers.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How much gain, at what output power and noise figure?

</div>

## <span class="secnum">29.1</span>From laser to amplifier

Take the gain medium of [Chapter 25]({% link chapters/25_fp.md %}) and remove the feedback: the facets are anti-reflection coated and the waveguide is angled to them ([Figure 29.1](#fig-29-1)). Below the current at which it would lase, light passing through is amplified once and leaves. That is a **semiconductor optical amplifier** (SOA). On a III–V chip, or bonded onto silicon ([Chapter 28]({% link chapters/28_lasersonsi.md %})), it can boost a transmitter, compensate the loss of a long circuit, or raise a weak signal before detection.

<figure id="fig-29-1">
  <img src="{{ '/assets/figs/ch28_geometry.svg' | relative_url }}" style="width:600px" alt="Left: top view of a 1 millimetre SOA chip with AR coatings on both facets and a straight active waveguide under a contact, crossing the chip at 8 degrees to the facet normals; light enters and leaves at about 26 degrees in air. Right: zoom on the output facet: the guide meets the facet at 8 degrees to its normal, the dashed residual reflection leaves at 16 degrees to the guide and misses it, and the output beam leaves at about 26 degrees.">
  <figcaption><span class="capnum">Figure 29.1.</span> <strong>An angled-waveguide SOA.</strong> (a) Top view of a 1 mm chip, to scale except for the waveguide, drawn 8 µm wide: the active waveguide under the contact crosses the chip at 8° to the facet normals, and both facets are AR-coated; light enters and leaves at about 26° in air. (b) At the facet (not to scale), whatever the coating fails to suppress is reflected 16° off the waveguide axis and misses the waveguide instead of feeding back into it. The 26° assumes an effective index of 3.2. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">29.2</span>Gain and saturation

Along the amplifier, the signal power $$P$$ grows with the net modal gain:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Single-pass gain with saturation</div>

$$\frac{\mathrm{d}P}{\mathrm{d}z} = \left(\frac{\Gamma g_0}{1 + P/P_\mathrm{sat}} - \alpha_i\right)P, \qquad G_0 = e^{(\Gamma g_0 - \alpha_i)L}$$

</div>

At low power the gain is exponential in the length. As the signal grows, stimulated emission consumes carriers faster than the current replaces them, and the local gain falls ([Chapter 23]({% link chapters/23_emission.md %})). The saturation power is $$P_\mathrm{sat} = h\nu A/(\Gamma a\tau)$$, with $$A$$ the active region's cross-section (an area here, not the defect-recombination coefficient of Chapter 24), so that $$A/\Gamma$$ is the mode's area, $$\tau$$ the carrier lifetime and $$a = \mathrm{d}g/\mathrm{d}N$$ the differential gain. It is larger for a big mode area, a short lifetime and a low differential gain. (In the key equation, $$g_0$$ is the unsaturated material gain at the drive current, not the constant of Chapter 25's logarithmic fit.) The amplifier's usable output is quoted as the **output power at which the gain has dropped by 3 dB** ([Figure 29.2](#fig-29-2)).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 29.1 · A 1 mm SOA</div>

With a small-signal modal gain $$\Gamma g_0 = 35$$ cm⁻¹, $$\alpha_i = 5$$ cm⁻¹, $$L = 1$$ mm and $$P_\mathrm{sat} = 12$$ mW, the small-signal gain is $$e^{30 \times 0.1} = 20$$, or 13.0 dB. Integrating the saturating equation gives a −3 dB output power of 8.7 dBm, reached with about −1.3 dBm in. Doubling the length to 2 mm gives 26 dB of small-signal gain but saturates at a similar output: saturation is set by the end of the amplifier, where the power is highest.

</div>

<figure id="fig-29-2">
  <img src="{{ '/assets/figs/ch28_saturation.svg' | relative_url }}" style="width:600px" alt="Left: gain in decibels against output power for 0.5, 1 and 2 millimetre amplifiers; flat at 6.5, 13 and 26 decibels at low power, then falling, with dots at the minus 3 decibel points near 10.5, 8.7 and 8.3 dBm. Right: output against input power for the same lengths, each curve bending over, with dots at the minus 3 decibel points.">
  <figcaption><span class="capnum">Figure 29.2.</span> <strong>Saturation for three lengths.</strong> The amplifier of Worked Example 29.1 (Γg<sub>0</sub> = 35 cm⁻¹, α<sub>i</sub> = 5 cm⁻¹, P<sub>sat</sub> = 12 mW), integrated along its length. (a) Gain against output power: 0.5, 1 and 2 mm give 6.5, 13.0 and 26.1 dB of small-signal gain but −3 dB output powers (dots) of 10.5, 8.7 and 8.3 dBm. (b) Output against input power: the 1 mm amplifier reaches its −3 dB point with −1.3 dBm in, the 2 mm one already with −14.7 dBm. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

**A larger mode for more output.** Because $$P_\mathrm{sat}$$ grows as $$A/\Gamma$$, an amplifier built for output power spreads its mode out. [Figure 29.3](#fig-29-3) compares, at the same scale, an SOA made from the laser stack of [Chapter 25]({% link chapters/25_fp.md %}) with a slab-coupled design whose mode lives mostly in a thick, unpumped slab under the wells. Its $$A/\Gamma$$ is 17.5 µm² against 1.7 µm², so its saturation power is ten times higher at the same differential gain and lifetime. The price is gain per length: with a tenth of the confinement, the large-mode amplifier needs 10.7 mm for the 13 dB that the laser-stack one reaches in 1 mm, while its −3 dB output rises from 8.7 to 18.8 dBm ([Lab 17]({% link labs/lab17_soa.md %})).

<figure id="fig-29-3">
  <img src="{{ '/assets/figs/ch24_xsec_soa.svg' | relative_url }}" style="width:680px" alt="Two SOA cross-sections at the same scale. (a) A ridge SOA made from the laser's stack, 2.5 micrometres wide, with a flat mode 3.6 by 1.1 micrometres at the wells: confinement 7.3 percent, mode area over confinement 1.7 square micrometres. (b) A slab-coupled SOA: a 5 micrometre ridge over a 3 micrometre InGaAsP slab with three wells at its top; a large mode 4.3 by 3.2 micrometres in the slab: confinement 0.69 percent, mode area over confinement 17.5 square micrometres. The table compares them: saturation power ten times higher for (b) at the same differential gain and lifetime.">
  <figcaption><span class="capnum">Figure 29.3.</span> <strong>Two SOAs at the same scale.</strong> (a) An SOA made from the stack of the Chapter 25 laser, with a 2.5 µm ridge: 7.3 % of the mode is in the wells under the ridge. (b) A slab-coupled design, in the spirit of the slab-coupled optical waveguide amplifiers of {% include cite.html keys="juodawlkis2011" %}. Three 8 nm wells sit on top of a 3 µm InGaAsP slab, and a 5 µm ridge etched 1 µm into the slab holds the mode sideways. The mode lives in the slab: 4.3 × 3.2 µm at 1/e², with only 0.69 % of its power in the wells. The saturation power \(P_\mathrm{sat} = h\nu A/(\Gamma a\tau)\) of Section 29.2 grows as \(A/\Gamma\), the mode's area: 17.5 µm² against 1.7 µm², ten times more at the same differential gain and lifetime. The price is gain per length: the modal gain is a tenth as large, so the amplifier must be much longer for the same gain. With four or more wells the well stack starts to guide a mode of its own and the design loses its large mode. Illustrative stacks; modes from a scalar finite-difference solution; drawn by <code>figsrc/xsec_figs.py</code>.</figcaption>
</figure>

**Try it.** Change the input power, length, drive and saturation power; the top view shows the light growing and the gain saturating towards the output. [Lab 17]({% link labs/lab17_soa.md %}) reproduces this section's numbers in Python and adds noise, patterning and a large-mode amplifier.

{% include demos/soa.html %}

## <span class="secnum">29.3</span>Noise figure

An amplifier cannot amplify without adding noise. Spontaneous emission in the gain medium is amplified along with the signal (amplified spontaneous emission, ASE), and beats with it at the detector. The **noise figure** compares the signal-to-noise ratio before and after the amplifier:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Noise figure of an optical amplifier</div>

$$F = 2n_{sp}\,\frac{G - 1}{G}\,\frac{\Gamma g}{\Gamma g - \alpha_i} \ \xrightarrow{\ G \gg 1,\ n_{sp} = 1,\ \alpha_i = 0\ }\ 2\ \ (3\ \mathrm{dB})$$

</div>

**Where the 3 dB comes from.** Spontaneous emission feeds the guided mode, in each polarisation, with $$n_{sp}\Gamma g\,h\nu$$ of power per unit length and per hertz. By the Einstein relations, an excited emitter puts as much into a mode spontaneously as one photon in that mode would stimulate ([Section 23.2]({% link chapters/23_emission.md %})); $$n_{sp} = N_2/(N_2 - N_1) \geq 1$$ counts the lower states that absorb. That noise is amplified along with the signal, $$\mathrm{d}S_\mathrm{ASE}/\mathrm{d}z = (\Gamma g - \alpha_i)S_\mathrm{ASE} + n_{sp}\Gamma g\,h\nu$$, so the amplifier delivers a spectral density

$$S_\mathrm{ASE} = n_{sp}h\nu\,(G - 1)\,\frac{\Gamma g}{\Gamma g - \alpha_i}.$$

An ideal detector, one electron per photon, sees the input signal limited by its own shot noise: in an electrical bandwidth $$\Delta f$$, $$\mathrm{SNR_{in}} = P_\mathrm{in}/(2h\nu\,\Delta f)$$. After the amplifier the signal is $$GP_\mathrm{in}$$, and the largest noise is its beat with the ASE, of variance $$4GP_\mathrm{in}S_\mathrm{ASE}\Delta f$$ in units of $$(q/h\nu)^2$$, so $$\mathrm{SNR_{out}} = GP_\mathrm{in}/(4S_\mathrm{ASE}\Delta f)$$. The ratio is the noise figure of the box, $$F = \mathrm{SNR_{in}}/\mathrm{SNR_{out}} = 2S_\mathrm{ASE}/(Gh\nu)$$. (The amplified signal's own shot noise adds $$1/G$$, 0.05 dB for the example below, and is left out.) With $$n_{sp} = 1$$, no internal loss and $$G \gg 1$$, $$F$$ is still 2: the ASE that must come with the gain halves the signal-to-noise ratio.

Even a perfectly inverted amplifier ($$n_{sp} = 1$$) has a 3 dB noise figure: a fundamental quantum limit. Real SOAs have $$n_{sp} \approx 1.5$$–2.5 and internal loss, giving 5–7 dB; the example above gives 6.5 dB with $$n_{sp} = 2$$ ([Figure 29.4](#fig-29-4)). Coupling loss at the input adds directly to the noise figure, decibel for decibel, which is why a pre-amplifier must be coupled efficiently.

<figure id="fig-29-4">
  <img src="{{ '/assets/figs/ch28_noise.svg' | relative_url }}" style="width:600px" alt="Left: output spectrum of the 1 millimetre SOA: a broad amplified-spontaneous-emission hump peaking at about minus 41 dBm per 0.1 nanometre, a narrow signal line at minus 2 dBm at 1550 nanometres, and a shaded optical filter band around the signal. Right: noise figure against small-signal gain: an ideal curve rising to the 3 decibel limit, a curve for n_sp 2 with internal loss passing 6.5 decibels at 13 decibels of gain, and a dashed curve 3 decibels higher for a 3 decibel input coupler.">
  <figcaption><span class="capnum">Figure 29.4.</span> <strong>ASE and noise figure.</strong> (a) Output of the 1 mm amplifier for a −15 dBm input: the −2 dBm signal sits on amplified spontaneous emission of density n<sub>sp</sub>hν(G − 1)Γg/(Γg − α<sub>i</sub>), −41.5 dBm per 0.1 nm at the gain peak with n<sub>sp</sub> = 2; the shape of the gain spectrum is illustrative. A filter around the signal removes most of the ASE before the detector. (b) Noise figure against small-signal gain, varying the length: an ideal amplifier approaches the 3 dB limit; with n<sub>sp</sub> = 2 and α<sub>i</sub> = 5 cm⁻¹ the 1 mm amplifier has 6.5 dB, tending to 6.7 dB at high gain; a 3 dB input coupler adds 3 dB. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Gain measured with the ASE still in it</div>

A power meter cannot tell the signal from the ASE. The 1 mm amplifier of Worked Example 29.1 emits about 26 µW (−15.8 dBm) of ASE across its band, with the illustrative spectrum of [Figure 29.4](#fig-29-4), even with no input. Feed it −30 dBm and the signal leaves at −17.0 dBm, but the meter reads −13.4 dBm: 16.6 dB of apparent gain from a 13.0 dB amplifier. At −20 dBm in the error is still 0.6 dB, and it fades only near −10 dBm, where the gain itself is already 0.7 dB compressed. Measure the gain on an optical spectrum analyser, as the signal's peak less the ASE interpolated beneath it, or behind a narrow filter: inside 1 nm the ASE is only −31.5 dBm. The same spectrum gives the noise figure, $$2S_\mathrm{ASE}/(Gh\nu)$$, from the ASE density under the signal.

</div>

{% include try-playground.html q="circuit=amplink" text="Put Worked Example 29.1’s SOA in a link in the Photonics Playground: its gain saturates and its ASE counts in the BER (Circuits tab)" %}

## <span class="secnum">29.4</span>Dynamics and patterning

The SOA's gain recovers with the carrier lifetime, from 100 ps to a nanosecond. A long run of "1"s saturates the gain and the following bits see less of it, so the amplified data acquire **pattern-dependent** distortion at gigabit rates, worst when the amplifier is saturated ([Figure 29.5](#fig-29-5)). The same speed is useful: one signal can modulate the gain seen by another (cross-gain modulation), or its phase (cross-phase modulation), for all-optical wavelength conversion and switching. Four-wave mixing in the SOA generates new frequencies.

<figure id="fig-29-5">
  <img src="{{ '/assets/figs/ch28_patterning.svg' | relative_url }}" style="width:600px" alt="Top: a 10 Gb/s bit pattern, with the bits written along the top, through a saturated SOA: the input times the small-signal gain is a dashed square wave reaching 20 milliwatts, while the output's ones reach 10 to 16 milliwatts, highest for a one after a run of zeros and sagging along a long run of ones. Bottom: the gain in decibels against time, between about 9.9 and 12.6 decibels, falling during ones and recovering during zeros, always below the 13 decibel small-signal gain.">
  <figcaption><span class="capnum">Figure 29.5.</span> <strong>Patterning in a saturated SOA.</strong> A 10 Gb/s pattern with 1 mW "ones" and 0.05 mW "zeros" (in the waveguide) through the 1 mm amplifier, computed with a carrier-reservoir model of the integrated gain (P<sub>sat</sub> = 12 mW, 200 ps gain recovery, internal loss folded into the 13 dB small-signal gain) {% include cite.html keys="coldren" %}. (a) Output (blue) against the input times the small-signal gain (dashed): a "one" after a run of zeros gets the most gain, and a long run of ones pulls it down. (b) The gain swings between 9.9 and 12.6 dB with the pattern, recovering during zeros. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

{% include try-playground.html q="circuit=booster" text="Saturate an SOA booster with 10 Gb/s data and watch the patterning in the Photonics Playground (Circuits tab)" %}

## <span class="secnum">29.5</span>Polarisation and reflections

Quantum-well gain is polarised (TE for compressive strain, [Chapter 24]({% link chapters/24_gain.md %})), so an SOA fed from a fibre would have polarisation-dependent gain; tensile-strained or mixed-strain wells balance it. On a chip, where the light is already TE, it does not matter.

Reflections matter more. Any residual facet reflectivity turns the SOA into a weak Fabry–Pérot cavity ([Section 14.5]({% link chapters/14_bragg.md %})), rippling the gain with wavelength by

$$\frac{G_\mathrm{max}}{G_\mathrm{min}} = \left(\frac{1 + G\sqrt{R_1R_2}}{1 - G\sqrt{R_1R_2}}\right)^2.$$

For 20 dB of gain and 10⁻⁴ reflectivity at each end, the ripple is 0.17 dB; at 10⁻³ it is 1.7 dB, and the amplifier is close to lasing ([Figure 29.6](#fig-29-6)). Anti-reflection coatings alone rarely reach 10⁻⁴, so SOAs combine them with waveguides angled at 7–10° to the facet, the same trick as the edge couplers of [Chapter 17]({% link chapters/17_edge.md %}), and with transparent **window regions**: the wells stop some micrometres short of the facet, and in the unpumped InP that remains the beam spreads, so what the facet reflects misses the waveguide on its way back. Apart from its ends, an SOA uses the same stack as a ridge laser. The 3D model at the end of this chapter ([In 3D](#in-3d)) shows all three measures.

<figure id="fig-29-6">
  <img src="{{ '/assets/figs/ch28_ripple.svg' | relative_url }}" style="width:460px" alt="Gain in decibels against wavelength offset over 1000 picometres: two sinusoid-like ripples around 20 decibels with a period of 334 picometres, a small one of 0.17 decibels for reflectivity 1e-4 and a large one of 1.7 decibels for 1e-3.">
  <figcaption><span class="capnum">Figure 29.6.</span> <strong>Gain ripple from facet reflections.</strong> Gain of a 1 mm SOA with 20 dB of single-pass gain and the same residual reflectivity R at both facets, from the equation above (n<sub>g</sub> = 3.6, so the ripple repeats every 0.33 nm): R = 10⁻⁴ gives 0.17 dB of ripple, 10⁻³ gives 1.7 dB. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

{% include try-playground.html q="circuit=soaripple" text="Put an SOA between two 2 % reflections and sweep an isolator from 0 to 30 dB in the Photonics Playground (Circuits tab)" %}

## <span class="secnum">29.6</span>SOAs in photonic circuits

An SOA can sit in three places, each with its own requirement ([Figure 29.7](#fig-29-7)):

- **Booster**, after the laser and modulator: high output power, so it runs saturated. Fine for one channel; for WDM, saturation causes crosstalk between channels.
- **In-line**, to make up for the loss of a long circuit, such as a switch matrix or a phased array: moderate gain, low noise, linear.
- **Pre-amplifier**, before the detector: low noise figure and high gain, unsaturated. It improves receiver sensitivity like an APD ([Chapter 22]({% link chapters/22_pd.md %})), but adds ASE that needs optical filtering.

Each also adds power consumption and heat, and its own temperature drift.

<figure id="fig-29-7">
  <img src="{{ '/assets/figs/ch28_placement.svg' | relative_url }}" style="width:600px" alt="A link drawn as a chain of blocks: laser, modulator, SOA labelled booster, switch matrix or phased array, SOA labelled in-line, fibre, SOA labelled pre-amplifier, filter, photodiode and TIA. Under each SOA its requirement: booster, high output and runs saturated; in-line, moderate gain, linear, low noise; pre-amplifier, low noise figure, high gain, ASE filtered.">
  <figcaption><span class="capnum">Figure 29.7.</span> <strong>Where an SOA goes.</strong> A booster after the laser and modulator runs saturated for high output; an in-line amplifier makes up for a lossy circuit such as a switch matrix or a phased array; a pre-amplifier before the photodiode needs a low noise figure, and an optical filter for its ASE. Optical paths red, electrical blue. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">29.7</span>Erbium and other amplifiers

The **erbium-doped fibre amplifier** (EDFA) is the amplifier of long-haul telecom. Its 10 ms excited-state lifetime ([Chapter 23]({% link chapters/23_emission.md %})) makes the gain respond to the average power, not the bits, so there is no patterning and no crosstalk between WDM channels. Its noise figure is close to the 3 dB limit (4–5 dB in practice), and its gain does not depend on polarisation. It is pumped optically (980 or 1480 nm) and is metres long ([Figure 29.8](#fig-29-8)). Erbium-doped waveguides of aluminium oxide or silicon nitride bring the same physics onto chips, with gains of tens of decibels over centimetres reported. SOAs win on size, electrical pumping and wavelength range (any band the semiconductor can be engineered for).

<figure id="fig-29-8">
  <img src="{{ '/assets/figs/ch28_edfa.svg' | relative_url }}" style="width:600px" alt="Left: erbium energy levels: the ground manifold 4I15/2 near 0 eV, 4I13/2 near 0.81 eV with a 10 ms lifetime, and 4I11/2 near 1.27 eV. A 980 nm pump arrow rises to 4I11/2, a dashed arrow shows fast non-radiative decay to 4I13/2, a 1480 nm pump arrow rises into 4I13/2, and a red arrow down to the ground manifold is the 1530 to 1565 nm signal. Right: EDFA block diagram: signal in, isolator, WDM coupler joined by a 980 nm pump laser, a coil of erbium-doped fibre metres long, isolator, amplified signal out.">
  <figcaption><span class="capnum">Figure 29.8.</span> <strong>The erbium-doped fibre amplifier.</strong> (a) Er³⁺ levels in silica: a 980 nm pump lifts ions to <sup>4</sup>I<sub>11/2</sub>, from which they relax quickly to the long-lived <sup>4</sup>I<sub>13/2</sub> (about 10 ms); a 1480 nm pump fills the top of <sup>4</sup>I<sub>13/2</sub> directly; stimulated emission back to the ground manifold amplifies signals from 1530 to 1565 nm. Level energies are the photon energies (980 nm: 1.27 eV, 1530 nm: 0.81 eV); the widths of the manifolds are schematic. (b) An EDFA: a WDM coupler adds the pump to the signal, metres of erbium-doped fibre amplify it, and isolators at both ends block reflections. Drawn by <code>figsrc/ch28_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

A 1 mm SOA gives about 13 dB of small-signal gain, a −3 dB output power near 9 dBm and a noise figure of about 6.5 dB. Longer devices add gain but little output power; the noise figure cannot go below 3 dB. Put boosters where saturation is acceptable, and pre-amplifiers where the noise figure counts.

</div>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Reference-link choice</div>

No SOA: the budget of [Chapter 1]({% link chapters/01_why.md %}) closes with about 9 dB of margin before penalties ([Chapter 22]({% link chapters/22_pd.md %})) and 5.9 dB after them ([Chapter 42]({% link chapters/42_links.md %}))). An SOA would be the first upgrade for a longer reach or more channels.

</div>

## In 3D

The output end of an angled-waveguide SOA, with its AR coating and the window where the wells stop (Section 29.5); its cross-section is drawn to scale in [Figure 29.3](#fig-29-3). Beside it, a whole reflective SOA, the gain chip of the external-cavity laser of [Chapter 27]({% link chapters/27_tunable.md %}): the light goes in and out through the AR-coated front facet, which the ridge meets at 7°, and is turned back by the HR coating on the rear facet, so it crosses the gain twice. Drag to turn them, scroll to zoom, right-drag (or drag with two fingers) to move them, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. They are generic concepts drawn with this chapter's dimensions, not devices from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="soa" %}
{% include stack3d.html slug="rsoa" %}
</div>

## Reading

{% include reflist.html keys="coldren,salehteich,juodawlkis2011" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- An SOA is an AR-coated, angled laser chip: single-pass gain $$e^{(\Gamma g_0 - \alpha_i)L}$$, saturating as $$1/(1 + P/P_\mathrm{sat})$$.
- A 1 mm example: 13 dB gain, 8.7 dBm output at −3 dB, 6.5 dB noise figure.
- $$P_\mathrm{sat} = h\nu A/(\Gamma a\tau)$$ grows with the mode area $$A/\Gamma$$: a slab-coupled SOA has ten times the saturation power, at a tenth of the gain per length.
- The noise figure cannot beat 3 dB; input coupling loss adds to it directly.
- Fast gain dynamics cause patterning but enable wavelength conversion; facet reflections must be below about 10⁻⁴.
- EDFAs are slower, quieter and polarisation-independent; SOAs are small, electrically pumped and integrable.

</div>

## Check yourself

{% include quiz.html %}
