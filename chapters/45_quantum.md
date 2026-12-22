---
title: "45. Quantum Photonics on a Chip"
parent: "Part X · Systems and Applications"
nav_order: 45
permalink: /part-10/ch45/
chapter: 45
---

# <span class="chapnum">Chapter 45</span>Quantum Photonics on a Chip

The rings, couplers, MZIs and detectors of this book still work when the light comes one photon at a time, but every lost photon is gone for good.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- explain what changes when light is counted in photons, and why loss cannot be amplified away;
- derive the pair rate of a silicon ring source, and trade brightness against the coincidence-to-accidental ratio;
- explain spectral purity, heralding and multiplexing;
- predict the Hong–Ou–Mandel dip on a directional coupler or MMI from its splitting ratio and the photons' distinguishability;
- express phase errors and loss in an MZI mesh as fidelity;
- compare superconducting nanowire and avalanche single-photon detectors;
- build the loss budget of a multi-photon circuit, and size a modulator-based QKD transmitter.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

A six-photon experiment sends one photon from each of six silicon ring sources through 30 components to six detectors. What do the sources, the components and the detectors each have to achieve for it to record events at a usable rate?

</div>

## <span class="secnum">45.1</span>What changes when light is quantum

A photon at 1550 nm carries $$h\nu$$ = 0.800 eV, $$1.28\times10^{-19}$$ J, so a milliwatt is $$7.8\times10^{15}$$ photons per second and a picowatt still $$7.8\times10^6$$. Everything earlier in this book treated light as a classical wave, which is exact for such numbers. Quantum photonics works with a handful of photons, and the number of photons in a pulse becomes the quantity that matters.

**Weak laser light is not a single photon.** A laser pulse attenuated to a mean of $$\mu$$ photons holds $$n$$ photons with the Poisson probability

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Photon number of a coherent pulse, and survival of N photons</div>

$$P(n) = e^{-\mu}\frac{\mu^n}{n!}, \qquad P_N = \eta^N$$

</div>

