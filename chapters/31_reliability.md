---
title: "31. Laser Reliability"
parent: "Part VII · Heat, Stress and Reliability"
nav_order: 31
permalink: /part-7/ch31/
chapter: 31
---

# <span class="chapnum">Chapter 31</span>Laser Reliability

How lasers age and fail, how their life is measured, predicted and qualified, how a failure is diagnosed, and what the package and the rest of the PIC add.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- explain how lasers degrade gradually, rapidly and suddenly, and what bonded, grown and printed lasers on silicon add;
- describe a population's life with the bathtub curve, FIT rates and the lognormal distribution;
- turn a life test under power control into a median life and a failure rate;
- use Arrhenius acceleration, and know what a zero-failure test can and cannot prove;
- fit a life test with its survivors, put a confidence bound on the life, and size a qualification test;
- explain how a laser is qualified, and what heat on silicon costs in life;
- diagnose a failed laser from its L–I–V curves, and order the analysis that confirms the cause;
- estimate solder and joint fatigue under temperature cycling, and the effect of humidity;
- judge the wear-out of the PIC's other parts, and size a heater's leads with Black's equation;
- build a reliability budget for a transceiver from its thermal model.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

How long will the lasers of a transceiver live, and what in its design sets that?

</div>

A transceiver's laser must keep working for the life of the equipment, many years, and it is the part most likely not to (Section 28.1). Reliability engineering asks three questions about it. How does a laser fail: what physical process ends its life? How many lasers fail, and when: what are the statistics of a population? And how can months of testing predict years of use? This chapter answers them for the lasers of Part VI, Fabry–Pérot and DFB edge emitters, directly modulated lasers and EMLs, VCSELs and lasers on silicon, and builds on the self-heating of Section 28.6 {% include cite.html keys="fukuda1991,ueda1996" %}.

## <span class="secnum">31.1</span>How lasers fail

