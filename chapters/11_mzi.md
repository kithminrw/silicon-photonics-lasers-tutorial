---
title: "11. Mach–Zehnder Interferometers"
parent: "Part III · Passive Devices"
nav_order: 11
permalink: /part-3/ch11/
chapter: 11
---

# <span class="chapnum">Chapter 11</span>Mach–Zehnder Interferometers

Split, delay, recombine: the Mach–Zehnder interferometer turns a phase difference into a change of intensity, and it is everywhere in photonics.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- derive the transfer function of balanced and unbalanced MZIs from coupler and waveguide matrices;
- relate the free spectral range to the group index and the arm-length difference;
- find the extinction ratio for non-ideal splitters and unequal losses;
- describe tunable MZI switches and lattice filters;
- use an MZI as a test structure to measure the group index.
- describe a component by its S-parameters, cascade them, and budget the transmission and the reflections of a transmitter-to-receiver link, optical and RF.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How does the arm-length difference set the spectrum, and what limits the extinction?

</div>

## <span class="secnum">11.1</span>Interference and optical phase

A wave that travels a length $$L$$ of waveguide picks up a phase $$\phi = \beta L = 2\pi n_\mathrm{eff}L/\lambda$$. Two waves that meet add as fields, so the result depends on their phase difference: in phase they interfere constructively, a half-wave apart destructively. An interferometer splits light into two paths, lets their phases differ, and recombines them, turning a phase difference into a change of power. Because $$\lambda$$ is about 1.5 µm and $$n_\mathrm{eff}$$ about 2.4, a length difference of only 0.32 µm in a silicon waveguide is already half a wavelength.

## <span class="secnum">11.2</span>The MZI transfer function

The Mach–Zehnder interferometer (MZI) is two couplers joined by two arms. Each element is a matrix acting on the pair of field amplitudes in the two waveguides ([Chapter 9]({% link chapters/09_couplers.md %})): a lossless coupler with power coupling $$\kappa^2$$ and through coupling $$t^2 = 1 - \kappa^2$$ is

$$C = \begin{pmatrix} t & -j\kappa \\ -j\kappa & t\end{pmatrix},$$

and the arms multiply each field by $$a_i e^{-j\phi_i}$$, with $$a_i$$ the field transmission (loss) and $$\phi_i$$ the phase. Here κ and $$t$$ are the dimensionless field coefficients of Section 9.6: for a directional coupler, $$\kappa = \sin(\kappa_9L)$$ and $$t = \cos(\kappa_9L)$$, where $$\kappa_9$$ is Chapter 9's coupling per unit length and $$L$$ the coupler's effective length. And $$a_i$$ is one pass along an arm; Chapter 12's $$a$$ is the same thing for one round trip of a ring. The output is $$C_2\,\mathrm{diag}(a_1e^{-j\phi_1}, a_2e^{-j\phi_2})\,C_1$$ applied to the input ([Figure 11.1](#fig-11-1)). Light entering at "in 1", $$(1, 0)^\mathsf{T}$$, leaves $$C_1$$ as $$(t_1, -j\kappa_1)$$, the arms turn it into $$(t_1a_1e^{-j\phi_1}, -j\kappa_1a_2e^{-j\phi_2})$$, and $$C_2$$ combines the two:

$$b_\mathrm{bar} = t_1t_2\,a_1e^{-j\phi_1} - \kappa_1\kappa_2\,a_2e^{-j\phi_2}, \qquad b_\mathrm{cross} = -j\left(t_1\kappa_2\,a_1e^{-j\phi_1} + \kappa_1t_2\,a_2e^{-j\phi_2}\right).$$

Each output is the sum of two paths, one through each arm. Squaring, with $$\Delta\phi = \phi_2 - \phi_1$$,

$$P_\mathrm{bar} = (t_1t_2a_1)^2 + (\kappa_1\kappa_2a_2)^2 - 2t_1t_2\kappa_1\kappa_2\,a_1a_2\cos\Delta\phi,$$

$$P_\mathrm{cross} = (t_1\kappa_2a_1)^2 + (\kappa_1t_2a_2)^2 + 2t_1t_2\kappa_1\kappa_2\,a_1a_2\cos\Delta\phi.$$

With ideal 50/50 couplers ($$t_i = \kappa_i = 1/\sqrt{2}$$) and equal losses $$a$$, every coefficient is $$a^2/4$$, and light entering one port leaves the two outputs as

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">MZI with ideal 50/50 couplers</div>

$$P_\mathrm{bar} = a^2\sin^2\frac{\Delta\phi}{2}, \qquad P_\mathrm{cross} = a^2\cos^2\frac{\Delta\phi}{2}, \qquad \Delta\phi = \phi_2 - \phi_1$$

</div>

The two outputs are complementary: power that leaves one appears at the other. (Which output is called "bar" and which "cross" depends on the coupler phases; with the −j convention above, a balanced MZI sends everything to the cross port.)

In the language of Section 11.7, the input pair is the vector of incident waves $$\mathbf{a}$$ and $$(b_\mathrm{bar}, b_\mathrm{cross})$$ the outgoing waves $$\mathbf{b}$$, so $$\mathbf{b} = C_2\,\mathrm{diag}(a_1e^{-j\phi_1}, a_2e^{-j\phi_2})\,C_1\,\mathbf{a}$$; the arm transmissions $$a_1, a_2$$ are numbers, not waves. Each coupler matrix $$C$$ is the transmission block of the coupler's 4 × 4 scattering matrix, the part that connects its two input ports to its two output ports ([Figure 11.6](#fig-11-6)b). Multiplying these blocks is exact only because ideal couplers and arms reflect nothing; Section 11.9 shows what changes when they do.

<figure id="fig-11-1">
  <img src="{{ '/assets/figs/ch11_chain.svg' | relative_url }}" style="width:600px" alt="Schematic top view of a Mach–Zehnder interferometer: two directional couplers C1 and C2 joined by two arms, a heater on the lower arm, inputs in 1 and in 2 on the left, bar and cross outputs on the right, with the matrix of each element written underneath">
  <figcaption><span class="capnum">Figure 11.1.</span> <strong>An MZI as a product of matrices.</strong> Two couplers \(C_1\) and \(C_2\), with power coupling \(\kappa_1^2\) and \(\kappa_2^2\), are joined by two arms that multiply the fields by \(a_1e^{-j\phi_1}\) and \(a_2e^{-j\phi_2}\); a phase shifter on one arm sets \(\phi_2\). Light enters at "in 1" and leaves at the bar port (the same waveguide) or the cross port. Because light travels from left to right, the matrices multiply from right to left. Schematic, not to scale. Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

