---
title: "Lab 18. A STOP analysis of a laser package"
parent: Hands-On Labs
nav_order: 18
permalink: /labs/lab-18/
---

# <span class="chapnum">Lab 18 · Heat, stress and reliability</span>A STOP Analysis of a Laser Package

Estimate a laser's thermal impedance from its layers and check it against a 2D model, follow its heating in time, solve its light and temperature together, compute the strain, bow and stack rise of its package, and run a Monte Carlo tolerance budget for the coupling into a fibre.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this lab you will</div>

- add up a laser's thermal resistances layer by layer, with the spreading length of Section 30.1, and compare them with the 2D model of Section 30.4;
- compute the heating transient and the thermal corner frequency from Foster terms (Section 30.3);
- find the self-consistent operating point by damped fixed-point iteration (Section 30.5);
- compute mismatch strain, Timoshenko bow and the rise of each stack in the package (Section 30.6);
- run a Monte Carlo tolerance budget for the coupling between a laser and a lensed fibre (Section 30.7).

</div>

## What you need

- [Chapter 30]({% link chapters/30_thermal.md %}), and [Section 28.6]({% link chapters/28_lasersonsi.md %}#286thermal-and-reliability) for the laser.
- Python 3.11 or newer with NumPy and Matplotlib.
- The script <a href="{{ '/labs/lab18_stop.py' | relative_url }}" download><code>lab18_stop.py</code></a>.
- About an hour.

{% include lab-playground.html n=18 %}

Run `python lab18_stop.py`. The laser is that of Table 28.1 and Worked Example 28.1: 130 mW of heat over 500 µm at 100 mA, 70 mW of it in the MQW region and 60 mW in the p-InP. The 2D heat-model results the lab compares against are copied into the script from <code>figsrc/ch29_thermal.py</code>.

## <span class="secnum">L18.1</span>Thermal resistance from layers

`layer_estimate` adds four resistances in series. The MQW region contributes $$t/(kA)$$ under the 3 µm mesa, weighted because the MQW heat crosses only half of it. The bonding oxide adds a little. The BOX is taken under the mesa widened by twice the spreading length $$L_s = \sqrt{k_st_st_b/k_b}$$ of whatever lies over it. The substrate contributes a 2D spreading term from that width into 100 µm of silicon. `foster_step` and `foster_freq` turn the 2D model's Foster terms into the heating curve and its frequency response.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint A</div>

On the silicon strip only the n-InP spreads the heat, over $$L_s$$ = 3.7 µm, so the BOX sees a 10.4 µm wide footprint. MQW 33 + BOX 349 + substrate 22 K/W gives 405 K/W, against 390 K/W from the 2D model. With silicon under the laser, $$L_s$$ = 10.3 µm and the footprint is 23.6 µm. MQW 33 + bond 9 + BOX 121 + substrate 19 K/W gives 182 K/W, against 170 K/W. The Foster fits reach half their rise at 3.0 and 1.6 µs and fall to $$1/\sqrt{2}$$ at 27 and 44 kHz. After a 100 ns pulse the laser has reached only 4.4 % and 8.8 % of its final rise. The BOX's diffusion time, $$t^2/D$$, is 4.7 µs.

</div>

## <span class="secnum">L18.2</span>Light, voltage and temperature together

`operating_point` iterates: temperature, then threshold $$I_\mathrm{th,0}e^{\Delta T/T_0}$$, then light, then dissipated power $$I(V_0 + R_sI) - P$$, then a new temperature. It moves only part of the way to the new temperature each time, the damping that keeps a strongly heated laser from overshooting. The diode is that of Figure 28.6, with the slope efficiency calibrated in the same way, to 0.262 W/A.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint B</div>

At 100 mA the four stacks give 13.5 mW at +53.3 K (strip), 18.6 mW at +22.3 K (slab), 19.9 mW at +11.4 K (slab with shunts) and 20.1 mW at +9.0 K (InP), in 66–78 iterations, the values of Figure 30.6. The plot of output against current shows the strip laser rolling over near 120 mA and the slab laser at 40.0 mW near 245 mA.

</div>

## <span class="secnum">L18.3</span>Strain, bow and stack rise

`mismatch_strain` is $$(\alpha_\mathrm{sub} - \alpha_\mathrm{film})\Delta T$$, `bimetal` is Timoshenko's curvature and the bow $$\kappa L^2/8$$, and `rise` sums thickness times expansion through a stack.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint C</div>

InP soldered to copper at 280 °C is left 0.32 % compressed at room temperature. On AlN the strain is −0.003 %, practically none, and GaAs grown on silicon at 600 °C is left 0.18 % in tension. A 5 mm silicon chip soldered to copper bows by 9.8 µm (κ = 3.13 m⁻¹), on AlN by 1.6 µm and on CuW by 2.4 µm. The laser's stack rises 1.665 nm/K. Relative to the beam, the fibre's core rises 14.46 nm/K on the epoxy column, 1.87 nm/K on 100 µm of filled epoxy and 0.18 nm/K on the silicon pedestal: 0.867, 0.112 and 0.011 µm at 85 °C.

</div>

## <span class="secnum">L18.4</span>A Monte Carlo tolerance budget

`monte_carlo` builds 200,000 modules aligned at 25 °C and puts each at the worst-case temperature of the −40 to 85 °C range. It adds Gaussian random offsets, quoted as 3σ values: a 0.10 µm alignment residual in each direction, plus cure-shrinkage and drift scatter of 0.1 % and 0.05 % of the epoxy thickness, vertically. `loss_db` turns each offset into the loss between two equal Gaussian modes, $$4.34\,(\Delta x^2 + \Delta y^2)/w^2$$ dB.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint D</div>

With $$w$$ = 1.5 µm the worst case is −40 °C, 65 K from the alignment. The epoxy column has a median loss of 1.71 dB and a 99.7th percentile of 3.03 dB, and 97.3 % of modules lose more than 1 dB. Worked Example 30.3's linear-plus-RSS estimate, 2.8 dB at 85 °C, is close. The filled epoxy has a 99.7th percentile of 0.13 dB and the silicon pedestal 0.03 dB. Aligning the column at 22.5 °C, mid-range, lowers its 99.7th percentile only to 2.86 dB: the thermal term is simply too large.

</div>

<figure id="fig-l18-1">
  <img src="{{ '/assets/figs/lab18_expected.png' | relative_url }}" style="width:760px" alt="Three plots from the lab script. Left: thermal impedance against time on a logarithmic axis for the strip and slab stacks, rising to 390 and 170 kelvin per watt, with dotted lines at the layer estimates, 405 and 182. Middle: output power against current from 0 to 400 milliamps for the four stacks: InP and shunts rise to about 83 and 73 milliwatts, the slab peaks at 40 milliwatts near 245 milliamps, the strip at 15 milliwatts near 120 milliamps. Right: histograms on a logarithmic density axis of the coupling loss at the worst-case temperature for 200,000 modules: the silicon pedestal and filled epoxy cluster near zero, the epoxy column spreads from about 0.3 to 4 decibels around 1.7, mostly beyond the 1 decibel line.">
  <figcaption><span class="capnum">Figure L18.1.</span> <strong>What the script draws.</strong> (A) The heating transients of the strip and slab stacks from the 2D model's Foster terms, with the layer estimates of L18.1 dotted. (B) Self-consistent output against current for the four stacks of Table 30.1. (D) The distribution of coupling loss at the worst-case temperature for the three fibre attachments; the dotted line is 1 dB.</figcaption>
</figure>

## Exercises

1. **A thinner BOX under the strip.** Recompute the layer estimate for the silicon strip on a 1 µm BOX, keeping the 30 nm bond and 500 nm strip (1.53 µm of oxide under the n-InP). How much does halving the BOX gain without silicon over it?
2. **Roll-over.** Extend the current range and find the peak output of the slab, shunted and InP lasers, and the currents where they occur.
3. **Bigger modes.** The loss of every module scales as $$1/w^2$$. What mode radius brings the epoxy column's 99.7th percentile down to 1 dB?

<details markdown="1">
<summary>Answers</summary>

1. The n-InP now spreads the heat over $$L_s$$ = 2.9 µm, the footprint is 8.7 µm, and the BOX contributes 251 K/W. With the MQW's 33 and the substrate's 23 K/W the total is 307 K/W, a quarter less than 405. The narrow footprint stays the problem: silicon under the laser gains more (182 K/W) than halving the oxide.
2. The slab laser peaks at 40.0 mW at 245 mA, the shunted one at 72.5 mW at about 397 mA, and the laser on InP at 87.7 mW at about 467 mA.
3. $$1.5\ \mu\mathrm{m} \times \sqrt{3.03} = 2.61$$ µm. Larger modes need optics, such as a lens or a spot-size converter, which bring tolerances of their own.

</details>

## Going further

- [Lab 15]({% link labs/lab15_heating.md %}) solves the self-heating equations of Section 28.6 step by step.
- The STOP demo of [Section 30.7]({% link chapters/30_thermal.md %}#307stop-analysis) puts the laser, the package and the coupling on one screen.
- [Lab 14]({% link labs/lab14_coupling.md %}) computes coupling tolerances from mode overlaps on a grid.
