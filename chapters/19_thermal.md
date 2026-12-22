---
title: "19. Thermo-Optic Phase Shifters"
parent: "Part V · Active Devices"
nav_order: 19
permalink: /part-5/ch19/
chapter: 19
---

# <span class="chapnum">Chapter 19</span>Thermo-Optic Phase Shifters

Heating silicon changes its index enough to tune any device, at a cost in power and speed.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- compare thermo-optic coefficients across platforms, and convert them to a waveguide's index change and a ring's drift;
- derive the power for a π shift from a thermal circuit, and see why it does not depend on length;
- compare metal and doped-silicon heaters;
- improve efficiency with trenches and undercuts, and pay for it in speed;
- handle thermal crosstalk, and lock a ring to a laser with a feedback loop.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How many milliwatts for a π shift, and how fast?

</div>

## <span class="secnum">19.1</span>The thermo-optic effect

The refractive index of every material changes with temperature, by an amount called its **thermo-optic coefficient**, $$\mathrm{d}n/\mathrm{d}T$$. Silicon's is about $$1.8 \times 10^{-4}$$ per kelvin at 1550 nm, among the largest of any transparent material {% include cite.html keys="komma2012" %}. Silicon nitride and silicon dioxide change by roughly ten times less (about $$2.5 \times 10^{-5}$$ and $$1 \times 10^{-5}$$ /K {% include cite.html keys="arbabi2013" %}); lithium niobate's coefficients are a few times $$10^{-5}$$ /K and depend on the crystal axis; InP's is close to silicon's. A large coefficient is good for tuning and bad for stability. [Table B.3]({% link appendices/b_materials.md %}#tab-b-3) collects the values used in this tutorial.

**Where it comes from.** Two effects compete. Heating expands a material, so a given volume holds fewer polarisable atoms and the index falls. Heating also shrinks a semiconductor's band gap, which brings its absorption edge closer to the light's photon energy and raises the polarisability, so the index rises. In silicon, InP and the other semiconductors used below their band gap the second effect wins by far, and $$\mathrm{d}n/\mathrm{d}T$$ is large and positive. In silica both effects are small. In polymers the expansion, ten or more times larger than a glass's, wins, and $$\mathrm{d}n/\mathrm{d}T$$ is negative, of order $$-10^{-4}$$ /K; titanium dioxide films are negative too. The coefficient itself depends on temperature: silicon's falls by more than a hundredfold on cooling to cryogenic temperatures {% include cite.html keys="komma2012" %}, one reason cryogenic photonic circuits are so stable, and keeps rising slowly as it warms above room temperature.

A waveguide's effective index follows the materials it samples. femwell gives $$\mathrm{d}n_\mathrm{eff}/\mathrm{d}T = 2.0 \times 10^{-4}$$ /K for a 500 × 220 nm silicon strip and $$1.9 \times 10^{-4}$$ /K for the rib used below (with the oxide's own coefficient included). It is slightly larger than the bulk value for the strip because $$n_\mathrm{eff}$$ responds to a change of core index more than one for one in a high-contrast guide. In general each material $$i$$ contributes through the mode's sensitivity to its index, the same perturbation weights that [Chapter 20]({% link chapters/20_eo.md %}) applies to free carriers:

$$\frac{\mathrm{d}n_\mathrm{eff}}{\mathrm{d}T} = \sum_i \frac{\partial n_\mathrm{eff}}{\partial n_i}\,\frac{\mathrm{d}n_i}{\mathrm{d}T}.$$

The weights $$\partial n_\mathrm{eff}/\partial n_i$$ are close to the confinement factors of [Chapter 5]({% link chapters/05_slab.md %}) but not equal to them: they include the field's vector character, and in a high-contrast guide the core's weight exceeds one. A resonance moves by

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Thermal drift of a resonance</div>

$$\frac{\mathrm{d}\lambda}{\mathrm{d}T} = \frac{\lambda}{n_g}\,\frac{\mathrm{d}n_\mathrm{eff}}{\mathrm{d}T}$$

</div>

