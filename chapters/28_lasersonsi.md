---
title: "28. Lasers on Silicon"
parent: "Part VI · Lasers and Amplifiers"
nav_order: 28
permalink: /part-6/ch28/
chapter: 28
---

# <span class="chapnum">Chapter 28</span>Lasers on Silicon

Silicon cannot lase efficiently, so the light source is brought in: bonded, printed, flip-chipped or grown.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- compare off-chip, flip-chip, heterogeneous, micro-transfer-printed and monolithic lasers;
- explain how light moves between a III–V gain region and a silicon waveguide through supermodes and tapers;
- estimate self-heating and the thermal impedance of a laser on silicon-on-insulator;
- describe open laser-integration projects (the SiEPICfab Shuksan run, UBC ELEC 413);
- explain how directly modulated microring lasers combine source, modulator and WDM, and what limits them;
- explain why silicon circuits cannot isolate (Lorentz reciprocity), how magneto-optic, time-modulated and nonlinear devices try, and how transceivers manage without isolators.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

Which integration approach for which volume and performance?

</div>

## <span class="secnum">28.1</span>Why the light source is the hard part

Silicon's indirect gap rules it out as a laser material ([Chapter 23]({% link chapters/23_emission.md %})), so every silicon photonic transceiver gets its light from a III–V semiconductor ([Chapter 24]({% link chapters/24_gain.md %})). The source is often the costliest and least reliable part of the link. It is temperature-sensitive ([Chapter 25]({% link chapters/25_fp.md %})), sensitive to reflections ([Chapter 26]({% link chapters/26_dynamics.md %})), and made on small, expensive InP wafers. It is also where most of the link's power goes, once its wall-plug efficiency is counted ([Chapter 42]({% link chapters/42_links.md %})). How the III–V and the silicon are joined decides the cost, the coupling loss, the thermal behaviour and how many lasers fit on a chip ([Figure 28.1](#fig-28-1)) {% include cite.html keys="liang2010,zhou2015" %}.

<figure id="fig-28-1">
  <img src="{{ '/assets/figs/ch27_options.svg' | relative_url }}" style="width:600px" alt="Six small schematic side views of a silicon-on-insulator chip with a laser joined to it in different ways: a laser module feeding a fibre over a grating coupler; a laser die flip-chipped face down on solder into a recess, butt-coupled to the silicon waveguide; a VCSEL flip-chipped above a grating coupler, emitting downwards; bonded III-V layers on the silicon waveguide with a taper moving the light down; a printed III-V coupon with broken tethers on an adhesive layer; and a quantum-dot laser grown on a buffer in a pocket, butt-coupled to the waveguide. Red arrows show the light.">
  <figcaption><span class="capnum">Figure 28.1.</span> <strong>Six ways to bring the laser to the silicon.</strong> (a) An off-chip laser module feeding a grating coupler through a fibre. (b) A laser die flip-chipped face down into a recess, its active layer level with the silicon waveguide's edge coupler. (c) A VCSEL flip-chipped over a grating coupler. (d) Heterogeneous integration: III–V layers bonded on the silicon and processed there, with a taper moving the light down (Section 28.3). (e) Micro-transfer printing: a finished coupon, its tethers broken, printed onto an adhesive layer (Section 28.4). (f) Monolithic growth: a quantum-dot laser grown on a buffer in a pocket, butt-coupled to the waveguide (Section 28.5). Red: the light. Schematic side views, not to scale. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">28.2</span>External and flip-chip lasers

- **Off-chip sources.** A packaged laser, often in its own module, feeds the silicon chip through a fibre. It is simple, replaceable and keeps the heat away from the photonic chip, and it is the choice of many co-packaged-optics designs ([Chapter 18]({% link chapters/18_fiberarrays.md %})). The cost is fibre-coupling loss at both ends and the space for the module.
- **Flip-chip and butt coupling.** A finished laser die is placed face down on the silicon chip, aligned to an edge coupler, either passively against lithographic stops or actively ([Chapter 18]({% link chapters/18_fiberarrays.md %})). Micro-optical benches with lenses and an isolator are a variant. The laser can be tested before assembly, so only good dies are used.
- **Vertical-cavity lasers.** A VCSEL ([Section 25.8]({% link chapters/25_fp.md %}#258the-vertical-cavity-surface-emitting-laser)) emits from its surface, so it can be flip-chipped face down over a grating coupler ([Chapter 16]({% link chapters/16_gc.md %})) after being tested on its own wafer. The 850 nm VCSELs of multimode links are absorbed by silicon, though, so this needs long-wavelength VCSELs, which are harder to make, or silicon-nitride waveguides, which are transparent at 850 nm.

## <span class="secnum">28.3</span>Heterogeneous integration

In **heterogeneous** integration, unpatterned III–V material, epitaxial layers on an InP wafer or die, is bonded face down onto the processed silicon wafer, its substrate is removed, and the lasers are then defined lithographically, aligned to the silicon waveguides beneath {% include cite.html keys="komljenovic2016" %}. Bonding uses a thin oxide (molecular bonding) or a polymer such as BCB. Because the lasers are made after bonding, their alignment to the silicon is lithographic, and many lasers, amplifiers, modulators and detectors can be made at once on the full silicon wafer.

The light must move between the III–V gain region above and the silicon waveguide below. The two waveguides form one coupled structure, whose **supermodes** ([Chapter 9]({% link chapters/09_couplers.md %})) share the light according to how well matched the two guides are. Under the gain section, a narrow silicon waveguide leaves the fundamental supermode in the III–V, where it gets gain. Widening the silicon along a **taper** raises its effective index past the III–V's, and the fundamental supermode moves down into the silicon, adiabatically if the taper is long enough. The III–V mesa is then tapered to a tip and ends. The 3D model at the end of this chapter ([In 3D](#in-3d)) shows such a gain section and taper, with its contacts.

[Table 28.1](#tab-28-1) shows this for a generic stack computed with femwell (<code>figsrc/ch27_hybrid.py</code>): a 500 nm silicon strip under a 3 µm wide InP mesa with a 300 nm multiple-quantum-well region, bonded through 30 nm of oxide.

**Table 28.1. Fundamental supermode of a III–V-on-silicon waveguide against the silicon width (femwell, 1550 nm, TE).** Confinement is the fraction of the mode's energy in each region.
{: .tabcaption #tab-28-1 }

| Si width | n<sub>eff</sub> | In the MQW region | In the silicon |
|---|---|---|---|
| 0.40 µm | 3.193 | 52 % | 1 % |
| 0.60 µm | 3.198 | 52 % | 4 % |
| 0.75 µm | 3.207 | 46 % | 20 % |
| 0.85 µm | 3.218 | 37 % | 38 % |
| 1.00 µm | 3.236 | 25 % | 60 % |
| 1.50 µm | 3.273 | 14 % | 78 % |

**Contacts and current.** The III–V stack is bonded upside down, so its n side lies at the bottom, over the thin bonding oxide, and no conducting substrate is left beneath it: both contacts must be made from the top ([Figure 28.2](#fig-28-2)). The upper layers are etched into a mesa a few micrometres wide, which carries the p contact. The thin n-InP layer below is left wider than the mesa, and the n contacts sit on it beside the mesa, so the electrons flow sideways through a layer only about 100 nm thick, which adds series resistance. Hydrogen ions implanted into the edges of the p-InP make them resistive and steer the holes into the centre of the mesa, over the silicon. Over the 0.5 µm silicon of the gain section the mode stays in the III–V; at the end of the taper, over 1.0 µm, most of it is in the silicon.

<figure id="fig-28-2">
  <img src="{{ '/assets/figs/ch24_xsec_hetero.svg' | relative_url }}" style="width:680px" alt="Cross-section of a III-V-on-silicon laser, to scale. (a) The gain section: silicon substrate, 2 micrometre buried oxide, a 0.5 micrometre silicon strip, a thin bonding oxide, a 12 micrometre n-InP contact layer, a 3 micrometre mesa with the MQW region, p-InP with implanted edges and a contact layer, SiN on its walls, a p contact on top and n contacts on the n-InP layer either side; blue current arrows down the centre of the mesa and then sideways through the n layer to the n contacts. (b) Over a 0.50 micrometre silicon strip the mode sits in the MQW region, 53 percent, with 2 percent in the silicon. (c) Over a 1.00 micrometre silicon strip at the end of the taper the mode sits mostly in the silicon, 60 percent, with 25 percent in the MQW region.">
  <figcaption><span class="capnum">Figure 28.2.</span> <strong>The III–V-on-silicon laser in cross-section</strong> (the stack of Table 28.1). (a) The gain section, to scale: a 0.5 µm silicon strip in oxide, 30 nm of bonding oxide, and the III–V stack bonded upside down. Its thin n-InP contact layer is 12 µm wide; the 0.3 µm MQW region and 1.5 µm of p-InP form a 3 µm mesa. Both contacts are on top. Holes come down the centre of the mesa, steered there by its implanted, semi-insulating edges; electrons leave sideways through the n-InP layer to contacts 3.6 µm from the centre. (b) Over a 0.50 µm silicon strip the mode sits in the MQW region: 53 % of its power there, 2 % in the silicon. (c) At the end of the taper, over 1.00 µm of silicon, 60 % is in the silicon and 25 % in the MQW region (<a href="#fig-28-3">Figure 28.3</a>). Modes from femwell (<code>figsrc/ch27_hybrid.py</code>); drawn by <code>figsrc/xsec_figs.py</code>.</figcaption>
</figure>

The transfer happens over a narrow range of widths, around 0.85 µm, where the light is shared equally ([Figure 28.3](#fig-28-3)). A taper that sweeps the silicon width slowly through this range, over tens to a couple of hundred micrometres, carries the light across with little loss. The designer can also choose an intermediate width under the gain section to set the modal gain, trading gain (Γ in the MQW region) against the silicon's control of the mode, for example for a laser whose feedback comes from a silicon Bragg grating or rings.

<figure id="fig-28-3">
  <img src="{{ '/assets/figs/ch27_hetero.svg' | relative_url }}" style="width:600px" alt="Top: side view along a heterogeneous laser: silicon substrate, buried oxide and a silicon waveguide with Bragg mirrors at both ends; a bonded III-V gain section in the middle. A red band showing the light runs in the silicon at both ends and rises into the MQW region under the gain section through two taper regions; the silicon is 1.5 micrometres wide at the ends and 0.4 to 0.5 micrometres under the gain. Bottom: computed intensity of the fundamental supermode against height and silicon width from 0.5 to 1.5 micrometres: at narrow widths it sits in the MQW layer, at wide widths in the silicon, crossing near 0.85 micrometres; labels give MQW 53 per cent and Si 2 per cent at 0.5, 37 and 37 per cent at the crossing, and 14 and 78 per cent at 1.5 micrometres.">
  <figcaption><span class="capnum">Figure 28.3.</span> <strong>Moving the light between the III–V and the silicon.</strong> (a) A heterogeneous laser along its length (schematic, not to scale): between silicon Bragg mirrors the light (red) travels in the silicon at both ends and in the MQW region under the gain section, and the silicon-width tapers move it up and back down. (b) The fundamental supermode of the Table 28.1 stack as the silicon widens, from the femwell maps of <code>figsrc/ch27_hybrid.py</code>: intensity integrated across the width, against height, normalised for each width and interpolated between the computed widths (triangles). Along an adiabatic taper the light follows this mode from the MQW region (53 % there and 2 % in the silicon at 0.5 µm) into the silicon (14 % and 78 % at 1.5 µm), crossing near 0.85 µm, where each holds about 37 %. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

**Try it.** Widen the silicon and watch the computed mode move from the III–V into the silicon; compare the fundamental with its partner, whose field (drawn with its sign, red positive and blue negative) changes sign between the two guides.

{% include demos/hybrid.html %}

## <span class="secnum">28.4</span>Micro-transfer printing

**Micro-transfer printing** picks up finished, tested III–V devices (lasers, amplifiers, photodiodes), each released from its source wafer by etching a sacrificial layer, with a soft elastomer stamp, and prints them onto the silicon wafer, many at a time ([Figure 28.4](#fig-28-4)). The devices are then wired up on the target wafer. It combines the known-good-die advantage of flip-chip with the density of bonding, and uses the III–V wafer efficiently. Coupling to the silicon is through evanescent tapers or butt coupling; alignment accuracy of the printing sets the tolerances.

<figure id="fig-28-4">
  <img src="{{ '/assets/figs/ch27_printing.svg' | relative_url }}" style="width:600px" alt="Four schematic steps. 1: two finished III-V devices on their source wafer, undercut by an etched sacrificial layer and held by thin tethers to anchors. 2: an elastomer stamp with posts lifts the devices off, leaving the anchors and broken tethers. 3: the stamp lowers the devices onto a silicon-on-insulator target wafer. 4: the devices sit on the target wafer on a thin adhesive layer, wired up with metal, light coupling down into the silicon.">
  <figcaption><span class="capnum">Figure 28.4.</span> <strong>Micro-transfer printing.</strong> (1) Finished, tested devices on the III–V source wafer are released by etching a sacrificial layer beneath them and held only by thin tethers. (2) An elastomer stamp with posts presses on them and lifts them off, breaking the tethers. (3) The stamp prints them, many at a time, onto the processed silicon wafer. (4) The devices are wired up, and light couples to the silicon waveguide beneath. Schematic, not to scale. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">28.5</span>Monolithic growth

The ultimate aim is to grow the laser directly on silicon. The 4–8 % lattice mismatch and thermal mismatch between III–V and silicon create dislocations that kill conventional quantum-well lasers. **Quantum-dot** active regions tolerate them far better, because carriers are captured by the dots before they can diffuse to a defect ([Chapter 24]({% link chapters/24_gain.md %})). InAs quantum-dot lasers grown on silicon now run continuously with long lifetimes. The challenge for silicon photonics is coupling: the thick buffer layers that filter dislocations lift the active region micrometres above the silicon waveguides, so growth in recessed pockets, aligned to the waveguides, is an active field ([Figure 28.5](#fig-28-5)) {% include cite.html keys="zhou2015" %}.

<figure id="fig-28-5">
  <img src="{{ '/assets/figs/ch27_monolithic.svg' | relative_url }}" style="width:600px" alt="Left: layer stack of a quantum-dot laser grown on silicon: Si substrate, GaAs buffer with wavy threading-dislocation lines starting at the silicon, two dislocation-filter layers where most lines bend sideways and stop, n-cladding, a quantum-dot active layer drawn as a row of dots, p-cladding and contact; an arrow marks several micrometres from the substrate to the dots. Right: the same laser grown in a pocket etched through the buried oxide of an SOI wafer, its dot layer level with the silicon waveguide across a small gap, with a red arrow from the dots into the waveguide.">
  <figcaption><span class="capnum">Figure 28.5.</span> <strong>Quantum-dot lasers grown on silicon.</strong> (a) Blanket growth: the lattice mismatch starts threading dislocations at the silicon interface; strained-superlattice filter layers in the buffer turn most of them aside, so few reach the quantum dots, which tolerate the rest. The active region ends up several micrometres above the silicon. (b) Growth in a pocket etched through the BOX of an SOI wafer, with the layers chosen so that the dots are level with the silicon waveguide for butt coupling across a small gap. Schematic, not to scale. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">28.6</span>Thermal and reliability

A laser on silicon-on-insulator sits on the buried oxide, a good thermal insulator ([Chapter 19]({% link chapters/19_thermal.md %})). The heat it dissipates, $$P_\mathrm{diss} = IV - P_\mathrm{out}$$, raises its temperature by

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Self-heating</div>

$$\Delta T = Z_\mathrm{th}\,(IV - P_\mathrm{out}), \qquad I_\mathrm{th}(T) = I_\mathrm{th,0}\,e^{\Delta T/T_0}$$

</div>

with $$V$$ the voltage across the laser (a voltage here, not the active volume of Chapter 25's rate equations) and a thermal impedance $$Z_\mathrm{th}$$ that is larger on SOI than for a laser on its own InP substrate. Heat sinks through openings in the BOX (thermal shunts), and metal heat spreaders lower it ([Figure 28.6](#fig-28-6)).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 28.1 · How hot does it get?</div>

Suppose a laser with $$Z_\mathrm{th} = 80$$ K/W is driven at 100 mA and 1.5 V and emits 20 mW. It dissipates 130 mW and runs 10.4 K above its heat sink. With $$T_0 = 60$$ K its threshold is 19 % higher than if it were not self-heating, its gain peak moves by about 5 nm (and with it a Fabry–Pérot laser's wavelength; a DFB or ring laser's moves by about 1 nm), and at higher currents the extra heating can make the output roll over. Halving $$Z_\mathrm{th}$$ with a thermal shunt halves all of these. The laser demo of [Chapter 25]({% link chapters/25_fp.md %}#bdLaser) has a $$Z_\mathrm{th}$$ slider: with a 600 µm cavity on a 55 °C heat sink at 100 mA and 80 K/W it gives these numbers, and at higher currents its output rolls over.

</div>

<figure id="fig-28-6">
  <img src="{{ '/assets/figs/ch27_thermal.svg' | relative_url }}" style="width:600px" alt="Left: cross-section to scale of the bonded laser of Table 28.1 on a 2 micrometre buried oxide: substrate, BOX, silicon waveguide, n-InP contact layer with n contacts on both sides, MQW and p-InP mesa with p contact. Orange arrows carry heat from the MQW region down towards the BOX, which blocks most of it, and sideways to the right-hand n contact, whose metal shunt runs through the BOX to the substrate. Right: output power against current from 0 to 600 milliamps for no self-heating, Z_th 40 K/W and Z_th 80 K/W; the 80 K/W curve passes the marked point 20 mW, plus 10.4 K at 100 mA, peaks near 78 mW at about 420 mA and rolls over.">
  <figcaption><span class="capnum">Figure 28.6.</span> <strong>Heat on the buried oxide.</strong> (a) Cross-section of the laser of Table 28.1 on a 2 µm BOX, to scale: heat from the MQW region spreads through the III–V but crosses the BOX poorly; a metal shunt through the BOX next to the mesa gives it a path to the substrate (heat flow schematic). (b) L–I curves from the self-heating equations above, for a laser with I<sub>th,0</sub> = 20 mA, V = 0.9 V + 6 Ω × I and a slope efficiency of 0.26 W/A, chosen so that at 100 mA and Z<sub>th</sub> = 80 K/W it emits the 20 mW of Worked Example 28.1 and runs 10.4 K hot (dot). At 80 K/W the output rolls over at 78 mW near 420 mA; a shunt that halves Z<sub>th</sub> keeps it rising. Diode parameters illustrative. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Reading the temperature with the wrong coefficient</div>

A laser's wavelength is a handy thermometer, but only with the right coefficient. A DFB or ring laser's line follows the refractive index, about 0.1 nm/K; only a Fabry–Pérot laser follows the gain peak, about 0.5 nm/K. A DFB version of the laser of Worked Example 28.1 moves by about 1.0 nm when its 130 mW of heat is switched on. Read with 0.1 nm/K, that is 10.4 K and 80 K/W. Read with the gain peak's 0.5 nm/K, it becomes 2.1 K and 16 K/W, a heat path five times better than the real one, and a life estimate ([Chapter 31]({% link chapters/31_reliability.md %})) far too generous. Calibrate the coefficient on the laser itself: change the heat-sink temperature while driving the laser with short pulses, so that it does not heat itself, and record its wavelength.

</div>

[Lab 15]({% link labs/lab15_heating.md %}) solves these equations step by step and finds what a hotter package or a thermal shunt does.

Reliability follows temperature: III–V lasers age faster when hot, so the thermal impedance also sets how long a laser lives. [Chapter 31]({% link chapters/31_reliability.md %}) explains how lasers age and fail and how their life is measured, and its Worked Example 31.6 works out what the 80 K/W of this example costs in life.

## <span class="secnum">28.7</span>Open laser-integration projects

Laser integration has mostly been the domain of companies, but open projects now let students and researchers design lasers on silicon. The **SiEPICfab Shuksan** process design kit, released under the MIT licence, supports a multi-project run with laser integration {% include cite.html keys="shuksan" %}. UBC's **ELEC 413** course designs semiconductor lasers on these runs and publishes its designs and measurements {% include cite.html keys="elec413" %}, a source of real L–I curves and spectra for the analysis of [Chapter 41]({% link chapters/41_analysis.md %}).

## <span class="secnum">28.8</span>Directly modulated microring lasers

Most silicon transceivers modulate a continuous laser externally. A research alternative removes the modulator: make the laser itself a ring on silicon, and modulate its current directly {% include cite.html keys="palermo721l12,liang2020" %}. A heterogeneous **microring laser** is a III–V ring tens of micrometres across, bonded over a silicon bus waveguide that collects its light {% include cite.html keys="liang2009" %}. It needs no facets or Bragg mirrors, its small volume gives a low threshold, and its diameter sets its wavelengths. A row of rings of slightly different sizes on one bus is then a WDM transmitter with one directly modulated laser per channel and no separate multiplexer ([Figure 28.7](#fig-28-7)).

The ring's sensitivity is also its difficulty. A 40 µm ring with $$n_g = 3.7$$ has modes 3.69 nm apart at 1310 nm, but making it 0.1 % larger moves every mode by 1.31 nm, so lithography alone cannot place the channels, and each ring needs tuning, by a heater or by a MOS capacitor built into the ring {% include cite.html keys="liang2016,liang2020" %}. With an effective-index change of $$2\times10^{-4}$$ per kelvin, the modes also drift by 0.07 nm/K as the ring heats with its own drive current, so a thermal shunt (Section 28.6) matters as much as for any laser on silicon. Driving such a laser raises every problem of [Chapter 26]({% link chapters/26_dynamics.md %}): its response is fast and ringing on rising edges and slow on falling ones, so its CMOS driver equalises the two edges separately, designed against a compact model of the ring {% include cite.html keys="fan2019" %}. Quantum-dot gain ([Section 28.5](#285monolithic-growth)) lowers the threshold and steadies it against temperature {% include cite.html keys="wan2018,liang2020" %}, and injection locking from an external master laser extends the modulation bandwidth several times {% include cite.html keys="fan2020" %}.

<figure id="fig-28-7">
  <img src="{{ '/assets/figs/ch27_microring.svg' | relative_url }}" style="width:600px" alt="Top: top view to scale of four III-V microrings, 40 micrometres across, bonded over one straight silicon bus, each with a central contact labelled lambda 1 to lambda 4 and a heater arc on its far side; diameters D1 to D4 differ by fractions of a per cent; four wavelengths leave the bus on the right; 20 micrometre scale bar. Bottom: mode positions near 1310 nanometres for a 40 micrometre ring, 3.69 nanometres apart, and for a ring 0.1 per cent larger, every mode shifted by 1.31 nanometres.">
  <figcaption><span class="capnum">Figure 28.7.</span> <strong>A microring-laser WDM transmitter.</strong> (a) Four III–V microrings, 40 µm across and drawn to scale, bonded over one silicon bus; each has its own drive current and a heater (or a MOS capacitor) for tuning, and diameters differing by fractions of a per cent set their wavelengths. (b) Modes of a 40 µm ring with n<sub>g</sub> = 3.7 near 1310 nm, 3.69 nm apart, and of a ring 0.1 % larger: every mode moves by 1.31 nm, a third of the mode spacing, so lithography alone cannot place the channels. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">28.9</span>Reliability: how lasers age and fail

A laser on silicon must work for the life of the equipment, and heat, which the buried oxide traps (Section 28.6), is what ages it fastest. How lasers degrade and fail, how their life is measured, predicted and qualified, and what bonded, grown and printed lasers on silicon add, now have a chapter of their own, [Chapter 31]({% link chapters/31_reliability.md %}). How to model a laser's heat, the stresses it causes and what they do to its light is the subject of [Chapter 30]({% link chapters/30_thermal.md %}). Section 31.8 works out what the 80 K/W of Worked Example 28.1 costs in life.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

For low volumes and flexibility, an **external** laser or a **flip-chipped** known-good die. For high volumes with many lasers per chip, **heterogeneous** integration, which makes them all at once, lithographically aligned. **Micro-transfer printing** sits between the two, adding tested devices at high density. **Monolithic** quantum-dot growth promises the lowest cost at scale, once the coupling problem is solved. Every approach must manage heat on the insulating BOX, which also sets how long the lasers live (Section 28.9).

</div>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Reference-link choice</div>

Four flip-chipped DFB lasers, tested before assembly and butt-coupled to edge couplers ([Chapter 17]({% link chapters/17_edge.md %})), each on a thermal shunt through the BOX. A heterogeneous version is the high-volume alternative.

</div>

## <span class="secnum">28.10</span>Isolators and non-reciprocity

Section 26.5 of [Chapter 26]({% link chapters/26_dynamics.md %}) showed that −40 to −30 dB of feedback can destabilise a laser, and that a grating coupler on the same chip reflects −20 to −15 dB. A fibre-pigtailed laser is protected by a bulk isolator in its package: a Faraday rotator between polarisers. On a chip, isolation is much harder. Why an isolator has to break reciprocity, and what that means for its S-matrix, is shown in [Section 12.2]({% link chapters/12_sparams.md %}#122reciprocity-and-losslessness).

**Why a silicon circuit cannot isolate.** By **Lorentz reciprocity**, any linear, time-invariant structure of ordinary materials, with no magnetic bias, transmits from port A to port B exactly what it transmits from B to A: its scattering matrix is symmetric. Rings, gratings and tapers are all reciprocal. So are structures that seem one-way because they lose more light in one direction: once every port and mode is counted, the asymmetry disappears {% include cite.html keys="jalas2013" %}. Breaking reciprocity takes one of three things:

- **A magnetic bias.** A magneto-optic garnet, such as cerium-substituted yttrium iron garnet bonded or deposited on the waveguide and magnetised across it, gives the mode a **non-reciprocal phase shift**: forward and backward light pick up different phases. In the MZI of [Figure 28.8](#fig-28-8) the two arms are magnetised in opposite directions. Forward light gains +π/4 in one arm and −π/4 in the other, and a reciprocal −π/2 brings the arms into phase. Backward, the non-reciprocal phases change sign, the arms meet in antiphase, and the light is sent away. In a ring, the same phase splits the resonance for the two directions. Garnet isolators on silicon have reached tens of decibels of isolation {% include cite.html keys="bi2011,shoji2014" %}. Their difficulties are integrating the garnet and a magnet, and polarisation: in planar waveguides the effect is usually strongest for TM.
- **Time modulation.** A modulator driven as a travelling wave treats forward and backward light differently, shifting one in frequency or mode, and can isolate without a magnet {% include cite.html keys="yu2009" %}. The price is RF power and complexity.
- **Nonlinearity.** A power-dependent device can pass strong light one way only. But a fundamental limit, dynamic reciprocity, stops it from blocking a weak backward signal while a strong forward one is present {% include cite.html keys="shi2015" %}.

**Bandwidth.** The MZI isolator works only while its reciprocal phase is −π/2 (modulo 2π). A delay of first order holds 20 dB of isolation over 76 nm; a delay of order 20 holds it over only 2.9 nm ([Figure 28.8](#fig-28-8)b). The reciprocal phase is therefore made with as short a delay as possible. The non-reciprocal phase's own dispersion adds to the limit.

<figure id="fig-28-8">
  <img src="{{ '/assets/figs/ch27_isolator.svg' | relative_url }}" style="width:640px" alt="a: schematic of a Mach-Zehnder isolator: a Y-branch splits the input into two arms, each covered by a magneto-optic garnet magnetised in opposite directions, one arm with a reciprocal minus pi over two phase shifter, joined by a 2 by 2 coupler with an output and a monitor port. b: forward and backward transmission against wavelength from 1500 to 1600 nm for first-order and twentieth-order reciprocal delays: the forward light passes, and the backward light is suppressed by more than 20 dB over 76 nm for the first-order design but only 2.9 nm for the twentieth-order one">
  <figcaption><span class="capnum">Figure 28.8.</span> <strong>A magneto-optic Mach–Zehnder isolator.</strong> (a) Schematic: garnet on both arms, magnetised in opposite directions, adds ±π/4 forward and ∓π/4 backward. With the reciprocal −π/2, the arms meet in phase going forward (light leaves through "out") and in antiphase going backward (light from "out" is radiated at the Y-branch). (b) Forward (solid) and backward (dashed) transmission for reciprocal delays of order 1 (\(\Delta L\) = 0.47 µm) and order 20 (12.5 µm), with \(n_g\) = 4.2 and a non-reciprocal phase taken as constant: 20 dB of isolation over 76 nm against 2.9 nm. Drawn by <code>figsrc/ch27_figs.py</code>.</figcaption>
</figure>

**Try it.** Build the isolator of [Figure 28.8](#fig-28-8), then mismatch its garnet, lengthen its delay, add loss to one arm, or switch to a ring isolator, and reverse the magnet.

{% include demos/isolator.html %}

**Living without isolators.** Most silicon transceivers today have no on-chip isolator. Instead they:

- use lasers that tolerate more feedback, such as quantum-dot lasers, with their small α-factor and strongly damped dynamics ([Chapter 24]({% link chapters/24_gain.md %}), [Chapter 26]({% link chapters/26_dynamics.md %}));
- keep reflections down with angled, AR-coated facets and low-reflection couplers ([Chapter 16]({% link chapters/16_gc.md %}), [Chapter 17]({% link chapters/17_edge.md %}));
- keep the laser off the chip, behind a packaged isolator (Section 28.2);
- or make the feedback useful, as self-injection locking does (Section 27.6 of [Chapter 27]({% link chapters/27_tunable.md %})).

{% include try-playground.html q="circuit=isoreflect" text="See what a 4 % reflection sends back to a laser, with and without an isolator, in the Photonics Playground (Circuits tab)" %}

## In 3D

Two ways to put the laser on the chip: a heterogeneous III–V-on-silicon laser (Section 28.3), and a laser flip-chip bonded into an etched pocket (Section 28.2). Drag to turn them, scroll to zoom, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. They are generic concepts drawn with this chapter's dimensions, not devices from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="hetero" %}
{% include stack3d.html slug="flipchip" %}
</div>

## Reading

{% include reflist.html keys="liang2010,komljenovic2016,zhou2015,shuksan,elec413,palermo721l12,fukuda1991,ueda1996,buffolo2021,gr468,nistreliability,jalas2013,bi2011,shoji2014,yu2009,shi2015" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Lasers reach silicon off-chip, flip-chipped, bonded, transfer-printed or grown; each trades cost, density, coupling and heat.
- In heterogeneous lasers the fundamental supermode moves from the III–V to the silicon as the silicon widens: in the example, from 52 % in the MQW region and 1 % in silicon at 0.4 µm to 14 % and 78 % at 1.5 µm, crossing near 0.85 µm.
- Adiabatic tapers sweep through the crossing to transfer the light with little loss. Both contacts of a bonded laser are on top, and its electrons cross a thin n-InP layer sideways.
- Self-heating, ΔT = Z<sub>th</sub>(IV − P<sub>out</sub>), is worse on the BOX; thermal shunts help.
- Open PDKs and course data (SiEPICfab Shuksan, UBC ELEC 413) make laser integration accessible.
- Surface-emitting VCSELs can be flip-chipped over grating couplers, but only long-wavelength ones suit silicon waveguides.
- Directly modulated microring lasers give one laser per WDM channel without modulators (modes 3.69 nm apart for a 40 µm ring), at the price of tuning (1.31 nm per 0.1 % of diameter), self-heating and edge-dependent dynamics.
- How lasers age and fail, and how their life is predicted and qualified, is the subject of Chapter 31.
- Reciprocity forbids isolation in linear, unbiased structures. Magneto-optic garnets give a non-reciprocal phase (an MZI isolator), time modulation and nonlinearity are alternatives with limits, and most silicon transceivers instead use feedback-tolerant lasers and low reflections.

</div>

## Check yourself

{% include quiz.html %}
