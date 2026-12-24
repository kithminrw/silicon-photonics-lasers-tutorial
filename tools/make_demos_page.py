"""Write demos.md: every interactive demo, grouped by part and chapter, linked to the demo on its page.

Run from the repository root after adding or moving a demo:  python tools/make_demos_page.py
Names and one-line descriptions live in DESC below; a demo without an entry falls back to its aria-label.
"""
import os, re, sys

DESC = {
    'budget': ('Power budget', 'Follow one wavelength of the reference link from laser to receiver and see where the decibels go.'),
    'hybridmodes': ('TE and TM modes: crossing or mixing', 'Widen a 220 nm silicon strip under oxide or under air and watch TE1 and TM0 cross or anticross, see a mode’s E_x and E_y trade places, and find the taper length that turns TM0 into TE1.'),
    'dispersion': ('Dispersion of a strip waveguide', 'Change the width and thickness of a silicon or silicon-nitride strip and see its dispersion D against wavelength, where it turns anomalous, and what that means for a pulse.'),
    'polar': ('Polarisation ellipse and Poincaré sphere', 'Combine two field components with any amplitude and phase, and watch linear, circular and elliptical polarisation appear, as an ellipse and as a point on the Poincaré sphere.'),
    'fresnel': ('Snell, Fresnel and total internal reflection', 'Reflection and transmission at an interface for both polarisations, with Brewster\'s angle and the critical angle.'),
    'packet': ('Wave packet', 'Phase and group velocity of a pulse travelling through a dispersive medium.'),
    'gaussian': ('Gaussian beam and lens', 'Focus a Gaussian beam into a fibre and see how waist, distance and wavefront curvature set the coupling.'),
    'gs': ('Shaping a beam with phase', 'Turn a Gaussian beam into a flat top or several spots with the Gerchberg–Saxton algorithm, and see the plate’s phase, the beam and the error change with every iteration.'),
    'lpmodes': ('LP modes of a step-index fibre', 'Pick a V number and see which LP modes are guided, their b on the b–V chart, and the intensity pattern of each, drawn to scale against the core.'),
    'phasor': ('Adding two phasors', 'Add two waves of any amplitude and phase as arrows, and see their sum and the interference it makes.'),
    'sparams': ('S-parameters of a link', 'Cascade couplers, fibre and detector, or an RF chain, set each block’s S21 and S11, and see the total transmission, the ripple between reflections and the power sent back to the source; or force a lossless 2 × 2 into shape.'),
    'modedecomp': ('Launching light into a multimode guide', 'Send a Gaussian beam of any width, offset and tilt into a 2 µm silicon film and see how its power divides among the guided modes and how they beat along the guide.'),
    'bands': ('Bands of a periodic waveguide', 'Change the period and duty cycle of a grating waveguide and watch its Bloch bands move through the subwavelength, Bragg and radiating regimes.'),
    'wirebond': ('Wire bonds and flip-chip bumps', 'Lengthen a bond wire or switch to a flip-chip bump and see what its inductance does to the transmission, the reflection and the bandwidth of the link it carries.'),
    'noise': ('Which noise limits a receiver', 'Move the received power and the receiver, laser and amplifier settings, and see shot, thermal, RIN and ASE noise trade places, with the SNR, Q and bit-error ratio they give.'),
    'qpm': ('A periodically poled frequency doubler', 'Pole a thin-film lithium-niobate guide, pump it near 1550 nm and watch the second harmonic grow step by step; trade its power against its bandwidth with the length, the poling period and the duty cycle.'),
    'bistable': ('A bistable ring', 'Sweep a laser up and down across a ring that heats itself, and watch the resonance drag into a triangle and jump back, with hysteresis above a threshold power.'),
    'hom': ('Two photons on a beam splitter', 'Change a coupler’s split, the photons’ delay and how alike they are, and watch the Hong–Ou–Mandel dip open and close.'),
    'sfwm': ('A photon-pair source', 'Pump a silicon ring and see the pair rate, the heralded rate and the coincidence-to-accidental ratio, and how many photons survive a circuit.'),
    'fiber': ('Fibre modes', 'The guided modes of a step-index fibre against the V number, and the single-mode cut-off.'),
    'platforms': ('Platform comparator', 'Put two photonic platforms side by side: index contrast, loss, bend radius and what each can do.'),
    'slab': ('Slab-waveguide mode solver', 'Solve the TE and TM modes of an asymmetric slab and watch new modes appear as the film thickens.'),
    'eim': ('Effective-index explorer', 'Reduce a strip or rib waveguide to two slab problems and find where it turns multimode.'),
    'modesolver': ('Full-vectorial 2D mode solver', 'A finite-difference eigenmode solver running in your browser: effective and group index, field components and mode area of strips and ribs.'),
    'roughness': ('Sidewall-roughness scattering', 'How the field at the sidewalls sets the scattering loss, and why wider waveguides lose less.'),
    'cutback': ('Cutback simulator', 'Extract propagation loss from noisy measurements of waveguides of different lengths.'),
    'bend': ('Circular and Euler bends', 'Compare bend shapes, their curvature and the mode mismatch at the junctions.'),
    'adiabatic': ('Taper adiabaticity', 'Test a taper against the adiabatic criterion and see how its shape sets the length it needs.'),
    'dc': ('Directional coupler', 'Watch power move between two waveguides as the gap, length and wavelength change.'),
    'mmi': ('MMI self-imaging', 'Find the lengths at which a multimode section reproduces its input as one, two or more images.'),
    'mzi': ('Mach–Zehnder interferometer', 'Path difference, free spectral range and extinction of an unbalanced interferometer.'),
    'ring': ('Ring resonator', 'Exact through and drop spectra: coupling, loss, Q, extinction and critical coupling.'),
    'bragg': ('Bragg grating', 'The reflection spectrum of a waveguide grating by transfer matrices, with apodisation and phase shifts.'),
    'fp': ('Fabry–Pérot cavity', 'Two mirrors and many round trips: the Airy spectrum, finesse, Q, peak transmission and the approach to threshold, with the transmitted fields added up pass by pass.'),
    'demux': ('Four-ring demultiplexer', 'Separate the reference link\'s four wavelengths with cascaded rings, then heat, detune and lock them.'),
    'gc': ('Grating-coupler phase matching', 'Period, angle and wavelength of a grating coupler, and how the top cladding changes them.'),
    'gceff': ('Grating-coupler efficiency budget', 'Directionality, mode overlap and apodisation: where the light of a grating coupler goes.'),
    'taper': ('Inverse-taper edge coupler', 'Narrow a silicon tip to expand the mode and match it to lensed, high-NA or standard fibre.'),
    'couple': ('Alignment tolerance', 'Coupling between two Gaussian modes against lateral offset, tilt and gap.'),
    'align': ('Fibre-array alignment', 'Align a fibre array to two grating couplers by hand, as on a probe station, then align a whole eight-fibre array on its loopback and see what pitch and core errors leave behind.'),
    'faml': ('Facet-attached microlenses', 'Expand an edge coupler\'s mode with printed lenses and compare the alignment tolerances with a lensed fibre.'),
    'heater': ('Thermo-optic phase shifter', 'Heater power, temperature rise, phase and response time of a heated waveguide.'),
    'lock': ('Ring locking', 'Keep a ring on its laser line with a heater and a feedback loop while the room temperature drifts.'),
    'pn': ('PN depletion phase shifter', 'Doping, bias and junction position against phase efficiency, loss and capacitance.'),
    'pockels': ('Pockels phase shifter', 'Electrode gap, field overlap and push–pull drive of thin-film lithium niobate and barium titanate shifters.'),
    'coherent': ('Coherent transmission', 'Drive an IQ modulator, add noise, I–Q phase error and phase noise, and watch the QPSK or 16QAM constellation and its bit errors.'),
    'mzm': ('MZM and eye diagram', 'Drive a Mach–Zehnder modulator at speed and watch the eye open and close.'),
    'ringmod': ('Ring modulator', 'Detuning, drive and Q of a silicon ring modulator: extinction, loss, linewidth and modulation bandwidth.'),
    'pdbw': ('Photodiode bandwidth', 'Transit time, capacitance and responsivity of a germanium photodiode.'),
    'rx': ('Receiver sensitivity', 'Noise, Q factor and bit-error ratio of an optical receiver.'),
    'levels': ('Level-system model', 'Pump two-, three- and four-level systems and see when inversion and gain appear.'),
    'gainspec': ('Gain spectrum', 'Semiconductor gain against carrier density and temperature.'),
    'laser': ('Laser rate equations', 'Light–current curve, switch-on transient and temperature of a Fabry–Pérot laser, with self-heating.'),
    'dyn': ('Modulation response, RIN and linewidth', 'Small-signal response, relative intensity noise and linewidth of a laser against bias.'),
    'vernier': ('Vernier ring laser', 'Tune a laser over a wide range with two rings of slightly different size.'),
    'mll': ('Mode-locked laser', 'Lock the phases of a laser\'s modes and watch them add up to a pulse train: repetition rate, pulse width, chirp and the comb they form.'),
    'hybrid': ('III–V/Si supermodes', 'How light is shared between III–V gain and silicon as the silicon width changes, drawn as signed fields.'),
    'soa': ('SOA gain and noise figure', 'Gain saturation and noise figure of a semiconductor optical amplifier.'),
    'isolator': ('Magneto-optic isolator', 'An MZI or ring isolator on silicon: non-reciprocal phase, delay order, arm loss and the magnet, with forward and backward spectra and the isolation window.'),
    'circuit': ('Circuit simulator', 'Chain S-parameter models of couplers, delays and rings into circuits and see their spectra.'),
    'fdtd': ('FDTD in the browser', 'A real 2D finite-difference time-domain simulation: resolution, the Courant limit and absorbing boundaries.'),
    'wafer': ('Wafer-map Monte Carlo', 'Thickness and width variation across a wafer, and the ring wavelengths and heater power it costs.'),
    'wafermc': ('Wafer-map Monte Carlo', 'Thickness and width variation across a wafer, and the ring wavelengths and heater power it costs.'),
    'yield': ('Corners or Monte Carlo', 'Will a ring coupler meet its window? Compare process corners with a Monte Carlo yield and its error bar, and centre the design.'),
    'testbench': ('Virtual test bench', 'Sweep a laser across a ring and measure it as in the lab, with real instrument limits.'),
    'ringfit': ('Ring-fit playground', 'Fit ring spectra to extract loss and coupling, and meet the coupling ambiguity.'),
    'linkbudget': ('Link budget', 'Close the reference link\'s power budget with its penalties and margin.'),
    'biosensor': ('Ring biosensor', 'The shift of a ring resonance with the analyte\'s refractive index, and the limit of detection.'),
    'switchfab': ('Optical switch fabrics', 'Route light through a Beneš, planar, crossbar or switch-and-select fabric, follow one path, and see its loss and crosstalk eat into the margin of the reference link.'),
    'lidar': ('An FMCW LiDAR', 'Point a chip-scale LiDAR at a moving target and look for its two echoes in the noise, as range, speed, aperture, sweep and laser linewidth change.'),
    'epic': ('Joining photonics to electronics', 'Connect a photodiode to its amplifier by wire bond, micro-bump, hybrid bond or on one chip, and follow the capacitance through to sensitivity and energy per bit.'),
    'opa': ('Optical phased array', 'Steer a beam by setting the phases of an array of emitters.'),
    'mesh': ('Programmable MZI mesh', 'Set a 4 × 4 to 8 × 8 mesh for a target matrix, add phase and splitter errors, and watch the fidelity fall.'),
    'lifetest': ('Turning a life test into a lifetime', 'Run a life test that ends with failures and survivors, fit it with and without the survivors, and see what it predicts at 40 °C and how the assumed activation energy moves it.'),
    'stop': ('STOP analysis of a laser package', 'Drive a laser on four stacks, change the case temperature and the fibre attachment, and watch its self-heating, the package\'s expansion and the coupling loss follow.'),
}

