---
title: "A. Formula Sheet"
parent: Appendices
nav_order: 1
permalink: /appendices/a/
---

# Appendix A. Formula Sheet

The key equations of the tutorial on one page, in the notation used throughout, with the chapter that derives each. [Appendix F]({% link appendices/f_symbols.md %}) lists what each symbol means, chapter by chapter.
{: .chapterlead }

## Units and power

| Quantity | Formula | Chapter |
|---|---|---|
| Power in dBm | $$P_\mathrm{dBm} = 10\log_{10}(P/1\ \mathrm{mW})$$ | [1]({% link chapters/01_why.md %}) |
| Loss in dB | $$L_\mathrm{dB} = 10\log_{10}(P_\mathrm{in}/P_\mathrm{out})$$ | [1]({% link chapters/01_why.md %}) |
| Optical modulation amplitude | $$\mathrm{OMA} = 2P_\mathrm{avg}(\mathrm{ER} - 1)/(\mathrm{ER} + 1)$$ | [1]({% link chapters/01_why.md %}), [21]({% link chapters/21_modulators.md %}) |
| Loss conversion | $$\alpha\ [\mathrm{dB/cm}] = 4.343\,\alpha\ [\mathrm{cm^{-1}}]$$ | [7]({% link chapters/07_loss.md %}) |
| Photon energy | $$E = hc/\lambda = 1.2398/\lambda[\mu\mathrm{m}]\ \mathrm{eV}$$ | [23]({% link chapters/23_emission.md %}) |

## Waves, interfaces and beams

| Quantity | Formula | Chapter |
|---|---|---|
| Fresnel reflection, normal incidence | $$R = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2$$ | [2]({% link chapters/02_em.md %}) |
| Critical angle | $$\sin\theta_c = n_2/n_1$$ | [2]({% link chapters/02_em.md %}) |
| Gaussian beam radius | $$w(z) = w_0\sqrt{1 + (z/z_R)^2}, \quad z_R = \pi nw_0^2/\lambda$$ | [3]({% link chapters/03_gaussian.md %}) |
| Coupling of two Gaussian modes | $$\eta = \left(\frac{2w_1w_2}{w_1^2 + w_2^2}\right)^2 e^{-2d^2/(w_1^2 + w_2^2)}$$ | [3]({% link chapters/03_gaussian.md %}), [18]({% link chapters/18_fiberarrays.md %}) |
| 1 dB lateral tolerance | $$d_\mathrm{1dB} = \sqrt{0.115\,(w_1^2 + w_2^2)}$$ | [18]({% link chapters/18_fiberarrays.md %}) |

## Waveguides

| Quantity | Formula | Chapter |
|---|---|---|
| Slab V-number | $$V = k_0d\sqrt{n_1^2 - n_2^2}$$ | [5]({% link chapters/05_slab.md %}) |
| Single-mode slab (symmetric) | $$d < \lambda/(2\sqrt{n_1^2 - n_2^2})$$ | [5]({% link chapters/05_slab.md %}) |
| Evanescent decay | $$\gamma = k_0\sqrt{n_\mathrm{eff}^2 - n_2^2}$$ | [5]({% link chapters/05_slab.md %}) |
| Group index | $$n_g = n_\mathrm{eff} - \lambda\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}\lambda$$ | [6]({% link chapters/06_soi.md %}) |
| Resonance shift from fabrication | $$\Delta\lambda = (\lambda/n_g)(\partial_W n_\mathrm{eff}\,\Delta W + \partial_t n_\mathrm{eff}\,\Delta t)$$ | [6]({% link chapters/06_soi.md %}), [39]({% link chapters/39_variation.md %}) |
| Two-photon absorption | $$\alpha_\mathrm{TPA} = \beta_\mathrm{TPA}I$$ | [7]({% link chapters/07_loss.md %}) |

## Couplers, interferometers, rings and gratings

