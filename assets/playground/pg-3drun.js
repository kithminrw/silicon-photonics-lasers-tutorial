// Photonics Playground: a 3D run away from the page, for grids larger than the 3D tab takes or runs too long to watch.
// The tab packs its set-up into a link (packSetup); run3d.html opens it, usually in a browser with no window started
// from a terminal, runs the normalization and the device as the tab does (runSetup), and saves what the tab draws as
// a file (packResult), which the tab opens again (unpackResult).
import { build3D, buildRef3D, stepTable3D, Analyzer3D, energy3D, C_UM_FS } from './pg-3d.js';
import { Gpu3D, MAX_STEPS_3D } from './pg-3d-gpu.js';

// the largest grid a run away from the page tries: below it, the graphics card's memory decides
export const HEADLESS_MAX = 2e8;

// ---------------------------------------------------------------- text for a link and for a file
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const f32b = a => b64(new Uint8Array(Float32Array.from(a).buffer));
const f32 = s => new Float32Array(unb64(s).buffer);
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }

// the set-up as JSON, deflated, in base64url (the part of the link after #s=)
export async function packSetup(o) {
  const z = await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'));
  return b64(z).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpackSetup(s) {
  const z = unb64(s.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(await pipe(z, new DecompressionStream('deflate-raw'))));
}

// ---------------------------------------------------------------- the run
// o: { scene, st, d0, P, nf, decayDb, maxPs } as the tab would run them. log(text) gets a line at the start, about
// every interval ms while it runs, and at the end of each phase
export async function runSetup(o, log, interval) {
  const G = build3D(o.scene, o.st, { d0: o.d0, P: o.P, nf: o.nf, maxCells: HEADLESS_MAX }), Gr = buildRef3D(G);
  const R = { G, Gr, A: new Analyzer3D(G), Ar: Gr ? new Analyzer3D(Gr) : null, refOk: false, n: 0, nr: 0, top: null, re: null, im: null, vol: null, why: '', gpu: 0, speed: 0 };
  const t0 = performance.now();
  log('grid ' + G.nx + ' × ' + G.ny + ' × ' + G.nz + ' = ' + (G.N / 1e6).toFixed(1) + ' M cells of ' + (1000 * G.d).toFixed(1) + ' nm');
  if (Gr) { R.nr = (await loop(Gr, R.Ar, 'normalization', o, log, interval || 10000)).n; R.refOk = true; }
  const r = await loop(G, R.A, 'device', o, log, interval || 10000, true);
  Object.assign(R, { n: r.n, why: r.why, gpu: r.gpu, speed: r.speed, top: r.sl.top, re: r.sl.re, im: r.sl.im, vol: r.vol, wall: (performance.now() - t0) / 1000 });
  return R;
}

async function loop(G, A, phase, o, log, interval, dev) {
  const E = await Gpu3D.create(G), dec = Math.pow(10, -o.decayDb / 10), tMax = o.maxPs * 1000;
  // batches sized to take about 250 ms, as in the tab: one submission that runs for seconds trips the operating
  // system's GPU watchdog
  let n = 0, eMax = 0, low = 0, k = Math.max(4, Math.min(200, Math.round(4e7 / G.N))), gpuMs = 0, why = '', last = performance.now(), sl = null, speed = 0, vol = null;
  const line = (fs, down) => phase + ': ' + Math.round(fs) + ' fs, energy down ' + down.toFixed(0) + ' dB, ' + (speed < 1e8 ? Math.round(speed / 1e6) + ' M' : (speed / 1e9).toFixed(2) + ' G') + ' cell updates/s';
  try {
    for (;;) {
      const tb = performance.now(), T = stepTable3D(G, n, k), r = await E.run(T.tab, k, T.steps.length, { slices: true }), dtb = performance.now() - tb;
      A.add(r.rec, T.steps); n += k; gpuMs += dtb;
      k = Math.max(4, Math.min(MAX_STEPS_3D, Math.round(k * Math.min(2, 250 / Math.max(1, dtb)))));
      sl = E.slices();
      const e = energy3D(G, sl.top); eMax = Math.max(eMax, e);
      if (!(e < 1e30)) throw new Error('the field grew without bound');
      const fs = n * G.dt * G.d / C_UM_FS, past = n * G.dt > G.tEnd, down = eMax > 0 && e > 0 ? -10 * Math.log10(e / eMax) : 0;
      if (past && e < dec * eMax) low++; else low = 0;
      speed = G.N * n / (gpuMs / 1000);
      if (low >= 2) why = 'decayed'; else if (fs >= tMax) why = 'time';
      if (why) { log(line(fs, down) + (why === 'decayed' ? ': decayed' : ': time limit')); break; }
      if (performance.now() - last > interval) { last = performance.now(); log(line(fs, down)); }
    }
    if (dev) { await E.run(null, 0, 0, { vol: true }); vol = E.vol(); }
  } finally { E.dispose(); }
  return { n, why, gpu: gpuMs / 1000, speed, sl, vol };
}

// ---------------------------------------------------------------- the result as a file
const nearest = (lam, l) => { let b = 0; for (let f = 1; f < lam.length; f++) if (Math.abs(lam[f] - l) < Math.abs(lam[b] - l)) b = f; return b; };
const plOf = pl => ({ a: pl.a, b: pl.b, k: pl.k, ka: pl.ka, kb: pl.kb });

// the permittivity at a port's monitor nodes (as the tab's cross-section draws it)
function portEps(G, o) {
  const pl = o.pl, L = pl.b - pl.a, nzp = pl.kb - pl.ka, eps = new Float32Array(L * nzp);
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) {
    const kk = pl.ka + kz, node = o.normal === 'x' ? kk * G.Sz + (pl.a + m) * G.Wx + pl.k : kk * G.Sz + pl.k * G.Wx + pl.a + m;
    eps[kz * L + m] = 1 / (o.normal === 'x' ? G.eiy[node] : G.eix[node]);
  }
  return eps;
}
// the permittivity of the plane through the middle of the core (the tab's top view)
function coreEps(G) {
  const nx = G.nx, ny = G.ny, base = (G.k0 + Math.floor(G.kt / 2)) * G.Sz, eps = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) eps[j * nx + i] = 1 / G.eiy[base + j * G.Wx + i];
  return eps;
}
// the view's volume, at most 1.5 million samples, in bytes: H_z now (signed) and |H_z| at λ0, each on its own scale
function packVol(v) {
  if (!v) return null;
  let s = 1; while (Math.ceil(v.vx / s) * Math.ceil(v.vy / s) * Math.ceil(v.vz / s) > 1.5e6) s++;
  const vx = Math.ceil(v.vx / s), vy = Math.ceil(v.vy / s), vz = Math.ceil(v.vz / s), n = vx * vy * vz, now = new Int8Array(n), mag = new Uint8Array(n);
  let mn = 0, mm = 0;
  for (let q = 0; q < v.Nv; q++) { mn = Math.max(mn, Math.abs(v.now[q])); mm = Math.max(mm, v.mag[q]); }
  const kn = mn > 0 ? 127 / mn : 0, km = mm > 0 ? 255 / mm : 0;
  for (let c = 0; c < vz; c++) for (let b = 0; b < vy; b++) for (let a = 0; a < vx; a++) {
    const q = ((c * s) * v.vy + b * s) * v.vx + a * s, p = (c * vy + b) * vx + a;
    now[p] = Math.round(v.now[q] * kn); mag[p] = Math.round(v.mag[q] * km);
  }
  return { vx, vy, vz, vf: v.vf * s, Nv: n, nowMax: mn, magMax: mm, now: b64(new Uint8Array(now.buffer)), mag: b64(mag) };
}

