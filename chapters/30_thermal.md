---
title: "30. Self-Heating, Stress and STOP Analysis"
parent: "Part VII · Heat, Stress and Reliability"
nav_order: 30
permalink: /part-7/ch30/
chapter: 30
---

# <span class="chapnum">Chapter 30</span>Self-Heating, Stress and STOP Analysis

How hot a laser on silicon runs, how to model its heat from one resistance to a full temperature map, what the heat does to its light and its package, and how a STOP analysis chains these models together.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- trace where a laser's electrical power goes, and find the layers that block its heat;
- build lumped thermal models, measure a laser's thermal impedance from its own wavelength, and fit a model to the measurement;
- describe thermal transients with Foster and Cauer networks, and estimate their time constants;
- model heat flow in a laser's cross-section, and see why the layers under it matter most;
- solve a laser's light, voltage and temperature together, and estimate its thermal crosstalk to rings;
- estimate the strain, stress and bow caused by mismatched thermal expansion;
- chain thermal, structural and optical models in a STOP analysis, and build a tolerance budget from it.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How hot does a laser on silicon run, and what does that heat do to its light and to its alignment?

</div>

Section 28.6 described a laser's heat with one number, a thermal impedance of 80 K/W, and showed what it costs: a hotter active region, a higher threshold, a shifted wavelength and, at high current, a roll-over ([Section 28.6]({% link chapters/28_lasersonsi.md %}#286thermal-and-reliability)). This chapter asks where that number comes from. It builds a ladder of models, each adding what the one before leaves out: a single thermal resistance; an RC network that adds time; a temperature map of the cross-section; a self-consistent solution in which the light, the voltage and the temperature depend on each other; and the thermal stresses that bend packages and move fibres. Finally it chains them in a **STOP** (structural–thermal–optical–performance) analysis, the method optomechanical engineers use to predict how heat changes an optical system's performance {% include cite.html keys="doyle2012" %}. [Chapter 31]({% link chapters/31_reliability.md %}) then turns the temperatures into lifetimes.

## <span class="secnum">30.1</span>Where the heat comes from

A laser driven at current $$I$$ and voltage $$V$$ takes $$IV$$ of electrical power, and everything that does not leave as light becomes heat:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Dissipated power</div>

$$P_\mathrm{diss} = IV - P_\mathrm{out} = I^2R_s + I\,V_j - P_\mathrm{out}$$

</div>