which is 74 pm/K for the strip ($$n_g = 4.18$$) and 75 pm/K for the rib ($$n_g = 3.89$$): the "about 75 pm/K" quoted for silicon rings since [Chapter 1]({% link chapters/01_why.md %}). The same drift that forces every silicon ring to be controlled makes heating the cheapest way to tune.

**Other platforms.** A silicon nitride ring samples a material with a coefficient seven times smaller and has a group index near 2.1, so it drifts by about 15–18 pm/K, depending on how much of its mode lies in the oxide: a quarter of a silicon ring's drift, enough to need control in a dense WDM filter but not on every ring. Lithium niobate's ordinary and extraordinary indices have different coefficients, so a thin-film lithium niobate device drifts differently for TE and TM light.

**Athermal design.** A material with a negative coefficient beside the core can cancel the drift: the sum above vanishes when the negative term balances the positive ones. For a nitride guide whose core weight is 0.8, a polymer cladding at $$-1 \times 10^{-4}$$ /K needs a weight of about 0.2, which a thin or narrow core reaches. A silicon strip with a core weight of 1.0 would need a cladding weight of about 1.8 at $$-10^{-4}$$ /K, or 0.6 at $$-3 \times 10^{-4}$$ /K: most of the mode must be pushed out of the silicon, which a thin, narrow core under a titanium-dioxide or polymer overlay can do, at the price of larger bends {% include cite.html keys="djordjevic2013" %}. An unbalanced MZI can also be made athermal by giving its two arms different widths, so that their phase changes with temperature cancel while their group delays still differ. Most silicon circuits do neither, and lock each ring with its heater instead (Section 19.5).

**Lasers.** A semiconductor laser's wavelength moves with temperature too. A DFB laser follows its grating's effective index, about 0.10 nm/K ([Chapter 30]({% link chapters/30_thermal.md %})), 7 nm across 0–70 °C, while its gain peak moves several times faster; a Fabry–Pérot laser, which follows the gain peak, therefore hops from mode to mode as it warms ([Chapter 25]({% link chapters/25_fp.md %})).

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">The effective index in the drift formula</div>

Writing $$\mathrm{d}\lambda/\mathrm{d}T = (\lambda/n_\mathrm{eff})\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T$$, by analogy with a material, gives 127 pm/K for the 500 × 220 nm strip instead of 74 pm/K, 71 % too high. A resonance satisfies $$m\lambda = n_\mathrm{eff}L$$, and as it moves, $$n_\mathrm{eff}$$ changes with the wavelength as well as with the temperature; that dispersion turns $$n_\mathrm{eff}$$ into $$n_g$$ in the denominator. Using silicon's bulk $$1.8 \times 10^{-4}$$ /K in place of the modal $$2.0 \times 10^{-4}$$ /K costs another 10 %, in the other direction.

</div>

## <span class="secnum">19.2</span>Heater types

- **Metal heaters.** A strip of TiN, tungsten or another resistive metal, a micrometre or two above the waveguide in the cladding. Simple and optically harmless if it is far enough from the mode, but the heat must cross the oxide to reach the waveguide, which makes it slower.
- **Doped-silicon heaters.** Current flows through doped silicon next to, or in, the waveguide, so the heat is made where the light is. The response starts at once and the efficiency is a little better, but doping near the mode adds free-carrier loss ([Chapter 20]({% link chapters/20_eo.md %})).
- **In-waveguide heaters.** A lightly doped waveguide with contacts on both sides is its own heater: the extreme of the previous case.

<figure id="fig-19-1">
  <img src="{{ '/assets/figs/ch18_types.svg' | relative_url }}" style="width:600px" alt="Three cross-sections of a silicon rib waveguide on a 2 micrometre buried oxide under 2.3 micrometres of oxide cladding, to scale. Left: a TiN strip 2 micrometres wide 1.7 micrometres above the rib, with heat arrows pointing down. Middle: heavily doped strips in the slab on both sides of the rib carrying current along the waveguide. Right: an n-doped rib and slab between n-plus-plus contacts with metal vias, current flowing across the rib">
  <figcaption><span class="capnum">Figure 19.1.</span> <strong>Three ways to heat a waveguide.</strong> The 500 × 220 nm rib (90 nm slab) of Table 19.1, on a 2 µm BOX under 2.3 µm of oxide, to scale. (a) A TiN strip 2 µm wide, 1.7 µm above the silicon, far enough from the mode to add no loss; its heat must cross the oxide. (b) Doped strips in the slab beside the rib, carrying current along the waveguide (illustrative placement). (c) A lightly doped rib and slab between n⁺⁺ contacts, heated by the current crossing them, so the heat is made where the light is. Red arrows: the heat's main way out, down through the BOX to the substrate. Drawn by <code>figsrc/ch18_figs.py</code>.</figcaption>
