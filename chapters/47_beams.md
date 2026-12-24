---
title: "47. Beam Steering and LiDAR"
parent: "Part X · Systems and Applications"
nav_order: 47
permalink: /part-10/ch47/
chapter: 47
---

# <span class="chapnum">Chapter 47</span>Beam Steering and LiDAR

Section 43.2 showed how a row of emitters steers a beam and how a frequency sweep measures distance. This chapter asks what it takes to turn the two into a sensor: how much light comes back, how large the chip must be, how exact its phases, and how good its laser.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- estimate how many photons return from a target, and how far a sensor can see;
- choose an aperture and an emitter pitch from the beam width and the field of view;
- predict what phase errors do to a beam, and what it costs to correct them;
- compare phased arrays with focal-plane switch arrays;
- design an FMCW measurement: sweep, time, laser linewidth and chirp linearity, with the Doppler shift included.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

A robot must see a dark object, one that reflects 10 % of the light, at 100 m, and place it to better than 15 cm. Can a photonic chip do this with a 10 mW beam and an aperture of 5 × 5 mm? How many points can it measure in a second?

</div>

## <span class="secnum">47.1</span>How much light comes back

A LiDAR sends out a narrow beam and collects what the target scatters. Most surfaces are rough and scatter in all directions. Seen from the sensor, a matt surface of reflectivity $$\rho$$ spreads the light over an effective solid angle of $$\pi$$ steradians, and the receiver catches only the part that falls on its own aperture:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Echo power, for a beam smaller than the target</div>

$$P_r = \eta\,P_t\,\rho\,\frac{A}{\pi R^2}$$

</div>

$$P_t$$ is the power in the beam, $$A$$ the area of the receiving aperture, $$R$$ the range and $$\eta$$ the efficiency of everything on the way back: grating antennas, waveguides, mixing and photodiode. The width of the beam does not appear, as long as the whole spot lands on the target.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 47.1 · Counting photons from 100 <span class="nc">m</span></div>

Take $$P_t$$ = 10 mW, $$\rho$$ = 0.1, $$A$$ = 5 × 5 mm and, for the losses on the chip, $$\eta$$ = 0.1 (assumed). The geometry alone costs

$$\rho\,\frac{A}{\pi R^2} = \frac{0.1 \times 2.5\times10^{-5}}{\pi \times 10^4} = 8.0\times10^{-11},$$

or −101 dB. The echo is 8.0 × 10⁻¹⁴ W, which at 1550 nm is 6.2 × 10⁵ photons per second. In 40 µs that makes **25 photons**, out of the 3.1 × 10¹² sent.

</div>

A coherent receiver can work with that little. It mixes the echo with a strong copy of the outgoing light, the **local oscillator**, so that the beat between the two rises above the noise of the electronics. What remains is the shot noise of the local oscillator ([Section 42.4]({% link chapters/42_links.md %}) uses the same trick for data), and the signal-to-noise ratio is simply the number of photons received:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Signal-to-noise ratio of a coherent LiDAR</div>

$$\mathrm{SNR} = \frac{P_r\,T}{h\nu}$$

</div>

with $$T$$ the time of one measurement. How many photons are enough? The echo shows up as a peak in a spectrum of, say, 1000 bins, each of which also holds noise. To raise a false alarm in only one measurement out of a thousand, the threshold must be $$\ln(1000/10^{-3})$$ = 13.8 times the mean noise. A steady echo of 25 photons then passes 97 % of the time, one of 14 photons about half the time.

