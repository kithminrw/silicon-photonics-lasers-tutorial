---
title: "39. Fabrication Variation"
parent: "Part IX · Fabrication, Testing and Data Analysis"
nav_order: 39
permalink: /part-9/ch39/
chapter: 39
---

# <span class="chapnum">Chapter 39</span>Fabrication Variation

Every nanometre the process wanders moves a resonance, a split ratio or a phase. A design survives it when you know where the variation comes from, on what scale it lives and how much each device feels it.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- name the sources of geometric variation in a photonic process and how large each is;
- split variation into wafer-scale, die-to-die and local parts, and describe each by its size and its correlation length;
- turn width, thickness, etch-depth and sidewall-angle errors into shifts of effective index, resonance and phase;
- estimate how the mismatch between two devices grows with their length and their distance apart;
- choose geometries and layouts that tolerate variation, and budget tuning for what remains.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

Which variations must a design survive, and which can it be made blind to?

</div>

## <span class="secnum">39.1</span>Where variation comes from

A waveguide's cross-section is set by several process steps of [Chapter 38]({% link chapters/38_fab.md %}), and each has its own errors ([Table 39.1](#tab-39-1)). The film thickness comes with the SOI wafer. The width is set by lithography and etch: the exposure dose and focus, the etch bias that shrinks or grows every edge, and the proximity effects that make dense and isolated lines print differently ([Figure 38.3]({% link chapters/38_fab.md %}#fig-38-3)). The depth of a partial etch depends on the etch time and on the local etch rate, which falls where much silicon is exposed (**loading**). The etch also sets the sidewall angle and the roughness of the sidewalls. Every one of these moves the effective index, and with it every phase on the chip.