// R: runSetup's result; o: the set-up; extra: anything else to keep (the graphics card's name)
export function packResult(R, o, extra) {
  const G = R.G, sp = R.A.spectra(R.refOk ? R.Ar : null), fc = nearest(G.lam, G.lc);
  return {
    kind: 'pg3d-result', version: 1, saved: new Date().toISOString(), name: o.name, key: o.key, geo: o.geo, scene: o.scene, st: o.st, pf: o.pf,
    run: Object.assign({ n: R.n, nr: R.nr, why: R.why, wall: R.wall, gpu: R.gpu, speed: R.speed, refOk: R.refOk }, extra || {}),
    G: { nx: G.nx, ny: G.ny, nz: G.nz, N: G.N, Wx: G.Wx, P: G.P, d: G.d, kt: G.kt, k0: G.k0, lc: G.lc, dt: G.dt, M: G.M, srcPort: G.srcPort, lam: Array.from(G.lam),
      src: { normal: G.src.normal, pl: plOf(G.src.pl) }, ports: G.ports.map(p => ({ name: p.name, normal: p.normal, dir: p.dir, off: p.off, pl: plOf(p.pl), eps: f32b(portEps(G, p)) })) },
    Gr: R.Gr ? { nx: R.Gr.nx, ny: R.Gr.ny, nz: R.Gr.nz } : null,
    sp: { ok: sp.ok, exact: sp.exact, R: Array.from(sp.R), ports: sp.ports.map(p => ({ name: p.name, isSource: p.isSource, T: Array.from(p.T), Tmode: Array.from(p.Tmode) })) },
    fc, core: f32b(coreEps(G)), acc: f32b(R.A.acc.subarray(fc * G.M * 8, (fc + 1) * G.M * 8)),
    top: f32b(R.top), re: f32b(R.re), im: f32b(R.im), vol: packVol(R.vol)
  };
}