where $$\eta$$ is the probability that one photon gets through (a power transmission). At $$\mu = 0.1$$, 90.5 % of pulses are empty, 9.05 % hold one photon and 0.47 % two or more: 4.9 % of the non-empty pulses carry extra photons ([Figure 45.1](#fig-45-1)). Dimming the pulse lowers that share but empties more pulses; it never reaches the ideal of one photon every time. One arm of a photon-pair source (Section 45.2) is worse at the same mean, because its photons follow thermal statistics, $$P(n) = \mu^n/(1+\mu)^{n+1}$$: 9.1 % of its non-empty pulses hold two or more at $$\mu = 0.1$$. A true single-photon state, written $$\lvert 1\rangle$$, has exactly one.

<figure id="fig-45-1">
  <img src="{{ '/assets/figs/ch44_stats.svg' | relative_url }}" style="width:640px" alt="(a) Bar chart of photon-number probabilities on a log scale for n from 0 to 3: a coherent pulse and one arm of a pair source, both with a mean of 0.1, have about 90 percent empty pulses and fall steeply with n, the pair source's tail being heavier; an ideal single photon has probability 1 at n equals 1. (b) Log-log plot of the share of non-empty pulses holding two or more photons against the probability of a non-empty pulse: both curves rise with brightness, the thermal one above the coherent one, with points at means of 0.1 and 0.5; the ideal single-photon source sits at the bottom right.">
  <figcaption><span class="capnum">Figure 45.1.</span> <strong>Counting photons.</strong> (a) Photon-number probabilities of a coherent (laser) pulse and of one arm of a pair source, both with a mean \(\mu\) = 0.1, and of an ideal single photon. (b) The share of non-empty pulses that hold two or more photons, against the probability that a pulse is not empty: 4.9 % at \(\mu\) = 0.1 and 23 % at 0.5 for laser light, 9.1 % for the pair source at 0.1. Brighter means more multi-photon pulses; only a true single-photon source sits at the bottom right. Drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

**Loss is the enemy.** A beam splitter that passes half of a classical beam passes a single photon with probability one half: the photon arrives whole or not at all. In a transceiver, 3 dB of extra loss costs 3 dB of signal, and an amplifier can win it back. With photons it cannot. An amplifier adds at least one noise photon per mode at high gain (the 3 dB noise-figure limit of [Chapter 29]({% link chapters/29_soa.md %})), and the no-cloning theorem forbids copying an unknown quantum state at all. An experiment that needs $$N$$ photons to arrive together succeeds with $$\eta^N$$: at $$\eta = 0.9$$, six photons all arrive 53 % of the time; at $$\eta = 0.5$$, 1.6 %. That exponent drives every design choice in this chapter.

## <span class="secnum">45.2</span>Photon pairs from a silicon ring

In **spontaneous four-wave mixing** (SFWM), two pump photons are annihilated and a signal and an idler photon are created, with $$2\omega_p = \omega_s + \omega_i$$. It is the Kerr effect of [Chapter 7]({% link chapters/07_loss.md %}) below the threshold of the classical four-wave mixing and microcombs that [Chapter 44]({% link chapters/44_nonlinear.md %}) treats: no seed light, only vacuum fluctuations, so the pairs appear at random times. A ring resonator makes the process efficient. Its resonances are spaced by one FSR, so a pump on resonance $$m$$ makes pairs on resonances $$m + k$$ and $$m - k$$ ([Figure 45.2a](#fig-45-2)), and the ring enhances both the pump and the photons.

**How the rate scales.** In a straight waveguide of length $$L$$, nonlinear parameter $$\gamma = 2\pi n_2/(\lambda A_\mathrm{eff})$$ and pump power $$P$$, a phase-matched SFWM process creates $$(\gamma PL)^2$$ pairs per second per hertz of bandwidth, the low-gain limit of parametric amplification. Close that waveguide into a ring and three things change. The pump power inside is multiplied by the build-up $$B$$ of [Chapter 13]({% link chapters/13_rings.md %}); the amplitude for creating a pair grows with the pump power, so the pair amplitude gains a factor $$B$$ from the pump. A photon created inside the ring leaves through the coupler with its own field enhancement, $$\sqrt{B}$$ for the signal and $$\sqrt{B}$$ for the idler. And the photons emerge only within a resonance of width $$\Delta\nu = c/(\lambda Q_L)$$. Since $$B \propto Q_L$$, the pair amplitude grows as $$PQ_L^2$$, its square as $$(PQ_L^2)^2$$, and the rate, that square times a bandwidth $$\propto 1/Q_L$$, as $$P^2Q_L^3$$. A coupled-mode calculation (signal and idler treated as two cavity modes driven by a parametric term $$\propto \gamma P_\mathrm{circ}$$, decaying at $$\Gamma = \omega/Q_L$$) gives the prefactor {% include cite.html keys="helt2010" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Pair rate of a ring pumped on resonance</div>

$$\mathcal{R} = \frac{\pi}{4}\,(\gamma P L)^2\,B^4\,\Delta\nu = \frac{4}{\pi^3}\,\eta^4\,(\gamma P)^2\,\frac{Q_L^3\,\lambda^3 c}{n_g^4L^2}, \qquad B = \frac{2\eta Q_L\lambda}{\pi n_gL}$$

</div>

Here $$\mathcal{R}$$ counts pairs that leave the ring into the bus, $$L$$ is the circumference, and $$\eta = Q_L/Q_c$$ is the **escape efficiency**, the probability that a photon in the ring leaves through the coupler rather than being lost; it is 1/2 at critical coupling. Two factors of $$\eta$$ come from the pump getting in, two from the photons getting out. For a fixed intrinsic Q the brightest ring is slightly over-coupled, at $$Q_L = 3Q_i/7$$ ($$\eta = 4/7$$), 7 % brighter than at critical coupling. Silicon sources of this kind, and the circuits around them, are reviewed in {% include cite.html keys="silverstone2016" %}.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 45.1 · A silicon ring at 1 <span class="nc">mW</span> and Q = 10<sup>5</sup></div>

Take the 10 µm ring of Chapter 13 ($$L$$ = 62.8 µm, $$n_g$$ = 4.18, FSR 9.15 nm), the strip of Chapter 7 ($$n_2 = 6\times10^{-18}$$ m²/W, $$A_\mathrm{eff}$$ = 0.1 µm², so $$\gamma$$ = 243 W⁻¹m⁻¹), critically coupled with $$Q_L = 10^5$$ (so $$Q_i = 2\times10^5$$, a loss of 3.7 dB/cm). Then $$B = 10^5 \times 1.55/(\pi \times 4.18 \times 62.8) = 188$$, the linewidth is 1.93 GHz (15.5 pm), and the photons live $$1/\Gamma$$ = 82 ps in the ring. With 1 mW in the bus, $$\gamma PL = 1.53\times10^{-5}$$ and

$$\mathcal{R} = \frac{\pi}{4}\,(1.53\times10^{-5})^2 \times 188^4 \times 1.93\ \mathrm{GHz} = 4.4\times10^8\ \mathrm{pairs/s}.$$

The exact ring transfer function of Chapter 13, integrated over one FSR, gives 1.2 % more. That is per pair of resonances; the next pairs out ($$m \pm 2$$, $$m \pm 3$$, …) are almost as bright until dispersion detunes them. But 188 mW circulates in the ring, where two-photon absorption and its free carriers (Section 7.6) already add loss and heat. Real sources run at 0.1–0.3 mW: at 0.1 mW the ring holds 18.8 mW and gives $$4.4\times10^6$$ pairs/s, a hundred times fewer, because the rate goes as $$P^2$$.

</div>

<figure id="fig-45-2">
  <img src="{{ '/assets/figs/ch44_sfwm.svg' | relative_url }}" style="width:640px" alt="(a) Schematic of a silicon ring of 10 micrometre radius beside a bus, pump entering and pump, signal and idler leaving, and a spectrum of equally spaced resonances with the pump on resonance m and the idler and signal on resonances m minus 2 and m plus 2. (b) Log-log plot of pairs per second leaving the ring against pump power from 0.01 to 10 milliwatts for loaded Q of 3 times 10 to the 4, 10 to the 5 and 3 times 10 to the 5, straight lines of slope 2 turning dotted where the ring holds more than 100 milliwatts; a dot at 4.4 times 10 to the 8 per second at 1 milliwatt for Q 10 to the 5. (c) Coincidence-to-accidental ratio against pump power for SNSPDs and InGaAs SPADs: each rises, peaks, near 1.7 million at 0.8 microwatts and near 10,000 at 7.6 microwatts, then falls as one over the power squared.">
  <figcaption><span class="capnum">Figure 45.2.</span> <strong>A ring photon-pair source.</strong> (a) Energy conservation puts the signal and idler on resonances placed symmetrically about the pump (schematic). (b) Pairs leaving the 10 µm silicon ring, critically coupled, against pump power: \(\mathcal{R} \propto P^2Q_L^3\); the dot is Worked Example 45.1. Dotted where more than 100 mW circulates and two-photon absorption makes the formula optimistic. (c) The coincidence-to-accidental ratio of the \(Q_L = 10^5\) ring with 4 dB of loss in each arm and SNSPDs (90 %, 100 counts/s, window 0.49 ns) or InGaAs SPADs (20 %, 2000 counts/s, 1 ns). Dark counts limit it at low power, multiple pairs at high power. Drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

**Heralding and the CAR.** Detecting the idler announces, or **heralds**, that its signal partner exists: a heralded single-photon source. The partner reaches its destination with the **heralding efficiency**, the product of every transmission on its arm. Pairs are not the only source of coincidences. With detector efficiencies and channel transmissions $$\eta_s$$, $$\eta_i$$ on the two arms, dark-count rates $$D$$ and a coincidence window $$\tau_w$$,

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Coincidence-to-accidental ratio of a CW pair source</div>

$$\mathrm{CAR} = \frac{\mathcal{R}\,\eta_s\eta_i}{(\mathcal{R}\eta_s + D)(\mathcal{R}\eta_i + D)\,\tau_w}$$

</div>

The denominator is the rate at which two unrelated clicks fall in the same window. At low pump power, dark counts dominate it and the CAR rises as $$P^2$$; at high power, photons from different pairs dominate and the CAR falls to $$1/(\mathcal{R}\tau_w)$$, as $$P^{-2}$$ ([Figure 45.2c](#fig-45-2)). In between, at $$\mathcal{R}\eta \approx D$$, it peaks near $$\eta/(4D\tau_w)$$. The window must hold the pair's arrival-time spread, which falls as $$e^{-\Gamma\lvert t\rvert}$$, so $$\tau_w$$ = $$6/\Gamma$$ = 0.49 ns keeps 95 % of the pairs at $$Q_L = 10^5$$. For Worked Example 45.1's ring with SNSPDs and 4 dB of loss on each arm, the CAR is 4.4 at 1 mW, 48 at 0.3 mW and 436 at 0.1 mW, where 540,000 coincidences per second are still recorded. Brightness and the CAR trade directly; the mean number of pairs per window, $$\mathcal{R}\tau_w$$ (0.22 at 1 mW, 0.002 at 0.1 mW), is the same multi-pair probability as $$\mu$$ in Section 45.1.

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">A record CAR where nothing is detected</div>

The model of Figure 45.2c peaks at a CAR of 1.7 million with SNSPDs, at 0.8 µW of pump, where the ring makes 280 pairs per second and 34 coincidences per second are recorded. Quote that CAR without its rate and the source looks four thousand times better than one run at 0.1 mW, though it delivers over fifteen thousand times fewer photons. Real sources also never reach the model's peak: pump light leaking through the filters, Raman scattering in fibres and claddings, and photoluminescence add noise photons that the dark-count term leaves out, and measured silicon sources top out at CARs of about $$10^4$$ {% include cite.html keys="ma2017car" %}. Quote a CAR together with the pump power, the coincidence rate, the window and the heralding efficiency.

</div>

{% include demos/sfwm.html %}

**Spectral purity.** Energy conservation correlates the photons' frequencies. With a CW pump, $$\omega_s + \omega_i$$ is fixed, so detecting the idler's frequency tells the signal's: the two are entangled in frequency, and the heralded signal alone is in a mixture of frequencies. Two such photons from different sources are partly distinguishable and interfere poorly (Section 45.3). The **purity**, 1 for a photon in a single spectral mode, is computed from the **joint spectral amplitude**, the probability amplitude of each frequency pair ([Figure 45.3](#fig-45-3)). A pulsed pump spreads $$\omega_s + \omega_i$$ over its bandwidth and makes the joint spectrum rounder. In a ring whose three resonances share one linewidth $$\Gamma$$, the purity rises with the pump bandwidth: 0.43 at 0.3 $$\Gamma$$, 0.89 at 3 $$\Gamma$$, and at most 0.92 for very short pulses, which waste most of their energy outside the resonance (63 % already at 3 $$\Gamma$$). Narrow filters on the photons raise the purity at the cost of heralding efficiency; rings that couple the pump more strongly than the photons avoid that cost {% include cite.html keys="vernon2017" %}.

<figure id="fig-45-3">
  <img src="{{ '/assets/figs/ch44_purity.svg' | relative_url }}" style="width:640px" alt="(a) Joint spectral amplitude for a pump 0.3 linewidths wide: a narrow ellipse along the anti-diagonal, purity 0.43. (b) The same for a pump 3 linewidths wide: a nearly round spot, purity 0.89. (c) Purity against pump bandwidth from 0.1 to 30 linewidths: rising from 0.17 through 0.77 at one linewidth to a plateau at 0.92.">
  <figcaption><span class="capnum">Figure 45.3.</span> <strong>Spectral purity of a ring source.</strong> Magnitude of the joint spectral amplitude of signal and idler for a Gaussian pump pulse (a) 0.3 and (b) 3 resonance linewidths \(\Gamma\) wide; all three resonances have the same \(\Gamma\). A long pulse pins \(\omega_s + \omega_i\) and stretches the spot along the anti-diagonal; a short one rounds it. (c) The purity from the singular values of the joint spectrum: it rises to 0.92 and has no peak, so purity is bought with pump energy that misses the resonance. Model in <code>figsrc/ch44_quantum.py</code>; drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

**Multiplexing.** A heralded source fires with a small probability $$p$$ per pulse, kept below about 0.05 to limit multiple pairs. Sixteen sources behind a switch network that routes whichever one fired to a single output deliver a photon in $$1 - (1-p)^{16}$$ = 56 % of pulses, or 35 % behind four switch stages of 0.5 dB each: seven times one source, if the heralds are detected on chip and the switches are fast and low-loss. Spatial and temporal multiplexing of this kind is how probabilistic sources are made nearly deterministic {% include cite.html keys="wang2020qpt" %}.

**SPDC in brief.** Materials with a $$\chi^{(2)}$$, such as periodically poled lithium niobate ([Chapter 7]({% link chapters/07_loss.md %}#78nonlinear-devices-frequency-conversion-and-microcombs)), split one pump photon into two: **spontaneous parametric down-conversion** (SPDC). Its rate grows as $$P$$, not $$P^2$$, and the nonlinearity is far stronger, so thin-film PPLN waveguides are very bright per milliwatt {% include cite.html keys="wang2018ppln" %}. The pump sits at half the wavelength (775 nm for 1550 nm photons) and is easy to filter, but the material does not come with silicon's CMOS process.

## <span class="secnum">45.3</span>Two photons on a beam splitter

Send one photon into each input of a 2 × 2 coupler with the matrix of [Section 9.6]({% link chapters/09_couplers.md %}#96the-2--2-scattering-matrix), through amplitude $$t$$ and cross amplitude $$-j\kappa$$. One photon leaves at each output if both go straight on (amplitude $$t \cdot t$$) or both cross ($$(-j\kappa)(-j\kappa) = -\kappa^2$$). For identical photons the two paths end in the same state and their amplitudes add: $$P(1,1) = (t^2 - \kappa^2)^2$$, zero for a 50:50 coupler. Both photons leave together through one output or the other, each with probability 1/2. This is **Hong–Ou–Mandel** (HOM) interference {% include cite.html keys="hom1987" %}. For photons that can be told apart the probabilities add instead, $$P(1,1) = t^4 + \kappa^4$$ = 1/2. With $$M$$ the overlap of the two photons' modes (spectrum, polarisation, arrival time),

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">HOM coincidence probability and dip visibility</div>

$$P(1,1) = t^4 + \kappa^4 - 2t^2\kappa^2M, \qquad V = \frac{2t^2\kappa^2 M_0}{t^4 + \kappa^4}$$

</div>

Scanning the delay $$\delta$$ between the photons traces a **dip** in coincidences ([Figure 45.4](#fig-45-4)) whose width is the coherence time and whose depth, the visibility $$V$$, is set by the overlap at zero delay, $$M_0$$. Photons from a ring have a one-sided exponential wavepacket, so $$M = M_0e^{-\lvert\delta\rvert\Gamma}$$ and the dip has a cusp; at $$Q_L = 10^5$$ its 1/e half-width, $$1/\Gamma$$ = 82 ps, is 5.9 mm of silicon wire or 16.8 mm of fibre. For identical photons from two independent heralded sources, $$M_0$$ equals their purity.

The visibility is forgiving of the splitting ratio. For $$\kappa^2 = 1/2 - \varepsilon$$ it is $$1 - 8\varepsilon^2$$ to second order: 98.0 % at 55:45, 96.2 % at 57:43, 92.3 % at 60:40. A directional coupler drifts by 0.35 % per nanometre ([Chapter 9]({% link chapters/09_couplers.md %})), so 20 nm from its design wavelength it splits 57:43 and the dip loses 4 %. An MMI ([Chapter 10]({% link chapters/10_mmi.md %})) holds its split far better. Integrated HOM and two-photon gates have run on chips since silica waveguide circuits {% include cite.html keys="politi2008" %}, and between photons from two silicon sources on the same chip {% include cite.html keys="silverstone2014" %}.

<figure id="fig-45-4">
  <img src="{{ '/assets/figs/ch44_hom.svg' | relative_url }}" style="width:640px" alt="(a) Schematic of two photons entering a directional coupler, one delayed, the outputs going to detectors D1 and D2 joined by a coincidence gate. (b) Bar chart of output probabilities for a 50 to 50 coupler: distinguishable photons give 0.5 for one in each detector and 0.25 for each bunched outcome; identical photons give 0 and 0.5. (c) Coincidence probability against delay in coherence times: dips to 0 for identical photons on a 50 to 50 coupler with a Gaussian shape, a cusped dip for ring photons, a dip from 0.52 to 0.04 for a 60 to 40 coupler and from 0.5 to 0.053 for purity 0.89. (d) Visibility against power cross-coupling: a dome peaking at 1 at 0.5 for identical photons, at 0.89 for purity 0.89, with points at 48 to 52 and 43 to 57.">
  <figcaption><span class="capnum">Figure 45.4.</span> <strong>Hong–Ou–Mandel interference on a coupler.</strong> (a) One photon in each input; a coincidence counts one photon at each detector (schematic). (b) On a 50:50 coupler identical photons never leave by different outputs. (c) The dip against delay, in units of the coherence time: Gaussian wavepackets, ring photons (exponential, with a cusp), a 60:40 coupler (visibility 92.3 %) and photons of purity 0.89 (89 %). (d) Visibility against the power cross-coupling \(\kappa^2\): flat near 50:50, so the photons' purity matters far more than the splitting ratio. Drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

{% include demos/hom.html %}

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 45.2 · Interfering photons from two rings</div>

Two identical rings are pumped with pulses three linewidths wide, so each heralded photon has purity 0.894 (Figure 45.3). On a 48:52 MMI, $$V = 0.894 \times 2(0.48)(0.52)/(0.48^2 + 0.52^2) = 0.894 \times 0.9968 = 0.891$$; on a directional coupler 20 nm from its design point (43:57), 0.860. The coupler costs 0.3 % in the first case and 3.8 % in the second, against 10.6 % from the purity. A visibility of 0.99 on the MMI needs a purity of 0.993: a better source, not a better splitter.

</div>

## <span class="secnum">45.4</span>Linear-optical circuits for qubits

A photon shared between two waveguides is a **dual-rail qubit**: $$\lvert 0\rangle$$ means the photon is in the upper guide, $$\lvert 1\rangle$$ in the lower. An MZI with an internal phase $$\theta$$ and an external phase $$\phi$$ ([Chapter 11]({% link chapters/11_mzi.md %})) performs any single-qubit gate, and a mesh of MZIs performs any linear transformation on many modes: the triangular and rectangular meshes of [Section 43.4]({% link chapters/43_apps.md %}#434photonic-computing) {% include cite.html keys="reck1994,clements2016" %}, programmed with heaters. Silicon and silica chips of this kind have implemented arbitrary six-mode transformations {% include cite.html keys="carolan2015" %}. Photons do not interact, so two-qubit gates are built from interference, extra photons and detection: they succeed with some probability and are heralded by the detection pattern {% include cite.html keys="knill2001" %}. Every gate therefore spends photons, and the loss budget of Section 45.6 multiplies.

**Phase errors as fidelity.** The **fidelity** $$F = \lvert\mathrm{Tr}(U_0^\dagger U)\rvert^2/N^2$$ compares the transformation $$U$$ a mesh performs with the target $$U_0$$ on $$N$$ modes; it is 1 for a perfect match. A phase error $$\delta$$ on one MZI gives $$F = \cos^2(\delta/2) \approx 1 - \delta^2/4$$: 0.99938 for 0.05 rad. In a mesh the errors accumulate. With every phase off by a random error of standard deviation $$\sigma$$, a Monte Carlo over random settings gives $$1 - F \approx 0.7$$–$$0.9\,N\sigma^2$$ ([Figure 45.5a](#fig-45-5)): at $$\sigma$$ = 0.05 rad, 0.993 for $$N = 4$$ but 0.964 for $$N = 16$$. Large meshes therefore need the calibration and self-configuration of Chapter 43 {% include cite.html keys="miller2015" %}.

**Loss as fidelity.** Uniform loss only lowers the success probability: if every path loses the same, the matrix is $$\sqrt{\eta}\,U_0$$, and the photons that arrive have undergone exactly $$U_0$$. Unequal loss distorts the matrix even for the photons that arrive, which post-selection cannot fix. For a 6 × 6 mesh at 0.2 dB per MZI, the triangle, whose paths cross from 1 to 9 MZIs, has $$1 - F = 2.4\times10^{-3}$$; the rectangle, whose paths are more nearly equal, $$5.1\times10^{-4}$$; and a rectangle with a dummy loss wherever a column passes a waveguide by is exactly balanced, $$F = 1$$, at a mean transmission of 0.76 ([Figure 45.5b](#fig-45-5)).

<figure id="fig-45-5">
  <img src="{{ '/assets/figs/ch44_mesh.svg' | relative_url }}" style="width:640px" alt="(a) Mean fidelity against phase error from 0 to 0.1 radian for rectangular meshes of 4, 8 and 16 modes: all start at 1 and fall, to 0.97, 0.93 and 0.87 at 0.1 radian. (b) Infidelity on a log scale against loss per MZI from 0.05 to 1 dB for a 6 by 6 mesh after post-selection: the triangle's infidelity is about five times the rectangle's, reaching 0.06 and 0.013 at 1 dB; a balanced rectangle has none.">
  <figcaption><span class="capnum">Figure 45.5.</span> <strong>How errors and loss spoil a mesh.</strong> (a) Mean fidelity of rectangular MZI meshes with random settings when every phase is off by a Gaussian error σ: \(1 - F \approx 0.7\)–\(0.9\,N\sigma^2\). (b) Infidelity of the post-selected transformation of a 6 × 6 mesh against loss per MZI (both arms). Unequal path losses distort the matrix; a rectangle with matching dummy losses on the waveguides each column passes by has the same loss on every path and none. Monte Carlo over 80–200 random settings; drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">45.5</span>Single-photon detectors

The germanium photodiodes of [Chapter 22]({% link chapters/22_pd.md %}) need thousands of photons per bit. Counting single photons needs a detector with internal gain large enough to make one photon a clear pulse, and two kinds dominate {% include cite.html keys="hadfield2009" %}.

**Superconducting nanowire single-photon detectors** (SNSPDs) are wires of NbN, NbTiN or WSi about 100 nm wide and a few nanometres thick, cooled to 1–3 K and biased just below their critical current. An absorbed photon breaks enough Cooper pairs to make a resistive hotspot, the current is diverted, and a voltage pulse appears; the wire then cools and resets in tens of nanoseconds. System efficiencies above 90 % at 1550 nm {% include cite.html keys="marsili2013" %}, dark counts of 1–100 per second and timing jitter of a few to tens of picoseconds (below 3 ps in a short wire {% include cite.html keys="korzh2020" %}) make them the detector of quantum photonics. The price is a cryostat.

**Single-photon avalanche diodes** (SPADs) are APDs ([Section 22.5]({% link chapters/22_pd.md %}#225avalanche-photodiodes)) biased beyond breakdown, so one carrier triggers a self-sustaining avalanche that must then be quenched. InGaAs/InP SPADs at 1550 nm reach 10–30 % efficiency with thousands of dark counts per second, and trapped carriers released after a count cause **afterpulsing**, so they are gated or held off for microseconds. They need only thermoelectric cooling.

**Table 45.1. Single-photon detectors at 1550 nm (typical ranges).**
{: .tabcaption #tab-45-1 }

| | SNSPD | InGaAs/InP SPAD |
|---|---|---|
| Efficiency | 80–95 % | 10–30 % |
| Dark counts | 1–100 /s | 10²–10⁴ /s |
| Timing jitter | 3–50 ps | 50–300 ps |
| Dead time | 10–50 ns | 1–10 µs (afterpulsing) |
| Temperature | 1–3 K | 220–250 K |

**On the waveguide.** A nanowire laid on top of a waveguide absorbs the evanescent field along its length instead of in one pass, so it can be long, efficient and fast at once ([Figure 45.6](#fig-45-6)). A fraction $$1 - 10^{-\alpha_wL/10}$$ is absorbed for an absorption of $$\alpha_w$$ dB/µm: at 0.25 dB/µm, 40 µm absorbs 90 %. Waveguide-integrated NbN detectors reached 91 % on-chip detection efficiency with 18 ps jitter {% include cite.html keys="pernice2012" %}. Detecting on the chip also removes the output coupler from every photon's loss budget, but it puts the whole chip in the cryostat with its heaters, whose milliwatts compete with the cryostat's limited cooling power.

<figure id="fig-45-6">
  <img src="{{ '/assets/figs/ch44_snspd.svg' | relative_url }}" style="width:640px" alt="(a) Cross-section to scale of a 500 by 220 nanometre silicon strip on oxide with two niobium nitride wires, 100 nanometres wide, on its top surface, and contours of the guided mode. (b) Top view of a waveguide with a hairpin-shaped nanowire running along it over an absorbing length L, between a bias pad and a ground pad, with a photon arriving from the left. (c) Share of light absorbed against length: for 0.25 dB per micrometre it reaches 90 percent at 40 micrometres; for 0.1 dB per micrometre at 100 micrometres.">
  <figcaption><span class="capnum">Figure 45.6.</span> <strong>A waveguide-integrated SNSPD.</strong> (a) Cross-section: a NbN hairpin on a silicon strip absorbs the guided mode's evanescent field (to scale except the 5 nm wire thickness; mode contours illustrative). (b) Top view: the wire runs along the waveguide for a length \(L\) between its bias and ground pads (schematic). (c) The absorbed share \(1 - 10^{-\alpha_wL/10}\) for two illustrative absorptions per length. Drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">45.6</span>Loss budgets for quantum circuits

A classical link budget adds decibels and compares the total with a sensitivity ([Chapter 42]({% link chapters/42_links.md %})). A quantum budget does the same per photon, then multiplies by the number of photons. If each of $$N$$ photons crosses $$k$$ components of loss $$\ell$$ dB,

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">All N photons survive k components</div>

$$P_N = 10^{-Nk\ell/10}$$

</div>

The exponent is $$Nk\ell$$ decibels: six photons through 30 components of 0.2 dB lose 36 dB together ([Figure 45.7](#fig-45-7)). Halving the loss per component halves that exponent; it does not halve the result, it multiplies it by 63.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 45.3 · Six photons, 30 components</div>

At 0.2 dB per component each photon keeps $$10^{-0.6}$$ = 25.1 % (6 dB) of its chance, and all six arrive with $$0.251^6 = 2.5\times10^{-4}$$. At 0.1 dB the circuit passes 50.1 % per photon and $$1.6\times10^{-2}$$ for six; at 0.05 dB, 12.6 %. Add a 1.5 dB coupler onto the chip and another off it, and SNSPDs of 90 %: each photon's path is 9.46 dB with 0.2 dB components, and six arrive 2.1 times in every million attempts. With 0.1 dB components it is 6.46 dB and 133 per million; with the sources on the chip, removing the input coupler, 4.96 dB and 1060 per million.

The sources make it worse. Six heralded rings fired at 100 MHz with $$p$$ = 0.05 per pulse, heralded through 4 dB and a 90 % detector, all herald together once every 5.0 minutes; behind the 0.2 dB circuit, the six-photon event comes once in 4.5 years.

</div>

<figure id="fig-45-7">
  <img src="{{ '/assets/figs/ch44_budget.svg' | relative_url }}" style="width:640px" alt="(a) Probability that all six photons survive against the number of components on each path, on a log scale, falling as straight lines for 0.05, 0.1, 0.2 and 0.5 dB per component, with a dashed line at 30 components. (b) Horizontal stacked bars of one photon's loss: input coupler 1.5 dB, 30 parts of 6.0 dB or 3.0 dB, output coupler 1.5 dB and a detector, totalling 9.46 dB with six photons arriving 2.1 times per million, or 6.46 dB and 133 per million.">
  <figcaption><span class="capnum">Figure 45.7.</span> <strong>A quantum loss budget.</strong> (a) Probability that all six photons survive \(k\) components, \(10^{-6k\ell/10}\), for four losses per component; at \(k = 30\) (dashed), 0.1 dB instead of 0.2 dB gains a factor of 63. (b) One photon's path in Worked Example 45.3: couplers on and off the chip (1.5 dB each), 30 components and a 90 % SNSPD (0.46 dB). Drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

This arithmetic is why quantum photonics favours low-loss silicon nitride ([Chapter 4]({% link chapters/04_platforms.md %}#44silicon-nitride)), edge couplers over gratings ([Chapter 17]({% link chapters/17_edge.md %})), detectors and sources on the chip, and multiplexed sources: every 0.1 dB counts $$N$$ times.

## <span class="secnum">45.7</span>Quantum key distribution and quantum computers

**QKD.** In the BB84 protocol, Alice sends single photons each prepared in one of two bases, Bob measures each in a basis chosen at random, and they keep the bits where the bases agreed {% include cite.html keys="bennett1984" %}. An eavesdropper who measures in the wrong basis disturbs the photons and shows up as errors; privacy amplification then removes what she could know. QKD needs no multi-photon interference, so it is the application nearest to market. Real transmitters send weak laser pulses, and the multi-photon pulses of Section 45.1 would leak information, which **decoy states** handle: pulses of a few different mean photon numbers, chosen at random, let Alice and Bob bound what the multi-photon pulses revealed {% include cite.html keys="lo2005" %}.

A modulator-based transmitter is built from this book's parts ([Figure 45.8a](#fig-45-8)): a laser, an intensity modulator that sets each pulse to the signal or a decoy level ([Chapter 21]({% link chapters/21_modulators.md %})), an unbalanced MZI and a phase modulator that write the bit and basis as the phase between an early and a late time bin, and a variable attenuator with a monitor photodiode that holds the mean photon number. Indium phosphide transmitter chips of this kind have distributed keys with silicon oxynitride receiver chips at gigahertz clock rates {% include cite.html keys="sibson2017" %}.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 45.4 · A 1 <span class="nc">GHz</span> QKD transmitter</div>

A 1 mW laser pulsed at 1 GHz carries $$10^{-3}/(1.28\times10^{-19} \times 10^9) = 7.8\times10^6$$ photons per pulse. The signal level near $$\mu$$ = 0.5 needs 71.9 dB of attenuation, held to a fraction of a decibel by the monitor, since $$\mu$$ enters the security proof. With the asymptotic decoy-state key rate, 0.2 dB/km of fibre, 2 dB of receiver loss and 1 % of optical error, SNSPDs give 7.3 Mbit/s of secure key at 50 km and 0.73 Mbit/s at 100 km, and the key survives beyond 300 km; InGaAs SPADs give 1.6 and 0.16 Mbit/s and stop at 182 km, where their dark counts swamp the few photons left ([Figure 45.8b](#fig-45-8)). The best $$\mu$$ comes out near 0.8 for both.

</div>

<figure id="fig-45-8">
  <img src="{{ '/assets/figs/ch44_qkd.svg' | relative_url }}" style="width:640px" alt="(a) Block diagram of a QKD transmitter chip: a 1 milliwatt, 1 gigahertz laser feeds an MZI intensity modulator for decoy levels, an unbalanced MZI with a phase modulator and a delay arm for early and late time bins, a variable optical attenuator with a tap to a monitor photodiode, and an output at a mean of about 0.5 photons. (b) Secure key rate on a log scale against fibre length: SNSPDs from about 8 times 10 to the 7 bits per second at 0 km falling to zero near 310 km; InGaAs SPADs from about 1.6 times 10 to the 7 falling to zero at 182 km.">
  <figcaption><span class="capnum">Figure 45.8.</span> <strong>A modulator-based BB84 transmitter.</strong> (a) Intensity modulation for the decoy levels, time-bin phase encoding in an unbalanced MZI, and attenuation to about half a photon per pulse with a monitor (schematic). (b) Asymptotic decoy-state key rate at 1 GHz against fibre length (Worked Example 45.4): SNSPDs (\(\eta\) 0.90, \(2\times10^{-8}\) dark counts per pulse) and InGaAs SPADs (0.20, \(2\times10^{-6}\)), each behind 2 dB of receiver loss, 1 % optical error, error correction at 1.16 times the Shannon limit. Illustrative parameters; finite-key effects left out. Model in <code>figsrc/ch44_quantum.py</code>; drawn by <code>figsrc/ch44_figs.py</code>.</figcaption>
</figure>

**Quantum computers.** Companies are building photonic quantum computers on the platforms of this book; we describe them only through their own publications. PsiQuantum reports a platform made in a high-volume silicon-photonics foundry line, with low-loss silicon nitride waveguides, photon-pair sources, waveguide superconducting detectors and electro-optic phase shifters on the same wafers, and two-photon interference between independent sources with visibility above 99 % {% include cite.html keys="psiquantum2025" %}. Xanadu programmed a silicon nitride chip whose microrings generate squeezed light for an on-chip interferometer, read by photon-number-resolving detectors {% include cite.html keys="arrazola2021" %}, and with Borealis, a time-multiplexed machine of fibre delay loops, performed Gaussian boson sampling on 216 squeezed modes {% include cite.html keys="madsen2022" %}. Both lines of work are, in the end, fights against the exponent of Section 45.6 {% include cite.html keys="wang2020qpt" %}.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Loss sets the scale. With 0.2 dB components, 1.5 dB couplers and 90 % detectors, each photon arrives with 11 % probability (9.46 dB) and all six 2.1 times per million attempts; at 0.1 dB per component it is 133 per million, and with the sources and detectors on the chip, removing a coupler from each path, about a thousand per million (Worked Example 45.3). So the components need 0.1 dB or less, the couplers must go where possible, and the detectors must be SNSPDs: six InGaAs SPADs at 20 % would detect a six-photon event only $$6.4\times10^{-5}$$ as often as perfect ones.

The sources set the rest. A silicon ring at $$Q_L = 10^5$$ gives $$4.4\times10^6$$ pairs per second at 0.1 mW, with a CAR of about 400 (Worked Example 45.1); brighter pumping trades the CAR away as $$P^{-2}$$. Pulsed pumping lifts the purity only to 0.89–0.92, which caps the HOM visibility between sources at the same value whatever the splitter (Worked Example 45.2), so the sources need filtering or rings designed for purity above 0.99. And a probabilistic source firing at $$p$$ = 0.05 makes six heralds coincide once every five minutes at 100 MHz: multiplexing, sixteen sources behind low-loss switches for 35 % per pulse, is what turns six photons from a once-in-years event into a routine one.

</div>

## Reading

{% include reflist.html keys="wang2020qpt,silverstone2016,helt2010,hom1987,hadfield2009,clements2016,lo2005" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- A milliwatt at 1550 nm is $$7.8\times10^{15}$$ photons/s. Weak laser pulses are Poissonian: at μ = 0.1, 4.9 % of non-empty pulses hold two or more photons.
- Loss cannot be amplified away: N photons all survive with $$\eta^N$$.
- A ring pair source gives $$\mathcal{R} = (\pi/4)(\gamma PL)^2B^4\Delta\nu \propto P^2Q_L^3$$: $$4.4\times10^8$$ pairs/s at 1 mW and $$Q_L = 10^5$$ in a 10 µm silicon ring, but run at 0.1 mW ($$4.4\times10^6$$/s) to avoid two-photon absorption.
- The CAR rises as $$P^2$$ while dark counts dominate and falls as $$P^{-2}$$ once multiple pairs do; quote it with the rate.
- A single ring's purity reaches 0.89 with pulses three linewidths wide and 0.92 at most; HOM visibility between sources equals the purity.
- HOM: $$P(1,1) = (t^2 - \kappa^2)^2$$ for identical photons; the visibility is $$1 - 8\varepsilon^2$$ for a split $$1/2 \pm \varepsilon$$, so purity matters more than the splitter.
- Mesh fidelity falls as $$1 - F \approx 0.8N\sigma^2$$ with phase errors σ; balanced loss costs only success probability, unbalanced loss costs fidelity.
- SNSPDs: above 90 % efficiency, few dark counts, picosecond jitter, at 1–3 K; InGaAs SPADs: 10–30 %, noisier, near room temperature.
- Six photons through 30 components lose 36 dB at 0.2 dB each and 18 dB at 0.1 dB: a factor of 63.
- QKD is nearest to market: a 1 mW, 1 GHz transmitter needs 72 dB of attenuation; decoy-state BB84 with SNSPDs reaches beyond 300 km.

</div>

## Check yourself

{% include quiz.html %}
