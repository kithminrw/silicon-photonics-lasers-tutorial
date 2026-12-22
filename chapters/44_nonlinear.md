---
title: "44. Nonlinear Integrated Photonics"
parent: "Part X · Systems and Applications"
nav_order: 44
permalink: /part-10/ch44/
chapter: 44
---

# <span class="chapnum">Chapter 44</span>Nonlinear Integrated Photonics

Squeeze enough light into a waveguide and it starts to change the waveguide; designed for, that turns one laser into new colours, pulses and combs of lines.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- tell second-order from third-order processes, and say which platforms have which;
- compute the effective area and nonlinear parameter γ of a silicon strip and a thick silicon-nitride guide;
- explain with the nonlinear figure of merit why two-photon and free-carrier absorption rule silicon out for Kerr devices at 1550 nm;
- describe self-phase modulation and four-wave mixing, and why phase matching needs anomalous dispersion;
- estimate a ring's intracavity power, and recognise thermal bistability in a measured spectrum;
- compute the parametric threshold of a microcomb and the power per comb line;
- design a periodically poled thin-film lithium-niobate frequency doubler: its period, efficiency and bandwidth.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

Could one laser and a high-Q ring replace the four lasers of the reference link, and what waveguide, Q and pump power would that take?

</div>

## <span class="secnum">44.1</span>Second- and third-order nonlinearity

