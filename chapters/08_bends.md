---
title: "8. Bends, Tapers and Transitions"
parent: "Part II · Waveguides"
nav_order: 8
permalink: /part-2/ch08/
chapter: 8
---

# <span class="chapnum">Chapter 8</span>Bends, Tapers and Transitions

Chips route light around corners and between widths and layers, and every transition is a chance to lose it.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- explain why bends radiate, and estimate the smallest safe radius for a platform;
- explain the mode mismatch at a straight–bend junction and how Euler bends remove it;
- design adiabatic tapers between widths;
- compute junction loss from mode overlap;
- describe waveguide crossings, mode converters and transitions between layers.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How tight can a bend be, and how short a taper?

</div>

## <span class="secnum">8.1</span>Radiation loss in bends

A straight waveguide guides because its mode travels slower than light in the cladding would. In a bend of radius $$R$$, the parts of the mode further from the centre must travel faster to keep the wavefronts radial. At a distance $$x$$ outward from the waveguide, the phase velocity they would need is that of an index $$n_\mathrm{eff}R/(R + x)$$, and beyond the point where this falls below the cladding index, the field can no longer keep up and radiates away.

The standard way to see this is the **conformal transformation**: a bent waveguide behaves like a straight one whose index profile is tilted, $$n'(x) = n(x)\,(1 + x/R)$$ ([Figure 8.1](#fig-8-1)). The tilt raises the cladding index on the outside of the bend until, at the **radiation caustic**

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Radiation caustic of a bend</div>

$$x_r = R\left(\frac{n_\mathrm{eff}}{n_\mathrm{clad}} - 1\right),$$

</div>

it exceeds the mode index and the evanescent tail turns into a radiating wave. The power lost per unit length is set by how much of the tail is left at the caustic, roughly $$e^{-4\gamma x_r/3}$$, with $$\gamma = k_0\sqrt{n_\mathrm{eff}^2 - n_\mathrm{clad}^2}$$ the decay constant of the straight guide's tail (the bent tail decays more and more slowly as it nears the caustic, hence 4/3 rather than 2). Bend loss therefore falls exponentially with radius, $$\alpha_\mathrm{bend} \approx C_1e^{-C_2R}$$, a form first worked out by Marcuse.

<figure id="fig-8-1">
  <img src="{{ '/assets/figs/ch08_conformal.svg' | relative_url }}" style="width:600px" alt="Three stacked plots against distance from the guide centre for a 2 micrometre bend: the tilted index profile crossing the effective index at the caustic 1.39 micrometres out; the bent mode intensity shifted outward compared with the straight mode; and on a log scale the bent mode's tail levelling off beyond the caustic while the straight mode keeps decaying">
  <figcaption><span class="capnum">Figure 8.1.</span> <strong>The conformal transformation of a bend</strong> (silicon strip, TE, \(R = 2\) µm). A one-dimensional model: a 500 nm slab whose core index (2.667) gives the strip's \(n_\mathrm{eff} = 2.446\) and decay constant \(\gamma = 8.0\ \mu\mathrm{m}^{-1}\). (a) The bend tilts the index profile; outside the guide the cladding index rises past \(n_\mathrm{eff}\) at the radiation caustic \(x_r = 1.39\) µm. (b) The mode leans outward, towards the side where the index is raised; this slab moves its peak by about 100 nm (its centroid by 70 nm), the full-vectorial strip mode by about 40 nm (femwell, peak or centroid of \(|E_x|^2\)). (c) On a log scale the straight mode's tail keeps decaying, while the bent mode's tail stops decaying at the caustic and radiates, here about 55 dB below the peak (\(\gamma x_r = 11\)). Drawn by <code>figsrc/ch08_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 8.1 · How many decay lengths to the caustic?</div>

