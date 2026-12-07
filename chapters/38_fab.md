---
title: "38. Fabrication"
parent: "Part IX · Fabrication, Testing and Data Analysis"
nav_order: 38
permalink: /part-9/ch38/
chapter: 38
---

# <span class="chapnum">Chapter 38</span>Fabrication

A photonic chip is made with the same tools as a microprocessor, but its devices care about nanometres in different ways.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- describe SOI wafer manufacture and the main process steps: lithography, etch, cladding, doping, metals and germanium;
- compare DUV lithography with electron-beam lithography;
- describe SiN deposition, TFLN etching and III–V bonding;
- choose a multi-project-wafer route for a first chip.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

Which process step sets which dimension of a device, and how well can it be held?

</div>

## <span class="secnum">38.1</span>SOI wafers

Silicon photonics starts from **silicon-on-insulator** wafers: a thin crystalline silicon film (220 nm for most photonics) on a buried oxide (2 µm or more) on a thick silicon handle. They are made by the **Smart Cut** process ([Figure 38.1](#fig-38-1)). A silicon wafer is oxidised and implanted with hydrogen to a depth just beyond the desired film thickness; it is bonded face down to a handle wafer; a heat treatment splits it along the implanted layer, leaving the thin film on the oxide; polishing and annealing finish the surface, and the rest of the donor wafer is reused. The film thickness is uniform to a few nanometres across a 200 or 300 mm wafer, and, as [Chapter 39]({% link chapters/39_variation.md %}) shows, those few nanometres matter.

<figure id="fig-38-1">
  <img src="{{ '/assets/figs/ch37_soi.svg' | relative_url }}" style="width:600px" alt="Left: an SOI wafer to scale, a thin 220 nm silicon film on a 2 micrometre buried oxide on a silicon handle that is shortened with a break. Right: six small sketches of the Smart Cut process: oxidise the donor wafer, implant hydrogen ions to form a dashed implanted layer, flip and bond face down onto the handle wafer, anneal so the donor splits along the implanted layer, polish and anneal the smooth film, and reuse the thinner donor.">
  <figcaption><span class="capnum">Figure 38.1.</span> <strong>An SOI wafer and how it is made.</strong> (a) The wafer to scale: a 220 nm silicon film on a 2 µm buried oxide on a silicon handle about 0.7 mm thick (shown shortened); the film is about 1/3300 of the wafer's thickness. (b) Smart Cut: the donor wafer is oxidised and implanted with hydrogen just below the future film, bonded face down to the handle, split along the implanted layer by annealing, then polished and annealed; the rest of the donor is reused. Panel b is not to scale. Drawn by <code>figsrc/ch37_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">38.2</span>Lithography

Lithography transfers the layout to the wafer ([Figure 38.2](#fig-38-2)):

- **Deep-ultraviolet (DUV) projection lithography** images a mask onto photoresist with a 248 nm or 193 nm laser, the latter also in **immersion** (with water between lens and wafer) for the smallest features. Foundry photonics uses it for its throughput and repeatability: a whole wafer in minutes, every die identical. Features down to about 100–150 nm print with 248 and 193 nm dry tools, smaller with immersion. Below about the wavelength the image is blurred: corners round, small gaps narrow, and dense and isolated features print differently. Models of this (**optical proximity correction**) adjust the mask to compensate ([Figure 38.3](#fig-38-3)).
- **Electron-beam lithography (EBL)** writes the pattern directly with a focused electron beam. It needs no mask and resolves features of 10–20 nm, but it writes one shape at a time, so it is slow and suited to prototypes and small runs. Electrons scattered in the resist and substrate expose areas near each shape (the **proximity effect**), corrected by adjusting the dose. The SiEPIC openEBL runs use electron-beam lithography {% include cite.html keys="openebl" %}; [Section 38.9](#389electron-beam-lithography-in-practice) covers what that means for a layout.

<figure id="fig-38-2">
  <img src="{{ '/assets/figs/ch37_litho.svg' | relative_url }}" style="width:600px" alt="Six cross-sections in two rows: photoresist spun on the silicon film over buried oxide; the resist exposed through a mask with a dark chrome line over the future waveguide; after development resist remains only over the waveguide; ions etch away the unprotected silicon; the resist stripped leaves a silicon strip; oxide cladding deposited over the strip.">
  <figcaption><span class="capnum">Figure 38.2.</span> <strong>Patterning a strip waveguide.</strong> (1) Photoresist is spun onto the SOI wafer; (2) it is exposed through a mask (or written by an electron beam); (3) with a positive resist the exposed areas dissolve in the developer, leaving resist over the waveguide; (4) a plasma etch removes the unprotected silicon; (5) the resist is stripped; (6) oxide cladding is deposited and planarised. Not to scale. Drawn by <code>figsrc/ch37_figs.py</code>.</figcaption>
</figure>

<figure id="fig-38-3">
  <img src="{{ '/assets/figs/ch37_opc.svg' | relative_url }}" style="width:600px" alt="Two top views of a 1 by 2 MMI with a 500 nm input, a wide body, and two 500 nm outputs 150 nm apart, the lower one tapering to a 150 nm tip. Dashed outlines show the mask, blue fill the printed shape. (a) Mask equal to the layout: the printed corners are rounded, the gap between the outputs narrows from 150 to 120 nm and closes near the body, and the tip ends 45 nm short. (b) Corrected mask with square serifs on the body's outer corners, red notches at its inner corners, slightly biased gap edges and a hammerhead on the tip: the printed shape follows the layout closely; scale bar 500 nm.">
  <figcaption><span class="capnum">Figure 38.3.</span> <strong>Proximity effects and their correction</strong>, in a simple model of projection lithography: the mask is blurred by a Gaussian and the resist prints where the image exceeds half its full value. The blur (σ = 89 nm) is chosen so that the narrowest isolated line that still prints is 120 nm, within the 100–150 nm of dry DUV tools. (a) Printing the layout as drawn rounds the corners, narrows the 150 nm gap to 120 nm and pulls the 150 nm tip back by 45 nm. (b) Serifs, notches, a 12 nm wider gap on the mask and a hammerhead restore the gap (145 nm) and the tip (within 10 nm). Real proximity correction uses calibrated models of the optics and the resist. Drawn by <code>figsrc/ch37_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">38.3</span>Etching and cladding

Plasma etching transfers the resist pattern into the silicon. A **full etch** down to the buried oxide makes strip waveguides; a **partial etch** (often 70 nm for grating couplers and 130 nm or so for rib waveguides) makes the shallow features ([Figure 38.4](#fig-38-4)). The etch leaves sidewalls a few degrees off vertical and slightly rough. The roughness scatters light and sets most of the propagation loss of strips ([Chapter 7]({% link chapters/07_loss.md %})). Oxide cladding is then deposited and planarised. Some processes leave the waveguides air-clad, for sensing ([Chapter 43]({% link chapters/43_apps.md %})) or for tighter confinement.

<figure id="fig-38-4">
  <img src="{{ '/assets/figs/ch37_etch.svg' | relative_url }}" style="width:600px" alt="Three cross-sections to scale in oxide: a 500 by 220 nm silicon strip etched down to the buried oxide; a 500 nm rib 220 nm tall standing on a 90 nm slab after a 130 nm etch; and grating-coupler teeth 70 nm deep on a 150 nm slab with a period of about 0.61 µm.">
  <figcaption><span class="capnum">Figure 38.4.</span> <strong>Three etch depths in 220 nm SOI, to scale.</strong> (a) A full etch to the buried oxide makes 500 × 220 nm strips. (b) A 130 nm etch leaves a 90 nm slab: the rib waveguides of modulators. (c) A 70 nm etch makes the teeth of a grating coupler, here cut along the grating, with the 607 nm period of Chapter 16. Sidewalls are drawn a few degrees off vertical. Drawn by <code>figsrc/ch37_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">38.4</span>Doping, metals and germanium

Active silicon photonics adds the CMOS front-end and back-end steps ([Figure 38.5](#fig-38-5)):

- **Implants** of boron and phosphorus at several doses make the PN junctions of modulators, with heavier doping near the contacts ([Chapter 20]({% link chapters/20_eo.md %})), followed by an activation anneal.
- **Germanium** is grown selectively by epitaxy in windows opened down to the silicon, then annealed to reduce its dislocation density ([Chapter 22]({% link chapters/22_pd.md %})); it must be grown after the high-temperature implant anneals.
- **Contacts and metals**: silicide contacts to the doped silicon and germanium, resistive metal (TiN, W) for heaters ([Chapter 19]({% link chapters/19_thermal.md %})), and one to several layers of aluminium or copper interconnect, with openings for pads and for the grating couplers.

<figure id="fig-38-5">
  <img src="{{ '/assets/figs/ch37_stack.svg' | relative_url }}" style="width:600px" alt="Cross-section at true scale of an active silicon photonics chip over a 2 micrometre buried oxide: a rib phase shifter with p++, p, n and n++ regions in its slab; a germanium photodiode 4 micrometres wide and 0.5 micrometres thick on a p-doped silicon pad; a strip waveguide with a TiN heater 1.9 micrometres above it; a shallow-etched grating coupler under an oxide window. Tungsten contacts rise to metal 1, vias join metal 2, and a pad opening exposes metal 2 above the phase shifter. Brackets mark the front end and the back end.">
  <figcaption><span class="capnum">Figure 38.5.</span> <strong>An active SOI process in cross-section, at true scale.</strong> Front end, in the 220 nm film: a rib phase shifter with p, n and heavily doped contact regions in its 90 nm slab, a vertical germanium photodiode (4 µm wide, 0.5 µm thick) on a p-doped silicon pad, a strip waveguide and a shallow-etched grating coupler. Back end: tungsten contacts, a TiN heater 1.9 µm above the waveguide (contacted at its ends, outside this plane), two metal levels joined by vias, a pad opening, and an oxide window over the grating coupler. Device dimensions follow Chapters 19, 20 and 22; the metal thicknesses are illustrative. Drawn by <code>figsrc/ch37_figs.py</code>.</figcaption>
</figure>

**The same chip in 3D.** The model below takes the cross-section of [Figure 38.5](#fig-38-5) and gives it a length and ends. The photodiode is 10 µm long and fed by a strip waveguide. The heater has contact pads at both ends, the grating coupler is 12 µm wide, and tungsten plugs rise in rows to the two metal levels. Hide the cladding in the legend to see the devices, switch to the exploded view to separate the front end from the back end, and stretch the height to see the 90 nm slab and the 70 nm grating teeth. The laser and SOA stacks of [Section 25.9]({% link chapters/25_fp.md %}#259inside-the-chip-layer-stacks-in-3d) are drawn the same way.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="soi" %}
</div>

## <span class="secnum">38.5</span>Other platforms

- **Silicon nitride** is deposited, either by low-pressure CVD at high temperature (low loss, but high stress that limits film thickness unless managed) or by plasma-enhanced CVD at low temperature (compatible with finished electronics, but with more hydrogen-related absorption near 1520 nm), then annealed and etched ([Chapter 4]({% link chapters/04_platforms.md %})). The stress of stoichiometric LPCVD nitride is tensile and large, so a film more than a few hundred nanometres thick tends to crack in one deposition. Thick, tightly confining guides are therefore built in several depositions with stress-relief trenches, or by the **photonic Damascene** process: the nitride is deposited into trenches etched in the oxide, and chemical-mechanical polishing (Section 38.8) removes the excess {% include cite.html keys="pfeiffer2016" %}. A long anneal above 1000 °C drives out the hydrogen whose N–H bonds absorb near 1520 nm {% include cite.html keys="blumenthal2018" %}. Here the deposition, not the wafer, sets the film thickness and the index, and both vary from run to run ([Section 39.1]({% link chapters/39_variation.md %}#391where-variation-comes-from)).
- **Thin-film lithium niobate** is bonded onto oxide by an ion-slicing process like Smart Cut, and etched by argon-ion milling, which leaves sloped sidewalls ([Chapter 4]({% link chapters/04_platforms.md %})). Lithium niobate etches poorly in the fluorine and chlorine plasmas that pattern silicon, so the ridges are milled physically through a hard mask, and the material sputtered off must be cleaned from the sidewalls before cladding. The film thickness comes from the implant depth and polishing, and the ridge height from a timed mill, so the slab under the ridge varies like a timed partial etch in silicon. Done well, it gives very low loss: microrings with intrinsic Q near 10⁷ and 2.7 dB/m of propagation loss {% include cite.html keys="zhang2017tfln" %}.
- **III–V materials** are bonded onto processed silicon wafers and patterned afterwards ([Chapter 28]({% link chapters/28_lasersonsi.md %})). Unpatterned InP dies or wafers are bonded face down onto the planarised oxide over the silicon waveguides, directly or with a thin adhesive layer; the InP substrate is removed, and the mesas, contacts and tapers are then etched with lithography aligned to the silicon below {% include cite.html keys="komljenovic2016,liang2010" %}. Two dimensions matter most: the alignment of the III–V taper to the silicon waveguide, which becomes a lithographic overlay of tens of nanometres instead of the micrometre-scale placement of a flip-chipped die, and the thickness of the bonding layer between them, which sets how strongly the two couple and is fixed by deposition and polishing. A laser chip of its own, grown on InP and cleaved, follows a different flow: epitaxy, ridge or mesa etch, passivation, contacts, thinning and cleaving, set out step by step in [Chapter 25]({% link chapters/25_fp.md %}#how-a-laser-chip-is-made).

## <span class="secnum">38.6</span>Access

Few designers own a fab. Instead, **multi-project wafer** (MPW) runs share the cost of a wafer among many designs. Foundries and research institutes offer runs several times a year with a PDK ([Chapter 33]({% link chapters/33_flow.md %})), and turnarounds from a few weeks for electron-beam prototyping to several months for full active processes. The openEBL runs, built on open-source PDKs and tools, let students and researchers submit passive designs through GitHub and get back measurement data {% include cite.html keys="openebl" %}: the route of "your first chip".

**What the routes offer.** [Table 38.1](#tab-38-1) compares a few routes whose terms are public. They differ in five ways that matter for a first design: the layers (one etch or three, implants, germanium, heaters, metal), the smallest feature and gap, the waveguide loss, the time from submission to chips or data, and who may submit and how. Costs are given only as orders of magnitude; most foundries quote them on request.

**Table 38.1. Some multi-project-wafer routes, as their public pages describe them** (read 5 December 2026; terms change from run to run, so read the current pages before choosing).
{: .tabcaption #tab-38-1 }

| Route | Layers | Minimum feature | Waveguide loss | Turnaround | Access |
|---|---|---|---|---|---|
| openEBL (SiEPIC), written by Applied Nanotools or SiEPICfab {% include cite.html keys="openeblweb,antnanosoi" %} | 220 nm Si, one full etch, oxide cladding; heaters on some runs | 60 nm lines, 70 nm gaps (100 keV electron beam) | 1.2 dB/cm (TE strip, straight), 3.0 dB/cm curved | data 4–6 weeks after tape-out; about three runs a year | free, for designers who have taken a SiEPIC course or workshop; 605 × 410 µm; GitHub submission; measured data returned |
| Applied Nanotools NanoSOI MPW {% include cite.html keys="antnanosoi" %} | as openEBL, plus TiW heaters and TiW/Au routing; partial etches only on dedicated runs | 60 / 70 nm | as above | not published | paid; prices after log-in |
| CORNERSTONE 220 nm SOI, passive {% include cite.html keys="cornerstoneplat,cornerstonecost" %} | etches of 70, 120 and 220 nm; TiN heaters (< 20 mW per π) as an option | not stated | rib < 3 dB/cm, strip < 4 dB/cm; grating couplers 5–6 dB | 14 weeks | paid, of order £10⁴ per design cell (UK universities 50 % subsidised until May 2029) |
| CORNERSTONE 220 nm SOI, active {% include cite.html keys="cornerstoneplat,cornerstonecost" %} | as passive, plus four implants | not stated | as passive | 36 weeks | paid, several times the passive price |
| CORNERSTONE silicon nitride {% include cite.html keys="cornerstoneplat,cornerstonecost" %} | 300 nm SiN on 3 µm oxide, one etch | not stated | < 0.5 dB/cm | 12 weeks | paid, of order £10⁴ per cell |
| AIM Photonics, 300 mm (2019 release) {% include cite.html keys="aim2019" %} | full active process: Si and SiN waveguides, modulators, germanium detectors, several metal levels | not stated | < 0.25 dB/cm (silicon) and < 0.10 dB/cm (SiN) for its low-loss guides | fabrication in under 90 days | through an MPW aggregator (MOSIS in 2019) |

The other foundries of [Section 4.3]({% link chapters/04_platforms.md %}#43silicon-on-insulator), and the SiN and lithium-niobate foundries of Sections 4.4 and 4.5, publish less, or only under a non-disclosure agreement with the PDK.

**Choosing a route.** Start from the hardest function, as [Chapter 4]({% link chapters/04_platforms.md %}) advises, and then from the dimension the design is most sensitive to. A passive filter or test chip at 1550 nm needs only one etch, so the fastest and cheapest route is the right one: openEBL returns measured data in about six weeks, three times a year, so a designer can iterate three times in a year for no fee. It cannot make ribs, shallow-etched grating couplers or anything doped, and its features are written one by one by an electron beam (Section 38.9). Modulators and detectors need an active DUV route, which costs tens of thousands of pounds and takes the better part of a year. Losses below a few tenths of a decibel per centimetre call for silicon nitride or a foundry's low-loss guides. Whatever the route, read its PDK's rules and its process tolerances (Section 38.7) before drawing, because the design that tolerates them depends on the process.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Your first chip</div>

Submit to an openEBL run (electron-beam lithography, 220 nm SOI, full etch). Expect a few nanometres of width bias between design and fabrication, and plan for it: include rings with several gaps and widths, and duplicate key structures in different parts of the chip to see the within-die variation.

</div>

## <span class="secnum">38.7</span>Which step sets which dimension

Every dimension of a device is set by one process step, and each step holds its dimension to its own tolerance. [Table 38.2](#tab-38-2) lists them for a 220 nm SOI process, with what each moves, from the sensitivities of [Chapter 39]({% link chapters/39_variation.md %}), and how it is measured (Section 38.10). The sizes come from the sources cited, and those marked as illustrative are round numbers of the size a good process holds; a foundry's own values come with its PDK, usually under a non-disclosure agreement.

**Table 38.2. Process step, the dimension it sets, and how well it is held** (220 nm SOI at 1550 nm; ring and grating-coupler shifts from Table 39.2 and Section 39.3, heater and junction numbers from Section 38.8).
{: .tabcaption #tab-38-2 }

| Process step | Dimension it sets | Typical tolerance | What it moves | Measured by |
|---|---|---|---|---|
| SOI wafer (Smart Cut, polish) | film thickness $$t$$ | a few nm across a wafer; σ = 1.4 nm in the model of Section 32.5, 6 nm from centre to edge in Worked Example 39.1 | every $$n_\mathrm{eff}$$: 1.38 nm of strip-ring resonance per nm, 1.83 for a rib, 2.0 for a grating coupler's centre | ellipsometry or reflectometry on pads |
| lithography (dose, focus, proximity) and etch bias | width $$W$$ and gaps | 193 nm DUV: 2 nm across a wafer after lithography, 2.6 nm after etch, < 2 nm chip to chip, < 0.6 nm within a chip {% include cite.html keys="selvaraja2010" %} | 0.59 nm per nm for a 500 nm strip ring, 0.34 for a rib; a coupler's gap by the same amount with the opposite sign | CD-SEM; optical extraction |
| timed partial etch | etch depth, so the slab | a few per cent of the depth, and more where much silicon is exposed (loading); taken as σ = 2 nm for a 130 nm etch in this chapter, illustrative | rib ring −0.72 nm per nm; grating-coupler centre −1.29 nm per nm | AFM or profiler; cross-section |
| etch chemistry | sidewall angle | about 88° in Applied Nanotools' process (82° before 2021) {% include cite.html keys="antnanosoi" %}; ±1° within a process, illustrative | the width at mid-height: 2.4 nm of resonance per degree with the bottom width held | cross-section SEM or TEM |
| oxide deposition and CMP | cladding thickness | a few per cent of 1–3 µm, illustrative | reflections above grating couplers; anything that sits on top | ellipsometry, reflectometry |
| inter-layer oxide (deposition and CMP) | heater height | ±100 nm, illustrative | heater $$P_\pi$$: +1.8 % per 100 nm higher | cross-section; $$P_\pi$$ itself |
| overlay of each mask on the last | implants to rib, heater to waveguide | tens of nm in DUV, illustrative; < 1 µm between Applied Nanotools' metal layers {% include cite.html keys="antnanosoi" %} | $$V_\pi L$$: +9.6 % for a junction 50 nm towards the p side; $$P_\pi$$: +1.3 % for a heater 0.5 µm to one side | overlay marks (verniers, box-in-box) |
| lithography and etch, locally | sidewall roughness | 2 nm over 50 nm in the model of Section 39.2, illustrative | loss, backscatter, a random phase along long guides | AFM; loss and split resonances |

[Figure 38.6](#fig-38-6) turns the first four rows into resonance and centre shifts at one standard deviation of each step, and the overlay, gap-fill and stitching errors of the next two sections into changes of the device's own figure of merit. Two things stand out. The film thickness moves every device the most and is the one dimension no layout can compensate. And a timed partial etch is as large a term as the width for anything with a slab: a rib ring, a rib modulator or a shallow grating coupler.

<figure id="fig-38-6">
  <img src="{{ '/assets/figs/ch37_tolerance.svg' | relative_url }}" style="width:640px" alt="(a) Horizontal bars of the shift at one standard deviation for four process steps. Film thickness, sigma 1.4 nm: strip ring 1.9 nm, rib ring 2.6 nm, grating-coupler centre 2.8 nm. Linewidth, sigma 2.1 nm: strip ring 1.2 nm, rib ring 0.7 nm. Partial etch, sigma 2 nm: rib ring 1.4 nm, grating-coupler centre 2.6 nm. Sidewall angle, sigma 1 degree: strip ring 2.4 nm. (b) Bars of percentage change: heater 100 nm higher, P pi plus 1.8 percent; heater 0.5 micrometres to the side, plus 1.3 percent; junction 50 nm to the n side, plus 0.4 percent of V pi L; 50 nm to the p side, plus 9.6 percent; 100 nm to the p side, plus 30.6 percent; a keyhole void in a 200 nm gap, coupling length plus 24.1 percent; a gap 20 nm narrower from a stitch, coupling length minus 16.4 percent.">
  <figcaption><span class="capnum">Figure 38.6.</span> <strong>What each step's error costs.</strong> (a) Shift of a 500 × 220 nm strip ring, a rib ring (500 nm, 90 nm slab) and a grating coupler's centre wavelength at one standard deviation of each step: the thickness and width of the wafers of Section 32.5, and an illustrative 2 nm of etch depth and 1° of sidewall angle (bottom width held). Sensitivities from Table 39.2 and Section 39.3. (b) Change of a device's figure of merit for errors of the size the text discusses: the heater \(P_\pi\) of Table 19.1 (re-solved by finite volumes), the \(V_\pi L\) of the 5 × 10¹⁷ cm⁻³ PN junction of Chapter 20 from 0 to 2 V, and the coupling length \(L_x\) of a coupler of two 500 × 220 nm strips 200 nm apart (finite-difference mode solver; the stitch from the femwell gap sensitivity of Chapter 32). Drawn by <code>figsrc/ch37_extra.py</code>, with mode solves from <code>figsrc/ch40_fde.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 38.1 · Which step sets a rib ring's resonance?</div>

A ring modulator uses the 500 nm rib with a 90 nm slab (a 130 nm etch). On the wafers of Section 32.5 the film thickness varies by σ = 1.4 nm and the width by σ = 2.1 nm; take the timed etch as σ = 2 nm, and treat the three as independent. With the rib's sensitivities from Table 39.2 the resonance moves by

$$\sigma_t = 1.83 \times 1.4 = 2.56\ \mathrm{nm}, \qquad \sigma_W = 0.34 \times 2.1 = 0.71\ \mathrm{nm}, \qquad \sigma_e = 0.72 \times 2 = 1.43\ \mathrm{nm},$$

so $$\sigma = \sqrt{2.56^2 + 0.71^2 + 1.43^2} = 3.02$$ nm, or ±9.1 nm at three sigma, nearly three channel spacings of the reference link either way. The thickness carries 72 % of the variance, the etch 23 % and the width only 5 %. A strip ring on the same wafers spreads by $$\sqrt{1.93^2 + 1.24^2} = 2.29$$ nm (±6.9 nm). Drawing the rib's width more carefully would buy almost nothing; the etch is worth asking the foundry about, and the thickness can only be tuned out. The decision: size the heater for ±9 nm (plus the temperature range), use strip rings for passive filters where no junction is needed, and keep the rib for where the junction needs its slab.

</div>

## <span class="secnum">38.8</span>Alignment, gap fill and polishing

**Alignment between layers.** Each mask is aligned to marks made by an earlier one, and the residual error, the **overlay**, places implants, germanium windows, contacts and heaters a little off their drawn positions. For the lateral PN junction of [Chapter 20]({% link chapters/20_eo.md %}) (5 × 10¹⁷ cm⁻³ each side, 0 to 2 V), the depletion edges sweep through the middle of the mode only if the junction sits near the rib's centre. Moving it 50 nm towards the p side raises $$V_\pi L$$ by 9.6 %, 100 nm by 31 %. Moving it towards the n side costs much less (+0.4 % at 50 nm, +3.7 % at 75 nm), because more of the mode then sits in the p-type silicon, whose holes shift the index more per carrier. So the drawn junction belongs about 25 nm towards the n side: an overlay error of ±50 nm then costs at most 3.8 %, against 9.6 % for a centred drawing. Heaters are forgiving. The plain TiN heater of Table 19.1, 2 µm wide and 1.68 µm above the silicon, needs 1.3 % more power when it sits 0.5 µm to one side and 4.0 % at 1 µm; and 100 nm more oxide under it costs 1.8 %. Every PDK turns its overlay into **enclosure** rules (an implant must extend a set distance beyond the rib, a via inside its metal), which is why they look generous.

**Voids in narrow gaps.** Oxide deposited over a narrow, deep gap grows on both walls and can close over the top before the gap is filled, leaving a **void** (a keyhole). The risk grows with the aspect ratio: a 200 nm coupler gap in 220 nm silicon is about 1 : 1, a 100 nm gap 2 : 1, while the shallow teeth of a partially etched grating coupler are wide and easily filled. High-density-plasma deposition, which etches as it deposits, fills better than plain PECVD, and a foundry's minimum gap partly reflects what its cladding fills. A void replaces oxide by air exactly where the two modes of a coupler overlap. For two 500 × 220 nm strips 200 nm apart (coupling length 37.8 µm, as in Chapter 32), a keyhole 100 nm wide and 150 nm tall lengthens the coupling length by 24 %, and a gap that is void from top to bottom by 90 %. A 3 dB coupler drawn for an oxide-filled gap then splits 35 : 65, or 16 : 84.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A coupler gap that the cladding did not fill</div>

A designer narrows every coupler to the minimum gap the electron-beam rules allow, 70 nm, to shorten them. The lithography prints it, but a 70 nm gap between 220 nm walls is more than 3 : 1, and a PECVD cladding (Applied Nanotools' is one) can close over such a gap before filling it. Even a partial void, 100 × 150 nm in a 200 nm gap, lengthens the coupling length by a quarter; in a 70 nm gap the void fills a larger share of the gap, and the couplers come out weaker than any simulation with an oxide gap predicts. The symptom is couplings that fall short of the model by a fixed factor at the smallest gaps and agree at the larger ones. Keep critical gaps well above the minimum unless the foundry has qualified them, include a gap series that spans the range, and look at a cross-section of one coupler before believing a model fitted to the narrowest gaps.

</div>

**Chemical-mechanical polishing.** After the cladding is deposited it follows the topography below, 220 nm high wherever there is silicon. **Chemical-mechanical polishing** (CMP) planarises it with a rotating pad and an abrasive slurry, so that heaters, metals, a second waveguide layer or a bonded III–V or lithium-niobate film can lie flat; direct bonding needs a surface smooth to a fraction of a nanometre. The removal rate depends on the local pattern density: wide open areas **dish** and dense areas **erode**, so the thickness left over the waveguides varies with the layout around them. That is why foundries set minimum and maximum densities and add **fill** ([Section 39.6]({% link chapters/39_variation.md %}#396designing-for-variation), [Chapter 37]({% link chapters/37_verification.md %})) {% include cite.html keys="kahng1999fill" %}, and why the oxide under a heater varies by tens of nanometres or more from one layout to another. A grating coupler under a thinner or thicker cladding sees the reflection from its top surface with a different phase, which changes its efficiency and ripple.

## <span class="secnum">38.9</span>Electron-beam lithography in practice

An electron-beam writer deflects its beam over a **write field**, from tens of micrometres to about a millimetre across depending on the tool and its settings, then moves the stage to the next field. The pattern is cut into fields and each field into trapezoids, which the beam fills by stepping on a grid of a few nanometres.

**Stitching.** Neighbouring fields never meet perfectly: a waveguide that crosses a boundary is offset sideways, or left with a small gap or overlap, by a **stitching error** of a few to a few tens of nanometres. A sideways step of 20 nm in a 500 × 220 nm strip costs 0.03 dB, and 50 nm 0.20 dB (mode overlap, from the finite-difference solver), plus a small reflection. That is small for one crossing, but a long spiral crosses many boundaries, and if the number of crossings grows with length, the stitches add to the slope of a cutback and pass for propagation loss: 0.03 dB per millimetre field is 0.3 dB/cm. Writing strategies matter for the same reason: overlapping or shifted multipass writing averages these errors, and a smaller field helps most {% include cite.html keys="bojko2011" %}.

**Curves on a grid.** The fracturing turns every curve into a staircase of the beam step, on top of the database grid and vertex spacing of the layout itself ([Section 37.5]({% link chapters/37_verification.md %}#375curved-geometry-grids-and-waivers)). The beam's spot and the resist's blur smooth steps of a few nanometres, but a periodic staircase along a ring is a weak grating, which adds backscatter and can split resonances (Section 41.9). Draw curves with vertices spaced finer than the beam step, on the manufacturing grid, and let the foundry's own fracturing and proximity correction do the rest.

**Resist and proximity.** Silicon-photonics electron-beam processes commonly use a negative resist, **hydrogen silsesquioxane** (HSQ): the exposed areas stay after development and become a silicon-oxide-like film that serves directly as the etch mask, with a resolution below 10 nm and smooth edges {% include cite.html keys="grigorescu2009" %}. A negative resist exposes only the silicon that stays, which suits sparse waveguides and keeps writing times down; HSQ's low sensitivity makes large areas slow to write. Proximity correction keeps dense patterns from growing into each other, within limits that the process sets: Applied Nanotools quotes its 60 nm minimum feature and 70 nm minimum spacing for surroundings at most 50 % filled, larger values above that, and warns that large silicon areas next to fine features are hard to correct {% include cite.html keys="antnanosoi" %}.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A ring and its bus in different write fields</div>

A field boundary that runs between a ring and its bus moves one relative to the other by the stitching error. For the 250 nm-gap ring of Table 13.1, where the coupling falls 5.75 times per 100 nm of gap (Chapter 9), a 20 nm stitch that narrows the gap to 230 nm raises κ² from 0.52 % to 0.73 % and cuts the extinction from 11.0 to 7.2 dB; one that widens it to 270 nm gives 0.36 % and 18.8 dB. Ten nanometres moves the extinction to 8.8 or 14.0 dB. Nothing in the layout shows it, and the gap series of Section 41.5 then reads the stitch as a change of loss or coupling. Keep each ring, coupler and grating inside one field where the foundry allows it, and otherwise place copies of critical devices in different parts of the chip, so that a stitch shows up as a difference between copies.

</div>

## <span class="secnum">38.10</span>Measuring what was made

**Linewidth.** A **critical-dimension SEM** (CD-SEM) images the wafer from above and finds the edges of each line, repeatably to a fraction of a nanometre. Which width it reports, the top, the bottom or something between, depends on its edge algorithm and the sidewall: with Applied Nanotools' 88° walls the top and bottom of a 220 nm line differ by 15.4 nm, and with the 82° walls of its earlier process by 62 nm. Since the width that matters optically is the one at mid-height (Section 39.3), CD-SEM readings are calibrated against **cross-sections**, cleaved or cut by a focused ion beam and imaged by SEM or TEM, which also show the sidewall angle, the slab and any voids. openEBL runs have published SEM images of their structures ([Lab 8]({% link labs/lab08_submit.md %})).

**Films.** **Ellipsometry** and **reflectometry** fit the reflected light's polarisation or spectrum with a model of the layer stack, and give the thickness of the silicon film, the buried oxide, the cladding or a nitride layer to a fraction of a nanometre, on unpatterned pads. The SOI supplier maps every wafer this way, and a thickness map is often the first explanation of a wafer map of ring resonances. An **atomic-force microscope** or a stylus profiler measures etch depths and the roughness of exposed surfaces.

**Process-control structures.** A foundry puts **process-control monitors** on every reticle, often in the scribe lanes: sheet-resistance and contact-chain structures for the implants and metals, diodes, heater resistors, overlay marks, and optical structures such as cutbacks, rings of several widths and MZIs. The optical ones measure what the optics actually sees: fitting the effective and group indices of a few test structures recovers the width and thickness with errors of 0.37 and 0.26 nm {% include cite.html keys="xing2018" %}, which is how [Section 41.11]({% link chapters/41_analysis.md %}#4111width-and-thickness-from-the-measured-indices) reads them back from your first chip. For a designer without a foundry's metrology, those structures are the measurement: put them on the chip.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The SOI wafer sets the film thickness, held to a few nanometres across a wafer (σ = 1.4 nm in the model of Section 32.5), and it is felt most: 1.38 nm of ring resonance per nanometre for a strip, 1.83 for a rib, 2.0 for a grating coupler's centre. Lithography and etch set widths and gaps, held to 2–2.6 nm across a wafer and better than 0.6 nm within a chip by a good 193 nm process. A timed partial etch holds its depth only to a few per cent, as large a term as the width for anything with a slab, and the etch chemistry sets a sidewall angle that acts through the width at mid-height. Deposition and polishing set cladding and heater heights to tens of nanometres, worth about 2 % of a heater's $$P_\pi$$ per 100 nm. Overlay places implants and heaters to tens of nanometres, which costs a junction about 10 % of $$V_\pi L$$ per 50 nm towards the p side and a heater almost nothing; and in electron-beam processes, stitching moves whatever crosses a field boundary by tens of nanometres. The decision follows from that order: budget tuning for the thickness (and the etch, for ribs and gratings), make the design tolerant of width, draw junctions offset towards the n side and couplers above the minimum gap and inside one write field, and measure the delivered dimensions with test structures rather than trust the drawing.

</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

- [AIM Photonics / MIT VM-Lab simulation library](https://www.aimphotonics.com/simulation-library) {% include cite.html keys="vmlab" %}

</div>

## Reading

{% include reflist.html keys="chrostowski2015,siew2021,openebl,selvaraja2010,antnanosoi,bojko2011,grigorescu2009,pfeiffer2016,xing2018" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- SOI wafers come from Smart Cut; the film thickness varies by a few nanometres across a wafer.
- DUV lithography gives throughput and repeatability; electron-beam lithography gives resolution and flexibility for prototypes; proximity effects round corners and narrow gaps unless the mask is corrected.
- Process steps: lithography, full and partial etch, cladding, implants, germanium epitaxy, contacts, heaters and metal; each sets some of a device's dimensions, and how well it holds them is the subject of [Chapter 39]({% link chapters/39_variation.md %}).
- MPW runs and openEBL give access without owning a fab. Choose the route by the hardest function: a passive chip needs one etch, and openEBL returns data in about six weeks for no fee; active routes take months and cost tens of thousands of pounds.
- The film thickness (a few nm, 1.4 nm of ring per nm) and a timed partial etch (a few per cent) are held worst for what they move; widths are held to 2–2.6 nm across a wafer and 0.6 nm within a chip; overlay matters for junctions (+10 % $$V_\pi L$$ per 50 nm towards the p side) and hardly for heaters.
- Voids in narrow gaps and stitching between electron-beam write fields change couplers by tens of per cent; keep critical gaps above the minimum and inside one field, and measure what was made with test structures.

</div>

## Check yourself

{% include quiz.html %}
