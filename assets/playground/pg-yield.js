// Photonics Playground: the circuit over many dies, the engine of the Circuits tab's Variability and yield card.
// Nothing here touches the page, so it runs in a worker (pg-yield-worker.js) and keeps the page free; where module
// workers are missing, the tab runs it on the page a slice at a time.
import { solve, perturb, laserAnalysis, paramsOf } from './pg-circuit.js';

export const MC_METRICS = {
  shift: { name: 'shift of the notch (or peak), nm', unit: 'nm', dp: 3 },
  tx: { name: 'power at the laser wavelength, dB', unit: 'dB', dp: 2 },
  lock: { name: 'heater power to bring the notch back, mW', unit: 'mW', dp: 2, heater: true },
  llam: { name: 'lasing wavelength shift, nm', unit: 'nm', dp: 3, laser: true, noOut: true },
  lth: { name: 'threshold current, mA', unit: 'mA', dp: 2, laser: true, noOut: true },
  lsmsr: { name: 'side-mode suppression, dB', unit: 'dB', dp: 1, laser: true },
  lpow: { name: 'output power, mW', unit: 'mW', dp: 3, laser: true }
};

// the notches (sgn −1) or peaks (+1) of a spectrum in dB, each with its prominence: how far it stands out of what is
// around it, so a grating coupler's slope does not make a notch at the edge of the band look the deepest
export function features(dB, sgn) {
  const n = dB.length, out = [];
  for (let f = 1; f + 1 < n; f++) {
    const v = sgn * dB[f]; if (!(v >= sgn * dB[f - 1] && v > sgn * dB[f + 1])) continue;
    let a = v, b = v;
    for (let q = f - 1; q >= 0 && sgn * dB[q] <= v; q--) a = Math.min(a, sgn * dB[q]);
    for (let q = f + 1; q < n && sgn * dB[q] <= v; q++) b = Math.min(b, sgn * dB[q]);
    out.push({ f, prom: v - Math.max(a, b) });
  }
  return out;
}
export function specOf(r, k, m) { const y = new Float64Array(r.nf); for (let f = 0; f < r.nf; f++) { const o = 2 * ((f * r.np + m) * r.np + k); y[f] = r.S[o] * r.S[o] + r.S[o + 1] * r.S[o + 1]; } return y; }
// a notch (sgn −1) or peak (+1) in a window, its wavelength refined by a parabola through the three best points
export function extremum(nt, k, m, lc, half, sgn, n) {
  const r = solve(nt, lc - half, lc + half, n || 401), y = specOf(r, k, m); let bf = 0;
  for (let f = 1; f < r.nf; f++) if (sgn * y[f] > sgn * y[bf]) bf = f;
  if (bf === 0 || bf === r.nf - 1) return { lam: r.lam[bf], edge: true };
  const a = y[bf - 1], b = y[bf], c = y[bf + 1], den = a - 2 * b + c, d = den ? 0.5 * (a - c) / den : 0;
  return { lam: r.lam[bf] + d * (r.lam[1] - r.lam[0]), edge: false };
}
// follow it from a guess: if it lies beyond the window, move to the window's edge and look wider
export function track(nt, k, m, guess, half, sgn, cap) {
  for (let t = 0; t < 5; t++) { const e = extremum(nt, k, m, guess, half, sgn); if (!e.edge) return e.lam; guess = e.lam; half = Math.min(cap, half * 3); }
  return NaN;
}
// what one die is measured by: { nom, eval(e), note, ... } for the chosen measure
export function setupYield(net, opt) {
  const [a, b, nf] = opt.range, met = opt.met, M = MC_METRICS[met], to = opt.to;
  if (M.laser) {
    const opt = { lam0: a, lam1: b }, t0 = performance.now(), la0 = laserAnalysis(net, opt), ms = performance.now() - t0;
    if (!la0 || la0.error) return { error: la0 ? la0.error : 'There is no laser.' };
    if (!M.noOut && !la0.outs.includes(to)) return { error: 'Choose an output of the laser.' };
    const val = la => met === 'llam' ? 1000 * (la.lam - la0.lam) : met === 'lth' ? la.Ith : met === 'lsmsr' ? la.smsr[to] : 1e3 * la.Pnow[to];
    return { nom: val(la0), ms, ref: met === 'llam' ? 'lasing at ' + (1000 * la0.lam).toFixed(3) + ' nm' : null,
      eval: e => { try { const la = laserAnalysis(perturb(net, e), opt); return !la || la.error ? NaN : val(la); } catch (err) { return NaN; } },
      note: 'the laser analysed afresh on every die, ' + Math.round(ms) + ' ms each' };
  }
  const res = solve(net, a, b, nf);
  const from = opt.from, k = res.pins.indexOf(from), m = res.pins.indexOf(to); if (k < 0 || m < 0) return { error: 'Choose the input pin (light into, above) and an output.' };
  if (met === 'tx') {
    const lamL = opt.lamL; if (!(lamL > 0)) return { error: 'Set the laser wavelength in the eye card.' };
    const T = nt => 10 * Math.log10(Math.max(1e-15, specOf(solve(nt, lamL, lamL, 2), k, m)[0]));
    return { nom: T(net), eval: e => T(perturb(net, e)), note: 'the power from ' + from + ' into ' + to + ' at ' + (1000 * lamL).toFixed(3) + ' nm (the eye card’s laser)' };
  }
  // the notch or peak to follow: as prominent as any (within 3 dB), nearest the middle of the range; the next such one
  // gives the free spectral range
  const y = specOf(res, k, m), dB = Array.from(y, v => 10 * Math.log10(Math.max(1e-15, v))), srt = dB.slice().sort((p, q) => p - q), med = srt[srt.length >> 1], lo = srt[0], hi = srt[srt.length - 1];
  const sgn = med - lo > hi - med ? -1 : 1, ft = features(dB, sgn), top = ft.length ? Math.max(...ft.map(q => q.prom)) : 0;
  if (top < 1) return { error: 'The output hardly changes with wavelength: there is no notch or peak to follow.' };
  const cand = ft.filter(q => q.prom >= top - 3).map(q => q.f), mid = (res.lam[0] + res.lam[res.nf - 1]) / 2;
  const fc = cand.reduce((p, f) => Math.abs(res.lam[f] - mid) < Math.abs(res.lam[p] - mid) ? f : p, cand[0]);
  let fsr = null; cand.forEach(f => { const d = Math.abs(res.lam[f] - res.lam[fc]); if (f !== fc && d > 0 && (fsr == null || d < fsr)) fsr = d; });
  const grid = res.lam[1] - res.lam[0], cap = fsr ? 0.45 * fsr : (res.lam[res.nf - 1] - res.lam[0]) / 2;
  const l0 = track(net, k, m, res.lam[fc], 3 * grid, sgn, cap); if (!isFinite(l0)) return { error: 'The notch could not be followed.' };
  const h0 = Math.min(cap, 3e-4), sW = (track(perturb(net, { dW: 0.2, dt: 0 }), k, m, l0, h0, sgn, cap) - l0) / 0.2, sT = (track(perturb(net, { dW: 0, dt: 0.2 }), k, m, l0, h0, sgn, cap) - l0) / 0.2;
  const sL = Math.max(0, opt.sL || 0), what = (sgn < 0 ? 'the notch' : 'the peak') + ' at ' + (1000 * l0).toFixed(3) + ' nm from ' + from + ' into ' + to;
  const find = e => { const pred = l0 + sW * e.dW + sT * e.dt, half = Math.min(cap, 2e-5 + 0.05 * Math.abs(pred - l0) + 5 * Math.abs(sW) * sL); return track(perturb(net, e), k, m, pred, half, sgn, cap); };
  if (met === 'shift') return { nom: 0, eval: e => 1000 * (find(e) - l0), sens: [1000 * sW, 1000 * sT], fsr, ref: what, note: 'following ' + what };
  // the heater power that brings it back (heating only moves it red: a die whose notch lies red of the target uses the
  // next one, a free spectral range to the blue)
  const ht = net.comps.find(c => c.type === 'act' && c.data.kind === 'heater'), P0 = paramsOf(ht).drive;
  let eta;
  try { ht.params.drive = P0 + 1; const l1 = track(net, k, m, l0, Math.min(cap, 2e-3), sgn, cap); eta = track(net, k, m, l1, Math.min(cap, 1e-4), sgn, cap) - l0; } finally { ht.params.drive = P0; }
  if (!(eta > 0)) return { error: 'Heating ' + ht.id + ' does not move this notch to the red.' };
  return { nom: 0, eta, fsr, limit: (ht.data.dmax || 50) - P0, sens: [1000 * sW, 1000 * sT], ref: what,
    eval: e => { let d = l0 - find(e); if (!isFinite(d)) return NaN; if (fsr) d = ((d % fsr) + fsr) % fsr; else if (d < 0) return Infinity; return d / eta; },
    note: 'the power heater ' + ht.id + ' must add to bring ' + what + ' back' };
}
// the dies, always the same ones for the same settings: a width and a thickness error per die (normal, correlated by ρ),
// a local width error per waveguide, active part and grating, and a gap error per coupler
export function dieStream(net, sig) {
  let seed = 20240607; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, gau = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const parts = net.comps.filter(c => c.type === 'wg' || c.type === 'act' || c.type === 'dbr').map(c => c.id), dcs = net.comps.filter(c => c.type === 'dc').map(c => c.id);
  return () => {
    const z1 = gau(), z2 = gau(), dW = sig.sW * z1, dt = sig.sT * (sig.rho * z1 + Math.sqrt(1 - sig.rho * sig.rho) * z2), loc = {}, gap = {};
    if (sig.sL > 0) parts.forEach(id => { loc[id] = sig.sL * gau(); });
    if (sig.sG > 0) dcs.forEach(id => { gap[id] = sig.sG * gau(); });
    return { dW, dt, loc, gap };
  };
}
// the four process corners, three sigma out in width and thickness
export function cornersOf(S, sig) {
  return [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([p, q]) => { const e = { dW: 3 * sig.sW * p, dt: 3 * sig.sT * q }; let v; try { v = S.eval(e); } catch (err) { v = NaN; } return { dW: e.dW, dt: e.dt, v }; });
}
// what the page needs to know about a set-up (its eval stays where the dies are solved)
export const metaOf = S => ({ nom: S.nom, note: S.note, sens: S.sens || null, fsr: S.fsr || null, eta: S.eta || null, limit: S.limit, ref: S.ref || null });