// the file back into what the tab draws from: a grid with only the numbers the drawing needs (the permittivities it
// shows come with it), the monitors' sums at λ0 alone (A.fcOnly), the spectra, the slices and the volume
export function unpackResult(J) {
  if (!J || J.kind !== 'pg3d-result') throw new Error('this is not a 3D result saved by the Photonics Playground');
  if (J.version !== 1) throw new Error('this 3D result is from a newer version of the playground');
  const g = J.G, G = Object.assign({}, g, { lam: Float64Array.from(g.lam), coreEps: f32(J.core), ports: g.ports.map(p => Object.assign({}, p, { eps: f32(p.eps) })) });
  G.src = { normal: g.src.normal, pl: g.src.pl };
  const sp = { ok: J.sp.ok, exact: J.sp.exact, lam: G.lam, R: Float64Array.from(J.sp.R), ports: J.sp.ports.map(p => ({ name: p.name, isSource: p.isSource, T: Float64Array.from(p.T), Tmode: Float64Array.from(p.Tmode) })) };
  let vol = null;
  if (J.vol) {
    const v = J.vol, qn = new Int8Array(unb64(v.now).buffer), qm = unb64(v.mag), now = new Float32Array(v.Nv), mag = new Float32Array(v.Nv);
    for (let q = 0; q < v.Nv; q++) { now[q] = qn[q] * v.nowMax / 127; mag[q] = qm[q] * v.magMax / 255; }
    vol = { vx: v.vx, vy: v.vy, vz: v.vz, vf: v.vf, Nv: v.Nv, now, mag };
  }
  const r = J.run;
  return { G, Gr: J.Gr, A: { acc: f32(J.acc), fcOnly: true }, Ar: null, sp, top: f32(J.top), re: f32(J.re), im: f32(J.im), vol, sc: J.scene, st: J.st, pf: J.pf,
    key: J.key, geo: J.geo, n: r.n, nr: r.nr, why: r.why, wall: r.wall, gpu: r.gpu, speed: r.speed, refOk: r.refOk, loaded: { name: J.name, saved: J.saved, gpuName: r.gpuName || '' } };
}
