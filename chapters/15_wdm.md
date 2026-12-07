---
title: "15. WDM Filters and Polarisation Management"
parent: "Part III · Passive Devices"
nav_order: 15
permalink: /part-3/ch15/
chapter: 15
---

# <span class="chapnum">Chapter 15</span>WDM Filters and Polarisation Management

Wavelength-division multiplexing puts many channels on one waveguide, and polarisation devices deal with fibres that scramble polarisation.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- name the WDM grids and what a multiplexer must achieve on them;
- design a ring demultiplexer: free spectral range, bandwidth and crosstalk;
- compare ring rows, MZI lattices, arrayed-waveguide and echelle gratings, and contra-directional couplers;
- explain how polarisation splitters and rotators work;
- describe polarisation-diversity receivers;
- multiplex spatial modes with asymmetric directional couplers, and judge their fabrication sensitivity.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How do you separate the four wavelengths of the reference link with low crosstalk?

</div>

## <span class="secnum">15.1</span>WDM grids and requirements

Wavelength channels follow standard grids ([Figure 15.1](#fig-15-1)). **CWDM** spaces them 20 nm apart (for example 1271, 1291, 1311 and 1331 nm in four-channel data-centre transceivers), loose enough for uncooled lasers and simple filters. **LAN-WDM** uses 800 GHz (about 4.5 nm) spacing near 1310 nm. **DWDM** uses the ITU frequency grid with 100, 50 GHz or finer spacing in the C band {% include cite.html keys="itug694" %}; the reference link uses its 400 GHz (3.2 nm) slots ([Chapter 1]({% link chapters/01_why.md %})). A multiplexer or demultiplexer must pass each channel with low insertion loss and a flat enough passband for the signal (about 50 GHz wide at 50 Gb/s), reject its neighbours (crosstalk below about −20 dB), and stay on its channel over temperature.

<figure id="fig-15-1">
  <img src="{{ '/assets/figs/ch14_grids.svg' | relative_url }}" style="width:600px" alt="Top: a wavelength axis from 1260 to 1570 nm with four CWDM channels 20 nm apart and four LAN-WDM channels about 4.5 nm apart in the O band, and four DWDM channels in the C band. Bottom: the four reference-link channels at 1546.12, 1549.32, 1552.52 and 1555.75 nm, 400 GHz apart, on the 100 GHz ITU grid, each with a shaded 50 GHz signal width, with a frequency axis in terahertz on top">
  <figcaption><span class="capnum">Figure 15.1.</span> <strong>WDM grids.</strong> (a) Four-channel CWDM (20 nm) and LAN-WDM (800 GHz, about 4.5 nm) grids sit in the O band; DWDM channels sit in the C band. (b) The reference link: four channels 400 GHz (3.2 nm) apart on the ITU frequency grid {% include cite.html keys="itug694" %} (ticks every 100 GHz), each shaded over the ≈ 50 GHz (0.4 nm) that a 50 Gb/s NRZ signal occupies. LAN-WDM channels as in IEEE 802.3ba {% include cite.html keys="ieee8023ba" %}. Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">15.2</span>Ring and MZI-lattice multiplexers

A row of add-drop rings on one bus, each tuned to one channel, is the most compact demultiplexer ([Chapter 13]({% link chapters/13_rings.md %}), [Figure 15.2](#fig-15-2)). Each ring drops its channel and passes the others; heaters hold each ring on its channel. A single ring has a Lorentzian drop response,

$$T_\mathrm{drop}(\Delta\lambda) = \frac{T_0}{1 + (2\Delta\lambda/\Delta\lambda_\mathrm{FWHM})^2},$$

which fixes the trade between passband and crosstalk.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 15.1 · A ring demultiplexer for the reference link</div>

**Free spectral range.** For a cyclic four-channel demultiplexer the rings' FSR should be four channel spacings, $$4 \times 3.2 = 12.8$$ nm, so that each ring's next resonance falls one full set of channels away. With $$n_g = 4.18$$, $$L = \lambda^2/(n_g\,\mathrm{FSR}) = 2.4025/(4.18 \times 0.0128) = 44.9$$ µm: a radius of 7.15 µm.

**Bandwidth and crosstalk.** For −20 dB of rejection of the neighbouring channel 3.2 nm away, $$(2 \times 3.2/\Delta\lambda_\mathrm{FWHM})^2 = 99$$, so $$\Delta\lambda_\mathrm{FWHM} \le 0.64$$ nm, a loaded Q of about 2400. A 50 Gb/s NRZ signal occupies about 0.4 nm, so a 0.6 nm passband passes it, though not for free: the narrow drop ring slows the edges enough to close the eye by about 1 dB, which the driver's equalisation recovers ([Lab 12]({% link labs/lab12_link.md %})). Such a low Q means a strongly over-coupled ring: 14.5 % of the power must cross each coupler ($$\kappa^2 = 14.5$$ %, with κ the dimensionless field coupling of Chapter 13, not Chapter 9's coupling per unit length), which a ring touching a straight bus would reach only with a gap of about 37 nm, so the couplers are racetracks or pulley couplers ([Chapter 9]({% link chapters/09_couplers.md %})). The strong coupling also keeps the drop loss low.


{% include try-playground.html q="circuit=adddrop" text="Tune an add-drop ring in the Photonics Playground (Circuits tab)" %}
</div>

<figure id="fig-15-2">
  <img src="{{ '/assets/figs/ch14_demux.svg' | relative_url }}" style="width:600px" alt="Top: layout to scale of four add-drop rings of 7.15 micrometre radius along one bus waveguide, each with a heater arc over it and a drop waveguide leading to a germanium photodiode, labelled with the four channel wavelengths. Bottom: the drop-port spectra of the four rings from 1531 to 1571 nm in decibels, each peaking at its channel and again 12.8 nm away, with a dashed line at minus 20 dB">
  <figcaption><span class="capnum">Figure 15.2.</span> <strong>A four-ring demultiplexer for the reference link.</strong> (a) Layout to scale: four add-drop rings of 7.15 µm radius (\(L = 44.9\) µm) on one bus, each with a heater and a drop waveguide to a 15 × 4 µm germanium photodiode; the coupling gaps are too narrow to see. Heaters, or radii stepped by about 25 nm, put each ring on its channel. (b) The four drop ports, cascaded along the bus, with symmetric couplers of \(\kappa^2 = 14.5\) % (FWHM 0.64 nm, \(Q_L \approx 2400\)) and 2 dB/cm. Each ring's next resonance falls one FSR, 12.8 nm, away, on an empty grid slot. Because the response is periodic, the first ring passes its neighbour λ\(_2\) and, through its next order, λ\(_4\) at −19 dB, a little more than the Lorentzian estimate of −20 dB. Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

**Try it.** The rings of Figure 15.2 on one bus, with their heaters. Lower κ² until the worst crosstalk meets −20 dB; switch the heaters off and warm the chip from 20 to 70 °C to watch the rings drift across their channels; then lock them again, to their own channels or to the nearest ones, and compare the heater power. Pick a channel to see its light leave the bus at its ring.

{% include demos/demux.html %}

The Lorentzian's slow roll-off is the weakness of single rings. **Second- and higher-order filters** (two or more coupled rings) give flat tops and much steeper skirts ([Figure 15.3](#fig-15-3)). **MZI lattices** ([Chapter 11]({% link chapters/11_mzi.md %})) do the same with cascaded interferometers: an interleaver splits odd and even channels, and a tree of them separates many.

<figure id="fig-15-3">
  <img src="{{ '/assets/figs/ch14_flattop.svg' | relative_url }}" style="width:600px" alt="Left: drop-port transmission in decibels against detuning for first, second and third order maximally flat filters with the same 0.64 nm bandwidth, rejecting the neighbouring channel 3.2 nm away by 20, 40 and 60 dB. Right: the same responses within 0.6 nm of the channel, where the higher orders are flatter across a shaded 0.4 nm signal band">
  <figcaption><span class="capnum">Figure 15.3.</span> <strong>Lorentzian against flat-top channels.</strong> Ideal maximally flat (Butterworth) drop responses of order 1 (one ring: the Lorentzian of Worked Example 15.1), 2 and 3 (two and three coupled rings), all 0.64 nm wide at −3 dB. (a) The neighbouring channel, 3.2 nm away, is rejected by 20, 40 and 60 dB. (b) Across the ≈ 0.4 nm of a 50 Gb/s NRZ signal (shaded) the single ring loses up to 1.4 dB at the band edges, the third-order filter 0.24 dB. Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

{% include try-playground.html q="circuit=ringdemux" text="Run this four-channel ring demultiplexer in the Photonics Playground: 3.2 nm channels, each ring a quarter FSR from the last (Circuits tab)" %}

{% include try-playground.html q="circuit=ring2nd" text="Couple two rings into a second-order, flat-topped filter in the Photonics Playground (Circuits tab)" %}

## <span class="secnum">15.3</span>Arrayed-waveguide and echelle gratings

For many channels, dispersive devices scale better. An **arrayed-waveguide grating** (AWG, [Figure 15.4a](#fig-15-4)) splits the light in a free-propagation region into an array of waveguides whose lengths increase in equal steps; at the far side they interfere like a diffraction grating, and each wavelength focuses onto a different output waveguide {% include cite.html keys="okamoto" %}. An **echelle grating** ([Figure 15.4b](#fig-15-4)) does the same with an etched reflective grating in a slab. Both demultiplex tens of channels in one device, with passive, flat-ish passbands, but they are larger than rings and sensitive to phase errors in silicon's high-contrast waveguides, which raise crosstalk.

A **contra-directional coupler** ([Chapter 14]({% link chapters/14_bragg.md %}), Section 14.7) is a fourth option: a grating between two dissimilar waveguides couples one band into the backward-travelling mode of the other, so each coupler drops a single band with no free spectral range to manage. It is a few hundred micrometres long, and its band is set by the grating period and the waveguide widths, so it moves with fabrication like a Bragg grating. One per channel, cascaded like the rings of Figure 15.2, makes a demultiplexer whose passbands can be made flat-topped by apodising the grating.

<figure id="fig-15-4">
  <img src="{{ '/assets/figs/ch14_awg.svg' | relative_url }}" style="width:600px" alt="Left: schematic of an arrayed-waveguide grating, an input waveguide, a fan-shaped free-propagation region, nine nested semicircular array waveguides of increasing length, a second free-propagation region and four output waveguides labelled lambda 1 to 4. Right: schematic of an echelle grating, a slab region with input and output waveguides on one side and a curved, saw-toothed reflecting grating on the other, with rays from the input reflected to different outputs for two wavelengths">
  <figcaption><span class="capnum">Figure 15.4.</span> <strong>Dispersive demultiplexers</strong> (schematics, not to scale). (a) Arrayed-waveguide grating: the first free-propagation region spreads the input over the array, whose waveguides grow longer in equal steps ΔL; the second region focuses each wavelength onto its own output. (b) Echelle grating: an etched, reflecting grating, curved to focus, sends each wavelength from the input back to its own output along the same edge of the slab. Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

{% include try-playground.html q="circuit=awgrx" text="Send a fibre’s light through a four-channel AWG onto four photodiodes in the Photonics Playground (Circuits tab)" %}

## <span class="secnum">15.4</span>Crosstalk, flat-top responses and tuning

In practice a demultiplexer's crosstalk is set less by its ideal response than by imperfections: phase errors in AWGs, side lobes, backscatter in rings and the thermal drift of every resonant device. Ring-based WDM therefore depends on **control**: each ring needs a heater and a monitor (a photodiode tap or the drop signal itself) in a feedback loop that keeps it locked to its laser line ([Chapter 19]({% link chapters/19_thermal.md %})). Because silicon rings drift by about 75 pm/K, a 50 K range moves them by more than one 3.2 nm channel; schemes that let each ring lock to whichever channel is nearest, then reassign channels in the electronics, save heater power.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Rings drawn on their channels</div>

A heater can only push a ring towards the red: by 0.25 nm/mW for the rings of Figure 15.2, a whole 12.8 nm FSR for 51.2 mW ([Chapter 19]({% link chapters/19_thermal.md %})). Draw the rings exactly on their channels and, since fabrication scatters them both ways, about half land red of their channels and cannot come back: a ring 0.5 nm red needs $$(12.8 - 0.5)/0.25 = 49$$ mW to reach its own channel one FSR further on, where a ring 0.5 nm blue needs 2 mW. Draw the rings blue of their channels by the expected spread (the demo above draws them 2 nm blue), or let each ring lock to the nearest channel and reassign the channels in the electronics.

</div>

## <span class="secnum">15.5</span>Polarisation splitters and rotators

A silicon strip is strongly birefringent ([Chapter 6]({% link chapters/06_soi.md %})), and grating couplers accept one polarisation only, but light arriving from a standard fibre has an unknown, drifting polarisation ([Chapter 2]({% link chapters/02_em.md %})). Two devices handle it:

- **Polarisation splitters** separate TE and TM. A common design is an asymmetric directional coupler phase-matched for TM but not TE: TM crosses to the second waveguide while TE stays.
- **Polarisation rotators** turn TM into TE. In silicon the usual trick uses mode hybridisation: in a waveguide with a vertically asymmetric cross-section (a partial etch or a different upper cladding), the TM0 mode and the TE1 mode exchange character along an adiabatic taper, so TM0 becomes TE1; an asymmetric coupler then converts TE1 in the wide guide into TE0 in a narrow one ([Chapter 8]({% link chapters/08_bends.md %})). Together this is a **polarisation splitter-rotator** (PSR, [Figure 15.5](#fig-15-5)).

<figure id="fig-15-5">
  <img src="{{ '/assets/figs/ch14_psr.svg' | relative_url }}" style="width:600px" alt="Schematic top view of a polarisation splitter-rotator: a strip carrying TE0 and TM0 enters a bilevel taper with a partially etched slab on both sides, where TM0 becomes TE1, continues as a wide strip, and passes an asymmetric directional coupler where TE1 crosses into the TE0 mode of a narrow waveguide that bends away, while TE0 continues straight on; below, cross-sections A, B and C of the strip, the rib and the two coupled strips">
  <figcaption><span class="capnum">Figure 15.5.</span> <strong>A polarisation splitter-rotator</strong> (top view schematic, not to scale; cross-sections A–C to scale with illustrative widths). TE0 passes straight through. TM0 turns into TE1 in the bilevel taper, where the partially etched slab at the bottom of the guide (cross-section B) breaks its up-down symmetry; the asymmetric coupler then hands TE1 of the wide guide to TE0 of the narrow one, whose width is chosen to phase-match it. Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

{% include try-playground.html q="circuit=psrrx" text="Split and rotate the fibre’s polarisations in the Photonics Playground (Circuits tab)" %}

{% include try-playground.html q="circuit=polfilter" text="Filter both polarisations alike with two splitter-rotators and two rings in the Photonics Playground (Circuits tab)" %}

## <span class="secnum">15.6</span>Polarisation diversity

A **polarisation-diversity** receiver ([Figure 15.6](#fig-15-6)) splits the incoming light into its two polarisations, rotates one, and processes both copies on identical TE circuits, adding the detected signals at the end. A **two-dimensional grating coupler** does the splitting and rotation in one step: it couples the two fibre polarisations into two orthogonal TE waveguides. The cost is a doubled circuit and the need for the two paths to match. [Section 16.8]({% link chapters/16_gc.md %}#168polarisation-diversity-with-2d-grating-couplers) draws a circuit between two 2D couplers and compares it with an edge coupler and splitter-rotator: the loss, the PDL that mismatched rings cause, the bandwidth, and what doubling the reference link's demultiplexer costs.

<figure id="fig-15-6">
  <img src="{{ '/assets/figs/ch14_diversity.svg' | relative_url }}" style="width:600px" alt="Two block diagrams. Top: fibre light of any polarisation enters an edge coupler and polarisation splitter-rotator, whose two TE outputs pass through two identical TE circuits to two photodiodes whose currents are summed into the data. Bottom: the same with a two-dimensional grating coupler in place of the edge coupler and splitter-rotator">
  <figcaption><span class="capnum">Figure 15.6.</span> <strong>Polarisation diversity.</strong> (a) An edge coupler and a polarisation splitter-rotator turn the two fibre polarisations into two TE signals; (b) a two-dimensional grating coupler does both in one element. Each copy passes through an identical TE circuit and the two photocurrents are added (one channel shown). Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Reference-link choice</div>

Ring demultiplexer: four add-drop rings of about 7.15 µm radius (FSR 12.8 nm), over-coupled to a loaded Q of about 2400 (0.64 nm passband) for about −20 dB adjacent-channel rejection (−19 dB once each ring's next order is counted; a slightly higher Q gains the last decibel), each with a heater and a locking loop. TE only; the receiver uses a TE grating coupler and polarisation-maintaining fibre in the lab.

</div>

## <span class="secnum">15.7</span>Mode-division multiplexing

Wavelength and polarisation are two ways to share a waveguide. Its spatial modes are a third. A waveguide wide enough for several modes can carry an independent channel on each, provided the modes are put on and taken off without mixing. This is **mode-division multiplexing** (MDM) {% include cite.html keys="luo2014,li2019mm" %}.

**The asymmetric directional coupler.** A directional coupler transfers power completely only between phase-matched modes ([Chapter 9]({% link chapters/09_couplers.md %})). Make one guide narrow and single-mode and the other wide, and the narrow guide's TE0 can be phase-matched to the wide guide's TE1. With the femwell sweep of [Chapter 6]({% link chapters/06_soi.md %}), TE0 of a 0.45 µm strip ($$n_\mathrm{eff}$$ = 2.354) matches TE1 of a 0.93 µm strip ([Figure 15.7](#fig-15-7)a). Light in the narrow guide's TE0 crosses into the bus as TE1. The bus's own TE0, with $$n_\mathrm{eff}$$ near 2.73, is far from any match and passes untouched. A coupler matched to TE2 adds a third channel, and a mirror-image coupler takes each mode off at the far end ([Figure 15.7](#fig-15-7)b).

<figure id="fig-15-7">
  <img src="{{ '/assets/figs/ch14_mdm.svg' | relative_url }}" style="width:620px" alt="a: effective index at 1550 nanometres of the TE0, TE1 and TE2 modes and the TM0 mode of 220 nanometre silicon strips against width from 0.25 to 1 micrometre; a horizontal line at the TE0 index of a 0.45 micrometre strip crosses the TE1 curve at 0.93 micrometres. b: schematic of a two-mode link: a narrow access waveguide couples onto a multimode bus as TE1 through an asymmetric directional coupler, the bus carries TE0 and TE1 together, and a mirror-image coupler takes TE1 off again">
  <figcaption><span class="capnum">Figure 15.7.</span> <strong>Mode-division multiplexing with asymmetric couplers.</strong> (a) Effective indices of 220 nm silicon strips at 1550 nm, from the femwell sweep of Chapter 6: TE1 of a 0.93 µm strip has the index of TE0 in a 0.45 µm strip (dotted line), so a coupler between them transfers one into the other. (b) Schematic: the mux puts channel 2 onto the bus as TE1, beside channel 1 in TE0, and the demux takes it off again. Drawn by <code>figsrc/ch14_figs.py</code>.</figcaption>
</figure>

**Tolerances.** Phase matching between unlike guides is sensitive to fabrication. The two modes' indices change with width at different rates, 2.18 and 1.10 per micrometre here. So a 10 nm width error common to both guides detunes them by $$\Delta n \approx 0.011$$, comparable to the coupling across a typical gap. Tapered asymmetric couplers sweep through the phase-matching point along their length; like the adiabatic couplers of Section 9.5, they trade length for tolerance. Bends and crossings in the bus must be multimode designs too, such as Euler bends ([Chapter 8]({% link chapters/08_bends.md %})), because a sharp bend converts TE1 into TE0.

**Where MDM helps.** On a chip, MDM multiplies a waveguide's capacity without more lasers. Each mode can carry its own set of WDM wavelengths, so the channels multiply as modes × wavelengths. Luo et al. showed this with ring-based mode multiplexers that select a mode and a wavelength together {% include cite.html keys="luo2014" %}. Off the chip, few-mode and multicore fibres are studied for the same reason.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

With four first-order add-drop rings on one bus, one per channel. Their FSR must be four channel spacings, 12.8 nm, so that each ring's next resonance falls on an empty slot: $$L = 44.9$$ µm, a radius of 7.15 µm with $$n_g = 4.18$$. For −20 dB from the channel 3.2 nm away, the Lorentzian needs a FWHM of at most 0.64 nm, $$Q_L \approx 2400$$, which takes $$\kappa^2 = 14.5$$ % at each coupler: a racetrack or pulley coupler, since a ring touching a straight bus would need a 37 nm gap. Each ring's next order brings the worst neighbour to −19 dB, and a slightly higher Q gains the last decibel; the narrow drop closes the eye by about 1 dB, which the driver's equalisation recovers. The rings must then be held on their channels against a drift of about 75 pm/K and a die-to-die spread of several nanometres, so each gets a heater, is drawn blue of its channel, and is locked by a loop. If −20 dB is not enough, two coupled rings per channel reject the neighbour by 40 dB at the same bandwidth; for tens of channels, an AWG or an echelle grating scales better. For the reference link, the decision is the first-order ring row.

</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

- [VM-Lab: asymmetric directional coupler / mode converter](https://s3.amazonaws.com/fip-13/Mode-Converter/index.html) {% include cite.html keys="vmlab" %}

</div>

## Reading

{% include reflist.html keys="okamoto,chrostowski2015,bogaerts2012,itug694,luo2014,li2019mm" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- WDM grids: CWDM (20 nm), LAN-WDM (800 GHz), DWDM (ITU grid, 400 GHz to 50 GHz and below).
- A four-channel ring demultiplexer on a 3.2 nm grid needs rings of FSR 12.8 nm (R ≈ 7.15 µm) and a loaded Q of about 2400 for about −20 dB crosstalk (−19 dB once the rings' next orders are counted).
- Higher-order rings and MZI lattices flatten the passband and sharpen the skirts; AWGs and echelles scale to many channels.
- Every resonant demultiplexer needs heaters and locking loops against thermal drift.
- Polarisation splitter-rotators and 2D grating couplers make silicon circuits work with fibre's arbitrary polarisation.
- Mode-division multiplexing puts channels on the modes of a wide guide: a 0.45 µm strip's TE0 phase-matches TE1 of a 0.93 µm bus. The match is sensitive to width (Δn ≈ 0.011 for 10 nm), so tapered couplers and multimode bends are used.

</div>

## Check yourself

{% include quiz.html %}
