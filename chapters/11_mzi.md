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

and the arms multiply each field by $$a_i e^{-j\phi_i}$$, with $$a_i$$ the field transmission (loss) and $$\phi_i$$ the phase. Here κ and $$t$$ are the dimensionless field coefficients of Section 9.6: for a directional coupler, $$\kappa = \sin(\kappa_9L)$$ and $$t = \cos(\kappa_9L)$$, where $$\kappa_9$$ is Chapter 9's coupling per unit length and $$L$$ the coupler's effective length. And $$a_i$$ is one pass along an arm; Chapter 13's $$a$$ is the same thing for one round trip of a ring. The output is $$C_2\,\mathrm{diag}(a_1e^{-j\phi_1}, a_2e^{-j\phi_2})\,C_1$$ applied to the input ([Figure 11.1](#fig-11-1)). Light entering at "in 1", $$(1, 0)^\mathsf{T}$$, leaves $$C_1$$ as $$(t_1, -j\kappa_1)$$, the arms turn it into $$(t_1a_1e^{-j\phi_1}, -j\kappa_1a_2e^{-j\phi_2})$$, and $$C_2$$ combines the two:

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

In the language of S-parameters ([Chapter 12]({% link chapters/12_sparams.md %})), the input pair is the vector of incident waves $$\mathbf{a}$$ and $$(b_\mathrm{bar}, b_\mathrm{cross})$$ the outgoing waves $$\mathbf{b}$$, so $$\mathbf{b} = C_2\,\mathrm{diag}(a_1e^{-j\phi_1}, a_2e^{-j\phi_2})\,C_1\,\mathbf{a}$$; the arm transmissions $$a_1, a_2$$ are numbers, not waves. Each coupler matrix $$C$$ is the transmission block of the coupler's 4 × 4 scattering matrix, the part that connects its two input ports to its two output ports ([Figure 12.1]({% link chapters/12_sparams.md %}#fig-12-1)b). Multiplying these blocks is exact only because ideal couplers and arms reflect nothing; [Section 12.3]({% link chapters/12_sparams.md %}) shows what changes when they do.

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

$$\Delta\phi$$ is written with $$n_\mathrm{eff}$$, so it is tempting to write the FSR with it too. Design the interleaver of Worked Example 11.2 that way and $$\Delta L$$ comes out as $$2.4025/(2.446 \times 0.0064) = 153.5$$ µm instead of 90 µm. Its real FSR is $$\lambda^2/(n_g\Delta L) = 3.75$$ nm, 0.59 of the 6.4 nm wanted, and the neighbouring channel, which should leave by the other port, still leaves about 80 % of its power by this one. Every FSR in this book, of an MZI, a ring ([Chapter 13]({% link chapters/13_rings.md %})) or a cavity ([Chapter 14]({% link chapters/14_bragg.md %})), takes the group index; the effective index only fixes where the fringes sit.

</div>

**Try it.** Set the arm-length difference, the splitter ratios, the loss and the phase, and watch the field show where the light goes.

{% include demos/mzi.html %}

## <span class="secnum">11.4</span>Tuning and switching

