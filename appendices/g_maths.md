---
title: "G. Maths Primer"
parent: Appendices
nav_order: 7
permalink: /appendices/g/
layout: default
---

# Appendix G. Maths Primer

The mathematics the tutorial uses from Chapter 2 on, one idea at a time, each with a worked example in real photonics numbers and the chapters that rely on it.
{: .chapterlead }

If a derivation in [Chapter 2]({% link chapters/02_em.md %}) or later stops you, look up the tool here first. Nothing below goes beyond a first university course; what it adds is how each tool is used on optical fields, powers and devices. Every number in the worked examples is computed by <code>figsrc/appg_maths.py</code>.

## G.1 Complex numbers and phasors

A complex number $$z = a + jb$$ has a real part $$a$$ and an imaginary part $$b$$, with $$j^2 = -1$$ (engineers write $$j$$, physicists $$i$$). Drawn as an arrow in the plane, it has a length $$\lvert z\rvert = \sqrt{a^2 + b^2}$$ and an angle $$\phi = \arg z$$, and Euler's formula joins the two descriptions: $$z = \lvert z\rvert e^{j\phi} = \lvert z\rvert(\cos\phi + j\sin\phi)$$. Multiplying by $$e^{j\phi}$$ turns an arrow by $$\phi$$ without changing its length, which is why phases add when waves pass through elements in series.

An optical field oscillates at about 193 THz, far too fast to follow, and every part of a linear device oscillates at the same frequency. So the tutorial writes each field as a fixed complex number, its **phasor** or complex amplitude $$E$$, times a rotation that is the same everywhere:

$$\mathcal{E}(t) = \mathrm{Re}\left\{E\,e^{j\omega t}\right\}, \qquad \frac{\partial}{\partial t} \to j\omega .$$

$$\lvert E\rvert$$ is the amplitude and $$\arg E$$ the phase. A wave travelling towards $$+z$$ goes as $$e^{j(\omega t - \beta z)}$$, so its phasor is $$E_0e^{-j\beta z}$$: it turns clockwise by $$\beta$$ radians per unit length.

**The book's convention is $$e^{j\omega t}$$** ([Chapter 2]({% link chapters/02_em.md %})). Physics texts and several simulation tools use $$e^{-i\omega t}$$ instead, which flips the sign of every imaginary part: a wave becomes $$e^{i(\beta z - \omega t)}$$, and an absorbing index $$n - j\kappa$$ here is written $$n + i\kappa$$ there. Material tables of $$n + ik$$ therefore need $$k \to -\kappa$$ (or $$j \to -i$$) before use in our formulas. Neither convention is wrong; mixing them is.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.1 · A phasor along 100 <span class="nc">µm</span> of waveguide</div>

The 500 × 220 nm strip has $$n_\mathrm{eff} = 2.4459$$ at 1550 nm, so $$\beta = 2\pi n_\mathrm{eff}/\lambda = 9.915$$ rad/µm. Over 100 µm the phasor turns by $$\beta L = 991.5$$ rad, or 157.80 turns; only the remainder, 5.03 rad (288°), matters when this wave meets another. A loss of 2 dB/cm is a power decay rate $$\alpha = 0.4605\ \mathrm{cm^{-1}}$$, which enters the phasor as an imaginary index $$\kappa = \alpha\lambda/(4\pi) = 5.7\times10^{-6}$$: $$E(L) = E(0)\,e^{-jk_0(n_\mathrm{eff} - j\kappa)L}$$. After 100 µm the field is multiplied by 0.99770 and the power by 0.99541 (0.020 dB). A path difference of half a guided wavelength, $$\lambda/(2n_\mathrm{eff}) = 316.9$$ nm, turns one phasor against another by π.

</div>

Used in: every field formula from [Chapter 2]({% link chapters/02_em.md %}) on; phases and interference in [Chapter 11]({% link chapters/11_mzi.md %}) and [Chapter 13]({% link chapters/13_rings.md %}); the time-domain view in [Chapter 34]({% link chapters/34_simulators.md %}).

