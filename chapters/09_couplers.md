---
title: "9. Coupled-Mode Theory and Directional Couplers"
parent: "Part III · Passive Devices"
nav_order: 9
permalink: /part-3/ch09/
chapter: 9
---

# <span class="chapnum">Chapter 9</span>Coupled-Mode Theory and Directional Couplers

Bring two waveguides close together and light moves back and forth between them; controlling that exchange is the basis of most passive devices.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this chapter you will learn to</div>

- derive the coupled-mode equations for two waveguides, with and without phase mismatch;
- explain coupling with even and odd supermodes and the cross-over length;
- find the coupler length for any power split, and its dependence on gap, wavelength and polarisation;
- describe asymmetric, adiabatic and broadband couplers;
- write the 2 × 2 scattering matrix and explain its −j.

</div>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Design question</div>

Which length and gap give a 50/50 split, and how robust is it?

</div>

## <span class="secnum">9.1</span>Coupled-mode equations

Two parallel waveguides a few hundred nanometres apart feel each other through their evanescent tails ([Chapter 5]({% link chapters/05_slab.md %})). Write the total field as the two isolated modes, $$E = a_1(z)E_1(x, y) + a_2(z)E_2(x, y)$$, with amplitudes $$a_1(z)$$ and $$a_2(z)$$ that carry each mode's own phase $$e^{-j\beta_iz}$$ and otherwise change slowly; the overlap of one guide's field with the other's index perturbation couples them {% include cite.html keys="yariv1973" %}:

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Coupled-mode equations</div>

$$\frac{\mathrm{d}a_1}{\mathrm{d}z} = -j\beta_1a_1 - j\kappa a_2, \qquad \frac{\mathrm{d}a_2}{\mathrm{d}z} = -j\beta_2a_2 - j\kappa a_1$$

</div>

Here $$\kappa$$ (per unit length, in µm⁻¹) is the coupling coefficient. It is one of several κ in this book. From Section 9.6 on, and in Chapters 11, 12 and 14, κ is instead the dimensionless field coupling of a whole coupler, which for identical guides coupled over a length $$L$$ is $$\sin(\kappa_9L)$$; $$\kappa_9$$ is this section's κ, so written wherever the two must be told apart. Chapter 13's κ is again per unit length, but couples a forward wave to a backward one in the same guide. Chapter 5's κ is the transverse wavenumber in a slab's core, and Chapter 2's the extinction coefficient.

**Where the equations come from.** Each guide alone has its own index profile $$n_i^2(x, y)$$, its core in the common cladding, and its own mode: $$\nabla_t^2E_i + (k_0^2n_i^2 - \beta_i^2)E_i = 0$$. The pair has the profile $$n^2$$, and $$n^2 - n_2^2$$ is guide 1's core, zero everywhere else. Put $$E$$ into the scalar wave equation $$\nabla_t^2E + \partial^2E/\partial z^2 + k_0^2n^2E = 0$$ and use each mode's own equation:

$$\sum_{i = 1,2}\left(\frac{\mathrm{d}^2a_i}{\mathrm{d}z^2} + \beta_i^2a_i\right)E_i + k_0^2\left[(n^2 - n_1^2)\,a_1E_1 + (n^2 - n_2^2)\,a_2E_2\right] = 0.$$

Because $$a_i$$ is $$e^{-j\beta_iz}$$ times a slow envelope whose second derivative can be dropped, $$\mathrm{d}^2a_i/\mathrm{d}z^2 + \beta_i^2a_i \approx -2j\beta_i\,(\mathrm{d}a_i/\mathrm{d}z + j\beta_ia_i)$$. Multiply by $$E_1^*$$ and integrate over the cross-section. For weak coupling, $$\int E_1^*E_2\,\mathrm{d}A$$ is small beside $$\int\lvert E_1\rvert^2\mathrm{d}A$$, and so is $$\int(n^2 - n_1^2)\lvert E_1\rvert^2\mathrm{d}A$$, guide 2's core weighted by guide 1's faint tail squared. What is left is the first equation, with

