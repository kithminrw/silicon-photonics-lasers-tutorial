---
title: "F. Symbols"
parent: Appendices
nav_order: 6
permalink: /appendices/f/
---

# Appendix F. Symbols

The symbols of the tutorial and what each means where it is used. Photonics borrows from electromagnetics, semiconductor physics, heat transfer, statistics and communications, and those fields reuse the same few letters, so several symbols mean different things in different chapters. Each chapter defines its symbols at first use; this page collects them, with the chapters in brackets.
{: .chapterlead }

## Conventions

- **Time dependence.** Fields are written as $$\mathrm{Re}\{\mathbf{E}(\mathbf{r})\,e^{j\omega t}\}$$, so a wave travelling in $$+z$$ goes as $$e^{j(\omega t - \beta z)}$$, $$\partial/\partial t \to j\omega$$, and an absorbing index is $$\tilde n = n - j\kappa$$ ([Chapter 2]({% link chapters/02_em.md %})). Physics texts and several solvers use $$e^{-i\omega t}$$; change $$j$$ to $$-i$$ to convert.
- **Field and power.** Lower-case $$t$$, $$\kappa$$, $$r$$ and $$a$$ are field (amplitude) coefficients; their squares are power fractions. $$T$$ and $$R$$ are power transmission and reflection.
- **Decibels.** Power ratios in dB are $$10\log_{10}$$; field ratios such as $$\lvert S_{21}\rvert$$ use $$20\log_{10}$$. Loss coefficients are given in cm⁻¹ for $$\alpha$$ and in dB/cm with a unit, $$\alpha_\mathrm{dB} = 4.343\,\alpha$$.
- **Indices.** $$n_\mathrm{eff}$$ sets phase (resonance positions, Bragg wavelengths); $$n_g$$ sets spacing (free spectral range, delay). Using one where the other belongs is a common mistake ([Chapter 11]({% link chapters/11_mzi.md %})).

## Latin letters