| Quantity | Formula | Chapter |
|---|---|---|
| Cross-over length | $$L_x = \lambda/(2\Delta n) = \pi/(2\kappa)$$ | [9]({% link chapters/09_couplers.md %}) |
| Coupler power transfer | $$P_\mathrm{cross} = \sin^2(\pi L/2L_x)$$ | [9]({% link chapters/09_couplers.md %}) |
| MMI beat length | $$L_\pi = 4n_rW_e^2/(3\lambda)$$ | [10]({% link chapters/10_mmi.md %}) |
| Interferometer FSR | $$\mathrm{FSR} = \lambda^2/(n_g\,\Delta L)$$ | [11]({% link chapters/11_mzi.md %}) |
| MZI transmission | $$T = \cos^2(\Delta\phi/2)$$ | [11]({% link chapters/11_mzi.md %}), [21]({% link chapters/21_modulators.md %}) |
| Ring FSR | $$\mathrm{FSR} = \lambda^2/(n_gL)$$ | [13]({% link chapters/13_rings.md %}) |
| All-pass ring | $$T = \frac{a^2 - 2at\cos\phi + t^2}{1 - 2at\cos\phi + a^2t^2}$$ | [13]({% link chapters/13_rings.md %}) |
| Ring linewidth | $$\Delta\lambda = \frac{(1 - at)\lambda^2}{\pi n_gL\sqrt{at}}, \quad Q = \lambda/\Delta\lambda$$ | [13]({% link chapters/13_rings.md %}) |
| Intrinsic Q | $$Q_i = 2\pi n_g/(\lambda\alpha)$$ | [13]({% link chapters/13_rings.md %}) |
| Bragg wavelength | $$\lambda_B = 2n_\mathrm{eff}\Lambda$$ | [14]({% link chapters/14_bragg.md %}) |
| Bragg peak reflectivity | $$R = \tanh^2(\kappa L)$$ | [14]({% link chapters/14_bragg.md %}) |
| Bragg stop band ($$\kappa L \gg 1$$) | $$\Delta\lambda \approx \lambda^2\kappa/(\pi n_g)$$ | [14]({% link chapters/14_bragg.md %}) |
| Fabry–Pérot transmission | $$T = \frac{(1 - R_1)(1 - R_2)A}{(1 - \rho)^2 + 4\rho\sin^2(\phi/2)}, \quad \rho = \sqrt{R_1R_2}\,A$$ | [14]({% link chapters/14_bragg.md %}) |
| Fabry–Pérot FSR and finesse | $$\mathrm{FSR} = \lambda^2/(2n_gL), \quad F = \frac{\pi}{2\arcsin[(1 - \rho)/(2\sqrt{\rho})]} \approx \frac{\pi\sqrt{\rho}}{1 - \rho}$$ | [14]({% link chapters/14_bragg.md %}) |
| Bragg-mirror penetration depth | $$L_p = \tanh(\kappa L_g)/(2\kappa), \quad L_\mathrm{eff} = L + L_{p1} + L_{p2}$$ | [14]({% link chapters/14_bragg.md %}) |
| Fringe contrast and loss (Fabry–Pérot method) | $$K = 2\rho/(1 + \rho^2), \quad \alpha = \ln(R/\rho)/L$$ | [14]({% link chapters/14_bragg.md %}) |
| Second-harmonic power (undepleted, phase-matched) | $$P_{2\omega} = \eta\,P_\omega^2L^2$$; coherence length $$L_c = \lambda/[4(n_{2\omega} - n_\omega)]$$ | [7]({% link chapters/07_loss.md %}) |
| Vernier FSR | $$\mathrm{FSR}_V = \mathrm{FSR}_1\mathrm{FSR}_2/\lvert\mathrm{FSR}_1 - \mathrm{FSR}_2\rvert$$ | [27]({% link chapters/27_tunable.md %}) |

## S-parameters and reflections

| Quantity | Formula | Chapter |
|---|---|---|
| Insertion loss and return loss | $$\mathrm{IL} = -20\log_{10}\lvert S_{21}\rvert, \quad \mathrm{RL} = -20\log_{10}\lvert S_{11}\rvert$$ | [12]({% link chapters/12_sparams.md %}) |
| Reciprocal network; lossless network | $$S_{12} = S_{21}; \quad S^\dagger S = I$$ | [12]({% link chapters/12_sparams.md %}) |
| Transmission of two blocks in series | $$S_{21} = \frac{S_{21}^AS_{21}^B}{1 - S_{22}^AS_{11}^B}$$ | [12]({% link chapters/12_sparams.md %}) |
| Reflection of two blocks in series | $$S_{11} = S_{11}^A + \frac{S_{21}^AS_{12}^AS_{11}^B}{1 - S_{22}^AS_{11}^B}$$ | [12]({% link chapters/12_sparams.md %}) |
| Ripple between two reflections, peak to peak | $$\Delta_\mathrm{pp} = 20\log_{10}\frac{1 + \rho}{1 - \rho} \approx 17.4\,\rho\ \mathrm{dB}, \quad \rho = \lvert S_{22}^A\rvert\,\lvert S_{11}^B\rvert\,A$$, with $$A$$ the single-pass power transmission between them | [12]({% link chapters/12_sparams.md %}) |
| Period of the ripple | $$\Delta\lambda = \lambda^2/(2n_gL), \quad \Delta f = c/(2n_gL)$$ | [12]({% link chapters/12_sparams.md %}) |
| Depth resolution of a reflectometer (OFDR) sweeping a band $$B$$ | $$\delta z = c/(2n_gB)$$ | [12]({% link chapters/12_sparams.md %}) |