## G.2 Complex amplitudes, and why intensity is the field squared

Detectors respond to power, averaged over many optical cycles, never to the field itself. The time average of a product of two quantities oscillating at $$\omega$$ is $$\langle\mathrm{Re}\{Ae^{j\omega t}\}\,\mathrm{Re}\{Be^{j\omega t}\}\rangle = \tfrac{1}{2}\mathrm{Re}\{AB^*\}$$, so the power flow of a field is $$\tfrac{1}{2}\mathrm{Re}\{\mathbf{E}\times\mathbf{H}^*\}$$, and for a plane wave in a medium of index $$n$$ the intensity is

$$I = \frac{n\,\lvert E\rvert^2}{2\eta_0}, \qquad \eta_0 = \sqrt{\mu_0/\varepsilon_0} = 376.73\ \Omega .$$

The phase has dropped out: a detector sees $$\lvert E\rvert^2$$, the squared length of the phasor, which does not change as the phasor turns. Phase becomes visible only when two fields are added *before* squaring: $$\lvert E_1 + E_2\rvert^2 = \lvert E_1\rvert^2 + \lvert E_2\rvert^2 + 2\lvert E_1\rvert\lvert E_2\rvert\cos\delta$$, with $$\delta$$ their phase difference. The cross term is interference. Fields from unrelated sources have a random $$\delta$$, the cross term averages away, and their powers add. Many chapters scale mode amplitudes so that $$\lvert a\rvert^2$$ is the power in watts; then a coupler or an S-matrix acts on the amplitudes and the powers follow by squaring.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.2 · The field of 1 <span class="nc">mW</span> in a silicon waveguide</div>

With an effective area of 0.1 µm² ([Chapter 7]({% link chapters/07_loss.md %})), 1 mW is an intensity of $$10^{10}$$ W/m² (1 MW/cm²), and in silicon ($$n = 3.476$$) the field amplitude is $$\lvert E\rvert = \sqrt{2I\eta_0/n} = 1.47\times10^6$$ V/m, or 1.47 V/µm. Two such fields in the same mode give 4.00 times the power of one if they are in phase, 2.00 times at 90° and 0.00 in anti-phase: interference moves power to wherever the fields are in phase (the other port of a coupler), it does not create it.

</div>

**Try it.** Add two phasors and watch the power: the arrows add tip to tail, the white dot is the real field, and a detector would read only the squared length of the sum.

{% include demos/phasor.html %}

Used in: power and polarisation in [Chapter 2]({% link chapters/02_em.md %}); overlap integrals in [Chapter 3]({% link chapters/03_gaussian.md %}); couplers and interferometers in [Chapter 9]({% link chapters/09_couplers.md %}) and [Chapter 11]({% link chapters/11_mzi.md %}); coherent detection in [Chapter 42]({% link chapters/42_links.md %}).

## G.3 Decibels

Optical powers span ten orders of magnitude, and losses multiply, so both are quoted on a logarithmic scale. A power ratio in **decibels** is $$10\log_{10}(P_2/P_1)$$; a field ratio is $$20\log_{10}(E_2/E_1)$$, because power goes as the field squared. **dBm** is a power relative to 1 mW: 1 mW is 0 dBm, 10 mW is +10 dBm, 1 µW is −30 dBm. Propagation loss is quoted in **dB/cm**, and a length in centimetres times dB/cm is a loss in dB; the conversion to the exponential decay rate of power is $$\alpha\,[\mathrm{dB/cm}] = 4.343\,\alpha\,[\mathrm{cm^{-1}}]$$.

Because ratios multiply, their decibels add: a budget is a subtraction. A few values are worth knowing by heart: 3 dB is a factor of 2 (exactly 3.0103 dB; 3 dB is 0.501), 10 dB a factor of 10, 1 dB a factor of 0.794 (21 % lost), and 0.1 dB a loss of 2.3 %. An ideal 1 × 2 splitter therefore costs 3.01 dB per output and a 1 × 8 tree 9.03 dB. dBm plus dB gives dBm; dBm plus dBm means nothing (two 0 dBm sources together give 3.01 dBm, not 0 dBm): convert to milliwatts to add powers.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.3 · A small power budget</div>