| Symbol | Meaning | Chapters |
|---|---|---|
| $$A$$ | area of a detector; amplifier gain (receiver front end) | 22 |
| $$A$$, $$B$$, $$C$$ | Shockley–Read–Hall, radiative and Auger recombination coefficients | 24–26 |
| $$A$$ | single-pass power transmission of a cavity | 14 |
| $$A$$ | area of a receiving aperture; plate area of an actuator | 47; 46 |
| $$A_{21}$$, $$B_{12}$$, $$B_{21}$$ | Einstein coefficients of spontaneous and stimulated transitions | 23 |
| $$A_\mathrm{eff}$$ | effective mode area (nonlinearity) | 7, 44 |
| $$a$$ | mode amplitude (coupled-mode theory); incident wave at a port (S-parameters) | 9, 12 |
| $$a$$ | field transmission of one arm (MZI); of one round trip (ring) | 11, 13 |
| $$a$$ | core radius of a fibre | 3 |
| $$a$$ | side of a square pad | 48 |
| $$a$$ | differential gain $$\partial g/\partial N$$ | 26, 29 |
| $$B$$ | bit rate; chirp bandwidth of an FMCW laser | 42, 43, 47 |
| $$b$$ | normalised propagation constant ($$b$$–$$V$$ diagram); outgoing wave at a port | 3, 5, 12 |
| $$c_m$$, $$\eta_m$$ | amplitude and power share of mode $$m$$ when light is launched into a guide | 5 |
| CAR | coincidence-to-accidental ratio of a photon-pair source | 45 |
| $$C$$, $$C'$$ | capacitance; heat capacity per unit length | 20–22, 19 |
| $$D$$ | electric displacement | 2 |
| $$D$$ | dispersion parameter, ps/(nm·km) | 2, 6 |
| $$D$$ | directionality of a grating coupler | 16 |
| $$D$$ | D-factor of a laser's modulation response, GHz/√mA | 26 |
| $$D$$ | duty cycle of a switched circuit; width of an aperture | 46; 47 |
| $$d$$ | thickness of a slab | 5 |
| $$F$$ | figure of merit of an optimisation; fidelity of a quantum operation | 34; 45 |
| $$f$$ | frequency; duty cycle of a grating | all; 14, 16 |
| $$G'$$ | thermal conductance per unit length, W/(m·K) | 19 |
| $$g$$ | gain per unit length (material, or modal as $$\Gamma g$$) | 24–29 |
| $$g(\nu)$$ | lineshape of a transition | 23 |
| $$g_0$$ | constant of the logarithmic gain fit; unsaturated gain of an SOA | 25; 29 |
| $$g$$ | gap between waveguides | 9, 13, 32 |
| $$g$$ | growth factor per FDTD time step | 34 |
| $$K$$ | Bloch wavenumber; fringe contrast | 14 |
| $$K$$ | grating vector $$2\pi/\Lambda$$ | 16 |
| $$K$$ | power coupling of a switch cell’s couplers; number of columns | 46; 48 |
| $$k_0$$ | free-space wavenumber $$2\pi/\lambda$$ | all |
| $$k$$ | Boltzmann's constant (also $$k_B$$); ionisation ratio of an APD | 22 |
| $$k$$ | thermal conductivity | 19, 30 |
| $$k$$ | spring constant | 46 |
| $$L$$ | a length: coupler straight section, ring circumference, grating length, device length | 9, 13, 14, 20–21 |
| $$L_B$$ | polarisation beat length of a birefringent fibre, $$\lambda/\Delta n$$ | 3 |
| $$L_\pi$$, $$L_x$$ | MMI beat length; directional-coupler cross-over length | 9, 10 |
| $$L_c$$ | correlation length of sidewall roughness; coherence length of SHG | 7 |
| $$M$$, $$M^2$$ | magnification of a lens; beam-quality factor | 3 |
| $$N$$ | carrier density | 20, 24–26 |
| $$N$$ | number of emitters, MZIs, channels or ports of a switch; $$N_\lambda$$ number of lasers or wavelengths | 42, 43, 46–48 |
| $$n$$, $$\tilde n$$ | refractive index; complex index $$n - j\kappa$$ | 2 |
| $$n_\mathrm{eff}$$, $$n_g$$ | effective and group index of a mode | 5 onwards |
| $$n_2$$ | index of the cladding or substrate (slab, Fresnel) | 2, 3, 5 |
| $$n_2$$ | Kerr coefficient, m²/W | 7, 44 |
| $$n_i$$ | intrinsic carrier density of silicon | 20 |
| $$n_\parallel$$, $$n_\perp$$ | effective-medium indices of a subwavelength grating for fields along and across its layers | 14 |
| $$n_c$$ | index of the analyte (cladding) in a sensor | 43 |
| $$\Delta N$$, $$\Delta P$$ | changes of electron and hole density ($$\Delta P$$ is not a power) | 20 |
| $$P$$ | power; hole density in the Soref–Bennett relations | all; 20 |
| $$P_\mathrm{th}$$ | parametric (comb) threshold of a ring | 44 |
| $$Q$$ | quality factor of a resonator ($$Q_L$$ loaded, $$Q_i$$ intrinsic) | 13 onwards |
| $$Q$$ | Q factor of a bit-error ratio | 22, 42 |
| $$Q$$ | stored charge | 20, 21 |
| $$R$$, $$R_F$$ | power reflectance; Fresnel reflectance of a facet | 2, 14, 25 |
| $$R$$ | radius of a ring or bend | 8, 13, 35 |
| $$R$$ | range of a target; $$R_\lambda$$ bit rate of one wavelength | 47; 48 |
| $$R(N)$$, $$R(t)$$ | recombination rate; surviving fraction in reliability | 24–26, 31 |
| $$\mathcal{R}$$ | responsivity, A/W | 22, 42 |
| $$r$$, $$t$$ | field reflection and transmission at an interface | 2 |
| $$S$$ | photon density | 25, 26 |
| $$S$$, $$S_{ij}$$ | scattering matrix and its elements | 12 |
| $$S$$, $$s$$ | Courant number; FDTD stability value | 34 |
| $$S$$ | sensitivity of a sensor, nm/RIU | 43 |
| $$S$$ | data rate of a switch in one direction | 48 |
| $$T$$ | temperature; $$T_0$$ characteristic temperature of a laser | all; 25, 30 |
| $$T$$ | power transmission; device-hours of a life test | 21, 35; 31 |
| $$T$$ | wave-cascading (transfer) matrix of a two-port | 12 |
| $$T$$ | time of one sweep; $$T_\mathrm{hold}$$, $$T_\mathrm{switch}$$ times of a circuit switch | 47; 46 |
| $$t$$ | field through-coefficient of a coupler | 9, 11, 13 |
| $$t$$ | thickness: silicon film, buried oxide | 32, 35, 39; 16 |
| $$V$$ | voltage; $$V_\pi$$ half-wave voltage, $$V_\pi L$$ its product with length | 20–22 |
| $$V$$ | normalised frequency: for a fibre with the core radius $$a$$ (single-mode below 2.405), for a slab with the full thickness $$d$$ (single-mode below π) | 3, 5 |
| $$V$$ | volume of an active region | 25, 26 |
| $$W$$, $$w$$ | width of a waveguide or MMI; depletion width $$W_d$$ | 10, 20, 32, 39 |
| $$W$$ | edge taken by fibres | 48 |
| $$w$$, $$w_0$$ | beam radius and waist (1/e² intensity) | 3, 18 |
| $$w$$ | normalised cladding decay constant in the fibre's LP equation; $$w_P$$ Petermann's mode radius | 3 |

## Greek letters

