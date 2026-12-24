---
title: "46. Optical Switches and Switching Networks"
parent: "Part X · Systems and Applications"
nav_order: 46
permalink: /part-10/ch46/
chapter: 46
---

# <span class="chapnum">Chapter 46</span>Optical Switches and Switching Networks

A link joins two fixed ends. A switch lets the light choose where to go, without ever becoming an electrical signal on the way. This chapter builds switches from the cells of earlier chapters, then joins the cells into networks.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- decide when switching light makes sense, from the time a connection is held;
- find what limits the extinction of a 2 × 2 cell: its couplers, its phase error and the loss in one arm;
- count the cells, stages and crossings of the common switch fabrics, and turn them into loss and crosstalk;
- turn crosstalk into a power penalty for a real link;
- compare heaters, carriers, MEMS, phase-change materials and amplifier gates as switches.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

Eight transmitters like the reference link's sit on one chip. We want each of them to reach any of eight receivers, and to change the connections later. Which switch can we put in front of the fibres, and still keep 3 dB of margin?

</div>

## <span class="secnum">46.1</span>Why switch light

A data centre moves its traffic through electronic **packet switches**. A packet switch turns the light into bits, reads the address of every packet, stores it for a moment and sends it on as new light. That is very flexible, but each pass costs two optical transceivers and the switch chip's own power, and the hardware must be replaced whenever the line rate goes up.

An **optical circuit switch** (OCS) only steers the light. It does not know the bit rate, the format or the number of wavelengths, so it survives several generations of transceivers. It adds almost no delay, and its power does not grow with the data rate. The price is that it cannot read addresses: someone must decide in advance which input goes to which output, and nothing passes while the connection changes.

This trade is worth making where traffic is steady. Google has described data-centre networks in which mirror-based circuit switches replace the top layer of packet switches {% include cite.html keys="urata2022,poutievski2022" %}. The company reports 30 % lower capital cost and 41 % lower power over the decade in which the network evolved this way, though the switches are only one of several changes behind those figures. The same kind of switch wires up a machine-learning computer of 4096 chips, for less than 5 % of the system's cost and 3 % of its power {% include cite.html keys="jouppi2023" %}.

Whether a circuit is worth setting up depends on how long it is held:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Duty cycle of a switched circuit</div>

$$D = \frac{T_\mathrm{hold}}{T_\mathrm{hold} + T_\mathrm{switch}}, \qquad T_\mathrm{hold} \ge 9\,T_\mathrm{switch}\ \text{ for }\ D \ge 90\,\%$$

</div>

$$T_\mathrm{switch}$$ is the whole dead time: the switch itself, plus the time the receivers need to find the new signal's power, clock and wavelength.

<figure id="fig-46-1">
  <img src="{{ '/assets/figs/ch46_duty.svg' | relative_url }}" style="width:520px" alt="Share of time carrying data against the time a connection is held, from 1 nanosecond to 10 seconds, for four switches: carrier injection at 5 nanoseconds, a MEMS coupler at 0.91 microseconds, a heater at 16 microseconds and a mirror at 10 milliseconds. Each curve reaches 90 percent at nine times its switching time. A grey band marks the length of one packet, 60 to 164 nanoseconds">
  <figcaption><span class="capnum">Figure 46.1.</span> <strong>How long must a connection last?</strong> The share of time that carries data, for four switching times. The dots mark 90 %, at nine times the switching time. The grey band is one packet of 1500 to 4096 bytes at 200 Gb/s, 60 to 164 ns. Only a nanosecond switch could follow single packets. Drawn by <code>figsrc/ch46_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 46.1 · Which traffic suits which switch?</div>

