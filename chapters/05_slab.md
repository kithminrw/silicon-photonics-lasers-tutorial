---
title: "5. The Slab Waveguide"
parent: "Part II · Waveguides"
nav_order: 5
permalink: /part-2/ch05/
chapter: 5
---

# <span class="chapnum">Chapter 5</span>The Slab Waveguide

A thin film of high index between two lower-index layers is the simplest waveguide, and most of what matters about guided light can be learned from it.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- explain guidance with the ray picture and the transverse-resonance condition;
- derive the TE and TM eigenvalue equations of an asymmetric slab;
- compute effective indices, field profiles, cut-offs and the number of modes;
- use the normalised V–b diagram;
- define the confinement factor and the evanescent decay length, and say why they matter for loss, coupling and sensing;
- say what makes a field a mode, split a launched field into modes with overlap integrals, and predict how they beat.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

What sets the number of guided modes of a film, and their effective index?

</div>

## <span class="secnum">5.1</span>The ray picture and transverse resonance

Put a film of index $$n_1$$ and thickness $$d$$ between a substrate $$n_2$$ and a cover $$n_3$$, both lower. A ray inside the film that meets both interfaces beyond their critical angles is totally reflected at each ([Chapter 2]({% link chapters/02_em.md %})) and zig-zags along the film ([Figure 5.1](#fig-5-1)). Its wavevector $$n_1k_0$$ splits into a component along the film, the **propagation constant**

$$\beta = n_1k_0\sin\theta = n_\mathrm{eff}\,k_0,$$

which defines the **effective index** $$n_\mathrm{eff}$$, and a transverse component $$\kappa = n_1k_0\cos\theta$$ across it. In this chapter κ is this transverse wavenumber in the film, not the extinction coefficient of Chapter 2 or the coupling coefficient of Chapters 9, 11 and 13.

Not every angle survives. After one round trip across the film (down, reflect, up, reflect) the wave must add up in phase with itself, or successive reflections cancel. The round trip accumulates $$2\kappa d$$ of phase from the path and loses $$2\phi_2 + 2\phi_3$$ to the two reflections, whose phases come from the Fresnel coefficients beyond the critical angle. The **transverse-resonance condition** is therefore

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Transverse resonance</div>

$$2\kappa d - 2\phi_2 - 2\phi_3 = 2m\pi, \qquad m = 0, 1, 2, \dots$$

</div>

<figure id="fig-5-1">
  <img src="{{ '/assets/figs/ch05_rays.svg' | relative_url }}" style="width:600px" alt="Side view to scale of a 220 nm silicon film in oxide with a zig-zag ray at 55 degrees from the normal, its wavevector split into beta along the film and kappa across it, the reflection phases at the cover and substrate, shaded evanescent tails and the TE0 field profile">
  <figcaption><span class="capnum">Figure 5.1.</span> <strong>Ray picture of the 220 nm silicon film (TE0, 1550 nm).</strong> The ray travels at \(\theta = 55.0°\) from the normal; its wavevector \(n_1k_0\) splits into \(\beta = n_\mathrm{eff}k_0\) along the film and \(\kappa\) across it (dashed triangle). Each total reflection subtracts \(2\phi_2\) or \(2\phi_3\), and beyond each interface the field is an evanescent tail (shaded) that decays over \(1/\gamma = 101\) nm. Over a round trip the path phase \(2\kappa d = 3.56\) rad equals \(2\phi_2 + 2\phi_3\), so \(m = 0\); the standing wave across the film is the TE0 field drawn on the right. To scale; the field amplitude is arbitrary. Drawn by <code>figsrc/ch05_figs.py</code>.</figcaption>
</figure>

Each integer $$m$$ is a **mode**, a discrete angle, and therefore a discrete effective index. Guided modes have $$\max(n_2, n_3) < n_\mathrm{eff} < n_1$$: below the lower bound the ray escapes into a cladding, and above the upper bound there is no real angle at all.

## <span class="secnum">5.2</span>TE and TM modes

The ray picture becomes exact when the reflection phases are written out. Let the light travel along $$z$$, with $$x$$ the coordinate across the film: the substrate fills $$x < 0$$, the film $$0 \le x \le d$$ and the cover $$x > d$$, and nothing varies along $$y$$, in the plane of the film. For a mode with $$\beta$$, define the transverse wavenumber in the film and the decay constants in the claddings,

$$\kappa = k_0\sqrt{n_1^2 - n_\mathrm{eff}^2}, \qquad \gamma_2 = k_0\sqrt{n_\mathrm{eff}^2 - n_2^2}, \qquad \gamma_3 = k_0\sqrt{n_\mathrm{eff}^2 - n_3^2}.$$

In **TE** modes the electric field lies in the plane of the film, perpendicular to the direction of propagation: it is $$E_y$$ alone. A mode is a field $$E_y(x)\,e^{j(\omega t - \beta z)}$$, and inside each layer $$i$$ the Helmholtz equation of [Chapter 2]({% link chapters/02_em.md %}) reduces to

$$\frac{\mathrm{d}^2E_y}{\mathrm{d}x^2} = \left(\beta^2 - n_i^2k_0^2\right)E_y.$$

For a guided mode the bracket is $$-\kappa^2$$ in the film and $$+\gamma_2^2$$ or $$+\gamma_3^2$$ in the claddings, so the field oscillates in the film and decays away from it:

$$E_y = A\,e^{\gamma_2x}\ \ (x < 0), \qquad E_y = B\cos(\kappa x - \phi_2)\ \ (0 \le x \le d), \qquad E_y = C\,e^{-\gamma_3(x - d)}\ \ (x > d).$$

The tangential fields $$E_y$$ and $$H_z = (j/\omega\mu_0)\,\mathrm{d}E_y/\mathrm{d}x$$ must be continuous, so $$E_y$$ and $$\mathrm{d}E_y/\mathrm{d}x$$ are. At $$x = 0$$ this gives $$A = B\cos\phi_2$$ and $$\gamma_2A = \kappa B\sin\phi_2$$; at $$x = d$$, $$B\cos(\kappa d - \phi_2) = C$$ and $$\kappa B\sin(\kappa d - \phi_2) = \gamma_3C$$. Dividing each pair,

$$\tan\phi_2 = \frac{\gamma_2}{\kappa}, \qquad \tan(\kappa d - \phi_2) = \frac{\gamma_3}{\kappa} \quad\Longrightarrow\quad \kappa d = m\pi + \arctan\frac{\gamma_2}{\kappa} + \arctan\frac{\gamma_3}{\kappa}.$$

In **TM** modes the magnetic field $$H_y$$ takes the same form, and the continuous tangential fields are $$H_y$$ and $$E_z = (1/j\omega\varepsilon_0n^2)\,\mathrm{d}H_y/\mathrm{d}x$$. Each derivative condition now carries the index of its own layer: at $$x = 0$$, $$\gamma_2A/n_2^2 = \kappa B\sin\phi_2/n_1^2$$, so $$\tan\phi_2 = (n_1^2/n_2^2)\,\gamma_2/\kappa$$, and likewise at $$x = d$$. Both cases are one **eigenvalue equation**:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Slab eigenvalue equation</div>

$$\kappa d = m\pi + \arctan\frac{p_2}{\kappa} + \arctan\frac{p_3}{\kappa}, \qquad p_i = \gamma_i \ \ (\text{TE}), \qquad p_i = \frac{n_1^2}{n_i^2}\gamma_i \ \ (\text{TM})$$

</div>

This is the transverse-resonance condition with $$\phi_i = \arctan(p_i/\kappa)$$. Because $$n_1^2/n_i^2 > 1$$, the TM reflection phases are larger, so a TM mode reaches resonance at a larger $$\kappa$$, which means a lower effective index: in thin films such as 220 nm, TM modes are less confined than TE modes ([Figure 5.3](#fig-5-3)). Measured by the share of power inside the film, the confinement factor $$\Gamma$$ of [Section 5.5](#55confinement-and-the-evanescent-field), the order reverses above about 300 nm, although the TM index stays lower.

The left-hand side falls and the right-hand side rises as $$n_\mathrm{eff}$$ increases, so each $$m$$ has at most one solution ([Figure 5.2](#fig-5-2)), found by bisection in a few lines of code. That is what the demo below does.

<figure id="fig-5-2">
  <img src="{{ '/assets/figs/ch05_graphical.svg' | relative_url }}" style="width:600px" alt="Two plots of phase against effective index for TE and TM: the falling path phase kappa d for 220 and 300 nm films crosses the rising reflection phases for m equal to 0 and 1; the crossings mark TE0 2.848, TE1 1.685, TM0 2.053 and TM1 1.457">
  <figcaption><span class="capnum">Figure 5.2.</span> <strong>Graphical solution of the eigenvalue equation</strong> for silicon in oxide at 1550 nm, (a) TE and (b) TM. The path phase \(\kappa d\) falls and the reflection phases \(m\pi + \phi_2 + \phi_3\) rise with \(n_\mathrm{eff}\); every crossing is a mode. At 220 nm only \(m = 0\) crosses: TE0 at 2.848 and TM0 at 2.053, lower because the TM reflection phases are larger. At 300 nm \(\kappa d\) starts above \(\pi\), and TE1 (1.685) and TM1 (1.457) appear. Drawn by <code>figsrc/ch05_figs.py</code>.</figcaption>
</figure>

**Try it.** Change the thickness, wavelength and indices; the side view shows the film to scale with the zig-zag ray of each guided mode.

{% include demos/slab.html %}

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 5.1 · The 220 nm silicon film at 1550 nm</div>

For silicon ($$n_1 = 3.476$$) in silica ($$n_2 = n_3 = 1.444$$), $$d = 220$$ nm and $$\lambda_0 = 1550$$ nm, solving the eigenvalue equation gives one TE mode with $$n_\mathrm{eff} = 2.848$$ and one TM mode with $$n_\mathrm{eff} = 2.053$$. The TE mode's ray travels at $$\arcsin(2.848/3.476) = 55.0°$$ from the normal; its transverse wavenumber is $$\kappa = 8.08\ \mu\mathrm{m}^{-1}$$ and its field decays into the oxide with $$\gamma = 9.95\ \mu\mathrm{m}^{-1}$$. With an air cover instead of oxide, the TE index drops only slightly, to 2.831, but the TM index falls to 1.891: TM modes feel the cladding far more.

</div>

<figure id="fig-5-3">
  <img src="{{ '/assets/figs/ch05_fields.svg' | relative_url }}" style="width:600px" alt="Field profiles drawn across the layer stack: in a 220 nm film the TE0 field is continuous while the TM0 normal field jumps up by 5.8 times outside the silicon; in a 300 nm film TE0 and TE1, which has a node in the film and a long tail">
  <figcaption><span class="capnum">Figure 5.3.</span> <strong>Mode fields across the film, layers to scale.</strong> (a) The 220 nm film of Worked Example 5.1: TE0 (\(E_y\)) and TM0 (\(E_x\)), normalised to the same power. \(E_y\) is continuous; the TM mode's \(E_x\) is normal to the interfaces, so it jumps by \((n_1/n_2)^2 = 5.8\) and is strongest just outside the silicon. (b) A 300 nm film, thick enough to guide TE1 (\(n_\mathrm{eff} = 1.685\)): its field has a node in the film and, close to cut-off, a long tail (\(1/\gamma = 284\) nm against 92 nm for TE0). Vertical axis to scale. Drawn by <code>figsrc/ch05_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">The cover is part of the waveguide</div>

Solve for the cladding the chip will actually have. With an air cover instead of oxide, the TE0 index of Worked Example 5.1 falls by only 0.017, yet that moves a resonance by about $$\lambda\,\Delta n_\mathrm{eff}/n_g = 1550\times0.017/3.70 = 7$$ nm, more than two channel spacings of the reference link. The TM0 index falls by 0.16, and its resonance by about 64 nm. An unclad chip, a top oxide thinner than the model assumed, or a sensor under water is a different waveguide and needs its own mode solution.

</div>

## <span class="secnum">5.3</span>Effective index and normalised parameters

The slab problem depends on four numbers, but they combine into fewer. The **normalised frequency** (or V-number; it uses the full film thickness $$d$$, whereas the fibre's V of [Chapter 3]({% link chapters/03_gaussian.md %}) uses the core radius, so their single-mode limits, π here and 2.405 there, are not interchangeable) and the **normalised propagation constant** are

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Normalised frequency and propagation constant</div>

$$V = k_0d\sqrt{n_1^2 - n_2^2}, \qquad b = \frac{n_\mathrm{eff}^2 - n_2^2}{n_1^2 - n_2^2}$$

</div>

and $$b$$ runs from 0 at cut-off (the mode is spread into the cladding) to 1 deep in the guiding regime (the mode sits almost entirely in the film). For a symmetric TE slab the eigenvalue equation becomes a universal relation between $$b$$ and $$V$$ alone,

$$V\sqrt{1 - b} = m\pi + 2\arctan\sqrt{\frac{b}{1 - b}},$$

plotted in [Figure 5.4](#fig-5-4). Any symmetric slab, of any material at any wavelength, is a point on these curves: thicker films, shorter wavelengths and higher contrast all move to the right.

<figure id="fig-5-4">
  <img src="{{ '/assets/figs/ch05_bV.svg' | relative_url }}" style="width:520px" alt="Universal b against V curves of the symmetric slab for TE0 to TE3, with the 220 nm silicon film marked">
  <figcaption><span class="capnum">Figure 5.4.</span> <strong>Universal dispersion curves of the symmetric slab (TE).</strong> Mode TE\(_m\) appears at \(V = m\pi\) (dotted lines). The 220 nm silicon film at 1550 nm sits at \(V = 2.82\), \(b = 0.60\): single-mode, but close to the appearance of TE1. Drawn by <code>figsrc/part2_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">5.4</span>Cut-off and the single-mode condition

A mode is cut off when $$n_\mathrm{eff}$$ falls to the larger cladding index. In a **symmetric** slab ($$n_2 = n_3$$) that happens at $$V = m\pi$$, so the fundamental TE0 and TM0 modes are always guided, however thin the film, and the slab is single-mode for

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Single-mode condition of a symmetric slab</div>

$$V < \pi \quad\Longleftrightarrow\quad d < \frac{\lambda_0}{2\sqrt{n_1^2 - n_2^2}}$$

</div>

In an **asymmetric** slab ($$n_2 \neq n_3$$) even the fundamental mode has a cut-off, because the larger of the two reflection phases cannot always be matched: a very thin film on a substrate guides nothing.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 5.2 · Why 220 nm?</div>

For silicon in oxide at 1550 nm, $$\sqrt{n_1^2 - n_2^2} = 3.162$$, so the slab is single-mode for $$d < 1.55/(2 \times 3.162) = 245$$ nm. A 220 nm film is just below that limit: as thick as it can be while guiding only one TE and one TM mode vertically, which gives the strongest confinement without higher-order modes. A 300 nm film already guides TE1 ($$n_\mathrm{eff} = 1.685$$) and TM1 ($$n_\mathrm{eff} = 1.457$$). At 1310 nm the same 220 nm film is slightly multimode vertically in principle, but the second mode is weak and is cut off in narrow strips ([Chapter 6]({% link chapters/06_soi.md %})). For silicon nitride in oxide ($$n_1 = 1.996$$) the limit is 562 nm, which is why SiN films are thicker.

</div>

[Figure 5.5](#fig-5-5) shows the effective index of the first modes against thickness for silicon in oxide. Every curve starts at the oxide index, where the mode appears, and approaches the silicon index as the film thickens.

<figure id="fig-5-5">
  <img src="{{ '/assets/figs/ch05_neff.svg' | relative_url }}" style="width:720px" alt="Effective index and group index of TE and TM slab modes against silicon thickness at 1550 nm">
  <figcaption><span class="capnum">Figure 5.5.</span> <strong>Silicon slab in oxide at 1550 nm.</strong> (a) Effective index of TE (solid) and TM (dashed) modes against film thickness; the dotted line marks 220 nm. (b) Group index of TE0 and TM0, including silicon's material dispersion: the waveguide adds to the bulk value of 3.59 (dotted), most strongly for thin films. Drawn by <code>figsrc/part2_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">5.5</span>Confinement and the evanescent field

Two numbers describe how much of a mode lives outside the film. The **evanescent decay length** $$1/\gamma$$ is how far the field reaches into a cladding; the **confinement factor** $$\Gamma$$ is the fraction of the mode's power inside the film,

$$\Gamma = \frac{\int_\mathrm{film}\lvert E\rvert^2\,\mathrm{d}x}{\int_{-\infty}^{\infty}\lvert E\rvert^2\,\mathrm{d}x} \quad (\text{TE}).$$

For the 220 nm silicon film at 1550 nm, $$1/\gamma = 101$$ nm and $$\Gamma = 0.81$$: one fifth of the power travels in the oxide ([Figure 5.6](#fig-5-6)). Both numbers set how a waveguide interacts with its surroundings. The evanescent tail is what a neighbouring waveguide couples to ([Chapter 9]({% link chapters/09_couplers.md %})), what a biosensor's molecules perturb ([Chapter 42]({% link chapters/42_apps.md %})), and what reaches through a too-thin buried oxide to leak into the silicon substrate ([Chapter 7]({% link chapters/07_loss.md %})). The confinement factor reappears in lasers as the overlap of the mode with the gain ([Chapter 24]({% link chapters/24_fp.md %})).

<figure id="fig-5-6">
  <img src="{{ '/assets/figs/ch05_confinement.svg' | relative_url }}" style="width:600px" alt="Confinement factor and evanescent decay length of TE0 and TM0 against silicon thickness from 0 to 1000 nm, with the 220 nm values 0.81 and 101 nm for TE0, 0.58 and 169 nm for TM0">
  <figcaption><span class="capnum">Figure 5.6.</span> <strong>Confinement and evanescent decay against film thickness</strong> (silicon in oxide, 1550 nm). (a) Confinement factor \(\Gamma\), the fraction of the power in the film (for TM, of the Poynting flux). (b) Decay length \(1/\gamma\) into the oxide, on a log scale. At 220 nm (dotted) TE0 has \(\Gamma = 0.81\) and \(1/\gamma = 101\) nm, TM0 0.58 and 169 nm; thinner films push most of the power into the oxide. Above about 300 nm the TM curve in (a) crosses the TE one: the TM boundary conditions keep \(H_y\) small at the interfaces of a thick film, so its tail carries a smaller share of the power even though it reaches slightly further. Drawn by <code>figsrc/ch05_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">What this means for your design</div>

Strong confinement (large $$b$$ and $$\Gamma$$) gives compact devices and tight bends, but it also concentrates the field at the interfaces, where sidewall roughness scatters light and where small thickness errors change the effective index most. Weak confinement does the opposite. Every platform choice in [Chapter 4]({% link chapters/04_platforms.md %}) is a position on this trade-off, and in silicon the 220 nm film sits close to the strongly confined end.

</div>

## <span class="secnum">5.6</span>Group index of a slab mode

The effective index of a mode changes with wavelength for two reasons: the materials are dispersive ([Chapter 2]({% link chapters/02_em.md %})), and the mode's shape changes, because a longer wavelength pushes more of it into the low-index cladding. The second effect, **waveguide dispersion**, lowers $$n_\mathrm{eff}$$ as $$\lambda$$ grows, and so raises the group index $$n_g = n_\mathrm{eff} - \lambda\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}\lambda$$ above both the effective index and the bulk group index.

For the 220 nm film at 1550 nm the TE0 mode has $$n_\mathrm{eff} = 2.85$$ but $$n_g = 3.70$$, and the TM0 mode $$n_\mathrm{eff} = 2.05$$ but $$n_g = 3.96$$ ([Figure 5.5b](#fig-5-5)). Strong waveguide dispersion is a hallmark of high-contrast waveguides: in a silicon strip, where the light is confined in both directions, the group index reaches about 4.2 ([Chapter 6]({% link chapters/06_soi.md %})).

## <span class="secnum">5.7</span>What a mode is

The ray picture of Section 5.1 and the fields of Section 5.2 describe the same thing. A zig-zag ray is a pair of plane waves, one travelling up through the film and one down, both with $$\beta$$ along it. Their sum is a standing wave across the film times $$e^{-j\beta z}$$ along it, which is the cosine of Section 5.2, and transverse resonance is the condition that this standing wave fits between the two reflections. The ray picture misses what happens outside the film: it cannot draw the evanescent tails, and it says nothing about light that fits no resonance.

**A field that keeps its shape.** A mode is a field $$E_m(x)\,e^{-j\beta_mz}$$ that travels without changing its profile: at every $$z$$ it is the same $$E_m(x)$$, and only its phase advances. Any other field changes shape as it goes.

**Orthogonality.** Write the Helmholtz equation of Section 5.2 for two TE modes $$m$$ and $$l$$, multiply each by the other's field, subtract and integrate across the guide:

$$\left(\beta_m^2 - \beta_l^2\right)\int E_mE_l\,\mathrm{d}x = \left[E_l\frac{\mathrm{d}E_m}{\mathrm{d}x} - E_m\frac{\mathrm{d}E_l}{\mathrm{d}x}\right]_{-\infty}^{\infty} = 0,$$

because both fields and their derivatives are continuous at the interfaces and vanish far away. Modes with different $$\beta$$ are therefore orthogonal, $$\int E_mE_l\,\mathrm{d}x = 0$$, and carry power independently (for TM the weight is $$1/n^2$$). In a symmetric slab the even-numbered modes are even in $$x$$ and the odd-numbered ones odd.

**Guided and radiation modes.** A slab has only a few guided modes; the 2 µm silicon film of Worked Example 5.3 has nine. They cannot describe every field: a spot narrower than the film, or a beam tilted beyond the critical angle, has parts that no guided mode contains. Those parts belong to the **radiation modes**, with $$n_\mathrm{eff}$$ below the cladding index: fields that oscillate outside the film too and form a continuum, the rays that refract out. Guided and radiation modes together are **complete**: any field at $$z = 0$$ is a sum over the guided modes plus an integral over the radiation modes {% include cite.html keys="snyderlove" %}.

**Launching light.** Orthogonality picks out each amplitude. A field $$E_\mathrm{in}$$ launched into the guide puts into mode $$m$$ the share

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Power in a mode (overlap integral)</div>

$$\eta_m = \frac{\left\lvert\int E_\mathrm{in}E_m^*\,\mathrm{d}x\right\rvert^2}{\int\lvert E_\mathrm{in}\rvert^2\,\mathrm{d}x\int\lvert E_m\rvert^2\,\mathrm{d}x}$$

</div>

and the rest, $$1 - \sum_m\eta_m$$, radiates away. Strictly these are shares of $$\int\lvert E\rvert^2\,\mathrm{d}x$$: a TE mode's power also carries a factor $$\beta_m$$, but the modes a beam excites have $$\beta_m$$ close to the beam's own propagation constant, so to a good approximation they are shares of the power too. The same overlap integral gives the junction losses of [Chapter 8]({% link chapters/08_bends.md %}) and the mode excitation of [Section 10.2]({% link chapters/10_mmi.md %}#102mode-excitation-at-an-abrupt-junction).

**Beating.** Further along, the guided part of the field is $$\sum_m c_mE_m(x)\,e^{-j\beta_mz}$$, with $$c_m = \int E_\mathrm{in}E_m^*\,\mathrm{d}x/\int\lvert E_m\rvert^2\,\mathrm{d}x$$. Each mode keeps its shape and its power, but their phases drift apart, so their sum changes shape. Two modes beat over a length $$2\pi/(\beta_m - \beta_l)$$; the **beat length** $$L_\pi = \pi/(\beta_0 - \beta_1)$$ is where TE0 and TE1 have slipped by π and an off-centre beam has crossed to the other side of the film ([Figure 5.7](#fig-5-7)). Where all the phases come back into step, the input is reproduced. That is self-imaging, and it is how an MMI works ([Section 10.3]({% link chapters/10_mmi.md %}#103self-imaging-in-a-multimode-waveguide)). A single mode launched alone does not beat.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 5.3 · A beam launched into a 2 µm film</div>

A 2 µm silicon film in oxide at 1550 nm has $$V = 25.6$$, so it guides nine TE modes, from TE0 ($$n_\mathrm{eff} = 3.457$$) to TE8 (1.505). Their rays run at 5.9° to 64.3° from the axis, inside the 65.5° beyond which rays escape.

- **Centred.** A Gaussian beam of waist $$w_0 = 0.5$$ µm on the centre line puts 89.2 % of its power into TE0, 10.6 % into TE2 and 0.2 % into TE4, and nothing into the odd modes, whose overlap with an even field vanishes. A waist of 0.76 µm matches TE0 best, at 99.1 %.
- **Offset.** Move the beam 0.5 µm off centre: TE0 takes 51.4 %, TE1 42.6 % and TE2 4.7 %, and 0.6 % radiates.
- **Beat length.** $$L_\pi = \lambda/[2(n_{\mathrm{eff},0} - n_{\mathrm{eff},1})] = 1.55/(2\times0.0564) = 13.7$$ µm. After 13.7 µm, 86 % of the guided power is in the other half of the film; after 27.5 µm, 88 % is back; at $$3L_\pi = 41.2$$ µm a mirrored image forms ([Figure 5.7](#fig-5-7)b).
- **Tilt.** Tilted by 70° inside the silicon, past the 65.5° limit, a 0.3 µm beam keeps only 48.5 % in guided modes; the rest radiates.

</div>

<figure id="fig-5-7">
  <img src="{{ '/assets/figs/ch05_modedecomp.svg' | relative_url }}" style="width:620px" alt="a: bar chart of the power in TE0 to TE8 and radiated for three launches into a 2 micrometre silicon film: a centred beam exciting only even modes, an offset beam sharing between TE0 and TE1, and a tilted beam spread over many modes. b: intensity along 41 micrometres of the film for the offset beam, crossing the film every 13.7 micrometres. c: the same for the tilted beam, which follows the dashed ray for the first bounce and then spreads into an interference pattern">
  <figcaption><span class="capnum">Figure 5.7.</span> <strong>Light launched into a 2 µm silicon film</strong> (TE, 1550 nm). (a) Share of the power in each guided mode and radiated, from the overlap integral, for a centred beam of waist 0.5 µm (even modes only), the same beam 0.5 µm off centre, and a 0.3 µm beam tilted by 20° inside the silicon (a spread of modes). (b) \(\lvert E\rvert^2\) of the guided part for the offset beam: TE0 and TE1 beat, so the light crosses the film every \(L_\pi = 13.7\) µm, with a mirrored image at \(3L_\pi\). (c) The tilted beam follows the ray (dashed) for its first bounce, then spreads into an interference pattern: a film only nine modes thick is too thin for the ray picture to hold for long. Film faces dashed; the vertical axis is stretched. Drawn by <code>figsrc/ch05_modes.py</code>.</figcaption>
</figure>

**Try it.** Launch a Gaussian beam into the 2 µm film of Worked Example 5.3: the bars give the share of each guided mode from the overlap integral, and the map shows the guided part beating along the film.

{% include demos/modedecomp.html %}

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The normalised frequency $$V = k_0d\sqrt{n_1^2 - n_2^2}$$ sets the number of modes: a symmetric slab gains one TE and one TM mode for every π of $$V$$, the modes of order $$m$$ appearing at $$V = m\pi$$. The transverse resonance then places each mode's effective index between the cladding and film indices, on the universal curve $$b(V)$$ for a symmetric TE slab. The 220 nm silicon film at 1550 nm has $$V = 2.82$$, so it guides one TE mode ($$n_\mathrm{eff} = 2.848$$, $$b = 0.60$$) and one TM mode (2.053, lower because its reflection phases are larger). At 300 nm, or with the same film at 1310 nm ($$V = 3.36$$), TE1 appears; under an air cover, a film thinner than 25 nm guides nothing at all.

The design decision is to make the film as thick as possible while it stays single-mode at the working wavelength, $$d < \lambda_0/(2\sqrt{n_1^2 - n_2^2})$$: 245 nm for silicon in oxide at 1550 nm, hence the standard 220 nm, and 562 nm for silicon nitride. That gives the highest index and the strongest confinement ($$\Gamma = 0.81$$ for TE0) that one vertical mode allows, and it makes TE, with its higher index and tighter mode, the polarisation to design for.

</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

Free simulations by others that pair well with this chapter:

- [VM-Lab: 3D vector fields of a guided mode](https://s3.amazonaws.com/fip-0/Propagation-View/index.html) and [full mode explorer](https://s3.amazonaws.com/fip-0/Full-Explorer/index.html) {% include cite.html keys="vmlab" %}
- [VM-Lab: core width and height](https://s3.amazonaws.com/fip-1/Geometry-1/index.html) and [higher-order modes](https://s3.amazonaws.com/fip-1/Polarization/index.html)

</div>

## Reading

{% include reflist.html keys="okamoto,snyderlove,chrostowski2015,salehteich" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- A guided mode is a transverse resonance: $$2\kappa d - 2\phi_2 - 2\phi_3 = 2m\pi$$, with $$n_\mathrm{eff} = n_1\sin\theta$$ between the cladding and film indices.
- The slab eigenvalue equation $$\kappa d = m\pi + \arctan(p_2/\kappa) + \arctan(p_3/\kappa)$$ covers TE and TM; in thin films TM modes are less confined.
- A symmetric slab is single-mode for $$V < \pi$$; 220 nm of silicon in oxide is just below the 245 nm limit at 1550 nm.
- The 220 nm film's TE0 mode has $$n_\mathrm{eff} = 2.85$$, $$n_g = 3.70$$, a 100 nm evanescent tail and 81 % of its power in the silicon.
- Waveguide dispersion pushes the group index well above the effective index in high-contrast guides.
- A mode keeps its shape and gains only phase; modes are orthogonal, and guided plus radiation modes are complete. A launched field splits among them by overlap integrals, and the guided parts beat with $$L_\pi = \pi/(\beta_0 - \beta_1)$$.

</div>

## Problems

1. **A silicon nitride film.** A 400 nm film of silicon nitride ($$n_1 = 1.996$$) lies in silica ($$n_2 = n_3 = 1.444$$) at 1550 nm. Find $$V$$ and confirm that the film is single-mode. Solve the TE eigenvalue equation for the fundamental mode, and give its $$n_\mathrm{eff}$$, $$b$$, decay length $$1/\gamma$$ and confinement factor $$\Gamma$$. Compare them with those of the 220 nm silicon film.

    <details markdown="1">
    <summary>Solution</summary>

    The normalised frequency is $$V = (2\pi/1.55)\times0.40\times\sqrt{1.996^2 - 1.444^2} = 4.054\times0.40\times1.378 = 2.23$$, below $$\pi$$, so the film is single-mode (the limit is 562 nm, Worked Example 5.2). Bisection on $$\kappa d = 2\arctan(\gamma/\kappa)$$ gives $$n_\mathrm{eff} = 1.743$$, with $$\kappa = 3.94\ \mu\mathrm{m}^{-1}$$ and $$\gamma = 3.96\ \mu\mathrm{m}^{-1}$$, so $$1/\gamma = 253$$ nm and $$b = (1.743^2 - 1.444^2)/(1.996^2 - 1.444^2) = 0.50$$. With the field $$\cos\kappa x$$ in the film and $$\cos(\kappa d/2)\,e^{-\gamma(\lvert x\rvert - d/2)}$$ outside, the integrals of Section 5.5 give

    $$\Gamma = \frac{d/2 + \sin(\kappa d)/2\kappa}{d/2 + \sin(\kappa d)/2\kappa + \cos^2(\kappa d/2)/\gamma} = \frac{0.327}{0.327 + 0.126} = 0.72.$$

    The 220 nm silicon film has $$n_\mathrm{eff} = 2.848$$, $$b = 0.60$$, $$1/\gamma = 101$$ nm and $$\Gamma = 0.81$$. The nitride film, nearly twice as thick, confines less and lets its tail reach two and a half times as far: lower contrast means larger devices.

    </details>

2. **The 220 nm film at 1310 nm.** At 1310 nm silicon has $$n_1 = 3.501$$ and silica 1.447 (Table 2.1). Find $$V$$ for the 220 nm film and the number of TE modes it guides. Solve for their effective indices and give the decay length of the higher mode. What is the thickest single-mode film at this wavelength?

    <details markdown="1">
    <summary>Solution</summary>

    The normalised frequency is $$V = (2\pi/1.31)\times0.22\times\sqrt{3.501^2 - 1.447^2} = 4.796\times0.22\times3.188 = 3.36$$, above $$\pi$$, so the film guides TE0 and TE1. Bisection on the eigenvalue equation gives $$n_\mathrm{eff} = 2.989$$ for TE0 and 1.483 for TE1. TE1 has $$b = 0.010$$ and $$\gamma = 4.796\sqrt{1.483^2 - 1.447^2} = 1.56\ \mu\mathrm{m}^{-1}$$, so its field reaches $$1/\gamma = 640$$ nm into the oxide. The film is single-mode for $$d < 1.31/(2\times3.188) = 205$$ nm. This is the slightly multimode film of Worked Example 5.2: TE1 hangs on with a tail three times as long as the film is thick, and the lateral confinement of a narrow strip easily cuts it off.

    </details>

3. **A film with a longer tail.** A coupler designer wants a silicon film in oxide whose TE0 field decays over $$1/\gamma = 150$$ nm at 1550 nm, half as far again as the 220 nm film's 101 nm. Find the effective index this requires, then use the eigenvalue equation to find the film thickness directly, without root-finding. What confinement factor results?

    <details markdown="1">
    <summary>Solution</summary>

    With $$\gamma = 1/(0.150\ \mu\mathrm{m}) = 6.67\ \mu\mathrm{m}^{-1}$$ and $$k_0 = 4.054\ \mu\mathrm{m}^{-1}$$, the mode needs $$n_\mathrm{eff} = \sqrt{n_2^2 + (\gamma/k_0)^2} = \sqrt{1.444^2 + 1.645^2} = 2.189$$. Then $$\kappa = k_0\sqrt{3.476^2 - 2.189^2} = 10.95\ \mu\mathrm{m}^{-1}$$, and the eigenvalue equation of a symmetric slab with $$m = 0$$, solved for $$d$$, gives

    $$d = \frac{2}{\kappa}\arctan\frac{\gamma}{\kappa} = \frac{2}{10.95}\arctan\frac{6.67}{10.95} = 0.100\ \mu\mathrm{m}.$$

    A 100 nm film does it, and the formula of Problem 1 gives $$\Gamma = 0.45$$. Thinning the film from 220 to 100 nm stretches the tail by half but moves more than half of the power into the oxide, the trade-off of Section 5.5.

    </details>

4. **Universal curves and the thinnest guiding film.** Show that for a symmetric slab the TE eigenvalue equation becomes $$V\sqrt{1 - b} = m\pi + 2\arctan\sqrt{b/(1 - b)}$$, so that the mode of order $$m$$ appears at $$V = m\pi$$. Then apply the eigenvalue equation at cut-off to an asymmetric slab, silicon on oxide with an air cover ($$n_3 = 1$$), and find the thinnest film that guides TE0 at 1550 nm. How thick must it be to guide TM0?

    <details markdown="1">
    <summary>Solution</summary>

    From the definition of $$b$$, $$n_1^2 - n_\mathrm{eff}^2 = (1 - b)(n_1^2 - n_2^2)$$ and $$n_\mathrm{eff}^2 - n_2^2 = b(n_1^2 - n_2^2)$$, so $$\kappa d = V\sqrt{1 - b}$$ and $$\gamma/\kappa = \sqrt{b/(1 - b)}$$. With $$p_2 = p_3 = \gamma$$ the eigenvalue equation becomes the universal relation. At cut-off $$b \to 0$$, the arctangent vanishes and $$V = m\pi$$.

    In the asymmetric slab, cut-off comes when $$n_\mathrm{eff}$$ falls to the larger cladding index, $$n_2 = 1.444$$. Then $$\gamma_2 = 0$$, $$\kappa = k_0\sqrt{n_1^2 - n_2^2} = 12.82\ \mu\mathrm{m}^{-1}$$ and $$\gamma_3 = k_0\sqrt{n_2^2 - 1} = 4.22\ \mu\mathrm{m}^{-1}$$, and the equation for $$m = 0$$ gives

    $$d_c = \frac{1}{\kappa}\arctan\frac{\gamma_3}{\kappa} = \frac{\arctan 0.329}{12.82\ \mu\mathrm{m}^{-1}} = 24.8\ \mathrm{nm}.$$

    For TM0, $$p_3 = (n_1^2/n_3^2)\gamma_3$$ and $$d_c = \arctan(12.08\times0.329)/\kappa = 103$$ nm. A symmetric slab always guides its fundamental mode; silicon on oxide under air does not below 25 nm for TE, and the larger TM reflection phase raises the TM cut-off fourfold.

    </details>

## Check yourself

{% include quiz.html %}