How well a process holds them has been measured. With 193 nm lithography on 200 mm wafers, the linewidth of silicon waveguides varied by 2 nm across a wafer after lithography and 2.6 nm after the dry etch, by less than 2 nm from chip to chip and by less than 0.6 nm within a chip {% include cite.html keys="selvaraja2010" %}. These are not small numbers: [Section 39.3](#393how-devices-feel-it) shows that a ring's resonance moves by 0.6 nm for every nanometre of width and 1.4 nm for every nanometre of thickness. Optical measurements can now read the fabricated width and thickness back from the spectra of test structures with errors of 0.37 and 0.26 nm {% include cite.html keys="xing2018" %}, which is how the statistics of a process are found ([Section 39.5](#395measuring-the-variation)).

**Table 39.1. What varies, and what it moves** (220 nm SOI; the sizes are those of the sources cited in the text and of this chapter's model).
{: .tabcaption #tab-39-1 }

| Quantity | Set by | How it varies | What it moves most |
|---|---|---|---|
| film thickness $$t$$ | the SOI wafer ([Section 38.1]({% link chapters/38_fab.md %}#381soi-wafers)) | smoothly across a wafer, a few nanometres; from wafer to wafer | every effective index: 1.4 nm of resonance per nm, the largest single cause |
| linewidth $$W$$ | lithography dose and focus, etch bias, proximity | across the wafer, from field to field, and a little within a die | narrow waveguides (0.6 nm per nm), coupler gaps |
| gap of a coupler | the same steps as the width | with the width: a bias widens the strips and narrows the gap | the coupling $$\kappa^2$$ ([Chapter 32]({% link chapters/32_design.md %})) |
| etch depth $$e$$ | etch time and rate, which depends on the pattern density | from wafer to wafer, and with the surrounding pattern | rib waveguides, grating couplers (Section 39.3) |
| sidewall angle | etch chemistry | from wafer to wafer, with orientation and density | the width at mid-height (Section 39.3) |
| sidewall roughness | lithography and etch | at every point, over tens of nanometres ([Chapter 7]({% link chapters/07_loss.md %})) | loss, backscatter, and a random phase along long guides (Section 39.4) |
| overlay of masks | alignment of each layer to the last | from field to field | the junction of a modulator, a heater over its guide |

Other platforms have their own versions. A deposited silicon-nitride film varies in thickness and in index from run to run; a thin film of lithium niobate in thickness across the wafer, and its argon-milled ridges in sidewall angle ([Section 38.5]({% link chapters/38_fab.md %}#385other-platforms)). The method of this chapter applies unchanged: find what varies, how far it varies and on what scale, and how much each device feels it.

## <span class="secnum">39.2</span>Scales and correlations

Variation lives on several length scales at once, and what matters for a design is which of them two devices share ([Figure 39.1](#fig-39-1)):

- **Wafer to wafer and across the wafer.** The film thickness and the lithography dose drift smoothly, often as a bowl or a tilt over the whole wafer, and differ from one wafer, or one lot, to the next.
- **Die to die.** Each die is printed in its own exposure field, with its own small offsets of dose and focus.
- **Within a die.** Over millimetres, the width and the etch drift with the local pattern density and with the field's own signature.
- **Locally.** The sidewalls are rough over tens of nanometres ([Chapter 7]({% link chapters/07_loss.md %})), so no two micrometres of waveguide are quite the same width.

Each scale is described by a size, its standard deviation, and a **correlation length** $$\ell$$: two points much closer than $$\ell$$ see the same error, two points much further apart see independent ones. For a Gaussian correlation, the covariance of the errors at two points $$d$$ apart is $$\sigma^2 e^{-d^2/2\ell^2}$$, and the difference between them has the variance

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">The difference between two devices</div>

$$\sigma_\Delta^2(d) = 2\left[\sigma^2 - C(d)\right] = 2\sigma^2\left(1 - e^{-d^2/2\ell^2}\right) \approx \sigma^2\,\frac{d^2}{\ell^2}\quad (d \ll \ell)$$

</div>

so neighbours differ in proportion to their distance, and devices further apart than about $$2\ell$$ differ by $$\sqrt{2}\,\sigma$$, as if they were independent. Several scales add their variances. Layout-aware variability models describe a process in exactly this way, as wafer maps of width and thickness with components of different correlation lengths {% include cite.html keys="lu2017variability,bogaerts2019layout" %}.

[Figure 39.1](#fig-39-1) builds such a model. Its wafers are those of Worked Example 39.1 below: a dose bowl of 6 nm from centre to edge with a small tilt, and a die-to-die scatter of σ = 1.5 nm on 15 mm dies. Within each die, the width also drifts smoothly by σ = 0.5 nm, about the within-chip variation measured in {% include cite.html keys="selvaraja2010" %}, with a correlation length of 1 mm; and each sidewall is rough by 2 nm over 50 nm, so the width, the difference of two independent edges, by 2.8 nm. These numbers are illustrative, of the size the measurements above report. Two 100 µm waveguides side by side then differ by only 0.14 nm rms: their roughness averages out along them, to 0.10 nm each. A millimetre apart they differ by 0.46 nm, and anywhere on one die by at most 0.74 nm. On two different dies they differ by 2.7 nm 30 mm apart and by 3.6 nm across the wafer. The rule that follows is the basis of every matching technique in this chapter: **what is close together is alike.**

<figure id="fig-39-1">
  <img src="{{ '/assets/figs/ch38_scales.svg' | relative_url }}" style="width:640px" alt="(a) A synthetic 200 mm wafer coloured by width error from minus 6 nm (blue) to plus 6 nm (red): a bowl that is blue in the middle and red at the edge, broken into squares by a random offset per 15 mm die, one die outlined. (b) The outlined die with its mean removed, coloured from minus 1.5 to plus 1.5 nm: smooth blobs about a millimetre across. (c) Log-log plot of the rms width difference between two devices against their separation, from 1 micrometre to 150 mm: the total is flat at 0.14 nm (roughness) up to about 0.1 mm, rises through 0.46 nm at 1 mm to about 0.74 nm across a die, jumps to about 2.5 nm at the 15 mm die pitch where the devices are on different dies, and reaches 3.6 nm across the wafer; dashed lines show the within-die, die-to-die and bowl parts and a dotted line the roughness.">
  <figcaption><span class="capnum">Figure 39.1.</span> <strong>The scales of variation</strong>, in an illustrative model of the linewidth. (a) A 200 mm wafer: the dose bowl and tilt of Worked Example 39.1, a random offset per 15 mm die (σ = 1.5 nm) and a smooth within-die field (σ = 0.5 nm, correlation length 1 mm); the outlined die is drawn in (b) with its mean removed. (c) The rms difference of width between two 100 µm long devices against their distance apart, averaged over places on the wafer: below 15 mm they are on one die, above it on two. Close together only the sidewall roughness differs (2 nm on each edge over 50 nm, averaged along the device); the within-die field takes over beyond about 0.1 mm and saturates at √2 × 0.5 nm; different dies add the die-to-die scatter, and far apart the bowl. Multiply by 0.59 for the difference of two rings' resonances (Section 39.3). Drawn by <code>figsrc/ch38_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">39.3</span>How devices feel it

A device turns geometry into optics through its effective index. Expanding $$n_\mathrm{eff}$$ to first order in the errors, each parameter has a **sensitivity**, $$\partial n_\mathrm{eff}/\partial W$$, $$\partial n_\mathrm{eff}/\partial t$$ and so on, and a resonance or a fringe moves by $$\lambda\,\Delta n_\mathrm{eff}/n_g$$, where the group index enters because the wavelength itself moves (as in [Chapter 13]({% link chapters/13_rings.md %})). For the 500 × 220 nm strip, femwell gives $$\partial n_\mathrm{eff}/\partial W = 1.58\times10^{-3}$$ per nm and $$\partial n_\mathrm{eff}/\partial t = 3.71\times10^{-3}$$ per nm ([Table 39.2](#tab-39-2); [Chapter 6]({% link chapters/06_soi.md %}) found the same from a coarser sweep):

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Resonance shift from fabrication errors</div>

$$\Delta\lambda = \frac{\lambda}{n_g}\left(\frac{\partial n_\mathrm{eff}}{\partial W}\,\Delta W + \frac{\partial n_\mathrm{eff}}{\partial t}\,\Delta t\right) \approx 0.6\ \frac{\mathrm{nm}}{\mathrm{nm}}\,\Delta W + 1.4\ \frac{\mathrm{nm}}{\mathrm{nm}}\,\Delta t$$

</div>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 39.1 · Ring resonances across a wafer</div>

If the silicon thickness varies by 6 nm from the centre of a wafer to its edge, and the width by another 6 nm through the lithography dose, the ring resonances spread by up to $$1.4 \times 6 + 0.6 \times 6 \approx 12$$ nm where the two add, more than three channel spacings of the reference link. Random die-to-die width variation of 1.5 nm adds ±0.9 nm. Every ring must be tuned, and since heaters only red-shift ([Chapter 19]({% link chapters/19_thermal.md %})), the reddest die sets the design offset (it needs no heating) and the bluest die, a full spread away, sets the heater budget. The demo turns such maps into numbers.


{% include try-playground.html q="circuit=ring" text="Run a ring over hundreds of dies in the Photonics Playground (Circuits tab, Variability and yield)" %}
</div>

<figure id="fig-39-2">
  <img src="{{ '/assets/figs/ch38_sens.svg' | relative_url }}" style="width:600px" alt="(a) Colour map of the ring-resonance shift over width error and thickness error, each from minus 8 to plus 8 nm: red for red shifts, blue for blue shifts, with straight contour lines every 3.2 nm (one channel spacing) sloping down to the right, steeper in thickness than in width. A dot at plus 6 nm in both marks plus 12 nm; a small dashed ellipse at the origin marks a random width spread of sigma 1.5 nm. (b) Resonance shift per nm of width against waveguide width, falling from 1.06 at 400 nm to 0.60 at 500 nm and 0.09 at 1000 nm; a dot marks 1.37 nm per nm of thickness at 500 nm, and a dashed line the slab limit of 1.39 nm per nm of thickness.">
  <figcaption><span class="capnum">Figure 39.2.</span> <strong>How width and thickness errors move a ring's resonance.</strong> (a) The shift \(0.6\,\Delta W + 1.4\,\Delta t\) of the key equation; contours every 3.2 nm, the reference link's channel spacing. The corner of Worked Example 39.1 (+6 nm in both) is 12 nm away, while the random width scatter (σ = 1.5 nm) alone stays within one channel. (b) The sensitivities against waveguide width, from the femwell width sweep of Chapter 6: widening the strip from 500 nm to 1 µm cuts the width sensitivity from 0.60 to 0.09 nm per nm, but the thickness sensitivity stays near 1.4 nm per nm (1.37 at 500 nm; 1.39 for a 220 nm slab, the limit of a very wide guide, from a slab mode solver). Wide waveguides tame width errors, never thickness errors. Drawn by <code>figsrc/ch38_figs.py</code>.</figcaption>
</figure>

**Try it.** Change the wafer-scale thickness and width variations and the random component, and generate new wafers; the map, the distribution and the bluest die's cross-section update.

{% include demos/wafermc.html %}

**Other guides and other errors.** [Table 39.2](#tab-39-2) and [Figure 39.3](#fig-39-3) give the same sensitivities for three more guides, all from femwell at 1550 nm with ±5 nm central differences. A 1 µm strip feels its width seven times less than a 500 nm one, but its thickness just as much. A rib with a 90 nm slab feels its width about half as much as a strip, 0.34 nm per nanometre, but its film thickness more, 1.83 nm per nanometre, because a thicker film with the same etch depth thickens the slab as well; and it adds a third parameter: a deeper etch thins the slab and moves the resonance by −0.72 nm per nanometre. A 1200 × 400 nm silicon-nitride strip, with its low index contrast, moves only 0.08 and 0.43 nm per nanometre of width and thickness: one reason nitride filters drift so much less from die to die.

**Table 39.2. Sensitivities of four waveguides to fabrication errors** (TE₀ at 1550 nm in oxide; femwell, ±5 nm central differences; the resonance shift is $$\lambda\,\partial n_\mathrm{eff}/n_g$$).
{: .tabcaption #tab-39-2 }

| Waveguide | $$n_\mathrm{eff}$$ | $$n_g$$ | $$\partial n_\mathrm{eff}/\partial W$$ (per nm) | $$\partial n_\mathrm{eff}/\partial t$$ (per nm) | Resonance shift per nm of $$W$$, of $$t$$ |
|---|---|---|---|---|---|
| Si strip, 500 × 220 nm | 2.4458 | 4.184 | 1.58 × 10⁻³ | 3.71 × 10⁻³ | 0.59, 1.38 nm |
| Si strip, 1000 × 220 nm | 2.7461 | 3.824 | 2.02 × 10⁻⁴ | 3.43 × 10⁻³ | 0.08, 1.39 nm |
| Si rib, 500 nm, 90 nm slab | 2.5678 | 3.886 | 8.42 × 10⁻⁴ | 4.59 × 10⁻³ | 0.34, 1.83 nm (etch depth: −0.72 nm) |
| SiN strip, 1200 × 400 nm | 1.6637 | 2.061 | 1.05 × 10⁻⁴ | 5.78 × 10⁻⁴ | 0.08, 0.43 nm |

**The sidewall angle** is less a new parameter than a disguised width. Tilting the walls of the 500 nm strip from 90° to 87° with its bottom width held lowers $$n_\mathrm{eff}$$ by 0.0189, about 2.4 nm of resonance per degree; but the width at mid-height falls by $$t\cot 87° = 11.5$$ nm at the same time, which alone would lower it by 0.0183. Hold the width at mid-height instead and the same tilt changes $$n_\mathrm{eff}$$ by less than 10⁻⁴ ([Figure 39.3](#fig-39-3)b). The useful width of a waveguide with sloped walls is its width at mid-height, and that is what a cross-section measurement should report.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Which width did you measure?</div>

A top-down SEM finds an edge, but not necessarily the edge at mid-height. Applied Nanotools quotes sidewalls of about 88° for its current electron-beam process and 82° before 2021 {% include cite.html keys="antnanosoi" %}. At 88° the top and bottom of a 220 nm strip differ by $$2t\cot 88° = 15.4$$ nm, so a width read at the top or the bottom is 7.7 nm from the one that matters; fed into a model with vertical walls, it misplaces a 500 nm strip ring by 4.5 nm, more than the whole width spread of a good wafer. At 82° the error is 30.9 nm of width and 18 nm of resonance. Before comparing a measured width with a model, find out which width the instrument reports and convert it to mid-height with a measured sidewall angle ([Section 38.10]({% link chapters/38_fab.md %}#3810measuring-what-was-made)).

</div>

<figure id="fig-39-3">
  <img src="{{ '/assets/figs/ch38_sensbars.svg' | relative_url }}" style="width:640px" alt="(a) Horizontal bars of resonance shift per nanometre for four waveguides. Si strip 500 by 220 nm: width 0.59, thickness 1.38. Si strip 1000 by 220 nm: width 0.08, thickness 1.39. Si rib with 90 nm slab: width 0.34, thickness 1.83, etch depth 0.72 (towards the blue). SiN strip 1200 by 400 nm: width 0.08, thickness 0.43. (b) Change of effective index of the 500 nm strip against sidewall angle from 90 to 84 degrees: with the bottom width held it falls to about minus 39 thousandths, close to a dashed line for the narrower mid-height width; with the mid-height width held it stays at zero.">
  <figcaption><span class="capnum">Figure 39.3.</span> <strong>Sensitivities of four waveguides</strong>, from femwell at 1550 nm. (a) The resonance shift per nanometre of width, thickness and (for the rib) etch depth: widening the strip from 500 nm to 1 µm all but removes the width term, while the thickness term stays near 1.4 nm per nm in silicon; the nitride strip feels both several times less. (b) The effective index of the 500 × 220 nm strip against the sidewall angle: with the bottom width held (red) it falls by 0.0189 at 87°, almost exactly what the narrower width at mid-height gives on its own (dashed); with the width at mid-height held (blue) it does not move. Drawn by <code>figsrc/ch38_figs.py</code> from <code>figsrc/ch38_sims.py</code> (femwell).</figcaption>
</figure>

**Other devices** combine these sensitivities in their own ways:

- **Rings and Bragg gratings** move by $$\lambda\,\Delta n_\mathrm{eff}/n_g$$, as above: a Bragg grating's stop band shifts exactly like a ring's resonance ([Chapter 14]({% link chapters/14_bragg.md %})).
- **Unbalanced Mach–Zehnder filters** move by the same amount. With arms of the same waveguide, a common error $$\Delta n_\mathrm{eff}$$ changes the phase difference by $$k\,\Delta n_\mathrm{eff}\,\Delta L$$ while the free spectral range is set by $$n_g\Delta L$$, so the fringes shift by $$\lambda\,\Delta n_\mathrm{eff}/n_g$$, 0.59 nm per nm of width, whatever the length difference. A **balanced** MZI, a switch or a modulator, is blind to common errors: only the difference between its arms counts ([Section 39.4](#394mismatch-devices-side-by-side)).
- **Directional couplers** change their coupling length by 0.83 % per nm of width, 0.89 % per nm of gap and 0.70 % per nm of thickness, but a lithography bias, which widens the strips as it narrows the gap, nearly cancels ([Chapter 32]({% link chapters/32_design.md %}), {% include cite.html keys="mikkelsen2014" %}).
- **Grating couplers** move their centre wavelength by $$\lambda\,\partial \bar n/\partial x\,/(\bar n_g - \sin\theta)$$, with $$\bar n$$ the grating's averaged index ([Chapter 16]({% link chapters/16_gc.md %})): for Chapter 16's coupler, +2.0 nm per nanometre of film and −1.29 nm per nanometre of etch depth (slab model). A 5 nm thinner film moves the peak by 10 nm, a quarter of the 42 nm 1 dB bandwidth that Chapter 16's model gives.
- **MMIs** are among the most tolerant devices: their imaging length scales as the square of the body's width, so a 1 nm error in a 6 µm body changes it by only 0.03 % ([Chapter 10]({% link chapters/10_mmi.md %})).

## <span class="secnum">39.4</span>Mismatch: devices side by side

A balanced interferometer cancels every error its two arms share, and is left with the difference between them. Along a waveguide of length $$L$$ the phase is $$\phi = k_0\int n_\mathrm{eff}\,\mathrm{d}z$$, so a width error $$\delta W(z)$$ adds $$k_W\int\delta W\,\mathrm{d}z$$, with $$k_W = (2\pi/\lambda)\,\partial n_\mathrm{eff}/\partial W$$: 6.4 × 10⁻³ rad per micrometre of length per nanometre of width for the 500 nm strip. Two parts of the variation of Section 39.2 reach the phase difference of two arms $$d$$ apart. The roughness is independent in each arm and averages along it; the smooth within-die field is correlated between the arms and differs only by their separation. With Gaussian correlations,

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Phase error between two arms</div>

$$\sigma_{\Delta\phi}^2 = 2k_W^2\left[\sigma_s^2\,I(L, \ell_s) + \sigma_l^2\left(1 - e^{-d^2/2\ell^2}\right)I(L, \ell)\right],\qquad I(L, \ell) = \int_0^L\!\!\int_0^L e^{-(z - z')^2/2\ell^2}\,\mathrm{d}z\,\mathrm{d}z'$$

$$\sigma_{\Delta\phi} \approx k_W\sqrt{2\sqrt{2\pi}\,\sigma_s^2\,\ell_s L + \sigma_l^2 L^2 d^2/\ell^2}\qquad (\ell_s \ll L,\ d \ll \ell)$$

</div>

The two terms scale differently ([Figure 39.4](#fig-39-4)a). The roughness term grows only as $$\sqrt{L}$$, because a long arm averages more independent bumps: 0.09 rad for 100 µm arms, 0.29 rad for 1 mm and 0.91 rad for 1 cm, with σ = 2.8 nm over 50 nm. The smooth term grows as $$L\,d$$, because the field differs between the arms by its gradient times their separation: for 1 mm arms it adds 0.03 rad if they run 10 µm apart, 0.31 rad at 100 µm and 2.7 rad at 1 mm, enough to put the output anywhere. Generating random fields with these statistics and integrating them along the arms gives the same values within the Monte Carlo's sampling error (dots in [Figure 39.4](#fig-39-4)a). Interleaved or folded arms, a few micrometres apart, are therefore limited by roughness alone, and widely spaced ones by the gradient across them.

Rings average the roughness around their circumference instead ([Figure 39.4](#fig-39-4)b). Two identical rings of 5 µm radius side by side differ in resonance by σ = 0.15 nm, two of 20 µm radius by 0.074 nm; a millimetre or more apart, the within-die field adds its √2 × 0.5 nm of width, and the difference rises to about 0.3 nm at 1 mm and 0.44 nm across the die.

<figure id="fig-39-4">
  <img src="{{ '/assets/figs/ch38_mismatch.svg' | relative_url }}" style="width:640px" alt="(a) Log-log plot of the standard deviation of the phase difference between the arms of an MZI against arm length from 10 micrometres to 10 mm, for arms 10 micrometres, 100 micrometres and 1 mm apart, with a dotted line for roughness alone and a dashed line at pi. The 10 micrometre curve follows the roughness line, rising as the square root of length to about 0.9 rad at 10 mm; the 100 micrometre curve departs above 0.1 mm and reaches about 1.8 rad at 10 mm; the 1 mm curve reaches pi near 1 mm. Open circles from a Monte Carlo sit on the curves. (b) Standard deviation of the resonance difference of two rings against their distance from 1 micrometre to 10 mm: flat at 0.15 nm for rings of 5 micrometre radius and 0.074 nm for 20 micrometre radius, rising near 1 mm to about 0.43 nm.">
  <figcaption><span class="capnum">Figure 39.4.</span> <strong>Mismatch between neighbours</strong>, for 500 × 220 nm strips and the variation model of Figure 39.1. (a) The phase error between the arms of a balanced MZI against their length, for three separations (lines: the key equation; circles: Monte Carlo over 1500 to 3000 generated fields at each point). Close together, sidewall roughness sets it and it grows as √L; far apart, the smooth within-die field takes over and it grows as L·d. (b) The difference between two identical rings' resonances against their distance: roughness, averaged around each ring, sets the floor, lower for larger rings; the within-die field adds its share once they are more than about 0.1 mm apart. Drawn by <code>figsrc/ch38_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 39.2 · Do the demultiplexer's rings share their die's error?</div>

Worked Example 32.3 assumed that the four rings of a demultiplexer move together, so that one design offset and one tuning plan serve them all. Check it. The rings have a free spectral range of 12.8 nm, so a circumference of $$\lambda^2/(n_g\,\mathrm{FSR}) = 44.9$$ µm, and they sit about 50 µm apart.

Around one ring, the width roughness (σ = 2.8 nm over 50 nm) averages to $$2.8\sqrt{\sqrt{2\pi}\times0.05/44.9} = 0.149$$ nm. Two rings differ by √2 times that, 0.211 nm, plus a negligible 0.025 nm from the within-die field across 50 µm. At 0.586 nm of resonance per nanometre of width, their resonances differ by σ = 0.12 nm, or 0.37 nm at three sigma.

That is small beside the ±9 nm by which the whole die moves ([Section 32.5]({% link chapters/32_design.md %}#325corners-monte-carlo-and-yield)) and beside the 3.2 nm channel spacing, so the assumption holds. It is not zero: each ring still needs its own heater setting, and a budget that tunes all four from one control would leave them up to 0.4 nm apart, a large fraction of the passband of a sharp filter.

</div>

## <span class="secnum">39.5</span>Measuring the variation

The statistics in a PDK come from measurements of test structures, placed so that each scale can be separated ([Chapters 40]({% link chapters/40_testing.md %}) and [41]({% link chapters/41_analysis.md %})):

- **What varies.** A ring's resonance mixes width and thickness, but two rings of different widths can be solved for both, because a 1 µm strip barely notices its width ([Section 32.8]({% link chapters/32_design.md %}#328closing-the-loop-with-measurement)); fitting the effective and group indices of several structures recovers the width and thickness to a fraction of a nanometre {% include cite.html keys="xing2018" %}. Width and gap series, cutbacks and Bragg gratings add the other parameters.
- **On which scale.** The same structure on every die, measured across many wafers, gives the wafer-scale part (a fitted bowl, [Section 41.7]({% link chapters/41_analysis.md %}#417statistics-across-a-wafer)) and the die-to-die part (what is left). Copies spread across one die give the within-die field, and pairs at several separations its correlation length, through the key equation of Section 39.2.
- **Back into the models.** Statistical compact models carry these numbers into circuit Monte Carlo, with neighbouring instances correlated as their separation dictates {% include cite.html keys="lu2017variability,bogaerts2019layout" %} ([Section 32.7]({% link chapters/32_design.md %}#327compact-models-and-their-validity)).

## <span class="secnum">39.6</span>Designing for variation

A designer has three answers to each variation: make the device **tolerant** of it, make it **tunable**, or let the **system adapt** around it ([Section 32.2]({% link chapters/32_design.md %}#322architecture-and-margins)). The tolerant designs come from the sensitivities above:

- **Choose tolerant geometries.** Wider waveguides are less sensitive to width ([Figure 39.2](#fig-39-2)b), and in the delay arms of an interferometer, wide sections with narrow tapers at the bends cut the width sensitivity several-fold. A wide arm also cuts the roughness term of Section 39.4 in proportion: 1 mm of 1 µm strip gives 0.04 rad against 0.29 rad for the 500 nm strip. Couplers can be designed bias-tolerant ([Chapter 32]({% link chapters/32_design.md %})) or adiabatic ([Chapter 9]({% link chapters/09_couplers.md %})); MMIs tolerate width errors by nature. No layout choice removes the thickness term in silicon, which is why the thickness of the SOI film matters most.
- **Make interferometers blind to width.** Two arms of different widths can be chosen so that a common width error changes both phases equally (Worked Example 39.3).
- **Match what must match.** Put devices that must agree close together, well inside the within-die correlation length, in the same orientation and with the same surroundings, so that their pattern densities, and so their etch, are alike. Fold or interleave long arms ([Figure 39.4](#fig-39-4)).
- **Design for tuning.** Assume every resonant device will be tuned, and budget the heater power for the measured spread and the locking scheme ([Worked Example 32.3]({% link chapters/32_design.md %})).
- **Respect the density rules.** Foundries require minimum and maximum pattern densities (**fill**) for even etching and polishing; automatic fill must keep away from waveguides.
- **Simulate corners and Monte Carlo.** Run the circuit at the process corners (thick and wide, thin and narrow) and with Monte Carlo variation from the foundry's statistics ([Section 32.5]({% link chapters/32_design.md %}#325corners-monte-carlo-and-yield)).

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Width and thickness drawn as independent</div>

On the wafers of this chapter the width and the thickness vary in the same bowl, with a correlation of 0.66. Section 32.5 finds that a ring's resonance then spreads by ±9.0 nm at three sigma, but by only ±7.1 nm if the two are drawn independently. A heater budget sized for ±7.1 nm reaches only 2.37 of the true standard deviations (3.0 nm); if the spread were Gaussian, 1.8 % of the dies would fall outside it instead of the 0.27 % intended, nearly seven times as many. Ask the foundry for the correlations as well as the sigmas, or measure them (Section 39.5), and draw correlated samples; when in doubt, corners that stack both errors are closer to the truth than independent statistics.

</div>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 39.3 · A Mach–Zehnder filter that ignores the width</div>

A conventional MZI filter with a 10 nm free spectral range at 1550 nm needs a group-delay difference $$n_g\Delta L = \lambda^2/\mathrm{FSR} = 240.3$$ µm, so its 500 nm arms differ in length by 57.4 µm. A common width error changes the phase difference by $$k\,(\partial n_\mathrm{eff}/\partial W)\,\Delta L$$, and the fringes move by 0.59 nm per nanometre (Section 39.3).

Make arm A of 500 nm strip, length $$L_A$$, and arm B of 1 µm strip, length $$L_B$$ (the tapers and bends, the same in both arms, cancel). The width error drops out of the phase difference when

$$\frac{\partial n_A}{\partial W}\,L_A = \frac{\partial n_B}{\partial W}\,L_B \quad\Rightarrow\quad \frac{L_B}{L_A} = \frac{1.58\times10^{-3}}{2.02\times10^{-4}} = 7.83,$$

and the free spectral range stays 10 nm when $$n_{g,B}L_B - n_{g,A}L_A = 240.3$$ µm. Together: $$L_A$$ = 9.3 µm and $$L_B$$ = 73.0 µm. To first order, the fringes no longer move with the width at all, instead of 0.59 nm per nanometre ([Figure 39.5](#fig-39-5)).

The thickness is another matter: both arms feel it, by 3.71 and 3.43 × 10⁻³ per nm, and the fringes move by 1.39 nm per nanometre of thickness, against 1.38 for the conventional filter. The design is width-tolerant and still thickness-sensitive; its value lies in removing the width errors, which vary within a die, so that only the thickness, smooth across a wafer and common to every filter on a die, is left for tuning. The sensitivities are first-order: for errors of a few nanometres the residue is small but not zero.

</div>

<figure id="fig-39-5">
  <img src="{{ '/assets/figs/ch38_tolerant.svg' | relative_url }}" style="width:640px" alt="Two panels of transmission against wavelength from 1540 to 1560 nm, fringes 10 nm apart. (a) Conventional MZI with arms differing by 57.4 micrometres: the curve for a 5 nm wider waveguide is shifted 2.9 nm to the red, and for 2 nm thicker silicon 2.8 nm. (b) Width-tolerant MZI with 9.3 micrometres of 500 nm strip against 73.0 micrometres of 1 micrometre strip: the 5 nm wider curve lies on the nominal one, while the thicker curve is shifted 2.8 nm.">
  <figcaption><span class="capnum">Figure 39.5.</span> <strong>A width-tolerant Mach–Zehnder filter</strong> (Worked Example 39.3), both with a 10 nm free spectral range and their lengths trimmed so that a peak sits at 1550 nm. (a) Conventional, with two 500 nm arms: a width error of +5 nm moves the fringes by 2.9 nm, a thickness error of +2 nm by 2.8 nm. (b) Width-tolerant, 9.3 µm of 500 nm strip against 73.0 µm of 1 µm strip: the +5 nm width error leaves the fringes where they were, while the thickness still moves them by 2.8 nm. Femwell sensitivities (Table 39.2), first order in the errors. Drawn by <code>figsrc/ch38_figs.py</code>.</figcaption>
</figure>

**Try it in the Photonics Playground.** The Circuits tab of the [Photonics Playground]({{ '/playground/' | relative_url }}) runs any circuit, from a single ring to a whole link, over hundreds of dies with these sensitivities, correlated width and thickness errors, part-to-part and coupler-gap errors, and reports the spread, the yield against a specification and the process corners.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

A silicon design must survive the film thickness and the wafer-scale bowl. Every silicon guide moves by 1.38 to 1.83 nm of resonance per nanometre of film, no geometry removes that term, and on the wafers of Worked Example 39.1 the rings spread over about 12 nm, more than three channel spacings. That spread is shared by everything on a die, so the design survives it with tuning: a design offset set by the reddest die and a heater budget set by the bluest, sized from correlated statistics. The width can be made nearly invisible. A 1 µm strip feels it seven times less than a 500 nm one (0.08 against 0.59 nm per nm), a width-compensated MZI not at all to first order, and bias-tolerant couplers and MMIs barely. What remains between neighbours is made small by layout: rings 50 µm apart differ by σ = 0.12 nm (Worked Example 39.2), and the arms of a 1 mm balanced MZI by 0.29 rad when interleaved (0.04 rad with 1 µm arms) against 2.7 rad when they run 1 mm apart. The decision: make every device width-blind where it can be, place whatever must match within a few hundred micrometres in the same orientation and surroundings, and budget one tuning range per die for the thickness and the bowl.

</div>

## Reading

{% include reflist.html keys="chrostowski2015,selvaraja2010,lu2017variability,bogaerts2019layout,xing2018,mikkelsen2014,antnanosoi" %}

## Problems

1. **Wide guides and thick wafers.** A wafer's rings vary by σ = 2 nm in width and σ = 3 nm in thickness, independently. Find the spread of the resonances for rings of 500 nm and of 1 µm strip (Table 39.2). What does widening the strip buy?

    <details markdown="1">
    <summary>Solution</summary>

    For the 500 nm strip, $$\sigma = \sqrt{(0.59\times2)^2 + (1.38\times3)^2} = \sqrt{1.39 + 17.1} = 4.3$$ nm; for the 1 µm strip, $$\sqrt{(0.08\times2)^2 + (1.39\times3)^2} = 4.2$$ nm. Widening the strip removes the width term but not the thickness term, which dominates: the spread barely changes. It pays where the width varies and the thickness does not, between neighbouring devices on one die (Section 39.4), not across a wafer.

    </details>

2. **The roughness of a long arm.** Show from the key equation of Section 39.4 that the roughness part of an MZI's phase error grows as $$\sqrt{L}$$, and find it for 3 mm arms of 500 nm strip. How far apart may 1 mm arms run before the smooth within-die field (σ = 0.5 nm, ℓ = 1 mm) contributes as much as their roughness?

    <details markdown="1">
    <summary>Solution</summary>

    For $$L \gg \ell_s$$, $$I(L, \ell_s) \approx \sqrt{2\pi}\,\ell_s L$$, so the variance is proportional to $$L$$ and the standard deviation to $$\sqrt{L}$$. From 0.29 rad at 1 mm, 3 mm gives $$0.29\sqrt{3} = 0.50$$ rad. For 1 mm arms the smooth term, $$k_W\sigma_l L d/\ell$$ with $$k_W = 6.4\times10^{-3}$$ rad/(µm·nm), is $$6.4\times10^{-3}\times0.5\times1000\times d/1000 = 3.2\times10^{-3}\,d$$ (d in µm), and equals 0.29 rad at $$d = 90$$ µm; the full Gaussian form, with $$I(L, \ell)$$ instead of $$L^2$$, gives 93 µm, where the two curves of [Figure 39.4](#fig-39-4)a part. Arms closer than that are limited by roughness, further apart by the field's gradient. (For 3 mm arms the short form overestimates the smooth term by 28 %, since $$L$$ is no longer small beside $$\ell$$.)

    </details>

3. **A sloped wall.** An etch change tilts the sidewalls of the 500 × 220 nm strip from 90° to 85° while the bottom width is held. Estimate the shift of a ring's resonance from the width at mid-height, and compare it with femwell's values in Figure 39.3b.

    <details markdown="1">
    <summary>Solution</summary>

    The width at mid-height falls by $$t\cot 85° = 220\times0.0875 = 19.2$$ nm, so $$\Delta n_\mathrm{eff} \approx -1.58\times10^{-3}\times19.2 = -0.030$$, and the resonance moves by $$1550\times(-0.030)/4.18 = -11$$ nm. Femwell gives −0.0189 at 87° and −0.0392 at 84°, about −0.032 at 85° by interpolation: 3 to 7 % more than the width estimate, because a sloped wall changes the shape of the core and not only its mean width. A few degrees of sidewall angle move a ring by as much as the whole width spread of a wafer.

    </details>

4. **Widen the arms.** A balanced MZI switch with 1 mm arms 20 µm apart must hold its phase error below 0.1 rad (σ) without tuning. Is that possible with 500 nm strips? With 1 µm strips, whose width sensitivity is 2.02 × 10⁻⁴ per nm?

    <details markdown="1">
    <summary>Solution</summary>

    With 500 nm strips the roughness term alone is 0.29 rad, and the smooth field adds $$6.4\times10^{-3}\times0.5\times1000\times0.02 = 0.06$$ rad: 0.30 rad in all, three times too much. Both terms scale with $$\partial n_\mathrm{eff}/\partial W$$, which the 1 µm strip cuts by a factor of 7.8, to 0.04 rad in all (the edges are as rough as before; the guide simply feels them less). Wide arms with narrow tapers at the bends meet the target; the thickness, common to both arms, cancels in a balanced MZI.

    </details>

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- The film thickness, the linewidth, the etch depth, the sidewall angle and the roughness all vary; a good 193 nm process holds the linewidth to about 2.6 nm across a wafer and better than 0.6 nm within a chip.
- Variation lives on several scales, each with a size and a correlation length; two devices differ by $$\sqrt{2[\sigma^2 - C(d)]}$$, so what is close together is alike.
- A ring or an unbalanced MZI moves by $$\lambda\,\Delta n_\mathrm{eff}/n_g$$: about 0.6 nm per nm of width and 1.4 nm per nm of thickness for a 500 × 220 nm strip; a sidewall angle acts through the width at mid-height.
- A balanced MZI sees only the difference between its arms: roughness gives an error growing as $$\sqrt{L}$$, the within-die field one growing as $$L\,d$$.
- Wide guides, bias-tolerant couplers, width-compensated interferometers and close, matched layouts remove the width errors; the thickness error remains, and tuning absorbs it.

</div>

## Check yourself

{% include quiz.html %}
