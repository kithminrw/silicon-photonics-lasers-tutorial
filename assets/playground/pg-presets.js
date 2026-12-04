// Photonics Playground: the devices. Each preset turns a few parameters (µm) and the two indices into a scene: the
// structures, the mode source and the ports. Everything is 2D: the core index stands for the slab's effective index
// (2.848 is the TE-like index of a 220 nm silicon slab, Chapter 6), so the numbers are a 2D model of the real chip.
import { PLATFORMS, platformIndices, platformMaterials } from './pg-materials.js';

const box = (x0, x1, y0, y1, n) => ({ type: 'box', center: [(x0 + x1) / 2, (y0 + y1) / 2], size: [x1 - x0, y1 - y0], n });
const wgx = (x0, x1, y, w, n) => box(x0, x1, y - w / 2, y + w / 2, n);
const wgy = (x, y0, y1, w, n) => box(x - w / 2, x + w / 2, y0, y1, n);
const sbend = (x, y, L, D, w, n) => ({ type: 'sbend', start: [x, y], length: L, offset: D, width: w, n });
const port = (name, x, y, normal, dir, span, modes) => Object.assign({ name, center: [x, y], normal, dir, span }, modes ? { modes } : {});
const srcAt = (x, y, span, portName) => ({ center: [x, y], normal: 'x', dir: '+', span, port: portName || 'in' });
const r2 = v => Math.round(v * 1000) / 1000;

export const MATERIALS = {
  core: [['2.848', 'Si, 220 nm slab, TE-like (2D)'], ['2.053', 'Si, 220 nm slab, TM-like (2D)'], ['3.476', 'Si, bulk'], ['1.996', 'SiN, bulk'], ['2.138', 'LiNbO₃, extraordinary'], ['3.17', 'InP, bulk']],
  clad: [['1.444', 'SiO₂'], ['1.000', 'air'], ['1.318', 'water'], ['1.540', 'polymer']]
};

// converged MEEP 2D runs of the bend preset (500 nm core, 2.848 in 1.444, total power at 1550 nm), from the FDTD demo
const MEEP_BEND = { '0.75': 0.766, '1.00': 0.883, '1.25': 0.941, '1.50': 0.966, '1.75': 0.976, '2.00': 0.983, '2.25': 0.988, '2.50': 0.990, '2.75': 0.992, '3.00': 0.994 };

