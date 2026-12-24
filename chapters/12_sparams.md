---
title: "12. S-Parameters and Network Analysis"
parent: "Part III · Passive Devices"
nav_order: 12
permalink: /part-3/ch12/
chapter: 12
---

# <span class="chapnum">Chapter 12</span>S-Parameters and Network Analysis

Every component sends most of its light on and a little of it back; S-parameters keep account of both, for a grating coupler and for a modulator's electrode alike.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- say what S11, S21, S12 and S22 mean, and convert them to insertion loss, return loss and mismatch loss;
- use reciprocity and losslessness to explain the −j of a coupler and the lost half of a Y-branch run backwards;
- cascade two-ports, and predict the ripple that two reflections put on a chain's transmission;
- budget the transmission of a transmitter-to-receiver link and the light it returns to the laser;
- read the RF side in the same terms: an electrode's match, an electro-optic S21 and a photodiode's S22.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

The reference link's power budget closes, but how much of the laser's light comes back to it, what do the chain's reflections do to the transmission, and does the link need an isolator?

</div>

## <span class="secnum">12.1</span>Scattering parameters

The matrices of [Section 11.2]({% link chapters/11_mzi.md %}) follow light one way. A real component also sends some light back, and a link is a chain of components, each reflecting a little. **Scattering parameters** (S-parameters) describe both directions at once, in the same way for an optical device and for an electrical one, so they are the common language of a photonic transmitter and receiver.