$$\kappa = \frac{k_0^2}{2\beta_1}\,\frac{\int(n^2 - n_2^2)\,E_1^*E_2\,\mathrm{d}A}{\int\lvert E_1\rvert^2\,\mathrm{d}A},$$

the tail of guide 2's mode inside guide 1's core, weighted by guide 1's own field. Projecting on $$E_2^*$$ gives the second equation; for identical guides the two κ are equal. (This is the scalar form; the vector form has the same structure {% include cite.html keys="yariv1973" %}.)

**Solving them.** Look for solutions in which both amplitudes vary as $$e^{-j\beta z}$$. The equations then demand $$(\beta - \beta_1)(\beta - \beta_2) = \kappa^2$$, so

$$\beta_\pm = \bar\beta \pm \psi, \qquad \bar\beta = \frac{\beta_1 + \beta_2}{2}, \qquad \psi = \sqrt{\kappa^2 + \delta^2}, \qquad \delta = \frac{\beta_1 - \beta_2}{2}.$$

The two solutions combined so that all the light is in guide 1 at $$z = 0$$, $$a_1(0) = 1$$ and $$a_2(0) = 0$$, are

$$a_1(z) = \left(\cos\psi z - j\frac{\delta}{\psi}\sin\psi z\right)e^{-j\bar\beta z}, \qquad a_2(z) = -j\frac{\kappa}{\psi}\sin(\psi z)\,e^{-j\bar\beta z},$$

and the power in guide 2 is $$\lvert a_2\rvert^2$$:

$$P_2(z) = \frac{\kappa^2}{\kappa^2 + \delta^2}\sin^2\!\left(\sqrt{\kappa^2 + \delta^2}\,z\right), \qquad \delta = \frac{\beta_1 - \beta_2}{2}.$$

For identical guides ($$\delta = 0$$) the power transfers completely and back again, with period $$\pi/\kappa$$, and $$\beta_\pm = \beta \pm \kappa$$ are the two supermodes of Section 9.2. For mismatched guides it transfers only partly, a fraction $$\kappa^2/(\kappa^2 + \delta^2)$$, but faster. Phase matching is the condition for complete transfer: two waveguides of different widths barely couple, and a narrow and a wide guide can be designed to couple selectively between chosen modes ([Chapter 8]({% link chapters/08_bends.md %})).

## <span class="secnum">9.2</span>Supermodes