When the couplers are not 50/50, the two arms carry unequal fields and can no longer cancel completely, so the nulls fill in ([Figure 11.2b](#fig-11-2)). As $$\Delta\phi$$ changes, each output swings between the square of the sum of its two path amplitudes and the square of their difference. For couplers with power ratios $$\kappa_1^2$$ and $$\kappa_2^2$$, and equal arm losses, the **extinction ratio** of the cross port is therefore

$$\mathrm{ER}_\mathrm{cross} = \left(\frac{t_1\kappa_2 + \kappa_1 t_2}{t_1\kappa_2 - \kappa_1 t_2}\right)^2,$$

which is infinite only when the couplers are equal, $$\kappa_1^2 = \kappa_2^2$$. The bar port's two paths have amplitudes $$t_1t_2$$ and $$\kappa_1\kappa_2$$ instead, so its nulls are perfect when $$t_1t_2 = \kappa_1\kappa_2$$, that is when $$(1 - \kappa_1^2)(1 - \kappa_2^2) = \kappa_1^2\kappa_2^2$$, or $$\kappa_1^2 + \kappa_2^2 = 1$$. Unequal arm losses unbalance the fields in the same way. With ideal 50/50 couplers both ports then give

$$\mathrm{ER} = \left(\frac{a_1 + a_2}{a_1 - a_2}\right)^2,$$

so 0.2 dB more loss in one arm (1 mm of extra arm at 2 dB/cm) caps the extinction at 38.8 dB, and 1 dB caps it at 24.8 dB: this is why a long unbalanced arm slowly fills the nulls.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 11.1 · How good must the splitters be?</div>

With a perfect first coupler (50/50) and a second at 55/45, the cross port has $$t_1\kappa_2 = \sqrt{0.5}\sqrt{0.55} = 0.524$$ and $$\kappa_1t_2 = \sqrt{0.5}\sqrt{0.45} = 0.474$$, so ER = $$(0.998/0.050)^2 = 398$$, or 26 dB. At 60/40, ER drops to 20 dB. A switch that must block a channel by 30 dB needs couplers matched to within a few per cent, or a calibration, which is what tunable couplers and the "double MZI" are for.


{% include try-playground.html q="circuit=mzi" text="Build this Mach–Zehnder in the Photonics Playground and unbalance its splitters (Circuits tab)" %}
</div>

<figure id="fig-11-2">
  <img src="{{ '/assets/figs/ch11_phase.svg' | relative_url }}" style="width:600px" alt="Two plots against the phase difference between the arms: bar and cross power swapping as sine and cosine squared, and the cross-port power in decibels with nulls limited to minus 26 and minus 20 dB by unequal couplers">
  <figcaption><span class="capnum">Figure 11.2.</span> <strong>Outputs against the phase difference.</strong> (a) With ideal 50/50 couplers the bar and cross powers are \(\sin^2(\Delta\phi/2)\) and \(\cos^2(\Delta\phi/2)\): complementary, and a balanced MZI (\(\Delta\phi = 0\)) sends all the light to the cross port. (b) Cross-port power with a perfect first coupler and a second coupler at 50/50, 55/45 and 60/40: the null rises to −26 dB and −20 dB, the extinction ratios of Worked Example 11.1. Lossless arms. Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">11.3</span>Unbalanced MZIs

If the two arms differ in length by $$\Delta L$$, the phase difference depends on wavelength, $$\Delta\phi = 2\pi n_\mathrm{eff}\Delta L/\lambda$$, and the outputs oscillate across the spectrum. The spacing between adjacent maxima, the **free spectral range**, follows from the change of $$\Delta\phi$$ by $$2\pi$$, and because $$n_\mathrm{eff}$$ itself depends on wavelength it involves the group index $$n_g = n_\mathrm{eff} - \lambda\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}\lambda$$ ([Chapter 2]({% link chapters/02_em.md %})). Differentiating,

$$\frac{\mathrm{d}\Delta\phi}{\mathrm{d}\lambda} = 2\pi\Delta L\left(\frac{1}{\lambda}\frac{\mathrm{d}n_\mathrm{eff}}{\mathrm{d}\lambda} - \frac{n_\mathrm{eff}}{\lambda^2}\right) = -\frac{2\pi\Delta L}{\lambda^2}\left(n_\mathrm{eff} - \lambda\frac{\mathrm{d}n_\mathrm{eff}}{\mathrm{d}\lambda}\right) = -\frac{2\pi n_g\Delta L}{\lambda^2},$$

and a change of $$2\pi$$ takes a wavelength step of $$2\pi$$ divided by this slope:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Free spectral range of an unbalanced MZI</div>

$$\mathrm{FSR} = \frac{\lambda^2}{n_g\,\Delta L}$$

</div>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 11.2 · A 100 <span class="nc">µm</span> imbalance</div>

In 500 × 220 nm silicon strips at 1550 nm ($$n_g = 4.18$$, [Chapter 6]({% link chapters/06_soi.md %})), $$\Delta L = 100$$ µm gives FSR = $$1.55^2/(4.18 \times 100) = 5.75$$ nm. To separate channels 3.2 nm apart (the 400 GHz grid of the reference link) as an interleaver, you need FSR = 6.4 nm, so $$\Delta L = 2.4025/(4.18 \times 0.0064) = 90$$ µm.

</div>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">The effective index in the FSR</div>

$$\Delta\phi$$ is written with $$n_\mathrm{eff}$$, so it is tempting to write the FSR with it too. Design the interleaver of Worked Example 11.2 that way and $$\Delta L$$ comes out as $$2.4025/(2.446 \times 0.0064) = 153.5$$ µm instead of 90 µm. Its real FSR is $$\lambda^2/(n_g\Delta L) = 3.75$$ nm, 0.59 of the 6.4 nm wanted, and the neighbouring channel, which should leave by the other port, still leaves about 80 % of its power by this one. Every FSR in this book, of an MZI, a ring ([Chapter 12]({% link chapters/12_rings.md %})) or a cavity ([Chapter 13]({% link chapters/13_bragg.md %})), takes the group index; the effective index only fixes where the fringes sit.

</div>

**Try it.** Set the arm-length difference, the splitter ratios, the loss and the phase, and watch the field show where the light goes.

{% include demos/mzi.html %}

## <span class="secnum">11.4</span>Tuning and switching

A phase shifter on one arm slides the fringes without changing their spacing. With a balanced MZI ($$\Delta L = 0$$), a phase shift of π switches the light from one output to the other: the **MZI switch**, the building block of switch fabrics and of the interferometer meshes used for photonic computing ([Figure 11.3](#fig-11-3), [Chapter 42]({% link chapters/42_apps.md %})). The phase shifter can be a heater (slow, efficient, [Chapter 18]({% link chapters/18_thermal.md %})) or an electro-optic section (fast, [Chapters 19–20]({% link chapters/19_eo.md %})); driven with data, the same MZI is a modulator.

<figure id="fig-11-3">
  <img src="{{ '/assets/figs/ch11_switch.svg' | relative_url }}" style="width:600px" alt="Left: a balanced MZI switch with the heater off sending light to the cross port, and with the heater on sending it to the bar port. Right: a four by four Beneš network of six two by two switches in three stages routing four coloured inputs to four outputs">
  <figcaption><span class="capnum">Figure 11.3.</span> <strong>MZI switches.</strong> (a) A balanced MZI with a heater on one arm: with no phase difference the light crosses; a phase shift of π sends it to the bar port. (b) Six such 2 × 2 switches in three stages form a 4 × 4 Beneš network, which can connect the inputs to the outputs in any order. Here in 1 → out 3, in 2 → out 1, in 3 → out 4 and in 4 → out 2, with the switch states (bar or cross) found by trying all 64 settings. Schematic, not to scale. Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

**Why every balanced MZI has a heater.** A balanced MZI ignores errors its two arms share, such as the film thickness or a width offset common to both, but not the difference between them. Sidewall roughness alone gives two nominally identical 500 nm strip arms that run side by side a random phase difference of σ = 0.09 rad over 100 µm and 0.29 rad over 1 mm, and arms far apart add the gradient of the width across the die ([Section 38.4]({% link chapters/38_variation.md %}#384mismatch-devices-side-by-side)). In the cross state the bar port then leaks $$\sin^2(\Delta\phi/2)$$: −16.8 dB at one sigma for 1 mm arms, −7.5 dB at three sigma. A switch that must block by 30 dB needs $$\lvert\Delta\phi\rvert < 0.063$$ rad, which untuned 1 mm arms meet on 17 % of dies and 100 µm arms on about half. A heater fixes this for little power: three sigma of 1 mm arms, 0.87 rad, takes 7.1 mW from a plain TiN heater with $$P_\pi$$ = 25.6 mW ([Chapter 18]({% link chapters/18_thermal.md %})). Heating only adds phase, so put a heater on each arm; with one, an error of the wrong sign costs $$2\pi$$ less the error.

## <span class="secnum">11.5</span>Cascaded and lattice filters

One unbalanced MZI has a sinusoidal response, which is a poor filter: its passband is rounded and its rejection grows slowly away from the nulls. Cascading MZIs, with couplers of chosen ratios and delays that are multiples of a unit $$\Delta L$$, synthesises higher-order responses, exactly as digital filters are built from delays and weights: flat-top passbands, sharp edges and interleavers that split a WDM comb into odd and even channels ([Figure 11.4](#fig-11-4), [Chapter 14]({% link chapters/14_wdm.md %})). Each extra stage adds a coupler and a phase that must be accurate, so lattice filters are usually tuned with heaters after fabrication.

Lattice designs describe each coupler by its **coupling angle** θ, with $$t = \cos\theta$$ and $$\kappa = \sin\theta$$, so that it crosses $$\kappa^2 = \sin^2\theta$$ of the power (for a directional coupler $$\theta = \kappa_9L$$, Section 9.6; this θ has nothing to do with the beam angles of Chapters 15–17). A 45° coupler is a 3 dB coupler, 60° crosses 75 % and 75° crosses 93 %. The lattice of [Figure 11.4](#fig-11-4) takes these three in the **maximally flat** design: the couplers are chosen so that as many derivatives of the transmission as possible vanish at the centre of the passband and of the stop band, which makes the response as flat there as the number of stages allows, without ripple, like the Butterworth filters of [Chapter 14]({% link chapters/14_wdm.md %}). For this two-stage lattice the power lost from the passband grows as the fourth power of the phase offset from its centre, against the square for a single MZI: $$1.9\times10^{-9}$$ against $$2.5\times10^{-5}$$ at 0.01 rad.

<figure id="fig-11-4">
  <img src="{{ '/assets/figs/ch11_lattice.svg' | relative_url }}" style="width:600px" alt="Top: schematic of a two-stage MZI lattice with three couplers of 50, 75 and 93 percent and delay loops of delta L and two delta L. Bottom: transmission in decibels of its odd and even ports against wavelength from 1544 to 1558 nm, with flatter passbands and wider stop bands than a single MZI, and the four channels of the reference link marked">
  <figcaption><span class="capnum">Figure 11.4.</span> <strong>A two-stage lattice interleaver.</strong> (a) Three couplers that cross 50 %, 75 % and 93 % of the power, delays of \(\Delta L\) and \(2\Delta L\), and heaters to trim the phases. (b) Its two outputs (solid) against a single MZI with the same \(\Delta L\) (dashed), for \(\Delta L = 90\) µm in silicon strips (\(n_g = 4.18\), Worked Example 11.2): with an FSR of 6.4 nm, the odd channels of the reference link's 400 GHz grid leave one port and the even channels the other. The lattice's passband stays within 0.5 dB over 1.9 nm (single MZI: 1.4 nm) and it rejects the neighbouring channel by more than 20 dB over 1.0 nm (single MZI: 0.4 nm). Ideal lossless couplers in the maximally flat design (coupling angles 45°, 60° and 75°). Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">11.6</span>MZIs as test structures

Because the FSR depends only on $$n_g$$ and the drawn $$\Delta L$$, an unbalanced MZI is the standard way to measure the group index on a chip: find the spacing of the fringes, and

$$n_g = \frac{\lambda^2}{\mathrm{FSR}\,\Delta L}.$$

A set of MZIs with different $$\Delta L$$ gives several estimates and an error bar ([Figure 11.5](#fig-11-5)); the depth of the fringes measures how well the couplers are balanced. This is one of the first things you put on a test chip and one of the first analyses of [Chapter 40]({% link chapters/40_analysis.md %}). [Lab 4]({% link labs/lab04_sax.md %}) builds these MZIs from compact models of a coupler and a waveguide, reads $$n_g$$ back from their FSR, and compares the lattice of Figure 11.4 with a single MZI.

<figure id="fig-11-5">
  <img src="{{ '/assets/figs/ch11_ng.svg' | relative_url }}" style="width:600px" alt="Left: bar-port spectra from 1540 to 1560 nm of unbalanced MZIs with arm-length differences of 50, 100 and 300 micrometres, with free spectral ranges of 11.5, 5.75 and 1.92 nm marked. Right: free spectral range against arm-length difference on log axes, with the group-index line through the three designs and a dashed effective-index line above it">
  <figcaption><span class="capnum">Figure 11.5.</span> <strong>Group index from the fringe spacing.</strong> (a) Bar-port spectra of unbalanced MZIs in 500 × 220 nm silicon strips with \(\Delta L\) = 50, 100 and 300 µm: the FSR is 11.5, 5.75 and 1.92 nm, and \(\lambda^2/(\mathrm{FSR}\,\Delta L)\) returns \(n_g = 4.18\) from each. (b) FSR at 1550 nm against \(\Delta L\): with the group index (solid), and as the effective index 2.446 would wrongly predict it (dashed), 1.71 times too large. Shaded: the 50–300 µm range suggested below for a first chip. Ideal couplers; the fringes are placed symmetrically about 1550 nm. Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">11.7</span>Scattering parameters

The matrices of Section 11.2 follow light one way. A real component also sends some light back, and a link is a chain of components, each reflecting a little. **Scattering parameters** (S-parameters) describe both directions at once, in the same way for an optical device and for an electrical one, so they are the common language of a photonic transmitter and receiver.

**Waves and ports.** At each port $$n$$ of a device, define an incident wave $$a_n$$ travelling in and an outgoing wave $$b_n$$ travelling out ([Figure 11.6](#fig-11-6)a). The device is linear, so every outgoing wave is a sum of the incident ones, $$\mathbf{b} = S\,\mathbf{a}$$. For a two-port,

$$b_1 = S_{11}a_1 + S_{12}a_2, \qquad b_2 = S_{21}a_1 + S_{22}a_2.$$

Each element is measured with every other port terminated so that nothing comes back into it, and is read "out at the first index, in at the second":

- $$S_{11} = b_1/a_1$$: the **reflection at port 1**, what comes back to the source;
- $$S_{21} = b_2/a_1$$: the **transmission from port 1 to port 2**, the forward gain or loss;
- $$S_{12} = b_1/a_2$$: the **reverse transmission**, from port 2 to port 1;
- $$S_{22} = b_2/a_2$$: the **reflection at port 2**, what a load sees looking back into the device.

The S-parameters are complex: a magnitude and a phase. In decibels, the **insertion loss** is $$\mathrm{IL} = -20\log_{10}\lvert S_{21}\rvert$$ and the **return loss** $$\mathrm{RL} = -20\log_{10}\lvert S_{11}\rvert$$, both positive numbers for a passive device; "a coupler reflects −15 dB" and "a return loss of 15 dB" say the same thing. The factor is 20 because $$S$$ relates amplitudes and the powers go as their squares.

**Power waves, not fields.** The waves are normalised so that $$\lvert a_n\rvert^2$$ and $$\lvert b_n\rvert^2$$ are the powers they carry {% include cite.html keys="haus1984,kurokawa1965,pozar2012" %}. On a transmission line of reference impedance $$Z_0$$, $$a = (V + Z_0I)/(2\sqrt{Z_0})$$ and $$b = (V - Z_0I)/(2\sqrt{Z_0})$$ with rms phasors; in a waveguide, $$a$$ multiplies a mode profile normalised to carry 1 W. The normalisation matters whenever the two ports differ. At a flat silicon–air facet the field reflection is $$r = (3.476 - 1)/(3.476 + 1) = 0.553$$, and the field transmission is 1.553 from silicon to air but 0.447 from air to silicon. Neither is an S-parameter. Weighted by the square roots of the impedances (here the indices), both become $$S_{21} = S_{12} = 2\sqrt{3.476}/4.476 = 0.833$$: 69.4 % of the power through (1.59 dB of insertion loss), 30.6 % back (a return loss of 5.1 dB), and $$\lvert S_{11}\rvert^2 + \lvert S_{21}\rvert^2 = 1$$.

**Reference planes and phase.** An S-parameter belongs to stated planes, one per port. Move port $$n$$'s plane outwards along a waveguide by $$\ell_n$$ and every element picks up $$e^{-j\beta\ell_n}$$ for each time its index names that port: $$S_{21}$$ turns by $$\beta(\ell_1 + \ell_2)$$, $$S_{11}$$ by $$2\beta\ell_1$$. In a 500 × 220 nm strip, β is 9.9 rad/µm, so the phase of $$S_{11}$$ repeats every 317 nm of plane position, and that of $$S_{21}$$ across 1 mm of strip drifts by 0.81 rad per kelvin. On a line with an RF index of 3.6, 1 mm turns $$S_{21}$$ by 108° at 25 GHz. The magnitudes do not depend on the planes; the phases mean something only with them, which is why budgets use magnitudes and circuit models must state their planes ([Chapter 34]({% link chapters/34_simtools.md %})).

**Mismatch loss.** Light or power that is reflected does not get through: a port with reflection $$S_{11}$$ passes at most $$1 - \lvert S_{11}\rvert^2$$ of the incident power, a **mismatch loss** of $$-10\log_{10}(1 - \lvert S_{11}\rvert^2)$$. It is small for good matches (0.04 dB at a return loss of 20 dB, 0.14 dB at 15 dB) and grows quickly below about 10 dB (0.46 dB). It is already part of $$S_{21}$$; the harm reflections do lies elsewhere, in the ripples and the feedback of Sections 11.9 and 11.10. A 40 Ω line in a 50 Ω system, for example, has $$\lvert\Gamma\rvert = 10/90 = 0.111$$: a return loss of 19.1 dB and a mismatch loss of only 0.05 dB.

<figure id="fig-11-6">
  <img src="{{ '/assets/figs/ch11_sdefs.svg' | relative_url }}" style="width:620px" alt="Three schematics. a: a two-port box S between two waveguides, with dashed reference planes, incident waves a1 and a2 arriving at ports 1 and 2 and outgoing waves b1 and b2 leaving them, and the two equations b1 = S11 a1 + S12 a2 and b2 = S21 a1 + S22 a2. b: a directional coupler with ports 1 and 2 on the left and 3 and 4 on the right, S31 = t on the bar path and S41 = minus j kappa on the cross path, and the equations b3 = t a1 minus j kappa a2 and b4 = minus j kappa a1 plus t a2. c: a Y-branch with port 1 on the stem and ports 2 and 3 on the arms; 1 W entering port 2 leaves port 1 as 0.5 W while 0.5 W radiates as the odd mode, with S12 = S13 = 1 over root 2">
  <figcaption><span class="capnum">Figure 11.6.</span> <strong>Waves, ports and two constraints.</strong> (a) A two-port: incident waves \(a_n\) (red) and outgoing waves \(b_n\) (blue) at reference planes (dashed); \(S_{11}\) and \(S_{22}\) are reflections, \(S_{21}\) and \(S_{12}\) transmissions. (b) A directional coupler is a four-port that reflects nothing; its S-matrix holds only the transmission block \(C\) of Section 11.2, \(S_{31} = S_{42} = t\) and \(S_{41} = S_{32} = -j\kappa\). (c) A matched, reciprocal Y-branch is a lossy three-port: since \(S_{21} = S_{31} = 1/\sqrt{2}\), reciprocity gives \(S_{12} = 1/\sqrt{2}\), so light entering one arm reaches the stem with half its power, and the other half radiates (Section 11.8). Schematics. Drawn by <code>figsrc/ch11_sparams.py</code>.</figcaption>
</figure>

## <span class="secnum">11.8</span>Reciprocity and losslessness

Two physical facts constrain every passive S-matrix, and between them they explain the −j of the coupler and the lost half of the Y-branch.

**Reciprocity.** A linear, time-invariant device made of ordinary materials, with no magnetic bias, transmits from port $$i$$ to port $$j$$ exactly as from $$j$$ to $$i$$: $$S = S^\mathsf{T}$$, so $$S_{12} = S_{21}$$ (Lorentz reciprocity). This holds whatever the device's loss or asymmetry, and it is why the field transmissions of the facet above differ while its $$S_{21}$$ and $$S_{12}$$ agree. It fails only when one of those conditions is broken: a magneto-optic material under a magnetic field (the Faraday isolators and circulators of fibre optics, garnet on silicon), a time-varying device such as a travelling-wave modulator driven to shift light in frequency, or a nonlinear one ([Section 27.10]({% link chapters/27_lasersonsi.md %}#2710isolators-and-non-reciprocity)) {% include cite.html keys="jalas2013" %}. An isolator has $$S_{21} \approx 1$$ and $$S_{12} \approx 0$$; nothing made of silicon, oxide and metal alone can do that.

**Losslessness.** A device that neither absorbs nor radiates conserves power for every combination of inputs, which requires $$S^\dagger S = I$$: the S-matrix is unitary. Its columns have unit length (all the power entering one port leaves somewhere) and are orthogonal to each other. Three consequences follow:

- **A lossless two-port has $$\lvert S_{11}\rvert = \lvert S_{22}\rvert$$ and $$\lvert S_{12}\rvert = \lvert S_{21}\rvert$$,** even if it is non-reciprocal. It can only be non-reciprocal in phase, as a gyrator is. So a lossless isolator is impossible: the backward light must be absorbed, or sent to a third port, which is what a circulator does.
- **Symmetric devices need a quadrature phase.** For a reciprocal two-port with $$S_{11} = S_{22} = r$$ and $$S_{21} = S_{12} = \tau$$, orthogonality of the columns gives $$r^*\tau + \tau^*r = 2\,\mathrm{Re}(r^*\tau) = 0$$: reflection and transmission are 90° apart. The same algebra applied to the transmission block $$C$$ of a matched, mirror-symmetric four-port ([Figure 11.6](#fig-11-6)b), with bar paths $$t$$ and cross paths $$c$$, gives $$\mathrm{Re}(t^*c) = 0$$. With $$t$$ real, $$c = \pm j\kappa$$, and this book takes $$-j\kappa$$, as in [Section 9.6]({% link chapters/09_couplers.md %}). The −j of the coupler is unitarity, not a convention.
- **A reciprocal, lossless three-port cannot be matched at all three ports.** Suppose $$S_{11} = S_{22} = S_{33} = 0$$ and $$S = S^\mathsf{T}$$. Orthogonality of the columns then gives $$S_{13}S_{23}^* = S_{12}S_{23}^* = S_{12}S_{13}^* = 0$$, so at least two of the three transmissions vanish, while unit columns need $$\lvert S_{12}\rvert^2 + \lvert S_{13}\rvert^2 = 1$$ and its two cyclic partners, which needs each to be $$1/\sqrt{2}$$. No such matrix exists. A Y-branch is matched and reciprocal, so it must be lossy, and it is: run forwards it splits without loss, $$S_{21} = S_{31} = 1/\sqrt{2}$$, but run backwards from one arm it passes $$\lvert S_{12}\rvert^2 = 1/2$$ to the stem and radiates the other half, −3.01 dB ([Figure 11.6](#fig-11-6)c, [Section 10.1]({% link chapters/10_mmi.md %})). The radiated odd mode is its missing fourth port. A 2 × 2 MMI or directional coupler has that fourth port as a real waveguide, so it can be matched, reciprocal and lossless at once: the light a Y-branch would radiate leaves by the second output instead, which is why an MZI built from 2 × 2 couplers has two complementary outputs and one built from Y-branches has one.

**Try it.** The second mode of the demo below is a lossless 2 × 2 sandbox: choose $$\lvert S_{21}\rvert$$ and the phases, and see what unitarity forces on the rest, then try to make an isolator.

## <span class="secnum">11.9</span>Cascading two-ports

A chain of two-ports is not simply the product of their S-matrices, because each output wave of one block is an input wave of the next. Two equivalent ways handle it:

- **Wave-cascading (T) matrices** regroup the waves by side, $$(a_1, b_1)^\mathsf{T} = T\,(b_2, a_2)^\mathsf{T}$$, with $$T = \frac{1}{S_{21}}\begin{pmatrix}1 & -S_{22}\\ S_{11} & S_{21}S_{12} - S_{11}S_{22}\end{pmatrix}$$. Then a chain is the ordered product $$T = T_AT_BT_C\cdots$$, exactly as the transfer matrices of [Section 13.3]({% link chapters/13_bragg.md %}).
- The **Redheffer star product** combines S-matrices directly. For blocks A then B,

$$S_{21} = \frac{S_{21}^AS_{21}^B}{1 - S_{22}^AS_{11}^B}, \qquad S_{11} = S_{11}^A + \frac{S_{21}^AS_{12}^AS_{11}^B}{1 - S_{22}^AS_{11}^B}.$$

The denominator is the sum of all the round trips between the two blocks' facing reflections, the geometric series of the Fabry–Pérot cavity in [Section 13.5]({% link chapters/13_bragg.md %}). A length $$L$$ of waveguide or fibre between them is a block of its own, $$S_{21} = S_{12} = \sqrt{A}\,e^{-j\beta L}$$ with $$A$$ its single-pass power transmission. Both methods give the same numbers (the script for this section checks them against each other to $$10^{-16}$$).

**When decibels add.** Without reflections the denominator is 1, $$\lvert S_{21}\rvert$$ is the product of the blocks', and their insertion losses in decibels add: this is every link budget, and every product of Section 11.2. With reflections they add only on average. Writing $$\rho = \lvert S_{22}^A\rvert\lvert S_{11}^B\rvert A$$ for the round-trip product, the transmission swings with the round-trip phase between the sum of the decibels plus $$20\log_{10}[1/(1 - \rho)]$$ and minus $$20\log_{10}(1 + \rho)$$, a ripple of

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Ripple between two reflections</div>

$$\Delta_\mathrm{pp} = 20\log_{10}\frac{1 + \rho}{1 - \rho} \approx 17.4\,\rho\ \mathrm{dB}, \qquad \rho = \lvert S_{22}^A\rvert\,\lvert S_{11}^B\rvert\,A, \qquad \Delta\lambda = \frac{\lambda^2}{2n_gL}, \quad \Delta f = \frac{c}{2n_gL}$$

</div>

peak to trough, repeating every $$\Delta\lambda$$ in wavelength or $$\Delta f$$ in frequency, with $$n_g$$ and $$L$$ the group index and length between the two reflections. Two −15 dB reflections with nothing lost between them ($$\rho = 0.032$$) ripple by 0.55 dB, the fringes of [Section 15.5]({% link chapters/15_gc.md %}); two at −20 dB by 0.17 dB; two at −10 dB, common in RF ($$\rho = 0.1$$), by 1.7 dB, so adding their decibels is wrong by up to +0.92 / −0.83 dB at any one frequency. The depth depends only on the reflections and the loss between them; the spacing sets only the period. Averaged over a period the error vanishes (to $$4.3\rho^2$$ dB), which is why budgets that add decibels still work for broadband signals and incoherent light.

## <span class="secnum">11.10</span>A transmitter-to-receiver chain

[Figure 11.7](#fig-11-7) draws one lane of the reference link as a chain of two-ports: the DFB laser, the transmitter's ring modulator and routing, the transmit grating coupler, a connector, 2 km of fibre, a second connector, the receive grating coupler, and the demultiplexer and photodiode. Each has an $$S_{21}$$, its insertion loss in [Table 41.1]({% link chapters/41_links.md %}#tab-41-1), and an $$S_{11}$$, its back-reflection: −15 to −20 dB for a grating coupler (Chapter 15), −14.8 dB for a flat oxide–air facet and about −21 dB once angled at 8° ([Chapter 16]({% link chapters/16_edge.md %})), and around −50 dB for a polished (UPC) fibre connector, the value assumed here.

**Feedback into the laser.** A reflection $$\lvert S_{11}\rvert^2$$ at some element returns to the laser after passing twice through everything in between, so it arrives at $$\lvert S_{11}\rvert^2$$ times the round-trip $$\lvert S_{21}\rvert^2$$, or in decibels its $$S_{11}$$ less twice the insertion loss before it. A DFB laser tolerates about −40 to −30 dB of feedback before coherence collapse ([Section 25.5]({% link chapters/25_dynamics.md %}#255optical-feedback)) {% include cite.html keys="tkach1986" %}, and a grating coupler on the same chip as the laser reflects far more than that. Either the reflections reaching the laser are kept below that level, or an isolator of 20 dB or more goes between them ([Section 27.10]({% link chapters/27_lasersonsi.md %}#2710isolators-and-non-reciprocity)).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 11.3 · The reference link as S-parameters</div>

**Transmission.** With the losses of [Table 41.1]({% link chapters/41_links.md %}#tab-41-1), the lane's $$S_{21}$$ is $$-3.0 - 0.8 - 3.0 - 0.5 - 0.4 - 0.5 - 3.0 - 1.5 = -12.7$$ dB, so the +10 dBm laser delivers −2.7 dBm to the photodiode, as Chapter 41 found. That sum assumes the reflections are small, which the rest of this example checks.

**Reflection at the laser.** Take both grating couplers at −15 dB and the connectors at −50 dB. The transmit coupler sits behind 3.8 dB of modulator and routing, so it returns $$-15 - 2 \times 3.8 = -22.6$$ dB to the laser. The receive coupler, 2 km away behind 8.2 dB, returns $$-15 - 2 \times 8.2 = -31.4$$ dB; the connectors return −63.6 and −65.4 dB. Their powers add to an $$S_{11}$$ of −22.1 dB seen by the laser (−19.8 dB if the fields happened to add in phase), 8 to 18 dB above the DFB's tolerance ([Figure 11.7](#fig-11-7)c). Without an isolator both couplers would have to reflect less than −33.0 dB for the laser to see −40 dB, or less than −27.9 dB for −35 dB. With a 20 dB isolator the laser sees −42.1 dB.

**Ripple: 2 m of fibre against 5 mm on a chip.** The two couplers face each other, so they form a cavity. In the lab, joined by a 2 m patch cord and its two connectors (2.0 dB of round-trip loss), $$\rho = 10^{(-15 - 15 - 2.0)/20} = 0.025$$ and the transmission ripples by 0.44 dB peak to trough with a period of $$\lambda^2/(2n_gL) = (1.55\ \mu\mathrm{m})^2/(2 \times 1.468 \times 2\ \mathrm{m}) = 0.41$$ pm, or 51 MHz. The same two couplers 5 mm apart on one chip, joined by strip waveguide at 2 dB/cm, also lose 2.0 dB per round trip and ripple by the same 0.44 dB, but every 57.5 pm (7.2 GHz) ([Figure 11.7](#fig-11-7)b). Whether the ripple is seen depends on the source. Its round trip, 19.6 ns in the 2 m cord and 0.14 ns on the chip, is shorter than the 152 ns coherence time of a 2.1 MHz laser line ([Chapter 25]({% link chapters/25_dynamics.md %})), so both cavities interfere: the patch cord's fringe keeps 88 % of its depth (0.38 dB) and drifts past the laser every 0.41 pm, about 4 mK of DFB temperature, as a slow wander of the received power; the chip's 7.2 GHz ripple sits inside the 50 Gb/s signal's band as an echo 7 bits late at −32 dB. Over the link's real 2 km the round trip is 19.6 µs, a hundred coherence times, so the fringes average out completely and leave only a doubly reflected copy at −32.8 dB, a small interferometric noise.

**Verdict.** The link's $$S_{21}$$ budget stands. Its $$S_{11}$$ does not: the transmit coupler alone puts −22.6 dB back into the laser, so the reference link needs an isolator after the laser, as the fibre-pigtailed laser packages of Section 27.2 provide, or couplers that reflect below about −33 dB.

</div>

<figure id="fig-11-7">
  <img src="{{ '/assets/figs/ch11_txrx.svg' | relative_url }}" style="width:640px" alt="a: block diagram of one lane of the reference link, from a DFB laser through a ring modulator and routing, a transmit grating, a connector, 2 km of fibre, a second connector and a receive grating to the demultiplexer and photodiode, with the S21 of each block in dB above it (minus 3.8, 3.0, 0.5, 0.4, 0.5, 3.0 and 1.5) and the S11 of the reflecting blocks (minus 15 for the gratings, minus 50 for the connectors); blue return paths show the transmit grating's reflection reaching the laser at minus 22.6 dB and the receive grating's at minus 31.4 dB. b: two plots of S21 minus its mean against wavelength, a sinusoidal ripple of 0.44 dB peak to trough with a period of 57.5 pm for couplers 5 mm apart on a chip, and the same ripple with a period of 0.409 pm for couplers joined by 2 m of fibre. c: horizontal bars of the reflected power at the laser: transmit grating minus 22.6, receive grating minus 31.4, connectors minus 63.6 and minus 65.4, sum minus 22.1 dB, against a shaded DFB limit from minus 40 to minus 30 dB">
  <figcaption><span class="capnum">Figure 11.7.</span> <strong>The reference link as a chain of two-ports (Worked Example 11.3).</strong> (a) One lane of Table 41.1, with the \(S_{21}\) and \(S_{11}\) of each block in dB; the blue paths are the grating couplers' reflections, referred to the laser by subtracting twice the loss in between. (b) \(S_{21}\) of two grating couplers (−3 dB, −15 dB reflection each) with 2 dB of round-trip loss between them, for a monochromatic source: 5 mm of strip waveguide (\(n_g\) = 4.18) and 2 m of fibre with two connectors (\(n_g\) = 1.468) ripple by the same 0.44 dB, with periods 140 times apart. (c) The reflections reaching the laser against the DFB's tolerance of about −40 to −30 dB (Figure 25.5): the transmit coupler alone exceeds it by 7–17 dB. Connectors assumed at −50 dB. Drawn by <code>figsrc/ch11_sparams.py</code>.</figcaption>
</figure>

**Measuring S21 and S11 against wavelength.** A power meter behind a swept laser gives $$\lvert S_{21}\rvert^2$$, which is what [Chapter 39]({% link chapters/39_testing.md %}#393calibration-and-de-embedding) de-embeds with loopbacks. An **optical vector network analyser** measures the complex $$S_{21}$$ and $$S_{11}$$: a tunable laser sweeps through the device and through a reference arm, and the interference of the two, recorded against wavelength with a polarisation-diverse receiver, gives the amplitude and phase of the transmitted and reflected light, hence the loss, the group delay and the dispersion. **Optical frequency-domain reflectometry** (OFDR) {% include cite.html keys="soller2005" %} uses the same interferometer and Fourier-transforms the reflected spectrum into reflection against distance, each reflector appearing at $$z = ct/(2n_g)$$. A sweep over a band $$B$$ resolves $$c/(2n_gB)$$: 40 nm (5.0 THz) separates reflections 7.2 µm apart on a silicon chip and 20.5 µm apart in fibre, and a 0.1 pm (12.5 MHz) step reaches 8.2 m of fibre. So OFDR finds which coupler, facet or bend causes a ripple, and the ripple period does the same by hand: $$L = \lambda^2/(2n_g\Delta\lambda)$$.

**Try it.** Build a chain of up to four blocks, set each one's $$S_{21}$$, $$S_{11}$$ and the spacing to the next, and watch the ripple, the power sent back to the source and the decibel budget. Switch to the RF chain for the electrical side of Section 11.11, or to the lossless sandbox of Section 11.8.

{% include demos/sparams.html %}

## <span class="secnum">11.11</span>S-parameters on the RF side

The electrical half of a transceiver is measured the same way, with a vector network analyser (VNA) on 50 Ω ports, and the same reasoning about matches and echoes applies.

**A travelling-wave electrode as a two-port.** Probe the electrode of [Chapter 20]({% link chapters/20_modulators.md %})'s 3 mm silicon MZM at both ends, with no termination: port 2 of the VNA is the 50 Ω termination. Its $$S_{11}$$ shows the impedance match, and its $$S_{21}$$ the electrode loss ([Figure 11.8](#fig-11-8)a). A junction-loaded line whose loss grows as $$\alpha_0\sqrt{f}$$ reproduces Chapter 20's 30 GHz at 3 mm when velocity-matched if $$\alpha_0 = 3.9$$ dB/(cm·√GHz): 6.4 dB over the 3 mm at 30 GHz, the loss at which the drive the light sees, averaged along the electrode, $$(1 - e^{-\alpha L})/(\alpha L)$$, is down by 3 dB. With $$n_\mathrm{RF} = 3.6$$ against $$n_g = 3.9$$ the bandwidth becomes 27.8 GHz; velocity mismatch alone would allow 147 GHz, as Worked Example 20.1 says. A 50 Ω line has no $$S_{11}$$ at all. If the junction loads the line down to 40 Ω (an illustrative value), $$S_{11}$$ rises to −15.6 dB (−13.2 dB without loss) at 6.9 GHz and returns to zero every $$c/(2n_\mathrm{RF}L) = 13.9$$ GHz, while $$S_{21}$$ barely changes.

**The electro-optic S21.** What matters for the light is the **EO response**: the modulation of the optical power against the frequency of the drive. A **lightwave component analyser**, a VNA with a calibrated optical source and photoreceiver ([Section 39.6]({% link chapters/39_testing.md %}#396high-speed-testing)), measures it as an $$S_{21}$$ from an electrical port to an optical one, usually normalised to its low-frequency value, and the EO bandwidth is where it falls by 3 dB (electrical). [Figure 11.8](#fig-11-8)b shows why the 40 Ω line matters more here than its −15.6 dB suggests: terminated in 50 Ω, the wave reflected at the far end adds to the drive at low frequencies, where it is in step with the light, but not at high ones, so the response drops by 1.0 dB within the first few gigahertz and the 3 dB bandwidth falls from 27.8 to 12.1 GHz. Terminated in its own 40 Ω the line reflects nothing and recovers the full 27.8 GHz, at the price of 11 % less voltage from a 50 Ω driver.

**The photodiode's S22 and O/E response.** Seen from its electrical port, Chapter 21's germanium photodiode is a current source behind 22 fF and about 20 Ω. Its $$S_{22}$$ is nearly a full reflection: −0.20 dB at 25 GHz and −0.68 dB at 48 GHz, at a phase that turns with frequency. A photodiode is not matched to 50 Ω and should not be; it drives the TIA as a current ([Chapter 21]({% link chapters/21_pd.md %})). The same measurement with the optical port first gives its **O/E $$S_{21}$$**, the responsivity against frequency, $$20\log_{10}(0.93\ \mathrm{A/W}) = -0.63$$ dB relative to 1 A/W at low frequency. The product of its transit-time and RC responses (54 and 103 GHz) falls by 3 dB at 46.6 GHz, close to the 48 GHz of Chapter 21's rule of thumb.

<figure id="fig-11-8">
  <img src="{{ '/assets/figs/ch11_rf.svg' | relative_url }}" style="width:620px" alt="a: electrical S-parameters in dB against frequency from 0 to 67 GHz: S21 of a 3 mm travelling-wave electrode falling from 0 to about minus 9.6 dB for 50 and 40 ohm lines, nearly on top of each other; S11 of the 40 ohm line rising to about minus 15.6 dB with nulls every 13.9 GHz; the photodiode's S22 close to 0 dB, falling to about minus 1 dB at 67 GHz. b: normalised responses in electrical dB against frequency: the MZM's electro-optic response with a 50 ohm line crossing minus 3 dB near 28 GHz, the same with a 40 ohm line and 50 ohm termination dropping quickly and crossing minus 3 dB near 12 GHz, with a 40 ohm line and 40 ohm termination on top of the 50 ohm curve, and the germanium photodiode's opto-electronic response crossing minus 3 dB near 47 GHz">
  <figcaption><span class="capnum">Figure 11.8.</span> <strong>The RF side in S-parameters.</strong> (a) The 3 mm travelling-wave electrode of Chapter 20 measured as a two-port on 50 Ω (\(n_\mathrm{RF}\) = 3.6, loss 3.9 dB/(cm·√GHz)): \(S_{21}\) is the electrode loss, nearly the same for 50 and 40 Ω lines; a 40 Ω line's \(S_{11}\) ripples every 13.9 GHz. Chapter 21's photodiode (22 fF, 20 Ω) has \(S_{22}\) close to 0 dB: a full reflection. (b) Normalised electro-optic response of the MZM (\(n_g\) = 3.9): 27.8 GHz with a matched line; 12.1 GHz with a 40 Ω line ending in 50 Ω; 27.8 GHz again when the 40 Ω line ends in 40 Ω. The photodiode's opto-electronic response, transit (54 GHz) times RC (103 GHz), crosses −3 dB at 46.6 GHz. Simple line models; the electrode's 40 Ω is illustrative. Drawn by <code>figsrc/ch11_sparams.py</code>.</figcaption>
</figure>

**Calibration and de-embedding.** A VNA measures the device through cables, connectors, bias tees and probes, each an unknown two-port in front of each port. **Calibration** measures known standards and solves for these error boxes, moving the reference planes to the probe tips. **SOLT** uses a short, an open, a load and a thru, all of which must be known; **TRL** uses a thru, an unknown but repeatable reflect and a line whose impedance sets the reference, which suits on-wafer lines {% include cite.html keys="engen1979" %}, and multiline TRL uses several lines to cover a wide band {% include cite.html keys="marks1991" %}. What lies between the probe tips and the device, pads and access lines, is then removed by **de-embedding**: with T-matrices, $$T_\mathrm{DUT} = T_A^{-1}\,T_\mathrm{meas}\,T_B^{-1}$$, or by subtracting the open and short pad structures measured on the same wafer. An LCA adds the optical side's calibration, the photoreceiver's own known response, so that what remains is the modulator's or the photodiode's alone.

**Why reflections close the eye.** Between the driver and the electrode lie a package line and a bond wire, and each joint reflects. Take a driver whose output has a return loss of 10 dB ($$\lvert\Gamma\rvert = 0.32$$), 2 mm of package line ($$n \approx 2.2$$) and a 0.2 nH bond wire to the 40 Ω electrode: at 25 GHz the wire alone reflects −10.5 dB, and wire and electrode together −8.9 dB ($$\lvert\Gamma\rvert = 0.36$$). Part of every bit is reflected at the electrode, again at the driver, and arrives as an echo of $$0.32 \times 0.36 = 0.11$$ of the signal, 31 ps (1.6 bits at 50 Gb/s) late, followed by fainter ones. In the worst data pattern the echoes subtract from the eye's opening, by $$\sum_k \rho^k = 12.9$$ %, about 0.6 dB of optical power at the receiver. In the frequency domain this is the ripple of Section 11.9 in the drive's $$S_{21}$$. The remedies are the same as for light: shorter or flip-chip connections, matched driver outputs and terminations, and equalisation for what remains ([Chapter 41]({% link chapters/41_links.md %})).

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The arm-length difference sets the period; the couplers, the arm losses and the arms' random phase difference set the depth. The fringes repeat every $$\mathrm{FSR} = \lambda^2/(n_g\Delta L)$$, with the group index: 11.5, 5.75 and 1.92 nm for $$\Delta L$$ = 50, 100 and 300 µm of 500 × 220 nm strip, and 90 µm gives the 6.4 nm of an interleaver for the reference link's 3.2 nm grid. Where the fringes sit follows $$n_\mathrm{eff}\Delta L$$, which moves them by 0.59 nm per nanometre of width ([Chapter 38]({% link chapters/38_variation.md %})), so their position is trimmed with a heater. The extinction is capped by the couplers (26 dB with a 55/45 coupler against a perfect one, 20 dB at 60/40), by unequal arm losses (38.8 dB for 0.2 dB of difference, 24.8 dB for 1 dB) and, in a balanced MZI, by the arms' random phase difference until a heater removes it. So choose $$\Delta L$$ from $$n_g$$ for the FSR you need; when you need more than about 25 dB, match the couplers to within a few per cent or use splitters that are 50/50 by symmetry; keep the arm losses equal; and put a heater on each arm.

</div>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Your first chip</div>

Include two or three unbalanced MZIs between grating couplers, with $$\Delta L$$ between about 50 and 300 µm (FSR from about 11 to 2 nm at 1550 nm), built from the PDK's Y-branches or broadband couplers. They give the group index and a check on the splitters. A Y-branch is a 1 × 2 splitter, outside the 2 × 2 model of Section 11.2: treat it as a 50/50 coupler whose two outputs are equal and in phase, $$(1, 1)/\sqrt{2}$$, and whose missing port is the odd mode that radiates ([Chapter 10]({% link chapters/10_mmi.md %})). An MZI of two Y-branches then has one output, $$\lvert a_1e^{-j\phi_1} + a_2e^{-j\phi_2}\rvert^2/4 = a^2\cos^2(\Delta\phi/2)$$ for equal losses, like the cross port above, and the light of the bar port goes into the substrate; its extinction is limited by the arm losses, $$((a_1 + a_2)/(a_1 - a_2))^2$$.

</div>

## In 3D

An unbalanced MZI with a delay arm and a heater on the other arm, the filter and switch of this chapter. Drag to turn it, scroll to zoom, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. It is a generic concept drawn with this chapter's dimensions, not a device from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="mzi" %}
</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

Free simulations by others that pair well with this chapter {% include cite.html keys="vmlab" %}:

- [VM-Lab: MZI arm length](https://s3.amazonaws.com/fip-5a/Length/index.html), [wavelength](https://s3.amazonaws.com/fip-5a/Wavelength/index.html) and [temperature](https://s3.amazonaws.com/fip-5b/Temperature/index.html)

</div>

## Reading

{% include reflist.html keys="chrostowski2015,okamoto,yariv" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- An MZI is coupler × arms × coupler; with 50/50 couplers the outputs go as $$\sin^2(\Delta\phi/2)$$ and $$\cos^2(\Delta\phi/2)$$.
- The free spectral range is $$\lambda^2/(n_g\Delta L)$$, with the group index: 5.75 nm for 100 µm in a silicon strip at 1550 nm.
- Unequal couplers or arm losses limit the extinction: a 55/45 coupler caps it near 26 dB.
- A phase shifter turns a balanced MZI into a switch or modulator; cascades make flat-top filters and interleavers.
- Unbalanced MZIs measure the group index on a chip: $$n_g = \lambda^2/(\mathrm{FSR}\,\Delta L)$$.
- S-parameters relate power waves at stated planes: IL = $$-20\log_{10}\lvert S_{21}\rvert$$, RL = $$-20\log_{10}\lvert S_{11}\rvert$$. Reciprocity gives $$S_{12} = S_{21}$$; losslessness gives the coupler's −j and forbids a matched lossless three-port, so a Y-branch run backwards loses half.
- Decibels add only when reflections are small: two reflections ripple the transmission by about $$17.4\rho$$ dB every $$\lambda^2/(2n_gL)$$. In the reference link the transmit grating coupler alone returns −22.6 dB to the DFB laser, which needs an isolator.

</div>

## Check yourself

{% include quiz.html %}