export const PRESETS = [
  {
    id: 'straight', name: 'Straight waveguide',
    blurb: 'The sanity check: the source launches the guide’s own mode, so all of it should arrive. Watch the pulse spread as it travels, and how coarse cells make n_eff drift.',
    params: [{ k: 'w', label: 'width', min: 0.2, max: 1.5, step: 0.01, value: 0.5, unit: 'µm' }, { k: 'L', label: 'length', min: 4, max: 40, step: 0.5, value: 8, unit: 'µm' }],
    build(p, nc, nb) {
      const y = 1.6, sp = p.w + 1.8;
      return { size: [p.L, 3.2], background: nb, structures: [wgx(-1, p.L + 1, y, p.w, nc)], source: srcAt(0.6, y, sp),
        ports: [port('in', 1.2, y, 'x', '-', sp), port('out', p.L - 1, y, 'x', '+', sp)] };
    }
  },
  {
    id: 'bend', name: '90° bend',
    blurb: 'A circular bend. Tighter bends radiate where the straight guide meets the arc, and some light arrives in the second (odd) mode. Compare with the MEEP numbers below.',
    params: [{ k: 'R', label: 'bend radius R', min: 0.75, max: 3, step: 0.05, value: 1.5, unit: 'µm' }, { k: 'w', label: 'width', min: 0.3, max: 0.8, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const y0 = 1, xo = 5.8, xc = xo - p.R, cy = y0 + p.R;
      return { size: [7, 5], background: nb,
        structures: [wgx(-1, xc, y0, p.w, nc), { type: 'arc', center: [xc, cy], radius: p.R, width: p.w, start: 270, end: 360, n: nc }, wgy(xo, cy, 6, p.w, nc)],
        source: srcAt(0.6, y0, 1.8), ports: [port('in', 1.2, y0, 'x', '-', 1.8), port('out', xo, 4.4, 'y', '+', 1.8, 2)] };
    },
    reference(p, nc, nb, lo, hi) {
      const key = (Math.round(p.R * 4) / 4).toFixed(2);
      if (typeof nc !== 'number' || typeof nb !== 'number' || Math.abs(p.w - 0.5) > 1e-9 || Math.abs(nc - 2.848) > 1e-6 || Math.abs(nb - 1.444) > 1e-6 || Math.abs(p.R - +key) > 1e-9 || !(lo <= 1.55 && hi >= 1.55) || !MEEP_BEND[key]) return null;
      return { lam: 1.55, port: 'out', total: MEEP_BEND[key], text: 'Converged MEEP 2D run of this bend: ' + (100 * MEEP_BEND[key]).toFixed(1) + ' % of the power reaches the output at 1550 nm (all modes).' };
    }
  },
  {
    id: 'dc', name: 'Directional coupler',
    blurb: 'Two guides close together exchange power through their evanescent tails. The gap sets how fast, the length how far: find the 3 dB and full-crossover lengths.',
    params: [{ k: 'gap', label: 'gap', min: 0.1, max: 0.6, step: 0.01, value: 0.2, unit: 'µm' }, { k: 'Lc', label: 'coupling length', min: 0, max: 40, step: 0.5, value: 8, unit: 'µm' }, { k: 'w', label: 'width', min: 0.35, max: 0.7, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const lead = 1.5, Ls = 6, Lx = 2 * lead + 2 * Ls + p.Lc, y1 = 1.2, yf = y1 + 2.2, yn = y1 + p.w + p.gap, a = lead + Ls, b = a + p.Lc;
      const st = [wgx(-1, Lx + 1, y1, p.w, nc), wgx(-1, lead, yf, p.w, nc), sbend(lead, yf, Ls, yn - yf, p.w, nc)];
      if (p.Lc > 0) st.push(wgx(a, b, yn, p.w, nc));
      st.push(sbend(b, yn, Ls, yf - yn, p.w, nc), wgx(b + Ls, Lx + 1, yf, p.w, nc));
      return { size: [Lx, yf + 1.2], background: nb, structures: st, source: srcAt(0.5, y1, 1.8),
        ports: [port('in', 1.0, y1, 'x', '-', 1.8), port('through', Lx - 1, y1, 'x', '+', 1.8), port('cross', Lx - 1, yf, 'x', '+', 1.8), port('isolated', 1.0, yf, 'x', '-', 1.8)] };
    }
  },
  {
    id: 'ring', name: 'Ring resonator',
    blurb: 'Light couples into the ring and comes back in phase every free spectral range: dips in the through port, peaks at the drop. A wider gap gives a higher Q, and a high-Q ring takes FDTD a long time to ring down (Q 1000 needs about 10 ps).',
    sim: { maxPs: 14 },
    params: [{ k: 'R', label: 'radius R', min: 1.5, max: 8, step: 0.1, value: 2.5, unit: 'µm' }, { k: 'gap', label: 'gap', min: 0.05, max: 0.5, step: 0.01, value: 0.1, unit: 'µm' },
      { k: 'drop', label: 'drop bus', min: 0, max: 1, step: 1, value: 1, unit: '', options: ['all-pass', 'add-drop'] }, { k: 'w', label: 'width', min: 0.35, max: 0.7, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const yb = 1.2, yc = yb + p.w + p.gap + p.R, Lx = r2(2 * p.R + p.w + 6), xc = Lx / 2, yt = yc + p.R + p.w + p.gap;
      const st = [wgx(-1, Lx + 1, yb, p.w, nc), { type: 'ring', center: [xc, yc], radius: p.R, width: p.w, n: nc }];
      const ports = [port('in', 1.0, yb, 'x', '-', 1.8), port('through', Lx - 1, yb, 'x', '+', 1.8)];
      if (p.drop) { st.push(wgx(-1, Lx + 1, yt, p.w, nc)); ports.push(port('drop', 1.0, yt, 'x', '-', 1.8), port('add', Lx - 1, yt, 'x', '+', 1.8)); }
      return { size: [Lx, r2(p.drop ? yt + 1.2 : yc + p.R + p.w / 2 + 1.2)], background: nb, structures: st, source: srcAt(0.5, yb, 1.8), ports };
    }
  },
  {
    id: 'mmi', name: 'MMI splitter (1 × 2)',
    blurb: 'A wide multimode section images the input: at the right length (5.3 µm here) the single input splits into two equal spots. Sweep the length and watch the self-images move; narrow access guides lose more light.',
    params: [{ k: 'W', label: 'MMI width', min: 1.5, max: 5, step: 0.05, value: 2.5, unit: 'µm' }, { k: 'L', label: 'MMI length', min: 1, max: 20, step: 0.1, value: 5.3, unit: 'µm' },
      { k: 'sep', label: 'output separation', min: 0.8, max: 3, step: 0.05, value: 1.25, unit: 'µm' }, { k: 'w', label: 'access width', min: 0.35, max: 1.2, step: 0.01, value: 0.8, unit: 'µm' }],
    build(p, nc, nb) {
      const xi = 2, Ls = 5, Lx = r2(xi + p.L + Ls + 2), sF = Math.max(2.4, p.sep), Ly = r2(Math.max(p.W, sF + 1.8) + 1.6), yc = Ly / 2, sp = Math.min(1.8, sF - 0.2);
      const st = [wgx(-1, xi, yc, p.w, nc), box(xi, xi + p.L, yc - p.W / 2, yc + p.W / 2, nc)];
      [1, -1].forEach(s => { st.push(sbend(xi + p.L, yc + s * p.sep / 2, Ls, s * (sF - p.sep) / 2, p.w, nc), wgx(xi + p.L + Ls, Lx + 1, yc + s * sF / 2, p.w, nc)); });
      return { size: [Lx, Ly], background: nb, structures: st, source: srcAt(0.5, yc, 1.8),
        ports: [port('in', 1.0, yc, 'x', '-', 1.8), port('upper', Lx - 1, yc + sF / 2, 'x', '+', sp), port('lower', Lx - 1, yc - sF / 2, 'x', '+', sp)] };
    }
  },
  {
    id: 'ybranch', name: 'Y-branch',
    blurb: 'The simplest splitter: one guide forks into two S-bends. Longer, gentler arms lose less light; a short fork radiates at the junction and sends some light into each arm’s second mode.',
    params: [{ k: 'Ls', label: 'arm length', min: 2, max: 15, step: 0.25, value: 10, unit: 'µm' }, { k: 'sF', label: 'arm separation', min: 1.2, max: 4, step: 0.05, value: 2.4, unit: 'µm' }, { k: 'w', label: 'width', min: 0.35, max: 0.7, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const xi = 2, Lx = r2(xi + p.Ls + 2.5), Ly = r2(p.sF + 3), yc = Ly / 2, sp = Math.min(1.8, p.sF - 0.2);
      const st = [wgx(-1, xi, yc, p.w, nc)];
      [1, -1].forEach(s => { st.push(sbend(xi, yc, p.Ls, s * p.sF / 2, p.w, nc), wgx(xi + p.Ls, Lx + 1, yc + s * p.sF / 2, p.w, nc)); });
      return { size: [Lx, Ly], background: nb, structures: st, source: srcAt(0.5, yc, 1.8),
        ports: [port('in', 1.0, yc, 'x', '-', 1.8), port('upper', Lx - 1, yc + p.sF / 2, 'x', '+', sp), port('lower', Lx - 1, yc - p.sF / 2, 'x', '+', sp)] };
    }
  },
  {
    id: 'crossing', name: 'Waveguide crossing',
    blurb: 'Two guides cross at right angles. A plain crossing scatters light into the other arm; widening the centre (a small MMI) lets the mode pass with less loss and crosstalk.',
    params: [{ k: 'wc', label: 'centre width', min: 0.35, max: 2, step: 0.05, value: 0.5, unit: 'µm' }, { k: 'Lt', label: 'taper length', min: 0.5, max: 4, step: 0.1, value: 2, unit: 'µm' }, { k: 'w', label: 'width', min: 0.35, max: 0.7, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const Lx = r2(2 * p.Lt + 6), c = Lx / 2, w = p.w, h = p.wc / 2;
      const st = [wgx(-1, Lx + 1, c, w, nc), wgy(c, -1, Lx + 1, w, nc)];
      if (p.wc > w) {
        st.push({ type: 'polygon', n: nc, points: [[c - p.Lt, c - w / 2], [c, c - h], [c + p.Lt, c - w / 2], [c + p.Lt, c + w / 2], [c, c + h], [c - p.Lt, c + w / 2]] });
        st.push({ type: 'polygon', n: nc, points: [[c - w / 2, c - p.Lt], [c - h, c], [c - w / 2, c + p.Lt], [c + w / 2, c + p.Lt], [c + h, c], [c + w / 2, c - p.Lt]] });
      }
      return { size: [Lx, Lx], background: nb, structures: st, source: srcAt(0.5, c, 1.8),
        ports: [port('in', 1.0, c, 'x', '-', 1.8), port('through', Lx - 1, c, 'x', '+', 1.8), port('up', c, Lx - 1, 'y', '+', 1.8), port('down', c, 1.0, 'y', '-', 1.8)] };
    }
  },
  {
    id: 'bragg', name: 'Bragg grating',
    blurb: 'A periodic corrugation reflects the wavelength that matches twice its period, λ_B = 2 n_eff Λ; more periods make the stop band deeper and narrower. The abrupt teeth scatter much of the light into radiation, so they couple more weakly than the simple n_eff picture predicts, and not monotonically: try Δw = 0.2 µm.',
    params: [{ k: 'per', label: 'period Λ', min: 0.25, max: 0.4, step: 0.001, value: 0.304, unit: 'µm' }, { k: 'dw', label: 'corrugation Δw', min: 0.01, max: 0.4, step: 0.005, value: 0.1, unit: 'µm' },
      { k: 'Np', label: 'periods', min: 5, max: 400, step: 1, value: 150, unit: '' }, { k: 'w', label: 'width', min: 0.35, max: 0.7, step: 0.01, value: 0.5, unit: 'µm' }],
    sim: { points: 201 },
    // the playground's own convergence study of the default grating (2 Dec 2026): the 50 nm teeth are 1.5 cells deep at
    // 16 cells per λ, and sub-pixel smoothing is least accurate at their corners, so the peak creeps up as the grid refines
    reference(p, nc, nb, lo, hi) {
      const q = Object.assign({ per: 0.304, dw: 0.1, Np: 150, w: 0.5 }, p);
      if (typeof nc !== 'number' || typeof nb !== 'number' || Math.abs(nc - 2.848) > 1e-6 || Math.abs(nb - 1.444) > 1e-6 || Math.abs(q.per - 0.304) > 1e-9 ||
        Math.abs(q.dw - 0.1) > 1e-9 || +q.Np !== 150 || Math.abs(q.w - 0.5) > 1e-9 || !(lo <= 1.545 && hi >= 1.545)) return null;
      return { lam: 1.545, port: 'in', kind: 'R', text: 'The 50 nm teeth are only 1.5 cells deep at 16 cells per λ, so this grating converges slowly: its peak reflection is 54 % at 16 cells per λ, 60 % at 24, 65 % at 32 and 71 % at 48, near 1545 nm (the centre the mode solver predicts is 1546.6 nm). Raise the cells per λ, or sweep them in the Sweep tab, to watch it converge.' };
    },
    build(p, nc, nb) {
      const xg = 3, Lx = r2(xg + p.Np * p.per + 3), yc = 1.6;
      const st = [wgx(-1, Lx + 1, yc, p.w, nc)];
      for (let k = 0; k < p.Np; k++) st.push(box(r2(xg + k * p.per), r2(xg + k * p.per + p.per / 2), yc - (p.w + p.dw) / 2, yc + (p.w + p.dw) / 2, nc));
      return { size: [Lx, 3.2], background: nb, structures: st, source: srcAt(0.6, yc, 2), ports: [port('in', 1.2, yc, 'x', '-', 2), port('out', Lx - 1.2, yc, 'x', '+', 2)] };
    }
  },
  {
    // Chapter 15 and Lab 6: a shallow-etched grating seen from the side, E_z (TE) normal to the picture. The slab's mode
    // is launched from the waveguide; the light the grating sends up is overlapped with the fibre's mode (pg-gc.js).
    id: 'gc', name: 'Grating coupler (side view)', side: true,
    blurb: 'A grating coupler seen from the side: the chip’s silicon (220 nm, 70 nm grooves) on 2 µm of buried oxide over the substrate, with the cladding above. The waveguide’s TE mode runs into the grating, which sends most of it up and some down into the substrate; the light going up, overlapped with a fibre’s mode at the fibre’s angle, is what a fibre would collect (by reciprocity, the same as fibre to chip). Thicken the buried oxide to watch the light reflected from the substrate add up or cancel; change the period to move the peak. Apodise it by ramping the fill factor over the first periods: 16 periods from 0.9 keep the peak at 1550 nm and lift the coupling from −2.70 to −2.33 dB, the overlap with the fibre from 84 to 91 %, while the share going up stays at 64 % (Chapter 15: apodising fixes the overlap, not the directionality). Silicon 3.476 and oxide 1.444, as in Lab 6, or each following its n(λ) (the Materials card); the cladding menu sets what is above the chip.',
    sim: { lmin: 1.45, lmax: 1.65, points: 101, maxPs: 4, N: 24 },
    params: [{ k: 'per', label: 'period Λ', min: 0.45, max: 0.8, step: 0.001, value: 0.607, unit: 'µm' }, { k: 'ff', label: 'fill factor', min: 0.2, max: 0.8, step: 0.01, value: 0.5, unit: '' },
      { k: 'etch', label: 'etch depth', min: 0.02, max: 0.22, step: 0.005, value: 0.07, unit: 'µm' }, { k: 'Np', label: 'periods', min: 5, max: 60, step: 1, value: 30, unit: '' },
      { k: 'box', label: 'buried oxide', min: 1, max: 3.5, step: 0.01, value: 2, unit: 'µm' }, { k: 'angle', label: 'fibre angle (air)', min: 0, max: 20, step: 0.5, value: 8, unit: '°' },
      { k: 'Na', label: 'apodised periods', min: 0, max: 30, step: 1, value: 0, unit: '' }, { k: 'ff0', label: 'first fill factor (apodised)', min: 0.5, max: 0.9, step: 0.01, value: 0.9, unit: '' }],
    // disp: silicon and oxide from the library, following n(λ) (an oxide cladding too); else Lab 6's constant indices
    build(p, nc, nb, disp) {
      // apodisation (Chapter 15, Section 15.3): the first Na teeth ramp the fill factor linearly from ff0 down to ff,
      // narrow grooves first, a weak start that shapes the emitted beam towards the fibre's Gaussian. The period stays
      // the same: chirping it by Lab 6's slab model (n = ff n_220 + (1 − ff) n_150) moved the peak 24 nm to the blue in
      // these runs, while at a constant period 16 teeth from 0.9 keep it at 1550 nm (3 Dec 2026, 24 cells per λ)
      const xg = 2, Na = Math.max(0, Math.min(p.Np, Math.round(p.Na || 0))), ff0 = p.ff0 == null ? 0.9 : p.ff0, teeth = [];
      let xk = xg;
      for (let k = 0; k < p.Np; k++) {
        const f = k < Na ? ff0 + (p.ff - ff0) * k / Na : p.ff;
        teeth.push([r2(xk + f * p.per), r2(xk + p.per)]); xk += p.per;
      }
      const nSi = disp ? 'Si' : 3.476, nOx = disp ? 'SiO2' : 1.444, L = r2(xk - xg), Lx = r2(xg + L + 1), yb = 0.4, ys = r2(yb + p.box), yt = r2(ys + 0.22), Ly = r2(yt + 1);
      const st = [box(-1, Lx + 1, -1, yb, nSi), box(-1, Lx + 1, yb, ys, nOx), box(-1, Lx + 1, ys, yt, nSi)];
      const ncl = disp && Math.abs(nb - 1.444) < 1e-6 ? 'SiO2' : nb;
      teeth.forEach(([a, b]) => st.push(box(a, b, r2(yt - p.etch), yt + 0.1, ncl)));
      const x0 = xg - 0.6, x1 = Lx - 0.05;
      return { size: [Lx, Ly], background: ncl, pol: 'TE', structures: st, source: { center: [xg - 1.6, ys], normal: 'x', dir: '+', span: 2, port: 'in' },
        ports: [port('in', xg - 1, ys, 'x', '-', 2), Object.assign(port('up', r2((x0 + x1) / 2), yt + 0.6, 'y', '+', r2(x1 - x0)), { flux: true }), Object.assign(port('down', r2((x0 + x1) / 2), yb / 2, 'y', '-', r2(x1 - x0)), { flux: true }), port('through', r2(xg + L + 0.5), ys, 'x', '+', 2)],
        gc: { xg, L, nc: nb, angle: p.angle } };
    },
    // Lab 6's MEEP runs of the same grating, converged (Table L6.1: 60 to 100 pixels per µm). This preset's own grid
    // study (3 Dec 2026, on the GPU): 16 / 24 / 32 cells per λ in silicon (36 / 54 / 72 per µm) put the peak at 1554.8 /
    // 1551.8 / 1551.1 nm and give −2.69 / −2.70 / −2.70 dB, 42.9 / 43.0 / 43.0 nm, directionality 65.8 / 65.7 / 65.8 %,
    // overlap 83.8 / 83.7 / 83.7 %, fibre 4.26 µm from the start, α 0.127 / 0.126 / 0.124 /µm
    reference(p, nc, nb, lo, hi) {
      const q = Object.assign({ per: 0.607, ff: 0.5, etch: 0.07, Np: 30, box: 2, angle: 8, Na: 0 }, p);
      if (Math.abs(nb - 1.444) > 1e-6 || Math.round(q.Na) !== 0 || Math.abs(q.per - 0.607) > 1e-9 || Math.abs(q.ff - 0.5) > 1e-9 || Math.abs(q.etch - 0.07) > 1e-9 || +q.Np !== 30 || Math.abs(q.box - 2) > 1e-9 || Math.abs(q.angle - 8) > 1e-9 || !(lo <= 1.5 && hi >= 1.6)) return null;
      return { lam: 1.5505, port: 'up', kind: 'gc', text: 'Lab 6 ran this grating in MEEP on grids up to 100 pixels per µm (Table L6.1): converged, it peaks at 1550.2–1550.9 nm with −2.68 dB into the fibre, a 1 dB bandwidth of 43.0 nm, directionality 65.9 % and an overlap of 83.5 % (MEEP’s default 30 pixels per µm puts the peak 9 nm redder, at 1559.2 nm). More cells per λ here move the peak towards 1551 nm the same way.' };
    }
  },
  {
    id: 'taper', name: 'Taper',
    blurb: 'A linear taper widens the guide. Slow enough (adiabatic) and the light stays in the fundamental mode; too abrupt and power leaks into higher modes and radiation.',
    params: [{ k: 'w2', label: 'output width', min: 0.5, max: 3, step: 0.05, value: 2, unit: 'µm' }, { k: 'Lt', label: 'taper length', min: 0.1, max: 20, step: 0.1, value: 2, unit: 'µm' }, { k: 'w', label: 'input width', min: 0.3, max: 0.8, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const x0 = 2, Lx = r2(x0 + p.Lt + 3), Ly = r2(Math.max(p.w2, 1) + 2.6), yc = Ly / 2;
      const st = [wgx(-1, x0, yc, p.w, nc), { type: 'polygon', n: nc, points: [[x0, yc - p.w / 2], [x0 + p.Lt, yc - p.w2 / 2], [x0 + p.Lt, yc + p.w2 / 2], [x0, yc + p.w / 2]] }, wgx(x0 + p.Lt, Lx + 1, yc, p.w2, nc)];
      return { size: [Lx, Ly], background: nb, structures: st, source: srcAt(0.5, yc, p.w + 1.6),
        ports: [port('in', 1.0, yc, 'x', '-', p.w + 1.6), port('out', Lx - 1, yc, 'x', '+', Math.min(Ly - 0.4, p.w2 + 1.8), 3)] };
    }
  },
  {
    // Section 6.1's slot waveguide (Figure 6.2's two 250 nm rails and 100 nm gap): two rails with a narrow gap, reached from a strip by a converter that opens the slot
    // as a wedge while the outside widens. The 2D picture's E is in plane, across the slot, so |E| shows the jump.
    id: 'slot', name: 'Slot waveguide',
    blurb: 'Two silicon rails with a narrow gap between them. The light’s electric field crosses the gap’s walls, and since the normal D = εE is continuous the field just inside the gap is (n_core / n_gap)² times stronger than just inside the rails: 3.9 times in this 2D model (3.4 on its 23 nm cells, which blur the wall), 5.8 in a real chip of silicon and oxide. Show “|E| at λ₀” after a run to see the light gathered in the gap, which is why slots make sensors and nonlinear devices (Chapter 6). A wedge-shaped converter takes the strip’s mode into the slot and back: 3 µm long, it passes 99.9 % of the light; shorten it to 1 µm (98.7 %) or 0.2 µm (92 %) to watch it lose some.',
    sim: { N: 24 },
    params: [{ k: 's', label: 'slot width', min: 0.05, max: 0.3, step: 0.005, value: 0.1, unit: 'µm' }, { k: 'wr', label: 'rail width', min: 0.15, max: 0.4, step: 0.005, value: 0.25, unit: 'µm' },
      { k: 'Ls', label: 'slot length', min: 1, max: 30, step: 0.5, value: 5, unit: 'µm' }, { k: 'Lt', label: 'converter length', min: 0.2, max: 10, step: 0.1, value: 3, unit: 'µm' }, { k: 'w', label: 'strip width', min: 0.3, max: 0.8, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const x1 = 2, x2 = r2(x1 + p.Lt), x3 = r2(x2 + p.Ls), x4 = r2(x3 + p.Lt), Lx = r2(x4 + 2), W = r2(2 * p.wr + p.s), Ly = r2(Math.max(W, p.w) + 2.6), yc = Ly / 2, hw = p.w / 2, hW = W / 2, hs = p.s / 2;
      const st = [wgx(-1, x1, yc, p.w, nc), { type: 'polygon', n: nc, points: [[x1, yc - hw], [x2, yc - hW], [x2, yc + hW], [x1, yc + hw]] }, box(x2, x3, yc - hW, yc + hW, nc),
        { type: 'polygon', n: nc, points: [[x3, yc - hW], [x4, yc - hw], [x4, yc + hw], [x3, yc + hW]] }, wgx(x4, Lx + 1, yc, p.w, nc),
        { type: 'polygon', n: nb, points: [[x1, yc], [x2, yc - hs], [x3, yc - hs], [x4, yc], [x3, yc + hs], [x2, yc + hs]] }];   // the slot, pointed at both ends
      return { size: [Lx, Ly], background: nb, structures: st, source: srcAt(0.5, yc, p.w + 1.6), ports: [port('in', 1.0, yc, 'x', '-', p.w + 1.6), port('out', Lx - 1, yc, 'x', '+', p.w + 1.6)] };
    }
  },
  {
    // Sections 6.1 and 13.7's subwavelength grating: silicon segments much shorter than the light's period inside them act as one
    // uniform medium of intermediate index; a strip reaches it through a bridge that narrows to a point.
    id: 'swg', name: 'Subwavelength-grating waveguide',
    blurb: 'A guide cut into short silicon segments. With a period well below the Bragg period λ / (2 n_eff), the light cannot resolve the segments and sees one uniform material of intermediate index: it passes without reflection, with a weaker, wider mode than a strip (Chapter 13, Section 13.7). A bridge that narrows to a point takes the strip’s mode in and out. At the default 0.2 µm period 99.9 % of the light passes. Lengthen the period and the Bragg stop band arrives: at 0.37 µm its red edge reaches 1550 nm, at 0.4 µm the grating reflects the whole band (over 92 %), and at 0.45 µm, past the Bragg regime, the light leaves the guide instead, as in a grating coupler. The duty cycle tunes the index.',
    sim: { N: 24, points: 201 },
    params: [{ k: 'per', label: 'period Λ', min: 0.12, max: 0.5, step: 0.005, value: 0.2, unit: 'µm' }, { k: 'dc', label: 'duty cycle', min: 0.3, max: 0.8, step: 0.01, value: 0.5, unit: '' },
      { k: 'L', label: 'SWG length', min: 1, max: 30, step: 0.5, value: 6, unit: 'µm' }, { k: 'Lt', label: 'bridge taper length', min: 0.5, max: 10, step: 0.1, value: 4, unit: 'µm' }, { k: 'w', label: 'width', min: 0.35, max: 1, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const x1 = 2, x2 = r2(x1 + p.Lt), x3 = r2(x2 + p.L), x4 = r2(x3 + p.Lt), Lx = r2(x4 + 2), Ly = r2(p.w + 2.6), yc = Ly / 2, hw = p.w / 2;
      const st = [wgx(-1, x1, yc, p.w, nc), { type: 'polygon', n: nc, points: [[x1, yc - hw], [x2, yc], [x1, yc + hw]] }, { type: 'polygon', n: nc, points: [[x3, yc], [x4, yc - hw], [x4, yc + hw]] }, wgx(x4, Lx + 1, yc, p.w, nc)];
      for (let k = 0; x1 + k * p.per < x4 - 1e-9; k++) { const a = r2(x1 + k * p.per); st.push(box(a, Math.min(x4, r2(a + p.dc * p.per)), yc - hw, yc + hw, nc)); }
      return { size: [Lx, Ly], background: nb, structures: st, source: srcAt(0.5, yc, p.w + 1.6), ports: [port('in', 1.0, yc, 'x', '-', p.w + 1.6), port('out', Lx - 1, yc, 'x', '+', p.w + 1.6)] };
    }
  },
  {
    // Section 13.8's photonic-crystal cavity in its 1D form, a nanobeam: a row of holes in a strip is a Bragg mirror, and
    // squeezing the spacing of the middle holes pulls one mode from the band edge into the gap, held between two mirrors
    id: 'phc', name: 'Photonic-crystal cavity (nanobeam)',
    blurb: 'A row of holes in a strip makes a Bragg mirror with a stop band; squeezing the spacing of the middle holes, gently from the mirrors inwards, pulls one mode into the stop band and traps it between the two mirrors. The spectrum shows the stop band as a deep trough, some 300 nm wide, and the cavity as a narrow peak inside it: with these settings 96 % of the light passes at 1550.7 nm, with a width of 2.3 nm, a Q of about 670; more mirror holes on each side make the peak narrower (a higher Q) and take the run longer to ring down (Chapter 13, Section 13.8). Show “|E| at λ₀” after a run to see the trapped mode when the peak sits at the centre wavelength.',
    sim: { maxPs: 10, points: 401, N: 20 },
    params: [{ k: 'a', label: 'hole spacing a', min: 0.25, max: 0.45, step: 0.001, value: 0.34, unit: 'µm' }, { k: 'r', label: 'hole radius', min: 0.05, max: 0.16, step: 0.005, value: 0.1, unit: 'µm' },
      { k: 'Nm', label: 'mirror holes per side', min: 1, max: 20, step: 1, value: 6, unit: '' }, { k: 'Nt', label: 'taper holes per side', min: 0, max: 10, step: 1, value: 5, unit: '' },
      { k: 'ac', label: 'middle spacing / a', min: 0.6, max: 1, step: 0.01, value: 0.84, unit: '' }, { k: 'w', label: 'width', min: 0.35, max: 0.9, step: 0.01, value: 0.5, unit: 'µm' }],
    build(p, nc, nb) {
      const Nt = Math.round(p.Nt), Nm = Math.round(p.Nm), gaps = [];
      for (let k = 0; k < Nt; k++) gaps.push(p.a * (p.ac + (1 - p.ac) * (k / Nt) * (k / Nt)));   // the spacing grows from the middle out
      for (let k = 0; k < Nm; k++) gaps.push(p.a);
      const half = []; let x = gaps.length ? gaps[0] / 2 : 0;
      for (let k = 0; k < gaps.length; k++) { half.push(x); if (k + 1 < gaps.length) x += gaps[k + 1]; }
      const ext = (half.length ? half[half.length - 1] : 0) + p.r, xc = r2(2.5 + ext), Lx = r2(2 * xc), Ly = r2(p.w + 2.6), yc = Ly / 2;
      const st = [wgx(-1, Lx + 1, yc, p.w, nc)];
      half.forEach(u => { [xc - u, xc + u].forEach(cx => st.push({ type: 'disk', center: [r2(cx), yc], radius: p.r, n: nb })); });
      return { size: [Lx, Ly], background: nb, structures: st, source: srcAt(0.5, yc, p.w + 1.6), ports: [port('in', 1.0, yc, 'x', '-', p.w + 1.6), port('out', Lx - 1, yc, 'x', '+', p.w + 1.6)] };
    }
  }
];

export const DEFAULT_SIM = { lmin: 1.5, lmax: 1.6, points: 101, N: 16, pml: 12, courant: 0.5, cw: false, decayDb: 50, maxPs: 5, engine: 'auto' };

export function presetById(id) { return PRESETS.find(p => p.id === id) || PRESETS[1]; }

export function defaultParams(pr) { const o = {}; pr.params.forEach(q => { o[q.k] = q.value; }); return o; }

export const DEFAULT_STACK = { id: 'soi', t: 0.22, slab: 0, disp: true };

// the platform's layer stack with the user's thicknesses
export function stackOf(st) {
  const pf = Object.assign({}, PLATFORMS.find(p => p.id === st.id) || PLATFORMS[0]);
  if (st.t > 0) pf.t = st.t;
  if (st.slab >= 0) pf.slab = Math.min(st.slab, pf.t - 0.01);
  return pf;
}

// the full scene: geometry from the preset (or a custom scene) plus the simulation settings. With a layer stack the core
// and the region beside it are the stack's effective indices, tabulated over the band (dispersive) or at its centre.
export function makeScene(state) {
  const s = state.sim;
  let geo;
  if (state.custom) geo = state.custom;
  else {
    const pr = presetById(state.preset), p = Object.assign(defaultParams(pr), state.p);
    if (pr.side) geo = pr.build(p, null, +state.clad, !!state.sideDisp);   // a side view has its own silicon and oxide; the cladding is the user's
    else if (state.mat === 'stack') {
      const pf = stackOf(state.stack), lc = (s.lmin + s.lmax) / 2;
      let materials;
      if (state.stack.disp && !s.cw) materials = platformMaterials(pf, s.lmin, s.lmax, 11);
      else { const r = platformIndices(pf, lc); materials = { core: { n: +r.core.toFixed(6) }, side: { n: +r.side.toFixed(6) } }; }
      geo = Object.assign(pr.build(p, 'core', 'side'), { materials });
    } else geo = pr.build(p, +state.core, +state.clad);
  }
  return Object.assign({}, geo, {
    wavelength: { min: s.lmin, max: s.lmax, n: s.points },
    grid: { cellsPerWavelength: s.N }, pml: s.pml, courant: s.courant,
    run: { cw: !!s.cw, decay: Math.pow(10, -s.decayDb / 10), maxTime: s.maxPs * 1000 }
  });
}