There is a second, exact way to see the same physics. Two coupled identical waveguides form one structure whose own modes, the **supermodes**, are the even (symmetric) and odd (antisymmetric) combinations of the single-guide modes, with effective indices $$n_\mathrm{even} > n_\mathrm{odd}$$. Light launched into one guide is half even and half odd; the two supermodes travel at different speeds, and after the length over which they slip by π relative to each other, they add up in the other guide ([Figure 9.2](#fig-9-2)). This **cross-over length** is

<div class="tbox tbox-keyeq" markdown="1">
<div class="tbox-title">Cross-over length</div>

$$L_x = \frac{\lambda}{2\,(n_\mathrm{even} - n_\mathrm{odd})} = \frac{\pi}{2\kappa}$$

</div>

The two forms say the same thing: by Section 9.1 the supermodes travel with $$\beta \pm \kappa$$, so $$n_\mathrm{even} - n_\mathrm{odd} = 2\kappa/k_0 = \kappa\lambda/\pi$$. A mode solver gives the first form directly: solve the pair of waveguides, read off the two indices, and subtract. This is the method used for the numbers below.

## <span class="secnum">9.3</span>The directional coupler

A directional coupler brings two waveguides together through S-bends, runs them in parallel for a length $$L$$ (here the straight section; in Chapter 12 $$L$$ is a ring's circumference, in Chapter 13 a grating's length), and separates them again. The power crossing over is

$$\frac{P_\mathrm{cross}}{P_\mathrm{in}} = \sin^2\!\left(\frac{\pi(L + L_b)}{2L_x}\right),$$

where $$L_b$$ is the extra effective length contributed by the bends, which still couple while the guides are close. A 3 dB coupler needs $$L + L_b = L_x/2$$.

[Figure 9.1](#fig-9-1) shows $$L_x$$ for two 500 × 220 nm silicon strips at 1550 nm (TE), computed with femwell. It grows exponentially with the gap, by about 2.4 times per 100 nm, because the coupling comes from tails that decay over about 100 nm. [Lab 3]({% link labs/lab03_couplers.md %}) finds the same supermodes with a dozen-line finite-difference mode solver and the effective-index method, and measures how far that simpler model lands from these numbers.

<figure id="fig-9-1">
  <img src="{{ '/assets/figs/ch09_supermodes.svg' | relative_url }}" style="width:720px" alt="Cross-over length against gap from femwell, and the cross-coupled power of two 3 dB couplers against wavelength">
  <figcaption><span class="capnum">Figure 9.1.</span> <strong>Directional couplers of 500 × 220 nm silicon strips (TE).</strong> (a) Cross-over length against gap at 1550 nm: femwell supermode solutions (points) and an exponential fit. (b) Cross-coupled power of 3 dB couplers designed at 1550 nm, assuming the bends add 2.5 µm of effective length: the split drifts by about 0.35 % per nanometre. Drawn by <code>figsrc/part3_figs.py</code> from <code>figsrc/ch09_supermodes.py</code>.</figcaption>
</figure>

<figure id="fig-9-2">
  <img src="{{ '/assets/figs/ch09_supermode_fields.svg' | relative_url }}" style="width:600px" alt="Top: cross-sections of two 500 by 220 nm silicon strips 200 nm apart with the electric field of the even supermode, the same sign in both strips, and of the odd supermode, opposite signs. Bottom: the two fields along a line through the strips, and the intensity of light launched into the left strip at the start, after half the cross-over length, equal in both, and after the full cross-over length, in the right strip">
  <figcaption><span class="capnum">Figure 9.2.</span> <strong>The supermodes of a directional coupler.</strong> (a, b) \(E_x\) of the even and odd TE supermodes of two 500 × 220 nm strips 200 nm apart at 1550 nm, femwell, cross-section to scale: the same sign in both strips, or opposite signs (red positive, blue negative). (c) The two fields along a line through the strips' mid-height, drawn as \(D_x = n^2E_x\), which is continuous across the side walls where \(E_x\) jumps. (d) Light launched into the left strip is the sum of the two; as they slip in phase, the light is shared equally after \(L_x/2\) = 18.9 µm and has moved to the right strip after \(L_x\) = 37.8 µm (99.9 % of \(\lvert D_x\rvert^2\) on that side). Effective indices as in Figure 9.1 and Worked Example 9.1. Drawn by <code>figsrc/ch09_figs.py</code> from <code>figsrc/ch09_fields.py</code> (femwell).</figcaption>
</figure>

<div class="tbox tbox-example" markdown="1">
<div class="tbox-title">Worked Example 9.1 · A 3 dB coupler in silicon</div>

At a 200 nm gap femwell gives $$n_\mathrm{even} = 2.4573$$ and $$n_\mathrm{odd} = 2.4368$$, so $$L_x = 1.55/(2 \times 0.0205) = 37.8$$ µm. With the bends adding about 2.5 µm, a 50/50 coupler needs a straight section of $$37.8/2 - 2.5 = 16.4$$ µm ([Figure 9.3](#fig-9-3)). At a 300 nm gap, $$L_x = 91$$ µm and the straight section grows to 43 µm. A 100 nm gap would need only about 5 µm, but small gaps are hard to fabricate reproducibly, and a 10 nm error in a 100 nm gap changes $$L_x$$ by about 10 %.


{% include try-playground.html q="device=dc" text="Run a directional coupler in the Photonics Playground and find its 3 dB length (2D FDTD tab)" %}
</div>

**Try it.** Set the gap, length and wavelength; the top view shows the light moving between the guides, and the cross-section the gap to scale.

{% include demos/dc.html %}

<figure id="fig-9-3">
  <img src="{{ '/assets/figs/ch09_dc_topview.svg' | relative_url }}" style="width:640px" alt="Top view to scale of a silicon directional coupler: two 500 nm wide waveguides brought together by S-bends 13 micrometres long with a 2 micrometre offset, running 16.4 micrometres in parallel 200 nm apart, then separating. Below, the local coupling strength along the device: 1 in the straight section and falling quickly to zero along each bend">
  <figcaption><span class="capnum">Figure 9.3.</span> <strong>The 3 dB coupler of Worked Example 9.1, to scale.</strong> (a) Two 500 × 220 nm strips run 16.4 µm in parallel with a 200 nm gap, between raised-cosine S-bends 13.0 µm long that move each guide 2 µm sideways (smallest bend radius 17 µm). (b) Local coupling along the device, \(\Delta n\) relative to its value at 200 nm, from the gap dependence of Figure 9.1a: the bends still couple while the gap is small, and the areas under their tails add 1.25 µm each, the 2.5 µm of \(L_b\) assumed in the text. S-bend shape chosen to give that value. Drawn by <code>figsrc/ch09_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-pitfall" markdown="1">
<div class="tbox-title">Leaving out the bends</div>

The straight section is not the whole coupler. Draw the 200 nm-gap coupler of Worked Example 9.1 with $$L = L_x/2 = 18.9$$ µm, as if the S-bends did not couple, and its effective length becomes $$18.9 + 2.5 = 21.4$$ µm: it crosses 60.3 % of the power, not 50 %. Beside a good 50/50 coupler in an MZI, that caps the extinction at 19.6 dB ([Chapter 11]({% link chapters/11_mzi.md %})). Here the bends supply 13 % of a 3 dB coupler's coupling; in a ring that touches a straight bus they supply all of it ([Chapter 12]({% link chapters/12_rings.md %})). Take $$L_b$$ from a simulation of the whole coupler or from a length sweep on a test chip, never from the straight section alone.

</div>

## <span class="secnum">9.4</span>Wavelength, polarisation and fabrication sensitivity

A longer wavelength pushes more of each mode into the gap, so coupling grows quickly with wavelength: femwell gives $$L_x = 47$$ µm at 1500 nm and 31 µm at 1600 nm for the 200 nm gap. A coupler designed for 50/50 at 1550 nm therefore splits 43.5/56.5 at 1530 nm and 57/43 at 1570 nm ([Figure 9.1b](#fig-9-1)), a drift of about 0.35 % per nanometre. TM modes, with longer tails, couple more strongly and have much shorter cross-over lengths. And because $$L_x$$ is exponential in the gap and sensitive to width and thickness, fabrication variations move the split from die to die.

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">What this means for your design</div>

A directional coupler is the right choice when you need a specific, possibly small, coupling ratio at one wavelength: ring resonators (whose couplers are short directional couplers, [Chapter 12]({% link chapters/12_rings.md %})), taps and monitors. It is the wrong choice for a broadband 3 dB split: across the 9.6 nm of the reference link's channels the split above moves by about ±1.7 %, and across the C band by ±6 %.

</div>

## <span class="secnum">9.5</span>Broadband and adiabatic couplers

Three tricks flatten a coupler's response:

- **Asymmetric phase control.** Using waveguides of slightly different widths in part of the coupler adds a wavelength-dependent phase that compensates the wavelength dependence of $$\kappa$$. The broadband directional coupler of the SiEPIC EBeam PDK works this way {% include cite.html keys="lu2015bdc" %}; see it in the [3D gallery]({% link devices-3d.md %}#dev-siepic-bdc).
- **Adiabatic couplers.** If one waveguide is tapered so that the input mode evolves slowly into the even or odd supermode of the symmetric section, the split ratio is set by symmetry, not by an interference length, and is nearly wavelength-independent ([Figure 9.4](#fig-9-4)), at the price of a device hundreds of micrometres long {% include cite.html keys="yun2013adiabatic" %}.
- **Bent couplers.** Curving the coupling region changes how the phase mismatch varies with wavelength and can cancel the dependence of $$\kappa$$ over a band.

<figure id="fig-9-4">
  <img src="{{ '/assets/figs/ch09_adiabatic.svg' | relative_url }}" style="width:600px" alt="Top: schematic top view of an adiabatic 3 dB coupler in which a wide and a narrow waveguide come together 200 nm apart and taper slowly to equal widths before separating, with four numbered stations. Bottom: at each station the field profiles of the two supermodes, which start each confined to one guide and end as the even and odd supermodes shared equally between the guides">
  <figcaption><span class="capnum">Figure 9.4.</span> <strong>An adiabatic 3 dB coupler.</strong> (a) A wide (600 nm) and a narrow (400 nm) strip meet 200 nm apart, taper slowly to 500 nm each and separate again; schematic, transverse scale × 10, length compressed. (b) The two TE supermodes at stations 1–4 (femwell, \(D_x\) through mid-height; \(n_\mathrm{eff}\) 2.568 and 2.232 at station 1, 2.457 and 2.437 at station 4). At the start each supermode lives in one guide, mode 1 (blue) in the wide one; at the end they are the even and odd supermodes. Light launched into the wide guide follows mode 1 and leaves split 50/50 in phase; launched into the narrow guide it follows mode 2 and leaves 50/50 in antiphase. The split is set by symmetry, not by a coupling length, provided the taper is slow enough for the light to stay in its supermode. Drawn by <code>figsrc/ch09_figs.py</code> from <code>figsrc/ch09_fields.py</code> (femwell).</figcaption>
</figure>

MMIs ([Chapter 10]({% link chapters/10_mmi.md %})) are the other broadband option.

## <span class="secnum">9.6</span>The 2 × 2 scattering matrix

Whatever happens inside, a lossless, reciprocal 2 × 2 coupler connects its input and output fields by a unitary, symmetric matrix. With power coupling $$\kappa^2$$ (now meaning the coupled power fraction, not the coefficient per length) and $$t^2 = 1 - \kappa^2$$:

$$\begin{pmatrix}b_1\\ b_2\end{pmatrix} = \begin{pmatrix} t & -j\kappa \\ -j\kappa & t\end{pmatrix}\begin{pmatrix}a_1\\ a_2\end{pmatrix}.$$

Here $$a_1, a_2$$ and $$b_1, b_2$$ are the fields at the input and output ports, not the amplitudes along the guides of Section 9.1, and $$t$$ and $$\kappa$$ are dimensionless field coefficients ($$t$$ for "through"; in Chapter 15 $$t$$ is the BOX thickness, in Chapter 38 the silicon film's). Section 9.1 supplies them. For identical guides coupled over an effective length $$L + L_b$$, its solution gives $$t = \cos[\kappa_9(L + L_b)]$$ and $$\kappa = \sin[\kappa_9(L + L_b)]$$, with the common phase $$e^{-j\beta(L + L_b)}$$ left to the waveguides on either side. The 3 dB coupler of Worked Example 9.1 has $$\kappa_9(L + L_b) = 0.04155\ \mu\mathrm{m}^{-1} \times 18.9\ \mu\mathrm{m} = \pi/4$$, so $$t = \kappa = 1/\sqrt{2}$$; and the −j of the matrix is the −j of $$a_2(z)$$ in Section 9.1.

The −j is not a convention to memorise but a consequence of energy conservation: unitarity requires the cross-coupled fields to be 90° out of phase with the through fields, so that $$\lvert b_1\rvert^2 + \lvert b_2\rvert^2 = \lvert a_1\rvert^2 + \lvert a_2\rvert^2$$ for every input ([Figure 9.5](#fig-9-5)). That quadrature phase is what makes the Mach–Zehnder interferometer and the ring resonator of the next chapters work, and it is the same matrix used in their demos.

<figure id="fig-9-5">
  <img src="{{ '/assets/figs/ch09_smatrix.svg' | relative_url }}" style="width:600px" alt="Left: a directional coupler with input amplitudes a1 and a2 and output amplitudes b1 and b2, the through path labelled t and the cross path labelled minus j kappa, and the two output equations. Right: total output power against the relative phase of two equal inputs, constant at 1 with the minus j cross term and swinging between 0 and 2 with a real cross term">
  <figcaption><span class="capnum">Figure 9.5.</span> <strong>Why the cross term carries −j.</strong> (a) The ports and the matrix of a 2 × 2 coupler: each output is the through field \(t\) of one input plus the cross field \(-j\kappa\) of the other. (b) Two equal inputs with a relative phase, into a 50/50 coupler: with \(-j\kappa\) the total output power is 1 for every phase; with a real cross term \(+\kappa\) it would swing between 0 and 2, creating and destroying power. Only the quadrature phase conserves energy. Drawn by <code>figsrc/ch09_figs.py</code>.</figcaption>
</figure>

<div class="tbox tbox-insight" markdown="1">
<div class="tbox-title">Answer to the design question</div>

For two 500 × 220 nm strips at 1550 nm (TE), a 200 nm gap gives $$L_x = 37.8$$ µm, so a 50/50 split needs $$L + L_b = L_x/2 = 18.9$$ µm: 16.4 µm of straight section between S-bends that add 2.5 µm. A 300 nm gap needs 43 µm of straight section and prints more reliably; a 100 nm gap needs only about 5 µm, but a 10 nm error in it moves $$L_x$$ by about 10 %.

The split is not robust. Near 50/50 it moves by 0.79 percentage points for every 1 % change of $$L_x$$. Wavelength changes $$L_x$$ fastest: 0.35 % of split per nanometre, from 43.5/56.5 at 1530 nm to 57/43 at 1570 nm, and ±1.7 % across the reference link's four channels. A gap printed 5 nm wider lengthens $$L_x$$ by 4.5 % and crosses only 46.6 %; 5 nm narrower crosses 53.5 % (a lithography bias that also widens the strips largely cancels this, [Chapter 38]({% link chapters/38_variation.md %})). So use the 200 nm, 16.4 µm coupler where one wavelength matters and the ratio can be checked with a length sweep on a test chip: ring couplers, taps and monitors. Where a 3 dB split must hold to a percent or two across a band or from die to die, use an MMI ([Chapter 10]({% link chapters/10_mmi.md %})), an adiabatic coupler or the PDK's broadband coupler (Section 9.5).

</div>

## In 3D

The directional coupler of this chapter: two strips brought 200 nm apart by S-bends. Drag to turn it, scroll to zoom, click a layer in the legend to hide it (shift-click to show it alone), and switch to the exploded view or to 3× height to see the thin layers. It is a generic concept drawn with this chapter's dimensions, not a device from a PDK; real PDK devices are in the [PDK devices in 3D]({% link devices-3d.md %}) gallery.

{% include stack3d-assets.html %}
<div class="d3-grid">
{% include stack3d.html slug="dc" %}
</div>

<div class="tbox tbox-tryit" markdown="1">
<div class="tbox-title">Explore further</div>

Free simulations by others that pair well with this chapter {% include cite.html keys="vmlab" %}:

- [VM-Lab: directional coupler gap](https://s3.amazonaws.com/fip-3/Gap-Spacing/index.html) and [full explorer](https://s3.amazonaws.com/fip-3/Full-Explorer/index.html)
- [VM-Lab: asymmetric directional coupler / mode converter](https://s3.amazonaws.com/fip-13/Mode-Converter/index.html)

</div>

## Reading

{% include reflist.html keys="yariv1973,chrostowski2015,okamoto,lu2015bdc,yun2013adiabatic" %}

<div class="tbox tbox-takeaways" markdown="1">
<div class="tbox-title">Key takeaways</div>

- Coupled modes exchange power with period $$\pi/\kappa$$; complete transfer needs phase matching.
- Equivalently, the even and odd supermodes beat: $$L_x = \lambda/(2\Delta n)$$.
- For 500 × 220 nm silicon strips at 1550 nm: $$L_x = 37.8$$ µm at 200 nm gap, growing 2.4× per 100 nm; a 3 dB coupler is about 16 µm long plus bends.
- A directional coupler's split drifts by about 0.35 %/nm; use asymmetric, adiabatic or MMI couplers for broadband splitting.
- A lossless coupler's matrix is unitary, and its −j cross-coupling phase is required by energy conservation.

</div>

## Check yourself

{% include quiz.html %}