**Waves and ports.** At each port $$n$$ of a device, define an incident wave $$a_n$$ travelling in and an outgoing wave $$b_n$$ travelling out ([Figure 12.1](#fig-12-1)a). The device is linear, so every outgoing wave is a sum of the incident ones, $$\mathbf{b} = S\,\mathbf{a}$$. For a two-port,

$$b_1 = S_{11}a_1 + S_{12}a_2, \qquad b_2 = S_{21}a_1 + S_{22}a_2.$$

Each element is measured with every other port terminated so that nothing comes back into it, and is read "out at the first index, in at the second":

- $$S_{11} = b_1/a_1$$: the **reflection at port 1**, what comes back to the source;
- $$S_{21} = b_2/a_1$$: the **transmission from port 1 to port 2**, the forward gain or loss;
- $$S_{12} = b_1/a_2$$: the **reverse transmission**, from port 2 to port 1;
- $$S_{22} = b_2/a_2$$: the **reflection at port 2**, what a load sees looking back into the device.

The S-parameters are complex: a magnitude and a phase. In decibels, the **insertion loss** is $$\mathrm{IL} = -20\log_{10}\lvert S_{21}\rvert$$ and the **return loss** $$\mathrm{RL} = -20\log_{10}\lvert S_{11}\rvert$$, both positive numbers for a passive device; "a coupler reflects −15 dB" and "a return loss of 15 dB" say the same thing. The factor is 20 because $$S$$ relates amplitudes and the powers go as their squares.

**Power waves, not fields.** The waves are normalised so that $$\lvert a_n\rvert^2$$ and $$\lvert b_n\rvert^2$$ are the powers they carry {% include cite.html keys="haus1984,kurokawa1965,pozar2012" %}. On a transmission line of reference impedance $$Z_0$$, $$a = (V + Z_0I)/(2\sqrt{Z_0})$$ and $$b = (V - Z_0I)/(2\sqrt{Z_0})$$ with rms phasors; in a waveguide, $$a$$ multiplies a mode profile normalised to carry 1 W. The normalisation matters whenever the two ports differ. At a flat silicon–air facet the field reflection is $$r = (3.476 - 1)/(3.476 + 1) = 0.553$$, and the field transmission is 1.553 from silicon to air but 0.447 from air to silicon. Neither is an S-parameter. Weighted by the square roots of the impedances (here the indices), both become $$S_{21} = S_{12} = 2\sqrt{3.476}/4.476 = 0.833$$: 69.4 % of the power through (1.59 dB of insertion loss), 30.6 % back (a return loss of 5.1 dB), and $$\lvert S_{11}\rvert^2 + \lvert S_{21}\rvert^2 = 1$$.

**Reference planes and phase.** An S-parameter belongs to stated planes, one per port. Move port $$n$$'s plane outwards along a waveguide by $$\ell_n$$ and every element picks up $$e^{-j\beta\ell_n}$$ for each time its index names that port: $$S_{21}$$ turns by $$\beta(\ell_1 + \ell_2)$$, $$S_{11}$$ by $$2\beta\ell_1$$. In a 500 × 220 nm strip, β is 9.9 rad/µm, so the phase of $$S_{11}$$ repeats every 317 nm of plane position, and that of $$S_{21}$$ across 1 mm of strip drifts by 0.81 rad per kelvin. On a line with an RF index of 3.6, 1 mm turns $$S_{21}$$ by 108° at 25 GHz. The magnitudes do not depend on the planes; the phases mean something only with them, which is why budgets use magnitudes and circuit models must state their planes ([Chapter 35]({% link chapters/35_simtools.md %})).

**Mismatch loss.** Light or power that is reflected does not get through: a port with reflection $$S_{11}$$ passes at most $$1 - \lvert S_{11}\rvert^2$$ of the incident power, a **mismatch loss** of $$-10\log_{10}(1 - \lvert S_{11}\rvert^2)$$. It is small for good matches (0.04 dB at a return loss of 20 dB, 0.14 dB at 15 dB) and grows quickly below about 10 dB (0.46 dB). It is already part of $$S_{21}$$; the harm reflections do lies elsewhere, in the ripples and the feedback of Sections 12.3 and 12.4. A 40 Ω line in a 50 Ω system, for example, has $$\lvert\Gamma\rvert = 10/90 = 0.111$$: a return loss of 19.1 dB and a mismatch loss of only 0.05 dB.

<figure id="fig-12-1">
  <img src="{{ '/assets/figs/ch11_sdefs.svg' | relative_url }}" style="width:620px" alt="Three schematics. a: a two-port box S between two waveguides, with dashed reference planes, incident waves a1 and a2 arriving at ports 1 and 2 and outgoing waves b1 and b2 leaving them, and the two equations b1 = S11 a1 + S12 a2 and b2 = S21 a1 + S22 a2. b: a directional coupler with ports 1 and 2 on the left and 3 and 4 on the right, S31 = t on the bar path and S41 = minus j kappa on the cross path, and the equations b3 = t a1 minus j kappa a2 and b4 = minus j kappa a1 plus t a2. c: a Y-branch with port 1 on the stem and ports 2 and 3 on the arms; 1 W entering port 2 leaves port 1 as 0.5 W while 0.5 W radiates as the odd mode, with S12 = S13 = 1 over root 2">
  <figcaption><span class="capnum">Figure 12.1.</span> <strong>Waves, ports and two constraints.</strong> (a) A two-port: incident waves \(a_n\) (red) and outgoing waves \(b_n\) (blue) at reference planes (dashed); \(S_{11}\) and \(S_{22}\) are reflections, \(S_{21}\) and \(S_{12}\) transmissions. (b) A directional coupler is a four-port that reflects nothing; its S-matrix holds only the transmission block \(C\) of <a href="{% link chapters/11_mzi.md %}">Section 11.2</a>, \(S_{31} = S_{42} = t\) and \(S_{41} = S_{32} = -j\kappa\). (c) A matched, reciprocal Y-branch is a lossy three-port: since \(S_{21} = S_{31} = 1/\sqrt{2}\), reciprocity gives \(S_{12} = 1/\sqrt{2}\), so light entering one arm reaches the stem with half its power, and the other half radiates (Section 12.2). Schematics. Drawn by <code>figsrc/ch11_sparams.py</code>.</figcaption>
</figure>

## <span class="secnum">12.2</span>Reciprocity and losslessness

Two physical facts constrain every passive S-matrix, and between them they explain the −j of the coupler and the lost half of the Y-branch.

**Reciprocity.** A linear, time-invariant device made of ordinary materials, with no magnetic bias, transmits from port $$i$$ to port $$j$$ exactly as from $$j$$ to $$i$$: $$S = S^\mathsf{T}$$, so $$S_{12} = S_{21}$$ (Lorentz reciprocity). This holds whatever the device's loss or asymmetry, and it is why the field transmissions of the facet above differ while its $$S_{21}$$ and $$S_{12}$$ agree. It fails only when one of those conditions is broken: a magneto-optic material under a magnetic field (the Faraday isolators and circulators of fibre optics, garnet on silicon), a time-varying device such as a travelling-wave modulator driven to shift light in frequency, or a nonlinear one ([Section 28.10]({% link chapters/28_lasersonsi.md %}#2810isolators-and-non-reciprocity)) {% include cite.html keys="jalas2013" %}. An isolator has $$S_{21} \approx 1$$ and $$S_{12} \approx 0$$; nothing made of silicon, oxide and metal alone can do that.

**Losslessness.** A device that neither absorbs nor radiates conserves power for every combination of inputs, which requires $$S^\dagger S = I$$: the S-matrix is unitary. Its columns have unit length (all the power entering one port leaves somewhere) and are orthogonal to each other. Three consequences follow:

- **A lossless two-port has $$\lvert S_{11}\rvert = \lvert S_{22}\rvert$$ and $$\lvert S_{12}\rvert = \lvert S_{21}\rvert$$,** even if it is non-reciprocal. It can only be non-reciprocal in phase, as a gyrator is. So a lossless isolator is impossible: the backward light must be absorbed, or sent to a third port, which is what a circulator does.
- **Symmetric devices need a quadrature phase.** For a reciprocal two-port with $$S_{11} = S_{22} = r$$ and $$S_{21} = S_{12} = \tau$$, orthogonality of the columns gives $$r^*\tau + \tau^*r = 2\,\mathrm{Re}(r^*\tau) = 0$$: reflection and transmission are 90° apart. The same algebra applied to the transmission block $$C$$ of a matched, mirror-symmetric four-port ([Figure 12.1](#fig-12-1)b), with bar paths $$t$$ and cross paths $$c$$, gives $$\mathrm{Re}(t^*c) = 0$$. With $$t$$ real, $$c = \pm j\kappa$$, and this book takes $$-j\kappa$$, as in [Section 9.6]({% link chapters/09_couplers.md %}). The −j of the coupler is unitarity, not a convention.
- **A reciprocal, lossless three-port cannot be matched at all three ports.** Suppose $$S_{11} = S_{22} = S_{33} = 0$$ and $$S = S^\mathsf{T}$$. Orthogonality of the columns then gives $$S_{13}S_{23}^* = S_{12}S_{23}^* = S_{12}S_{13}^* = 0$$, so at least two of the three transmissions vanish, while unit columns need $$\lvert S_{12}\rvert^2 + \lvert S_{13}\rvert^2 = 1$$ and its two cyclic partners, which needs each to be $$1/\sqrt{2}$$. No such matrix exists. A Y-branch is matched and reciprocal, so it must be lossy, and it is: run forwards it splits without loss, $$S_{21} = S_{31} = 1/\sqrt{2}$$, but run backwards from one arm it passes $$\lvert S_{12}\rvert^2 = 1/2$$ to the stem and radiates the other half, −3.01 dB ([Figure 12.1](#fig-12-1)c, [Section 10.1]({% link chapters/10_mmi.md %})). The radiated odd mode is its missing fourth port. A 2 × 2 MMI or directional coupler has that fourth port as a real waveguide, so it can be matched, reciprocal and lossless at once: the light a Y-branch would radiate leaves by the second output instead, which is why an MZI built from 2 × 2 couplers has two complementary outputs and one built from Y-branches has one.

**Try it.** The second mode of the demo below is a lossless 2 × 2 sandbox: choose $$\lvert S_{21}\rvert$$ and the phases, and see what unitarity forces on the rest, then try to make an isolator.

## <span class="secnum">12.3</span>Cascading two-ports

A chain of two-ports is not simply the product of their S-matrices, because each output wave of one block is an input wave of the next. Two equivalent ways handle it:

- **Wave-cascading (T) matrices** regroup the waves by side, $$(a_1, b_1)^\mathsf{T} = T\,(b_2, a_2)^\mathsf{T}$$, with $$T = \frac{1}{S_{21}}\begin{pmatrix}1 & -S_{22}\\ S_{11} & S_{21}S_{12} - S_{11}S_{22}\end{pmatrix}$$. Then a chain is the ordered product $$T = T_AT_BT_C\cdots$$, exactly as the transfer matrices of [Section 14.3]({% link chapters/14_bragg.md %}).
- The **Redheffer star product** combines S-matrices directly. For blocks A then B,

$$S_{21} = \frac{S_{21}^AS_{21}^B}{1 - S_{22}^AS_{11}^B}, \qquad S_{11} = S_{11}^A + \frac{S_{21}^AS_{12}^AS_{11}^B}{1 - S_{22}^AS_{11}^B}.$$

The denominator is the sum of all the round trips between the two blocks' facing reflections, the geometric series of the Fabry–Pérot cavity in [Section 14.5]({% link chapters/14_bragg.md %}). A length $$L$$ of waveguide or fibre between them is a block of its own, $$S_{21} = S_{12} = \sqrt{A}\,e^{-j\beta L}$$ with $$A$$ its single-pass power transmission. Both methods give the same numbers (the script for this section checks them against each other to $$10^{-16}$$).

**When decibels add.** Without reflections the denominator is 1, $$\lvert S_{21}\rvert$$ is the product of the blocks', and their insertion losses in decibels add: this is every link budget, and every product of [Section 11.2]({% link chapters/11_mzi.md %}). With reflections they add only on average. Writing $$\rho = \lvert S_{22}^A\rvert\lvert S_{11}^B\rvert A$$ for the round-trip product, the transmission swings with the round-trip phase between the sum of the decibels plus $$20\log_{10}[1/(1 - \rho)]$$ and minus $$20\log_{10}(1 + \rho)$$, a ripple of

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Ripple between two reflections</div>

$$\Delta_\mathrm{pp} = 20\log_{10}\frac{1 + \rho}{1 - \rho} \approx 17.4\,\rho\ \mathrm{dB}, \qquad \rho = \lvert S_{22}^A\rvert\,\lvert S_{11}^B\rvert\,A, \qquad \Delta\lambda = \frac{\lambda^2}{2n_gL}, \quad \Delta f = \frac{c}{2n_gL}$$

</div>

peak to trough, repeating every $$\Delta\lambda$$ in wavelength or $$\Delta f$$ in frequency, with $$n_g$$ and $$L$$ the group index and length between the two reflections. Two −15 dB reflections with nothing lost between them ($$\rho = 0.032$$) ripple by 0.55 dB, the fringes of [Section 16.5]({% link chapters/16_gc.md %}); two at −20 dB by 0.17 dB; two at −10 dB, common in RF ($$\rho = 0.1$$), by 1.7 dB, so adding their decibels is wrong by up to +0.92 / −0.83 dB at any one frequency. The depth depends only on the reflections and the loss between them; the spacing sets only the period. Averaged over a period the error vanishes (to $$4.3\rho^2$$ dB), which is why budgets that add decibels still work for broadband signals and incoherent light.

## <span class="secnum">12.4</span>A transmitter-to-receiver chain

[Figure 12.2](#fig-12-2) draws one lane of the reference link as a chain of two-ports: the DFB laser, the transmitter's ring modulator and routing, the transmit grating coupler, a connector, 2 km of fibre, a second connector, the receive grating coupler, and the demultiplexer and photodiode. Each has an $$S_{21}$$, its insertion loss in [Table 42.1]({% link chapters/42_links.md %}#tab-42-1), and an $$S_{11}$$, its back-reflection: −15 to −20 dB for a grating coupler (Chapter 16), −14.8 dB for a flat oxide–air facet and about −21 dB once angled at 8° ([Chapter 17]({% link chapters/17_edge.md %})), and around −50 dB for a polished (UPC) fibre connector, the value assumed here.

**Feedback into the laser.** A reflection $$\lvert S_{11}\rvert^2$$ at some element returns to the laser after passing twice through everything in between, so it arrives at $$\lvert S_{11}\rvert^2$$ times the round-trip $$\lvert S_{21}\rvert^2$$, or in decibels its $$S_{11}$$ less twice the insertion loss before it. A DFB laser tolerates about −40 to −30 dB of feedback before coherence collapse ([Section 26.5]({% link chapters/26_dynamics.md %}#265optical-feedback)) {% include cite.html keys="tkach1986" %}, and a grating coupler on the same chip as the laser reflects far more than that. Either the reflections reaching the laser are kept below that level, or an isolator of 20 dB or more goes between them ([Section 28.10]({% link chapters/28_lasersonsi.md %}#2810isolators-and-non-reciprocity)).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 12.1 · The reference link as S-parameters</div>

**Transmission.** With the losses of [Table 42.1]({% link chapters/42_links.md %}#tab-42-1), the lane's $$S_{21}$$ is $$-3.0 - 0.8 - 3.0 - 0.5 - 0.4 - 0.5 - 3.0 - 1.5 = -12.7$$ dB, so the +10 dBm laser delivers −2.7 dBm to the photodiode, as Chapter 42 found. That sum assumes the reflections are small, which the rest of this example checks.

**Reflection at the laser.** Take both grating couplers at −15 dB and the connectors at −50 dB. The transmit coupler sits behind 3.8 dB of modulator and routing, so it returns $$-15 - 2 \times 3.8 = -22.6$$ dB to the laser. The receive coupler, 2 km away behind 8.2 dB, returns $$-15 - 2 \times 8.2 = -31.4$$ dB; the connectors return −63.6 and −65.4 dB. Their powers add to an $$S_{11}$$ of −22.1 dB seen by the laser (−19.8 dB if the fields happened to add in phase), 8 to 18 dB above the DFB's tolerance ([Figure 12.2](#fig-12-2)c). Without an isolator both couplers would have to reflect less than −33.0 dB for the laser to see −40 dB, or less than −27.9 dB for −35 dB. With a 20 dB isolator the laser sees −42.1 dB.

**Ripple: 2 m of fibre against 5 mm on a chip.** The two couplers face each other, so they form a cavity. In the lab, joined by a 2 m patch cord and its two connectors (2.0 dB of round-trip loss), $$\rho = 10^{(-15 - 15 - 2.0)/20} = 0.025$$ and the transmission ripples by 0.44 dB peak to trough with a period of $$\lambda^2/(2n_gL) = (1.55\ \mu\mathrm{m})^2/(2 \times 1.468 \times 2\ \mathrm{m}) = 0.41$$ pm, or 51 MHz. The same two couplers 5 mm apart on one chip, joined by strip waveguide at 2 dB/cm, also lose 2.0 dB per round trip and ripple by the same 0.44 dB, but every 57.5 pm (7.2 GHz) ([Figure 12.2](#fig-12-2)b). Whether the ripple is seen depends on the source. Its round trip, 19.6 ns in the 2 m cord and 0.14 ns on the chip, is shorter than the 152 ns coherence time of a 2.1 MHz laser line ([Chapter 26]({% link chapters/26_dynamics.md %})), so both cavities interfere: the patch cord's fringe keeps 88 % of its depth (0.38 dB) and drifts past the laser every 0.41 pm, about 4 mK of DFB temperature, as a slow wander of the received power; the chip's 7.2 GHz ripple sits inside the 50 Gb/s signal's band as an echo 7 bits late at −32 dB. Over the link's real 2 km the round trip is 19.6 µs, a hundred coherence times, so the fringes average out completely and leave only a doubly reflected copy at −32.8 dB, a small interferometric noise.

**Verdict.** The link's $$S_{21}$$ budget stands. Its $$S_{11}$$ does not: the transmit coupler alone puts −22.6 dB back into the laser, so the reference link needs an isolator after the laser, as the fibre-pigtailed laser packages of Section 28.2 provide, or couplers that reflect below about −33 dB.

</div>

<figure id="fig-12-2">
  <img src="{{ '/assets/figs/ch11_txrx.svg' | relative_url }}" style="width:640px" alt="a: block diagram of one lane of the reference link, from a DFB laser through a ring modulator and routing, a transmit grating, a connector, 2 km of fibre, a second connector and a receive grating to the demultiplexer and photodiode, with the S21 of each block in dB above it (minus 3.8, 3.0, 0.5, 0.4, 0.5, 3.0 and 1.5) and the S11 of the reflecting blocks (minus 15 for the gratings, minus 50 for the connectors); blue return paths show the transmit grating's reflection reaching the laser at minus 22.6 dB and the receive grating's at minus 31.4 dB. b: two plots of S21 minus its mean against wavelength, a sinusoidal ripple of 0.44 dB peak to trough with a period of 57.5 pm for couplers 5 mm apart on a chip, and the same ripple with a period of 0.409 pm for couplers joined by 2 m of fibre. c: horizontal bars of the reflected power at the laser: transmit grating minus 22.6, receive grating minus 31.4, connectors minus 63.6 and minus 65.4, sum minus 22.1 dB, against a shaded DFB limit from minus 40 to minus 30 dB">
  <figcaption><span class="capnum">Figure 12.2.</span> <strong>The reference link as a chain of two-ports (Worked Example 12.1).</strong> (a) One lane of Table 42.1, with the \(S_{21}\) and \(S_{11}\) of each block in dB; the blue paths are the grating couplers' reflections, referred to the laser by subtracting twice the loss in between. (b) \(S_{21}\) of two grating couplers (−3 dB, −15 dB reflection each) with 2 dB of round-trip loss between them, for a monochromatic source: 5 mm of strip waveguide (\(n_g\) = 4.18) and 2 m of fibre with two connectors (\(n_g\) = 1.468) ripple by the same 0.44 dB, with periods 140 times apart. (c) The reflections reaching the laser against the DFB's tolerance of about −40 to −30 dB (Figure 26.5): the transmit coupler alone exceeds it by 7–17 dB. Connectors assumed at −50 dB. Drawn by <code>figsrc/ch11_sparams.py</code>.</figcaption>
</figure>

**Measuring S21 and S11 against wavelength.** A power meter behind a swept laser gives $$\lvert S_{21}\rvert^2$$, which is what [Chapter 40]({% link chapters/40_testing.md %}#403calibration-and-de-embedding) de-embeds with loopbacks. An **optical vector network analyser** measures the complex $$S_{21}$$ and $$S_{11}$$: a tunable laser sweeps through the device and through a reference arm, and the interference of the two, recorded against wavelength with a polarisation-diverse receiver, gives the amplitude and phase of the transmitted and reflected light, hence the loss, the group delay and the dispersion. **Optical frequency-domain reflectometry** (OFDR) {% include cite.html keys="soller2005" %} uses the same interferometer and Fourier-transforms the reflected spectrum into reflection against distance, each reflector appearing at $$z = ct/(2n_g)$$. A sweep over a band $$B$$ resolves $$c/(2n_gB)$$: 40 nm (5.0 THz) separates reflections 7.2 µm apart on a silicon chip and 20.5 µm apart in fibre, and a 0.1 pm (12.5 MHz) step reaches 4.1 m of fibre. So OFDR finds which coupler, facet or bend causes a ripple, and the ripple period does the same by hand: $$L = \lambda^2/(2n_g\Delta\lambda)$$.

**Try it.** Build a chain of up to four blocks, set each one's $$S_{21}$$, $$S_{11}$$ and the spacing to the next, and watch the ripple, the power sent back to the source and the decibel budget. Switch to the RF chain for the electrical side of Section 12.5, or to the lossless sandbox of Section 12.2.

{% include demos/sparams.html %}

## <span class="secnum">12.5</span>S-parameters on the RF side

The electrical half of a transceiver is measured the same way, with a vector network analyser (VNA) on 50 Ω ports, and the same reasoning about matches and echoes applies.

**A travelling-wave electrode as a two-port.** Probe the electrode of [Chapter 21]({% link chapters/21_modulators.md %})'s 3 mm silicon MZM at both ends, with no termination: port 2 of the VNA is the 50 Ω termination. Its $$S_{11}$$ shows the impedance match, and its $$S_{21}$$ the electrode loss ([Figure 12.3](#fig-12-3)a). A junction-loaded line whose loss grows as $$\alpha_0\sqrt{f}$$ reproduces Chapter 21's 30 GHz at 3 mm when velocity-matched if $$\alpha_0 = 3.9$$ dB/(cm·√GHz): 6.4 dB over the 3 mm at 30 GHz, the loss at which the drive the light sees, averaged along the electrode, $$(1 - e^{-\alpha L})/(\alpha L)$$, is down by 3 dB. With $$n_\mathrm{RF} = 3.6$$ against $$n_g = 3.9$$ the bandwidth becomes 27.8 GHz; velocity mismatch alone would allow 147 GHz, as Worked Example 21.1 says. A 50 Ω line has no $$S_{11}$$ at all. If the junction loads the line down to 40 Ω (an illustrative value), $$S_{11}$$ rises to −15.6 dB (−13.2 dB without loss) at 6.9 GHz and returns to zero every $$c/(2n_\mathrm{RF}L) = 13.9$$ GHz, while $$S_{21}$$ barely changes.

**The electro-optic S21.** What matters for the light is the **EO response**: the modulation of the optical power against the frequency of the drive. A **lightwave component analyser**, a VNA with a calibrated optical source and photoreceiver ([Section 40.6]({% link chapters/40_testing.md %}#406high-speed-testing)), measures it as an $$S_{21}$$ from an electrical port to an optical one, usually normalised to its low-frequency value, and the EO bandwidth is where it falls by 3 dB (electrical). [Figure 12.3](#fig-12-3)b shows why the 40 Ω line matters more here than its −15.6 dB suggests: terminated in 50 Ω, the wave reflected at the far end adds to the drive at low frequencies, where it is in step with the light, but not at high ones, so the response drops by 1.0 dB within the first few gigahertz and the 3 dB bandwidth falls from 27.8 to 12.1 GHz. Terminated in its own 40 Ω the line reflects nothing and recovers the full 27.8 GHz, at the price of 11 % less voltage from a 50 Ω driver.

**The photodiode's S22 and O/E response.** Seen from its electrical port, Chapter 22's germanium photodiode is a current source behind 22 fF and about 20 Ω. Its $$S_{22}$$ is nearly a full reflection: −0.20 dB at 25 GHz and −0.68 dB at 48 GHz, at a phase that turns with frequency. A photodiode is not matched to 50 Ω and should not be; it drives the TIA as a current ([Chapter 22]({% link chapters/22_pd.md %})). The same measurement with the optical port first gives its **O/E $$S_{21}$$**, the responsivity against frequency, $$20\log_{10}(0.93\ \mathrm{A/W}) = -0.63$$ dB relative to 1 A/W at low frequency. The product of its transit-time and RC responses (54 and 103 GHz) falls by 3 dB at 46.6 GHz, close to the 48 GHz of Chapter 22's rule of thumb.

<figure id="fig-12-3">
  <img src="{{ '/assets/figs/ch11_rf.svg' | relative_url }}" style="width:620px" alt="a: electrical S-parameters in dB against frequency from 0 to 67 GHz: S21 of a 3 mm travelling-wave electrode falling from 0 to about minus 9.6 dB for 50 and 40 ohm lines, nearly on top of each other; S11 of the 40 ohm line rising to about minus 15.6 dB with nulls every 13.9 GHz; the photodiode's S22 close to 0 dB, falling to about minus 1 dB at 67 GHz. b: normalised responses in electrical dB against frequency: the MZM's electro-optic response with a 50 ohm line crossing minus 3 dB near 28 GHz, the same with a 40 ohm line and 50 ohm termination dropping quickly and crossing minus 3 dB near 12 GHz, with a 40 ohm line and 40 ohm termination on top of the 50 ohm curve, and the germanium photodiode's opto-electronic response crossing minus 3 dB near 47 GHz">
  <figcaption><span class="capnum">Figure 12.3.</span> <strong>The RF side in S-parameters.</strong> (a) The 3 mm travelling-wave electrode of Chapter 21 measured as a two-port on 50 Ω (\(n_\mathrm{RF}\) = 3.6, loss 3.9 dB/(cm·√GHz)): \(S_{21}\) is the electrode loss, nearly the same for 50 and 40 Ω lines; a 40 Ω line's \(S_{11}\) ripples every 13.9 GHz. Chapter 22's photodiode (22 fF, 20 Ω) has \(S_{22}\) close to 0 dB: a full reflection. (b) Normalised electro-optic response of the MZM (\(n_g\) = 3.9): 27.8 GHz with a matched line; 12.1 GHz with a 40 Ω line ending in 50 Ω; 27.8 GHz again when the 40 Ω line ends in 40 Ω. The photodiode's opto-electronic response, transit (54 GHz) times RC (103 GHz), crosses −3 dB at 46.6 GHz. Simple line models; the electrode's 40 Ω is illustrative. Drawn by <code>figsrc/ch11_sparams.py</code>.</figcaption>
</figure>

**Calibration and de-embedding.** A VNA measures the device through cables, connectors, bias tees and probes, each an unknown two-port in front of each port. **Calibration** measures known standards and solves for these error boxes, moving the reference planes to the probe tips. **SOLT** uses a short, an open, a load and a thru, all of which must be known; **TRL** uses a thru, an unknown but repeatable reflect and a line whose impedance sets the reference, which suits on-wafer lines {% include cite.html keys="engen1979" %}, and multiline TRL uses several lines to cover a wide band {% include cite.html keys="marks1991" %}. What lies between the probe tips and the device, pads and access lines, is then removed by **de-embedding**: with T-matrices, $$T_\mathrm{DUT} = T_A^{-1}\,T_\mathrm{meas}\,T_B^{-1}$$, or by subtracting the open and short pad structures measured on the same wafer. An LCA adds the optical side's calibration, the photoreceiver's own known response, so that what remains is the modulator's or the photodiode's alone.

**Why reflections close the eye.** Between the driver and the electrode lie a package line and a bond wire, and each joint reflects. Take a driver whose output has a return loss of 10 dB ($$\lvert\Gamma\rvert = 0.32$$), 2 mm of package line ($$n \approx 2.2$$) and a 0.2 nH bond wire to the 40 Ω electrode: at 25 GHz the wire alone reflects −10.5 dB, and wire and electrode together −8.9 dB ($$\lvert\Gamma\rvert = 0.36$$). Part of every bit is reflected at the electrode, again at the driver, and arrives as an echo of $$0.32 \times 0.36 = 0.11$$ of the signal, 31 ps (1.6 bits at 50 Gb/s) late, followed by fainter ones. In the worst data pattern the echoes subtract from the eye's opening, by $$\sum_k \rho^k = 12.9$$ %, about 0.6 dB of optical power at the receiver. In the frequency domain this is the ripple of Section 12.3 in the drive's $$S_{21}$$. The remedies are the same as for light: shorter or flip-chip connections, matched driver outputs and terminations, and equalisation for what remains ([Chapter 42]({% link chapters/42_links.md %})).

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The transmission budget of [Chapter 42]({% link chapters/42_links.md %}) stands: with small reflections the decibels add, and the lane's $$S_{21}$$ is −12.7 dB, so the +10 dBm laser puts −2.7 dBm on the photodiode. The reflection budget does not. With −15 dB grating couplers the transmit coupler alone returns −22.6 dB to the laser, and the whole chain −22.1 dB, 8 to 18 dB more than a DFB tolerates (Worked Example 12.1). The two couplers also form a cavity that ripples the transmission by 0.44 dB, every 0.41 pm over a 2 m patch cord or every 57.5 pm on a 5 mm chip. So the reference link needs an isolator after the laser (20 dB brings the feedback to −42.1 dB), or couplers that reflect below about −33 dB, and a test set-up should expect ripple wherever two reflectors face each other. On the RF side the same bookkeeping says the driver, the bond wire and the electrode must be matched to 50 Ω: a 10 dB return loss at each end already costs about 0.6 dB of eye.

</div>

## Reading

{% include reflist.html keys="kurokawa1965,pozar2012,haus1984,soller2005" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- S-parameters relate power waves at stated planes: IL = $$-20\log_{10}\lvert S_{21}\rvert$$, RL = $$-20\log_{10}\lvert S_{11}\rvert$$, and moving a plane only rotates their phases.
- Reciprocity gives $$S_{12} = S_{21}$$, broken only by magneto-optics or time modulation; losslessness ($$S^\dagger S = I$$) gives a coupler's −j and forbids a matched, reciprocal, lossless 3-port, so a Y-branch run backwards loses half the light.
- Decibels add only when reflections are small: two reflections ripple the transmission by about $$17.4\rho$$ dB every $$\lambda^2/(2n_gL)$$.
- In the reference link the transmit grating coupler alone returns −22.6 dB to the laser: an isolator, or couplers below about −33 dB, is needed.
- An electrode, an electro-optic modulator and a photodiode are two-ports too; their match to 50 Ω and their S21 set the RF bandwidth and the eye.

</div>

## Check yourself

{% include quiz.html %}