| Symbol | Meaning | Chapters |
|---|---|---|
| $$\alpha$$ | power loss coefficient, cm⁻¹ | 7, 13, 14, 43 |
| $$\alpha$$ | linewidth-enhancement (Henry) factor | 26, 27 |
| $$\alpha$$ | strength of a grating coupler (a field rate); tilt angle | 16; 17 |
| $$\alpha$$ | thermal expansion coefficient | 30 |
| $$\beta$$ | propagation constant $$2\pi n_\mathrm{eff}/\lambda$$ | 2, 5, 9, 33, 34 |
| $$\beta$$ | spontaneous-emission factor | 25, 26 |
| $$\beta_2$$, $$\beta_\mathrm{TPA}$$ | group-velocity dispersion; two-photon absorption coefficient | 6; 7, 44 |
| $$\Gamma$$ | confinement factor of a mode in a region | 5, 24–29 |
| $$\Gamma$$ | overlap of the optical mode with an applied field (electro-optic) | 20, 21 |
| $$\Gamma$$ | channel-noise factor of a transistor | 22 |
| $$\Gamma$$ | reflection coefficient of an RF line or load | 12 |
| $$\gamma$$ | transverse decay constant of the evanescent field | 5 |
| $$\gamma$$ | gain coefficient of a transition | 23 |
| $$\gamma$$ | damping rate; nonlinear parameter $$2\pi n_2/(\lambda A_\mathrm{eff})$$ | 26, 34; 44 |
| $$\delta$$ | phase mismatch $$(\beta_1 - \beta_2)/2$$; detuning from the Bragg condition $$\beta - \pi/\Lambda$$ | 9; 14 |
| $$\delta$$ | relative phase of two field components | 2 |
| $$\delta$$ | fractional phase-velocity error of the FDTD grid | 34 |
| $$\Delta\nu$$ | linewidth of a laser; locking bandwidth | 26; 27 |
| $$\Delta_i$$ | cell size along axis $$i$$ | 34 |
| $$\varepsilon$$ | permittivity; strain | all; 30 |
| $$\eta$$ | wave impedance $$\sqrt{\mu/\varepsilon}$$ | 2 |
| $$\eta$$ | power coupling efficiency (an overlap) | 3, 8, 17, 18, 30 |
| $$\eta$$, $$\eta_i$$, $$\eta_d$$ | slope efficiency; internal and differential efficiency of a laser | 25, 30 |
| $$\eta$$ | normalised conversion efficiency of SHG | 7, 44 |
| $$\theta$$ | angle; $$\theta_B$$ Brewster's, $$\theta_c$$ critical | 2 |
| $$\theta$$ | coupling angle of a coupler ($$\kappa = \sin\theta$$); beam angle of a grating coupler; tilt | 11; 16; 18 |
| $$\kappa$$ | extinction coefficient, the imaginary part of the index | 2 |
| $$\kappa$$ | transverse wavenumber in a slab's film, $$k_0\sqrt{n_1^2 - n_\mathrm{eff}^2}$$ | 5 |
| $$\kappa$$ (also $$\kappa_9$$) | coupling coefficient per unit length of two waveguides | 9 |
| $$\kappa$$ | field cross-coupling of a coupler, $$\sin(\kappa_9 L)$$, with $$t^2 + \kappa^2 = 1$$ | 9, 11, 13, 15, 33 |
| $$\kappa$$ | coupling coefficient of a grating (forward to backward); $$\kappa L$$ of a DFB | 14, 27 |
| $$\kappa$$ | curvature of a bimetal strip | 30 |
| $$\Lambda$$ | period of a grating; poling period of a frequency doubler | 14, 16; 44 |
| $$\lambda$$ | wavelength (in vacuum unless stated) | all |
| $$\lambda$$ | failure rate | 31 |
| $$\mu$$ | mean photon number of a weak pulse | 45 |
| $$\sigma$$ | standard deviation | 39 |
| $$\sigma$$ | 0 or 1 in the MMI beat-length formula | 10 |
| $$\tau$$ | thermal time constant; pulse width of a mode-locked laser | 19; 27 |
| $$\tau$$ | carrier lifetime; photon lifetime; energy decay time $$Q/\omega$$ | 21, 26; 21, 26; 34 |
| $$\chi^{(2)}$$, $$\chi^{(3)}$$ | second- and third-order susceptibilities | 44 |
| $$\phi$$, $$\Phi$$ | phase; total phase of a filter stage | all; 11 |
| $$\rho$$ | product of two reflections and the transmission between them (ripple) | 12, 14 |
| $$\psi$$ | orientation of a polarisation ellipse; electrostatic potential | 2; 20 |
| $$\zeta$$ | exponent of the recombination rate, $$R \propto N^\zeta$$ | 25 |
| $$\omega$$ | angular frequency; $$\tilde\omega$$ the FDTD grid's effective frequency | all; 34 |

See also the [formula sheet]({% link appendices/a_formulas.md %}) and the [glossary]({% link appendices/c_glossary.md %}).
