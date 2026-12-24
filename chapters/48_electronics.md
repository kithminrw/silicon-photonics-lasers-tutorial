---
title: "48. Electronics Meets Photonics: Integration and Co-Packaging"
parent: "Part X · Systems and Applications"
nav_order: 48
permalink: /part-10/ch48/
chapter: 48
---

# <span class="chapnum">Chapter 48</span>Electronics Meets Photonics: Integration and Co-Packaging

Every photonic chip in this book needs an electronic one: to drive its modulators, amplify its photocurrents and hold its rings in place. How the two are joined often decides more about the finished system than the photonic devices do.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- turn the capacitance of a joint into receiver sensitivity, laser power and energy per bit;
- compare wire bonds, micro-bumps, hybrid bonds and single-chip integration;
- work out whether the fibres fit along the edge of a chip;
- control a thousand heaters without a thousand wires, and see where that stops working;
- plan for heat, test and repair in a co-packaged system.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

A switch chip needs 51.2 Tb/s of optical data in each direction. The reference link's design, four wavelengths of 50 Gb/s on each fibre, is to provide it from the same package. How should the photonic and electronic chips be joined, and do the fibres fit?

</div>

## <span class="secnum">48.1</span>Why the last millimetre matters

A photodiode turns light into charge, and that charge has to raise the voltage of a wire before a transistor can notice it. The larger the capacitance of the wire, the more light it takes. The same wire on the other side has to be charged and discharged by the driver of a modulator. In both directions the optics can be excellent, and the connection still spoils the result.

A wire in or on a chip has about 0.2 pF for every millimetre of its length, almost whatever its width, because the capacitance depends only on the ratio of its dimensions {% include cite.html keys="miller2017aj" %}. Sending random bits along 1 mm at 0.8 V costs $$\tfrac14CV^2$$ = 32 fJ per bit, more than the 20 fJ of the ring modulator of [Chapter 21]({% link chapters/21_modulators.md %}). Beyond a few millimetres at these rates, a wire must be treated as a transmission line with a termination and an equaliser, and the cost jumps to picojoules. This is the argument for bringing the light as close to the transistors as possible.

## <span class="secnum">48.2</span>Four ways to join two chips

<figure id="fig-48-1">
  <img src="{{ '/assets/figs/ch48_assemblies.svg' | relative_url }}" style="width:700px" alt="Four cross-sections. (a) A photonic and an electronic chip side by side on a board, joined by a wire that arches from pad to pad. (b) An electronic chip lies face down on a photonic chip, with solder bumps between pads. (c) The two chips are bonded face to face with no gap, and small copper pads meet at the seam. (d) One chip holds the photodiode and the transistors in the same silicon layer, joined by a wire in the metal above">
  <figcaption><span class="capnum">Figure 48.1.</span> <strong>Four ways to connect a photodiode to its amplifier</strong>, in cross-section. (a) Wire bond between chips side by side. (b) Electronic chip face down on micro-bumps. (c) Hybrid bond: the two chips' oxide and copper surfaces are joined directly. (d) Monolithic: photonics and transistors in one chip. Silicon guides and germanium photodiodes on the left of each photonic chip, transistor layers in blue. Schematic, not to scale. Drawn by <code>figsrc/ch48_figs.py</code>.</figcaption>
</figure>

- **Wire bond.** The two chips lie side by side. The method is old, cheap and easy to rework, but pads can only sit along the edges, and the wire is an inductor ([Section 18.9]({% link chapters/18_fiberarrays.md %})).
- **Micro-bumps.** The electronic chip is turned over and soldered onto the photonic one. Connections can sit anywhere on the surface, tens of micrometres apart.
- **Hybrid bond.** Both chips are polished flat and pressed together, so that oxide bonds to oxide and copper to copper. There is no solder and no gap, and the pitch falls below 10 µm. A related process, with vias etched through the oxide after bonding, reached a 4 µm pitch and about 3 fF per connection, and its authors put a micro-bump at ten times that or more {% include cite.html keys="stojanovic2015" %}.
- **Monolithic.** Waveguides, photodiodes and transistors are made in the same wafer. Section 48.7 looks at what this gains and what it gives up.