## Coupling to fibres

| Quantity | Formula | Chapter |
|---|---|---|
| Grating-coupler phase matching | $$n_\mathrm{eff} - \sin\theta_\mathrm{air} = \lambda/\Lambda$$ | [16]({% link chapters/16_gc.md %}) |
| BOX directionality period | $$\Delta t = \lambda/(2n_\mathrm{ox}\cos\theta_\mathrm{ox})$$ | [16]({% link chapters/16_gc.md %}) |
| Grating-coupler angular dispersion | $$\mathrm{d}\theta/\mathrm{d}\lambda = -(n_g - \sin\theta)/(\lambda\cos\theta)$$ | [16]({% link chapters/16_gc.md %}) |
| Butt coupling (elliptical mode) | $$\eta = 4/[(w_x/w_f + w_f/w_x)(w_y/w_f + w_f/w_y)]$$ | [17]({% link chapters/17_edge.md %}) |
| 1 dB lateral offset of two Gaussian modes | $$d_\mathrm{1dB} = \sqrt{0.115\,(w_1^2 + w_2^2)}$$ | [18]({% link chapters/18_fiberarrays.md %}) |
| Facet-lens length (waist $$w_0$$ to $$W$$) | $$L = z_R\sqrt{(W/w_0)^2 - 1}, \quad z_R = \pi n w_0^2/\lambda$$ | [18]({% link chapters/18_fiberarrays.md %}) |
| Expanded-beam 1 dB tolerances | $$d = 0.48\,W, \quad \theta = 0.153\,\lambda/W, \quad g = 1.02\,\pi W^2/\lambda$$ | [18]({% link chapters/18_fiberarrays.md %}), [40]({% link chapters/40_testing.md %}) |
| Astigmatism (one direction defocused by Δz) | $$\eta_\mathrm{1D} = [1 + (\Delta z/2z_R)^2]^{-1/2}$$ | [17]({% link chapters/17_edge.md %}), [25]({% link chapters/25_fp.md %}) |

## Active devices

| Quantity | Formula | Chapter |
|---|---|---|
| Thermal resonance drift | $$\mathrm{d}\lambda/\mathrm{d}T = (\lambda/n_g)\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T$$ | [19]({% link chapters/19_thermal.md %}) |
| Heater power for π | $$P_\pi = \lambda G'/(2\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T)$$ | [19]({% link chapters/19_thermal.md %}) |
| Plasma dispersion (Si, 1550 nm) | $$\Delta n = -(8.8\times10^{-22}\Delta N + 8.5\times10^{-18}\Delta P^{0.8})$$ | [20]({% link chapters/20_eo.md %}) |
| Free-carrier absorption (Si) | $$\Delta\alpha = 8.5\times10^{-18}\Delta N + 6.0\times10^{-18}\Delta P\ \ \mathrm{cm^{-1}}$$ | [20]({% link chapters/20_eo.md %}) |
| Depletion width | $$W = \sqrt{2\varepsilon(V_{bi} + V)(N_A + N_D)/(qN_AN_D)}$$ | [20]({% link chapters/20_eo.md %}) |
| Pockels effect | $$\Delta n = -\tfrac{1}{2}n^3rE, \quad V_\pi L = \lambda g/(n^3r\Gamma)$$ | [20]({% link chapters/20_eo.md %}) |
| Capacitive modulator energy (NRZ) | $$E_\mathrm{bit} \approx \tfrac{1}{4}CV_{pp}^2$$ | [21]({% link chapters/21_modulators.md %}) |
| Photon-lifetime bandwidth of a ring | $$f \approx c/(\lambda Q_L)$$ | [21]({% link chapters/21_modulators.md %}) |
| Responsivity | $$\mathcal{R} = \eta q\lambda/(hc) \approx \eta\,\lambda[\mu\mathrm{m}]/1.24\ \mathrm{A/W}$$ | [22]({% link chapters/22_pd.md %}) |
| Photodiode bandwidth | $$f^{-2} \approx f_t^{-2} + f_{RC}^{-2}, \quad f_t \approx 0.45v_\mathrm{sat}/d$$ | [22]({% link chapters/22_pd.md %}) |
| Bit-error ratio | $$\mathrm{BER} = \tfrac{1}{2}\mathrm{erfc}(Q/\sqrt{2}), \quad Q = (I_1 - I_0)/(\sigma_1 + \sigma_0)$$ | [22]({% link chapters/22_pd.md %}) |
| APD excess noise | $$F = kM + (1 - k)(2 - 1/M)$$ | [22]({% link chapters/22_pd.md %}) |