In linear optics the polarisation of a material follows the field, $$P = \varepsilon_0\chi^{(1)}E$$. At high intensity the response bends, and the next terms of the series matter {% include cite.html keys="boyd" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Nonlinear polarisation</div>

$$P = \varepsilon_0\left(\chi^{(1)}E + \chi^{(2)}E^2 + \chi^{(3)}E^3 + \dots\right)$$

</div>

A field oscillating at $$\omega$$ makes the $$E^2$$ term oscillate at $$2\omega$$ and at zero frequency, and the $$E^3$$ term at $$3\omega$$ and back at $$\omega$$. The second-order susceptibility $$\chi^{(2)}$$ therefore mixes three waves (second-harmonic, sum- and difference-frequency generation, and the Pockels effect of [Chapter 20]({% link chapters/20_eo.md %}), where one of the fields is a voltage). The third-order $$\chi^{(3)}$$ mixes four waves: it gives the Kerr effect, self- and cross-phase modulation, four-wave mixing and third-harmonic generation.

The symmetry argument of [Chapter 4]({% link chapters/04_platforms.md %}) decides who has which. A crystal with a centre of inversion must respond equally to $$E$$ and $$-E$$, so every even-order term vanishes. Silicon, silicon nitride and silica are centrosymmetric (or amorphous) and are purely $$\chi^{(3)}$$ materials; lithium niobate, aluminium nitride, the III–Vs and barium titanate lack the symmetry and have both ([Table 44.1](#tab-44-1)).

**Table 44.1. Nonlinear platforms at 1550 nm.** $$n_2$$ is the Kerr coefficient; TPA is two-photon absorption.
{: .tabcaption #tab-44-1 }

| Platform | $$\chi^{(2)}$$ | $$n_2$$ (m²/W) | TPA at 1550 nm | Typical use |
|---|---|---|---|---|
| Silicon | none | ≈ 6 × 10⁻¹⁸ | yes, 0.5–1 cm/GW | all-optical switching with pulses; mid-infrared |
| Silicon nitride (LPCVD) | none | ≈ 2.5 × 10⁻¹⁹ | none | microcombs, supercontinuum, photon pairs |
| Silica | none | 2.6 × 10⁻²⁰ | none | fibre; ultra-high-Q resonators |
| AlGaAs on insulator | large, cubic crystal | 2.6 × 10⁻¹⁷ | weak (gap near 1.7 eV) | low-threshold combs |
| Thin-film LiNbO₃ | d₃₃ ≈ 25 pm/V | small | none | doublers, OPOs, electro-optic combs |
| BaTiO₃ on silicon | large (ferroelectric) | | none | Pockels phase shifters |

Silicon and silicon nitride values from Chapter 7 and {% include cite.html keys="lin2007si,moss2013" %}; silica from {% include cite.html keys="agrawalnlfo" %}; AlGaAs from {% include cite.html keys="chang2020algaas" %}; LiNbO₃ from {% include cite.html keys="wang2018ppln,zhu2021" %}; BaTiO₃ from {% include cite.html keys="abel2019" %}.

[Chapter 7]({% link chapters/07_loss.md %}) met these effects as a source of loss (Section 7.6) and sketched the devices they make (Section 7.8). This chapter does the design: it computes the numbers for the book's own waveguides and rings.

## <span class="secnum">44.2</span>The Kerr effect and the nonlinear parameter

The $$\chi^{(3)}$$ term that oscillates at $$\omega$$ adds to the index in proportion to the intensity, $$n = n_0 + n_2I$$. In a waveguide the intensity is not uniform, so the useful quantity is the phase that a power $$P$$ adds per metre, $$\gamma P$$, with the **nonlinear parameter**

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Nonlinear parameter and effective area</div>

$$\gamma = \frac{2\pi n_2}{\lambda A_\mathrm{eff}}, \qquad A_\mathrm{eff} = \frac{\left(\int S_z\,\mathrm{d}A\right)^2}{\int_\mathrm{core} S_z^2\,\mathrm{d}A}$$

</div>

where $$S_z$$ is the mode's power flow. The integral in the denominator runs over the nonlinear core only, because silica's $$n_2$$ is 10 to 200 times smaller than the core's. A tight mode in a material with a large $$n_2$$ gives a large $$\gamma$$.

[Figure 44.1](#fig-44-1) compares the book's 500 × 220 nm silicon strip with a 1600 × 800 nm silicon-nitride strip, the kind of thick guide used for microcombs. Both were solved with a full-vectorial finite-difference mode solver (<code>figsrc/ch43_modes.py</code>, the formulation of Chapter 34, which reproduces femwell's 2.446 and 4.18 for the strip). The silicon mode squeezes into $$A_\mathrm{eff}$$ = 0.120 µm², the nitride mode spreads over 1.04 µm².

<figure id="fig-44-1">
  <img src="{{ '/assets/figs/ch43_modes.svg' | relative_url }}" style="width:640px" alt="Power-flow contours of the TE modes of a 500 by 220 nm silicon strip and a 1600 by 800 nm silicon nitride strip in oxide at 1550 nm, drawn to one scale, with effective areas 0.12 and 1.04 square micrometres and nonlinear parameters 203 and 0.98 per watt per metre; and the group-velocity dispersion of 800 nm thick nitride strips against width, anomalous from 1.0 to 2.4 micrometres, most negative near 1.4 micrometres">
  <figcaption><span class="capnum">Figure 44.1.</span> <strong>Two Kerr waveguides.</strong> Power flow of the TE modes at 1550 nm (contours at 5, 25, 50 and 75 % of the peak), to one scale: (a) the 500 × 220 nm silicon strip, \(A_\mathrm{eff}\) = 0.120 µm², \(\gamma\) = 203 W⁻¹m⁻¹; (b) a 1600 × 800 nm Si₃N₄ strip, 1.04 µm², 0.98 W⁻¹m⁻¹. (c) Group-velocity dispersion \(\beta_2\) of 800 nm thick nitride strips against width: anomalous for every width shown, −139 ps²/km at 1.6 µm. Full-vectorial finite differences with the Sellmeier fits of Appendix B. Drawn by <code>figsrc/ch43_figs.py</code> from <code>figsrc/ch43_modes.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 44.1 · <span class="nc">γ</span> of a silicon strip and a nitride guide</div>

With $$n_2 = 6\times10^{-18}$$ m²/W, the silicon strip has $$\gamma = 2\pi\times6\times10^{-18}/(1.55\times10^{-6}\times0.120\times10^{-12}) = 203$$ W⁻¹m⁻¹. The nitride guide, with $$n_2 = 2.5\times10^{-19}$$ m²/W and 1.04 µm², has 0.98 W⁻¹m⁻¹: 208 times less, 24 times from the material and 8.7 times from the area. A nonlinear phase of π therefore takes a power–length product of $$\pi/\gamma$$ = 1.5 W·cm in silicon and 3.2 W·m in nitride. At 100 mW, 1 cm of strip adds 0.20 rad and 1 cm of nitride 1 mrad. On these numbers silicon wins easily; the next section shows why it loses.

</div>

## <span class="secnum">44.3</span>Two-photon and free-carrier absorption

Chapter 7 introduced silicon's **two-photon absorption** (TPA): two 1550 nm photons together carry 1.6 eV, more than the 1.12 eV gap, so the loss grows with intensity, $$\alpha_\mathrm{TPA} = \beta_\mathrm{TPA}I$$, and every absorbed pair leaves an electron–hole pair that absorbs further until it recombines ([Chapter 7]({% link chapters/07_loss.md %}), Section 7.6). For a Kerr device what matters is not the loss alone but the loss per radian of nonlinear phase. Both grow in proportion to the intensity, so their ratio is a property of the material, the **nonlinear figure of merit** {% include cite.html keys="lin2007si,leuthold2010" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Two-photon figure of merit</div>

$$\mathrm{FOM}_\mathrm{TPA} = \frac{n_2}{\lambda\,\beta_\mathrm{TPA}}$$

</div>

Over one TPA absorption length, $$1/(\beta_\mathrm{TPA}I)$$, the Kerr phase is $$2\pi\,\mathrm{FOM}_\mathrm{TPA}$$. With $$n_2 = 6\times10^{-18}$$ m²/W and $$\beta_\mathrm{TPA}$$ = 0.7 cm/GW, silicon has $$\mathrm{FOM}_\mathrm{TPA}$$ = 0.55: about 3.5 rad per absorption length. Integrating $$\mathrm{d}I/\mathrm{d}z = -\beta_\mathrm{TPA}I^2$$ gives a phase that grows only as $$2\pi\,\mathrm{FOM}_\mathrm{TPA}\ln(1 + \beta_\mathrm{TPA}I_0L)$$, so a π shift costs 60 % of the light before any linear or free-carrier loss.

The free carriers are worse under continuous light. Their density grows with the square of the intensity times the carrier lifetime, so their absorption grows with the square of the power ([Figure 7.5]({% link chapters/07_loss.md %}#fig-7-5)). With a 1 ns lifetime they absorb more than the TPA itself above a few tens of milliwatts. Pulses shorter than the lifetime, or a reverse-biased p–i–n junction that sweeps the carriers out, help, and silicon has shown parametric gain with picosecond pulses {% include cite.html keys="foster2006" %}. Beyond 2.2 µm, where TPA vanishes, silicon becomes an excellent Kerr material again.

Silicon nitride's two-photon edge lies near 0.5 µm ([Chapter 4]({% link chapters/04_platforms.md %})), so at 1550 nm its figure of merit is effectively infinite, its loss can be below 0.1 dB/cm, and it carries watts {% include cite.html keys="moss2013,blumenthal2018" %}. That, not its $$\gamma$$, is why continuous-wave Kerr devices at 1550 nm are built in nitride: what it lacks in $$\gamma$$ it makes up with length and, above all, with the Q of a ring.

## <span class="secnum">44.4</span>Self-phase modulation

A pulse of peak power $$P_0$$ travelling a length $$L$$ picks up a phase that follows its own intensity profile, $$\phi_\mathrm{NL}(t) = \gamma P(t)L_\mathrm{eff}$$, with the effective length $$L_\mathrm{eff} = (1 - e^{-\alpha L})/\alpha$$ allowing for loss. A phase that varies in time is a frequency shift, $$\delta\omega = -\partial\phi_\mathrm{NL}/\partial t$$: the leading edge of the pulse moves to lower frequencies, the trailing edge to higher ones, and the spectrum broadens without the pulse changing shape. This is **self-phase modulation** (SPM) {% include cite.html keys="agrawalnlfo" %}. Once the peak phase passes about 1.5π the spectrum splits into peaks, roughly one more for every extra π.

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Peak nonlinear phase</div>

$$\phi_\mathrm{max} = \gamma P_0L_\mathrm{eff}, \qquad L_\mathrm{eff} = \frac{1 - e^{-\alpha L}}{\alpha}$$

</div>

With dispersion added, SPM and anomalous dispersion can balance into a **soliton**, a pulse that keeps its shape; with strong pumping, SPM, soliton fission and dispersive waves together make a **supercontinuum** (Section 44.10). In a transmitter SPM is a nuisance: Chapter 42's 10 dBm per lane gives the silicon strip 2 mrad per millimetre, which is why the reference link never notices it ([Chapter 42]({% link chapters/42_links.md %})).

## <span class="secnum">44.5</span>Four-wave mixing and phase matching

In **four-wave mixing** (FWM) two pump photons become a signal and an idler, $$2\omega_p = \omega_s + \omega_i$$. Energy is conserved by construction; momentum is conserved only if the waves stay in step. Expanding the propagation constant about the pump, the linear mismatch of a signal and idler a frequency $$\Omega$$ away is $$\Delta\beta = \beta_2\Omega^2$$, and the pump adds its own Kerr phase. The parametric gain per unit length for a continuous pump of power $$P$$ is {% include cite.html keys="agrawalnlfo" %}

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Parametric gain of four-wave mixing</div>

$$g = \sqrt{(\gamma P)^2 - (\kappa/2)^2}, \qquad \kappa = \beta_2\Omega^2 + 2\gamma P$$

</div>

The gain peaks at $$\gamma P$$ when $$\kappa = 0$$, which needs $$\beta_2 < 0$$: **anomalous dispersion**, at $$\Omega^2 = 2\gamma P/\lvert\beta_2\rvert$$. In normal dispersion the mismatch and the Kerr phase add and there is gain only very close to the pump. This is why Kerr waveguides are dispersion-engineered ([Chapter 6]({% link chapters/06_soi.md %}) shows how the cross-section sets $$\beta_2$$). The 800 nm nitride strips of [Figure 44.1c](#fig-44-1) are anomalous at every width from 1.0 to 2.4 µm, most strongly near 1.4 µm. The silicon strip is anomalous too ($$\beta_2$$ = −740 ps²/km), but its TPA limits the pump.

The numbers show why nitride needs a ring. At 1 W the 1600 × 800 nm guide has a peak gain of only 0.98 m⁻¹, 4.8 nm either side of the pump: about 8.5 dB per metre. A straight nitride guide makes a poor amplifier at 1 W; a ring that recirculates the light thousands of times does not.

## <span class="secnum">44.6</span>Resonant enhancement in rings

A ring at resonance stores light: the circulating power exceeds the bus power by the **build-up factor** $$B$$ ([Chapter 13]({% link chapters/13_rings.md %}), where it was $$\kappa^2/(1 - at)^2$$). Written with the quality factors,

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Intracavity power of an all-pass ring on resonance</div>

$$P_\mathrm{circ} = BP_\mathrm{in}, \qquad B = \frac{2\lambda}{\pi n_gL}\,\frac{Q_L^2}{Q_c} \;\;\xrightarrow{\text{critical}}\;\; \frac{\lambda Q_L}{\pi n_gL} = \frac{F}{\pi}$$

</div>

with $$Q_c$$ the coupling Q, $$L$$ the circumference and $$F$$ the finesse. The 10 µm silicon ring of Table 13.1 with the 250 nm gap ($$Q_L$$ = 132 000, $$Q_i$$ = 370 000, so $$Q_c$$ = 205 000) has $$B$$ = 319: 0.3 mW in the bus is 96 mW in the ring. Every nonlinear effect in this chapter sees the circulating power, which is why rings bring Kerr effects within reach of a milliwatt laser. They also bring the side effects.

## <span class="secnum">44.7</span>Thermal and Kerr bistability

Part of the circulating light is absorbed and heats the ring, and the heat moves the resonance red at 74 pm/K ([Chapter 19]({% link chapters/19_thermal.md %})). The Kerr effect moves it red as well. Both shifts grow with the stored light, which depends on where the laser sits relative to the shifted resonance, so the ring's response feeds back on itself. With $$u$$ the stored power as a fraction of its cold on-resonance value, $$S$$ the shift at $$u = 1$$, and $$w$$ the linewidth (FWHM), the steady state of a Lorentzian resonance obeys

$$u = \frac{1}{1 + 4(\delta - Su)^2/w^2},$$

where $$\delta$$ is the laser's detuning from the cold resonance. This cubic in $$u$$ has three solutions over a range of $$\delta$$ once $$S > 0.770\,w$$; the middle one is unstable, and the ring becomes **bistable** {% include cite.html keys="almeida2004,carmon2004" %}.

Sweep the laser from blue to red and the resonance runs ahead of it: the closer the laser comes, the more light the ring stores, the hotter it gets and the further the resonance moves. The dip is dragged along as a slowly deepening ramp, until the laser overtakes the peak and the ring empties at once. Swept back from red to blue, the laser meets the resonance near its cold position and the dip is narrow. The result is the familiar **triangular resonance** ([Figure 44.2a](#fig-44-2)). On the blue side of the triangle the arrangement is self-stabilising: if the ring warms, the resonance moves away from the laser, less light is absorbed and it cools again. This **thermal lock** lets a laser parked on the blue flank follow a drifting ring, and it is the reason high-Q resonators are tuned into resonance from the blue side {% include cite.html keys="carmon2004" %}.

For the 10 µm ring, assume that a quarter of its 2 dB/cm loss is absorption (scattering does not heat it) and estimate the thermal resistance from a line source 2.1 µm above the silicon substrate in oxide: $$G'$$ = 2.75 W/(m·K), or 5.8 K/mW for the 62.8 µm ring. The thermal shift is then 98 pm per milliwatt in the bus, against 5.9 pm/mW from the Kerr effect: in silicon the heat wins by a factor of 17, and the ring becomes bistable above about 90 µW. At 0.3 mW, a typical bus power behind a grating coupler, the resonance moves 30 pm, 2.7 linewidths. Silicon nitride rings absorb far less and drift only 18 pm/K ($$\mathrm{d}n_\mathrm{eff}/\mathrm{d}T = 2.53\times10^{-5}$$ /K for the 1600 × 800 nm guide, computed), but their Q is a hundred times higher, so they too are thermally bistable at milliwatt pumps.

<figure id="fig-44-2">
  <img src="{{ '/assets/figs/ch43_rings.svg' | relative_url }}" style="width:640px" alt="(a) Through-port transmission of the 10 micrometre silicon ring against laser detuning for bus powers of 0.01, 0.1 and 0.3 milliwatts: at 0.01 milliwatts a symmetric 11 dB dip; at higher powers swept upwards a triangular dip dragged up to about 30 picometres to the red, swept downwards a narrow dip near the cold position. (b) Parametric threshold against loaded Q on log axes for silicon nitride rings of 400 and 100 GHz free spectral range, falling as one over Q squared, 6.7 milliwatts for the 400 GHz ring at a Q of one million">
  <figcaption><span class="capnum">Figure 44.2.</span> <strong>Power in a ring.</strong> (a) Thermal bistability of the 10 µm silicon ring of Table 13.1 (250 nm gap, \(Q_L\) = 132 000, FWHM 11.7 pm), quasi-static model: a quarter of the 2 dB/cm loss absorbed, an estimated 5.8 K/mW, 74 pm/K, and the Kerr shift. Swept upwards (solid) the dip becomes a triangle dragged to the red; swept downwards (dashed) it stays narrow. TPA and free-carrier heating, which add to the effect at 0.3 mW, are left out. (b) Parametric threshold of nitride rings at critical coupling, \(P_\mathrm{th} = (\pi/2)\,n_g^2V/(n_2\lambda Q_L^2)\), for the 1600 × 800 nm guide: 6.7 mW for the 400 GHz ring at \(Q_L = 10^6\) (dot). Drawn by <code>figsrc/ch43_figs.py</code>.</figcaption>
</figure>

**Try it.** Sweep the laser across the 10 µm ring of Figure 44.2 in both directions: change the power, the loaded Q and the thermal shift, and watch the triangle and the hysteresis appear above 0.770 linewidths.

{% include demos/bistable.html %}

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A triangle is not a resonance</div>

Fit a Lorentzian to the up-sweep of the 10 µm ring at 0.3 mW and you get a resonance about 30 pm red of the true one and a linewidth several times too wide: the loaded Q comes out at a fraction of its 132 000, and the loss extracted with the methods of Chapter 13 is wrong by the same factor. The resonance wavelength used to set a heater or a WDM channel is off by 2.7 linewidths. Measure rings at low power (below about −20 dBm in the bus for Q ≈ 10⁵ in silicon), or sweep in both directions and check that the two traces agree before fitting ([Chapter 40]({% link chapters/40_testing.md %})). In silicon the free carriers made by TPA also absorb: at 0.3 mW in this ring they add 0.25 cm⁻¹ with a 1 ns lifetime, against 0.46 cm⁻¹ of linear loss.

</div>

## <span class="secnum">44.8</span>Kerr microcombs

In a ring the four-wave-mixing gain of Section 44.5 competes with the ring's loss on every round trip. Above a threshold pump power the gain wins on the pair of resonances where the phase matching is best, the ring oscillates there, the new lines mix with each other, and a **microcomb** grows: lines spaced exactly by the free spectral range {% include cite.html keys="kippenberg2004,gaeta2019" %}. Coupled-mode theory gives the threshold exactly; for a waveguide ring with mode volume $$V = A_\mathrm{eff}L$$ it is {% include cite.html keys="herr2014,kippenberg2018" %}

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Parametric threshold of a ring</div>

$$P_\mathrm{th} = \frac{\pi}{4}\,\frac{Q_c}{Q_L}\,\frac{n_g^2V}{n_2\,\lambda\,Q_L^2} \;\;\xrightarrow{\text{critical}}\;\; \frac{\pi}{2}\,\frac{n_g^2V}{n_2\,\lambda\,Q_L^2}$$

</div>

It follows from the normalised Lugiato–Lefever equation, whose homogeneous state becomes unstable when the intracavity power reaches the level at which the Kerr shift equals half the linewidth; the group index enters because the Kerr frequency shift per stored photon is $$\omega n_2c/(n_g^2V)$$. Three design rules come out of it:

- **Q counts twice.** Ten times the Q gives a hundred times lower threshold, so comb rings are made in the lowest-loss nitride ([Figure 44.2b](#fig-44-2)).
- **Small rings help, but set the spacing.** $$V$$ scales with the circumference, so a 1 THz ring has a quarter of the threshold of a 250 GHz one; but the FSR is the comb spacing, chosen by the application.
- **Under-coupling helps slightly.** For a fixed intrinsic Q, the threshold is lowest at $$Q_c = 2Q_i$$, 16 % below critical coupling.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 44.2 · The threshold of a 400 <span class="nc">GHz</span> nitride ring at <span class="nc">Q</span> = 10⁶</div>

A comb on the reference link's 400 GHz grid needs an FSR of 400 GHz. With the 1600 × 800 nm guide ($$n_g$$ = 2.121, $$A_\mathrm{eff}$$ = 1.036 µm²) the circumference is $$c/(n_g\,\mathrm{FSR})$$ = 353 µm, a radius of 56.2 µm, and $$V = 3.66\times10^{-16}$$ m³. At critical coupling with $$Q_L = 10^6$$ ($$Q_i = 2\times10^6$$, about 0.19 dB/cm):

$$P_\mathrm{th} = \frac{\pi}{2}\,\frac{2.121^2\times3.66\times10^{-16}}{2.5\times10^{-19}\times1.55\times10^{-6}\times10^{12}} = 6.7\ \mathrm{mW}.$$

At $$Q_L = 10^7$$ it would be 67 µW. A 100 GHz ring of the same guide (1.41 mm round) needs 27 mW at $$10^6$$, twice Chapter 7's scaling estimate of 13 mW: that estimate left out the factor π/2 and used the phase index 1.9 instead of the group index. The silicon 10 µm ring of Section 44.6 would, by the same formula, oscillate at 1.0 mW; it does not, because at its threshold the ring holds 0.3 W and TPA and free carriers multiply its loss (Section 44.3).

</div>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A scaling law is not a threshold</div>

$$P_\mathrm{th} \propto n^2V/(n_2\lambda Q_L^2)$$ tells you how the threshold moves, not where it is. The prefactor is π/2 at critical coupling and grows as the ring is over-coupled; the index is the group index; and $$Q_L$$, not $$Q_i$$, is squared. Get all three wrong in the same direction and a ring designed for a 10 mW pump needs nearly 80 mW. Compute the full expression, and measure $$Q_L$$ and the coupling regime of the actual ring (Chapter 13) before choosing the pump.

</div>

**Solitons.** Above threshold the comb is first noisy (modulation-instability combs). Tuning the pump from the blue side into the red side of the resonance, the field can collapse into a **dissipative Kerr soliton**: one short pulse circulating in the ring, held together by anomalous dispersion and the Kerr effect against loss and the pump {% include cite.html keys="herr2014,kippenberg2018" %}. Its spectrum is a smooth sech² envelope of phase-locked lines. Reaching it means crossing the thermal triangle of Section 44.7 in the wrong direction (on the red side the thermal lock is lost), which is why soliton combs are started with fast laser sweeps, auxiliary heating, or self-injection-locked lasers ([Chapter 27]({% link chapters/27_tunable.md %})).

**Power per line.** The approximate soliton solution gives lines near the centre of the comb each carrying about $$(Q_L/Q_c)^2\,d_2\,P_\mathrm{th}$$, where $$d_2 = 2D_2/\kappa$$ is the dispersion $$D_2 = -(c/n_g)\beta_2D_1^2$$ (with $$D_1 = 2\pi\,\mathrm{FSR}$$) in units of the half-linewidth. For Worked Example 44.2's ring, $$D_2/2\pi$$ = 19.7 MHz and $$d_2$$ = 0.20, so each central line carries 0.34 mW (−4.7 dBm) at critical coupling. Over-coupling to $$Q_L/Q_c$$ = 0.8 ($$Q_L = 4\times10^5$$) raises it to 1.4 mW (+1.3 dBm) but the threshold to 26 mW.

**Combs as WDM sources.** A soliton comb gives tens to hundreds of lines on an exact grid from one laser, with one wavelength-locking problem instead of one per channel. Coherent transmission at tens of terabits per second on soliton-comb carriers spanning the C and L bands has shown what this offers {% include cite.html keys="marinpalomo2017" %}, and earlier CMOS-compatible nitride rings were proposed for exactly this role in on-chip interconnects {% include cite.html keys="levy2010" %}. The costs are the pump (tens of milliwatts), a residual pump line far stronger than its neighbours, line powers of a milliwatt or less, and the start-up and locking electronics.

## <span class="secnum">44.9</span>Second-harmonic generation in thin-film lithium niobate

A $$\chi^{(2)}$$ guide pumped at $$\omega$$ radiates a harmonic at $$2\omega$$, which adds in phase along the guide only if $$n_{2\omega} = n_\omega$$. Dispersion forbids that, and Chapter 7 showed how **quasi-phase-matching** gets round it: the sign of $$\chi^{(2)}$$ is flipped by periodic poling every coherence length, so that the grating vector $$2\pi/\Lambda$$ makes up the mismatch ([Chapter 7]({% link chapters/07_loss.md %}), Section 7.8). The first-order period and the undepleted-pump output are

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Quasi-phase-matched second-harmonic generation</div>

$$\Lambda = \frac{\lambda}{2(n_{2\omega} - n_\omega)}, \qquad P_{2\omega} = \eta P_\omega^2L^2, \qquad \eta = \frac{8\pi^2d_\mathrm{eff}^2}{\varepsilon_0c\,n_\omega^2n_{2\omega}\lambda^2A_\mathrm{ov}}$$

</div>

with $$\lambda$$ the pump wavelength, $$n$$ the effective indices, $$d_\mathrm{eff} = (2/\pi)d_{33}$$ for first-order poling with a 50 % duty cycle, and $$A_\mathrm{ov}$$ the overlap area of the two modes over the lithium niobate {% include cite.html keys="boyd,wang2018ppln" %}. The normalised efficiency $$\eta$$ is quoted in %/(W·cm²). Detuned from phase matching, the output falls as $$\mathrm{sinc}^2(\Delta k\,L/2)$$, and since $$\mathrm{d}\Delta k/\mathrm{d}\lambda = -4\pi(n_{g,2\omega} - n_{g,\omega})/\lambda^2$$, the full width at half maximum in pump wavelength is $$0.443\,\lambda^2/(L\,\lvert n_{g,2\omega} - n_{g,\omega}\rvert)$$.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 44.3 · A 5 <span class="nc">mm</span> PPLN-on-insulator doubler</div>

Take an x-cut ridge like that of {% include cite.html keys="wang2018ppln" %}: a 600 nm film etched 300 nm deep, 1.4 µm wide on top, oxide below and air above (vertical walls in the model). The mode solver gives TE₀₀ effective indices of 1.9062 at 1550 nm and 2.1009 at 775 nm (the Zelmon extraordinary index), so

$$\Lambda = \frac{1.55\ \mu\mathrm{m}}{2\times(2.1009 - 1.9062)} = 3.98\ \mu\mathrm{m},$$

against 19.0 µm in bulk lithium niobate: the waveguide makes the mismatch nearly five times the material's. The overlap area is 0.844 µm². With $$d_{33}$$ = 25 pm/V, $$d_\mathrm{eff}$$ = 15.9 pm/V and

$$\eta = \frac{8\pi^2(15.9\times10^{-12})^2}{8.854\times10^{-12}\times3\times10^8\times1.906^2\times2.101\times(1.55\times10^{-6})^2\times0.844\times10^{-12}} = 4.9\times10^5\ \mathrm{W^{-1}m^{-2}},$$

or 4870 %/(W·cm²), close to the 4500 %/(W·cm²) calculated for the published device, which measured 2600 %/(W·cm²) {% include cite.html keys="wang2018ppln" %}. A 10 mW pump in 5 mm then gives $$48.7\times0.01^2\times0.5^2$$ W = 1.2 mW of 775 nm light, or 0.65 mW at the measured efficiency. At 12 % conversion the pump is already being used up, and the full solution for a phase-matched guide, $$P_{2\omega} = P_\omega\tanh^2\!\left(\sqrt{\eta P_\omega}\,L\right)$$ {% include cite.html keys="boyd" %}, gives 1.13 mW: the simple $$L^2$$ law is 8 % high here, and further off as the conversion grows. The group indices, 2.284 and 2.328, give a phase-matching bandwidth of 4.9 nm; a 5 mm guide is four times narrower than a 1.25 mm one, and twice as long gives four times the power in half the bandwidth.

</div>

**Try it.** Pole a thin-film lithium-niobate guide and pump it near 1550 nm. Watch the harmonic grow, step by step, over the first few coherence lengths, then trade its power against its bandwidth with the length, and see how far a few nanometres of poling period move the peak.

{% include demos/qpm.html %}

The same guide, pumped at 775 nm, runs the process backwards: difference-frequency generation and optical parametric amplification and oscillation make tunable light at 1550 nm and beyond. Second-harmonic and sum-frequency stages also convert telecom lasers to the visible and near-infrared wavelengths of atomic clocks and quantum memories ([Chapter 43]({% link chapters/43_apps.md %})).

## <span class="secnum">44.10</span>Electro-optic combs and supercontinuum

**Electro-optic combs.** A phase modulator driven at a microwave frequency puts sidebands on a laser; placed inside a ring whose FSR equals the drive frequency, it pushes light from each resonance into the next, and the sidebands cascade across many FSRs. In a thin-film lithium-niobate ring with $$Q_L \approx 1.5\times10^6$$ and a 10.45 GHz drive, more than 900 lines spanning 80 nm have been generated {% include cite.html keys="zhang2019eocomb" %}. Electro-optic combs need no threshold and no soliton search, and their spacing is set by a synthesiser, but they are limited to spacings of tens of gigahertz.

**Supercontinuum.** Launch femtosecond pulses with kilowatts of peak power into a few centimetres of anomalous-dispersion nitride and SPM, soliton fission and dispersive-wave emission broaden the spectrum to more than an octave {% include cite.html keys="dudley2006" %}: a 4.3 cm nitride guide pumped with 160 pJ pulses spanned 665–2025 nm {% include cite.html keys="halir2012" %}. An octave allows f–2f self-referencing of a frequency comb, and the broad, coherent spectrum serves spectroscopy and optical coherence tomography.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Yes as a source of locked lines; not as a drop-in replacement. The waveguide must be silicon nitride: silicon's figure of merit of 0.55 and its free carriers kill the gain long before its 1.0 mW Kerr threshold. An 800 nm thick, 1600 nm wide nitride strip has anomalous dispersion (−139 ps²/km) and $$\gamma$$ = 0.98 W⁻¹m⁻¹. A ring of 56.2 µm radius puts its FSR on the 400 GHz grid, and with $$Q_L = 10^6$$ at critical coupling its threshold is 6.7 mW, so a pump of a few tens of milliwatts reaches the soliton regime. Each central line then carries 0.34 mW (−4.7 dBm), or 1.4 mW (+1.3 dBm) if the ring is over-coupled at the cost of a 26 mW threshold. The reference link budgets +10 dBm per lane, so the comb needs 9–15 dB of amplification, a filter to tame the residual pump line, a pump laser locked to the ring, and the thermal start-up of Section 44.7. For four channels a laser array is simpler; combs pay off when a link needs tens of channels on an exact grid.

</div>

## Reading

{% include reflist.html keys="lin2007si,leuthold2010,moss2013,gaeta2019,kippenberg2018,herr2014,wang2018ppln,carmon2004,agrawalnlfo,boyd" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Centrosymmetric Si, SiN and silica have only $$\chi^{(3)}$$; LiNbO₃, the III–Vs and BaTiO₃ add $$\chi^{(2)}$$.
- $$\gamma = 2\pi n_2/(\lambda A_\mathrm{eff})$$: 203 W⁻¹m⁻¹ for the 500 × 220 nm silicon strip (0.120 µm²), 0.98 W⁻¹m⁻¹ for a 1600 × 800 nm nitride strip (1.04 µm²).
- Silicon's two-photon figure of merit $$n_2/(\lambda\beta_\mathrm{TPA})$$ is about 0.55, and its free carriers absorb more at continuous-wave powers: continuous Kerr devices at 1550 nm use nitride.
- Four-wave mixing needs anomalous dispersion for gain; thick nitride provides it.
- A ring multiplies the bus power by $$B = 2\lambda Q_L^2/(\pi n_gLQ_c)$$: 319 for the 10 µm silicon ring. Its absorbed light heats it, and above $$S > 0.77$$ linewidths the resonance turns triangular; measure at low power or sweep both ways.
- Parametric threshold $$P_\mathrm{th} = (\pi/4)(Q_c/Q_L)\,n_g^2V/(n_2\lambda Q_L^2)$$: 6.7 mW for a 400 GHz nitride ring at $$Q_L = 10^6$$; soliton lines carry about a milliwatt or less.
- Thin-film PPLN: $$\Lambda = \lambda/(2(n_{2\omega} - n_\omega))$$ ≈ 4 µm and about 4900 %/(W·cm²) in theory (2600 measured); 10 mW in 5 mm gives about 1 mW of second harmonic over a 4.9 nm band.

</div>

## Check yourself

{% include quiz.html %}