A phase shifter on one arm slides the fringes without changing their spacing. With a balanced MZI ($$\Delta L = 0$$), a phase shift of π switches the light from one output to the other: the **MZI switch**, the building block of switch fabrics and of the interferometer meshes used for photonic computing ([Figure 11.3](#fig-11-3), [Chapter 43]({% link chapters/43_apps.md %})). The phase shifter can be a heater (slow, efficient, [Chapter 19]({% link chapters/19_thermal.md %})) or an electro-optic section (fast, [Chapters 20–21]({% link chapters/20_eo.md %})); driven with data, the same MZI is a modulator. [Chapter 46]({% link chapters/46_switching.md %}) builds whole switching networks from this cell.

<figure id="fig-11-3">
  <img src="{{ '/assets/figs/ch11_switch.svg' | relative_url }}" style="width:600px" alt="Left: a balanced MZI switch with the heater off sending light to the cross port, and with the heater on sending it to the bar port. Right: a four by four Beneš network of six two by two switches in three stages routing four coloured inputs to four outputs">
  <figcaption><span class="capnum">Figure 11.3.</span> <strong>MZI switches.</strong> (a) A balanced MZI with a heater on one arm: with no phase difference the light crosses; a phase shift of π sends it to the bar port. (b) Six such 2 × 2 switches in three stages form a 4 × 4 Beneš network, which can connect the inputs to the outputs in any order. Here in 1 → out 3, in 2 → out 1, in 3 → out 4 and in 4 → out 2, with the switch states (bar or cross) found by trying all 64 settings. Schematic, not to scale. Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

**Why every balanced MZI has a heater.** A balanced MZI ignores errors its two arms share, such as the film thickness or a width offset common to both, but not the difference between them. Sidewall roughness alone gives two nominally identical 500 nm strip arms that run side by side a random phase difference of σ = 0.09 rad over 100 µm and 0.29 rad over 1 mm, and arms far apart add the gradient of the width across the die ([Section 39.4]({% link chapters/39_variation.md %}#394mismatch-devices-side-by-side)). In the cross state the bar port then leaks $$\sin^2(\Delta\phi/2)$$: −16.8 dB at one sigma for 1 mm arms, −7.5 dB at three sigma. A switch that must block by 30 dB needs $$\lvert\Delta\phi\rvert < 0.063$$ rad, which untuned 1 mm arms meet on 17 % of dies and 100 µm arms on about half. A heater fixes this for little power: three sigma of 1 mm arms, 0.87 rad, takes 7.1 mW from a plain TiN heater with $$P_\pi$$ = 25.6 mW ([Chapter 19]({% link chapters/19_thermal.md %})). Heating only adds phase, so put a heater on each arm; with one, an error of the wrong sign costs $$2\pi$$ less the error.

## <span class="secnum">11.5</span>Cascaded and lattice filters

One unbalanced MZI has a sinusoidal response, which is a poor filter: its passband is rounded and its rejection grows slowly away from the nulls. Cascading MZIs, with couplers of chosen ratios and delays that are multiples of a unit $$\Delta L$$, synthesises higher-order responses, exactly as digital filters are built from delays and weights: flat-top passbands, sharp edges and interleavers that split a WDM comb into odd and even channels ([Figure 11.4](#fig-11-4), [Chapter 15]({% link chapters/15_wdm.md %})). Each extra stage adds a coupler and a phase that must be accurate, so lattice filters are usually tuned with heaters after fabrication.

Lattice designs describe each coupler by its **coupling angle** θ, with $$t = \cos\theta$$ and $$\kappa = \sin\theta$$, so that it crosses $$\kappa^2 = \sin^2\theta$$ of the power (for a directional coupler $$\theta = \kappa_9L$$, Section 9.6; this θ has nothing to do with the beam angles of Chapters 16–18). A 45° coupler is a 3 dB coupler, 60° crosses 75 % and 75° crosses 93 %. The lattice of [Figure 11.4](#fig-11-4) takes these three in the **maximally flat** design: the couplers are chosen so that as many derivatives of the transmission as possible vanish at the centre of the passband and of the stop band, which makes the response as flat there as the number of stages allows, without ripple, like the Butterworth filters of [Chapter 15]({% link chapters/15_wdm.md %}). For this two-stage lattice the power lost from the passband grows as the fourth power of the phase offset from its centre, against the square for a single MZI: $$1.9\times10^{-9}$$ against $$2.5\times10^{-5}$$ at 0.01 rad.

<figure id="fig-11-4">
  <img src="{{ '/assets/figs/ch11_lattice.svg' | relative_url }}" style="width:600px" alt="Top: schematic of a two-stage MZI lattice with three couplers of 50, 75 and 93 percent and delay loops of delta L and two delta L. Bottom: transmission in decibels of its odd and even ports against wavelength from 1544 to 1558 nm, with flatter passbands and wider stop bands than a single MZI, and the four channels of the reference link marked">
  <figcaption><span class="capnum">Figure 11.4.</span> <strong>A two-stage lattice interleaver.</strong> (a) Three couplers that cross 50 %, 75 % and 93 % of the power, delays of \(\Delta L\) and \(2\Delta L\), and heaters to trim the phases. (b) Its two outputs (solid) against a single MZI with the same \(\Delta L\) (dashed), for \(\Delta L = 90\) µm in silicon strips (\(n_g = 4.18\), Worked Example 11.2): with an FSR of 6.4 nm, the odd channels of the reference link's 400 GHz grid leave one port and the even channels the other. The lattice's passband stays within 0.5 dB over 1.9 nm (single MZI: 1.4 nm) and it rejects the neighbouring channel by more than 20 dB over 1.0 nm (single MZI: 0.4 nm). Ideal lossless couplers in the maximally flat design (coupling angles 45°, 60° and 75°). Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">11.6</span>MZIs as test structures

Because the FSR depends only on $$n_g$$ and the drawn $$\Delta L$$, an unbalanced MZI is the standard way to measure the group index on a chip: find the spacing of the fringes, and

$$n_g = \frac{\lambda^2}{\mathrm{FSR}\,\Delta L}.$$

A set of MZIs with different $$\Delta L$$ gives several estimates and an error bar ([Figure 11.5](#fig-11-5)); the depth of the fringes measures how well the couplers are balanced. This is one of the first things you put on a test chip and one of the first analyses of [Chapter 41]({% link chapters/41_analysis.md %}). [Lab 4]({% link labs/lab04_sax.md %}) builds these MZIs from compact models of a coupler and a waveguide, reads $$n_g$$ back from their FSR, and compares the lattice of Figure 11.4 with a single MZI.

<figure id="fig-11-5">
  <img src="{{ '/assets/figs/ch11_ng.svg' | relative_url }}" style="width:600px" alt="Left: bar-port spectra from 1540 to 1560 nm of unbalanced MZIs with arm-length differences of 50, 100 and 300 micrometres, with free spectral ranges of 11.5, 5.75 and 1.92 nm marked. Right: free spectral range against arm-length difference on log axes, with the group-index line through the three designs and a dashed effective-index line above it">
  <figcaption><span class="capnum">Figure 11.5.</span> <strong>Group index from the fringe spacing.</strong> (a) Bar-port spectra of unbalanced MZIs in 500 × 220 nm silicon strips with \(\Delta L\) = 50, 100 and 300 µm: the FSR is 11.5, 5.75 and 1.92 nm, and \(\lambda^2/(\mathrm{FSR}\,\Delta L)\) returns \(n_g = 4.18\) from each. (b) FSR at 1550 nm against \(\Delta L\): with the group index (solid), and as the effective index 2.446 would wrongly predict it (dashed), 1.71 times too large. Shaded: the 50–300 µm range suggested below for a first chip. Ideal couplers; the fringes are placed symmetrically about 1550 nm. Drawn by <code>figsrc/ch11_figs.py</code>.</figcaption>
</figure>

**S-parameters.** The matrices above follow light one way through components that reflect nothing. A real component also sends some light back, and a link is a chain of them: [Chapter 12]({% link chapters/12_sparams.md %}) describes components by their S-parameters, reflection and transmission at every port, and uses them to budget the reference link's transmission and the light it returns to the laser.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The arm-length difference sets the period; the couplers, the arm losses and the arms' random phase difference set the depth. The fringes repeat every $$\mathrm{FSR} = \lambda^2/(n_g\Delta L)$$, with the group index: 11.5, 5.75 and 1.92 nm for $$\Delta L$$ = 50, 100 and 300 µm of 500 × 220 nm strip, and 90 µm gives the 6.4 nm of an interleaver for the reference link's 3.2 nm grid. Where the fringes sit follows $$n_\mathrm{eff}\Delta L$$, which moves them by 0.59 nm per nanometre of width ([Chapter 39]({% link chapters/39_variation.md %})), so their position is trimmed with a heater. The extinction is capped by the couplers (26 dB with a 55/45 coupler against a perfect one, 20 dB at 60/40), by unequal arm losses (38.8 dB for 0.2 dB of difference, 24.8 dB for 1 dB) and, in a balanced MZI, by the arms' random phase difference until a heater removes it. So choose $$\Delta L$$ from $$n_g$$ for the FSR you need; when you need more than about 25 dB, match the couplers to within a few per cent or use splitters that are 50/50 by symmetry; keep the arm losses equal; and put a heater on each arm.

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

</div>

## Check yourself

{% include quiz.html %}