## Lasers and amplifiers

| Quantity | Formula | Chapter |
|---|---|---|
| Einstein relations | $$B_{12} = B_{21}, \quad A_{21}/B_{21} = 8\pi n^3h\nu^3/c^3$$ | [23]({% link chapters/23_emission.md %}) |
| Gain coefficient | $$\gamma = \sigma(N_2 - N_1), \quad \sigma = \lambda^2g(\nu)/(8\pi n^2\tau_{sp})$$ | [23]({% link chapters/23_emission.md %}) |
| Bernard–Duraffourg condition | $$E_g < h\nu < E_{Fc} - E_{Fv}$$ | [24]({% link chapters/24_gain.md %}) |
| Recombination | $$R(N) = AN + BN^2 + CN^3$$ | [24]({% link chapters/24_gain.md %}) |
| Threshold | $$\Gamma g_\mathrm{th} = \alpha_i + \frac{1}{2L}\ln\frac{1}{R_1R_2}$$ | [25]({% link chapters/25_fp.md %}) |
| Threshold current | $$I_\mathrm{th} = qVR(N_\mathrm{th})/\eta_i$$ | [25]({% link chapters/25_fp.md %}) |
| Differential efficiency | $$\eta_d = \eta_i\alpha_m/(\alpha_i + \alpha_m)$$ | [25]({% link chapters/25_fp.md %}) |
| Mode spacing | $$\Delta\lambda = \lambda^2/(2n_gL)$$ | [25]({% link chapters/25_fp.md %}) |
| Gain below threshold (Hakki–Paoli) | $$\sqrt{R_1R_2}\,G = (\sqrt{r} - 1)/(\sqrt{r} + 1)$$, $$r$$ = peak-to-valley ratio | [14]({% link chapters/14_bragg.md %}), [25]({% link chapters/25_fp.md %}) |
| Temperature dependence | $$I_\mathrm{th}(T) = I_\mathrm{th,0}\,e^{\Delta T/T_0}$$ | [25]({% link chapters/25_fp.md %}) |
| Relaxation-oscillation frequency | $$f_r = \frac{1}{2\pi}\sqrt{v_gaS/[\tau_p(1 + \varepsilon S)]}$$ | [26]({% link chapters/26_dynamics.md %}) |
| K-factor and maximum bandwidth | $$K = 4\pi^2(\tau_p + \varepsilon/v_ga), \quad f_\mathrm{max} = 2\pi\sqrt{2}/K$$ | [26]({% link chapters/26_dynamics.md %}) |
| Linewidth (Henry) | $$\Delta\nu = v_g^2h\nu g_\mathrm{th}n_{sp}\alpha_m(1 + \alpha^2)/(8\pi P_0)$$ | [26]({% link chapters/26_dynamics.md %}) |
| Self-heating | $$\Delta T = Z_\mathrm{th}(IV - P_\mathrm{out})$$ | [28]({% link chapters/28_lasersonsi.md %}) |
| SOA small-signal gain | $$G_0 = e^{(\Gamma g_0 - \alpha_i)L}$$ | [29]({% link chapters/29_soa.md %}) |
| Amplifier noise figure | $$F = 2n_{sp}(G - 1)/G \ge 2\ (3\ \mathrm{dB})$$ | [29]({% link chapters/29_soa.md %}) |
| SOA saturation power | $$P_\mathrm{sat} = h\nu A/(\Gamma a\tau)$$: grows with the mode area $$A/\Gamma$$ | [29]({% link chapters/29_soa.md %}), [25]({% link chapters/25_fp.md %}) |
| VCSEL oxide aperture (effective index) | $$\Delta n_\mathrm{eff}/n_\mathrm{eff} = \Delta\lambda/\lambda$$ (resonance shift under the oxide) | [25]({% link chapters/25_fp.md %}) |
| Mode-locked pulse train | $$f_\mathrm{rep} = c/(2n_gL), \quad \tau \ge 0.44/\Delta\nu, \quad P_\mathrm{peak}/P_\mathrm{mean} \approx 0.94/(f_\mathrm{rep}\tau)$$ | [27]({% link chapters/27_tunable.md %}) |