A 10 dBm laser enters a chip through a grating coupler (2.7 dB), runs 1 cm at 2 dB/cm, is split eight ways by three stages of 1 × 2 splitters (3.01 dB plus 0.2 dB excess each), and leaves one output through another grating coupler (2.7 dB). In decibels: $$10 - 2.7 - 2.0 - 3 \times 3.21 - 2.7 = -7.03$$ dBm, or 0.198 mW. The same in milliwatts, $$10 \times 10^{-0.27} \times 10^{-0.2} \times (10^{-0.321})^3 \times 10^{-0.27}$$, gives the same 0.198 mW: the chip has lost a factor of 50.5 (17.03 dB). Against the −11.6 dBm sensitivity of [Chapter 22]({% link chapters/22_pd.md %})'s receiver the margin is 4.57 dB.

</div>

Used in: [Chapter 1]({% link chapters/01_why.md %}) (dBm and budgets), [Chapter 7]({% link chapters/07_loss.md %}) (loss per length), [Chapter 16]({% link chapters/16_gc.md %}) (coupling efficiency), [Chapter 42]({% link chapters/42_links.md %}) (link budgets), and [Appendix A]({% link appendices/a_formulas.md %}).

## G.4 Small angles and Taylor approximations

Most formulas in the tutorial are first-order expansions: a smooth function is replaced by its value and its slope at a working point,

$$f(x_0 + \Delta x) \approx f(x_0) + f'(x_0)\,\Delta x, \qquad \text{error} \approx \tfrac{1}{2}f''(x_0)\,\Delta x^2 .$$

The ones used most are, for small $$x$$ and angles $$\theta$$ in radians: $$\sin\theta \approx \tan\theta \approx \theta$$, $$\cos\theta \approx 1 - \theta^2/2$$, $$(1 + x)^m \approx 1 + mx$$ (so $$\sqrt{1 + x} \approx 1 + x/2$$), $$e^x \approx 1 + x$$ and $$\ln(1 + x) \approx x$$. The paraxial wave equation of [Chapter 3]({% link chapters/03_gaussian.md %}) and the beam propagation method of [Chapter 34]({% link chapters/34_simulators.md %}) rest on the small-angle forms; every sensitivity, tolerance and tuning coefficient (a resonance shift per nanometre of width, per kelvin, per volt) is a first derivative.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.4 · How small is small, and why <span class="nc">n<sub>g</sub></span> appears</div>