</figure>

Heaters ([Figure 19.1](#fig-19-1)) are resistors driven by a current or a voltage, often with pulse-width modulation from a digital controller. Their electrical power is what the energy budget counts.

## <span class="secnum">19.3</span>Thermal circuits

Heat obeys an equation of the same form as current in a resistor network: temperature plays the part of voltage, and heat flow that of current ([Figure 19.2](#fig-19-2)a). Four steps lead from that circuit to the power for a π shift.

1. **Conductance.** Along a long heater the heat flows across the cross-section, from the heater to the heat sink (mostly the silicon substrate below the BOX), not along the waveguide. Each slice $$\mathrm{d}z$$ of it conducts $$G'\,\mathrm{d}z$$, where $$G'$$ is the thermal conductance per unit length of the cross-section, in W/(m·K). The slices conduct in parallel, so their conductances add to $$G'L$$, and the thermal resistance is $$R_\mathrm{th} = 1/(G'L)$$.
2. **Temperature.** A heater dissipating $$P$$ over the length $$L$$ raises the waveguide by $$\Delta T = P\,R_\mathrm{th} = P/(G'L)$$.
3. **Phase.** The effective index rises by $$(\mathrm{d}n_\mathrm{eff}/\mathrm{d}T)\,\Delta T$$ along the whole heater, and the phase by $$2\pi/\lambda$$ times that change times $$L$$.
4. **Length.** Substituting the temperature of step 2, the $$L$$ of the phase cancels the $$1/L$$ of the temperature:

$$\Delta\phi = \frac{2\pi}{\lambda}\,\frac{\mathrm{d}n_\mathrm{eff}}{\mathrm{d}T}\,\Delta T\,L = \frac{2\pi}{\lambda}\,\frac{\mathrm{d}n_\mathrm{eff}}{\mathrm{d}T}\,\frac{P}{G'}.$$

Setting $$\Delta\phi = \pi$$ and solving for $$P$$ gives

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Power for a <span class="nc">π</span> phase shift</div>

$$P_\pi = \frac{\lambda\,G'}{2\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T}$$

</div>

A longer heater spreads the same power over more waveguide: the temperature rise falls as $$1/L$$ while the phase accumulates over $$L$$. Only the cross-section, through $$G'$$, sets $$P_\pi$$; put another way, a π shift needs a fixed product $$\Delta T\,L = \lambda/(2\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T)$$. The slice picture ignores the heat that leaks past the heater's ends, but the result survives it. Integrating the heat equation along a straight waveguide in an unchanging stack gives the cross-section's own equation for $$\int\Delta T\,\mathrm{d}z$$, with the whole power $$P$$ as its source, so $$\int\Delta T\,\mathrm{d}z = P/G'$$ and the phase is the same for a heater of any length. A short heater stays cooler under its middle than $$P/(G'L)$$, and the waveguide beyond its ends makes up the difference (<code>figsrc/ch18_checks.py</code> checks this on a model stack).

The same network has a heat capacity $$C_\mathrm{th}$$, and the response to a step of power rises with a thermal time constant of order $$\tau = R_\mathrm{th}C_\mathrm{th}$$ ([Figure 19.2](#fig-19-2)). The heat capacity grows with the heated length, $$C_\mathrm{th} = C'L$$ with $$C'$$ the heat capacity per unit length, so $$\tau = C'/G'$$ does not depend on length either, which is why Table 19.1 can quote rise times without one.

<figure id="fig-19-2">
  <img src="{{ '/assets/figs/ch18_circuit.svg' | relative_url }}" style="width:600px" alt="Left: the thermal equivalent circuit, a current source for the heater power feeding a node for the waveguide temperature rise, with a resistor R_th equal to one over G-prime L and a capacitor C_th both connected to ground, the substrate heat sink. Right: the normalised temperature rise of the waveguide after a power step for the plain TiN heater, from the heat equation, almost on top of a single RC exponential with the same 63 percent time, with the 10 and 90 percent points marked 16 microseconds apart">
  <figcaption><span class="capnum">Figure 19.2.</span> <strong>A heater as an RC circuit.</strong> (a) Heat flows like current: the heater's power drives the waveguide's temperature rise through the thermal resistance \(R_\mathrm{th} = 1/G'L\) to the substrate, which stays at \(T_0\), and the heated volume stores heat in \(C_\mathrm{th}\). (b) The waveguide's temperature after a step of power, for the plain TiN heater of Table 19.1: the heat-equation solution at its stored time steps (dots) and a single RC pole with the same 63 % time, τ = 7.5 µs (dashed). The two almost coincide: the 10–90 % rise is 16 µs, close to a single pole's 2.2τ. Drawn by <code>figsrc/ch18_figs.py</code> from the scikit-fem solution of <code>figsrc/ch18_heater.py</code>.</figcaption>
</figure>

To get numbers, the heat equation was solved over the cross-section of a 500 × 220 nm rib on a 2 µm BOX with scikit-fem, for a TiN heater 1.7 µm above the silicon and for heating in the doped rib and slab (<code>figsrc/ch18_heater.py</code>). [Table 19.1](#tab-19-1) collects the results.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 19.1 · P<sub><span class="nc">π</span></sub> of a TiN heater</div>

For the plain TiN heater, the solver gives a waveguide temperature rise of 0.160 K per mW/mm of heater, so $$G' = 6.24$$ W/(m·K). With $$\mathrm{d}n_\mathrm{eff}/\mathrm{d}T = 1.89 \times 10^{-4}$$ /K,

$$P_\pi = \frac{1.55\times10^{-6} \times 6.24}{2 \times 1.89\times10^{-4}} = 25.6\ \mathrm{mW}.$$

A π shift needs $$\Delta T\,L = \lambda/(2\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T) = 4.1$$ K·mm: 14 K over 300 µm, or 4 K over a millimetre, for the same 25.6 mW. The 10–90 % rise time is 16 µs.


{% include try-playground.html q="active=heater" text="Solve this heater’s cross-section in the Photonics Playground (Active devices tab)" %}
</div>

**Table 19.1. Thermo-optic phase shifters on 220 nm SOI (2D heat-equation solutions, 1550 nm).** Rib 500 × 220 nm with a 90 nm slab, 2 µm BOX, 2.3 µm oxide cladding. Trenches run through cladding and BOX 3 µm from the waveguide; the undercut removes the substrate beneath a 24 µm wide oxide membrane.
{: .tabcaption #tab-19-1 }

| Heater | Isolation | G' (W/m·K) | P<sub>π</sub> | 10–90 % rise | P<sub>π</sub> × rise |
|---|---|---|---|---|---|
| TiN, 1.7 µm above | none | 6.24 | 25.6 mW | 16 µs | 420 mW·µs |
| TiN | deep trenches | 3.98 | 16.3 mW | 20 µs | 320 mW·µs |
| TiN | substrate undercut | 1.05 | 4.3 mW | 184 µs | 790 mW·µs |
| doped slab and rib | none | 5.26 | 21.6 mW | 13 µs | 290 mW·µs |
| doped slab and rib | deep trenches | 3.79 | 15.6 mW | 18 µs | 270 mW·µs |
| doped slab and rib | substrate undercut | 0.99 | 4.1 mW | 181 µs | 730 mW·µs |

These are idealised cross-sections, without the heater's ends, its metal leads or the openings that a real undercut needs, but they fall in the range reported for real devices: tens of milliwatts and microseconds for a plain heater, a few milliwatts and hundreds of microseconds when suspended {% include cite.html keys="chrostowski2015" %}.

**Try it.** Switch between the heaters and the isolation schemes. The cross-section is coloured by the computed temperature, and the plots compare the step responses and the six designs.

{% include demos/heater.html %}

## <span class="secnum">19.4</span>Improving efficiency

The plain heater wastes most of its power, which flows straight down through the BOX into the substrate ([Figure 19.3](#fig-19-3)). There are three ways to keep it near the waveguide:

- **Deep trenches** through the cladding and the BOX on both sides stop heat spreading sideways in the oxide. In Table 19.1 they cut $$P_\pi$$ from 26 to 16 mW and slow the response only a little.
- **Undercutting** the substrate beneath the waveguide removes the main heat path. The heat must then flow sideways through a thin oxide membrane, a far larger thermal resistance: $$P_\pi$$ falls six-fold, to 4.3 mW, but the response becomes ten times slower, because $$\tau = R_\mathrm{th}C_\mathrm{th}$$ grows with $$R_\mathrm{th}$$.
- **Folding the waveguide** under one heater, in a spiral or several passes, uses the same heat several times; equivalently, it raises the phase per degree. It costs footprint, and the passes must not couple.

<figure id="fig-19-3">
  <img src="{{ '/assets/figs/ch18_maps.svg' | relative_url }}" style="width:600px" alt="Three temperature maps of the TiN-heated cross-section, 24 micrometres wide, each at its own power for a pi shift with a 300 micrometre heater. Top, plain: the warm region is a narrow plume from the heater down through the oxide, with heat-flow lines going straight down to the substrate. Middle, with air trenches 3 micrometres either side: the warm region is confined between the trenches. Bottom, with the substrate etched away beneath a 24 micrometre membrane: the whole membrane is warm and the heat-flow lines run sideways">
  <figcaption><span class="capnum">Figure 19.3.</span> <strong>Where the heat goes.</strong> Temperature rise in the three TiN cross-sections of Table 19.1, each at its own \(P_\pi\) for a 300 µm heater, so the waveguide is 13.7 K warmer in all three (contours at a quarter, half, one and one and a half times that). Blue lines follow the heat flow from the heater. (a) Plain: most of the heat goes straight down through the 2 µm BOX into the substrate. (b) Air trenches 3 µm from the waveguide stop it spreading sideways in the oxide. (c) With the substrate removed beneath a 24 µm membrane, the heat must flow sideways through thin oxide: 4.3 mW is enough, but the whole membrane warms, and with it any neighbour. To scale; the scikit-fem solutions of <code>figsrc/ch18_heater.py</code>, stored on a 0.4 × 0.28 µm grid and interpolated, so the heater's own peak is smoothed. Drawn by <code>figsrc/ch18_figs.py</code>.</figcaption>
</figure>

The product $$P_\pi\tau$$ improves only a little with trenches and gets worse with an undercut (last column of Table 19.1): isolation trades speed for power. For tuning rings and holding interferometers at their bias points, where the speed is set by the environment, slow and efficient wins. For switches, the microsecond response of a plain heater matters more.

## <span class="secnum">19.5</span>Crosstalk and stabilisation

Heat does not stay where it is made. In the plain TiN cross-section a waveguide 10 µm away from the heater warms by 8 % as much as the heated one, and by 37 % at 5 µm. An undercut, which forces the heat sideways, raises the 10 µm figure to 32 % ([Figure 19.4](#fig-19-4)). Dense arrays of heaters therefore either space their devices out, cut trenches between them, or measure the crosstalk matrix and invert it in the controller.

<figure id="fig-19-4">
  <img src="{{ '/assets/figs/ch18_crosstalk.svg' | relative_url }}" style="width:460px" alt="Temperature rise of a neighbouring waveguide as a percentage of the heated one's, against distance from 0 to 12 micrometres, for TiN and doped-silicon heaters, plain and undercut. The plain curves fall to 37 percent at 5 micrometres and 8 percent at 10 micrometres for TiN; the undercut curves stay higher, 32 percent at 10 micrometres">
  <figcaption><span class="capnum">Figure 19.4.</span> <strong>Thermal crosstalk.</strong> Temperature rise at the height of the waveguide, as a fraction of the heated waveguide's, against the distance to a neighbour, for the plain and undercut designs of Table 19.1. Plain TiN: 37 % at 5 µm and 8 % at 10 µm; with the undercut the heat spreads along the membrane, 32 % at 10 µm. Doped-silicon heaters (dashed) spread their heat a little less. The curves stop at 12 µm, the edge of the stored solution and of the undercut membrane; the trenched design is left out because its trenches fill the space beside the waveguide. Steady 2D solutions of <code>figsrc/ch18_heater.py</code>, sampled every 0.1 µm at the waveguide's mid-height. Drawn by <code>figsrc/ch18_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Heating both arms of a Mach–Zehnder</div>

Table 19.1's $$P_\pi$$ is the phase of the heated waveguide alone. An interferometer responds to the difference between its arms, and the unheated arm warms too, by the fraction $$x$$ of [Figure 19.4](#fig-19-4), so the differential phase needs $$P_\pi/(1 - x)$$. With plain TiN and arms 10 µm apart, that is 27.9 mW instead of 25.6 mW; with arms 5 µm apart, 40.8 mW. An undercut is worse, because the membrane carries the heat sideways to the other arm: its 4.3 mW becomes 6.3 mW at 10 µm and 16.4 mW at 5 µm, nearly four times the table's value and as much as a trenched heater needs. Space the arms further apart (5 % crosstalk at 12 µm for plain TiN), cut a trench between them or give each arm its own membrane, and measure $$P_\pi$$ on the interferometer, not on a lone waveguide.

</div>

A ring on a WDM channel must stay within a small fraction of its passband of its laser, whatever the room and the neighbouring heaters do. This needs a **feedback loop**: a monitor photodiode on the drop port (or a tap on the through port), and a controller that adjusts the heater. Because the optimum is a maximum, not a zero crossing, the classic controller **dithers** the heater power slightly at a known frequency; a lock-in detector then reads the sign of the slope, and an integrator climbs to the peak ([Figure 19.5](#fig-19-5)).

<figure id="fig-19-5">
  <img src="{{ '/assets/figs/ch18_lock.svg' | relative_url }}" style="width:600px" alt="Top: block diagram of the locking loop: a laser on a bus waveguide, a ring with a heater, the drop port feeding a photodiode, a TIA, a multiplier fed by a 20 kilohertz dither oscillator, a low-pass filter giving the error signal, an integrator, an adder that adds the dither, and the heater driver. Bottom left: drop-port power against resonance minus laser wavelength, a Lorentzian peak 0.64 nanometres wide, with the dither's effect marked on its blue side, at the top and on its red side. Bottom right: the lock-in output against the same detuning, positive on the blue side, zero at the peak and negative on the red side">
  <figcaption><span class="capnum">Figure 19.5.</span> <strong>Locking a ring with a dither.</strong> (a) The loop: a monitor photodiode on the drop port, a TIA, a lock-in (a multiplier referenced to a small 20 kHz dither of the heater, then a low-pass filter), an integrator, and the heater driver. (b) The drop-port power against the ring's detuning from the laser (the 0.64 nm wide Lorentzian of the lock demo). The dither makes the photocurrent wobble in phase with it on the blue side of the peak, in antiphase on the red side, and only at twice the dither frequency at the top. (c) The lock-in output follows the slope of (b): positive on the blue side, where the integrator raises the heater power, negative on the red side, and zero at the peak, where the loop settles. Drawn by <code>figsrc/ch18_figs.py</code>.</figcaption>
</figure>

Two design rules follow from the physics. A heater can only heat, which moves a silicon ring to longer wavelengths, so each ring is fabricated **blue** of its laser by more than the largest drift it must correct, and the heater pays for the difference all the time. And the heater power for a full free spectral range is $$2P_\pi$$, whatever the ring's size, because $$P_\pi$$ does not depend on length.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 19.2 · The heater budget of the reference link</div>

A 7.2 µm ring has an FSR of 13.7 nm (rib, $$n_g = 3.89$$). With $$2P_\pi = 51$$ mW for a full FSR, the tuning efficiency is $$13.7/51 \approx 0.27$$ nm/mW. To follow a 50 K range at 75 pm/K, 3.75 nm, plus up to ±1.6 nm of fabrication error (half a channel), a ring needs up to about 5.4 nm, or 20 mW. Eight rings (four modulators, four drop filters) then need up to 160 mW: at 200 Gb/s, 0.8 pJ/bit, a sixth of the link's 5 pJ/bit target ([Chapter 1]({% link chapters/01_why.md %})). Undercut heaters would cut it to about 0.13 pJ/bit; letting each ring lock to the nearest channel and reordering the channels electronically ([Chapter 15]({% link chapters/15_wdm.md %})) cuts the fabrication term. Worked Example 32.3 checks this budget against the wafer-to-wafer spread of [Chapter 39]({% link chapters/39_variation.md %}): 20 mW per ring covers 99 % of dies only if each ring re-locks to the nearest channel as the chip warms ([Chapter 32]({% link chapters/32_design.md %}), Section 32.5).


{% include try-playground.html q="circuit=tring" text="Tune a ring with a heater in the Photonics Playground (Circuits tab)" %}
</div>

**Try it.** Lock a drop ring to its laser while the room temperature swings.

{% include demos/lock.html %}

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

About 26 mW and 16 µs for a plain TiN heater on 220 nm SOI, at any length, because $$P_\pi = \lambda G'/(2\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T)$$ depends only on the cross-section. Isolation trades one for the other: deep trenches give 16.3 mW in 20 µs, an undercut 4.3 mW in 184 µs, and $$P_\pi$$ times the 10–90 % rise stays between 270 and 790 mW·µs across Table 19.1. A doped-silicon heater is the fastest, 21.6 mW in 13 µs. Seen as a single pole, the plain heater's 7.5 µs time constant puts its corner at 21 kHz, which is why a 20 kHz dither suits it; an undercut heater's 78 µs puts the corner at 2 kHz, where the same dither would shrink to a tenth.

The reference link's rings only follow the room and their neighbours, so power, not speed, decides. Eight plain TiN heaters at up to 20 mW each cost 0.80 pJ/bit (Worked Example 19.2); trenches would cut that to 0.51 pJ/bit and an undercut to 0.13 pJ/bit, at the price of a loop ten times slower and 32 % crosstalk at 10 µm. The decision: plain TiN heaters on the first chip, deep trenches as the first upgrade if the energy budget tightens, and undercuts kept for isolated phase shifters that may be slow.

</div>

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Reference-link choice</div>

TiN heaters over every ring (the budget above assumes plain TiN; deep trenches would cut the heater power by about a third), a monitor photodiode on each drop port, and a dither lock-in loop per ring. Rings are designed about 2 nm blue of their channel at the coolest operating temperature, and lock to the nearest channel to limit heater power.

</div>

## In 3D

The trenched heater of Table 19.1, cut to a 30 µm length. Hide the cladding to see the TiN strip 1.7 µm above the rib, and look down the trenches either side: they cut through the cladding, the slab and the buried oxide, so the heat can leave only through the narrow ridge of oxide under the waveguide. Drag to turn it, scroll to zoom, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. It is a generic concept drawn with this chapter's dimensions, not a device from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="heater" %}
</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

- [VM-Lab: MZI temperature](https://s3.amazonaws.com/fip-5b/Temperature/index.html) {% include cite.html keys="vmlab" %}

</div>

## Reading

{% include reflist.html keys="chrostowski2015,bogaerts2012,siew2021" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Silicon's index rises by about 1.8 × 10⁻⁴ /K; a 500 × 220 nm strip's $$n_\mathrm{eff}$$ by 2.0 × 10⁻⁴ /K, so rings drift by about 75 pm/K.
- $$P_\pi = \lambda G'/(2\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T)$$ does not depend on length: about 26 mW for a TiN heater on 220 nm SOI.
- Trenches and undercuts lower $$P_\pi$$ (16 and 4.3 mW) but slow the response (to 184 µs with an undercut): isolation trades speed for power.
- Doped-silicon heaters respond faster because the heat is made in the waveguide.
- Heaters only heat: rings are designed blue of their lasers, and locked with dithered feedback loops whose power is a real part of the link's energy budget.

</div>

## Check yourself

{% include quiz.html %}