- **A mirror switch**, 10 ms: a circuit must last 90 ms for a 90 % duty cycle. Held for 1 ms, it would carry data only 9 % of the time. It suits connections that stay for minutes or days.
- **A heater**, 16 µs ([Table 19.1]({% link chapters/19_thermal.md %}#tab-19-1)): 144 µs is enough.
- **A MEMS coupler**, 0.91 µs {% include cite.html keys="seok2016" %}: 8.2 µs.
- **Carrier injection**, about 5 ns: 45 ns, shorter than one 1500-byte packet at 200 Gb/s (60 ns).

The last line is optimistic. A receiver that takes a microsecond to lock its clock turns a 5 ns switch into a 1 µs switch ([Section 22.9]({% link chapters/22_pd.md %})).

</div>

## <span class="secnum">46.2</span>What makes a good switch

Seven numbers describe a switch. Quote all of them, for the worst path and not only the best.

- **Insertion loss**, from input fibre to output fibre. It comes straight out of the link budget of [Chapter 42]({% link chapters/42_links.md %}).
- **Crosstalk**: the light from all other inputs that reaches an output, relative to the wanted signal.
- **Switching time**, including any settling and any recalibration.
- **Optical bandwidth**: the range of wavelengths over which the loss and crosstalk hold.
- **Polarisation dependence**. A switch between two fibres sees any polarisation, so a silicon switch needs a polarisation-diverse layout or two copies of the fabric ([Section 15.6]({% link chapters/15_wdm.md %}#156polarisation-diversity)).
- **Power**, both to change a connection and to hold it.
- **Port count**, and whether every connection pattern is possible.

Fabrics are classed by that last point. A **strictly non-blocking** fabric can always connect a free input to a free output, whatever else is running. A **rearrangeable** one can make every pattern too, but it may have to move existing connections to do so, which interrupts them for a moment.

## <span class="secnum">46.3</span>The 2 × 2 cell

Most fabrics repeat one small part: a cell with two inputs and two outputs that passes the light straight (**bar**) or swaps it (**cross**). The balanced Mach–Zehnder of [Section 11.4]({% link chapters/11_mzi.md %}) does this with one phase shifter. Three imperfections set how much light goes the wrong way.

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Leakage of a Mach–Zehnder switch cell</div>

$$\begin{aligned}\text{cross state: }\ & x \approx (1 - 2K)^2 + \frac{\epsilon^2}{4}\\[4pt] \text{bar state: }\ & x \approx \frac{\epsilon^2}{4}\\[4pt] \text{loss in one arm: }\ & x = \left(\frac{1 - a}{2}\right)^2\end{aligned}$$

</div>

Here $$K$$ is the power coupling of the two couplers (ideally 0.5), $$\epsilon$$ the phase error in radians and $$a$$ the amplitude that survives the lossier arm.

- **Couplers.** With $$K$$ = 0.45 the cross state leaks 1 %, or −20 dB, and no phase setting removes it. The bar state does not suffer, because the two equal couplers then cancel each other's error. Couplers change with wavelength, so this term usually sets the optical bandwidth.
- **Phase.** An error of 0.063 rad leaks −30 dB. Fabrication alone gives a 1 mm pair of arms 0.29 rad, or −16.8 dB, so every cell needs its own correction (Section 11.4).
- **Loss in one arm.** Two waves of different strength cannot cancel completely.

**Heaters** switch without adding loss. They need a few tens of milliwatts per cell and tens of microseconds ([Chapter 19]({% link chapters/19_thermal.md %})). **Carriers** are a thousand times faster, but they absorb.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 46.2 · Why a carrier-injection cell leaks</div>

Take a PIN phase shifter 250 µm long and assume the whole mode sees the carriers. A phase of π needs

$$\Delta n = \frac{\lambda}{2L} = \frac{1.55}{2 \times 250} = 3.1\times10^{-3}.$$

The Soref–Bennett formula of [Chapter 20]({% link chapters/20_eo.md %}) gives this at 1.03 × 10¹⁸ cm⁻³ of electrons and holes, which also absorb 15 cm⁻¹. The driven arm therefore loses 1.63 dB, so $$a$$ = 0.83 and

$$x = \left(\frac{1 - 0.83}{2}\right)^2 = -21.4\ \mathrm{dB}.$$

The signal itself drops by 0.78 dB, and the extinction ratio is 20.6 dB. A longer shifter does not help much: it needs fewer carriers per centimetre, but over more centimetres.

**The cure** is to share the work. Bias the cell halfway with a fixed phase of π/2, then inject into one arm or the other for ±π/2. Each arm now needs 4.6 × 10¹⁷ cm⁻³ and loses 0.72 dB, and the extinction ratio rises to 27.6 dB. A 32 × 32 silicon switch was built this way {% include cite.html keys="qiao2017" %}.

</div>

**Rings** can be cells too. A ring that is tuned onto a channel drops it to the other bus, and a ring tuned away lets it pass ([Chapter 13]({% link chapters/13_rings.md %})). Ring cells are small and use little power, but each one moves only the wavelengths it resonates with, and it must be locked to them.

## <span class="secnum">46.4</span>Joining cells into a fabric

[Figure 46.2](#fig-46-2) shows four ways of joining cells. All of them connect every input to every output; they differ in how many cells they need and in how many a path goes through.

<figure id="fig-46-2">
  <img src="{{ '/assets/figs/ch46_fabrics.svg' | relative_url }}" style="width:700px" alt="Four switch fabrics, each with one path lit in red. (a) An 8 by 8 crossbar: a grid of 64 cells; the light from input 1 runs along its row, turns at one cell and leaves down column 7. (b) An 8 by 8 Beneš network: five columns of four cells joined by crossing waveguides. (c) An 8 by 8 planar network: 28 cells in eight staggered columns, joined only to their neighbours. (d) A 4 by 4 switch-and-select fabric: each input has a tree of 1 by 2 cells, each output has the mirror image, and sixteen waveguides join them">
  <figcaption><span class="capnum">Figure 46.2.</span> <strong>Four switch fabrics, with one path lit.</strong> The 8 × 8 fabrics (a) to (c) all make the same connections: 1→7, 2→3, 3→1, 4→8, 5→5, 6→2, 7→4 and 8→6. (a) Crossbar: the light turns from its row into its column at one cell. (b) Beneš: the fewest cells, but its waveguides cross. (c) Planar network: cells join only neighbours, so nothing crosses. (d) Switch-and-select, drawn for four ports: a tree of 1 × 2 cells after every input and before every output. Schematic; the cell states were found by the routing programs in <code>figsrc/ch46_figs.py</code>.</figcaption>
</figure>

- **Crossbar.** One cell for every pair of ports. The light turns once. A path may meet one cell or $$2N - 1$$, so the loss varies widely between paths.
- **Beneš.** Two halves of a sorting tree, back to back. It needs the fewest cells of the common fabrics, $$(N/2)(2\log_2N - 1)$$, but it is only rearrangeable, and its waveguides cross.
- **Planar network.** Spanke's arrangement of $$N(N-1)/2$$ cells needs no crossings at all, and no planar network can do the job with fewer {% include cite.html keys="spanke1987" %}. Its paths are long.
- **Path-independent layouts.** Here $$N^2$$ cells are wired so that every path meets exactly $$N$$ of them, one of which is switched on. All paths then have nearly the same loss.
- **Switch-and-select.** A tree of 1 × 2 cells sends each input towards the right output, and a second tree at each output accepts only the right input. Unwanted light must slip through two closed switches.

**Table 46.1. Switch fabrics with N inputs and N outputs.** Crosstalk is the first-order sum in the worst case, for cells that each leak a fraction $$x$$.
{: .tabcaption #tab-46-1 }

| Fabric | Cells | Cells on the longest path | Worst crossings | Crosstalk | Blocking |
|---|---|---|---|---|---|
| Crossbar | $$N^2$$ | $$2N - 1$$ | inside the cells | $$(N-1)\,x$$ | non-blocking |
| Beneš | $$\tfrac{N}{2}(2\log_2N - 1)$$ | $$2\log_2N - 1$$ | $$2(N - 1 - \log_2N)$$ | $$(2\log_2N - 1)\,x$$ | rearrangeable |
| Planar | $$N(N-1)/2$$ | $$N$$ | 0 | about $$N x$$ | rearrangeable |
| Path-independent | $$N^2$$ | $$N$$ | about $$N - 1$$ | depends on the cell layout | strictly non-blocking |
| Switch-and-select | $$2N(N-1)$$ of 1 × 2 | $$2\log_2N$$ | $$(N-1)^2$$ on one layer | about $$\log_2N\;x^2$$ | strictly non-blocking |

[Figure 46.3](#fig-46-3)a turns the table into loss, with 0.3 dB per cell and 0.05 dB per crossing (assumed values for good devices). The crossbar and the planar network lose decibels in proportion to $$N$$. The Beneš network grows only as the logarithm of $$N$$ in its cells, but its crossings catch up: at 32 ports, nine cells cost 2.7 dB and 52 crossings another 2.6 dB. The switch-and-select fabric looks best of all, but only if its $$(N-1)^2$$ crossings cost nothing. At eight ports they number 49, and at 32 ports 961. It needs two waveguide layers, so that the guides pass over each other ([Section 8.6]({% link chapters/08_bends.md %}#86transitions-between-layers-and-modes)).

<figure id="fig-46-3">
  <img src="{{ '/assets/figs/ch46_scaling.svg' | relative_url }}" style="width:680px" alt="Left: worst-path loss against port count from 4 to 64 on logarithmic axes. The crossbar rises from 2.1 to 38 decibels, the path-independent and planar fabrics to about 20, the Beneš network to 9.0 and the switch-and-select fabric to 3.6. Right: power penalty against total in-band crosstalk. With 4 decibels of extinction the penalty rises steeply near minus 27 decibels at a bit-error ratio of 1e-12 and near minus 21 decibels with error correction; with a high extinction ratio the walls move up by about 10 decibels">
  <figcaption><span class="capnum">Figure 46.3.</span> <strong>What a fabric costs a link.</strong> (a) Worst-path loss on the chip, with 0.3 dB per cell and 0.05 dB per crossing (assumed). *Switch-and-select is drawn for two waveguide layers, with free crossings. (b) Power penalty against the total crosstalk at the same wavelength, for a receiver limited by its own noise. Each curve ends in a wall: beyond it, more power raises the crosstalk along with the signal. Drawn by <code>figsrc/ch46_figs.py</code>.</figcaption>
</figure>

### Crosstalk becomes a wall

All transmitters use the same wavelengths, so light that leaks from another input lands in the same channel as the signal. No filter can remove it. On the photodiode the two fields beat, and a stray power $$\varepsilon$$ times the signal's makes a current that swings by about $$2\sqrt{\varepsilon}$$ of it. A leak of 1 % in power is a 20 % disturbance. For a high extinction ratio, the penalty follows the same algebra as laser noise in [Section 42.2]({% link chapters/42_links.md %}):

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Power penalty of in-band crosstalk (high extinction ratio)</div>

$$\mathrm{PP}_\mathrm{xt} = \frac{1}{1 - Q^2\varepsilon}$$

</div>

At $$Q$$ = 7.03 a total crosstalk of −20 dB costs 3.0 dB, −25 dB costs 0.7 dB and −30 dB costs 0.2 dB. A modulator with a low extinction ratio makes this much worse, because the useful swing is small while the light that beats is not. With the reference link's 4 dB, −30 dB already costs 1.6 dB, and at −27 dB the penalty is infinite ([Figure 46.3](#fig-46-3)b). The formula treats the beat as Gaussian noise, which is a little pessimistic when there are only a few leaking inputs.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A −30 dB cell is not a −30 dB switch</div>

The leaks of a path's cells add up. In a simulation of 400 random connection patterns, an 8 × 8 Beneš network of −30 dB cells had −23.0 dB of crosstalk at its worst output, as $$5x$$ predicts, and a 32 × 32 one had −20.4 dB. An 8 × 8 switch-and-select fabric of the same cells reached −55.2 dB. Always ask whether a quoted crosstalk is for one cell, for one leaking input, or for all inputs together.

</div>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 46.3 · An 8 × 8 switch in the reference link</div>

The reference link has 5.9 dB of margin ([Table 42.1]({% link chapters/42_links.md %}#tab-42-1)) and wants to keep 3 dB, so a switch may cost 2.9 dB, crosstalk penalty included.

- **Beneš, −30 dB cells.** Loss: 5 × 0.3 + 8 × 0.05 = 1.9 dB. Crosstalk −23.0 dB: beyond the −27 dB wall. It fails at any power.
- **Beneš, −35 dB cells.** Crosstalk −28.0 dB: a penalty of 3.6 dB. With the loss, 5.5 dB. It still fails.
- **The same with KP4 error correction.** The penalty falls to 0.5 dB, and the receiver needs 3.1 dB less light ([Section 22.6]({% link chapters/22_pd.md %})). The switch costs 2.4 dB, and it fits easily.
- **Switch-and-select on two layers, −30 dB cells.** Loss: 6 × 0.3 = 1.8 dB, plus an assumed 0.2 dB for changing layers. The crosstalk penalty is below 0.01 dB. Total 2.0 dB, leaving 3.9 dB of margin, for 112 small cells instead of 20.

A crossbar (up to 4.5 dB) is out on loss alone.

</div>

**Try it.** Build a fabric and look at its worst path. Change the number of ports, the leakage of the cells and the loss of the crossings, then see what is left of the reference link's margin.

{% include demos/switchfab.html %}

## <span class="secnum">46.5</span>MEMS switches: moving the waveguide

A cell that is *off* should do nothing at all to the light passing by. A mechanical switch comes close to that ideal. In the vertical-coupler design of [Figure 46.4](#fig-46-4), two bus waveguides run past a movable polysilicon guide {% include cite.html keys="seok2016" %}. When the movable guide is about a micrometre up, the light does not notice it. The field of a silicon strip decays by $$1/e$$ in about 0.12 µm of air, so 1 µm of lift weakens the coupling by 75 dB. When a voltage pulls it down, it takes the light from one bus and hands it to the other through adiabatic tapers.

<figure id="fig-46-4">
  <img src="{{ '/assets/figs/ch46_mems.svg' | relative_url }}" style="width:680px" alt="Cross-sections of a MEMS switch cell. Left: a polysilicon coupler hangs on springs about 1 micrometre above two silicon guides, and the light stays in the input guide. Right: the coupler has been pulled down close to the guides, and light passes from the input guide up into the coupler and down to the output guide">
  <figcaption><span class="capnum">Figure 46.4.</span> <strong>A MEMS switch cell with a movable coupler</strong>, in cross-section. (a) Off: the coupler hangs on its springs, out of reach of the light. (b) On: the electrodes pull it down onto mechanical stops, and the light (red) climbs into it from the input guide and comes down into the output guide. The transfer takes place gradually along the length of the coupler, which this slice cannot show. Schematic, not to scale; after the device of Seok et al. Drawn by <code>figsrc/ch46_figs.py</code>.</figcaption>
</figure>

A plate on a spring moves smoothly under a rising voltage until it has travelled a third of the gap. Beyond that the electrostatic force grows faster than the spring's, and the plate snaps down:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Pull-in voltage of a parallel-plate actuator</div>

$$V_\mathrm{PI} = \sqrt{\frac{8\,k\,g^3}{27\,\varepsilon_0 A}}$$

</div>

with $$k$$ the spring constant, $$g$$ the gap at rest and $$A$$ the plate area. The snap makes the switch **digital**: it has two well-defined positions, and small errors of voltage do not matter.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 46.4 · Voltage and speed of a MEMS cell</div>

Take a plate of 20 × 20 µm, 0.5 µm thick, on springs of 1 N/m with a 1 µm gap (illustrative values):

$$V_\mathrm{PI} = \sqrt{\frac{8 \times 1 \times 10^{-18}}{27 \times 8.854\times10^{-12} \times 4\times10^{-10}}} = 9.1\ \mathrm{V}.$$

Its mass is 4.7 × 10⁻¹³ kg, so it resonates at $$\sqrt{k/m}/2\pi$$ = 233 kHz, and a quarter of a period is 1.1 µs. That is the right order for the 0.91 µs measured on real devices. Stiffer springs make it faster, but the voltage rises too: the time falls as $$1/\sqrt{k}$$ while the voltage grows as $$\sqrt{k}$$.

</div>

Because closed cells cost almost nothing, MEMS cells suit a crossbar: the light passes many cells but is switched by only one. A 64 × 64 switch had 3.7 dB of on-chip loss and more than 60 dB of extinction over 300 nm {% include cite.html keys="seok2016" %}. A 240 × 240 switch, stitched from nine exposures, had at most 9.8 dB of loss, or 0.04 dB per port, and switched in less than 400 ns {% include cite.html keys="seok2019" %}. What remains is the practical side: hundreds of electrodes, moving parts that need a sealed package, and voltages higher than CMOS logic provides.

**Free-space MEMS** switches use small tilting mirrors between two fibre arrays. They are the ones in the data-centre networks of Section 46.1. A 136 × 136 switch of this kind has at most 2 dB of loss and a return loss of 38 dB, and it switches in milliseconds {% include cite.html keys="urata2022" %}. For large, slow switches no integrated fabric matches that loss yet.

## <span class="secnum">46.6</span>Switches that remember: phase-change materials

A heater must stay on as long as the connection lasts. A **phase-change material** keeps its state without power. It is a thin film on top of the waveguide with two stable forms, amorphous and crystalline, that have different refractive indices {% include cite.html keys="wuttig2017" %}. A short, hot pulse melts it, and rapid cooling freezes it amorphous. A longer, cooler pulse lets it crystallise.

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Length of film for a phase of π</div>

$$L_\pi = \frac{\lambda}{2\,\Gamma\,\Delta n}$$

</div>

$$\Gamma$$ is the part of the mode's response that falls in the film, and $$\Delta n$$ the index change. The best-known material, Ge₂Sb₂Te₅ (GST, from rewritable discs), changes its index strongly but absorbs in its crystalline form, so it serves better as an absorber than as a phase shifter. Antimony selenide, Sb₂Se₃, changes its index by 0.77 at 1550 nm and hardly absorbs in either form {% include cite.html keys="delaney2020" %}. With $$\Gamma$$ = 0.1 (assumed), a patch only 10 µm long gives π. The same work measured 29 rad of phase per decibel of loss, so π costs about 0.1 dB, a hundred times better than GST.

The limits are on the other side. The first devices were shown to survive a little over 4000 changes, which at one change per hour is 167 days. Setting an exact phase also needs care, because the film can be partly crystallised. Phase-change cells therefore suit connections that rarely change, such as a one-time correction of each cell's phase. For comparison, a plain heater that holds π for one hour uses 92 J.

## <span class="secnum">46.7</span>Switching by wavelength, and by gain

**Wavelength-selective switches** send each wavelength of a WDM signal its own way. On a chip, a demultiplexer splits the channels, a small switch handles each one, and multiplexers join them again ([Chapter 15]({% link chapters/15_wdm.md %})). A bank of rings does both jobs at once: each ring picks one channel and one destination. In telecom networks the same function is usually built with free-space optics and a liquid-crystal panel.

There is another way to route by wavelength. Leave the network passive and tune the laser: an arrayed waveguide grating sends each wavelength to a different output ([Section 15.3]({% link chapters/15_wdm.md %}#153arrayed-waveguide-and-echelle-gratings)), so the switching time becomes the laser's tuning time ([Chapter 27]({% link chapters/27_tunable.md %})).

**Amplifier gates.** A semiconductor optical amplifier is transparent or better when pumped and absorbs strongly when not, so it is a gate that opens in nanoseconds and makes up for loss ([Chapter 29]({% link chapters/29_soa.md %})). In a **broadcast-and-select** switch every input is split to all outputs, and gates choose which copy survives. Splitting $$N$$ ways and combining $$N$$ ways costs $$20\log_{10}N$$ decibels: 12 dB for four ports, 18 dB for eight, 24 dB for sixteen. A 1 mm amplifier with 13 dB of gain covers four ports but not eight. Each gate also adds noise, and it distorts signals that saturate it.

## <span class="secnum">46.8</span>Control, and choosing a technology

A fabric with hundreds of cells needs as much care outside the light path as inside it.

- **Calibration.** Every cell needs its own bar and cross settings. They are found once, by scanning each cell while watching monitor photodiodes, and stored. Photodiodes at a limited number of places are enough to find them all {% include cite.html keys="qiao2017" %}.
- **Drift and thermal crosstalk.** Heaters warm their neighbours ([Section 19.5]({% link chapters/19_thermal.md %})), so the stored settings hold only if the layout, the temperature control or the software allows for it.
- **Power.** An 8 × 8 Beneš network with half of its 20 cells heated to π uses 256 mW with plain heaters, or 43 mW with undercut ones.
- **Wiring.** 1024 cells need at least a thousand control signals. Beyond a few hundred, the control chip has to sit on top of the photonic chip ([Chapter 48]({% link chapters/48_electronics.md %})).

**Table 46.2. Switching technologies.** Measured values are from the papers cited in this chapter; the others are typical or estimated here.
{: .tabcaption #tab-46-2 }

| Technology | Switching time | Holding power | Example | Best for |
|---|---|---|---|---|
| Heater, Mach–Zehnder | ~16 µs | ~26 mW per π | 32 × 32, 10.8 dB fibre to fibre, 1.9 W {% include cite.html keys="suzuki2019" %} | mature processes, medium size |
| Carrier injection, Mach–Zehnder | nanoseconds | a few mW | 32 × 32, 12.9–18.5 dB on chip, 0.25–0.54 W {% include cite.html keys="qiao2017" %} | speed |
| MEMS coupler, crossbar | 0.4–0.9 µs | almost none | 240 × 240, 9.8 dB on chip {% include cite.html keys="seok2019" %} | large integrated switches |
| MEMS mirrors, free space | milliseconds | low | 136 × 136, at most 2 dB {% include cite.html keys="urata2022" %} | circuits that last |
| Phase-change film | microseconds or less for a pulse | none | 29 rad/dB in Sb₂Se₃ {% include cite.html keys="delaney2020" %} | settings that rarely change |
| Amplifier gate | nanoseconds | the pump current | broadcast-and-select, 18 dB to recover at N = 8 | small, fast, loss-free |

Reviews compare many more demonstrations {% include cite.html keys="lee2019switch,cheng2018" %}. Two patterns stand out. No technology is best at speed, loss and size together. And the integrated switches of 32 ports and more still lose more light than a mirror switch does, so they earn their place where speed, size or cost counts for more than decibels.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Put an 8 × 8 switch-and-select fabric on the transmitter chip, between the modulators and the grating couplers. With 0.3 dB, −30 dB cells on two waveguide layers it costs 2.0 dB and leaves 3.9 dB of margin. Its connections are strictly non-blocking, and heaters are fast enough for circuits that last longer than about 150 µs.

A Beneš network has 20 cells instead of 112, but its crosstalk adds up to more than the reference link's 4 dB extinction ratio can stand. It becomes the better choice as soon as the link uses KP4 error correction.

Do not put the integrated switch on a separate chip. Two more grating couplers at 3 dB each would use up the whole margin. If the switch must stand alone, a mirror switch with 2 dB of loss leaves the same 3.9 dB, at the price of milliseconds.

</div>

## Reading

{% include reflist.html keys="lee2019switch,cheng2018,urata2022,poutievski2022,seok2016,seok2019,suzuki2019,qiao2017,spanke1987,wuttig2017,delaney2020" %}

## Problems

1. **A real cell.** A cell's couplers have $$K$$ = 0.47 and its phase is set to within 0.05 rad. Find its leakage in the cross state and in the bar state.

    <details markdown="1">
    <summary>Solution</summary>

    Cross: $$(1 - 0.94)^2 + 0.05^2/4 = 3.6\times10^{-3} + 6.3\times10^{-4} = 4.2\times10^{-3}$$, or −23.7 dB. Bar: $$6.3\times10^{-4}$$, or −32.0 dB. The couplers, not the phase, set the limit.

    </details>

2. **A 16-port network.** How many cells does a 16 × 16 Beneš network need, how many does a path meet, and what is its worst-path loss with 0.2 dB cells and 0.03 dB crossings?

    <details markdown="1">
    <summary>Solution</summary>

    $$8 \times 7 = 56$$ cells, 7 per path. Worst crossings: $$2(16 - 1 - 4) = 22$$. Loss: $$7 \times 0.2 + 22 \times 0.03 = 2.1$$ dB.

    </details>

3. **How large is large enough?** A connection carries 1 GB at 200 Gb/s. Which of the four switches of Worked Example 46.1 keep the duty cycle above 90 %?

    <details markdown="1">
    <summary>Solution</summary>

    The transfer takes $$8\times10^9/2\times10^{11}$$ s = 40 ms. All of them do except the mirror switch, which gives $$40/(40 + 10)$$ = 80 %.

    </details>

4. **A faster MEMS cell.** The cell of Worked Example 46.4 must switch twice as fast with the same mass. What happens to its pull-in voltage?

    <details markdown="1">
    <summary>Solution</summary>

    The time falls as $$1/\sqrt{k}$$, so the spring must be four times stiffer. $$V_\mathrm{PI} \propto \sqrt{k}$$ then doubles, to 18 V.

    </details>

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- A circuit switch steers light without reading it. For a 90 % duty cycle a connection must last nine times the switching time.
- A Mach–Zehnder cell leaks through unequal couplers, phase error and loss in one arm. Carrier injection for π in one arm limits the extinction to about 21 dB; sharing it between the arms gives about 28 dB.
- A Beneš network needs the fewest cells, a planar network needs no crossings, and a switch-and-select fabric squares the leakage.
- Crosstalk from other inputs is in the signal's own channel, and it makes a wall. At 4 dB of extinction and a BER of 10⁻¹² the wall stands at −27 dB in total, and KP4 error correction moves it to −21 dB.
- MEMS couplers make closed cells almost lossless, so large crossbars work: 0.04 dB per port. Mirror switches lose least and are slowest.
- Phase-change films hold a setting without power, but for a limited number of changes.

</div>

## Check yourself

{% include quiz.html %}