## Heat, stress and reliability

| Quantity | Formula | Chapter |
|---|---|---|
| Modal thermo-optic coefficient; thermal drift of a resonance | $$\mathrm{d}n_\mathrm{eff}/\mathrm{d}T = \sum_i (\partial n_\mathrm{eff}/\partial n_i)\,\mathrm{d}n_i/\mathrm{d}T, \quad \mathrm{d}\lambda/\mathrm{d}T = (\lambda/n_g)\,\mathrm{d}n_\mathrm{eff}/\mathrm{d}T$$ | [19]({% link chapters/19_thermal.md %}) |
| Dissipated power | $$P_\mathrm{diss} = IV - P_\mathrm{out} = I^2R_s + IV_j - P_\mathrm{out}$$ | [30]({% link chapters/30_thermal.md %}) |
| Spreading length (layer $$s$$ over an insulating layer $$b$$) | $$L_s = \sqrt{k_s t_s t_b/k_b}$$ | [30]({% link chapters/30_thermal.md %}) |
| Thermal impedance from the lasing wavelength | $$Z_\mathrm{th} = (\mathrm{d}\lambda/\mathrm{d}P_\mathrm{diss})/(\mathrm{d}\lambda/\mathrm{d}T)$$ | [30]({% link chapters/30_thermal.md %}) |
| Transient thermal impedance (Foster) | $$Z_\mathrm{th}(t) = \sum_i R_i(1 - e^{-t/\tau_i}), \quad Z_\mathrm{th}(f) = \sum_i R_i/(1 + \mathrm{j}2\pi f\tau_i)$$ | [30]({% link chapters/30_thermal.md %}) |
| Self-consistent operating point | $$T = T_\mathrm{sink} + Z_\mathrm{th}[IV - P_\mathrm{out}], \quad P_\mathrm{out} = \eta(T)[I - I_\mathrm{th}(T)]$$ | [30]({% link chapters/30_thermal.md %}) |
| Thermal mismatch strain and stress | $$\varepsilon = (\alpha_\mathrm{sub} - \alpha_\mathrm{film})\Delta T, \quad \sigma = E\varepsilon/(1 - \nu)$$ | [30]({% link chapters/30_thermal.md %}) |
| Bow of a bonded pair (Timoshenko) | $$\delta = \kappa L^2/8$$, with $$\kappa$$ from the thicknesses, moduli and $$\Delta\alpha\,\Delta T$$ | [30]({% link chapters/30_thermal.md %}) |
| Loss from an offset between equal Gaussian modes | $$\eta = e^{-d^2/w^2}, \quad L \approx 4.34\,d^2/w^2\ \mathrm{dB}$$ | [30]({% link chapters/30_thermal.md %}) |
| Failure rate, FIT and the lognormal life | $$h = f/(1 - F), \quad F = \Phi[\ln(t/t_{50})/\sigma], \quad 1\ \mathrm{FIT} = 1\ \text{failure per}\ 10^9\ \mathrm{h}$$ | [31]({% link chapters/31_reliability.md %}) |
| Acceleration factor (temperature and current) | $$\mathrm{AF} = \exp[(E_a/k)(1/T_\mathrm{use} - 1/T_\mathrm{stress})]\,(I_\mathrm{stress}/I_\mathrm{use})^n$$ | [31]({% link chapters/31_reliability.md %}) |
| Upper bound on a random failure rate after $$r$$ failures in $$T$$ device-hours | $$\lambda < \chi^2(\mathrm{CL};\,2r + 2)/(2T)$$; for $$r = 0$$, $$-\ln(1 - \mathrm{CL})/T$$ | [31]({% link chapters/31_reliability.md %}) |
| Log-likelihood of a test with survivors | $$\ln\mathcal{L} = \sum_\text{fail} \ln[\varphi(z_i)/(\sigma t_i)] + \sum_\text{surv} \ln[1 - \Phi(z_T)], \quad z = (\ln t - \mu)/\sigma$$ | [31]({% link chapters/31_reliability.md %}) |
| Zero-failure test of $$n$$ units for a B-life | $$[1 - F(\mathrm{AF}\cdot T)]^n \le 1 - \mathrm{CL}$$ | [31]({% link chapters/31_reliability.md %}) |
| Fatigue (Coffin–Manson) | $$N_f \propto \Delta\varepsilon_p^{-c}, \quad c \approx 2$$ | [31]({% link chapters/31_reliability.md %}) |
| Temperature cycling (Norris–Landzberg) | $$N_\mathrm{use}/N_\mathrm{test} = (\Delta T_\mathrm{test}/\Delta T_\mathrm{use})^n (f_\mathrm{use}/f_\mathrm{test})^m \exp[(E_a/k)(1/T_\mathrm{max,use} - 1/T_\mathrm{max,test})]$$ | [31]({% link chapters/31_reliability.md %}) |
| Damp heat (Peck) | $$\mathrm{AF} = (\mathrm{RH}_\mathrm{test}/\mathrm{RH}_\mathrm{use})^{2.7} \exp[(0.79\ \mathrm{eV}/k)(1/T_\mathrm{use} - 1/T_\mathrm{test})]$$ | [31]({% link chapters/31_reliability.md %}) |
| Electromigration (Black) | $$\mathrm{MTTF} = A J^{-n} e^{E_a/kT}, \quad n \approx 2$$ | [31]({% link chapters/31_reliability.md %}) |
| Series system | $$h_\mathrm{module}(t) = \sum_i N_i h_i(t)$$ | [31]({% link chapters/31_reliability.md %}) |