For the TE mode of a 500 × 220 nm silicon strip ($$n_\mathrm{eff} = 2.446$$, $$\gamma = 8.0\ \mu\mathrm{m}^{-1}$$), $$x_r = R(2.446/1.444 - 1) = 0.69R$$. At $$R = 2$$ µm the caustic is 1.39 µm away, $$\gamma x_r = 11$$ decay lengths, and almost nothing radiates. For the TM mode ($$n_\mathrm{eff} = 1.771$$, $$\gamma = 4.2\ \mu\mathrm{m}^{-1}$$), even $$R = 5$$ µm gives only $$\gamma x_r = 4.7$$: TM modes need much larger bends. A moderately confining SiN waveguide (1.2 × 0.4 µm, $$n_\mathrm{eff} \approx 1.67$$ and $$1/\gamma \approx 290$$ nm by the effective-index method this chapter's bend model uses; the full-vectorial solver of Section 6.4 gives 1.664 and 300 nm) reaches $$\gamma x_r \approx 11$$ only near $$R = 20$$ µm. The number $$\gamma x_r$$ is a quick way to compare platforms: a 2 µm silicon bend and a 20 µm SiN bend radiate about equally per unit length, though the SiN bend, ten times longer, loses about ten times more per 90° turn (both far below 0.001 dB, [Figure 8.2](#fig-8-2)).

</div>

In practice, silicon strip waveguides have negligible radiation loss at 1550 nm for radii above about 2–3 µm (TE), silicon ribs need tens of micrometres because their lateral contrast is low, moderately confining SiN needs tens of micrometres, and weakly confining SiN needs millimetres ([Chapter 4]({% link chapters/04_platforms.md %})). In a bend the mode also leans outward, so its field at the outer sidewall grows and so does scattering ([Chapter 7]({% link chapters/07_loss.md %})). [Figure 8.2](#fig-8-2) puts numbers on these statements.

<figure id="fig-8-2">
  <img src="{{ '/assets/figs/ch08_bendloss.svg' | relative_url }}" style="width:600px" alt="Radiation loss per 90 degree bend against radius on log axes for the silicon strip TE and TM modes and a silicon nitride guide, with the 2 micrometre silicon and 20 micrometre nitride points marked; and for the silicon strip the radiation loss compared with the loss of the two straight-to-bend junctions">
  <figcaption><span class="capnum">Figure 8.2.</span> <strong>Bend loss against radius.</strong> A one-dimensional model: the conformal transformation of a slab whose mode has the waveguide's effective index and decay constant (Chapter 6 values), with an absorbing layer beyond the caustic. (a) Radiation loss per 90° for the 500 × 220 nm silicon strip (TE and TM) and the 1.2 × 0.4 µm nitride guide. The dots mark \(\gamma x_r \approx 11\) of Worked Example 8.1: the 2 µm silicon bend and the 20 µm nitride bend both radiate less than \(10^{-3}\) dB per 90°, and both curves fall by orders of magnitude within a few micrometres. (b) Silicon strip, TE: radiation compared with the mode-mismatch loss of the two straight–bend junctions of a circular 90° bend, from the full-vectorial overlap (Section 8.4) of the straight and bent femwell modes: 0.24 dB at 2 µm, 0.04 dB at 5 µm. Above 1 µm radius the junctions dominate by far. Drawn by <code>figsrc/ch08_figs.py</code>, with <code>figsrc/ch08_bend_fw.py</code> for the junctions.</figcaption>
</figure>

## <span class="secnum">8.2</span>Mode mismatch at straight–bend junctions

Where a straight waveguide meets a circular bend, the mode changes shape abruptly: in the bend it is shifted outward and slightly narrower. The overlap between the straight and bent modes is less than one, so a little power is lost or converted into higher-order modes at each junction, twice per bend. For tight bends this junction loss can exceed the radiation loss ([Figure 8.2b](#fig-8-2)).

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Radiation is not the whole bend loss</div>

A bend that passes the $$\gamma x_r$$ test of Worked Example 8.1 can still be lossy. At $$R = 2$$ µm the silicon strip radiates less than 0.001 dB per 90° turn, but the two straight–bend junctions of a circular bend cost 0.24 dB, so a route with ten such bends loses 2.4 dB where the radiation model promises under 0.01 dB. At 3 µm the ten bends cost 1.1 dB and at 5 µm 0.4 dB; the remedies below are aimed at exactly this loss. Count this loss per bend, not per centimetre: 0.24 dB over a 3.1 µm arc is 770 dB/cm, a figure that means nothing for a route of any other length.

</div>

Two remedies are common. A small **lateral offset** between the straight guide and the bend aligns the two modes' centres. A better one is to avoid the abrupt change of curvature altogether with an **Euler bend** (a clothoid), whose curvature rises linearly with path length from zero to a maximum and falls back again, so the mode can adapt continuously. Bézier bends do the same with polynomial curves.

**Try it.** Compare a circular and an Euler 90° bend with the same footprint; the curvature plot shows the jump that the Euler bend removes.

{% include demos/bend.html %}

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">What this means for your design</div>

For the same footprint, a full Euler bend reaches a smaller minimum radius than the circular bend it replaces and is longer, but it has no curvature jumps. In silicon strips, where radiation is negligible above a few micrometres, removing the junction mismatch usually wins, and Euler bends are the default in many PDKs and in gdsfactory's routing. In weakly confining platforms, where radiation dominates, the minimum radius matters more.

</div>

## <span class="secnum">8.3</span>Tapers and adiabaticity

A taper changes a waveguide's width (or thickness) gradually, to connect a 500 nm routing waveguide to a 3 µm low-loss waveguide, an MMI or a fibre coupler. If it changes slowly enough, the fundamental mode simply follows the changing cross-section and no power is transferred to other modes: the taper is **adiabatic**. Too fast, and the local fundamental mode couples to higher-order and radiation modes.

The rule of thumb, due to Love, compares the length over which the taper changes with the beat length between the fundamental mode and the nearest mode it can couple to (for a symmetric taper, the next symmetric mode):

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Adiabatic taper criterion</div>

$$\frac{\mathrm{d}\rho}{\mathrm{d}z} < \frac{\rho\,(\beta_1 - \beta_2)}{2\pi},$$

</div>

where $$\rho$$ is the local half-width and $$\beta_1 - \beta_2$$ the local difference of propagation constants. Wherever the two modes are close in index, which is where the taper is wide, it must change slowly; where they are far apart it can change fast. A linear taper wastes length at the narrow end, so parabolic and exponential profiles, or profiles designed to satisfy the criterion everywhere with a constant margin, are shorter for the same loss ([Figure 8.3](#fig-8-3)). As a reference point, the SiEPIC EBeam PDK routes from 500 nm to 3 µm with linear tapers 20 and 40 µm long {% include cite.html keys="ebeampdk" %}.

<figure id="fig-8-3">
  <img src="{{ '/assets/figs/ch08_taper.svg' | relative_url }}" style="width:600px" alt="Top view to scale of a 20 micrometre linear taper from 500 nanometres to 3 micrometres with the local mode profile at five positions and the dashed outline of a 12 micrometre constant-margin taper; below, the allowed rate of change of half-width against width compared with the slopes of 20 and 40 micrometre linear tapers">
  <figcaption><span class="capnum">Figure 8.3.</span> <strong>An adiabatic taper from 500 nm to 3 µm</strong> (220 nm silicon, TE, 1550 nm, effective-index method). (a) Top view to scale of the 20 µm linear taper, with the local fundamental-mode profile at five positions. Dashed: a profile that satisfies the criterion everywhere with the same worst-case margin; it widens quickly where the modes are far apart and is only 12.0 µm long. (b) Love's criterion: the largest allowed \(\mathrm{d}\rho/\mathrm{d}z\), from the beat between TE0 and the next symmetric mode, TE2 (guided above 0.63 µm; below that width, the radiation modes at the oxide index). It peaks at 0.30 near 0.84 µm and falls for wide guides, so a linear taper's margin is smallest at its wide end: a factor 1.43 for 20 µm and 2.86 for 40 µm. Drawn by <code>figsrc/ch08_figs.py</code>.</figcaption>
</figure>

**Try it.** Choose the taper's profile, end width and length, and compare its rate of widening with the criterion at every width; the top view shows the local modes along the taper and how much light ends up in TE2.

{% include demos/adiabatic.html %}

## <span class="secnum">8.4</span>Overlap integrals and butt coupling

When two different waveguides meet abruptly, the fraction of power that enters the second one's mode is the overlap integral of [Chapter 3]({% link chapters/03_gaussian.md %}),

$$\eta = \frac{\left\lvert\iint E_1E_2^*\,\mathrm{d}A\right\rvert^2}{\iint\lvert E_1\rvert^2\,\mathrm{d}A\iint\lvert E_2\rvert^2\,\mathrm{d}A},$$

and the rest is reflected, radiated or launched into other modes. The same integral, between a waveguide's mode and the modes of a wider section, tells you which modes an abrupt junction excites, the starting point of the MMI of [Chapter 10]({% link chapters/10_mmi.md %}).

## <span class="secnum">8.5</span>Waveguide crossings

Planar circuits often have to cross two waveguides. A plain crossing scatters light into the crossing guide and out of the plane, because the mode is suddenly unguided sideways. Good crossings widen the mode before the intersection, with an MMI section or elliptical mode expanders, so that it diffracts less while it crosses and refocuses on the far side ([Figure 8.4](#fig-8-4)). The crossing in the SiEPIC EBeam PDK, based on this idea, has under 0.2 dB of loss and crosstalk below −40 dB {% include cite.html keys="ebeampdk,sanchis2009" %}; you can see it in 3D in the [gallery]({% link devices-3d.md %}#dev-siepic-crossing).

<figure id="fig-8-4">
  <img src="{{ '/assets/figs/ch08_crossing.svg' | relative_url }}" style="width:600px" alt="Two top views to scale: a plain crossing of 500 nanometre strips where the beam spreads quickly across the open intersection, and a crossing with elliptical expanders to 1.6 micrometres where the wider beam spreads little">
  <figcaption><span class="capnum">Figure 8.4.</span> <strong>Waveguide crossings</strong>, top views to scale (dimensions illustrative), with the beam's \(1/e^2\) half-width in red. (a) A plain crossing of two 500 nm strips: in the open intersection the mode is unguided sideways, and its half-width grows from 0.21 to 0.46 µm across the 0.5 µm opening, so much of it misses the output guide. (b) Elliptical expanders first widen the mode to 1.6 µm; the wider beam (0.59 µm) grows only to 0.75 µm across the opening and is refocused by the output expander. A Gaussian-beam estimate of this diffraction gives about 1.5 dB for (a) and 0.3 dB for (b); optimised designs such as the EBeam PDK crossing reach under 0.2 dB. Drawn by <code>figsrc/ch08_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">8.6</span>Transitions between layers and modes

Platforms with two guiding layers, such as silicon nitride above silicon, move light between them with **interlayer transitions** (escalators): the lower waveguide tapers down to a narrow tip while the upper one tapers up, so the mode moves adiabatically from one to the other ([Figure 8.5](#fig-8-5)). The same principle of slowly crossing the effective indices underlies the edge coupler of [Chapter 16]({% link chapters/16_edge.md %}) and the III–V-to-silicon couplers of lasers on silicon ([Chapter 27]({% link chapters/27_lasersonsi.md %})).

<figure id="fig-8-5">
  <img src="{{ '/assets/figs/ch08_escalator.svg' | relative_url }}" style="width:600px" alt="Schematic side and top views of a silicon strip tapering to a tip under a silicon nitride guide that widens, with the mode moving from the silicon to the nitride, and a plot of the two guides' effective indices along the transition crossing three quarters of the way along">
  <figcaption><span class="capnum">Figure 8.5.</span> <strong>A silicon-to-nitride escalator</strong> (schematic, not to scale). (a) Side view: the light starts in the silicon strip, is shared between the layers partway, and ends in the nitride. (b) Top view: the silicon tapers to a tip while the nitride above it widens. (c) Effective indices of the two guides on their own along the transition: a 220 nm silicon strip narrowing from 500 to 180 nm (femwell) and a 400 nm thick nitride guide widening from 0.3 to 1.2 µm (effective-index method; 1.673 at full width). They cross three quarters of the way along, where the silicon is 260 nm wide; tapered slowly enough, the mode stays in the upper of the two coupled modes and so changes layer. Drawn by <code>figsrc/ch08_figs.py</code> from <code>figsrc/ch16_taper.json</code>.</figcaption>
</figure>

**Mode converters** change the mode order instead of the layer. An asymmetric directional coupler, with a narrow waveguide whose TE0 index equals the TE1 index of a wider one, transfers TE0 in the narrow guide to TE1 in the wide one ([Figure 8.6](#fig-8-6)); chains of such couplers multiplex several modes in one waveguide. Polarisation rotators work similarly, through hybridised modes ([Chapter 14]({% link chapters/14_wdm.md %})).

<figure id="fig-8-6">
  <img src="{{ '/assets/figs/ch08_converter.svg' | relative_url }}" style="width:600px" alt="Top view to scale of a 486 nanometre waveguide running beside a 1 micrometre waveguide, with TE0 entering the narrow guide and TE1 leaving the wide one, and a plot of TE0 and TE1 effective index against width showing that TE1 at 1 micrometre equals TE0 at 486 nanometres">
  <figcaption><span class="capnum">Figure 8.6.</span> <strong>A TE0-to-TE1 mode converter</strong> by phase matching (220 nm silicon, 1550 nm). (a) Top view to scale: TE0 of a narrow guide couples to TE1 of a 1.0 µm guide beside it (gap and length illustrative). (b) Effective indices against width from femwell (the data of <a href="{% link chapters/06_soi.md %}#fig-6-1">Figure 6.1</a>): TE1 of the 1.0 µm guide has \(n_\mathrm{eff} = 2.420\), equal to TE0 of a 486 nm guide, so these two widths are phase-matched. Drawn by <code>figsrc/ch08_figs.py</code> from <code>figsrc/ch06_sweep.json</code>.</figcaption>
</figure>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

For the TE mode of a 500 × 220 nm silicon strip at 1550 nm, radiation stops mattering at about 2 µm, where the caustic lies $$\gamma x_r = 11$$ decay lengths out and a 90° turn radiates less than 0.001 dB. What limits a circular bend is the mode mismatch at its two ends, 0.24 dB per 90° at 2 µm and 0.04 dB at 5 µm. The practical answer is an Euler bend whose tightest radius stays above about 2 µm, or a circular bend of 5 µm or more where 0.04 dB a turn is acceptable. The TM mode needs about 12 µm, and the 1.2 × 0.4 µm nitride guide about 20 µm.

A taper can be as short as Love's criterion allows where it is tightest, which from 500 nm to 3 µm is the wide end, where TE0 and TE2 crowd together. A linear taper there must be at least 14 µm long, so the PDK's 20 µm (margin 1.43) and 40 µm (margin 2.86) tapers are safe, and a profile shaped to the criterion reaches the 20 µm taper's margin in 12 µm. Choose by margin: about 20 µm linear, or 12 µm shaped, into a 3 µm low-loss section.

</div>

## In 3D

A crossing with multimode expanders, a bend and an adiabatic taper, the routing elements of this chapter, joined into one piece of a circuit. Drag to turn it, scroll to zoom, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. It is a generic concept drawn with this chapter's dimensions, not a device from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="routing" %}
</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

Free simulations by others that pair well with this chapter {% include cite.html keys="vmlab" %}:

- [VM-Lab: bend radius of curvature](https://s3.amazonaws.com/fip-2/Radius-of-Curvature/index.html), [bend loss and polarisation](https://s3.amazonaws.com/fip-2/Polarization/index.html) and [Bézier bends](https://s3.amazonaws.com/fip-2/Bezier/index.html)
- [VM-Lab: waveguide escalator](https://s3.amazonaws.com/fip-14/Taper-Length/index.html) and [waveguide crossing](https://s3.amazonaws.com/fip-15/Waveguide-Crossing/index.html)

</div>

## Reading

{% include reflist.html keys="chrostowski2015,okamoto,snyderlove,sanchis2009,ebeampdk" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- A bend radiates beyond the caustic $$x_r = R(n_\mathrm{eff}/n_\mathrm{clad} - 1)$$; the loss falls exponentially with $$\gamma x_r$$, so with radius.
- Silicon TE strips are fine above about 2–3 µm; TM modes, ribs and SiN need tens of micrometres, weakly confining SiN millimetres.
- Circular bends lose a little at each straight–bend junction through mode mismatch; Euler bends ramp the curvature and avoid it.
- A taper is adiabatic when its width changes slowly compared with the local beat length to the nearest coupled mode.
- Crossings, escalators and mode converters all work by managing the mode adiabatically or by phase matching.

</div>

## Problems

1. **Bend radii for other modes.** Worked Example 8.1 takes $$\gamma x_r \approx 11$$ as the mark of a bend that hardly radiates. Find the radius that reaches it for (a) the TE mode of the 500 × 220 nm strip at 1310 nm ($$n_\mathrm{eff} = 2.712$$, $$\gamma = 11.0\ \mu\mathrm{m}^{-1}$$, oxide index 1.447) and (b) its TM mode at 1550 nm ($$n_\mathrm{eff} = 1.771$$, $$\gamma = 4.2\ \mu\mathrm{m}^{-1}$$).

    <details markdown="1">
    <summary>Solution</summary>

    (a) The caustic is at $$x_r = R(2.712/1.447 - 1) = 0.874R$$, so $$\gamma x_r = 11.0\times0.874R = 9.62R$$ with $$R$$ in micrometres, which reaches 11 at $$R = 1.14$$ µm; a 2 µm bend at 1310 nm has $$\gamma x_r = 19$$. (b) Here $$x_r = R(1.771/1.444 - 1) = 0.226R$$ and $$\gamma x_r = 4.2\times0.226R = 0.951R$$, which reaches 11 at $$R = 11.6$$ µm. The TE mode at 1550 nm needs 2 µm, so the same strip bends almost twice as tightly at 1310 nm, while its TM mode needs about six times the radius.

    </details>

2. **A wider crossing.** The expanders of Figure 8.4b widen the mode to 1.6 µm. Suppose they widen it to 2.4 µm instead, where the lateral mode is close to a Gaussian with a 1/e² half-width $$w_0 = 0.87$$ µm, and the open intersection is 2.4 µm long. The beam diffracts in the 220 nm film, whose slab index is 2.848. Find the beam's half-width on the far side and estimate the crossing's diffraction loss.

    <details markdown="1">
    <summary>Solution</summary>

    In the film the Rayleigh range is $$z_R = \pi w_0^2n/\lambda_0 = \pi\times0.87^2\times2.848/1.55 = 4.37$$ µm, so after 2.4 µm the half-width is $$0.87\sqrt{1 + (2.4/4.37)^2} = 0.99$$ µm. The film still guides vertically, so only the lateral profile diffracts, and the overlap of two one-dimensional Gaussians a distance $$L$$ apart is the square root of the circular result of Chapter 3:

    $$\eta = \left[1 + \left(\frac{L}{2z_R}\right)^2\right]^{-1/2} = \left[1 + \left(\frac{2.4}{8.74}\right)^2\right]^{-1/2} = 0.964,$$

    a loss of 0.16 dB. The same estimate gives the 1.5 dB and 0.3 dB of Figure 8.4 for the plain crossing and the 1.6 µm expanders. Widening further halves the diffraction loss again, but it saves only 0.16 dB and needs longer expanders.

    </details>

3. **The shortest linear taper.** Design a linear taper from 500 nm to 2 µm in the 220 nm film (TE, 1550 nm). By the effective-index method, at 2 µm the TE0 and TE2 modes have $$n_\mathrm{eff} = 2.823$$ and 2.614. Figure 8.3b shows that the allowed rate of widening is 0.17 at 500 nm, rises to 0.30 at 0.84 µm and falls beyond. Find the shortest linear taper that meets Love's criterion everywhere, and the length that gives a margin of two.

    <details markdown="1">
    <summary>Solution</summary>

    With $$\beta = 2\pi n_\mathrm{eff}/\lambda$$ the criterion reads $$\mathrm{d}\rho/\mathrm{d}z < \rho\,(n_\mathrm{TE0} - n_\mathrm{TE2})/\lambda$$. At 2 µm, $$\rho = 1.0$$ µm and the limit is $$1.0\times(2.823 - 2.614)/1.55 = 0.135$$. That is below the 0.17 at the narrow end, and the criterion only falls between 0.84 µm and 2 µm, so the wide end sets the limit. A linear taper widens at $$\mathrm{d}\rho/\mathrm{d}z = (1.0 - 0.25)\ \mu\mathrm{m}/L$$, so

    $$L > \frac{0.75\ \mu\mathrm{m}}{0.135} = 5.6\ \mu\mathrm{m},$$

    and a margin of two needs 11 µm. By the same rule a linear taper to 3 µm needs 14 µm, or 28 µm for a margin of two (Figure 8.3): the last micrometre of width, where TE0 and TE2 crowd together, costs most of the length.

    </details>

4. **Why bend loss falls exponentially with radius.** Use the conformal transformation $$n'(x) = n(x)(1 + x/R)$$ to derive the caustic $$x_r = R(n_\mathrm{eff}/n_\mathrm{clad} - 1)$$. Combine it with the tail factor $$e^{-4\gamma x_r/3}$$ to show that $$\alpha_\mathrm{bend} \approx C_1e^{-C_2R}$$, and find $$C_2$$ for the silicon strip (TE) and the SiN guide of Worked Example 8.1. Why must the SiN bend be about ten times larger?

    <details markdown="1">
    <summary>Solution</summary>

    Outside the guide $$n(x) = n_\mathrm{clad}$$, so the tilted index reaches the mode index where $$n_\mathrm{clad}(1 + x_r/R) = n_\mathrm{eff}$$, which gives $$x_r = R(n_\mathrm{eff}/n_\mathrm{clad} - 1)$$. The caustic grows in proportion to $$R$$, so the tail factor becomes

    $$e^{-4\gamma x_r/3} = e^{-C_2R}, \qquad C_2 = \frac{4}{3}\gamma\left(\frac{n_\mathrm{eff}}{n_\mathrm{clad}} - 1\right).$$

    For the silicon strip, $$C_2 = \tfrac{4}{3}\times8.0\times0.694 = 7.4\ \mu\mathrm{m}^{-1}$$: each extra micrometre of radius divides the radiation by $$e^{7.4} \approx 1600$$, or 32 dB. For the SiN guide, $$\gamma = 1/(0.29\ \mu\mathrm{m}) = 3.45\ \mu\mathrm{m}^{-1}$$ and $$C_2 = \tfrac{4}{3}\times3.45\times0.157 = 0.72\ \mu\mathrm{m}^{-1}$$, or 3.1 dB per micrometre. The one-dimensional model behind Figure 8.2 falls at close to these rates. The two values differ by a factor of 10.3, so the SiN bend reaches the same loss per unit length at ten times the radius: lower contrast shrinks both factors of $$C_2$$, giving a slower-decaying tail and a caustic closer to the guide.

    </details>

## Check yourself

{% include quiz.html %}
