---
title: "18. Fibre Arrays, Photonic Wire Bonds and Packaging"
parent: "Part IV · Coupling and Packaging"
nav_order: 18
permalink: /part-4/ch18/
chapter: 18
---

# <span class="chapnum">Chapter 18</span>Fibre Arrays, Photonic Wire Bonds and Packaging

Much of a photonic chip's cost is in getting light in and out reliably; this chapter is about the hardware that does it.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- describe fibre arrays: V-grooves, 127 µm pitch, polish angle, PM fibres;
- lay out couplers for a fibre array, with loopbacks and test labels;
- derive alignment tolerances from Gaussian overlap, and compare search algorithms;
- describe fibre attach, photonic wire bonds and 3D-printed micro-optics;
- design facet-attached microlenses for an edge coupler and a fibre array, and explain how they are printed;
- outline laser attach, co-packaged optics and design-for-packaging rules;
- size wire bonds, ribbons and flip-chip bumps for a fast electrical lane, and route its RF and DC lines.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How tolerant is a coupling interface, and how do you find the peak quickly?

</div>

## <span class="secnum">18.1</span>Fibre arrays

A **fibre array** holds several fibres in precise, parallel positions. The fibres are stripped to their 125 µm glass cladding and laid in **V-grooves**, etched in silicon (where the crystal planes give walls at exactly 54.7°) or machined in glass. A lid is glued on top and the end face is polished. The groove pitch is usually **127 µm**, just over one cladding diameter, so that neighbouring fibres do not touch; arrays with 250 µm pitch carry fibres with their coating left on. The grooves place each core within a fraction of a micrometre of its nominal position, so a whole row of couplers on the chip can be aligned at once ([Figure 18.1](#fig-18-1)).

<figure id="fig-18-1">
  <img src="{{ '/assets/figs/ch17_vgroove.svg' | relative_url }}" style="width:600px" alt="To-scale cross-section of an eight-fibre array: 125 micrometre fibres with 8.2 micrometre cores resting in V-grooves etched in silicon on a 127 micrometre pitch, groove walls at 54.7 degrees, a glass lid pressed on top and epoxy filling the gaps">
  <figcaption><span class="capnum">Figure 18.1.</span> <strong>An eight-fibre V-groove array in cross-section, to scale.</strong> Fibres stripped to their 125 µm cladding (core 8.2 µm) {% include cite.html keys="itug652" %} lie in grooves etched in silicon on a 127 µm pitch, 2 µm apart. The groove walls are {111} crystal planes at 54.7° to the surface; with 120 µm openings (illustrative) the grooves are 85 µm deep and each fibre centre sits 23 µm above the surface, so a glass lid pressed onto the fibres and epoxy hold them. The lid and chip thicknesses are illustrative. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

For grating couplers the array meets the chip at the coupler's angle, about 8° from vertical ([Chapter 16]({% link chapters/16_gc.md %})). Its end face is **polished at that angle**, so that the face is parallel to the chip and every fibre sits at the same height. Because the face is flat, the light refracts as it leaves the glass: an array polished at 8° launches at about 11.6° in air, so a coupler designed for a cleaved fibre at 8° in air (Worked Example 16.1) needs fibres polished at about 5.5°, or a design for the steeper beam. Low-profile arrays instead polish the fibres at about 40° and use total internal reflection at the polished face to turn the light through about 80–85°, so the array can lie flat on the chip ([Figure 18.2](#fig-18-2)). For edge couplers the array butts against the polished chip facet ([Chapter 17]({% link chapters/17_edge.md %})).

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">An 8° array is not an 8° beam</div>

Order a standard array polished at 8° for the coupler of Worked Example 16.1, which was designed for a fibre at 8° in air, and the light reaches the chip as if from 11.6°. The coupler's beam turns by 0.125° per nanometre ([Section 16.4]({% link chapters/16_gc.md %}#164bandwidth-and-polarisation)), so its peak moves 29 nm to the blue, to about 1521 nm, and at 1550 nm the 3.6° error costs 1.9 dB per coupler: a −3.0 dB coupler becomes a −4.9 dB one, and a loopback loses twice that. Index-matching epoxy in the gap does not help, because $$n\sin\theta$$ is the same in every flat layer. Specify the angle in air when the coupler is designed, then order the array polished to give it: about 5.5° for 8° in air.

</div>

<figure id="fig-18-2">
  <img src="{{ '/assets/figs/ch17_arrays.svg' | relative_url }}" style="width:600px" alt="Two schematic side views of fibre arrays over a grating coupler. a: fibres held at 8 degrees from vertical between a V-groove chip and a lid, the end face polished parallel to the chip, the beam refracting to 11.6 degrees in the air gap. b: a low-profile array lying flat, its fibre end polished at 41 degrees so that total internal reflection sends the light down at 8 degrees from vertical">
  <figcaption><span class="capnum">Figure 18.2.</span> <strong>Fibre arrays over grating couplers (schematic, angles to scale).</strong> (a) Fibres held at 8° from the vertical with the end face polished parallel to the chip. Because the face is flat, the light refracts as it leaves the glass, \(\sin\theta_\mathrm{air} = 1.444\sin 8°\): it crosses an air gap at 11.6° and reaches the oxide at 8° again. Filling the gap with index-matching epoxy removes the reflections but not the tilt, since \(n\sin\theta\) is the same in every flat layer; so the coupler is designed for the angle the light actually has, or the fibres are polished at about 5.5°. (b) A low-profile array lies flat; its fibres end in a face polished at about 41°, where total internal reflection (incidence 49°, beyond silica's 43.8° critical angle in air) turns the light down at 8° from the vertical inside the glass, 11.6° once it leaves into air (a 42° polish would give 8° in air). Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

Grating couplers accept one polarisation. A standard fibre scrambles polarisation, so test arrays often use **polarisation-maintaining (PM) fibres**, whose stress rods hold linearly polarised light along one axis. The rods are aligned to the grooves, so every fibre delivers TE light to its coupler.

**How precise is an array?** Array makers quote each core within about ±0.5 µm of its place on the 127 µm grid ([Figure 18.3](#fig-18-3)a). The grooves are lithographic, so most of the error comes from the fibres. In a {111} groove a fibre's centre rises by 1.73 times any increase in its radius: a fibre 1 µm thicker than its neighbour sits 0.87 µm higher, and a groove 1 µm narrower lifts its fibre by 0.71 µm. G.652 allows a core to sit up to 0.6 µm from the centre of its cladding {% include cite.html keys="itug652" %}, so the fibres of one array must match each other more closely than the standard requires. An error shared by every fibre is removed by the alignment; only the differences between fibres cost light. What ±0.5 µm costs depends on the two modes ([Figure 18.3](#fig-18-3)d): 0.05 dB for SMF-28 over a grating coupler, whose 1 dB radius is 2.35 µm, but 0.22 dB for a UHNA fibre (4.0 µm mode) on an edge coupler with a 4.8 µm spot, whose 1 dB radius is only 1.06 µm.

**The gap.** Over a grating, the polished face of the array stands some tens of micrometres above the chip ([Figure 18.3](#fig-18-3)b). The beam leaves each core at 11.6° in air, so it walks sideways as it crosses the gap: 2.1 µm across 10 µm, 6.2 µm across 30 µm. When the coupler is aligned, the core therefore sits that far from the coupler's centre. The beam also spreads, from 10.4 to 11.9 µm across 30 µm, and against the coupler's 9.2 µm spot the gap costs 0.05 dB at 10 µm, 0.39 dB at 30 µm and 1.0 dB at 50 µm.

**Which way the rods point.** In a PANDA fibre the slow axis runs through the two stress rods ([Figure 18.3](#fig-18-3)c). A grating coupler's TE mode has its field along the grating lines, and in a column of couplers those lines run along the column, which is also the row of fibres. So the rods lie side by side along the row, parallel to the V-groove chip. An angle error $$\varphi$$ sends a fraction $$\sin^2\varphi$$ of the light into TM, which the grating rejects: 3° costs 0.01 dB, and an error of 5.7° (a polarisation extinction of 20 dB) costs 0.04 dB.

<figure id="fig-18-3">
  <img src="{{ '/assets/figs/ch17_fadetail.svg' | relative_url }}" style="width:640px" alt="Four panels. a: to-scale end view of two fibres in silicon V-grooves under a lid with epoxy, one core magnified eight times showing the 8.2 micrometre core, the 10.4 micrometre mode circle and a red 0.5 micrometre tolerance zone. b: to-scale side view of a fibre polished at 8 degrees above a grating coupler: the beam leaves at 11.6 degrees in a 30 micrometre air gap, walks 6.2 micrometres sideways and spreads to 11.9 micrometres. c: end view of two PANDA fibres with their stress rods side by side along the row and red arrows for the slow axis, beside a top view of two grating couplers 127 micrometres apart with the TE field along the grating lines. d: to-scale circles of an SMF-28 mode on a 9.2 micrometre grating spot and of a 4 micrometre UHNA mode on a 4.8 micrometre edge-coupler spot, with 1 dB offset circles of 2.35 and 1.06 micrometres and the 0.5 micrometre tolerance, which costs 0.05 and 0.22 dB">
  <figcaption><span class="capnum">Figure 18.3.</span> <strong>A fibre array in detail.</strong> (a) Two fibres of a V-groove array, to scale, with one core magnified eight times: each core must sit within about ±0.5 µm (red) of its place on the 127 µm grid; its 10.4 µm mode is wider than the 8.2 µm core. (b) A fibre polished at 8° over a grating coupler, to scale: the beam refracts to 11.6° in a 30 µm air gap, walks 6.2 µm sideways and spreads from 10.4 to 11.9 µm (the silicon is drawn thicker). (c) PANDA polarisation-maintaining fibres with their stress rods side by side along the row, so that the slow axis lies along the grating lines, the TE direction of the couplers (rods and grating teeth illustrative). (d) The 1/e² circles of the fibre mode (blue) and the coupler's spot (dashed), with the 1 dB offset (dotted) and the ±0.5 µm core tolerance (red). SMF-28 on a 9.2 µm grating spot overlaps 98.5 % and loses 0.05 dB at 0.5 µm. A UHNA fibre on the 4.8 µm spot of a 160 nm edge-coupler tip overlaps 97 % as Gaussians (91 % for the real mode, Table 17.1) and loses 0.22 dB. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

The layout on the chip must match the array ([Figure 18.9](#fig-18-9)): couplers on the 127 µm grid, all facing the same way, and a **loopback**, the two outermost couplers joined by a waveguide. The loopback is aligned first: when its power peaks, the whole array is aligned, because the other fibres share its rigid geometry. Only the array's own errors remain. A pitch error of 0.3 µm per gap leaves the two outer fibres of an eight-fibre array 1.05 µm off, and 0.20 dB down, once the loopback has peaked; cores scattered within ±0.5 µm leave the worst of the eight channels typically 0.07 dB down.

## <span class="secnum">18.2</span>Alignment

**Tolerances from Gaussian overlap.** The coupling between two Gaussian modes of 1/e² radii $$w_1$$ and $$w_2$$, offset laterally by $$d$$ or tilted by $$\theta$$ in a medium of index $$n$$, follows from their overlap integral ([Chapter 3]({% link chapters/03_gaussian.md %})) {% include cite.html keys="kogelnik1966" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Misalignment loss of two Gaussian modes</div>

$$\eta = \left(\frac{2w_1w_2}{w_1^2 + w_2^2}\right)^2 \exp\!\left(-\frac{2d^2}{w_1^2 + w_2^2}\right) \exp\!\left(-\frac{2\pi^2n^2\theta^2}{\lambda^2}\,\frac{w_1^2w_2^2}{w_1^2 + w_2^2}\right)$$

</div>

**Where it comes from.** Both modes are Gaussian, with their waists in the same plane, so the overlap splits into one integral across each direction. Across the direction of the offset and the tilt, with $$k = 2\pi n/\lambda$$ and the tilt as a linear phase $$e^{jk\theta x}$$ (θ small; it is a beam tilt here, not the coupling angle of Chapter 11),

$$\eta_x = \frac{\left\lvert\int e^{-x^2/w_1^2}\,e^{-(x - d)^2/w_2^2}\,e^{jk\theta x}\,\mathrm{d}x\right\rvert^2}{\int e^{-2x^2/w_1^2}\,\mathrm{d}x\int e^{-2x^2/w_2^2}\,\mathrm{d}x}.$$

The exponent in the numerator is $$-px^2 + qx - d^2/w_2^2$$, with $$p = (w_1^2 + w_2^2)/(w_1^2w_2^2)$$ and $$q = 2d/w_2^2 + jk\theta$$, and completing the square gives $$\int e^{-px^2 + qx}\,\mathrm{d}x = \sqrt{\pi/p}\;e^{q^2/4p}$$. The imaginary part of $$q^2/4p$$ is only a phase, and what is left is

$$\eta_x = \frac{2w_1w_2}{w_1^2 + w_2^2}\exp\!\left(-\frac{2d^2}{w_1^2 + w_2^2}\right)\exp\!\left(-\frac{k^2\theta^2}{2}\,\frac{w_1^2w_2^2}{w_1^2 + w_2^2}\right).$$

Across the other direction only the size mismatch remains, $$\eta_y = 2w_1w_2/(w_1^2 + w_2^2)$$. Their product, with $$k^2/2 = 2\pi^2n^2/\lambda^2$$, is the key equation. Setting the offset term to −1 dB, $$2d^2/(w_1^2 + w_2^2) = 0.1\ln 10$$, gives the 1 dB offset $$d_\mathrm{1dB} = \sqrt{0.115\,(w_1^2 + w_2^2)}$$: tolerance grows with the mode size. The tilt term is the reverse: a large mode has a narrow far field, so it is sensitive to angle. A gap between the two waists adds a third loss, because the beam spreads over a Rayleigh range $$z_R = \pi nw^2/\lambda$$ ([Chapter 3]({% link chapters/03_gaussian.md %})).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 18.1 · Grating against edge coupling</div>

A fibre over a grating coupler: $$w_1 = 5.2$$ µm (SMF-28) and $$w_2 \approx 4.6$$ µm (the coupler's beam). Then $$d_\mathrm{1dB} = \sqrt{0.115 \times (27.0 + 21.2)} = 2.35$$ µm, and a gap of 10 µm in air costs only 0.05 dB. A lensed fibre on an inverse taper, both with 2.5 µm spots ($$w = 1.25$$ µm), gives $$d_\mathrm{1dB} = \sqrt{0.115 \times 3.1} = 0.60$$ µm, four times tighter; its Rayleigh range in air is only 3.2 µm, so a 3 µm gap already costs 0.9 dB. For an array, rotation adds up along its length. The two outer fibres of an eight-fibre array are 7 × 127 = 889 µm apart, so a rotation of 2.35/889 rad = 0.15° costs the outer coupler 1 dB with gratings, and only 0.04° with small edge spots.

</div>

**Try it.** Choose a preset and move the fibre off its peak in offset, tilt and gap; the curves show how fast the coupling falls along each axis.

{% include demos/couple.html %}

**Finding the peak.** Far from a coupler the power meter reads only noise, so there is no gradient to follow. Alignment therefore runs in two phases. **First light** comes from a blind search, typically a spiral whose pitch is smaller than the mode diameter. Then **optimisation** climbs the gradient: hill-climbing in steps that halve as the peak approaches, or gradient and model-fitting methods that fit a Gaussian to a few measured points and jump to its centre. Automated test stations add the angles, the gap and the rotation of the array, and align input and output together through a loopback. With a calibrated stage and a known chip position, the first-light search can be skipped altogether, which is what makes wafer-scale testing fast ([Chapter 40]({% link chapters/40_testing.md %})).

**Try it.** Find the peak with as few moves as possible, then let the automatic spiral and hill-climb do it. Then switch to the whole array, and see what aligning the loopback fixes and what it leaves.

{% include demos/align.html %}

## <span class="secnum">18.3</span>Attaching fibres

To make a permanent package, the aligned array is glued to the chip, usually with a **UV-curable epoxy** that hardens in seconds once the alignment is right. Three things then matter {% include cite.html keys="carroll2016" %}:

- **Shrinkage.** The epoxy shrinks as it cures and can pull the fibre by up to a micrometre or so, which is serious for edge coupling with sub-micrometre tolerances. Assemblers pre-offset the fibre, use thin bond lines and low-shrinkage adhesives, or keep the power monitored and correct during the cure.
- **The optical path.** An index-matched epoxy in the gap removes the facet reflections and lengthens the Rayleigh range; an epoxy outside the path holds the array mechanically and keeps the optical gap clean.
- **Reliability.** The bond must hold the alignment through temperature cycles, humidity and years of service. Passive optical components are qualified against standards such as Telcordia GR-1221.

## <span class="secnum">18.4</span>Photonic wire bonds and micro-optics

Active alignment with sub-micrometre precision is slow and expensive. **Photonic wire bonds** remove it. The chip and fibre are fixed roughly in place, the actual positions of their waveguide ends are measured with a camera, and a polymer waveguide is written between them in three dimensions by two-photon lithography. Its shape follows whatever path is needed ([Figure 18.4](#fig-18-4)) {% include cite.html keys="lindenmann2012" %}. The same technique prints **free-form micro-optics** directly onto facets: lenses and mirrors that reshape and redirect the beam of a laser or a fibre. Coupling efficiencies up to 88 % between an InP laser and a single-mode fibre have been reported this way {% include cite.html keys="dietrich2018" %}. Both relax the alignment from sub-micrometre to a few micrometres and suit hybrid assemblies of chips from different platforms. Lenses printed on the facets before assembly are the subject of the next section.

<figure id="fig-18-4">
  <img src="{{ '/assets/figs/ch17_pwb.svg' | relative_url }}" style="width:600px" alt="Two schematic side views. a: an InP laser and a silicon chip on a common submount joined by an arched polymer waveguide, a photonic wire bond, from the laser's active region to the silicon waveguide. b: a laser with a printed lens on its facet and a fibre with a printed lens on its end, the beam widened in the gap between them">
  <figcaption><span class="capnum">Figure 18.4.</span> <strong>A photonic wire bond and printed micro-optics (schematic).</strong> (a) An InP laser and a silicon chip are fixed on a submount without precise alignment; a polymer waveguide written in three dimensions by two-photon lithography joins the laser's active region to the silicon waveguide wherever they actually are. (b) Lenses printed on a laser facet and on a fibre end widen the beam in the gap, which relaxes the alignment. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">18.5</span>Facet-attached microlenses

A photonic wire bond is written after the parts are mounted, in place. A **facet-attached microlens** (FaML) works the other way round. A lens is printed onto each facet *before* assembly: on the chip's edge couplers and on every fibre of an array. The parts then meet through a wide, collimated beam {% include cite.html keys="xu2023faml,maier2022faml" %}. This is the idea behind expanded-beam fibre connectors. The alignment tolerance comes from the size of the beam in the gap, and the lens makes that size independent of the edge coupler's small, platform-specific mode ([Figure 18.5](#fig-18-5)).

**What the lens does.** The mode of an inverse taper, 2.5–3 µm across ([Chapter 17]({% link chapters/17_edge.md %})), diverges fast: its Rayleigh range inside a polymer is about 5 µm. The printed lens is a polymer body standing on the facet, in which the mode spreads freely. Once the mode has grown to the target waist $$W$$ (a beam radius here, not the waveguide or MMI width that Chapters 10 and 39 call $$W$$), a curved surface turns its diverging wavefront flat. The beam leaves as a collimated Gaussian with its waist at the lens apex. With the same waist $$W$$ on both sides, the misalignment formula of Section 18.2 ($$w_1 = w_2 = W$$, in air) gives the three tolerances:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">1 dB tolerances of two facing expanded beams of waist W</div>

$$d_\mathrm{1dB} = 0.48\,W, \qquad \theta_\mathrm{1dB} = 0.153\,\frac{\lambda}{W}, \qquad g_\mathrm{1dB} = 1.02\,\frac{\pi W^2}{\lambda}$$

</div>

The first two show the trade-off. A wide beam forgives lateral offsets in proportion to its width, and it is sensitive to angle in the same proportion, because its far field is narrow. The third grows with the square of the width, so gaps of hundreds of micrometres cost almost nothing ([Figure 18.5](#fig-18-5)d).

**Designing the lens.** Inside a polymer of index $$n$$, a waist $$w_0$$ grows to $$W$$ over a length $$L$$, the length of the lens body,

$$L = z_R\sqrt{(W/w_0)^2 - 1}, \qquad z_R = \frac{\pi n w_0^2}{\lambda}.$$

For a 2.5 µm edge-coupler mode and a 25 µm beam in a resist with $$n = 1.53$$ (the value reported by Xu et al.), that is 48 µm. On a standard fibre (mode 10.4 µm) the same beam needs 183 µm, because the larger mode spreads more slowly. The surface that turns light from a point inside a medium of index $$n$$ into a plane wave in air is an ellipsoid of eccentricity $$1/n$$, with the point at its far focus (a Cartesian oval). The lenses of [Figure 18.5](#fig-18-5) use that ellipsoid, centred on the wavefront's centre of curvature; on the chip side its apex radius is 17 µm. Because printed lenses are free-form, real designs do more. They make an edge coupler's elliptical mode round, turn the beam with reflecting surfaces, hold the lens body on posts, or use two elements when the working distance must be long {% include cite.html keys="xu2023faml,gissibl2016" %}. Each lens body is about three beam radii across and must fit in the 127 µm pitch of the array, which limits the beam to $$W \lesssim 40$$ µm.

<figure id="fig-18-5">
  <img src="{{ '/assets/figs/ch17_faml.svg' | relative_url }}" style="width:640px" alt="a: to-scale side view of a silicon chip whose edge coupler ends at a deep-etched facet carrying a 48 micrometre printed polymer lens, a collimated 25 micrometre beam crossing a 150 micrometre air gap, and a 183 micrometre printed lens on the end of a fibre in a fibre array. b to d: coupling change against lateral offset, tilt and gap for a lensed fibre on a bare taper and for the lens pair; 1 dB at 0.60 and 6.0 micrometres, 10.9 and 1.09 degrees, 3.2 and 322 micrometres">
  <figcaption><span class="capnum">Figure 18.5.</span> <strong>Facet-attached microlenses.</strong> (a) To scale: a silicon edge coupler (mode 2.5 µm) ends at a deep-etched facet carrying a printed polymer lens (n = 1.53). The mode spreads for 48 µm inside it, and the lens's ellipsoidal apex (eccentricity 1/n) collimates it to a 25 µm beam. The beam crosses 150 µm of air to a 183 µm lens printed on a standard single-mode fibre in a V-groove array, which focuses it back to the fibre's 10.4 µm mode. (b–d) Coupling change against each misalignment alone, for a lensed fibre on the bare edge coupler (2.5 µm spots, the case of Worked Example 18.1) and for the lens pair. The pair is ten times more tolerant laterally, ten times less in angle, and a hundred times more in the gap. Paraxial Gaussian optics with ideal lenses; Fresnel reflections (0.39 dB for the pair's two uncoated surfaces) are not included. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 18.2 · Lenses on the facets against a lensed fibre</div>

Take the silicon edge coupler of [Chapter 17]({% link chapters/17_edge.md %}) with a 2.5 µm mode, and an eight-fibre array on a 127 µm pitch.

- **Lensed fibre, no FaML.** Matched 2.5 µm spots ($$W = 1.25$$ µm) give a 1 dB offset of ±0.60 µm and a tilt tolerance of 10.9°. The gap must stay within 3.2 µm of the working distance. Rotating the array by 0.039° about one end costs the far fibre, 889 µm away, 1 dB.
- **FaML pair, 25 µm beam** ($$W = 12.5$$ µm). The offset tolerance is $$0.48 \times 12.5 = 6.0$$ µm and the gap tolerance $$1.02\pi \times 12.5^2/1.55 = 322$$ µm. The array may rotate by 0.39°. The angle tolerance falls to $$0.153 \times 1.55/12.5 = 0.019$$ rad, or 1.09°.
- **Loss.** Each uncoated polymer–air surface reflects $$((1.53 - 1)/(1.53 + 1))^2 = 4.4\,\%$$, so the two lens surfaces cost 0.39 dB. The uncoated chip facet and lensed-fibre tip cost 0.29 dB.

Experiment agrees. Xu et al. coupled a fibre array to silicon edge couplers through lens pairs designed for a 25 µm beam and measured ±6 µm and 1.1° for 1 dB. The loss was 1.4 dB per interface: about 0.4 dB of Fresnel reflection and 1.0 dB from the edge coupler and residual mode mismatch {% include cite.html keys="xu2023faml" %}. The lenses themselves were not the main loss.

</div>

**Try it.** Switch between the lens pair and a lensed fibre, then move the fibre side off its peak in offset, tilt and gap. Change the expanded beam and watch both lenses grow.

{% include demos/faml.html %}

[Lab 14]({% link labs/lab14_coupling.md %}) checks these overlaps on a grid, traces rays through the lens, and simulates a whole fibre array.

**How they are made.** Facet-attached lenses are written by the same two-photon lithography as photonic wire bonds, in five steps ([Figure 18.6](#fig-18-6)):

1. **A facet with room for a lens.** The edge couplers end at a smooth facet: etched deep into the substrate (a deep trench), or diced and polished ([Section 17.4]({% link chapters/17_edge.md %})). The trench also leaves space below the waveguide for the lens body and the widening beam. The same trenches let printed optical probes test edge couplers on the wafer before dicing {% include cite.html keys="trappen2020" %}.
2. **Find the waveguide.** A camera locates the waveguide ends, or alignment marks made with them, and the lens is registered to them. Xu et al. report about 100 nm of lateral and vertical precision {% include cite.html keys="xu2023faml" %}. On a fibre array, light sent back through each fibre shows where its core is.
3. **Write the lens.** A femtosecond laser, typically at 780 nm, is focused through a high-NA objective into a liquid negative-tone resist that is transparent at that wavelength. The resist hardens only where it absorbs two photons at once, at a rate that goes as the square of the intensity. Only a small volume at the focus, a few hundred nanometres across, is exposed, and it can be placed anywhere in three dimensions {% include cite.html keys="kawata2001" %}. Scanning the focus layer by layer builds the lens. Often only its shell is written and the inside is hardened afterwards by UV light, which saves time. Chips are written from above with the lens axis horizontal, and fibres along their axis.
4. **Develop.** A solvent removes the unexposed resist, and an optional UV flood exposure completes the cure. Shape errors of well under a micrometre are reached on single-mode fibres {% include cite.html keys="gissibl2016" %}.
5. **Assemble.** With micrometre tolerances the parts can be placed passively, by machine vision or against mechanical stops. The adhesive goes where it cannot fill the gap. Xu et al. also built a pluggable interface: over 50 reconnections it averaged 1.9 dB, 0.5 dB worse than active alignment {% include cite.html keys="xu2023faml" %}.

<figure id="fig-18-6">
  <img src="{{ '/assets/figs/ch17_famlprint.svg' | relative_url }}" style="width:640px" alt="Four schematic side views. 1: a camera above a chip's deep-etched facet with a cross-hair on the waveguide end. 2: a drop of liquid resist on the facet, an objective above focusing a laser into it, and the dashed outline of the lens being written. 3: the finished polymer lens on the facet after the unexposed resist is washed away. 4: the chip with its lens and a fibre array with its lens on a common base, a collimated beam between them and glue at their bases">
  <figcaption><span class="capnum">Figure 18.6.</span> <strong>Printing facet-attached lenses (schematic, not to scale).</strong> (1) A camera finds the waveguide end at the deep-etched facet, or marks made with it. (2) In a drop of liquid resist, the focus of a femtosecond laser hardens the lens voxel by voxel; only the focus absorbs two photons at once. (3) A solvent washes away the unexposed resist and leaves the lens aligned to the waveguide. (4) The chip and a fibre array, each with its lenses, are placed passively; the glue stays clear of the beam, because the lenses refract only against air. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

**Design rules.** A few practical points decide whether FaMLs suit a design:

- **Keep the gap in air.** A 1.53 lens in a 1.5 epoxy has almost no power left, so the glue goes at the edges, or the lens is designed for the medium around it.
- **Mind the reflections.** Each uncoated surface reflects about 4 %. Curved surfaces and a slightly tilted beam send that light away from the waveguide: Xu et al. measured −44 dB of back-reflection into an angled DFB laser array through printed lenses on both sides, as low as anti-reflection-coated lensed fibres reach.
- **Bandwidth and polarisation.** Refraction in a polymer barely depends on wavelength, so the edge coupler sets the bandwidth and the polarisation dependence: Xu et al. found the loss flat within ±0.1 dB across the C-band, with a higher loss for TM caused by the edge coupler.
- **Reliability.** The polymer must survive temperature cycling, damp heat and the optical power it carries. Printed lenses are qualified with the same kind of tests as other passive components (Section 18.3).
- **FaMLs or wire bonds?** A photonic wire bond needs no free-space beam and absorbs any offset. But it is written in place, and the connection is permanent. FaMLs are printed on each part separately, so each part can be tested on its own and connections can be made detachable. The cost is two extra surfaces and a beam whose angle must be held.

## <span class="secnum">18.6</span>Laser and chip assembly

A silicon chip needs a light source, an electrical connection and, often, temperature control:

- **Laser attach.** A III-V laser die can be **flip-chip** bonded face down onto the silicon chip, its height set by lithographically defined pedestals and its position by alignment marks, so that its facet butts against an edge coupler ([Figure 18.7](#fig-18-7)). Alternatively a micro-optical bench of ball lenses and an isolator couples a packaged laser, or the laser is integrated on the wafer ([Chapter 28]({% link chapters/28_lasersonsi.md %})).
- **Electrical.** Wire bonds or flip-chip bumps connect modulators and photodiodes to their drivers and amplifiers. At tens of gigabits per second the length of every connection matters, which is why driver chips sit next to, or on top of, the photonic chip ([Chapter 42]({% link chapters/42_links.md %})).
- **Thermal.** Rings and lasers drift with temperature ([Chapter 19]({% link chapters/19_thermal.md %})), so packages include heaters, thermistors and sometimes thermo-electric coolers.

<figure id="fig-18-7">
  <img src="{{ '/assets/figs/ch17_flipchip.svg' | relative_url }}" style="width:600px" alt="Schematic cross-section of a III-V laser die bonded epitaxy-down into a recess etched in a silicon photonic chip, resting on pedestals with solder between, its active region level with the silicon waveguide at the recess wall, where the light enters an edge coupler">
  <figcaption><span class="capnum">Figure 18.7.</span> <strong>A flip-chip laser on a silicon chip (schematic, layers exaggerated).</strong> The III–V die is bonded epitaxy-down into a recess etched into the PIC. It rests on pedestals whose height places its active region level with the silicon waveguide, and solder makes the electrical contact; alignment marks set the lateral position. The light butt-couples into an edge coupler at the recess wall. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">18.7</span>Co-packaged optics

In a data centre switch today, the optics live in **pluggable modules** on the front panel, and the electrical signals travel tens of centimetres across the circuit board to reach them. As switch bandwidths grow, driving those traces costs a large share of the power. **Co-packaged optics** moves the photonic chips onto the same package as the switch chip ([Figure 18.8](#fig-18-8)), shortening the electrical links to millimetres and lowering the energy per bit. The lasers often stay in a replaceable external module at the front panel and feed the package through fibre, because lasers are the part most likely to fail. The difficulties are packaging ones: attaching hundreds of fibres reliably, testing chips before they are committed to an expensive package, and keeping the optics cool beside a hot processor. [Chapter 48]({% link chapters/48_electronics.md %}) treats them, and the ways of joining the two chips, in more depth.

<figure id="fig-18-8">
  <img src="{{ '/assets/figs/ch17_cpo.svg' | relative_url }}" style="width:600px" alt="Two schematic top views of a switch board. a: pluggable modules at the front panel connected to the switch chip by long electrical traces. b: optical engines on the switch package around the switch chip, millimetres away, with fibres to the front panel and lasers in front-panel modules feeding the engines through fibre">
  <figcaption><span class="capnum">Figure 18.8.</span> <strong>Pluggable modules against co-packaged optics (schematic top views of a switch board).</strong> (a) Pluggable modules at the front panel, reached by electrical traces tens of centimetres long. (b) Co-packaged optics: optical engines (photonic chip and driver) on the switch package, millimetres from the switch chip; fibres run to the front panel, and lasers in replaceable front-panel modules feed the engines through fibre. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">18.8</span>Design rules for test and packaging

Chips that will be tested automatically and packaged by someone else follow **design-for-test** and **design-for-packaging** rules. In the SiEPIC flow used by the openEBL runs {% include cite.html keys="siepictools,openebl" %}, the rules include ([Figure 18.9](#fig-18-9)a):

- grating couplers on a 127 µm pitch, arranged in a vertical column and all facing the same way, so that one fibre array reaches them;
- a text label at the input coupler of each circuit, naming the measurement (wavelength, polarisation, device), which the automated test station reads to know where to align and what to sweep;
- a limited number of couplers above and below the labelled input, matching the fibres of the array.

Packaging houses publish similar templates ([Figure 18.9](#fig-18-9)b): edge couplers at fixed positions along a polished edge, keep-out zones near the facet, bond pads on a standard pitch along the other edges, and the fibre-array footprint on a fixed grid. Following a template from the start lets a chip go to a standard package without a custom design.

<figure id="fig-18-9">
  <img src="{{ '/assets/figs/ch17_layout.svg' | relative_url }}" style="width:600px" alt="a: to-scale top view of eight focusing grating couplers in a column on a 127 micrometre pitch under a fibre-array footprint, all facing the same way, with a loopback joining the top and bottom couplers, an add-drop ring and an MZI using the couplers between, and text labels such as opt_in_TE_1550_ring1 at each circuit's input. b: an illustrative packaging template with edge couplers along a polished edge, a keep-out zone and a fibre array there, and rows of bond pads along the other edges">
  <figcaption><span class="capnum">Figure 18.9.</span> <strong>Layout for test and packaging.</strong> (a) Eight focusing grating couplers on the 127 µm pitch of a fibre array, to scale, all facing the same way: a loopback joins the outermost pair, a ring and an MZI use the couplers between, and a text label at each circuit's input coupler, in the SiEPIC style, tells the automated station what to measure. (b) A packaging template (illustrative): edge couplers at fixed positions along the polished edge behind a keep-out zone, and bond pads on a standard pitch along the other edges. Drawn by <code>figsrc/ch17_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">18.9</span>Electrical packaging

Light is only part of what a photonic chip exchanges with its package. Modulators need drive signals, photodiodes send their currents to amplifiers, and heaters, lasers and monitors need bias. At DC any wire will do. At tens of gigahertz every connection is a circuit element, and its inductance, with the capacitance of the pads it joins, decides how much of the signal arrives {% include cite.html keys="carroll2016" %}.

**Wire bonds.** A gold wire, usually 25 µm thick, is welded by heat and ultrasound to a pad on each chip and arched between them. Its inductance is about **1 nH per millimetre**, a rule of thumb that includes the loop and its return path; a straight 1 mm wire on its own has 0.82 nH. Each end lands on a bond pad, and a 75 µm square pad over 4 µm of oxide is a capacitor of 49 fF. A bond is therefore a small low-pass filter: a capacitance $$C$$ to ground at each end, and the bond's inductance $$L$$ between them. The two resonate at

$$f_{LC} = \frac{1}{2\pi\sqrt{LC}},$$

22.5 GHz for a 1 mm bond on 50 fF pads, and 31.8 GHz for 0.5 mm. Towards that frequency the bond reflects the signal instead of passing it. Its S-parameters ([Chapter 12]({% link chapters/12_sparams.md %})) follow from multiplying the ABCD matrices of the three elements {% include cite.html keys="pozar2012" %}. Between a 50 Ω source and a 50 Ω load, the transmission $$\lvert S_{21}\rvert$$ of the 1 mm bond is 3 dB down at 18.9 GHz ([Figure 18.10](#fig-18-10)a), and the bandwidth falls roughly in inverse proportion to the length ([Figure 18.10](#fig-18-10)b). Pads of a few tens of femtofarads help a little, because with them the bond becomes a three-element filter whose response stays flat for longer: without pads, the 1 mm bond reaches only 15.9 GHz. Larger pads hurt: with 200 fF at each end it is back to 15.9 GHz.

**Ribbons.** A **ribbon bond**, a flat gold strip such as 250 × 25 µm, has less inductance than a round wire of the same length: 0.51 nH against 0.82 nH for a straight millimetre, or 62 %. Scaled by that ratio, a ribbon may be 1.23 mm long where a wire may be 0.77 mm. Several wires bonded side by side also lower the inductance, though by less than their number, because their magnetic fields link.

**Flip-chip bumps.** Flip-chip bonding removes the wire. One chip is turned face down and joined to the other by solder bumps or copper pillars tens of micrometres high, which can sit anywhere over its area, not only along its edges (the laser of [Figure 18.7](#fig-18-7) is mounted this way). A bump with its return path has an inductance of **tens of picohenries**. With 20 pH between the same 50 fF pads the 3 dB bandwidth is 80 GHz, and the pads, not the bump, set it: with 25 fF at each end it rises to 349 GHz. The price is that the two chips must be designed together, with matching pad maps, and that a joint hidden under a chip is harder to inspect or rework than a wire bond.

<figure id="fig-18-10">
  <img src="{{ '/assets/figs/ch17_bonds.svg' | relative_url }}" style="width:600px" alt="Left: transmission and reflection in decibels against frequency from 0 to 100 GHz for wire bonds 0.25, 0.5, 1 and 2 millimetres long and a flip-chip bump, each between 50 femtofarad pads in 50 ohms; longer bonds roll off sooner, the 1 millimetre bond is 3 dB down near 19 GHz, and the bump stays flat past 75 GHz. Right: 3 dB bandwidth on a log scale against bond length from 0 to 3 millimetres for no pads and for 25, 50, 100 and 200 femtofarads at each end, with dots where the 50 femtofarad curve crosses 25 GHz at 0.77 millimetres and 50 GHz at 0.35 millimetres">
  <figcaption><span class="capnum">Figure 18.10.</span> <strong>Wire bonds and flip-chip bumps at high frequency.</strong> (a) Transmission \(\lvert S_{21}\rvert\) (solid) and reflection \(\lvert S_{11}\rvert\) (dashed) of wire bonds 0.25, 0.5, 1 and 2 mm long at 1 nH/mm, and \(\lvert S_{21}\rvert\) of a 20 pH flip-chip bump, each between 50 fF pads with a 50 Ω source and load. The dotted lines mark −3 dB and 25 GHz. (b) The 3 dB bandwidth against bond length, without pads and with 25 to 200 fF at each end; the dots mark the longest bonds on 50 fF pads for 25 GHz (0.77 mm) and for 50 GHz (0.35 mm). The model is lossless, so real bonds resonate less sharply. Drawn by <code>figsrc/ch17_package.py</code>.</figcaption>
</figure>

**RF launches.** A fast signal needs its return current close beside it. RF pads are laid out **ground–signal–ground** (GSG): a signal pad between two grounds, at a pitch of 100–150 µm, so that a coplanar probe can land on them for wafer test ([Chapter 40]({% link chapters/40_testing.md %})) and the coplanar line on the chip continues the same geometry. A differential pair uses GSSG. When the pads are wire-bonded, each signal bond needs ground bonds beside it, as short as itself; a signal bond whose return current must find a distant ground encloses a larger loop, and has more inductance than the 1 nH/mm rule.

**Interposers and co-packaged optics.** When many fast lanes leave a chip, the photonic chip and the electronic chip (drivers, TIAs, serialisers) are built into one module. Side by side, they sit on an **interposer**, a silicon, glass or organic substrate with fine wiring and vias down to the package, and are joined by millimetres of controlled-impedance line. Stacked, the electronic chip is flip-chipped onto the photonic one with micro-bumps, so that each modulator and photodiode is one bump from its driver or TIA; the receiver front end of Worked Example 22.3 ([Chapter 22]({% link chapters/22_pd.md %})) is built this way. Co-packaged optics (Section 18.7) puts such engines on the switch package itself. The cost of stacking is heat: the electronics dissipate right above rings that drift with temperature.

**DC and RF routing.** The two kinds of line want different things. DC lines, for heaters, bias, monitor photodiodes and thermistors, are slow but many: a chip with dozens of rings needs a heater line for each, so pads and routing space run out long before bandwidth does. Heater currents add up, so their lines need width and ground returns of their own, so that a shared ground does not drop voltage or couple one heater to the next. RF lines are few but fast: 50 Ω lines (100 Ω differential), short and without stubs, terminated at the far end of a travelling-wave modulator ([Chapter 21]({% link chapters/21_modulators.md %})) and kept away from the DC and digital wiring, with decoupling capacitors close to the driver so that its supply holds steady at high frequency. Where all this power turns into heat, and how the package carries it away, is the subject of [Chapter 30]({% link chapters/30_thermal.md %}).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 18.3 · The bond a 25 GHz lane allows</div>

A 50 Gb/s NRZ lane needs a channel that is flat to about its Nyquist frequency, 25 GHz. How long may the wire bond be between a 50 Ω driver and a 50 Ω modulator, with 50 fF pads at each end?

- **The inductance alone.** A series inductance between two 50 Ω resistances passes half the power when $$2\pi fL = 2R_0$$. For 25 GHz, $$L \le 2 \times 50/(2\pi \times 25\times10^9) = 0.64$$ nH, or 0.64 mm of bond.
- **With the pads.** The pads turn the bond into a three-element low-pass filter, which holds its response for longer: the 3 dB bandwidth stays above 25 GHz up to 0.77 mm. A 1 mm bond reaches only 18.9 GHz; at 25 GHz, beyond its 22.5 GHz resonance, it passes −4.8 dB and reflects −1.7 dB.
- **The reflections.** At 0.77 mm the bond reflects as much as it passes at 25 GHz: $$\lvert S_{11}\rvert = -3.0$$ dB. The reflected wave returns to the driver, part of it is reflected again, and it arrives late as intersymbol interference. Keeping $$\lvert S_{11}\rvert \le -10$$ dB up to 25 GHz needs a bond no longer than 0.40 mm, whose 3 dB bandwidth is then 45 GHz. A 50 GHz bandwidth, for 100 Gb/s NRZ, needs 0.35 mm.
- **A flip-chip bump.** 20 pH between the same pads gives 80 GHz.

The 3 dB figure also overstates what the lane keeps, because bandwidths in a chain combine. In front of the receiver of Worked Example 22.3, whose photodiode and amplifiers together reach 32.1 GHz, a 25 GHz bond would pull the whole chain down to $$1/\sqrt{1/25^2 + 1/32.1^2} = 19.7$$ GHz, and even a 50 GHz bond to 27.0 GHz.

So a 25 GHz lane allows 0.77 mm of bond by the 3 dB rule, but only about 0.4 mm once its reflections count. That means placing the two chips edge to edge with their pads facing, or flip-chip bonding them.

</div>

**Try it.** Lengthen the bond and watch its resonance pull the bandwidth down; change the pads and the source and load impedances, then switch to a flip-chip bump.

{% include demos/wirebond.html %}

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The tolerance comes from the mode size, $$d_\mathrm{1dB} = \sqrt{0.115\,(w_1^2 + w_2^2)}$$: ±2.35 µm for SMF-28 over a grating coupler, ±0.60 µm for a lensed fibre on an inverse taper, ±6.0 µm for the 25 µm beams of a facet-attached lens pair. Tilt and gap run the other way. The grating's 10 µm air gap costs 0.05 dB, while 3 µm costs the lensed fibre 0.9 dB; the lens pair tolerates 322 µm of gap but only 1.09° of tilt. Along an eight-fibre array, a rotation of 0.15° costs the outer fibre 1 dB with gratings, and 0.04° with small edge spots. To find the peak quickly, run a blind spiral with a pitch smaller than the mode diameter until first light, then hill-climb or fit a Gaussian to a few points and jump to its centre, on the loopback so that the whole array aligns at once; a calibrated stage and a known chip position skip the spiral. So test on the wafer through grating couplers and a loopback, where micrometres of placement are enough, and package edge couplers only with active alignment, or with printed lenses or photonic wire bonds that relax it to micrometres.

</div>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Your first chip</div>

Place every circuit's couplers on the 127 µm column of the fibre array, with a test label on each input and a loopback on the outermost pair. Keep the couplers away from the chip edge and from metal, and leave space for the fibre array's footprint above them.

</div>

## In 3D

Facet-attached microlenses of Section 18.5: one printed on the chip's facet, one on the fibre's end, and the wide beam between them. Drag to turn it, scroll to zoom, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. It is a generic concept drawn with this chapter's dimensions, not a device from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="faml" %}
</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

- [SiEPIC openEBL design repositories](https://github.com/SiEPIC), with example layouts that pass the design-for-test checks {% include cite.html keys="openebl" %}

</div>

## Reading

{% include reflist.html keys="carroll2016,marchetti2019,lindenmann2012,dietrich2018,xu2023faml,maier2022faml,gissibl2016,trappen2020,kawata2001,kogelnik1966,chrostowski2015,openebl,pozar2012" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Fibre arrays hold fibres in V-grooves on a 127 µm pitch, angle-polished for grating couplers; PM fibres deliver one polarisation.
- The 1 dB lateral tolerance is $$\sqrt{0.115\,(w_1^2 + w_2^2)}$$: about ±2.4 µm for a grating coupler, ±0.6 µm for a lensed fibre on a taper.
- Large modes tolerate offsets but not tilt; small modes the reverse, and they diverge quickly across a gap.
- Alignment needs a blind search for first light, then hill-climbing; a loopback aligns a whole array.
- Epoxy shrinkage, reliability and the cost of active alignment drive packaging; photonic wire bonds and printed micro-optics relax it.
- Facet-attached microlenses expand a 2.5 µm edge-coupler mode to a ~25 µm collimated beam: ±6 µm and hundreds of µm of gap for 1 dB, but only about ±1° of tilt. They are printed by two-photon lithography, aligned to the waveguide by camera, and used in air.
- Co-packaged optics moves the photonics next to the switch chip; design-for-test and packaging templates should be followed from the first layout.
- A wire bond is about 1 nH/mm and resonates with its pads. With 50 fF pads in 50 Ω, a 25 GHz lane allows 0.77 mm by the 3 dB rule but 0.40 mm for reflections below −10 dB; a flip-chip bump of tens of pH reaches 80 GHz.

</div>

## Check yourself

{% include quiz.html %}