## Design, simulation, layout and test

| Quantity | Formula | Chapter |
|---|---|---|
| Yield of a Gaussian performance between limits | $$Y = \Phi[(U - \mu)/\sigma] - \Phi[(L - \mu)/\sigma]$$ | [32]({% link chapters/32_design.md %}) |
| Yield from N simulated dies | standard error $$\sqrt{Y(1 - Y)/N}$$ | [32]({% link chapters/32_design.md %}) |
| FDTD time step (Courant limit) | $$\Delta t \le 1/(c\sqrt{1/\Delta x^2 + 1/\Delta y^2 + 1/\Delta z^2})$$ | [34]({% link chapters/34_simulators.md %}) |
| FDTD cost in 3D | memory $$\propto V/\Delta x^3$$, run time $$\propto VT/\Delta x^4$$ | [34]({% link chapters/34_simulators.md %}) |
| PML reflection | $$R(\theta) = \exp[-2n\cos\theta\,\sigma_\mathrm{max}d/(c(m + 1))]$$ | [34]({% link chapters/34_simulators.md %}) |
| GDSII coordinate range | $$x_\mathrm{max} = (2^{31} - 1)\,\delta$$ for a database unit $$\delta$$ | [36]({% link chapters/36_layout.md %}) |
| Sagitta and vertices per circle | $$s \approx R\theta^2/8, \quad N \approx \pi\sqrt{R/(2s_\mathrm{max})}$$ | [36]({% link chapters/36_layout.md %}) |
| Group index from a measured FSR | $$n_g = \lambda^2/(\mathrm{FSR}\cdot\Delta L)$$ (MZI), $$\lambda^2/(\mathrm{FSR}\cdot L)$$ (ring) | [41]({% link chapters/41_analysis.md %}) |

## Systems

| Quantity | Formula | Chapter |
|---|---|---|
| Coherent balanced detection (90° hybrid) | $$i_I = \mathcal{R}\sqrt{P_SP_\mathrm{LO}}\cos\Delta\phi, \quad i_Q = \mathcal{R}\sqrt{P_SP_\mathrm{LO}}\sin\Delta\phi$$ | [42]({% link chapters/42_links.md %}) |
| Link margin | $$P_\mathrm{launch} - \sum L_i - \sum \mathrm{penalties} - P_\mathrm{sens}$$ | [42]({% link chapters/42_links.md %}) |
| Ring sensor | $$S = (\lambda/n_g)\,\partial n_\mathrm{eff}/\partial n_c, \quad \mathrm{LOD} = 3\sigma_\lambda/S$$ | [43]({% link chapters/43_apps.md %}) |
| Phased-array steering | $$\sin\theta = \Delta\phi\,\lambda/(2\pi d)$$ | [43]({% link chapters/43_apps.md %}) |
| FMCW ranging | $$f_b = 2RB/(cT), \quad \Delta R = c/(2B)$$ | [43]({% link chapters/43_apps.md %}) |
| MZI mesh (rectangular) | $$N(N - 1)/2$$ MZIs and $$N$$ output phases: $$N^2$$ settings for any $$N\times N$$ unitary | [43]({% link chapters/43_apps.md %}) |
| Fourier-transform spectrometer | $$\delta\lambda \approx \lambda^2/(N n_g\Delta L)$$, about $$N/2$$ channels | [43]({% link chapters/43_apps.md %}) |
| Sagnac effect | $$\Delta\phi = 8\pi NA\Omega/(\lambda c)$$; in a ring, $$\Delta\nu = 4A\Omega/(n_g\lambda P)$$ | [43]({% link chapters/43_apps.md %}) |