A grating coupler's fibre tilt of 8° is 0.1396 rad, and $$\sin 8° = 0.1392$$: $$\sin\theta \approx \theta$$ is off by 0.33 %. At 20° the error is 2.1 %, and $$1 - \theta^2/2$$ still gives cos 20° to within 0.0006. Now expand a ring's resonance condition $$m\lambda = n_\mathrm{eff}(\lambda)L$$ to first order: a change $$\Delta n_\mathrm{eff}$$ moves the resonance by $$\Delta\lambda$$ such that $$m\Delta\lambda = (\Delta n_\mathrm{eff} + n_\mathrm{eff}'\Delta\lambda)L$$, so $$\Delta\lambda = \lambda\Delta n_\mathrm{eff}/n_g$$ with $$n_g = n_\mathrm{eff} - \lambda\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}\lambda$$. One nanometre more width gives the 500 × 220 nm strip $$\Delta n_\mathrm{eff} = 1.58\times10^{-3}$$ ([Chapter 39]({% link chapters/39_variation.md %})), and the resonance moves by $$1550 \times 1.58\times10^{-3}/4.18 = 0.586$$ nm; dividing by $$n_\mathrm{eff}$$ instead would give 1.001 nm, 71 % too much. The derivative of the dispersion is part of the first-order term.

</div>

Used in: [Chapter 3]({% link chapters/03_gaussian.md %}) (paraxial beams), [Chapter 6]({% link chapters/06_soi.md %}) and [Chapter 39]({% link chapters/39_variation.md %}) (sensitivities), [Chapter 13]({% link chapters/13_rings.md %}) and [Chapter 19]({% link chapters/19_thermal.md %}) (resonance shifts), [Chapter 16]({% link chapters/16_gc.md %}) (grating angles).

## G.5 Fourier transforms

Any signal is a sum of pure oscillations, and the Fourier transform finds how much of each it contains. With the book's $$e^{j\omega t}$$ convention,

$$\tilde{x}(\omega) = \int x(t)\,e^{-j\omega t}\,\mathrm{d}t, \qquad x(t) = \frac{1}{2\pi}\int\tilde{x}(\omega)\,e^{j\omega t}\,\mathrm{d}\omega .$$

The same mathematics links a field's profile across a beam, $$E(x)$$, to its **angular spectrum**, the plane waves it contains, with transverse wavenumbers $$k_x = k\sin\theta$$. One rule follows for both pairs: the narrower a function, the wider its transform. A pulse of duration $$\Delta t$$ contains a band $$\Delta\nu \gtrsim 1/\Delta t$$ (for a Gaussian, with both widths measured at half maximum of the intensity, $$\Delta t\,\Delta\nu = 2\ln 2/\pi = 0.441$$). A beam of waist $$w_0$$ contains angles up to about $$\theta_0 = \lambda/(\pi nw_0)$$, so **a narrow beam diverges**: diffraction is the angular spectrum of a small spot spreading out. The discrete version (the FFT) adds one more rule: a record of length $$T$$ resolves frequencies $$1/T$$ apart, which is why an FDTD run must last until its fields have died away ([Chapter 34]({% link chapters/34_simulators.md %})).

<figure id="fig-g-1">
  <img src="{{ '/assets/figs/appg_fourier.svg' | relative_url }}" style="width:640px" alt="Four panels. (a) Intensity against time from minus 400 to 400 femtoseconds for Gaussian pulses 50 and 200 femtoseconds long. (b) Their spectra against wavelength from 1450 to 1650 nanometres: the short pulse's spectrum is 71 nanometres wide at half maximum, the long pulse's 18 nanometres. (c) Beam intensity against position for Gaussian beams with waists of 1.5 and 5.2 micrometres. (d) Their angular spectra against angle from minus 30 to 30 degrees: the narrow beam spreads over plus or minus 18.8 degrees, the wide one over plus or minus 5.4 degrees.">
  <figcaption><span class="capnum">Figure G.1.</span> <strong>Two Fourier pairs.</strong> (a, b) Gaussian pulses at 1550 nm, 50 and 200 fs long at half maximum, and their spectra, 71 and 18 nm wide at half maximum: four times shorter, four times wider. (c, d) Gaussian beams in air with waists of 1.5 µm (an edge coupler's spot) and 5.2 µm (a single-mode fibre's mode), and their angular spectra, whose 1/e² half-widths are the divergence angles \(\theta_0 = \lambda/(\pi w_0)\) = 18.8° and 5.4°. Computed and drawn by <code>figsrc/appg_maths.py</code>.</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.5 · A pulse's bandwidth and a beam's divergence</div>

The pulse of Figure 34.7 in [Chapter 34]({% link chapters/34_simulators.md %}) lasts 95 fs at half maximum. Its band is $$\Delta\nu = 0.441/95\ \mathrm{fs} = 4.65$$ THz, or $$\Delta\lambda = \lambda^2\Delta\nu/c = 37.2$$ nm at 1550 nm, the 37 nm the chapter quotes. The same chapter's grating run lasted 550 µm/c, or 1.83 ps, so its Fourier transform resolves 0.545 THz (4.4 nm) without the help of the long ring-down. In space: the 5.2 µm mode of a single-mode fibre spreads at $$\theta_0 = 1.55/(\pi \times 5.2) = 0.095$$ rad (5.4°) in air, a 1.5 µm spot from an edge coupler at 0.33 rad (18.8°), and the small spot's Rayleigh range is only 4.6 µm against the fibre's 55 µm ([Chapter 3]({% link chapters/03_gaussian.md %})).

</div>

Used in: [Chapter 3]({% link chapters/03_gaussian.md %}) (beams and divergence), [Chapter 16]({% link chapters/16_gc.md %}) (a grating's far field), [Chapter 27]({% link chapters/27_tunable.md %}) (pulse trains), [Chapter 34]({% link chapters/34_simulators.md %}) (pulsed FDTD and monitors), [Chapter 43]({% link chapters/43_apps.md %}) (Fourier-transform spectrometers and phased arrays).

## G.6 Matrices for optics

A linear optical element with two ports on each side is a 2 × 2 matrix acting on a pair of complex amplitudes. Two kinds are used. A **scattering matrix** relates the waves leaving to the waves arriving, $$\mathbf{b} = \mathbf{S}\mathbf{a}$$; for a lossless element it is unitary ($$\mathbf{S}^\dagger\mathbf{S} = \mathbf{I}$$, so total power is conserved), and for a reciprocal one it is symmetric. The directional coupler of [Chapter 9]({% link chapters/09_couplers.md %}) is

$$\mathbf{C} = \begin{pmatrix} t & -j\kappa \\ -j\kappa & t \end{pmatrix}, \qquad t^2 + \kappa^2 = 1 .$$

A **transfer matrix** relates the amplitudes on one side to those on the other (forward and backward waves in a grating, or ray height and angle in the ABCD matrices of [Chapter 3]({% link chapters/03_gaussian.md %})). Elements in series multiply, the last element on the left: an interferometer is $$\mathbf{C}_2\mathbf{P}\mathbf{C}_1$$, with $$\mathbf{P}$$ the diagonal matrix of the arms' phases. Order matters, since matrices do not commute. [Chapter 11]({% link chapters/11_mzi.md %}) builds the Mach–Zehnder this way, and [Chapter 12]({% link chapters/12_sparams.md %}) introduces the S-parameters used by circuit simulators.

**Eigenvalues as modes.** An eigenvector of a matrix is an input that comes out as itself times a number, its eigenvalue: $$\mathbf{M}\mathbf{v} = \lambda\mathbf{v}$$. In optics the eigenvectors are the **modes**: the field patterns that keep their shape. A waveguide's modes are the eigenvectors of its discretised cross-section ([Chapter 34]({% link chapters/34_simulators.md %})), two coupled guides have two supermodes, and a periodic structure has Bloch modes, the eigenvectors of one period's transfer matrix.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.6 · Two 50/50 couplers, and the coupler's own modes</div>

For a 50/50 coupler $$t = \kappa = 1/\sqrt{2}$$, and two in a row (a Mach–Zehnder with equal arms) give $$\mathbf{C}^2 = \begin{pmatrix} 0 & -j \\ -j & 0 \end{pmatrix}$$: all the light leaves by the cross port, as [Chapter 11]({% link chapters/11_mzi.md %}) finds. The eigenvectors of $$\mathbf{C}$$ are $$(1, 1)/\sqrt{2}$$ and $$(1, -1)/\sqrt{2}$$, equal fields in both guides in phase or in anti-phase, with eigenvalues $$t \mp j\kappa = e^{\mp j\pi/4}$$: the even and odd supermodes, which pass through unchanged apart from a phase. In the 200 nm-gap coupler of [Chapter 9]({% link chapters/09_couplers.md %}) their indices are 2.4573 and 2.4368; the coupling coefficient is half the difference of their propagation constants, $$\kappa = \pi\Delta n/\lambda = 0.0416$$ µm⁻¹, and the cross-over length $$L_x = \pi/(2\kappa) = 37.8$$ µm.

</div>

Used in: [Chapter 3]({% link chapters/03_gaussian.md %}) (ABCD matrices), [Chapter 9]({% link chapters/09_couplers.md %}) (coupler matrix, supermodes), [Chapter 11]({% link chapters/11_mzi.md %}) (interferometers), [Chapter 14]({% link chapters/14_bragg.md %}) (transfer matrices), [Chapter 34]({% link chapters/34_simulators.md %}) (mode solvers, EME), [Chapter 43]({% link chapters/43_apps.md %}) (MZI meshes), [Chapter 12]({% link chapters/12_sparams.md %}) (S-parameters).

## G.7 Overlap integrals and orthogonality

How much of one field pattern is contained in another is measured by their **overlap integral**, the continuous version of a dot product. The power coupled from a field $$E_1$$ into a mode $$E_2$$ is

$$\eta = \frac{\left\lvert\int E_1^*E_2\,\mathrm{d}A\right\rvert^2}{\int\lvert E_1\rvert^2\mathrm{d}A\,\int\lvert E_2\rvert^2\mathrm{d}A} \le 1,$$

equal to 1 only when the two patterns are identical in shape. (For vector modes of high-contrast guides the exact form uses $$\mathbf{E}\times\mathbf{H}^*$$, [Chapter 34]({% link chapters/34_simulators.md %}).) The modes of one waveguide are **orthogonal**: the overlap of two different modes is zero. So any field can be written as a sum of modes, each coefficient found by one overlap, and the powers in the modes add up to the total. Orthogonality is also a symmetry rule: an even field puts no power into an odd mode, however strong it is.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.7 · A fibre over a grating, and where offset light goes</div>

A fibre mode of radius 5.2 µm over a grating coupler's 4.6 µm beam overlaps by $$\eta = [2w_1w_2/(w_1^2 + w_2^2)]^2 = 0.985$$ (−0.065 dB). Moving the fibre 2.35 µm sideways multiplies this by $$e^{-2d^2/(w_1^2 + w_2^2)} = 0.795$$, a loss of 0.995 dB: the 1 dB tolerance of [Chapter 18]({% link chapters/18_fiberarrays.md %}). Where does the lost light go? For two equal 5.2 µm Gaussians offset by 1 µm, the offset field puts 0.9637 of its power into the fundamental mode ($$e^{-d^2/w^2}$$) and 0.0356 into the first odd mode ($$(d^2/w^2)e^{-d^2/w^2}$$), computed by numerical integration; the overlap of the two modes themselves is $$6\times10^{-17}$$, zero to rounding. Centred, it would put nothing into the odd mode.

</div>

Used in: [Chapter 3]({% link chapters/03_gaussian.md %}) (mode overlap and coupling), [Chapter 8]({% link chapters/08_bends.md %}) (bend–straight junctions), [Chapter 16]({% link chapters/16_gc.md %})–[18]({% link chapters/18_fiberarrays.md %}) (fibre coupling), [Chapter 34]({% link chapters/34_simulators.md %}) (mode monitors and EME).

## G.8 Basic statistics

Fabricated devices scatter, and statistics describes by how much. For $$N$$ measurements $$x_i$$ the **mean** is $$\bar{x} = \sum x_i/N$$ and the **standard deviation** $$s = \sqrt{\sum(x_i - \bar{x})^2/(N - 1)}$$; its square is the variance. Variances of independent contributions add: if $$y = a\,u + b\,v$$, then $$\sigma_y^2 = a^2\sigma_u^2 + b^2\sigma_v^2$$. Many quantities that are sums of small independent effects follow a **Gaussian** (normal) distribution, which puts 68.3 % of values within ±1σ of the mean, 95.4 % within ±2σ and 99.7 % within ±3σ; the cumulative function $$\Phi$$ gives the fraction below any value, and a yield is a difference of two values of $$\Phi$$ ([Appendix A]({% link appendices/a_formulas.md %})).

**Monte Carlo** analysis replaces formulas by sampling: draw random values of every uncertain input from its distribution, compute the result for each draw, and count. It handles any model, nonlinear or not. Its price is noise: a fraction $$Y$$ estimated from $$N$$ draws has a standard error $$\sqrt{Y(1 - Y)/N}$$, and a mean has $$\sigma/\sqrt{N}$$, so halving the error costs four times the draws.

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.8 · How many rings land on their channel?</div>

A ring's resonance moves by 0.586 nm per nm of width and 1.376 nm per nm of thickness ([Chapter 39]({% link chapters/39_variation.md %})). Suppose the width varies at random with σ = 1.5 nm and the thickness with σ = 1.0 nm, independently. Then $$\sigma_\lambda = \sqrt{(0.586 \times 1.5)^2 + (1.376 \times 1.0)^2} = 1.63$$ nm, and the fraction within ±1.6 nm (half a 3.2 nm channel spacing) is $$2\Phi(1.6/1.63) - 1 = 67.3$$ %. A Monte Carlo of 1000 dies drawn from the same distributions gives a mean shift of −0.014 nm, a standard deviation of 1.69 nm and 65.9 ± 1.5 % inside: consistent, within its own noise. Narrowing the error to ±0.5 % would take about 8800 dies.

</div>

Used in: [Chapter 31]({% link chapters/31_reliability.md %}) (lifetime distributions), [Chapter 32]({% link chapters/32_design.md %}) (corners, Monte Carlo and yield), [Chapter 39]({% link chapters/39_variation.md %}) (process variation), [Chapter 41]({% link chapters/41_analysis.md %}) (fitting and wafer statistics), [Chapter 22]({% link chapters/22_pd.md %}) and [Chapter 42]({% link chapters/42_links.md %}) (noise and bit-error ratio).

## G.9 Units and constants

The tutorial uses SI units with the prefixes of the scale at hand: lengths in nanometres and micrometres, frequencies in terahertz and gigahertz, times in femtoseconds and picoseconds, powers in milliwatts and dBm. Simulators often set $$c = 1$$ and measure time in µm/c, the time light takes to cross a micrometre. Material constants are in [Appendix B]({% link appendices/b_materials.md %}).

| Constant or conversion | Value |
|---|---|
| Speed of light $$c$$ | 299 792 458 m/s; 1 µm/c = 3.336 fs |
| Planck constant $$h$$ | 6.626 × 10⁻³⁴ J·s |
| Elementary charge $$q$$ | 1.602 × 10⁻¹⁹ C |
| Boltzmann constant $$k$$ | 1.381 × 10⁻²³ J/K; $$kT/q$$ = 25.85 mV at 300 K |
| Vacuum permittivity and permeability | $$\varepsilon_0$$ = 8.854 × 10⁻¹² F/m, $$\mu_0$$ = 1.2566 × 10⁻⁶ H/m |
| Impedance of free space $$\eta_0$$ | 376.73 Ω |
| Frequency and photon energy at 1550 nm | 193.41 THz; 0.7999 eV ($$E = 1.2398/\lambda[\mu\mathrm{m}]$$ eV) |
| Wavelength and frequency intervals | $$\Delta\lambda = \lambda^2\Delta\nu/c$$: 100 GHz = 0.801 nm, 1 nm = 124.8 GHz at 1550 nm |
| Loss | $$\alpha\,[\mathrm{dB/cm}] = 4.343\,\alpha\,[\mathrm{cm^{-1}}]$$; 2 dB/cm = 0.4605 cm⁻¹ |

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example G.9 · Photons in a milliwatt</div>

A 1550 nm photon carries $$h\nu = 0.7999$$ eV $$= 1.28\times10^{-19}$$ J, so 1 mW is $$7.80\times10^{15}$$ photons per second. A photodiode that turns every photon into one electron gives $$q/(h\nu) = 1.250$$ A/W, the upper limit on its responsivity ([Chapter 22]({% link chapters/22_pd.md %})). Channels 100 GHz apart are 0.801 nm apart at 1550 nm; a 3.2 nm spacing is 400 GHz.

</div>

Used in: every chapter; especially [Chapter 1]({% link chapters/01_why.md %}), [Chapter 15]({% link chapters/15_wdm.md %}) (channel grids), [Chapter 22]({% link chapters/22_pd.md %}) (responsivity), [Chapter 23]({% link chapters/23_emission.md %}) (photon energies) and [Chapter 34]({% link chapters/34_simulators.md %}) (simulation units).