Range is expensive ([Figure 47.1](#fig-47-1)). The echo falls as $$1/R^2$$, so seeing twice as far takes four times the power or time, or twice the diameter.

<figure id="fig-47-1">
  <img src="{{ '/assets/figs/ch47_budget.svg' | relative_url }}" style="width:540px" alt="Photons detected per measurement against range from 5 metres to 1 kilometre on logarithmic axes, for apertures of 1, 5 and 25 millimetres. All lines fall as one over range squared. With 40 microseconds the 1 millimetre aperture reaches 25 photons at 20 metres, the 5 millimetre aperture at 100 metres and the 25 millimetre aperture at 500 metres">
  <figcaption><span class="capnum">Figure 47.1.</span> <strong>Photons per measurement.</strong> A 10 mW beam on a target of 10 % reflectivity, with 10 % receiver efficiency. In 40 µs (solid) square apertures 1, 5 and 25 mm wide collect the 25 photons they need (red dashes) from 20, 100 and 500 m. In 10 µs (dotted) they reach half as far. The dot is Worked Example 47.1. Drawn by <code>figsrc/ch47_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Rough surfaces do not give steady echoes</div>

Laser light from a rough surface arrives as **speckle**: patches of bright and dark whose power varies at random from one point to the next. With an average of 25 photons, the chance to pass the same threshold falls from 97 % to 59 %. Doubling the power helps little, since a dark patch stays dark. What helps is to add several measurements taken at slightly different angles, wavelengths or times.

</div>

## <span class="secnum">47.2</span>Eye safety sets the power

A LiDAR beam crosses places where people look back at it. At 1550 nm the water in the eye absorbs the light before it reaches the retina, so far more power is allowed than in the visible or at 905 nm. As a guide, a Class 1 product, safe under all normal use, may emit about 10 mW of continuous light at 1550 nm, against 0.39 mW in the green and red {% include cite.html keys="rpeyesafe" %}.

That is why this chapter uses 10 mW. The number is only a starting point. The standard, IEC 60825-1, sets limits that depend on the wavelength, the pulse length, the size of the source and whether the beam moves, and a real product has to be classified by its rules.

## <span class="secnum">47.3</span>From aperture to beam

The aperture $$D$$ sets two things at once: how much light is collected, and how narrow the beam is, about $$0.886\,\lambda/D$$ between its half-power points ([Section 43.2]({% link chapters/43_apps.md %})). For 1550 nm:

| Aperture | Beam width | Spot at 100 m | Far field starts near $$2D^2/\lambda$$ |
|---|---|---|---|
| 1 mm | 0.079° | 137 mm | 1 m |
| 5 mm | 0.016° | 27 mm | 32 m |
| 25 mm | 0.0031° | 5 mm | 806 m |

A chip of 5 mm is thus a good match to 100 m: its spot is a few centimetres wide. Closer than about 30 m the beam has not yet formed, and the spot is about as wide as the aperture itself.

The **pitch** $$d$$ sets the field of view. Grating lobes repeat the beam every $$\lambda/d$$ in $$\sin\theta$$, so one beam alone can sweep only between

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Steering range without a second beam in view</div>

$$\sin\theta_\mathrm{max} = \frac{\lambda}{2d}$$

</div>

A pitch of 2 µm allows ±23°, and 1.3 µm allows ±37°. Now multiply: a 5 mm aperture at a 1.3 µm pitch needs 3846 emitters, each with its own phase shifter. This product, aperture over pitch, is the real difficulty of phased arrays. It is also the number of separate directions the beam can point in, so a sharp and wide view needs thousands of emitters whatever the design.

**The other axis.** Each emitter is a long, weak grating ([Chapter 16]({% link chapters/16_gc.md %})). Its angle depends on the wavelength,

$$\frac{\mathrm{d}\theta}{\mathrm{d}\lambda} = -\frac{n_g - \sin\theta}{\lambda\cos\theta},$$

which is 0.15° per nanometre for a silicon strip with $$n_g$$ = 4.18 near 10°. Tuning a laser over 100 nm moves the beam by 15°. For the full resolution the grating must also radiate evenly along its whole length, millimetres rather than the few micrometres of a fibre coupler, which calls for very shallow teeth or teeth placed in a weak part of the mode.

## <span class="secnum">47.4</span>Phase errors and what they cost

A phased array works only if the waves leave the emitters in step. Fabrication puts them out of step. The sidewall roughness of [Section 39.4]({% link chapters/39_variation.md %}#394mismatch-devices-side-by-side) gives two arms of 1 mm a relative error of 0.29 rad, or 0.21 rad for each arm. A path of 5 mm collects $$0.21\sqrt{5}$$ = 0.46 rad. For random errors with a standard deviation $$\sigma$$, the average beam follows a rule that is also used for the surfaces of radio dishes {% include cite.html keys="ruze1966" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Random phase errors in an array of N emitters</div>

$$\frac{P_\mathrm{beam}}{P_\mathrm{ideal}} = e^{-\sigma^2}, \qquad \text{side-lobe floor} \approx \frac{e^{\sigma^2} - 1}{N}$$

</div>

The floor is relative to the beam's peak. The light that the beam loses is not absorbed. It leaves in all other directions, as in [Figure 47.2](#fig-47-2)a, and there it can light up a bright object that the sensor then puts in the wrong place.

<figure id="fig-47-2">
  <img src="{{ '/assets/figs/ch47_array.svg' | relative_url }}" style="width:680px" alt="Left: far field of 64 emitters. With perfect phases the side lobes fall away from minus 13 to below minus 35 decibels; with errors of 0.46 radians they rise to a floor of about minus 24 decibels, and with 1 radian to about minus 16 decibels while the peak drops by 4 decibels. Right: 128 emitters 5.6 micrometres apart give six equally strong grating lobes; with varied pitch of the same mean only the central beam remains, over a floor of random side lobes mostly below minus 14 decibels">
  <figcaption><span class="capnum">Figure 47.2.</span> <strong>Imperfect and sparse arrays</strong> (array factors). (a) 64 emitters half a wavelength apart, with perfect phases and with random errors of 0.46 and 1 rad. The peak falls by \(e^{-\sigma^2}\), and the side lobes rise to a floor of about −24 and −16 dB. (b) 128 emitters with a mean pitch of 5.6 µm. An equal pitch (red) sends as much light into each grating lobe as into the beam. A varied pitch (blue) spreads the same light into a low, uneven floor. Drawn by <code>figsrc/ch47_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 47.2 · 512 emitters, before and after calibration</div>

- **As fabricated**, with $$\sigma$$ = 0.46 rad: the beam keeps $$e^{-0.21}$$ = 81 % of its power, and the floor stands 33 dB below the peak. If the paths also differ in width, thickness or temperature, the errors exceed a full turn and there is no beam at all.
- **After calibration**, with phases set in 32 steps (5 bits): the rounding leaves $$2\pi/(32\sqrt{12})$$ = 0.057 rad. The beam loses 0.3 % and the floor drops to −52 dB, below the array's own side lobes. More bits are not needed.
- **The power.** The heaters hold an average phase of about π. At 25.6 mW per π, plain heaters need 13 W; undercut ones (4.3 mW) need 2.2 W.

</div>

Power is the reason why large arrays use special phase shifters. Passing the light several times under the same heater cut the power to 1.7 mW per π, and a 512-element array built this way steered over 70° × 6° with 1.9 W in all {% include cite.html keys="miller2020opa" %}.

**Calibration** needs a way to see the beam. In the laboratory a camera or a photodiode looks at the far field while each phase is turned in small steps to brighten one spot. With $$N$$ emitters this takes at least $$N$$ rounds, and the result drifts with temperature. In the field the chip has to check itself, with taps and photodiodes between neighbouring emitters.

Once the phases are under control they can do more than tilt the wave. A curved phase profile focuses the beam at a chosen distance, and the Gerchberg–Saxton algorithm of [Section 3.4]({% link chapters/03_gaussian.md %}) finds the phases for other patterns.

## <span class="secnum">47.5</span>Fewer emitters: varied pitch

Grating lobes appear because all the gaps are equal: the path differences of all neighbours match again at the same angle. If the gaps differ, they match only in the wanted direction. [Figure 47.2](#fig-47-2)b compares 128 emitters at an equal pitch of 5.6 µm with 128 at a varied pitch of the same mean. The grating lobes at ±16° and beyond are gone, and the beam is as narrow as the whole 0.7 mm aperture allows. An array of this kind steered over 80° with more than 500 resolvable directions {% include cite.html keys="hutchison2016" %}.

The light of the grating lobes has not disappeared. It is spread over the floor, whose average is about $$1/N$$ of the peak, −21 dB here, with single lobes higher up. The share of power in the beam is roughly the fill, $$(\lambda/2)/\bar{d}$$: only 14 % at a mean pitch of 5.6 µm. A LiDAR pays for this twice, once when it sends and once when it receives through the same array. Varied pitch saves phase shifters, not photons.

## <span class="secnum">47.6</span>Focal-plane switch arrays

There is another way to point a beam, without any phases. Put the emitters in the focal plane of a lens, as pixels are in a camera ([Figure 47.3](#fig-47-3)). Light from an emitter a distance $$x$$ off the axis leaves the lens as a parallel beam at an angle

$$\theta = \arctan\frac{x}{f}.$$

To steer, send the light to another emitter. The switches of [Chapter 46]({% link chapters/46_switching.md %}) do exactly that.

<figure id="fig-47-3">
  <img src="{{ '/assets/figs/ch47_steer.svg' | relative_url }}" style="width:680px" alt="Left: a phased array. A splitter tree feeds eight emitters through eight phase shifters, and tilted wavefronts leave the array. Right: a focal-plane switch array. Eight emitters sit one focal length below a lens; a switch lights the third one, left of the axis, and the lens turns its light into a parallel beam that leaves to the right">
  <figcaption><span class="capnum">Figure 47.3.</span> <strong>Two ways to steer.</strong> (a) In a phased array all emitters shine at once, and their phases tilt the wave. (b) In a focal-plane switch array one emitter shines at a time, and a lens of focal length \(f\) turns its position into an angle. Schematic, not to scale. Drawn by <code>figsrc/ch47_figs.py</code>.</figcaption>
</figure>

The two divide the work differently. In a phased array the chip is the aperture, so it must be large, and every emitter needs an exact phase. In a switch array the lens is the aperture. The chip can be small, no phase matters, and only the switches on one path draw power. In return, the beam can point only where there is an emitter, and the lens makes the sensor thicker.

A published example put 128 × 128 grating antennas with MEMS switches on a chip of 10 × 11 mm {% include cite.html keys="zhang2022lidar" %}. A part of it, 128 × 96, was wired up and tested. The chip covers 70° × 70° in steps of about 0.6°, with a beam only 0.05° wide, and measures distance by FMCW with 1.7 cm resolution. The numbers also show the limit. The beam is about a tenth as wide as the step, so a thin object between two directions can be missed. Moving the lens slightly or using more emitters fills the gaps.

**Table 47.1. Ways to steer a beam from a chip.**
{: .tabcaption #tab-47-1 }

| Method | What sets the number of directions | Electrical power | Main difficulty |
|---|---|---|---|
| Phased array, equal pitch | number of emitters | grows with the number of emitters | pitch near λ/2, phase control |
| Phased array, varied pitch | aperture | lower, fewer emitters | light lost to the floor |
| Wavelength, through a grating | tuning range × antenna length | that of the tunable laser | wide, fast and linear tuning |
| Focal-plane switch array | number of emitters | only the switches in use | gaps between directions, the lens |
| Moving mirror | mirror size and angle | that of the drive | moving part, not integrated |

## <span class="secnum">47.7</span>The FMCW measurement in detail

Section 43.2 introduced the frequency sweep: a sweep of width $$B$$ in a time $$T$$ turns range into a beat frequency, $$f_R = 2RB/(cT)$$, with a resolution of $$c/2B$$. The **resolution** says when two targets can be told apart. The **precision** for a single one is finer. With $$n$$ photons, the best possible standard deviation is about $$0.39\,(c/2B)/\sqrt{n}$$: 1.2 cm for 15 cm of resolution and 25 photons.

**Moving targets.** A target that approaches at speed $$v$$ raises the frequency of the echo by $$f_D = 2v/\lambda$$, 1.29 MHz for every metre per second. In a single sweep, this shift looks like a change of range. Sweeping up and then down separates the two:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Range and speed from an up-and-down sweep</div>

$$f_\mathrm{up} = f_R - f_D, \qquad f_\mathrm{down} = f_R + f_D$$

$$R = \frac{cT}{4B}\left(f_\mathrm{down} + f_\mathrm{up}\right), \qquad v = \frac{\lambda}{4}\left(f_\mathrm{down} - f_\mathrm{up}\right)$$

</div>

<figure id="fig-47-4">
  <img src="{{ '/assets/figs/ch47_chirp.svg' | relative_url }}" style="width:680px" alt="Left: optical frequency against time. The light sent rises by B in 40 microseconds and falls back in the next 40; the echo from an approaching target is delayed and shifted up, so that it lies slightly below on the way up and far above on the way down. Right: simulated spectra. On the up-sweep a peak stands at 10.2 megahertz and on the down-sweep at 23.1 megahertz, both well above the threshold">
  <figcaption><span class="capnum">Figure 47.4.</span> <strong>Measuring range and speed together.</strong> (a) An up-and-down sweep and the echo of an approaching target (delay and shift enlarged). The gap is \(f_R - f_D\) on the way up and \(f_R + f_D\) on the way down. (b) Simulated spectra for a target at 100 m approaching at 5 m/s: 1 GHz in 40 µs, 25 photons per sweep. The peaks at 10.2 and 23.1 MHz give \(f_R\) = 16.7 MHz and \(f_D\) = 6.5 MHz. Drawn by <code>figsrc/ch47_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">When the Doppler shift beats the range</div>

At 100 m, a sweep of 1 GHz in 40 µs gives $$f_R$$ = 16.7 MHz. A car approaching at 30 m/s gives $$f_D$$ = 38.7 MHz, which is larger, and $$f_\mathrm{up}$$ is −22.0 MHz. A single photodiode pair sees only 22.0 MHz, without the sign, and the formulas return a wrong range and a wrong speed. Close targets have the same trouble at much lower speeds, because their $$f_R$$ is small. Either sweep faster, so that $$f_R$$ stays larger than any expected $$f_D$$, or use a 90° hybrid with two receivers, as in the coherent link of [Section 42.4]({% link chapters/42_links.md %}), which keeps the sign.

</div>

**Laser linewidth.** The echo beats with light that left the laser a time $$\tau = 2R/c$$ later. If the laser's phase has wandered in the meantime, part of the peak spreads into a pedestal. The share that stays in the peak is $$e^{-2\pi\Delta\nu\,\tau}$$. At 100 m ($$\tau$$ = 0.67 µs) a linewidth of 100 kHz keeps 66 % and costs 1.8 dB, while 480 kHz, the limit found in Worked Example 43.2, keeps only 13 %. That limit marks where the measurement fades out, not where it works well. For long range, choose a tenth of it or less.

**Chirp linearity.** The sweep must be straight. If the slope at the start and the end differs, the beat frequency drifts during the measurement and the peak smears over many bins.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 47.3 · How straight must the sweep be?</div>

Suppose the sweep bows away from a straight line by a fraction $$e$$ of $$B$$ at its middle. The slope then changes by $$\pm4e$$ from start to end, and the beat frequency by $$8e\,f_R$$ in all. This should stay below one bin, $$1/T$$. Since $$f_RT = 2RB/c = R/\Delta R$$, with $$\Delta R$$ the range resolution,

$$e < \frac{\Delta R}{8R} = \frac{0.15}{8 \times 100} = 1.9\times10^{-4}.$$

For a 1 GHz sweep, that is a bow of 0.19 MHz. In a simulation, a bow of 0.1 % already lowers the peak by 1.6 dB, and 1 % lowers it by 11 dB and blurs the range to 3 m.

</div>

No laser sweeps this straight just because its current rises evenly: the current also heats the laser, and the heat follows late ([Chapter 30]({% link chapters/30_thermal.md %})). Three cures are used. The drive current can be pre-distorted. A small reference interferometer can steer the laser in a feedback loop; built from fibre, such a loop has linearised sweeps several terahertz wide {% include cite.html keys="roos2009" %}. Or the reference signal can serve as the clock with which the echo is sampled, so that the error drops out of the data.

**Try it.** Point the sensor at a target. Change its range, speed and reflectivity, then look for the two peaks in the noise. See how the aperture and the measurement time bring back a lost echo.

{% include demos/lidar.html %}

## <span class="secnum">47.8</span>FMCW or pulses, and a whole sensor

Most LiDARs on the market do not use FMCW. They send short pulses and time the echo with a sensitive detector. [Table 47.2](#tab-47-2) compares the two {% include cite.html keys="behroozpour2017" %}.

**Table 47.2. Pulsed and FMCW LiDAR.**
{: .tabcaption #tab-47-2 }

| | Pulsed, time of flight | FMCW |
|---|---|---|
| Measures | delay of a pulse | beat frequency |
| Laser | high peak power, simple | continuous, narrow line, linear sweep |
| Receiver | avalanche or single-photon detector | balanced Ge photodiodes, shot-noise limited |
| Bandwidth of the electronics | that of the pulse, hundreds of MHz | that of the beat, tens of MHz |
| Speed of the target | from several measurements | in the same measurement |
| Sunlight and other LiDARs | must be filtered out | mostly rejected: they do not beat with the local oscillator |
| Fit with silicon photonics | poor: high peak power, two-photon absorption | good: milliwatts, everything on one chip |

The last row explains why integrated photonics and FMCW go together. The receiver is the second reason. A plain photodiode with the 20 pA/√Hz amplifier of [Chapter 22]({% link chapters/22_pd.md %}) needs almost 9000 photons in a 5 ns pulse just to equal its own noise in 100 MHz. The coherent receiver finds an echo of 25. Coherent LiDARs with phased arrays for sending and receiving {% include cite.html keys="poulton2017" %} and with large arrays of coherent receivers {% include cite.html keys="rogers2021" %} have been shown on silicon.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 47.4 · How many beams does a picture need?</div>

A useful picture may cover 40° × 10° in steps of 0.1°, ten times a second: $$400 \times 100 \times 10$$ = 400 000 points per second. At 100 m each point needs 40 µs for the up-sweep and 40 µs for the down-sweep, so one beam measures 12 500 points per second. The picture needs **32 beams** working at once.

At 50 m the echo is four times stronger, 10 µs per sweep is enough, and 8 beams do.

</div>

That is the central limit of coherent LiDAR: the light needs time to come back in sufficient number. More beams, each with its own receiver, are the usual way out, and they are something integrated photonics can provide. Other ways are to look carefully only where something is happening, or to look less far.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

Yes, but only a few points at a time. With 10 mW, a 5 × 5 mm aperture and 10 % efficiency, the dark object at 100 m returns 25 photons in 40 µs, enough to detect a steady echo 97 % of the time. A 1 GHz sweep separates targets 15 cm apart and places a single one to about 1.2 cm. An up-and-down sweep also gives the speed, at 12 500 points per second for each beam.

A whole picture needs about 32 beams, plus a margin for speckle. The laser needs a linewidth well below 100 kHz and a sweep that is straight to two parts in ten thousand.

As a phased array with a 1.3 µm pitch, the aperture takes 3846 emitters along one axis, and even at 1.7 mW per π their phase shifters use 6.5 W. A focal-plane switch array behind a 5 mm lens collects the same light with a much smaller chip and far less power, if gaps between its directions are acceptable.

</div>

## Reading

{% include reflist.html keys="heck2017,poulton2017,behroozpour2017,rogers2021,zhang2022lidar,hutchison2016,miller2020opa,sun2013,roos2009,ruze1966,rpeyesafe" %}

## Problems

1. **Seeing further.** The sensor of Worked Example 47.1 must see the same object at 200 m. What are the three simplest changes, and what does each cost?

    <details markdown="1">
    <summary>Solution</summary>

    The echo is four times weaker. Four times the time, 160 µs per sweep, gives 25 photons again but a quarter of the points. Four times the power, 40 mW, is above the eye-safety guide of 10 mW. Twice the aperture width, 10 × 10 mm, keeps both but needs a larger chip or lens, and as a phased array twice the emitters.

    </details>

2. **An array on paper.** A phased array must steer over ±15° with a beam 0.1° wide at 1550 nm. Find the largest pitch and the number of emitters.

    <details markdown="1">
    <summary>Solution</summary>

    $$d = \lambda/(2\sin15°) = 1.55/0.518 = 3.0$$ µm. The aperture is $$0.886\,\lambda/\theta = 0.886 \times 1.55/(1.745\times10^{-3}) = 787$$ µm, so it takes 263 emitters.

    </details>

3. **Reading two peaks.** With $$B$$ = 1 GHz and $$T$$ = 40 µs, the peaks stand at 4.0 MHz (up) and 12.0 MHz (down). Find the range and the speed at 1550 nm.

    <details markdown="1">
    <summary>Solution</summary>

    $$f_R$$ = 8.0 MHz, so $$R = cTf_R/(2B) = 3\times10^8 \times 40\times10^{-6} \times 8\times10^6/(2\times10^9) = 48$$ m. $$f_D$$ = 4.0 MHz, so $$v = \lambda f_D/2 = 3.1$$ m/s, approaching.

    </details>

4. **How exact are the phases?** An array of 256 emitters must keep its random side-lobe floor below −40 dB. What phase error is allowed, and how many bits does that take?

    <details markdown="1">
    <summary>Solution</summary>

    $$(e^{\sigma^2} - 1)/256 = 10^{-4}$$ gives $$\sigma^2 = 0.025$$ and $$\sigma$$ = 0.16 rad. Rounding to $$2^b$$ levels gives $$2\pi/(2^b\sqrt{12})$$: 0.23 rad for 3 bits and 0.11 rad for 4 bits, so four bits.

    </details>

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- The echo is $$P_r = \eta P_t\rho A/(\pi R^2)$$, about 100 dB below the power sent at 100 m. In a coherent receiver the SNR equals the number of photons received; about 25 are enough for a steady echo.
- The aperture sets the photons and the beam width, the pitch sets the field of view, and their ratio is the number of emitters: thousands.
- Random phase errors $$\sigma$$ leave $$e^{-\sigma^2}$$ of the beam and raise a floor of $$(e^{\sigma^2} - 1)/N$$. Four or five bits of phase are enough, but the power of the heaters is not small.
- Varied pitch removes grating lobes but not the light in them. A focal-plane switch array needs no phases, only switches and a lens.
- An up-and-down sweep gives range and speed. The Doppler shift is 1.29 MHz per metre per second at 1550 nm and can exceed the range beat.
- The laser must be narrow ($$2\pi\Delta\nu\,\tau \ll 1$$) and its sweep straight to $$\Delta R/8R$$.
- Photons take time to collect, so pictures at long range need many beams at once.

</div>

## Check yourself

{% include quiz.html %}