## Nonlinear photonics

| Quantity | Formula | Chapter |
|---|---|---|
| Kerr effect and nonlinear parameter | $$n = n_0 + n_2I, \quad \gamma = 2\pi n_2/(\lambda A_\mathrm{eff})$$ | [7]({% link chapters/07_loss.md %}), [44]({% link chapters/44_nonlinear.md %}) |
| Effective area | $$A_\mathrm{eff} = \frac{\left(\int S_z\,\mathrm{d}A\right)^2}{\int_\mathrm{core} S_z^2\,\mathrm{d}A}$$ | [44]({% link chapters/44_nonlinear.md %}) |
| Two-photon figure of merit | $$\mathrm{FOM}_\mathrm{TPA} = n_2/(\lambda\,\beta_\mathrm{TPA})$$ | [44]({% link chapters/44_nonlinear.md %}) |
| Peak nonlinear phase of a pulse | $$\phi_\mathrm{max} = \gamma P_0L_\mathrm{eff}, \quad L_\mathrm{eff} = (1 - e^{-\alpha L})/\alpha$$ | [44]({% link chapters/44_nonlinear.md %}) |
| Parametric gain of four-wave mixing | $$g = \sqrt{(\gamma P)^2 - (\kappa/2)^2}, \quad \kappa = \beta_2\Omega^2 + 2\gamma P$$; the peak is $$g = \gamma P$$ at $$\Omega^2 = 2\gamma P/\lvert\beta_2\rvert$$, for $$\beta_2 < 0$$ | [44]({% link chapters/44_nonlinear.md %}) |
| Build-up in an all-pass ring on resonance | $$B = \frac{P_\mathrm{circ}}{P_\mathrm{in}} = \frac{2\lambda}{\pi n_gL}\,\frac{Q_L^2}{Q_c}$$, or $$F/\pi$$ at critical coupling | [13]({% link chapters/13_rings.md %}), [44]({% link chapters/44_nonlinear.md %}) |
| Onset of thermal bistability | resonance shift at full stored power above 0.770 linewidths (FWHM) | [44]({% link chapters/44_nonlinear.md %}) |
| Parametric (comb) threshold of a ring | $$P_\mathrm{th} = \frac{\pi}{4}\,\frac{Q_c}{Q_L}\,\frac{n_g^2V}{n_2\,\lambda\,Q_L^2}, \quad V = A_\mathrm{eff}L$$ | [44]({% link chapters/44_nonlinear.md %}) |
| Poling period and efficiency of a frequency doubler | $$\Lambda = \frac{\lambda}{2(n_{2\omega} - n_\omega)}, \quad \eta = \frac{8\pi^2d_\mathrm{eff}^2}{\varepsilon_0c\,n_\omega^2n_{2\omega}\lambda^2A_\mathrm{ov}}, \quad d_\mathrm{eff} = (2/\pi)d_{33}$$ | [44]({% link chapters/44_nonlinear.md %}) |
| Phase-matching bandwidth of a frequency doubler (FWHM, pump) | $$\Delta\lambda = 0.443\,\lambda^2/(L\,\lvert n_{g,2\omega} - n_{g,\omega}\rvert)$$ | [44]({% link chapters/44_nonlinear.md %}) |

## Quantum photonics