where $$R_s$$ is the series resistance and $$V_j$$ the voltage across the junction. For the laser of Worked Example 28.1, driven at 100 mA with $$V = 0.9$$ V $$+\ 6\ \Omega \times I$$, the 150 mW splits as [Figure 30.1](#fig-30-1)a shows. The series resistance turns 60 mW into **Joule heat**, mostly in the p-doped cladding and its contact, because holes move slowly. The junction takes 90 mW, of which 20 mW leaves as light; the remaining 70 mW heats the **active region**. That heat comes from carriers that recombine without emitting (at defects and through Auger recombination), from spontaneous emission that never leaves the chip, from stimulated light absorbed inside the laser, and from the energy carriers lose as they drop into the quantum wells.

The heat must then flow to a heat sink, and [Figure 30.1](#fig-30-1)b shows how unequal the paths are. Silicon conducts 148 W/m/K {% include cite.html keys="glassbrenner1964" %} and InP 68 W/m/K. The quaternary InGaAsP of the active region conducts only about 4–5 W/m/K, some fifteen times worse than InP, because the disorder of the alloy scatters the phonons that carry heat {% include cite.html keys="adachi1983" %}. The buried oxide conducts 1.4 W/m/K, a hundred times less than silicon. A laser on its own InP substrate passes its heat straight down into the substrate. On silicon-on-insulator, the BOX is in the way.

<figure id="fig-30-1">
  <img src="{{ '/assets/figs/ch29_heat.svg' | relative_url }}" style="width:600px" alt="Left: two horizontal bars on a power axis from 0 to 150 milliwatts. The top bar is the electrical input, 100 milliamps times 1.5 volts, 150 milliwatts. The bottom bar splits the output into light out 20 milliwatts, active-region heat 70 milliwatts and Joule heat 60 milliwatts; an arrow marks the 130 milliwatts of heat. Right: horizontal bars of thermal conductivity on a logarithmic axis: copper 400, gold 317, aluminium nitride 170, silicon 148, InP 68, gold-tin solder 57, InGaAsP 4.4, silicon dioxide 1.4, unfilled epoxy 0.2 and air 0.026 watts per metre per kelvin; InGaAsP and the oxide are highlighted.">
  <figcaption><span class="capnum">Figure 30.1.</span> <strong>Where the heat comes from and where it can go.</strong> (a) The power budget of the laser of Worked Example 28.1 at 100 mA: of 150 mW in, 20 mW leaves as light, 60 mW is Joule heat in the 6 Ω series resistance and 70 mW heats the active region; 130 mW must reach the heat sink. (b) Room-temperature thermal conductivities of the materials in and around a laser on silicon (typical handbook values; alloys, films and filled epoxies vary). The two bottlenecks, the quaternary active region and the buried oxide, are in red. Drawn by <code>figsrc/ch29_figs.py</code>.</figcaption>
</figure>

A one-dimensional estimate shows the scale of the problem. A layer of thickness $$t$$ and thermal conductivity $$k$$ (not Boltzmann's constant here) under an area $$A$$ has a thermal resistance $$R = t/(kA)$$. If the heat crossed the 2 µm BOX only under the 3 µm wide, 500 µm long mesa, the BOX alone would contribute $$2\times10^{-6}/(1.4 \times 3\times10^{-6} \times 5\times10^{-4}) = 950$$ K/W. The heat does better than this because it spreads sideways before it crosses the BOX, and how far it spreads depends on what lies over the oxide. A conducting sheet over an insulating layer carries heat sideways for a characteristic distance:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Spreading length</div>

$$L_s = \sqrt{\frac{k_s\,t_s\,t_b}{k_b}}$$

</div>

where $$k_s$$ and $$t_s$$ belong to the sheet and $$k_b$$ and $$t_b$$ to the barrier beneath it, the same balance between lateral and vertical conduction that sets the length of a cooling fin. The 110 nm n-InP layer over 2.5 µm of oxide spreads the heat by $$L_s = 3.7$$ µm. A 500 nm silicon layer over the 2 µm BOX spreads it by 10.3 µm. Taking the heated width as the mesa plus $$2L_s$$, the BOX contributes about 350 K/W under the n-InP layer alone, and 120 K/W if silicon is left under the laser. The two-dimensional model of Section 30.4 confirms both.

## <span class="secnum">30.2</span>Lumped models and measuring Z<sub>th</sub>

The simplest thermal model is a single resistance, the **thermal impedance** $$Z_\mathrm{th}$$, in kelvin per watt, between the active region and the heat sink: $$\Delta T = Z_\mathrm{th}P_\mathrm{diss}$$. Heat flow behaves like current and temperature like voltage, so resistances in series add and those in parallel combine like resistors, as for the heaters of [Chapter 19]({% link chapters/19_thermal.md %}). A package is a chain of them: from the active region through the chip, the die attach, the submount, the package and the heat sink to the air or a cooled plate. The single number hides two things that the later sections add back: time, because every layer also stores heat (Section 30.3), and space, because the temperature differs from place to place (Section 30.4).

No thermometer fits inside a laser, so its thermal impedance is measured with the laser itself. The **wavelength method** uses the lasing wavelength, or one Fabry–Pérot mode, as the thermometer {% include cite.html keys="paoli1975" %}. First the laser is driven with short current pulses at a low duty cycle, so that it hardly heats, and the heat-sink temperature is stepped: the shift gives $$\mathrm{d}\lambda/\mathrm{d}T$$. Then it is driven continuously at several currents: the shift against dissipated power gives $$\mathrm{d}\lambda/\mathrm{d}P_\mathrm{diss}$$. Their ratio is the thermal impedance ([Figure 30.2](#fig-30-2)):

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Thermal impedance from the wavelength</div>

$$Z_\mathrm{th} = \frac{\mathrm{d}\lambda/\mathrm{d}P_\mathrm{diss}}{\mathrm{d}\lambda/\mathrm{d}T}$$

</div>

The pulses must be short compared with the laser's thermal time constants. The model of Section 30.3 says that after 100 ns the active region has reached only 4–9 % of its continuous temperature rise, but after 500 ns already 15–26 %, so pulses of about 100 ns are the right scale. The **voltage method** uses the junction instead: at a small, fixed sense current the forward voltage falls by a few millivolts per kelvin. Switching from the heating current to the sense current and reading the voltage within microseconds gives the temperature, and recording it as the laser cools gives the transient of Section 30.3. Either way, the dissipated power must exclude the light that leaves. Using $$IV$$ instead of $$IV - P_\mathrm{out}$$ underestimates $$Z_\mathrm{th}$$ by the fraction of power emitted.

<figure id="fig-30-2">
  <img src="{{ '/assets/figs/ch29_lumped.svg' | relative_url }}" style="width:600px" alt="Left: two thermal circuits, each driven by a heat source P at the junction node T j. The Foster network is three parallel resistor-capacitor cells in series from the junction to the heat sink. The Cauer network is a ladder of four series resistors with a capacitor from each node to the heat-sink reference. Right: lasing wavelength against dissipated power from 0 to 200 milliwatts, three parallel straight lines for heat sinks at 20, 40 and 60 degrees Celsius starting at 1310, 1312 and 1314 nanometres; the pulsed spacing is marked 0.10 nanometres per kelvin, the continuous slope 8.76 nanometres per watt, and the thermal impedance is their ratio, 88 kelvin per watt.">
  <figcaption><span class="capnum">Figure 30.2.</span> <strong>Lumped thermal models and how to measure them.</strong> (a) Two equivalent networks for the heat path. A Foster network, RC cells in series, is the convenient form for fitting a measured transient, but its inner nodes have no physical meaning. A Cauer network, a resistor ladder with each node's heat capacity to the reference, follows the layers of the structure from the active region to the heat sink. (b) The wavelength method: the lasing line against dissipated power at three heat-sink temperatures, for a laser with the 88 K/W of the shunted stack of Section 30.4 and a line that moves by 0.10 nm/K. Short pulses (open circles, no self-heating) give the 2 nm spacing per 20 K; the continuous slope, 8.76 nm/W, divided by 0.10 nm/K gives \(Z_\mathrm{th}\) = 88 K/W. Illustrative lines, not measurements. Drawn by <code>figsrc/ch29_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 30.1 · A thermal impedance from two wavelengths</div>

Pulsed measurements give $$\mathrm{d}\lambda/\mathrm{d}T = 0.10$$ nm/K. Driven continuously at 60 mA, the laser of Worked Example 28.1 needs 1.26 V and emits 10.0 mW, so it dissipates $$75.6 - 10.0 = 65.6$$ mW. At 140 mA it needs 1.74 V and emits 29.6 mW, and dissipates $$243.6 - 29.6 = 214.0$$ mW. Between the two, the line moves by 1.30 nm, so $$\mathrm{d}\lambda/\mathrm{d}P_\mathrm{diss} = 1.30/0.1484 = 8.76$$ nm/W and $$Z_\mathrm{th} = 8.76/0.10 = 87.6$$ K/W. The active region runs 5.7 K and 18.8 K above the heat sink at the two currents. Had the light been forgotten, the 168.0 mW change in $$IV$$ would have given 77.4 K/W, 12 % too low.

</div>

**From two points to a model.** Worked Example 30.1 needs only two currents. A measurement at several currents is worth more when the self-consistent model of Section 30.5 is fitted to it, because the model then gives the temperature at any current and heat-sink temperature. Three things decide whether the fitted $$Z_\mathrm{th}$$ means anything. First, fit the voltage too. Above threshold the junction voltage is clamped and the forward voltage rises linearly, $$V = V_j + R_sI$$, with $$V_j$$ near the photon energy in electronvolts {% include cite.html keys="barnes1976" %}. If the voltage enters the model in this form, the temperature rises alone fix only the products $$Z_\mathrm{th}V_j$$ and $$Z_\mathrm{th}R_s$$, so a fit to them trades the three against each other. Fitted at the same time to the measured $$V(I)$$, the voltage fixes $$V_j$$ and $$R_s$$, and the wavelength fixes $$Z_\mathrm{th}$$. The threshold and the slope efficiency, and how they change with temperature, come from light–current curves taken with pulses at two or three heat-sink temperatures. Second, $$\mathrm{d}\lambda/\mathrm{d}T$$ sets the scale. Every temperature rise, and $$Z_\mathrm{th}$$ itself, is proportional to its inverse, so a 10 % error in it, 0.097 against 0.107 nm/K say, is a 10 % error in $$Z_\mathrm{th}$$. Measure it over the heat-sink range the laser will see, and quote it with the result. Third, know where the zero of the shift is, the subject of the box below.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A shift measured from a warm reference</div>

The wavelength shift is read from a reference line. If that line is recorded with the laser running continuously above threshold, the laser is already warm, and the shift reports a difference, $$\Delta T(I) - \Delta T(I_\mathrm{ref})$$, not a rise. For the laser of Worked Example 30.1, a reference taken at 60 mA, where it already runs 5.7 K hot, reads the rise at 140 mA as 13.1 K instead of 18.8 K, 30 % low. A quadratic fitted to such readings gives itself away by going negative at zero current, here by about 5 K. The slope of Worked Example 30.1 does not suffer, because it uses only differences, but a shift read directly as a temperature does. Fit the model to the difference and report the true rise. Even a reference at threshold leaves out the rise there, 1.8 K for this laser and more for one with a high threshold, so say which zero was used: two reports of the same laser that differ only in this can disagree by that much.

</div>

The wavelength is a thermometer with limits. It reports the temperature of the active region averaged along the cavity, weighted by the mode. When the heat is uniform along the cavity and the chip ends flush with the edge of its submount, the output facet runs close to that average. A submount that extends beyond the facet cools the ends, and a chip that overhangs its submount heats them. Heating at the facet itself, from surface recombination and absorption there, the start of catastrophic optical damage ([Section 31.1]({% link chapters/31_reliability.md %}#311how-lasers-fail)), is confined to a few micrometres and hardly moves the line. Neither the wavelength nor the models of this chapter see it.

## <span class="secnum">30.3</span>Thermal transients

Every layer stores heat as well as conducting it, with a heat capacity $$\rho c V$$ per unit of temperature. When the current is switched on, the active region heats first and the substrate last, and the temperature follows a sum of exponentials. In the **Foster** form,

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Transient thermal impedance (Foster form)</div>

$$Z_\mathrm{th}(t) = \sum_i R_i\left(1 - e^{-t/\tau_i}\right), \qquad Z_\mathrm{th}(f) = \sum_i \frac{R_i}{1 + \mathrm{j}2\pi f\tau_i}$$

</div>

with $$\sum_i R_i$$ the steady thermal impedance. A Foster network is easy to fit to a measured heating curve and easy to put into a circuit simulator, but its RC cells do not correspond to layers. The **Cauer** ladder of [Figure 30.2](#fig-30-2)a does, and the two can be converted into each other. Transforming a measured transient into a Cauer ladder gives a **structure function**, cumulative heat capacity against cumulative thermal resistance along the heat path. A void in a die attach, for instance, shows up as extra resistance at the depth of the attach {% include cite.html keys="szekely1988" %}.

The time constant of a layer is roughly its thickness squared over its thermal diffusivity $$D = k/(\rho c)$$. For the 2 µm BOX, $$D = 8.5\times10^{-7}$$ m²/s and $$t^2/D = 4.7$$ µs; for a 100 µm silicon substrate, $$D = 9.1\times10^{-5}$$ m²/s and $$t^2/D = 110$$ µs. The 2D model of Section 30.4, run in time, agrees ([Figure 30.3](#fig-30-3)). On the plain BOX, half the final rise is reached after 2.8 µs and 90 % after 12.7 µs. Two Foster terms, of 3.2 µs (201 K/W) and 10 µs (157 K/W), carry nearly all of it: that is the time to cross the oxide. With silicon under the laser the response is faster, half at 1.6 µs and 90 % at 9.4 µs. In frequency, the heating cannot follow modulation above a few tens of kilohertz: the thermal impedance falls to $$1/\sqrt{2}$$ of its steady value at 26 kHz and 43 kHz.

This matters wherever the drive changes. A directly modulated laser's wavelength follows its temperature at low frequencies, red-shifting as it heats, while above a few megahertz the carrier density's blue shift dominates, so its frequency-modulation response changes sign in between. Long runs of identical bits heat it, which is one reason line codes keep the data balanced. Pulsed lasers whose pulses are much shorter than the thermal time constants run far cooler than their average power suggests. And any loop that controls temperature must respect these time constants, as the ring locks of [Section 19.5]({% link chapters/19_thermal.md %}#195crosstalk-and-stabilisation) do.

<figure id="fig-30-3">
  <img src="{{ '/assets/figs/ch29_transient.svg' | relative_url }}" style="width:600px" alt="Left: thermal impedance against time on a logarithmic axis from 1 nanosecond to 40 milliseconds for the silicon strip on a 2 micrometre BOX, rising to 390 kelvin per watt, half at 2.8 microseconds, and the silicon slab on the same BOX, rising to 170 kelvin per watt, half at 1.6 microseconds; dashed Foster fits lie on both curves. Right: magnitude of the thermal impedance against modulation frequency from 10 hertz to 100 megahertz on log-log axes; both curves are flat at low frequency and roll off, with marked corners at 26 kilohertz for the strip and 43 kilohertz for the slab.">
  <figcaption><span class="capnum">Figure 30.3.</span> <strong>How fast a laser on silicon heats.</strong> (a) Thermal impedance against time after a step of heat, from the 2D model of Section 30.4 (implicit time steps), for the silicon strip and the silicon slab on a 2 µm BOX; dashed lines are Foster fits with time constants spaced by \(\sqrt{10}\). Half the final rise comes after 2.8 µs and 1.6 µs (dots); the BOX's diffusion time, about 5 µs, sets the scale. (b) The magnitude of the thermal impedance against the frequency of a sinusoidal heat load, from the Foster fits: modulation faster than the corners at 26 kHz and 43 kHz (dots) hardly changes the temperature. Drawn by <code>figsrc/ch29_figs.py</code> from <code>figsrc/ch29_thermal.json</code>.</figcaption>
</figure>

## <span class="secnum">30.4</span>The heat equation in the laser

To see where the heat goes, solve for the temperature everywhere. In steady state the temperature rise $$T$$ obeys

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Heat equation</div>

$$\nabla\cdot\left(k\,\nabla T\right) + q = 0, \qquad \rho c\,\frac{\partial T}{\partial t} = \nabla\cdot\left(k\,\nabla T\right) + q$$

</div>

with $$q$$ the heat generated per unit volume, and the second form for transients. The model behind this chapter's figures (<code>figsrc/ch29_thermal.py</code>, NumPy and SciPy) solves it in two dimensions on the cross-section of the laser of Table 28.1 ([Section 28.3]({% link chapters/28_lasersonsi.md %})). It uses finite volumes on a grid that is fine in the laser and coarse far away, with the conductance between cells taken as a harmonic mean {% include cite.html keys="patankar1980" %}, so that the hundredfold jump from silicon to oxide is handled correctly. The bottom of a 100 µm silicon substrate is held at the heat-sink temperature; the top and sides are insulated. Insulated sides 100 µm from the laser make it one of an array of lasers at a 200 µm pitch. The 70 mW is spread through the MQW region and the 60 mW through the p-InP mesa, per unit length, so a 500 µm laser's thermal impedance is the per-length value divided by its length.

Five stacks, all with the same laser on top, show what the layers below it do ([Table 30.1](#tab-30-1), Figures [30.4](#fig-30-4) and [30.5](#fig-30-5)a):

**Table 30.1. The laser of Table 28.1 dissipating 130 mW over 500 µm on five stacks (2D heat model).** The temperature rise is the average over the MQW region, above the heat sink at the bottom of a 100 µm substrate. "Slab" leaves the 500 nm silicon layer under the whole laser; the shunts are 2 µm wide copper plugs through the BOX under each n contact.
{: .tabcaption #tab-30-1 }

| Stack | MQW rise | Hottest point | Z′ (K·mm/W) | Z<sub>th</sub>, 500 µm |
|:--|--:|--:|--:|--:|
| Si strip, 2 µm BOX (Table 28.1) | 50.8 K | 53.1 K | 195 | 390 K/W |
| Si slab, 2 µm BOX | 22.1 K | 24.4 K | 85.0 | 170 K/W |
| Si slab + copper shunts, 2 µm BOX | 11.4 K | 13.7 K | 43.8 | 88 K/W |
| Si slab + shunts, 1 µm BOX | 11.1 K | 13.4 K | 42.6 | 85 K/W |
| the same laser on an InP substrate | 9.0 K | 11.3 K | 34.6 | 69 K/W |

The stack of Table 28.1 is the worst. Its 500 nm silicon strip, with oxide on either side, leaves nothing over the BOX to spread the heat except the thin n-InP layer, and the laser runs 51 K hot: a thermal impedance of 390 K/W, almost five times the 80 K/W that Worked Example 28.1 assumed. As Section 30.1 estimated, most of that is the BOX under a footprint only about 10 µm wide. Leaving the silicon layer under the laser, as a rib waveguide or a planarised silicon layer does, spreads the heat over about 20 µm and halves the impedance to 170 K/W. Copper shunts through the BOX under the n contacts halve it again, to 88 K/W, close to Worked Example 28.1's value. Measured devices show the same effect: in one bonded laser, polysilicon shunts lowered the thermal impedance from 41.5 to 33.5 K/W {% include cite.html keys="sysak2011" %}.

Thinning the BOX to 1 µm then gains almost nothing (85 K/W). Once the shunts carry the heat, the oxide is no longer the bottleneck: what remains is the laser's own layers and the substrate, which the laser on InP also has (69 K/W). The general lesson of thermal design is the same as for any resistance network: find the largest resistance in the path and remove it, and then the next one dominates.

<figure id="fig-30-4">
  <img src="{{ '/assets/figs/ch29_maps.svg' | relative_url }}" style="width:600px" alt="Four temperature maps of the laser cross-section, 24 micrometres wide and 7.2 tall, on one colour scale from 0 to 55 kelvin, with the layers outlined and contours labelled in kelvin. a, the silicon strip on a 2 micrometre BOX: the mesa is dark red, about 50 kelvin, and the heat is trapped above the BOX. b, silicon layer under the laser: about 22 kelvin, the heat spreads sideways in the silicon before crossing the BOX. c, slab plus copper shunts through the BOX under each n contact: about 11 kelvin, the contours bend down into the shunts. d, the same laser on InP: about 9 kelvin, the heat flows straight into the substrate.">
  <figcaption><span class="capnum">Figure 30.4.</span> <strong>Where the heat goes.</strong> Temperature rise in the cross-section of the laser of Table 28.1, dissipating 130 mW over 500 µm, on one colour scale (contours in kelvin; layer outlines from the model, to scale). (a) On a 500 nm silicon strip with oxide around it: the heat stays in the III–V and crosses the BOX under a narrow footprint, so the MQW region runs 50.8 K hot. (b) With the silicon layer left under the laser, the heat spreads sideways in the silicon before crossing the BOX: 22.1 K. (c) Adding copper shunts through the BOX under the n contacts gives it a direct path to the substrate: 11.4 K. (d) The same laser on its own InP substrate: 9.0 K. Illustrative: no interface resistances, no spreading at the laser's ends, temperature-independent conductivities. Drawn by <code>figsrc/ch29_figs.py</code> from <code>figsrc/ch29_thermal.json</code>.</figcaption>
</figure>

The model leaves out effects that pull in both directions. Heat also spreads beyond the ends of a real laser, which lowers its thermal impedance, more for short lasers than long ones. Every bonded interface and metal contact adds a thermal boundary resistance, which raises it. And silicon and InP conduct worse as they warm, so the hottest regions conduct worst, a positive feedback that matters at high power. A 3D finite-element model with temperature-dependent properties, calibrated against a measured thermal impedance, is the usual next step. The design moves are the ones the table ranks: keep silicon under and around the laser, sink the heat through the BOX with metal or polysilicon shunts close to the mesa, spread it with thick metal on top that connects to the substrate, and mount the chip on a good heat sink.

<figure id="fig-30-5">
  <img src="{{ '/assets/figs/ch29_cases.svg' | relative_url }}" style="width:600px" alt="Left: bar chart of the thermal impedance of a 500 micrometre laser on five stacks: silicon strip on 2 micrometre BOX 390 kelvin per watt and plus 51 kelvin, silicon slab 170 and plus 22, slab plus copper shunts 88 and plus 11, shunts on 1 micrometre BOX 85 and plus 11, InP substrate 69 and plus 9; a dashed line marks the 80 kelvin per watt assumed in Worked Example 28.1. Right: temperature rise at the height of the silicon layer against distance from the laser's centre, 0 to 100 micrometres, for four stacks; the strip curve starts off scale and falls steeply, the slab curve starts at 17 kelvin and falls through about 4 kelvin at 20 micrometres, the two shunted curves start near 6.5 kelvin and fall to about 1.5 kelvin at 20 micrometres; a shaded band marks a ring 20 micrometres away; a right axis converts to ring detuning at 75 picometres per kelvin.">
  <figcaption><span class="capnum">Figure 30.5.</span> <strong>Five stacks and the heat around the laser.</strong> (a) Thermal impedance of a 500 µm laser and the MQW temperature rise at 130 mW, from Table 30.1; the dashed line is the 80 K/W of Worked Example 28.1. (b) Temperature rise at the height of the silicon layer (250 nm above the BOX) against distance from the laser's centre, with the drift of a silicon ring at 75 pm/K (1550 nm; a 1310 nm ring drifts by 63 pm/K) on the right axis; the band marks the ring of Worked Example 30.2. 2D model: a finite laser heats distant neighbours less. Drawn by <code>figsrc/ch29_figs.py</code> from <code>figsrc/ch29_thermal.json</code>.</figcaption>
</figure>

**The field at any current.** The model prescribes the heat rather than solving for the current that makes it: the active-region heat, $$IV_j - P_\mathrm{out}$$, spread through the active layer under the ridge, and the Joule heat, $$I^2R_s$$, through the p-cladding, both uniform along the cavity, as in the classic analysis of stripe lasers {% include cite.html keys="joyce1975,piprek2003" %}. For temperatures that is enough: the path of the current changes the shape of the heat a little, not its total. And because the heat equation is linear while the conductivities stay fixed, the field at any current is the sum of two unit solutions, $$\hat T_\mathrm{a}$$ and $$\hat T_\mathrm{J}$$, the fields for 1 W of each source:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Superposing unit solutions</div>

$$T(\mathbf r) = T_\mathrm{sink} + P_\mathrm{a}\,\hat T_\mathrm{a}(\mathbf r) + P_\mathrm{J}\,\hat T_\mathrm{J}(\mathbf r)$$

</div>

with $$P_\mathrm{a}$$ the active-region heat and $$P_\mathrm{J}$$ the Joule heat. A whole current sweep costs two heat solves, and the self-consistent loop of Section 30.5 can run on the two unit fields without solving again. The superposition holds only as far as the conductivities stay fixed. Silicon, GaAs and InP conduct about 4–5 % less for every 10 K near room temperature {% include cite.html keys="glassbrenner1964" %}, so at large rises it reads slightly low.

**The chip and its mount.** A model of the chip on its submount gives only the chip's share of the thermal impedance. A measured impedance also includes the rest of the path: the die attach, the joints from submount to carrier and from carrier to cooler, and the distance from the heat sink to wherever its temperature sensor sits {% include cite.html keys="joyce1975" %}. Rather than guess each of these, lump them. Put one equivalent layer under the submount and set its conductance so that the model reproduces the measured $$Z_\mathrm{th}$$. The temperatures inside the chip, at the facet included, then come from the model rather than from a guess, and calibrating at the operating point also absorbs most of the conductivities' fall with temperature. A 2D cross-section such as this one is right for trends and for comparing stacks. For absolute numbers it reads high, because it leaves out the spreading along the cavity and past the chip's ends noted above; a 3D model, or a correction factor taken from one 3D run, gives the chip's share. When the calibrated mount layer carries a large part of the rise, a better attach or cooler interface gains more than a better chip.

**A checklist for a laser's thermal model.**

1. Measure $$\mathrm{d}\lambda/\mathrm{d}T$$ with pulses, over the heat-sink range the laser will see, and quote it.
2. Record which current is the zero of the wavelength shift, and correct the readings to absolute rises.
3. Fit $$Z_\mathrm{th}$$, $$R_s$$ and $$V_j$$ together to the rises and the measured voltage, with the output power and its temperature dependence from pulsed light–current curves.
4. Compare with a model of the chip on its submount, and lump the difference into an equivalent mount layer.
5. Report the true rise at the operating and the maximum current, the temperature at the emission point, and the shares of $$Z_\mathrm{th}$$ in the chip and in the mount.

## <span class="secnum">30.5</span>Light, voltage and temperature together

The heat depends on the light, and the light on the heat: a hotter laser has a higher threshold and a lower efficiency, so it emits less and dissipates more. The operating point is the self-consistent solution of

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Self-consistent operating point</div>

$$T = T_\mathrm{sink} + Z_\mathrm{th}\left[IV(I, T) - P_\mathrm{out}(I, T)\right], \qquad P_\mathrm{out} = \eta(T)\left[I - I_\mathrm{th}(T)\right]$$

</div>

with $$\eta$$ the slope efficiency, found by iterating: guess the temperature, compute the threshold, efficiency and voltage, then the output and the dissipated power, then a new temperature, and repeat with some damping until nothing changes. With a temperature map instead of a single impedance, each iteration is a heat solve. With a Foster network the same loop runs in time, which is how circuit simulators treat self-heating transistors. The loop’s gain, how many kelvin one extra kelvin returns, is $$Z_\mathrm{th}\,\eta\,I_\mathrm{th}(T)/T_0$$ in this model. For the lasers of [Figure 30.6](#fig-30-6) it stays below 0.3 at every current, so the iteration converges even beyond the roll-over: the roll-over is where the output peaks, not where the solution fails. Only a gain of 1 or more, thermal runaway, would leave the laser no stable operating point.

[Figure 30.6](#fig-30-6) applies the model of Figure 28.6, in which the threshold rises as $$e^{\Delta T/T_0}$$ with $$T_0 = 60$$ K, to the impedances of Table 30.1. At 100 mA the laser on InP emits 20.1 mW and runs 9.0 K hot. The laser on silicon with shunts through the 1 µm BOX (85 K/W) is almost as good, at 19.9 mW and 11.1 K. On the slab it gives 18.6 mW at 22.3 K. On the strip it gives 13.5 mW at 53.3 K, and it rolls over at only 14.6 mW near 120 mA. The slab laser peaks at 40.0 mW near 245 mA, while the shunted ones are still rising at 400 mA. The model lets temperature act only through the threshold. Real lasers also lose slope efficiency as carriers leak over their barriers when hot, so they roll over sooner. A second characteristic temperature, $$T_1$$, often describes that loss, $$\eta(T) = \eta_0\,e^{-\Delta T/T_1}$$. With an illustrative $$T_1$$ of 200 K, the slab laser peaks at 26.1 mW near 204 mA instead of 40.0 mW near 245 mA, and the strip laser gives 10.0 mW at 100 mA, about its peak, instead of 13.5 mW. The heat also moves the wavelength: at 0.10 nm/K, the strip laser's line sits 5.3 nm away from where it would be unheated, the shunted laser's 1.1 nm.

<figure id="fig-30-6">
  <img src="{{ '/assets/figs/ch29_livt.svg' | relative_url }}" style="width:600px" alt="Left: output power against current from 0 to 400 milliamps for four thermal impedances. InP substrate, 69 kelvin per watt, and shunts on a 1 micrometre BOX, 85 kelvin per watt, rise almost together to 83 and 74 milliwatts. Silicon slab, 170 kelvin per watt, peaks at 40 milliwatts near 245 milliamps and falls to zero at 340. Silicon strip, 390 kelvin per watt, peaks at 15 milliwatts near 120 milliamps and falls to zero at 170. Dots mark 100 milliamps. Right: active-region temperature rise against current for the same four, curving upwards; at 100 milliamps 9, 11, 22 and 53 kelvin.">
  <figcaption><span class="capnum">Figure 30.6.</span> <strong>Self-consistent light, voltage and temperature.</strong> (a) Output power and (b) active-region temperature rise against current, from the self-heating model of Figure 28.6 (threshold 20 mA without heating, \(T_0\) = 60 K, V = 0.9 V + 6 Ω × I, slope efficiency 0.26 W/A) with the thermal impedances of Table 30.1. Dots mark 100 mA: 20.1, 19.9, 18.6 and 13.5 mW, at 9.0, 11.1, 22.3 and 53.3 K. The laser on the plain strip rolls over at 14.6 mW near 120 mA. Diode parameters illustrative. Drawn by <code>figsrc/ch29_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">T<sub>0</sub> measured with continuous current</div>

The $$T_0$$ of 60 K in this model belongs to the gain medium: it describes how the threshold rises with the active region's own temperature, which equals the heat sink's only when the laser is driven with short pulses. Measured with continuous current, each threshold also carries the laser's self-heating, which grows as the threshold does. Take the model's 20 mA as the pulsed threshold at a 20 °C heat sink. For the strip laser (390 K/W), CW thresholds of 23.4 mA at 20 °C and 47.6 mA at 50 °C give an apparent $$T_0$$ of 42 K, and at 80 °C it does not lase at all; with shunts (88 K/W) the same measurement gives 57 K. Read as a property of the epitaxy, 42 K blames the gain medium for the heat path's fault. Put into the self-consistent model, it counts the self-heating twice: the strip laser would give 6.5 mW at 100 mA instead of 13.5 mW, and roll over at 7.5 mW near 84 mA instead of 14.6 mW near 120 mA. Measure $$T_0$$ with pulses, as for the wavelength calibration of Section 30.2, or fit it together with $$Z_\mathrm{th}$$.

</div>

The heat does not stay in the laser. [Figure 30.5](#fig-30-5)b plots the temperature rise at the height of the silicon layer against distance. A ring resonator nearby drifts with it, at 75 pm/K at 1550 nm and 63 pm/K at 1310 nm ([Chapter 19]({% link chapters/19_thermal.md %})). With silicon under the laser, the silicon layer is 8.5 K warmer 10 µm from the laser's centre, 4.1 K at 20 µm and 0.83 K at 50 µm. Shunts, by sinking the heat close to the laser, cut these to 2.1, 1.5 and 0.70 K. The floor of about 0.5 K far from the laser is the substrate warming under the whole array. The 2D model overstates the crosstalk at a distance, because in three dimensions the heat spreads in more directions and the temperature falls faster.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 30.2 · A ring next to a laser</div>

A ring filter sits 20 µm from the laser on the silicon slab, which runs at 100 mA. The silicon there is 4.05 K warmer than it would be with the laser off, and a silicon ring at 1310 nm drifts by about 63 pm/K (Chapter 19's 74 pm/K at 1550 nm, scaled by $$\lambda/n_g$$ with $$n_g = 4.16$$), so it moves by $$4.05 \times 0.063 = 0.26$$ nm. With a loaded Q of 10,000 its linewidth is 0.13 nm, so the drift is two linewidths. Its heater, at about 0.23 nm/mW at this wavelength ([Section 19.5]({% link chapters/19_thermal.md %}#195crosstalk-and-stabilisation)), could correct it with 1.1 mW. But a heater only heats: if the laser were turned down, the ring would cool, and it could only be brought back if it had been designed to sit blue of its channel. The lock loop must also follow every change in the laser's drive, within the microseconds of Section 30.3. With shunts the silicon at 20 µm is 1.47 K warmer, and the drift falls to 0.09 nm, less than a linewidth.

</div>

## <span class="secnum">30.6</span>Stress from heat

Materials expand as they warm, each at its own rate ([Figure 30.7](#fig-30-7)a). Free expansion does no harm, but layers bonded together cannot expand freely, and the mismatch becomes strain and stress. For a thin layer on a much thicker substrate, cooled by $$\Delta T$$ after it was joined,

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Thermal mismatch strain and stress</div>

$$\varepsilon = \left(\alpha_\mathrm{sub} - \alpha_\mathrm{film}\right)\Delta T, \qquad \sigma = \frac{E}{1-\nu}\,\varepsilon$$

</div>

with $$\varepsilon$$ the strain (not a permittivity), $$\alpha$$ the linear expansion coefficients (not a loss) and $$E$$ and $$\nu$$ the film's Young's modulus and Poisson ratio. With the sign used here, positive strain is compression. The stress is locked in at the temperature where the joint froze: 280 °C for gold–tin solder, the anneal temperature for a bond, the growth temperature for epitaxy. [Figure 30.7](#fig-30-7)b shows the strain left at room temperature. An InP die soldered to copper is compressed by 0.32 %; with $$E = 61$$ GPa and $$\nu = 0.36$$ for InP, that is about 300 MPa. That is enough to shift the gain spectrum, change the polarisation of the light and drive dislocations, which is why lasers are mounted on aluminium nitride, whose expansion nearly matches InP's, or on copper–tungsten. Bonded InP on silicon annealed at 300 °C is left 0.055 % in tension, which is harmless. GaAs grown on silicon at about 600 °C is left 0.18 % in tension, enough to move dislocations as the wafer cools, one reason grown lasers on silicon need dislocation filters {% include cite.html keys="selvidge2020" %}.

<figure id="fig-30-7">
  <img src="{{ '/assets/figs/ch29_stress.svg' | relative_url }}" style="width:600px" alt="Left: horizontal bars of thermal expansion coefficient on a logarithmic axis: unfilled epoxy 55, copper 17, gold-tin solder 16, gold 14.2, GaAs 5.7, InP 4.6, aluminium nitride 4.5, silicon 2.6 and fused silica 0.55 parts per million per kelvin; the four above 10 are highlighted. Right: strain in the III-V at 25 degrees Celsius against the joining or growth temperature from 25 to 650 degrees: an InP die on copper rises steeply into compression, reaching 0.32 percent at the gold-tin temperature of 280 degrees; an InP die on aluminium nitride stays at zero; InP bonded on silicon and GaAs grown on silicon go slightly into tension, the GaAs to about minus 0.18 percent at 600 degrees.">
  <figcaption><span class="capnum">Figure 30.7.</span> <strong>Expansion mismatch.</strong> (a) Room-temperature linear expansion coefficients (typical handbook values; epoxies vary widely with filler and are far higher above their glass transition). (b) Strain left in a thin III–V layer or die at 25 °C after it was joined to, or grown on, a much thicker substrate at the temperature on the horizontal axis, \((\alpha_\mathrm{sub} - \alpha_\mathrm{film})\Delta T\); positive is compressive. Thick dies relax part of it by bending the substrate, and solders by creeping. Drawn by <code>figsrc/ch29_figs.py</code>.</figcaption>
</figure>

Two plates of similar thickness bend instead, like the bimetal strip of a thermostat. Timoshenko's analysis gives the curvature $$\kappa$$ (in m⁻¹; not the coupling coefficient $$\kappa$$ of Chapters 9, 11 and 14) of two bonded layers of thickness $$t_1$$ and $$t_2$$, with $$m = t_1/t_2$$, $$n = E_1/E_2$$ and $$h = t_1 + t_2$$ {% include cite.html keys="timoshenko1925" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Bimetal curvature</div>

$$\kappa = \frac{6\,\Delta\alpha\,\Delta T\,(1+m)^2}{h\left[3(1+m)^2 + (1+mn)\left(m^2 + \dfrac{1}{mn}\right)\right]}, \qquad \delta = \frac{\kappa L^2}{8}$$

</div>

where $$\delta$$ is the bow over a length $$L$$. A 5 mm silicon chip, 725 µm thick, soldered at 280 °C to a 1 mm copper heat spreader ($$\Delta\alpha = 14.4$$ ppm/K, $$E = 130$$ and 120 GPa) curves with $$\kappa = 3.1$$ m⁻¹ at room temperature and bows by 9.8 µm across its length. On 635 µm of aluminium nitride it bows by 1.6 µm, and on 1 mm of copper–tungsten by 2.4 µm. A bow of micrometres tilts edge couplers and pulls fibre arrays out of alignment, and it changes with temperature during operation. The solder creeps over time and relaxes some of it ([Chapter 31]({% link chapters/31_reliability.md %})).

Stress also changes the refractive index directly, through the **photoelastic effect**: the index change is the stress times a stress-optic coefficient, of order $$10^{-12}$$ per pascal for glasses {% include cite.html keys="doyle2012" %}. A stress of 100 MPa therefore changes the index by about $$10^{-4}$$, the same as half a kelvin of thermo-optic change in silicon. Because the stress usually differs along and across a waveguide, it also makes the guide birefringent. Packaging stress therefore shifts rings and splits polarisations, and a complete model carries the stress into the optics as well as the displacements. Each temperature cycle repeats the stress, and the joints fatigue, the subject of [Section 31.9]({% link chapters/31_reliability.md %}#319package-and-assembly-reliability).

## <span class="secnum">30.7</span>STOP analysis

A **STOP analysis** chains the models of this chapter to predict an optical system's performance under thermal load {% include cite.html keys="doyle2012" %}. It grew up in the optomechanics of telescopes and cameras, where a few micrometres of thermal distortion can blur an image. The same method serves photonic packages, where they decouple a laser from its fibre. [Figure 30.8](#fig-30-8)a shows the chain. The **loads**, drive currents and ambient or case temperatures, feed a **thermal model**, which returns the temperature everywhere. The temperatures load a **structural model**, usually on the same mesh, which returns displacements and stresses. Those feed an **optical model**, which turns them into misalignments, deformed surfaces, index changes and wavelength shifts, and from these into **performance**: coupling loss, wavelength error, link margin. Some effects skip a step: temperature changes the index and the gain peak directly. Some loop back: absorbed light and a changed drive current are heat. When the loop matters the models are iterated, as in Section 30.5.

For a laser coupled to a fibre or an edge coupler, the optical model is often a single overlap. Two equal Gaussian modes of radius $$w$$ offset by $$d$$ couple with an efficiency $$\eta = e^{-d^2/w^2}$$ (a coupling efficiency, not the slope efficiency of Section 30.5) ([Section 3.5]({% link chapters/03_gaussian.md %}#35mode-overlap-and-coupling-efficiency)), which costs 1 dB at $$d = 0.48\,w$$: 0.72 µm for modes of 1.5 µm radius. The analysis then needs the **sensitivities**, how much each input moves the output, and a **tolerance budget** that combines them. Deterministic contributions, such as the displacement at the hottest case temperature, add linearly. Independent random ones, such as alignment scatter, add in quadrature (root-sum-square). When the relations are nonlinear or the distributions skewed, a Monte Carlo analysis draws them together ([Lab 18]({% link labs/lab18_stop.md %})).

<figure id="fig-30-8">
  <img src="{{ '/assets/figs/ch29_stop.svg' | relative_url }}" style="width:600px" alt="Top: block diagram of a STOP analysis: Loads (drive current, ambient, case temperature) feed a Thermal model (temperature field, Sections 30.2 to 30.5), which feeds a Structural model (displacements and stresses, Section 30.6), which feeds an Optical model (misalignment, index change, wavelength shift, then coupling and wavelength). A teal line from the thermal to the optical model notes that dn/dT and the gain peak act on the optics directly; a dashed orange line back from the optical to the thermal model notes that absorbed light and changed drive feed back as heat. Bottom left: side view, heights to scale with thermal displacements exaggerated 120 times, of an InP laser on an aluminium nitride submount and a lensed fibre on a tall epoxy column on a common base; at plus 60 kelvin the fibre core has risen 0.87 micrometres above the laser's beam, whose height a red dashed line carries across to the fibre. Bottom right: extra coupling loss against case temperature from minus 40 to 85 degrees Celsius for three attachments: a thick epoxy column, plus 14.5 nanometres per kelvin, a parabola reaching 1.7 decibels at minus 40 and 1.45 at 85; filled epoxy 100 micrometres thick, plus 1.9 nanometres per kelvin, and thin epoxy on a silicon pedestal, plus 0.2 nanometres per kelvin, both near zero.">
  <figcaption><span class="capnum">Figure 30.8.</span> <strong>STOP analysis of a laser-to-fibre joint.</strong> (a) The chain of models; the teal path is a direct thermo-optic effect, the dashed orange path a thermal feedback. (b) Worked Example 30.3: an InP laser (100 µm thick, on 5 µm of AuSn and 250 µm of AlN) and a lensed fibre held at the same height by a 292.5 µm epoxy column, aligned at 25 °C. At 85 °C the epoxy has lifted the fibre's core 0.87 µm above the laser's beam (heights to scale, displacements × 120). (c) The extra coupling loss against case temperature for modes of 1.5 µm radius, for three ways of holding the fibre at the same height. The relative vertical motion per kelvin is in the legend. Material values illustrative. Drawn by <code>figsrc/ch29_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 30.3 · A STOP budget for a laser and a fibre</div>

A laser and a lensed fibre stand on a common base, aligned at 25 °C, and the case may run from −40 to 85 °C ([Figure 30.8](#fig-30-8)b). **Thermal:** the whole assembly follows the case temperature, and the laser's own 11 K of self-heating is confined to its top few micrometres. **Structural:** each stack rises by the sum of thickness times expansion of its layers. The laser's active layer sits on 250 µm of AlN, 5 µm of AuSn and 100 µm of InP, and rises by $$250 \times 4.5 + 5 \times 16 + 100 \times 4.6 = 1665$$ ppm·µm, that is 1.67 nm/K. The fibre's core sits on 292.5 µm of epoxy and its own 62.5 µm radius of silica, and rises by 16.12 nm/K. **Optical:** the core therefore moves 14.46 nm/K relative to the beam: 0.87 µm at 85 °C and 0.94 µm at −40 °C. With $$w = 1.5$$ µm that costs $$4.34\,(d/w)^2 = 1.45$$ and 1.70 dB.

**Budget:** add the random terms, a 0.10 µm alignment residual and, for illustration, a scatter of 0.1 % of the epoxy's thickness in its cure shrinkage and 0.05 % in its drift over life. In quadrature they make 0.34 µm, and with the larger thermal motion, 0.94 µm at −40 °C, the worst case is 1.28 µm, or 3.2 dB. Replace the column with a 272.5 µm silicon pedestal and a 20 µm bond line: the relative motion falls to 0.18 nm/K (0.012 µm at −40 °C), the random terms to 0.10 µm, and the worst case to 0.11 µm, or 0.02 dB. The rules that follow are general: keep bond lines thin; build the two ends of an optical path from materials that expand alike, ideally the same material; and align near the middle of the operating range.

</div>

**Try it.** Drive the laser, change the case temperature and the attachment, and watch the stacks expand (exaggerated), the beam and the fibre separate, and the coupling and the laser's temperature follow.

{% include demos/stop.html %}

The same chain applies to every thermal question in a photonic package. Examples are a fibre array on a chip that bows (Section 30.6), a lens whose holder expands, rings that drift with a neighbouring laser (Section 30.5), and a grating coupler whose angle and wavelength both move. Open-source finite-element codes, such as Elmer for coupled thermal and structural problems, can run each step. The sensitivities and the budget are what turn their results into design decisions.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The thermal impedance is set by the layers under the laser. The stack of Table 28.1, a narrow silicon strip on 2 µm of oxide, gives 390 K/W in a 2D model and would run 51 K hot at 130 mW. Silicon left under the laser halves that, and shunts through the BOX halve it again, to about 88 K/W and 11 K, close to a laser on InP. Heat raises the threshold, cuts the output, moves the wavelength by about 0.1 nm/K and warms rings tens of micrometres away. In the package, the expansion of tall or soft joints can move a fibre by a micrometre over the case temperature range, while thin, matched joints hold it to a few nanometres. A STOP analysis puts these effects in one chain and one budget.

</div>

## In 3D

The heterogeneous laser of [Chapter 28]({% link chapters/28_lasersonsi.md %}), with the layers whose conductivities set its heat path. Hide the contacts and the passivation to follow the heat down from the MQW region through the thin n-InP layer and the bonding oxide into the narrow silicon strip, and look at the oxide that fills the space around the strip and the buried oxide under it, the layers this chapter keeps returning to. It is a generic concept, not a device from a PDK.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="hetero" %}
</div>

## Reading

{% include reflist.html keys="doyle2012,glassbrenner1964,adachi1983,paoli1975,barnes1976,szekely1988,patankar1980,sysak2011,joyce1975,piprek2003,timoshenko1925,selvidge2020,carroll2016" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- A laser's heat is its electrical power minus its light, $$P_\mathrm{diss} = I^2R_s + IV_j - P_\mathrm{out}$$: 130 mW of the 150 mW in Worked Example 28.1, split between the active region and the series resistance.
- The quaternary active region (about 4.4 W/m/K) and the buried oxide (1.4 W/m/K) are the bottlenecks. What lies over the BOX sets how far the heat spreads before crossing it: $$L_s = \sqrt{k_st_st_b/k_b}$$, 3.7 µm for the n-InP layer and 10.3 µm for a silicon layer.
- The thermal impedance is measured with the laser as its own thermometer: $$Z_\mathrm{th} = (\mathrm{d}\lambda/\mathrm{d}P_\mathrm{diss})/(\mathrm{d}\lambda/\mathrm{d}T)$$, with short pulses for the calibration and the light subtracted from the power. A shift read as a temperature counts from its reference line, which may already be warm; fit the voltage with it, and lump the mount into one calibrated layer.
- A laser on SOI heats in microseconds (half its rise in 1.6–2.8 µs, set by the BOX's diffusion time) and cannot follow heat modulated above a few tens of kilohertz. Foster networks fit the transient, Cauer networks and structure functions map it onto the layers.
- In a 2D model the laser of Table 28.1 has 390 K/W on a silicon strip, 170 K/W with silicon under it and 88 K/W with shunts through the BOX, against 69 K/W on InP.
- The light, voltage and temperature must be solved together. Heat raises the threshold, rolls the laser over, moves its line by about 0.1 nm/K and detunes rings tens of micrometres away.
- Expansion mismatch frozen in at a joint's temperature strains dies (0.32 % for InP on copper), bows chips (9.8 µm for a 5 mm chip on copper) and changes indices through the photoelastic effect.
- A STOP analysis chains thermal, structural and optical models into performance, with a tolerance budget that adds deterministic terms linearly and random ones in quadrature. Thin, matched joints keep a laser and its fibre aligned.

</div>

## Check yourself

{% include quiz.html %}
