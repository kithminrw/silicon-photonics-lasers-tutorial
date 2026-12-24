---
title: Home
layout: default
nav_order: 0
permalink: /
---

<div class="hero">
  <div class="hero-text">
    <p class="eyebrow">Open-Photonics · Si · SiN · TFLN · BTO · InP</p>
    <h1>Silicon Photonics and Lasers, from Waveguides to Tested Chips</h1>
    <p class="fs-5">An open, interactive tutorial on integrated photonics: electromagnetic theory and Gaussian beams, waveguides on SOI, passive devices, coupling to fibre, modulators and detectors, lasers from first principles to lasers on silicon, and the fabrication, testing and data analysis that turn a layout into a working chip.</p>
    <p>
      <a class="btn btn-primary mr-2" href="{% link preface.md %}">Start reading</a>
      <a class="btn mr-2" href="{% link outline.md %}">See the tutorial outline</a>
      <a class="btn mr-2" href="{% link demos.md %}">Browse the demos</a>
      <a class="btn" href="{% link devices-3d.md %}">PDK devices in 3D</a>
    </p>
  </div>
</div>

<div class="key-numbers">
  <div><b>220 nm</b><span>the standard SOI film</span></div>
  <div><b>3.48 / 1.44</b><span>index of Si and SiO₂ at 1550 nm</span></div>
  <div><b>1310 · 1550</b><span>O and C bands (nm)</span></div>
  <div><b>127 µm</b><span>fibre-array pitch</span></div>
  <div><b>48</b><span>chapters in ten parts</span></div>
</div>

A photonic integrated circuit does with light what an electronic chip does with charge: it generates, routes, filters, modulates and detects signals, on a wafer, in volume. This tutorial builds that picture from the ground up. Every concept follows the same pattern: a short derivation, a worked example with real numbers, an interactive demo you can play with, and a *what this means for your design* box. Where the open process design kits allow it, you can turn the real device over in 3D.

<figure class="chain-figure">
  <img src="{{ '/assets/figs/pic-chain.svg' | relative_url }}" alt="The building blocks of a photonic link, from laser to photodetector, with the chapters that cover each">
  <figcaption>The blocks of a photonic link and the chapters that cover each. The reference link of Chapters 1 and 42 is a four-wavelength version of this chain.</figcaption>
</figure>

## What is inside

<div class="card-grid">
  <div class="card"><span class="card-label">Part I · Ch 1–4</span><h3><a href="{% link parts/part-1.md %}">Foundations</a></h3><p>Why integrated photonics, electromagnetic theory, Gaussian beams and fibres, and the Si, SiN, TFLN, BTO and InP platforms.</p></div>
  <div class="card"><span class="card-label">Part II · Ch 5–8</span><h3><a href="{% link parts/part-2.md %}">Waveguides</a></h3><p>Slab and channel waveguides on SOI and other platforms, loss and dispersion, bends, tapers and transitions.</p></div>
  <div class="card"><span class="card-label">Part III · Ch 9–15</span><h3><a href="{% link parts/part-3.md %}">Passive devices</a></h3><p>Directional couplers, Y-branches and MMIs, Mach–Zehnder interferometers, rings, Bragg gratings, WDM and polarisation devices.</p></div>
  <div class="card"><span class="card-label">Part IV · Ch 16–18</span><h3><a href="{% link parts/part-4.md %}">Coupling and packaging</a></h3><p>Grating and edge couplers, fibre arrays, photonic wire bonds and packaging.</p></div>
  <div class="card"><span class="card-label">Part V · Ch 19–22</span><h3><a href="{% link parts/part-5.md %}">Active devices</a></h3><p>Thermo-optic tuning, electro-optic effects in each platform, modulators, photodetectors and receivers.</p></div>
  <div class="card"><span class="card-label">Part VI · Ch 23–29</span><h3><a href="{% link parts/part-6.md %}">Lasers and amplifiers</a></h3><p>Gain from first principles, the Fabry–Pérot laser and its rate equations, noise and linewidth, tunable lasers, lasers on silicon and SOAs.</p></div>
  <div class="card"><span class="card-label">Part VII · Ch 30–31</span><h3><a href="{% link parts/part-7.md %}">Heat, stress and reliability</a></h3><p>Self-heating models of lasers, thermal stress and STOP analysis, and how lasers and their packages age, fail and are qualified.</p></div>
  <div class="card"><span class="card-label">Part VIII · Ch 32–37</span><h3><a href="{% link parts/part-8.md %}">Design, simulation and layout</a></h3><p>Design principles and simulation workflows, how mode solvers, EME and FDTD work, Lumerical and Tidy3D in practice, layout in KLayout and GDSII, and verification before tape-out.</p></div>
  <div class="card"><span class="card-label">Part IX · Ch 38–41</span><h3><a href="{% link parts/part-9.md %}">Fabrication, testing and data</a></h3><p>Fabrication and its variations, test setups and data analysis.</p></div>
  <div class="card"><span class="card-label">Part X · Ch 42–48</span><h3><a href="{% link parts/part-10.md %}">Systems and applications</a></h3><p>Optical links and transceivers, the sensing, LiDAR, quantum and computing systems built from the same blocks, optical switches, and the electronics around them.</p></div>
  <div class="card"><span class="card-label">Labs · 19</span><h3><a href="{% link labs.md %}">Hands-on labs</a></h3><p>Simulate devices with free solvers, lay out and submit an openEBL chip, analyse openEBL-style measurements, and model lasers and the reference link.</p></div>
  <div class="card"><span class="card-label">Gallery and appendices</span><h3><a href="{% link devices-3d.md %}">PDK devices in 3D</a></h3><p>Devices from the SiEPIC EBeam, CORNERSTONE and Luxtelligence open PDKs, with credit to their designers; plus formulas, constants, a glossary and a directory of open tools.</p></div>
</div>

## Interactive demos

Every chapter has one or more demos that run in the browser with no installation: a link power budget, polarisation and wave packets, a slab-waveguide mode solver, a full-vectorial 2D mode solver, Fresnel reflection and total internal reflection, Gaussian beams and fibre coupling, fibre modes, a platform comparator, directional couplers, MMI self-imaging, Mach–Zehnder interferometers, ring resonators, Bragg gratings by transfer matrix, a four-ring WDM demultiplexer, grating-coupler phase matching, a fibre-array alignment game, a Pockels phase shifter, a laser rate-equation simulator with self-heating, a Vernier tunable laser, a STOP analysis of a laser package and the analysis of a life test. The [demos page]({% link demos.md %}) lists them all, each linked to its place in the chapter. Where a free simulation by someone else already does the job well, such as the MIT and AIM Photonics Academy virtual-lab simulations, the chapter links to it.

## About

The tutorial has learned from the teaching material of the field, above all Chrostowski and Hochberg's *Silicon Photonics Design* and the UBC edX course built around it, the SiEPIC openEBL design–fabrication–test cycle and the open PDKs of SiEPIC and gdsfactory. It cites these works and links to them, but its text, figures and code are its own. Every source is on the [References]({% link references.md %}) page.

**How this tutorial is made.** Its text, figures, demos and labs were written and drawn for it with the help of AI tools; nothing is copied from elsewhere ([Preface]({% link preface.md %})). It may still contain mistakes, and any mistake will be corrected as soon as it is pointed out.

Version 1.3 (December 2026): all ten parts (Chapters 1–48) are complete, with seventy-four interactive demos, nineteen hands-on labs, a quiz at the end of every chapter, seven appendices and the 3D gallery.