| Quantity | Formula | Chapter |
|---|---|---|
| Photon number of a weak laser pulse | $$P(n) = e^{-\mu}\mu^n/n!$$ | [45]({% link chapters/45_quantum.md %}) |
| $$N$$ photons all survive $$k$$ components of loss $$\ell$$ dB | $$P_N = \eta^N = 10^{-Nk\ell/10}$$ | [45]({% link chapters/45_quantum.md %}) |
| Pair rate of a ring pumped on resonance | $$\mathcal{R} = \frac{\pi}{4}\,(\gamma P L)^2\,B^4\,\Delta\nu, \quad B = \frac{2\eta Q_L\lambda}{\pi n_gL}, \quad \Delta\nu = \frac{c}{\lambda Q_L}$$, so $$\mathcal{R} \propto P^2Q_L^3$$ | [45]({% link chapters/45_quantum.md %}) |
| Escape efficiency of a ring | $$\eta = Q_L/Q_c$$ | [45]({% link chapters/45_quantum.md %}) |
| Coincidence-to-accidental ratio | $$\mathrm{CAR} = \frac{\mathcal{R}\,\eta_s\eta_i}{(\mathcal{R}\eta_s + D)(\mathcal{R}\eta_i + D)\,\tau_w}$$ | [45]({% link chapters/45_quantum.md %}) |
| Hong–Ou–Mandel coincidences and visibility | $$P(1,1) = t^4 + \kappa^4 - 2t^2\kappa^2M, \quad V = \frac{2t^2\kappa^2 M_0}{t^4 + \kappa^4}$$ | [45]({% link chapters/45_quantum.md %}) |
| Visibility near a 50:50 split | $$V \approx 1 - 8\varepsilon^2$$ for $$\kappa^2 = 1/2 - \varepsilon$$ and identical photons | [45]({% link chapters/45_quantum.md %}) |
| Fidelity of an $$N$$-mode circuit | $$F = \lvert\mathrm{Tr}(U_0^\dagger U)\rvert^2/N^2$$; $$1 - F \approx 0.8N\sigma^2$$ for random phase errors $$\sigma$$ in a mesh | [45]({% link chapters/45_quantum.md %}) |

## Optical switching

| Quantity | Formula | Chapter |
|---|---|---|
| Duty cycle of a switched circuit | $$D = T_\mathrm{hold}/(T_\mathrm{hold} + T_\mathrm{switch})$$ | [46]({% link chapters/46_switching.md %}) |
| Leakage of a Mach–Zehnder cell in the cross state | $$x \approx (1 - 2K)^2 + \epsilon^2/4$$ | [46]({% link chapters/46_switching.md %}) |
| Leakage from loss in one arm | $$x = \left((1 - a)/2\right)^2$$ | [46]({% link chapters/46_switching.md %}) |
| Cells and stages of a Beneš network | $$(N/2)(2\log_2N - 1)$$ cells in $$2\log_2N - 1$$ stages | [46]({% link chapters/46_switching.md %}) |
| Penalty of in-band crosstalk (high extinction ratio) | $$\mathrm{PP}_\mathrm{xt} = 1/(1 - Q^2\varepsilon)$$ | [46]({% link chapters/46_switching.md %}) |
| Pull-in voltage | $$V_\mathrm{PI} = \sqrt{8kg^3/(27\varepsilon_0A)}$$ | [46]({% link chapters/46_switching.md %}) |
| Length of a phase-change film for π | $$L_\pi = \lambda/(2\Gamma\,\Delta n)$$ | [46]({% link chapters/46_switching.md %}) |

## Beam steering and LiDAR

| Quantity | Formula | Chapter |
|---|---|---|
| Echo power of a matt target | $$P_r = \eta P_t\,\rho A/(\pi R^2)$$ | [47]({% link chapters/47_beams.md %}) |
| Signal-to-noise ratio of a coherent LiDAR | $$\mathrm{SNR} = P_rT/(h\nu)$$ | [47]({% link chapters/47_beams.md %}) |
| Steering range without grating lobes | $$\sin\theta_\mathrm{max} = \lambda/(2d)$$ | [47]({% link chapters/47_beams.md %}) |
| Beam power and side-lobe floor with random phase errors | $$e^{-\sigma^2}, \quad (e^{\sigma^2} - 1)/N$$ | [47]({% link chapters/47_beams.md %}) |
| Range and speed from an up-and-down sweep | $$R = \frac{cT}{4B}(f_\mathrm{down} + f_\mathrm{up}), \quad v = \frac{\lambda}{4}(f_\mathrm{down} - f_\mathrm{up})$$ | [47]({% link chapters/47_beams.md %}) |
| Share of the signal kept with a laser linewidth | $$e^{-2\pi\Delta\nu\,\tau}, \quad \tau = 2R/c$$ | [47]({% link chapters/47_beams.md %}) |

## Electronics and packaging

| Quantity | Formula | Chapter |
|---|---|---|
| Capacitance of a pad | $$C_\mathrm{pad} = \varepsilon_0\varepsilon_r a^2/h$$ | [48]({% link chapters/48_electronics.md %}) |
| Edge taken by fibres | $$W = 2S\,p_\mathrm{fibre}/(N_\lambda R_\lambda)$$ | [48]({% link chapters/48_electronics.md %}) |
| Row–column addressing with M rows | $$P_\mathrm{pulse} \ge MP_\mathrm{average}$$, ripple $$\approx T_\mathrm{refresh}/\tau_\mathrm{th}$$ | [48]({% link chapters/48_electronics.md %}) |