Lasers degrade at three speeds {% include cite.html keys="fukuda1991,ueda1996" %}: **gradually**, over thousands of hours; **rapidly**, over hours to hundreds of hours; and **suddenly**, in an instant. [Figure 31.1](#fig-31-1) marks where each strikes.

**Gradual degradation.** Each time an electron and a hole recombine at a defect without emitting light, about an electronvolt of energy goes into the lattice at that one spot. The kick can help the defect move, react with another or multiply: a **recombination-enhanced defect reaction** {% include cite.html keys="kimerling1978" %}. A running laser therefore makes new non-radiative centres, slowly, and faster when it is hot and its current density is high. More non-radiative recombination is a larger $$A$$ in the recombination rate $$R(N)$$ of [Chapter 25]({% link chapters/25_fp.md %}), so the threshold current rises; defects that absorb light, or a p-dopant such as zinc diffusing into the wells, also lower the slope efficiency {% include cite.html keys="buffolo2021" %}. At constant current the output falls; under automatic power control the current rises. The change is smooth, so it can be measured and extrapolated ([Figure 31.3](#fig-31-3)).

**Rapid degradation.** In GaAs/AlGaAs lasers a dislocation that reaches the active region can grow, by recombination-enhanced climb, into a network of dislocation loops within hours. It shows in the emission as **dark-line defects**, and it was the main failure of the early continuous-wave GaAs lasers {% include cite.html keys="petroff1973" %}. Substrates and growth with few dislocations cured it, and InGaAsP/InP lasers are far less prone to it {% include cite.html keys="ueda1996" %}. It returns wherever GaAs-based layers carry dislocations: in VCSELs, and in lasers grown on silicon.

**Sudden failure at the facet.** A cleaved facet is a surface, rich in states where carriers recombine and light is absorbed. The heat narrows the band gap there, so the facet absorbs more light and heats further, a runaway that can melt it within microseconds: **catastrophic optical damage** (COD) {% include cite.html keys="tomm2011" %}. AlGaAs facets also oxidise as they run, which slowly raises their absorption until a gradual change ends suddenly. Dielectric facet coatings, the AR and HR coatings of [Chapter 25]({% link chapters/25_fp.md %}) and [Chapter 27]({% link chapters/27_tunable.md %}), passivate the surface. COD limits high-power lasers most; bonded lasers on silicon, whose light leaves through a silicon facet, avoid it altogether (below).

**Electrostatic discharge.** A person or tool charged to a few hundred volts that touches a laser's leads drives through it a current pulse far beyond its rating. The human-body model of ESD testing discharges 100 pF through 1.5 kΩ {% include cite.html keys="js001" %}: at 1000 V that is a 0.67 A peak in a pulse that decays in 150 ns; the capacitor stores 50 µJ, most of it lost in the 1.5 kΩ, and the laser absorbs a few microjoules. Reverse pulses, which break the junction down over a small area, do the most damage {% include cite.html keys="zhang2023esd" %}. The damage can be immediate, or latent: a small damaged region that grows later like any other defect. Lasers are therefore handled with ESD precautions, and their ESD threshold is part of qualification.

**Edge emitters and DMLs.** Fabry–Pérot and DFB lasers share all of these mechanisms. A directly modulated laser ([Chapter 26]({% link chapters/26_dynamics.md %})) runs at a high bias for speed, and degradation accelerates with current (see below), so it ages faster than a continuous-wave laser feeding an external modulator. Its ageing also lowers the slope efficiency, which shrinks the extinction ratio unless the driver tracks it ([Section 26.9]({% link chapters/26_dynamics.md %}#269output-stages-and-temperature-control)).

**EMLs.** In an EML ([Section 21.4]({% link chapters/21_modulators.md %}#214electro-absorption-modulators)) the DFB runs continuously at moderate current; the new stress is in the modulator, which works by absorbing light. Each absorbed 1550 nm photon (0.80 eV) frees at most one electron, 1.25 A/W, so absorbing 5 mW makes 6.25 mA of photocurrent, and at a reverse bias of 2 V the modulator dissipates $$P_\mathrm{abs} + I_\mathrm{ph}V = 5 + 12.5 = 17.5$$ mW, concentrated near its input, where the light is strongest. The heat moves the absorption edge to longer wavelengths, so the modulator absorbs more and heats more: a thermal instability that limits the optical power it can take {% include cite.html keys="coenen2023" %}. The junction where the laser's and the modulator's active layers meet, a regrown butt joint or a selectively grown transition {% include cite.html keys="coldren" %}, under an isolating gap between the two contacts, is one more interface to qualify.

**VCSELs.** The oxide aperture that makes a VCSEL efficient ([Section 25.8]({% link chapters/25_fp.md %}#258the-vertical-cavity-surface-emitting-laser)) is also its weak point. The oxide shrinks as it forms, and at its tip, a fraction of a micrometre from the quantum wells, the stress can exceed what GaAs withstands and nucleate dislocations that grow into dark lines {% include cite.html keys="coppeta2023" %}. Current crowds into the aperture: the 6 µm VCSEL of Section 25.8 at 8 mA carries 28 kA/cm², and a 4 µm one at the same current 64 kA/cm², 2.25 times more. Wear-out accelerates with current density, and larger apertures generally last longer {% include cite.html keys="hawkins2002,guenter2013" %}. In non-hermetic packages, moisture adds failure modes under bias (dislocation growth, cracks, degradation of the aperture surface) that unbiased damp-heat storage does not reveal {% include cite.html keys="xie2003" %}. And the small area makes VCSELs sensitive to ESD: in one study, human-body-model pulses degraded oxide VCSELs from 200 V forward and −50 V reverse, with dark lines spreading from the edge of the aperture {% include cite.html keys="zhang2023esd" %}. A 200 V pulse peaks at 133 mA, nine times the current at which the VCSEL of Section 25.8 rolls over.

**Bonded lasers on silicon.** Heterogeneous lasers use the same III–V layers as conventional ones, so they share their gradual mechanisms, the growth of non-radiative centres and the diffusion of dopants {% include cite.html keys="buffolo2021" %}. Bonding added one more: early devices formed thermally induced defects at the bond interface, and a strained superlattice between the interface and the active region raised the yield and cut premature failures in ageing at up to 85 °C {% include cite.html keys="srinivasan2013,buffolo2021" %}. In exchange the light leaves through a silicon facet, with no III–V facet to oxidise or melt, which allows non-hermetic packaging: one manufacturer, shipping millions of such transceivers a year, reported 36 lasers aged at 80 °C and 150 mA for over 19,000 h with negligible drift of the current needed for 10 mW {% include cite.html keys="jones2019,buffolo2021" %}. Their particular stress is heat on the BOX (Worked Example 31.6). Flip-chipped and printed lasers are conventional lasers, facets included, and age like them.

**Lasers grown on silicon** contain dislocations from the 4 % lattice mismatch ([Section 28.5]({% link chapters/28_lasersonsi.md %}#285monolithic-growth)). GaAs quantum-well lasers on silicon failed suddenly from dark-line defects, typically within hundreds of hours, and the longest reported life was about 200 h {% include cite.html keys="jung2018" %}. Quantum dots changed that. At $$7.3\times10^6$$ cm⁻² the threading dislocations are on average 3.7 µm apart, while dots at up to $$6\times10^{10}$$ cm⁻² are 41 nm apart, some 8,200 dots for every dislocation. A carrier in a quantum well diffuses several micrometres in its plane, far enough to find a dislocation; in a dot layer it is captured within about a micrometre {% include cite.html keys="norman2019" %}. Less recombination then happens at dislocations, and less energy feeds their growth {% include cite.html keys="liu2015qd,buffolo2021" %}. The tolerance is not complete: at room temperature some carriers escape from the dots into the thin wetting layer and reach dislocations, and one misfit dislocation darkens a strip about 1 µm wide {% include cite.html keys="selvidge2019" %}. Life still depends strongly on the dislocation density: lowering it from $$2.8\times10^8$$ to $$7.3\times10^6$$ cm⁻² (from 0.6 to 3.7 µm apart) lengthened the extrapolated life by about five orders of magnitude, to more than $$10^7$$ h at 35 °C {% include cite.html keys="jung2018" %}. The limit now is misfit dislocations lying near the dots, formed as the wafer cools because III–V and silicon contract differently, and lengthened during operation by recombination-enhanced climb {% include cite.html keys="mukherjee2020,selvidge2020" %}. Trapping layers that hold them away from the dots, together with threading densities near $$10^6$$ cm⁻², gave an extrapolated median life of over 22 years at 80 °C {% include cite.html keys="shang2021" %}.

<figure id="fig-31-1">
  <img src="{{ '/assets/figs/ch27_rel_sites.svg' | relative_url }}" style="width:660px" alt="Four schematic cross-sections with numbered failure sites. (a) An edge-emitting laser along its cavity: n-InP, a quantum-well active layer and p-InP between contacts, a blue rear coating and a violet front coating, light leaving the front facet, where an orange hot spot is marked 1 facet: oxidation, COD; other labels: 2 coating, 3 active region: non-radiative defects grow, dark lines in GaAs, 4 p-dopant diffusion. (b) An EML: a DFB section with a grating and an EAM section with different wells, a gap in the top contact marked 5 isolation gap, the interface of the two active layers marked 6 laser-modulator junction, and a hot spot at the EAM input marked 7 photocurrent heating, thermal runaway. (c) An oxide VCSEL: Bragg mirrors, quantum wells and an oxide layer whose tips are marked 8 oxide tip: strain, dislocations start, with a dislocation line running down through the wells; 9 mesa wall: humidity; 10 small area: ESD. (d) Left: a bonded III-V laser on SOI with 11 bond interface: voids, defects, 12 BOX: heat, 13 mesa walls, and the note no III-V facet. Right: a quantum-dot laser grown on silicon with threading dislocations rising from the substrate, most stopped by a filter layer, marked 14, and a misfit dislocation just under the dot layer marked 15 misfit dislocation near the dots, REDC.">
  <figcaption><span class="capnum">Figure 31.1.</span> <strong>Where lasers fail.</strong> (a) A Fabry–Pérot or DFB edge emitter along its cavity: 1 the output facet, where surface recombination and absorption can run away into catastrophic optical damage, and where AlGaAs oxidises; 2 the dielectric coatings that passivate the facets (AR front, HR rear); 3 the active region, where non-radiative defects multiply (gradual degradation) or, in GaAs-based lasers, dislocations grow into dark lines (rapid degradation); 4 the p-dopant, diffusing towards the wells. (b) An EML: 5 the isolation gap between the DFB and modulator contacts; 6 the junction between the two active layers; 7 the modulator's input, where the photocurrent of the absorbed light heats it. (c) An oxide VCSEL: 8 the oxide tip, where the shrinkage of the oxide strains the layers next to the wells and dislocations can start; 9 the mesa wall, exposed to moisture in a non-hermetic package; 10 its small area, which makes it sensitive to ESD. (d) Lasers on silicon. Bonded: 11 the bond interface (voids, thermally induced defects); 12 the BOX, which traps the heat (<a href="{% link chapters/28_lasersonsi.md %}#286thermal-and-reliability">Section 28.6</a>); 13 the etched mesa walls, where the active layer meets a surface; the light leaves through the silicon, so there is no III–V facet. Grown: 14 threading dislocations from the lattice mismatch, most turned aside by filter layers; 15 misfit dislocations near the dots, which lengthen by recombination-enhanced climb (REDC). Schematic, not to scale. Drawn by <code>figsrc/ch27_rel.py</code>.</figcaption>
</figure>

## <span class="secnum">31.2</span>Life statistics: the bathtub curve

One laser's life cannot be predicted; a population's can. Its **failure rate**, or hazard rate, $$h(t)$$ is the fraction of the surviving lasers that fail per hour at age $$t$$ {% include cite.html keys="nistreliability" %}. For lasers it is tiny, so it is counted in **FIT**, failures per $$10^9$$ device-hours. Over a population's life the failure rate traces a **bathtub** ([Figure 31.2](#fig-31-2)):

- **Infant mortality.** A few weak lasers, with growth or processing defects, contamination or ESD damage, fail early, and as they die out the rate falls. A Weibull distribution with a shape parameter $$\beta < 1$$ describes them.
- **Random failures.** A low, roughly constant rate $$\lambda$$ (a failure rate per hour, not a wavelength) from rare events. A constant rate means exponential survival: the fraction still working is $$R(t) = e^{-\lambda t}$$ (not the recombination rate $$R(N)$$ of Section 31.1), with a mean time to failure MTTF = $$1/\lambda$$. That MTTF is not a life: 100 FIT is an MTTF of $$10^7$$ h, or 1,141 years, yet a data centre with $$10^5$$ such lasers loses 88 of them a year.
- **Wear-out.** Gradual degradation eventually carries every laser past its end-of-life limit. The times at which it does are spread over a factor of a few, and are usually described by a **lognormal** distribution: $$\ln t$$ is normally distributed about the logarithm of the median life $$t_{50}$$, with standard deviation $$\sigma$$ {% include cite.html keys="nistreliability,fukuda1991" %}.

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Failure rate and the lognormal life distribution</div>

$$h(t) = \frac{f(t)}{1 - F(t)}, \qquad F(t) = \Phi\!\left(\frac{\ln(t/t_{50})}{\sigma}\right), \qquad 1\ \mathrm{FIT} = \frac{1\ \text{failure}}{10^{9}\ \text{device-hours}}$$

</div>

Here $$F(t)$$ is the fraction failed by time $$t$$, $$f = \mathrm{d}F/\mathrm{d}t$$ the density of failure times and $$\Phi$$ the standard normal distribution; a lognormal population has an MTTF of $$t_{50}e^{\sigma^2/2}$$.

**Burn-in.** Infant failures are screened out before shipping: every laser runs for a short time hot and at high current, is measured again, and those that failed or drifted are rejected {% include cite.html keys="fukuda1991" %}. In the model of [Figure 31.2](#fig-31-2), with 1 % weak lasers, 48 h at 100 °C is worth 1,800 h of use (at the 0.61 eV of Worked Example 31.3), removes 98.6 % of the weak lasers, and lowers the failure rate after the first hour of service from 450,000 FIT to 180 FIT. The cost is a sliver of wear-out life.

**The spread matters as much as the median.** For lognormal populations with the same median life of about a million hours, a narrow spread ($$\sigma$$ = 0.5) wears out at 0.04 FIT at 10 years, a wide one ($$\sigma$$ = 1) at 203 FIT ([Figure 31.2](#fig-31-2)b): the first lasers of a widely spread population wear out decades before the median one.

<figure id="fig-31-2">
  <img src="{{ '/assets/figs/ch27_rel_bathtub.svg' | relative_url }}" style="width:640px" alt="(a) Failure rate in FIT against operating time from 1 hour to 1 million hours, both on logarithmic axes, with a top axis marking 1, 10 and 100 years. Without burn-in the rate falls from about 450,000 FIT through infant mortality to a flat random floor of 10 FIT between about 5,000 and 80,000 hours, then rises through lognormal wear-out to about 1,000 FIT at a million hours. After a 48 hour burn-in at 100 degrees the curve starts at about 180 FIT and joins the floor. Dotted lines show the random and wear-out parts alone. (b) Wear-out failure rate against years at 40 degrees on a logarithmic axis for sigma 0.5, 0.62 and 1.0: the wider the spread, the earlier and steeper the rise.">
  <figcaption><span class="capnum">Figure 31.2.</span> <strong>The bathtub curve.</strong> (a) Failure rate of a model laser population built from three distributions: 1 % weak lasers with early failures (Weibull, β = 0.5, scale 100 h), random failures at 10 FIT for every laser, and lognormal wear-out with the \(t_{50}\) = 1.064 × 10⁶ h and σ = 0.618 of Worked Example 31.3. Without screening, the rate is 450,000 FIT after the first hour, falls through infant mortality to the random floor, and rises through wear-out after about ten years (top axis). A burn-in of 48 h at 100 °C, worth 1,800 h of use at 0.61 eV, removes 98.6 % of the weak lasers and starts the service life at 180 FIT (dashed). (b) The wear-out rate for the same median life and three spreads: 0.04, 2.1 and 203 FIT at 10 years for σ = 0.5, 0.62 and 1.0. Model parameters illustrative. Drawn by <code>figsrc/ch27_rel.py</code>.</figcaption>
</figure>

## <span class="secnum">31.3</span>End of life and automatic power control

A laser has failed when it can no longer meet its specification, so its **end of life** is a limit on a drifting parameter, chosen for the product: for example a rise of the operating current at constant power by 20 % or 50 % for a laser under power control, or a fall of the output by 1 or 2 dB at constant current. Research papers on lasers on silicon often use a doubling of the threshold current {% include cite.html keys="jung2018,shang2021" %}.

**Power control hides ageing, and reveals it.** The automatic power control of [Section 26.9]({% link chapters/26_dynamics.md %}#269output-stages-and-temperature-control) holds the output constant, so the link sees nothing as the threshold climbs: the drive current rises instead. A transceiver that reports its laser's bias current shows the ageing long before the light changes. The end comes when the driver runs out of current, or when the extra current, through self-heating, raises the threshold faster than the loop can follow and the laser rolls over ([Section 28.6]({% link chapters/28_lasersonsi.md %}#286thermal-and-reliability)), a feedback that is strongest on SOI (Worked Example 31.6). Power control can also mislead: a loop that reads a monitor photodiode behind the rear facet holds the rear power, and if the two facets age differently, the front power drifts while the loop reports that all is well.

**Life tests.** [Figure 31.3](#fig-31-3) shows a life test, with synthetic data: twelve lasers at each of three junction temperatures, held at constant power for 5000 h, their operating current read periodically. The rise grows roughly as $$\sqrt{t}$$, a straight line of slope 1/2 on log–log axes. Each laser's fit is extrapolated to the +20 % end-of-life line, and its time to failure is plotted on a lognormal probability scale, where a lognormal population falls on a straight line whose middle is $$t_{50}$$ and whose slope gives $$\sigma$$. Real life tests extrapolate such fitted drifts in the same way {% include cite.html keys="fukuda1991,jung2018" %}, and the extrapolation assumes that no new mechanism appears after the test ends.

<figure id="fig-31-3">
  <img src="{{ '/assets/figs/ch27_rel_ageing.svg' | relative_url }}" style="width:640px" alt="(a) Rise of operating current in per cent against ageing time on logarithmic axes from 100 hours to 500,000 hours. Thin lines show twelve lasers at each of 70, 85 and 100 degrees during a shaded 5000 hour test, rising as straight lines of slope one half; dashed lines extend the median laser at each temperature to a horizontal end-of-life line at plus 20 per cent, which they reach at about 27,000, 66,000 and 144,000 hours. (b) Cumulative failures in per cent on a probability scale against extrapolated time to failure on a logarithmic axis: three straight rows of points with fitted lines, the hotter the further left.">
  <figcaption><span class="capnum">Figure 31.3.</span> <strong>A life test under power control (synthetic data).</strong> (a) The rise of the current needed for constant output, for twelve lasers at each of three junction temperatures during a 5000 h test (thin lines, shaded period), drawn from a model with a drift growing as \(\sqrt{t}\), an activation energy of 0.60 eV, a lognormal spread between lasers and 0.12 % of measurement noise. Each laser's record is fitted with \(A\sqrt{t}\) and extrapolated to the end-of-life line at +20 %; the dashed lines and dots are the median laser at each temperature, which reaches it after 27,400 h at 100 °C, 65,900 h at 85 °C and 143,800 h at 70 °C. (b) The 36 extrapolated times to failure on a lognormal probability scale, where a lognormal distribution is a straight line: its 50 % point is \(t_{50}\), and its slope gives σ = 0.55 to 0.65. Drawn by <code>figsrc/ch27_rel.py</code>.</figcaption>
</figure>

## <span class="secnum">31.4</span>Accelerated testing

Wear-out at the use temperature takes decades, so tests make it happen faster, hotter and at higher current. A thermally activated process runs at a rate proportional to $$e^{-E_a/kT}$$, with an **activation energy** $$E_a$$ set by its mechanism, and the time to failure shrinks by the **acceleration factor** AF:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Acceleration factor</div>

$$\mathrm{AF} = \exp\!\left[\frac{E_a}{k}\left(\frac{1}{T_\mathrm{use}} - \frac{1}{T_\mathrm{stress}}\right)\right]\left(\frac{I_\mathrm{stress}}{I_\mathrm{use}}\right)^{n}, \qquad t_\mathrm{use} = \mathrm{AF}\cdot t_\mathrm{stress}$$

</div>

with the temperatures in kelvin at the junction, self-heating included, and $$k = 8.617\times10^{-5}$$ eV/K {% include cite.html keys="nistreliability" %}. The current (or current-density) term, with exponent $$n$$, captures the faster growth of defects at higher injection; facet mechanisms are accelerated by optical power instead. The activation energies of failure mechanisms span roughly 0.3 to 1.5 eV {% include cite.html keys="nistreliability" %}; VCSEL wear-out models have long used about 0.7 eV with a modest current exponent {% include cite.html keys="guenter2013" %}, and 845 nm VCSELs for silicon photonics gave 0.43–0.68 eV {% include cite.html keys="zenari2026" %}. Because $$E_a$$ sits in an exponent, it is both the most important and the least certain number of a reliability estimate ([Figure 31.4](#fig-31-4)a).

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.1 · What does 5000 <span class="nc">h</span> at 85 °C prove?</div>

From an 85 °C stress (358.15 K) to use at 40 °C (313.15 K), $$1/T_\mathrm{use} - 1/T_\mathrm{stress} = 4.01\times10^{-4}$$ K⁻¹. With $$E_a$$ = 0.4, 0.5 and 0.7 eV, $$E_a/k$$ = 4,640, 5,800 and 8,120 K, and the acceleration factors are $$e^{1.86} = 6.4$$, $$e^{2.33} = 10.3$$ and $$e^{3.26} = 26.0$$. A 5000 h test at 85 °C therefore stands for 32,000 h (3.7 years), 51,000 h (5.9 years) or 130,000 h (14.8 years) at 40 °C: the same test proves four times more or less, depending on an activation energy that is rarely known better than this. Running it at 1.5 times the use current as well, with $$n = 2$$, multiplies the acceleration by 2.25 (to 59 for 0.7 eV), if the current exponent is right. Either way, a 5000 h test without failures shows that nothing goes wrong early; the years beyond come only from extrapolating the drift (Worked Example 31.3).

</div>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.2 · An upper bound from zero failures</div>

Suppose 25 lasers run 2000 h at 85 °C and none fails. The best estimate of the failure rate is zero, but the test cannot exclude a small one. For random failures at a rate $$\lambda$$, the upper confidence bound after $$r$$ failures in $$T$$ device-hours (an exposure here, not a temperature) is $$\lambda < \chi^2(\mathrm{CL};\,2r+2)/(2T)$$ {% include cite.html keys="nistreliability" %}; for $$r = 0$$ the chi-square value with two degrees of freedom is simply $$-2\ln(1-\mathrm{CL})$$: 1.833 at 60 % confidence and 4.605 at 90 %.

- Without acceleration, $$T = 25 \times 2000\ \mathrm{h} = 5\times10^4$$ h, and $$\lambda < 1.833/(2\times5\times10^4\ \mathrm{h}) = 1.8\times10^{-5}$$ h⁻¹: 18,300 FIT at 60 % confidence (46,000 FIT at 90 %).
- If the failures are thermally activated with 0.5 eV, each test hour is worth 10.3 hours at 40 °C: $$T = 5.1\times10^5$$ h and $$\lambda <$$ 1,790 FIT (4,490 FIT). With 0.7 eV: 704 FIT (1,770 FIT).
- To demonstrate 100 FIT at 60 % confidence with 5000 h at 85 °C takes $$0.916/(10^{-7}\ \mathrm{h^{-1}} \times 5000\ \mathrm{h} \times \mathrm{AF})$$ = 179 lasers at 0.5 eV, or 71 at 0.7 eV.

A qualification test thus bounds the random failure rate only to hundreds or thousands of FIT. Rates of a few FIT can only come from wear-out models and from the many device-hours of lasers in the field, and they assume that the random failures are accelerated like the wear-out, which a test cannot show.

</div>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.3 · From drift to FIT</div>

In the life test of [Figure 31.3](#fig-31-3), the median laser at 85 °C drifted by 5.25 % in 5000 h. If the drift grows as $$\sqrt{t}$$, it reaches the +20 % limit after $$5000\ \mathrm{h} \times (20/5.25)^2 \approx 72{,}000$$ h. Fitting every laser's whole record instead gives times to failure with a median of 65,900 h and $$\sigma$$ = 0.65 at 85 °C. The medians at 70, 85 and 100 °C fall on one Arrhenius line with $$E_a$$ = 0.61 eV ([Figure 31.4](#fig-31-4)b), which extrapolates to $$t_{50} = 1.064\times10^6$$ h (121 years) at 40 °C, with a pooled $$\sigma$$ = 0.618.

The wear-out failure rate at a given age follows from the lognormal. At 10 years ($$8.77\times10^4$$ h), $$z = \ln(t/t_{50})/\sigma = -4.04$$, so $$F = \Phi(z)$$ = 27 ppm have failed, and

$$h = \frac{\varphi(z)}{\sigma t\,[1 - \Phi(z)]} = \frac{1.15\times10^{-4}}{0.618 \times 8.77\times10^{4}\ \mathrm{h}} = 2.1\times10^{-9}\ \mathrm{h^{-1}} = 2.1\ \mathrm{FIT},$$

with $$\varphi$$ the standard normal density. The rate climbs to 16 FIT at 15 years, 53 FIT at 20 and 113 FIT at 25: wear-out is negligible for a decade and then dominates. The same lasers with their junctions at 70 °C instead of 40 °C would have a median life of 17 years, and 20 % of them would fail within 10 years: the use temperature matters as much as the test.

</div>

<figure id="fig-31-4">
  <img src="{{ '/assets/figs/ch27_rel_arrhenius.svg' | relative_url }}" style="width:640px" alt="(a) Acceleration factor relative to 40 degrees against stress temperature from 40 to 125 degrees, on a logarithmic axis, for activation energies of 0.4, 0.5, 0.7 and 1.0 electronvolts; at 85 degrees the curves reach 6.4, 10.3, 26.0 and 105. (b) Median life on a logarithmic axis against 1000 over temperature, with a top axis in degrees: three points with error bars at 70, 85 and 100 degrees on a straight dashed line, labelled slope Ea = 0.61 eV, extended to a square at 40 degrees labelled 1.1 times 10 to the 6 hours, 121 years.">
  <figcaption><span class="capnum">Figure 31.4.</span> <strong>Temperature acceleration.</strong> (a) The acceleration factor of a stress at temperature \(T\) over use at 40 °C, for activation energies of 0.4 to 1.0 eV: at 85 °C it is 6.4, 10.3, 26.0 and 105 (Worked Example 31.1). (b) Arrhenius plot of the median lives of <a href="#fig-31-3">Figure 31.3</a> (error bars ±σ/√12): \(\ln t_{50}\) is a straight line against \(1/T\) with slope \(E_a/k\). The fit gives 0.61 eV (the synthetic data were drawn with 0.60 eV) and extrapolates to \(t_{50}\) = 1.06 × 10⁶ h, 121 years, at 40 °C. Drawn by <code>figsrc/ch27_rel.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Accelerating the wrong mechanism</div>

Acceleration works only if the stress speeds up the mechanism that limits life in use, and no other. Too hot, or too much current, and a test can trigger failures the field never sees (solder and contacts, thermal roll-over, COD), or hide a mechanism with a lower activation energy that dominates at the use temperature; a life extrapolated with the wrong $$E_a$$ can be wrong by an order of magnitude ([Figure 31.4](#fig-31-4)a). Test at several temperatures and currents, check that the failure modes are the same, and put the junction temperature, not the oven's, into the Arrhenius factor.

</div>

## <span class="secnum">31.5</span>Turning a life test into a lifetime

A life test rarely ends neatly. When the clock stops, some lasers have failed, at known times, and the rest are still running. The survivors are **censored**: all that is known about each is that it outlived the test. There are three ways to use such a test.

- **Fit the failures alone.** This keeps the shortest lives and throws away the longest, so the median comes out too short and the spread too narrow.
- **Extrapolate every laser's drift** to its end of life, as in Worked Example 31.3. This uses every laser, but only for gradual degradation measured long enough to extrapolate.
- **Fit the failures and the survivors together** by maximum likelihood {% include cite.html keys="nistreliability" %}. Each failure at time $$t_i$$ contributes the probability density of failing then; each survivor contributes the probability of lasting beyond the end of the test, $$T$$.

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Log-likelihood of a life test with survivors (lognormal)</div>

$$\ln\mathcal{L}(\mu,\sigma) = \sum_{\text{failures}} \ln\frac{\varphi(z_i)}{\sigma\,t_i} \;+\; \sum_{\text{survivors}} \ln\bigl[1 - \Phi(z_T)\bigr], \qquad z = \frac{\ln t - \mu}{\sigma},\quad \mu = \ln t_{50}$$

</div>

The best $$\mu$$ and $$\sigma$$ maximise it. How sharply it peaks says how well the test pins them down. Lower $$\mu$$ from its best value, re-maximising over $$\sigma$$ at each step, until $$2\,\Delta\ln\mathcal{L}$$ reaches 1.642, the 80 % point of a chi-square with one degree of freedom: that $$\mu$$ is a one-sided 90 % lower bound on $$\ln t_{50}$$, the **profile-likelihood** bound. On lognormal probability paper each failure is plotted at its median rank, $$(i - 0.3)/(n + 0.4)$$, where $$n$$ counts every laser on test, the survivors included. This simple form holds when all the survivors outlast the last failure; lasers taken off test earlier need adjusted ranks {% include cite.html keys="nistreliability" %}.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.4 · A test with survivors</div>

Thirty lasers from the population of Worked Example 31.3 run at a 125 °C junction and 1.5 times the use current for 3000 h. Over use at 40 °C, the temperature accelerates them 124.7 times (0.61 eV) and the current 2.25 times (exponent 2), 280.6 in all, so their true median life at the stress is $$1.064\times10^6/280.6$$ = 3,792 h. Fourteen fail, between 800 and 2,863 h, and sixteen are still running at 3000 h ([Figure 31.5](#fig-31-5)a).

- **Failures alone.** The mean and standard deviation of $$\ln t$$ give $$t_{50}$$ = 1,910 h and $$\sigma$$ = 0.389.
- **With the survivors.** Maximum likelihood gives $$t_{50}$$ = 3,188 h and $$\sigma$$ = 0.610, and a 90 % lower bound on $$t_{50}$$ of 2,704 h.

Moved to 40 °C by the same acceleration, the fit with survivors gives a median life of $$8.95\times10^5$$ h (102 years) and 5.3 FIT of wear-out at 10 years; its lower bound, $$7.59\times10^5$$ h, gives 14 FIT. The population itself has 121 years and 2.1 FIT. The fit to the failures alone is wrong both ways at once. Its median is too short, 61 years, but its spread is so narrow that the early failures look rare: 0.23 FIT at 10 years, nine times fewer than in truth. Neither error can be seen in the failures themselves.

</div>

**How many lasers must a test hold?** Suppose the goal is a **B1 life** of 10 years at 40 °C: at most 1 % of the lasers failed by then. With $$\sigma$$ = 0.618 that needs a median of at least $$87{,}660\ \mathrm{h}\times e^{2.326\times0.618} = 3.69\times10^5$$ h. If the population had exactly that median, each laser would survive $$T$$ hours at an acceleration AF with probability $$1 - F(\mathrm{AF}\cdot T)$$. A test in which all $$n$$ lasers survive rules that population out, with confidence CL, once $$[1 - F(\mathrm{AF}\cdot T)]^n \le 1 - \mathrm{CL}$$. At 85 °C (AF = 17.1 at 0.61 eV), 5000 h stands for 9.8 years, and the test needs 254 lasers at 90 % confidence. A 2000 h test would need 38,570, and a 10,000 h test only 20; with 0.4 eV instead of 0.61, 5000 h needs 58,173 ([Figure 31.5](#fig-31-5)b). A zero-failure test can show a wear-out life only if, multiplied by its acceleration, it reaches the life to be shown. Otherwise the lasers must be made to fail, at a higher stress, and the failures fitted and extrapolated as above. [Lab 19]({% link labs/lab19_lifetest.md %}) does this for a test at three temperatures, and fits the activation energy too.

<figure id="fig-31-5">
  <img src="{{ '/assets/figs/ch30_lifetest.svg' | relative_url }}" style="width:640px" alt="(a) Lognormal probability plot: percentage failed on a probability scale against time to end of life from 300 to 100,000 hours on a logarithmic axis. Fourteen red dots between 800 and 2,900 hours rise from about 2 to 45 per cent. A dashed grey line fitted to the failures alone is steep and lies to the left; a solid line fitted with the survivors by maximum likelihood is shallower and to the right; a dotted teal line, the population the lasers were drawn from, lies a little further right. The region after 3000 hours is shaded, with an arrow and the note 16 still running at 3000 h. (b) Lasers needed for a zero-failure test to show a 10-year B1 life, on a logarithmic axis from 30 to 300,000, against test time with no failure from 1000 to 20,000 hours: three steeply falling curves for 85 degrees and sigma 0.5, 0.618 and 1, crossing at about 254 lasers at 5000 hours, and a dashed curve for 0.4 electronvolts far above them.">
  <figcaption><span class="capnum">Figure 31.5.</span> <strong>A life test with survivors.</strong> (a) The test of Worked Example 31.4 on lognormal probability paper: 14 of 30 lasers fail within 3000 h at a 125 °C junction and 1.5 times the use current, and 16 are still running. Each failure sits at its median rank among all 30 lasers. The fit to the failures alone (dashed) is too steep and too far left; the maximum-likelihood fit that counts the survivors (solid) lies close to the population the lasers were drawn from (dotted). (b) A test plan: lasers needed, with no failure allowed, to show at 90 % confidence that no more than 1 % fail within 10 years at 40 °C, against the length of a test at 85 °C. The curves collapse once the test, times its acceleration of 17.1, covers the ten years: 254 lasers for 5000 h at σ = 0.618, 20 for 10,000 h. An activation energy of 0.4 eV instead of 0.61 eV cuts the acceleration to 6.4 and moves every number up by orders of magnitude. Synthetic data; drawn by <code>figsrc/ch30_lifetest.py</code>.</figcaption>
</figure>

{% include demos/lifetest.html %}

## <span class="secnum">31.6</span>Qualification

Before a laser goes into telecommunications equipment, its supplier qualifies it, usually against Telcordia's GR-468-CORE, the generic reliability-assurance requirements for optoelectronic devices in such equipment {% include cite.html keys="gr468" %}. It distinguishes operating environments, from temperature-controlled central offices to uncontrolled outdoor cabinets, and qualification programmes based on it combine mechanical tests (shock, vibration), environmental tests (temperature cycling, hot and cold storage, damp heat), an ESD threshold, and the accelerated ageing of operating devices. Public descriptions give the flavour: accelerated ageing at +70 to +85 °C for 2000 to 5000 h; temperature cycling between −40 °C and +70 or +85 °C, 100 cycles for central-office and 500 for remote-terminal equipment; and samples such as 25 laser modules aged at +85 °C for 2000 h with no failure allowed {% include cite.html keys="ewing2001" %}, the case of Worked Example 31.2; Section 31.5 shows how long such a test must run to say anything about wear-out. Damp heat is commonly 85 °C and 85 % relative humidity; for non-hermetic parts, VCSEL arrays and lasers on silicon among them, it must also be run under bias to reveal moisture-driven failures {% include cite.html keys="xie2003" %}. Passing shows that a design has no early-life or early wear-out problem; the failure rate quoted to customers comes from extrapolated wear-out (Worked Example 31.3) and from field returns. Bonded and grown lasers on silicon face the same tests, at the highest temperature they will see.

## <span class="secnum">31.7</span>Failure analysis

A failure is the most valuable result a test produces, if its cause is found. **Failure analysis** asks what ended a laser's life: the wear-out that the life model assumes, a weak laser that should have been screened out, the package, or handling. The answer decides what the failure means. An infant failure calls for a better screen. A new wear-out mechanism invalidates the extrapolation (the pitfall at the end of Section 31.4). Package and handling failures send the problem to assembly. Failure analysis is also how an activation energy earns trust: it may be fitted only to failures that share one mechanism at every stress {% include cite.html keys="fukuda1991,ueda1996" %}.

**Electrical signatures first.** A laser's L–I–V curves, measured before and after, already sort most failures ([Figure 31.6](#fig-31-6)a and b, [Table 31.1](#tab-31-1)).

- **More non-radiative centres** in the active region raise the threshold and leave the slope efficiency alone: the L–I curve shifts to the right. Below turn-on, most of the diode's current is recombination through defects, with an ideality factor near 2, and that current grows.
- **More optical loss** raises the threshold and lowers the slope. The loss may come from an absorbing facet or coating, absorbing defects, or a diffusing dopant. If the front facet is to blame, the front power falls more than the rear, which a rear monitor photodiode shows.
- **A shunt**, a path around the junction left by an ESD pulse, a crack or a breakdown spot, steals a fixed current once the junction voltage clamps. The L–I curve again shifts to the right with an unchanged slope, exactly like the active region's, but below turn-on the shunt gives itself away: the current rises in proportion to the voltage, an ohmic leak, thousands of times the diode's own current.
- **A worse die attach or contact** raises the thermal or the series resistance. At low current the threshold barely moves, but the laser heats faster and rolls over early, and its wavelength shifts further per milliwatt dissipated; the wavelength method of [Section 30.2]({% link chapters/30_thermal.md %}#302lumped-models-and-measuring-zth) measures the rise in $$Z_\mathrm{th}$$ directly. A higher series resistance also bends the I–V curve at high current.
- **Sudden failures** leave no curve at all. A laser that no longer lases, with its junction shorted or open, has met COD, a large ESD pulse or a broken bond.
- **And if re-aligning the fibre brings the power back**, the laser is innocent: the package moved (Section 31.9).

**Then look, from the outside in.** Imaging comes next, ordered so that no step destroys what a later one needs ([Figure 31.6](#fig-31-6)c). A microscope shows the facets: a dark, melted crater at the output is COD. Near-field and electroluminescence images show where the laser still emits. An InP substrate is transparent at the laser's wavelength, so the stripe can be imaged through it, or through a window in the contact. The dark lines of Section 31.1, the uniform dimming of gradual degradation and the dark spot of a damaged facet each look different {% include cite.html keys="petroff1973,ueda1996" %}. An infrared camera or an emission microscope finds the hot spot of a shunt. X-rays find voids in the die attach and broken bonds; acoustic microscopy finds delamination. Only then is the laser opened. The substrate is thinned or removed for plan-view electroluminescence and cathodoluminescence, and the junction is mapped by the current it collects under an electron beam (EBIC). Last, a focused ion beam cuts a slice through the defect, and an electron microscope shows it directly: the dislocation loops, the oxidised facet, the void {% include cite.html keys="ueda1996" %}.

**Table 31.1. Reading the signs of a failed laser.** What changed, what it points to, and how to confirm it.
{: .tabcaption #tab-31-1 }

| What changed | What it points to | How to confirm |
|:--|:--|:--|
| Threshold up, slope unchanged; more current below turn-on, ideality near 2 | Non-radiative centres in the active region: gradual degradation, or dark lines | Plan-view electroluminescence or cathodoluminescence: uniform dimming or dark lines; electron microscopy |
| Threshold up, slope down; front power falls more than rear | Facet or coating degradation, facet oxidation, absorbing defects | Facet microscopy; front-to-rear power ratio; emission near the facet |
| Threshold up, slope unchanged; current proportional to voltage below turn-on | A shunt: ESD damage, a breakdown spot, a crack | Low-bias I–V in both directions; emission microscopy or infrared imaging finds the spot |
| Early roll-over; larger wavelength shift per milliwatt; voltage up at high current | Die attach or contact: thermal or series resistance up | $$Z_\mathrm{th}$$ by the wavelength method; X-ray and acoustic microscopy for voids and delamination |
| No lasing; junction shorted or open; crater at the facet | Sudden failure: COD, a large ESD pulse, a broken bond | Facet microscopy; I–V; X-ray of the bonds |
| Power back after re-aligning the fibre | The package moved, not the laser | Re-peak the alignment; on-chip tap photodiodes before and after the coupler |

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.5 · Which failure is it?</div>

Three lasers of the type of [Figure 28.6]({% link chapters/28_lasersonsi.md %}#fig-28-6) (20 mA threshold at the heat sink, 0.262 W/A, 80 K/W, so 21 mA with self-heating) came back from a test with the curves of [Figure 31.6](#fig-31-6).

- **Laser A.** Its threshold has risen to 28 mA and its slope is unchanged. At 0.3 V forward it now draws 1.9 mA, against 3.6 nA before, and the current is proportional to the voltage: a resistance of 0.3 V / 1.92 mA = 156 Ω. At the clamped junction voltage of 0.9 V it takes 5.8 mA, most of the 7 mA rise in threshold; the extra heat accounts for the rest. It is a shunt: suspect ESD, and find the spot with an emission microscope.
- **Laser B.** The same threshold, 28 mA, and the same slope. But at 0.3 V it draws only 99 nA, 28 times more than before, still growing exponentially with voltage with an ideality factor near 2. Its active region holds more non-radiative centres: gradual degradation, or dark lines if electroluminescence shows them.
- **Laser C.** Its threshold is 23 mA, but its output peaks at 17 mW at 128 mA instead of reaching 44 mW at 200 mA, and its wavelength now shifts 2.5 times further per milliwatt dissipated. The heat path has failed: X-ray the die attach for voids.

The L–I curves alone cannot tell A from B. The low-bias I–V can, in seconds, without opening anything.

</div>

<figure id="fig-31-6">
  <img src="{{ '/assets/figs/ch30_fa.svg' | relative_url }}" style="width:680px" alt="(a) Output power from 0 to 50 milliwatts against drive current from 0 to 200 milliamps for five lasers: as new, straight from 21 milliamps to 44 milliwatts; active region and shunt, both shifted to a 28 milliamp threshold with the same slope and almost on top of each other; facet or absorption, a 26 milliamp threshold and a lower slope, 34 milliwatts at 200 milliamps; die attach or contact, dashed, rising to a peak of 17 milliwatts at 128 milliamps and falling to zero by about 180 milliamps. (b) Current on a logarithmic axis from 0.1 nanoamps to 0.3 amps against forward voltage from 0 to 1.4 volts, with the region below turn-on shaded: the shunt's current rises steeply to about a milliamp by 0.3 volts and is far above the others; the active-region curve is about 30 times above the as-new curve below turn-on; at high current the die-attach or contact curve bends over below the rest. (c) Four boxes stacked downwards with arrows: 1 record and measure; 2 look without opening; 3 open it; 4 cut it; a red arrow down the left side reads each step can destroy the evidence for the next.">
  <figcaption><span class="capnum">Figure 31.6.</span> <strong>Diagnosing a failed laser.</strong> (a) Self-consistent L–I curves of the laser of Figure 28.6 (80 K/W) as new and with four kinds of damage: active-region degradation (threshold × 1.3), a 150 Ω shunt, more loss (threshold × 1.2, slope × 0.8), and a worse die attach or contact (thermal and series resistance × 2.5). The active region and the shunt are almost indistinguishable here. (b) Their forward I–V curves on a logarithmic scale, from a two-diode model with a shunt and a series resistance. Below turn-on (shaded) the shunt draws an ohmic current far above the diode's, while the degraded active region raises the recombination current with an ideality factor of 2; the contact bends the curve at high current; facet damage leaves the I–V unchanged. (c) The order of an analysis, from non-destructive to destructive. Damage sizes and diode parameters illustrative. Drawn by <code>figsrc/ch30_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Destroying the evidence</div>

A failed laser is often the only one, so measure everything that cannot change it first. Testing it again at high current can burn out a weak shunt or grow a dark line. Cleaning a facet removes the contamination you were looking for. Opening a package can crack a die or move a fibre. Record, then image, then open, then cut.

</div>

## <span class="secnum">31.8</span>Heat and life on silicon

[Section 28.6]({% link chapters/28_lasersonsi.md %}#286thermal-and-reliability) showed that the BOX makes a laser on SOI run hotter. That shortens its life twice over.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.6 · What does 80 K/W cost in life?</div>

Take the laser of Worked Example 28.1 ([Section 28.6]({% link chapters/28_lasersonsi.md %}#286thermal-and-reliability)) and [Figure 28.6]({% link chapters/28_lasersonsi.md %}#fig-28-6) on a 70 °C heat sink (its 20 mA threshold now taken at that heat-sink temperature), held at 20 mW by power control, and compare three thermal impedances: 80 K/W on SOI, 40 K/W with a thermal shunt, and an illustrative 20 K/W for the same laser on its own InP substrate.

- **Hotter.** The laser needs 100.0, 98.0 and 97.1 mA, dissipates 130, 126 and 124 mW, and runs 10.4, 5.0 and 2.5 K above the heat sink: at 80.4, 75.0 and 72.5 °C. Between 80.4 and 72.5 °C, the Arrhenius factor with 0.5 eV (0.7 eV) shortens the life of the SOI laser to 0.69 (0.59) of the InP laser's.
- **Less margin.** Under power control, ageing raises the threshold, the loop raises the current, and the extra current heats the laser and raises the threshold further. Solving the self-heating equations of [Section 28.6]({% link chapters/28_lasersonsi.md %}#286thermal-and-reliability) with the threshold raised to $$(1+\delta)I_\mathrm{th,0}$$ shows that the operating current reaches +20 % when the threshold has risen by $$\delta$$ = 90.4 % at 20 K/W, but already at 73.5 % at 80 K/W. If the threshold rises as $$\sqrt{t}$$, the time to get there scales as $$\delta^2$$: $$(73.5/90.4)^2 = 0.66$$.
- **Together**, the SOI laser lives 0.45 (0.39) times as long as the one on InP. A thermal shunt recovers much of the loss: at 40 K/W the factor is 0.78 (0.74).

</div>

The same holds for VCSELs bonded or printed on silicon, whose small footprint already gives them a high thermal impedance: larger apertures, with lower thermal impedance, push the onset of fast degradation to higher currents {% include cite.html keys="zenari2026" %}.

The thermal impedances in this example are illustrative. [Chapter 30]({% link chapters/30_thermal.md %}) computes them for real stacks, and finds that the layers under the laser matter more than anything else. In its 2D model the laser of Table 28.1 has 390 K/W on a narrow silicon strip, 170 K/W with the silicon layer left under it, 88 K/W with copper shunts through the BOX, and 69 K/W on its own InP substrate ([Section 30.4]({% link chapters/30_thermal.md %}#304the-heat-equation-in-the-laser)). Section 31.11 turns those numbers into failure rates.

## <span class="secnum">31.9</span>Package and assembly reliability

A laser that never wears out can still go dark. Its die attach can crack, its fibre can drift and its contacts can corrode. These failures belong to the package, and most of them are the thermal stresses of [Section 30.6]({% link chapters/30_thermal.md %}#306stress-from-heat) repeated. Every time a module powers up or its surroundings warm, each joint is strained by $$(\alpha_1 - \alpha_2)\Delta T$$, and the cycles add up.

**Fatigue under temperature cycling.** A metal strained beyond its elastic limit in every cycle fails after a number of cycles that falls as a power of the plastic strain range, the **Coffin–Manson** law $$N_f \propto \Delta\varepsilon_p^{-c}$$, with $$c \approx 2$$ for many metals {% include cite.html keys="coffin1954,manson1953" %}. The strain follows the temperature swing, so a joint's life in cycles falls as a power of $$\Delta T$$. Solders also creep, because room temperature is a large fraction of their melting point in kelvin: 0.65 for tin–lead, 0.54 for gold–tin. Their damage therefore depends on how long each cycle stays hot as well. Norris and Landzberg fitted flip-chip tin–lead joints with an acceleration factor that has become the template for solder fatigue {% include cite.html keys="norris1969" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Temperature-cycling acceleration (Norris–Landzberg)</div>

$$\frac{N_\mathrm{use}}{N_\mathrm{test}} = \left(\frac{\Delta T_\mathrm{test}}{\Delta T_\mathrm{use}}\right)^{n}\left(\frac{f_\mathrm{use}}{f_\mathrm{test}}\right)^{m}\exp\!\left[\frac{E_a}{k}\left(\frac{1}{T_\mathrm{max,use}} - \frac{1}{T_\mathrm{max,test}}\right)\right]$$

</div>

with $$f$$ the cycling frequency and $$T_\mathrm{max}$$ the peak temperature. Their joints gave $$n \approx 1.9$$, $$m \approx 1/3$$ and $$E_a/k \approx 1414$$ K. Lead-free solders and the gold–tin under most lasers have constants of their own, measured in the same way.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.7 · What do 500 temperature cycles prove?</div>

A qualification runs 500 cycles from −40 to +85 °C ([Section 31.6](#316qualification)), one an hour. In a data centre the module sees one 20 K swing a day, peaking at 60 °C. With the constants above, the swing contributes $$(125/20)^{1.9} = 32.5$$. The frequency contributes $$(1/24)^{1/3} = 0.35$$: slower cycles dwell longer and creep more, so each does more damage. The peak temperature contributes $$\exp[1414\,(1/333.15 - 1/358.15)] = 1.34$$. Each test cycle therefore stands for 15.2 field cycles, and 500 cycles for 7,600 days, 21 years, if no joint fails and the joints follow these constants. For an uncooled module outdoors that swings by 50 K a day up to 85 °C, the factor is only 2.0, and the same test proves 2.7 years ([Figure 31.7](#fig-31-7)a). A test proves a life only for a stated use.

</div>

**Creep and drift.** Creep relaxes stress, which is good: the bow of Section 30.6 shrinks with time. But it also lets parts move slowly, so an alignment held by a tall or soft joint wanders. Gold–tin is harder than tin-based solders and creeps less, one reason it holds lasers. Fibres in metal ferrules are often laser-welded rather than glued.

**Epoxies.** Adhesives are cheap and quick, and bring four problems. Below their **glass transition** temperature $$T_g$$ they expand by tens of ppm/K; above it, several times more, while their stiffness collapses, so $$T_g$$ must lie above the hottest operating and test temperature. They absorb water, which swells them and lowers $$T_g$$. They shrink as they cure ([Section 18.3]({% link chapters/18_fiberarrays.md %}#183attaching-fibres)). And inside a hermetic package they can outgas and contaminate facets. These are the drift terms of the budget in [Worked Example 30.3]({% link chapters/30_thermal.md %}#307stop-analysis).

**Damp heat.** Moisture corrodes metallisations and, under bias, drives ions between conductors. Hermetic packages keep it out; non-hermetic ones, which include most VCSEL arrays and lasers on silicon, rely on their dielectric layers to resist it, and must be tested under bias {% include cite.html keys="xie2003" %}. The standard test, 85 °C and 85 % relative humidity, is accelerated by both. **Peck's model**, fitted to epoxy-packaged integrated circuits, is the usual way to relate it to use {% include cite.html keys="peck1986" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Humidity acceleration (Peck)</div>

$$\mathrm{AF} = \left(\frac{\mathrm{RH}_\mathrm{test}}{\mathrm{RH}_\mathrm{use}}\right)^{n}\exp\!\left[\frac{E_a}{k}\left(\frac{1}{T_\mathrm{use}} - \frac{1}{T_\mathrm{test}}\right)\right], \qquad n = 2.7,\ E_a = 0.79\ \mathrm{eV}$$

</div>

From 85 °C and 85 % to 30 °C and 60 %, the humidity term is $$(85/60)^{2.7} = 2.56$$ and the temperature term 104, so AF = 266, and 1000 h of damp heat stands for 30 years. At 40 °C it stands for only 11.6 years ([Figure 31.7](#fig-31-7)b).

**Alignment and power control.** A joint that drifts costs coupling. If the monitor photodiode sits before the joint, the power-control loop of Section 31.3 sees nothing and the module's output falls. If it sits after the joint, the loop raises the drive current, and the laser runs hotter and ages faster. Either way the package's drift and the laser's ageing draw on one margin, and they belong in one budget.

<figure id="fig-31-7">
  <img src="{{ '/assets/figs/ch30_package.svg' | relative_url }}" style="width:600px" alt="Left: field cycles represented by one test cycle from minus 40 to 85 degrees Celsius at one cycle per hour, against the daily field swing from 10 to 100 kelvin, on a logarithmic axis, for field peaks of 60 and 85 degrees; 15.2 at a 20 kelvin swing peaking at 60 degrees, 2.0 at a 50 kelvin swing peaking at 85. Middle: acceleration factor of 85 degrees and 85 percent relative humidity against use temperature from 20 to 60 degrees for 30, 60 and 90 percent relative humidity in use, falling with temperature; 266 at 30 degrees and 60 percent. Right: failure rate of a four-laser module on a logarithmic axis against years in service, from 0 to 15, at a 40 degree case temperature, for lasers on four stacks: silicon strip at 91 degrees rises within a year to about 110,000 FIT; silicon slab at 62 degrees rises after about 2 years to 1,500 FIT at 5 years; slab with copper shunts at 51 degrees and InP substrate at 49 degrees stay near the 110 FIT floor without wear-out until about 5 years and then climb.">
  <figcaption><span class="capnum">Figure 31.7.</span> <strong>Package acceleration and a transceiver's budget.</strong> (a) Temperature cycling: field cycles represented by one cycle from −40 to +85 °C at one an hour, for daily field swings, from the Norris–Landzberg model with the constants of the original tin–lead flip-chip fits (Worked Example 31.7, dots). (b) Damp heat: the acceleration of 85 °C and 85 % RH over use conditions, from Peck's model (n = 2.7, \(E_a\) = 0.79 eV). (c) Failure rate of a four-laser module at a 40 °C case temperature against years in service: four lasers with the wear-out of Worked Example 31.3, each at the junction temperature of its stack in Chapter 30 (legend), plus 10 FIT of random failures per laser and an illustrative 70 FIT for the rest of the module (dashed floor). Drawn by <code>figsrc/ch30_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">31.10</span>Reliability of the rest of the PIC

A transceiver's PIC holds far more than its lasers: tens of heaters, hundreds of metal lines and vias, photodiodes, modulators, perhaps SOAs, centimetres of waveguide and the fibre attach, all under one lid. Most of these parts are far more robust than a laser, but there are many of them, and their failure rates add like the lasers' (Section 31.11). Their wear-out mechanisms are mostly those of microelectronics ([Table 31.2](#tab-31-2)).

**Metal lines and vias: electromigration.** A current through a metal line pushes its atoms along with the electrons, an "electron wind". Where the flow of atoms diverges, at a via, a grain boundary or the end of a line, they pile up into hillocks at one end and leave voids at the other, until the line opens or shorts to its neighbour. Black's equation gives the median life {% include cite.html keys="black1969" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Electromigration life (Black)</div>

$$\mathrm{MTTF} = A\,J^{-n}\exp\!\left(\frac{E_a}{kT}\right), \qquad n \approx 2$$

</div>

with $$J$$ the current density, $$T$$ the temperature of the line, and $$A$$, $$n$$ and $$E_a$$ set by the metal and its structure. Foundries turn it into a design rule: a largest current per unit width, at a reference temperature, for each metal level and via. At constant life, the allowed current density falls as $$\exp(-E_a/2kT)$$, so a rule written for 105 °C is too generous for a hotter line. Gradients make things worse: a line that runs from cold into hot, or from wide into narrow, loses atoms faster than it gains them {% include cite.html keys="black1969" %}.

**Heaters.** A thermo-optic heater ([Chapter 19]({% link chapters/19_thermal.md %})) is a resistor that runs hot by design, and it heats its own leads. Refractory films such as TiN and tungsten resist electromigration far better than the aluminium or copper that feeds them. A heater's film can still drift, as it oxidises or its grains grow, and the phase it gives for a given power drifts with it. Its contacts concentrate both the current and the heat. A control loop that locks each phase shifter to its target absorbs slow drift; running the heater cooler slows it.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.8 · Sizing a heater's leads</div>

The TiN heater of [Table 19.1]({% link chapters/19_thermal.md %}) needs 26 mW for a π shift without trenches. Take it 100 µm long, 2 µm wide and 120 nm thick, with an illustrative resistivity of 75 µΩ·cm: $$R$$ = 312.5 Ω, so it draws $$I = \sqrt{P/R}$$ = 9.12 mA at π and 12.9 mA at 2π. The TiN itself then carries 3.8 MA/cm², which a refractory film tolerates. Its metal-1 leads are 0.6 µm thick. Suppose the foundry's rule allows 1 MA/cm² at 105 °C; the value is illustrative, and the real one is in the PDK's design manual. With $$n = 2$$ and an illustrative 0.7 eV, a lead's life relative to the rule is $$(J_\mathrm{rule}/J)^2\exp[(E_a/k)(1/T - 1/T_\mathrm{rule})]$$. Where a lead meets the heater it is at least as hot as the waveguide, which a π shift raises by $$\lambda/(2L\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T)$$ = 41 K for a 100 µm heater ($$\lambda$$ is the wavelength again here, not a failure rate). In a module whose chip runs at 70 °C, that end of the lead is at 111 °C.

- **A 1 µm lead at π** carries 1.52 MA/cm² and lives 0.31 times as long as the rule allows: it fails the rule.
- **A 2 µm lead at π** carries 0.76 MA/cm² and lives 1.24 times as long: it passes.
- **The same 2 µm lead at 2π** carries 1.07 MA/cm² at 152 °C, and its life falls to 0.08 of the rule's, twelve times short. It must be 7 µm wide at the hot end; otherwise the heater must be driven less hard, or the lead's hot end kept short and well heat-sunk.

The current grows only as the square root of the power, but the temperature grows in proportion to it, and the temperature sits in an exponent. A lead sized for a heater's usual setting can fail at the end of its tuning range in a hot module ([Figure 31.8](#fig-31-8)).

</div>

**Photodiodes and modulators.** A germanium photodiode under reverse bias carries little current, and it is usually judged by its dark current at the highest operating temperature, measured before and after ageing under bias. The dark current itself rises steeply with temperature ([Section 22.4]({% link chapters/22_pd.md %}#224dark-current-and-noise)), so a part that passes at 25 °C may not at 85 °C. A photodiode that sees high optical power, as a monitor or a receiver near a strong laser, heats with its photocurrent like the EML of Section 31.1. A depletion-mode PN modulator also runs reverse-biased and hardly wears; injection modulators carry forward current and heat like resistors. Small, fast junctions store little charge, which makes them sensitive to ESD, and protection diodes add capacitance that costs bandwidth: one more trade-off.

**Amplifiers, waveguides and optical joints.** An SOA is a laser without feedback, and ages like one (Sections 31.1 to 31.4), at a higher current and optical power. Waveguides do not wear out in use. At high power, silicon absorbs by two-photon and free-carrier absorption ([Section 7.6]({% link chapters/07_loss.md %}#76nonlinear-effects)), which heats it, reversibly; in a non-hermetic package, oxide and nitride films can take up moisture and shift slightly in index. Where a high-power beam crosses an adhesive, such as an index-matching epoxy at a fibre attach, the adhesive can darken or burn over time. That risk grows with the power of the external laser sources of co-packaged optics ([Section 42.6]({% link chapters/42_links.md %}#426co-packaged-optics)). Keep adhesives out of the beam, or qualify them at the power and wavelength they will carry.

**Table 31.2. The rest of the PIC: what wears out, what speeds it up, and how designs defend against it.**
{: .tabcaption #tab-31-2 }

| Part | What wears out | What speeds it up | Design defence |
|:--|:--|:--|:--|
| Metal lines and vias | Electromigration: voids and hillocks, then opens and shorts | Current density, temperature, and gradients of both | Keep current density below the PDK rule at the hottest point; wide leads, several vias |
| Heaters (TiN, W, doped Si) | Resistance drift, damage at contacts, electromigration in the leads | Heater temperature, current crowding, power cycling | Run cooler; closed-loop control; size leads for the hot end |
| Germanium photodiodes | Dark current growth; ESD | Reverse bias, temperature, photocurrent heating | Passivation; limits on bias and power; ESD protection |
| PN modulators | Little wear in reverse bias; ESD, over-voltage | Voltage spikes | ESD protection at the pads; drive within rating |
| SOAs | As lasers: defects, facets | Current, temperature, optical power | As lasers (Sections 31.1–31.4) |
| Waveguides | No wear in use; reversible heating at high power; moisture in non-hermetic films | Optical power, humidity | Silicon nitride for high power; passivation; damp heat with the light on |
| Adhesives in the beam | Darkening, burning, delamination | Optical intensity, temperature, humidity | Keep adhesives out of the beam; qualify at full power |

<figure id="fig-31-8">
  <img src="{{ '/assets/figs/ch30_pic.svg' | relative_url }}" style="width:640px" alt="(a) Life relative to the design rule on a logarithmic axis from 0.01 to 300 against current density in the lead from 0.1 to 5 megaamps per square centimetre, also logarithmic: four parallel falling straight lines for 70, 105 (the rule), 111 and 152 degrees, the hotter the lower, and a dotted line at 1. Point A, a 1 micrometre lead at a pi shift, lies at 1.52 megaamps and 0.31; point B, a 2 micrometre lead at pi, at 0.76 and 1.24, above the line; point C, the 2 micrometre lead at 2 pi, at 1.07 and 0.08 on the 152 degree line. (b) Current density from 0 to 2.6 megaamps per square centimetre against heater drive from 0 to a 2 pi phase shift: a red curve, the density allowed at the lead's hot end, falls from above the top of the axis to about 0.3 at 2 pi, with the region above it shaded; rising curves for 1, 2, 4 and 7 micrometre leads cross it at about 0.7 pi, 1.1 pi, 1.6 pi and 2 pi.">
  <figcaption><span class="capnum">Figure 31.8.</span> <strong>Electromigration in a heater's leads.</strong> (a) Black's equation, with a current exponent of 2 and 0.7 eV, normalised to an illustrative design rule of 1 MA/cm² at 105 °C, at four temperatures; the points are the leads of Worked Example 31.8. (b) The current density in 0.6 µm-thick metal-1 leads of four widths against the heater's drive, for the TiN heater of Table 19.1 on a chip at 70 °C. The red curve is the density that gives the rule's life at the lead's hot end, which warms with the drive (41 K per π). Each lead is safe only to the left of its crossing: a 2 µm lead to about 1.1π, and only a 7 µm lead reaches 2π. Rule, activation energy, resistivity and heater length illustrative. Drawn by <code>figsrc/ch30_figs.py</code>.</figcaption>
</figure>

## <span class="secnum">31.11</span>A reliability budget for a transceiver

A transceiver fails when any part it needs fails. For such a **series system** the failure rates add:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Failure rate of a series system</div>

$$h_\mathrm{module}(t) = \sum_i N_i\,h_i(t)$$

</div>

for $$N_i$$ parts of each kind, with constant rates for random failures and, for wear-out, the lognormal rate of Section 31.2 at the age of interest. The lasers' share depends on their junction temperature, which is where [Chapter 30]({% link chapters/30_thermal.md %}) comes in: the case temperature plus the laser's self-heating, set by its thermal impedance.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 31.9 · Four lasers on four stacks</div>

A four-channel transmitter uses four lasers with the wear-out of Worked Example 31.3 ($$E_a$$ = 0.61 eV, $$t_{50} = 1.064\times10^6$$ h at 40 °C, σ = 0.618), each dissipating 130 mW, in a module whose case runs at 40 °C. Chapter 30's heat model puts their junctions at 49.0 °C on InP, 51.4 °C on a silicon slab with copper shunts, 62.1 °C on the slab without shunts and 90.8 °C on the plain strip of Table 28.1 ([Table 30.1]({% link chapters/30_thermal.md %}#tab-30-1)). After five years in service, each laser's wear-out rate is then 2.8, 8.0, 336 and 28,000 FIT.

Add 10 FIT of random failures per laser (as in [Figure 31.2](#fig-31-2)) and, as an illustrative assumption, 50 FIT for the electronics and 20 FIT for the joints and the fibre attach. The module rates at five years are then 121 FIT on InP, 142 FIT with shunts and 1,454 FIT on the bare slab. In a fleet of 100,000 modules that is 106, 124 and 1,270 failures a year. On the plain strip the median laser wears out in 5.2 years, so the module is not viable. Because wear-out rates climb with age, at ten years the shunted module reaches 773 FIT and the slab module 8,350 FIT ([Figure 31.7](#fig-31-7)c).

The heat path, not the laser chip, decides this budget. The same lasers cost ten times more failures on a slab without shunts, while shunts bring a laser on silicon within 20 % of one on InP. A spare laser per channel, switched in when the first fails, lowers the rate further, provided the switch itself is reliable. The rest of the PIC (Section 31.10) enters the same sum: kept within its design rules it adds little, but a lead that is overdriven on every heater can outweigh the lasers.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

The lasers live as long as their junctions stay cool, and the heat path sets the junction temperature. With the wear-out of Worked Example 31.3, a median life of 121 years at 40 °C, the lasers of a module whose case runs at 40 °C reach 49.0 °C on InP, 51.4 °C on a slab with copper shunts, 62.1 °C on the bare slab and 90.8 °C on the plain strip: median lives of 65, 55, 27 and 5.2 years, and 1 % of them worn out after 15, 13, 6.5 and 1.2 years. A ten-year B1 life needs the junction below 55 °C, a rise of at most 15 K, or about 118 K/W at 130 mW: shunts pass, the bare slab does not. Under power control a hotter laser also has less margin before its current runs away, which is why 80 K/W instead of 20 K/W costs more than half the life (Worked Example 31.6). Tests cannot settle this alone: 5000 h at 85 °C stands for 3.7 to 14.8 years, depending on an activation energy rarely known better than that, and a zero-failure demonstration of a ten-year B1 life takes 254 lasers.

The decision for the reference link's four flip-chipped DFB lasers: put each on a thermal shunt through the BOX, as [Chapter 28]({% link chapters/28_lasersonsi.md %}) chose, so that its junction runs within about 11 K of the case, like the shunted stack of Chapter 30; the module then sits near 142 FIT at five years, close to the 121 FIT of lasers on InP. Qualify them with a test that makes lasers fail at two or three temperatures, fit the failures together with the survivors (Section 31.5), and size every heater lead for the hot end of its tuning range (Worked Example 31.8).

</div>


## Reading

{% include reflist.html keys="fukuda1991,ueda1996,kimerling1978,buffolo2021,petroff1973,tomm2011,js001,zhang2023esd,coenen2023,coldren,coppeta2023,hawkins2002,guenter2013,xie2003,srinivasan2013,jones2019,jung2018,norman2019,liu2015qd,selvidge2019,mukherjee2020,selvidge2020,shang2021,nistreliability,zenari2026,gr468,ewing2001,coffin1954,manson1953,norris1969,peck1986,black1969" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Lasers fail gradually (non-radiative defects multiply, the threshold rises), rapidly (dark-line defects in GaAs-based layers) or suddenly (catastrophic optical damage at facets, ESD). VCSELs add oxide-tip stress, humidity and ESD sensitivity; EMLs add photocurrent heating in the modulator.
- Failure rates are counted in FIT (failures per 10⁹ device-hours) and trace a bathtub: infant mortality, screened by burn-in; random failures; lognormal wear-out. An MTTF is not a life: 100 FIT is 1,141 years, yet 88 failures a year among 10⁵ lasers.
- Arrhenius acceleration from 85 °C to 40 °C is 6.4, 10.3 and 26.0 for 0.4, 0.5 and 0.7 eV, so a 5000 h test stands for 3.7 to 14.8 years; zero failures in 25 lasers × 2000 h bounds the random rate only to 700–1,800 FIT (60 % confidence).
- Under power control ageing shows as a rising current; extrapolating it to an end-of-life limit gives a lognormal life and its FIT rate year by year (2.1 FIT at 10 years, 53 FIT at 20 years in the example).
- Quantum dots tolerate threading dislocations far better than quantum wells (some 8,200 dots per dislocation at 7.3 × 10⁶ cm⁻²); misfit dislocations near the dots now limit their life. Bonded lasers have no III–V facet, but the BOX's heat costs life: 80 K/W instead of 20 K/W more than halves it in the example.
- A life test ends with failures and survivors. Fit them together by maximum likelihood: fitting the failures alone makes the median too short and the spread too narrow (61 years and 0.23 FIT at 10 years against a true 121 years and 2.1 FIT in the example). A zero-failure test shows a wear-out life only if, times its acceleration, it reaches that life: 254 lasers for 5000 h at 85 °C for a 10-year B1 life, but 38,570 for 2000 h.
- Failure analysis decides what a failure means. The L–I–V curves sort most failures (a shunt and active-region degradation look alike in L–I, but not in the low-bias I–V); imaging then goes from the outside in, non-destructive first: facets, electroluminescence, X-ray and acoustic microscopy, then opening, then focused-ion-beam cross-sections.
- Package failures are thermal stress repeated: solder fatigue follows Coffin–Manson and Norris–Landzberg (500 cycles from −40 to +85 °C stand for 21 years of daily 20 K swings, but only 2.7 years of 50 K swings), creep moves tall or soft joints, epoxies swell and soften above their glass transition, and damp heat is accelerated by humidity and temperature (Peck: 1000 h at 85 °C and 85 % stand for 30 years at 30 °C and 60 %).
- The rest of the PIC wears out by the mechanisms of microelectronics: electromigration in metal lines and vias (Black: life ∝ J⁻² exp(E_a/kT)), heater drift, photodiode dark current, ESD. Heaters heat their own leads: a 2 µm lead that meets the rule at a π shift is twelve times short of it at 2π in a hot module.
- A transceiver's failure rates add. With Chapter 30's junction temperatures, a four-laser module at a 40 °C case has 142 FIT at five years with shunted lasers on silicon, 121 FIT with lasers on InP, and 1,454 FIT on a slab without shunts: the heat path decides the budget.

</div>

## Check yourself

{% include quiz.html %}