def front(s):
    m = re.match(r'---\n(.*?)\n---', s, re.S)
    return dict(re.findall(r'^(\w+):\s*"?(.*?)"?\s*$', m.group(1), re.M)) if m else {}

def main():
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    chapters = ['chapters/' + f for f in sorted((f for f in os.listdir('chapters') if re.match(r'\d+_.*\.md$', f)), key=lambda f: int(f.split('_')[0]))]
    chapters += ['appendices/' + f for f in sorted(os.listdir('appendices')) if re.match(r'[a-z]_.*\.md$', f)]
    parts, total, missing = [], 0, []
    for f in chapters:
        s = open(f, encoding='utf-8').read().replace('\r\n', '\n')
        fm = front(s)
        demos = re.findall(r'\{%\s*include demos/([a-z0-9_]+)\.html\s*%\}', s)
        if not demos: continue
        entries = []
        for d in demos:
            src = open(f'_includes/demos/{d}.html', encoding='utf-8').read()
            mid = re.search(r'<div class="bd"[^>]*\bid="([^"]+)"', src)
            lab = re.search(r'aria-label="Interactive demo: ([^"]+)"', src)
            name, desc = DESC.get(d, (None, None))
            if not name:
                missing.append(d)
                name = (lab.group(1) if lab else d).capitalize(); desc = ''
            anchor = '#' + mid.group(1) if mid else ''
            entries.append((name, fm['permalink'] + anchor, desc))
        total += len(entries)
        part = fm.get('parent', '')
        if not parts or parts[-1][0] != part: parts.append((part, []))
        parts[-1][1].append((fm['title'], fm['permalink'], entries))
    out = ['---', 'title: Interactive Demos', 'nav_order: 2.5', 'permalink: /demos/', '---', '',
           '# Interactive Demos', '',
           f'All {total} demos of the tutorial on one page. Each runs in your browser with no installation, computes its '
           'pictures and numbers from a small model of the device, and reproduces the chapter\'s own numbers at its '
           'default settings. The link takes you to the demo in its chapter or appendix, where the text explains what it shows.',
           '{: .chapterlead }', '',
           'To go beyond a demo, open the [Photonics Playground]({{ \'/playground/\' | relative_url }}): a full-screen 2D FDTD '
           'solver on your graphics card, with bends, couplers, rings, MMIs, crossings, Bragg gratings, tapers and scenes of '
           'your own, spectra from one pulse, and a link that shares the set-up.', '']
    for part, chs in parts:
        out += ['## ' + part.replace(' · ', ' · '), '']
        for title, perm, entries in chs:
            out += [f'### [{title}]({{{{ \'{perm}\' | relative_url }}}})', '']
            for name, link, desc in entries:
                url = "{{ '" + link.split('#')[0] + "' | relative_url }}" + ('#' + link.split('#')[1] if '#' in link else '')
                out.append(f'- [{name}]({url}){": " + desc if desc else ""}')
            out.append('')
    open('demos.md', 'w', encoding='utf-8', newline='\n').write('\n'.join(out))
    print(f'demos.md: {total} demos in {sum(len(c) for _, c in parts)} chapters and appendices', '; no description for: ' + ', '.join(missing) if missing else '')

if __name__ == '__main__':
    main()