An **interposer** is a fifth option that combines with the others: a passive silicon, glass or organic plate with fine wiring on which several chips sit next to each other. The photonic chip itself can be the interposer and carry the electronic chips.

The capacitance of a pad follows from its area, as for any parallel plate:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Capacitance of a pad</div>

$$C_\mathrm{pad} = \varepsilon_0\varepsilon_r\,\frac{a^2}{h}$$

</div>

for a square pad of side $$a$$ over an oxide of thickness $$h$$. With 4 µm of oxide ($$\varepsilon_r$$ = 3.9), a 75 µm wire-bond pad has 49 fF, a 40 µm bump pad 14 fF and a 5 µm hybrid-bond pad only 0.2 fF. The capacitance falls with the square of the size, and this is why a finer pitch helps twice: more connections, and a lighter load on each.

**Table 48.1. Joints compared.** The capacitance is that of one connection with both its pads. Pitches are typical; the densities follow from them.
{: .tabcaption #tab-48-1 }

| Joint | Pitch | Connections | Capacitance | Inductance |
|---|---|---|---|---|
| Wire bond, 1 mm | 100 µm | 10 per mm of edge | 97 fF (75 µm pads) | 1 nH |
| Micro-bump | 50 µm | 400 per mm² | about 15 fF ([Section 22.8]({% link chapters/22_pd.md %})); 30 fF or more for older pillars | about 20 pH |
| Hybrid bond | 10 µm or less | 10 000 per mm² or more | about 3 fF | about 1 pH |
| Monolithic | that of the metal layers | as many as needed | about 0.2 fF per µm of wire | negligible |

## <span class="secnum">48.3</span>What a femtofarad costs

[Section 22.8]({% link chapters/22_pd.md %}) designed the front end of the reference link's receiver. Its noise comes mostly from the capacitance at the input: the photodiode with its wiring (22 fF), the transistor (12.7 fF) and the joint between them. [Figure 48.2](#fig-48-2)a repeats that calculation for other joints. Around this design the noise grows almost in a straight line,

$$i_n \approx 2.28\ \mu\mathrm{A} + 0.057\ \mu\mathrm{A} \times \frac{C_\mathrm{joint}}{1\ \mathrm{fF}},$$

and the power that the receiver needs grows with it.

<figure id="fig-48-2">
  <img src="{{ '/assets/figs/ch48_joint.svg' | relative_url }}" style="width:680px" alt="Left: receiver sensitivity against the capacitance of the joint, rising from minus 13.0 dBm with no joint through minus 12.7 for a hybrid bond and minus 11.6 for a micro-bump to minus 7.7 for a wire bond. Right: stacked energy per bit: 3.3 picojoules for monolithic, 3.4 for a hybrid bond, 3.7 for a micro-bump and 5.7 for a wire bond, whose lasers alone take 3.3; the 5 picojoule target is dashed">
  <figcaption><span class="capnum">Figure 48.2.</span> <strong>What the joint costs.</strong> (a) Sensitivity at 50 Gb/s and a BER of 10⁻¹² against the capacitance of the joint, for the receiver of Section 22.8. (b) Energy per bit of the reference link (Table 42.1) with the laser power adjusted to keep the margin, and with the joint's capacitance added to the modulator. The inductance of the wire bond is left out, so its real result is worse. Drawn by <code>figsrc/ch48_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 48.1 · The reference link with other joints</div>

The link was designed with micro-bumps: 15 fF, −11.6 dBm and lasers that take 1.33 pJ/bit.

- **Hybrid bond**, 3 fF: the noise falls from 3.14 to 2.46 µA, and the receiver needs 1.1 dB less light. If the lasers are turned down by the same amount, they take 1.04 pJ/bit.
- **Wire bond**, 97 fF: the noise rises to 7.76 µA. The receiver needs 3.9 dB more light, and the lasers take 3.29 pJ/bit. The link as a whole goes from 3.7 to 5.7 pJ/bit and misses its 5 pJ/bit target.
- **The modulator** gains as well. With its own 20 fF and 2 V, $$\tfrac14CV^2$$ is 23 fJ with a hybrid bond, 35 fJ with a bump and 117 fJ with a wire bond.

The electrical connection changes the *optical* power budget. That is the main reason to care about it.

</div>

The wire bond has a second problem. Its inductance and the capacitances at its two ends resonate, here at about 28 GHz, below the 45 GHz that the receiver is meant to pass. Its place is with slow signals: heaters, monitors and supplies.

At the other end of the range, a demonstration with 80 transmitters and 80 receivers bonded in three dimensions used 50 fJ per bit in the transmitter's front end and 70 fJ in the receiver's, at 10 Gb/s per channel and 5.3 Tb/s per square millimetre {% include cite.html keys="daudlin2025" %}. The recipe was many slow channels with tiny capacitances. Laser power is not included in those numbers.

**Try it.** Join the photodiode to its amplifier in four ways. Change the pads and the length of the wire, and follow the capacitance through to the energy per bit.

{% include demos/epic.html %}

## <span class="secnum">48.4</span>Getting the light in and out

Bumps cover an area, but fibres come in along an edge. The usual spacing of a fibre array is 127 or 250 µm ([Section 18.1]({% link chapters/18_fiberarrays.md %})). The edge of a chip is therefore a scarce resource, called its **shoreline** or beachfront.

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Edge taken by the fibres</div>

$$W = \frac{2S}{N_\lambda R_\lambda}\,p_\mathrm{fibre}$$

</div>

Here $$S$$ is the data rate in one direction, $$N_\lambda$$ the number of wavelengths on a fibre, $$R_\lambda$$ the rate of each and $$p_\mathrm{fibre}$$ the pitch. The factor of two counts one fibre for each direction.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 48.2 · Fibres for 51.2 <span class="nc">Tb/s</span></div>

A fibre with 4 × 50 Gb/s carries 200 Gb/s. For 51.2 Tb/s in each direction that makes 2 × 256 = 512 fibres, or 65 mm at a pitch of 127 µm. A 25 mm chip has 100 mm of edge in all, so two thirds of it would be fibre, before the lasers' supply fibres are counted. At a pitch of 250 µm they would not fit.

With 8 × 100 Gb/s per fibre it takes 128 fibres and 16 mm.

</div>

<figure id="fig-48-3">
  <img src="{{ '/assets/figs/ch48_edge.svg' | relative_url }}" style="width:540px" alt="Length of edge taken by fibres against the data rate per fibre, on logarithmic axes, for 25.6, 51.2 and 102.4 terabits per second in each direction. At 51.2 terabits per second the line passes 65 millimetres at 200 gigabits per second per fibre and 16 millimetres at 800. A dashed line at 100 millimetres marks all four edges of a 25 millimetre chip">
  <figcaption><span class="capnum">Figure 48.3.</span> <strong>The shoreline problem.</strong> Edge length taken by fibres at a 127 µm pitch, for three switch sizes. The dots are the two cases of Worked Example 48.2. Each doubling of the switch needs twice the data on each fibre, or twice the edge. Drawn by <code>figsrc/ch48_figs.py</code>.</figcaption>
</figure>

There are four ways out: more wavelengths on each fibre ([Chapter 15]({% link chapters/15_wdm.md %})), more bits per symbol or both polarisations ([Section 42.4]({% link chapters/42_links.md %})), several rows of fibres on grating couplers ([Chapter 16]({% link chapters/16_gc.md %})), and fibres with several cores. The first is the most natural for ring-based links, since a ring adds a wavelength without taking any edge.

## <span class="secnum">48.5</span>A thousand heaters

Large photonic circuits need many slow signals. A 32 × 32 switch may have 1024 phase shifters ([Chapter 46]({% link chapters/46_switching.md %})), and a phased array thousands ([Chapter 47]({% link chapters/47_beams.md %})). One pad for each does not fit along an edge.

**Row–column addressing** borrows an idea from displays. Each heater sits where a row wire crosses a column wire, with a diode in series so that current flows only through the chosen ones. Then $$M \times K$$ heaters need $$M + K$$ wires. A demonstration ran 15 heaters in a 3 × 5 matrix from 8 pads, with digital pulses of varying width instead of analogue voltages {% include cite.html keys="ribeiro2020" %}.

The rows take turns, so each heater is on for at most $$1/M$$ of the time, and its temperature must not fall much before its next turn:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Row–column addressing with M rows</div>

$$P_\mathrm{pulse} \ge M\,P_\mathrm{average}, \qquad \text{ripple} \approx \frac{T_\mathrm{refresh}}{\tau_\mathrm{th}}$$

</div>

<figure id="fig-48-4">
  <img src="{{ '/assets/figs/ch48_matrix.svg' | relative_url }}" style="width:680px" alt="Left: a matrix of three rows and four columns. At each crossing a heater and a diode join the row wire to the column wire; row 2 is active and three of its heaters are on. Right: temperature of a heater relative to its average against time. Refreshed every 7.3 microseconds it swings between 0.6 and 1.6; every 0.73 microseconds it ripples by about 10 percent; every 73 nanoseconds it looks steady">
  <figcaption><span class="capnum">Figure 48.4.</span> <strong>Many heaters on few wires.</strong> (a) Twelve heaters in three rows and four columns need seven wires. The diodes stop current from finding a way back through other heaters. Row 2 is active, and three of its heaters are on (red). (b) Temperature of a plain TiN heater (time constant 7.3 µs) in a matrix of 32 rows, relative to its average, for three refresh times. Drawn by <code>figsrc/ch48_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 48.3 · 1024 heaters on 64 wires</div>

A 32 × 32 matrix needs 64 wires instead of 1025. Take plain TiN heaters that hold π on average, 25.6 mW each, with a rise time of 16 µs ([Table 19.1]({% link chapters/19_thermal.md %}#tab-19-1)), so $$\tau_\mathrm{th} = 16/2.2 = 7.3$$ µs.

- **Pulse power**: 32 × 25.6 mW = 819 mW in every heater. That is far too much for a strip of metal a micrometre or two wide.
- **Refresh**: for 1 % of ripple all rows must be served within 73 ns, or 2.3 ns for each row. That is a radio-frequency signal on wires that were meant to be slow.

Undercut heaters need 4.3 mW and cool twelve times more slowly. They take pulses of 138 mW and 26 ns for each row, which is uncomfortable but possible.

</div>

Row–column addressing therefore suits tens of heaters, or slow and efficient ones. For a thousand plain heaters there is a better answer: an electronic chip on top, with one small driver directly above each heater. At a pitch of 50 µm, 1024 bumps cover only 2.6 mm². The same chip then holds the lock loops of [Section 19.5]({% link chapters/19_thermal.md %}), and only a digital bus and the supply go to the outside.

## <span class="secnum">48.6</span>Next to a hot processor

**Co-packaged optics** puts the optical engines on the package of the switch or processor ([Section 18.7]({% link chapters/18_fiberarrays.md %}), [Section 42.6]({% link chapters/42_links.md %})). The electrical path shrinks from tens of centimetres to millimetres. At 51.2 Tb/s, each picojoule per bit saved is worth 51 W. Reviews describe the state of the art and the open problems {% include cite.html keys="tan2023cpo,minkenberg2021,margalit2021" %}. Three problems belong to photonics.

**Temperature.** The processor beside the engine dissipates hundreds of watts, and its load changes in milliseconds. If the photonic chip warms by 20 K, a silicon ring moves by 1.5 nm, almost half a channel spacing, and its heater has to give up 5.6 mW to follow. The heaters must therefore start with that much in reserve, and the lock loops must be faster than the processor's load changes.

**Lasers.** They lose efficiency and life when hot ([Chapter 30]({% link chapters/30_thermal.md %})), and there are many of them. The usual solution leaves them outside, in a module at the front panel, and brings their light in by polarisation-maintaining fibre. The price is an extra coupling at each end and high power in one fibre.

**Repair.** A pluggable module that fails is swapped in a minute. An engine soldered next to a processor is not.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 48.4 · Lasers that cannot be replaced</div>

Suppose a laser fails at random at 100 FIT, one failure in 10⁷ hours, wear-out not included ([Chapter 31]({% link chapters/31_reliability.md %})). In five years (43 830 h) one laser fails with a probability of 0.44 %. In a package with 64 of them, the chance that at least one fails is

$$1 - e^{-64 \times 0.0044} = 24\ \%,$$

and with 256 lasers it is 67 %. Either the lasers sit in a module that can be replaced, or the package carries spare ones that take over.

</div>

## <span class="secnum">48.7</span>One chip or two

Putting everything on one chip removes the joint altogether. It has been done without changing a commercial 45 nm process at all, except that the silicon below the waveguides was removed afterwards to stop them leaking: a microprocessor with 70 million transistors and 850 photonic components used light to talk to its memory {% include cite.html keys="sun2015" %}. Another project added a polysilicon photonic layer to an ordinary bulk CMOS process {% include cite.html keys="atabaki2018" %}.

Yet most products use two chips. The reasons are practical:

- **Different needs.** Photonics wants thick oxide below the waveguides, 220 nm or more of silicon, germanium and low loss. It gains nothing from the finest transistors. Advanced transistors want thin layers and none of these extras.
- **Different sizes.** A ring is 10 µm across and an MZM millimetres long, at any node. A square millimetre of an advanced process costs many times more than one of a photonic process, and the photonics would fill it with devices that do not shrink.
- **Different timing.** Two chips can be improved and replaced one at a time.

The balance shifts when a system needs very many simple channels, or when the electronics can be old and cheap, as in sensors. As hybrid bonding brings the capacitance of a joint close to that of an on-chip wire, the electrical advantage of a single chip becomes small: in [Figure 48.2](#fig-48-2)b it is less than 0.1 pJ/bit.

## <span class="secnum">48.8</span>Test, yield and choosing

A finished package is only as good as its worst part. If each of 16 engines works with probability $$y$$, all of them work with $$y^{16}$$: 72 % for $$y$$ = 0.98 and 85 % for 0.99. An expensive processor is then thrown away because of a cheap optical engine. The rule is therefore to assemble only **known good dies**. That means testing the photonic wafer with light ([Chapter 40]({% link chapters/40_testing.md %})), testing each engine after its two chips are joined, and choosing an order of assembly in which the most valuable part comes last.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Bonding hides the couplers</div>

Once an electronic chip lies face down over a photonic one, light can no longer reach the grating couplers under it, and probes no longer reach the pads. Plan the test before the layout. Keep the couplers and a few test pads outside the shadow of the upper chip, and add loop-backs that let an engine test itself. Section 18.8 lists more rules of this kind.

</div>

To choose a joint, work from the needs of the circuit:

| If the circuit has … | choose |
|---|---|
| a few slow signals, or is a prototype | wire bonds |
| lanes of 25 Gb/s and more, up to a few hundred of them | micro-bumps |
| thousands of heaters or detectors | micro-bumps with drivers above each device |
| dense, low-power channels by the hundred | hybrid bonds |
| simple photonics with modest electronics, in large numbers | a monolithic process |

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Join the chips face to face. Micro-bumps are enough for the reference link: −11.6 dBm of sensitivity and 3.7 pJ/bit. A hybrid bond improves this to −12.7 dBm and 3.4 pJ/bit, which is worth about 16 W in a 51.2 Tb/s switch. Wire bonds are out, both for their capacitance and for their resonance.

The fibres are the harder part. At 200 Gb/s per fibre, 512 of them take 65 of the 100 mm of edge, and nothing is left for the next generation. Going to eight wavelengths of 100 Gb/s brings this down to 16 mm. So the first change to the reference design is not a better joint but more data on each fibre.

Leave the lasers outside in a replaceable module, give every ring a heater reserve of about 6 mW for the processor's heat, and test every engine before it goes near the switch chip.

</div>

## Reading

{% include reflist.html keys="miller2017aj,margalit2021,minkenberg2021,tan2023cpo,stojanovic2015,daudlin2025,sun2015,atabaki2018,ribeiro2020,shekhar2024" %}

## Problems

1. **A smaller pad.** A wire-bond pad is reduced from 75 to 50 µm on both chips. Find the new capacitance of the joint and the receiver's noise.

    <details markdown="1">
    <summary>Solution</summary>

    The area falls to $$(50/75)^2$$ = 0.44, so 97 fF become 43 fF. The noise is $$2.28 + 0.057 \times 43 = 4.7$$ µA, or 1.8 dB more light than with micro-bumps instead of 3.9 dB.

    </details>

2. **The next switch.** A switch needs 102.4 Tb/s each way and may use half of a 100 mm edge for fibres at 127 µm. What must each fibre carry?

    <details markdown="1">
    <summary>Solution</summary>

    50 mm hold 393 fibres, 196 for each direction. Each must carry $$102.4/196$$ = 0.52 Tb/s, for example six wavelengths of 100 Gb/s with some reserve.

    </details>

3. **Rows and columns.** An array has 256 undercut heaters of 4.3 mW with a time constant of 84 µs. Compare a 16 × 16 matrix with a 4 × 64 matrix (4 rows): wires, pulse power and time for each row at 1 % ripple.

    <details markdown="1">
    <summary>Solution</summary>

    The refresh time is 0.84 µs in both cases. 16 × 16: 32 wires, 69 mW pulses, 52 ns per row. 4 × 64: 68 wires, 17 mW pulses, 210 ns per row. Fewer rows make life easier for the heaters and the timing, and cost wires.

    </details>

4. **Spare lasers.** A package has 64 lasers of 100 FIT and one spare that can replace any of them. Estimate the chance that it fails within five years.

    <details markdown="1">
    <summary>Solution</summary>

    It fails when two or more of the lasers have failed. With an expected number $$m = 64 \times 0.0044 = 0.28$$, the chance is $$1 - e^{-m}(1 + m) = 3.3$$ %, instead of 24 % without the spare (the spare's own failures are ignored).

    </details>

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Capacitance at the joint costs light. In the reference receiver each femtofarad adds about 0.057 µA of noise; a wire bond needs 3.9 dB more light than a micro-bump, and a hybrid bond 1.1 dB less.
- A pad's capacitance falls with the square of its size, so finer joints give more connections and lighter ones.
- Fibres need edge: 51.2 Tb/s each way at 200 Gb/s per fibre takes 65 mm. More data per fibre is the way out.
- Row–column addressing saves wires, but the pulses grow with the number of rows, and the refresh must be much faster than the heaters cool. For a thousand heaters, put the drivers on top.
- In a co-packaged system the temperature, the lasers and repair decide the design. Keep the lasers replaceable or carry spares.
- One chip removes the joint, but photonics and transistors want different processes. Hybrid bonding gives most of the electrical benefit with two chips.

</div>

## Check yourself

{% include quiz.html %}
