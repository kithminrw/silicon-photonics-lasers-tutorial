// Photonics Playground: inverse design. Density-based topology optimization of a rectangular design region in the 2D
// model by the adjoint method.
//
// Per iteration: one forward FDTD run (the scene's source) and one adjoint run for each goal port (that port's mode
// launched back into the device). Both record the DFT of Ex and Ey over the design region. For a goal port's outgoing
// mode amplitude x, a small change of the permittivity at an E node changes x by  dx = C · E_fwd · E_adj · d(eps)
// (reciprocity on the Yee grid); the complex constant C belongs to the port, its mode and the frequency (the source
// pulse, the mode's normalization), not to the device, so it is measured once at the start by one small finite change
// along the gradient and checked against the prediction. The power T = ½|x|² N / Pin then has the gradient
// (N / Pin) Re[conj(x) dx/d(eps)].
//
// The density of each grid cell is smoothed by a Gaussian (the minimum feature), pushed towards 0 or 1 by a tanh
// projection whose sharpness rises in steps, and mapped to eps = eps_lo + rho (eps_hi - eps_lo); an E node takes the
// mean of the two cells either side. Adam updates the density. The end result is thresholded at one half and run again,
// so the reported powers are those of the binary design.
import { buildGrid, Analyzer, stepTable, hzEnergy, compileShape, C_UM_FS } from './pg-core.js';
import { getDevice, MAX_STEPS } from './pg-gpu.js';

// ---------------------------------------------------------------- the engine: the non-dispersive 2D TE update of
// pg-gpu.js / CpuEngine plus a DFT of Ex and Ey over a block of nodes at up to four frequencies; coefficients and the
// source can be swapped between runs, and the buffers are reused
const WGSL = /* wgsl */`
struct Params { nx: u32, ny: u32, W: u32, N: u32, nMon: u32, H: u32, P: u32, nSrc: u32, dt: f32, ri: u32, rj: u32, rw: u32, rh: u32, nfr: u32, q0: u32, q1: u32 };
struct Step { srcH: f32, srcE: f32, slot: u32, rec: u32, c: vec4<f32>, s: vec4<f32> };
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> F: array<f32>;   // Ex | Ey | Hz | Hzx | Hzy
@group(0) @binding(2) var<storage, read> CO: array<f32>;        // cex | cey
@group(0) @binding(3) var<storage, read> PM: array<f32>;
@group(0) @binding(4) var<storage, read> MO: array<u32>;
@group(0) @binding(5) var<storage, read_write> REC: array<f32>;
@group(0) @binding(6) var<storage, read_write> RD: array<f32>;  // per frequency: Ex re, Ex im, Ey re, Ey im (Nr each); then Hz re, im of the whole grid at the first
@group(0) @binding(7) var<storage, read> SR: array<u32>;
@group(1) @binding(0) var<uniform> S: Step;

@compute @workgroup_size(16, 16)
fn updH(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let W = P.W; let N = P.N; let p = j * W + i;
  let dEy = F[N + p + 1u] - F[N + p]; let dEx = F[p + W] - F[p];
  var hz: f32;
  if (i >= P.P && i < P.nx - P.P && j >= P.P && j < P.ny - P.P) { hz = F[2u * N + p] + P.dt * (dEx - dEy); }
  else {
    let hx = PM[i] * F[3u * N + p] - PM[W + i] * dEy;
    let hy = PM[3u * W + j] * F[4u * N + p] + PM[3u * W + P.H + j] * dEx;
    F[3u * N + p] = hx; F[4u * N + p] = hy; hz = hx + hy;
  }
  F[2u * N + p] = hz;
}
@compute @workgroup_size(64)
fn srcH(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x; if (m >= P.nSrc) { return; }
  let q = SR[4u * m]; let v = bitcast<f32>(SR[4u * m + 1u]) * S.srcH; let N = P.N;
  F[2u * N + q] = F[2u * N + q] + v; F[3u * N + q] = F[3u * N + q] + v;
}
@compute @workgroup_size(16, 16)
fn updE(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let W = P.W; let N = P.N; let p = j * W + i; let hz = F[2u * N + p];
  if (j >= 1u) { F[p] = PM[3u * W + 2u * P.H + j] * F[p] + CO[p] * (hz - F[2u * N + p - W]); }
  if (i >= 1u) { F[N + p] = PM[2u * W + i] * F[N + p] - CO[N + p] * (hz - F[2u * N + p - 1u]); }
}
@compute @workgroup_size(64)
fn srcE(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x; if (m >= P.nSrc) { return; }
  let q = SR[4u * m + 2u]; F[q] = F[q] + bitcast<f32>(SR[4u * m + 3u]) * S.srcE;
}
@compute @workgroup_size(64)
fn rec(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x; if (m >= P.nMon) { return; }
  let o = (S.slot * P.nMon + m) * 2u;
  REC[o] = F[MO[3u * m]]; REC[o + 1u] = 0.5 * (F[2u * P.N + MO[3u * m + 1u]] + F[2u * P.N + MO[3u * m + 2u]]);
}
@compute @workgroup_size(16, 16)
fn rdft(@builtin(global_invocation_id) g: vec3<u32>) {
  let a = g.x; let b = g.y;
  if (a < P.rw && b < P.rh) {
    let p = (P.rj + b) * P.W + P.ri + a; let r = b * P.rw + a; let Nr = P.rw * P.rh; let ex = F[p]; let ey = F[P.N + p];
    for (var f = 0u; f < P.nfr; f = f + 1u) {
      let c = S.c[f]; let s = S.s[f]; let o = 4u * f * Nr + r;
      RD[o] = RD[o] + ex * c; RD[o + Nr] = RD[o + Nr] + ex * s; RD[o + 2u * Nr] = RD[o + 2u * Nr] + ey * c; RD[o + 3u * Nr] = RD[o + 3u * Nr] + ey * s;
    }
  }
}
@compute @workgroup_size(16, 16)
fn hdft(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let p = j * P.W + i; let o = 4u * P.nfr * P.rw * P.rh; let hz = F[2u * P.N + p];
  RD[o + p] = RD[o + p] + hz * S.c[0]; RD[o + P.N + p] = RD[o + P.N + p] + hz * S.s[0];
}
`;
const STRIDE = 256;

class InvGpu {
  static async create(G, R) {
    const d = await getDevice(5 * G.NN * 4);
    const e = new InvGpu(); e.G = G; e.R = R; e.kind = 'gpu'; e.dev = d; e.device = d.device; e._init(); return e;
  }
  _init() {
    const G = this.G, R = this.R, dev = this.device, NN = G.NN, M = Math.max(1, G.M), U = GPUBufferUsage;
    const buf = (size, usage) => dev.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage });
    this.F = buf(5 * NN * 4, U.STORAGE | U.COPY_SRC | U.COPY_DST);
    this.CO = buf(2 * NN * 4, U.STORAGE | U.COPY_DST);
    this.PMb = buf(G.PM.byteLength, U.STORAGE | U.COPY_DST); dev.queue.writeBuffer(this.PMb, 0, G.PM);
    const MO = new Uint32Array(3 * M);
    for (let m = 0; m < G.M; m++) { MO[3 * m] = (G.monEy[m] ? NN : 0) + G.monE[m]; MO[3 * m + 1] = G.monH1[m]; MO[3 * m + 2] = G.monH2[m]; }
    this.MOb = buf(MO.byteLength, U.STORAGE | U.COPY_DST); dev.queue.writeBuffer(this.MOb, 0, MO);
    this.maxRec = Math.ceil(MAX_STEPS / G.K) + 2; this.recBytes = this.maxRec * M * 2 * 4;
    this.REC = buf(this.recBytes, U.STORAGE | U.COPY_SRC);
    this.Nr = R.w * R.h; this.rdLen = 4 * R.nf * this.Nr + 2 * NN;
    this.RD = buf(this.rdLen * 4, U.STORAGE | U.COPY_SRC | U.COPY_DST);
    this.SR = buf(16 * Math.max(4, R.maxSrc), U.STORAGE | U.COPY_DST);
    this.PAR = buf(64, U.UNIFORM | U.COPY_DST);
    this.STEP = buf(MAX_STEPS * STRIDE, U.UNIFORM | U.COPY_DST);
    this.recStage = buf(this.recBytes, U.MAP_READ | U.COPY_DST); this.hzStage = buf(NN * 4, U.MAP_READ | U.COPY_DST); this.rdStage = buf(this.rdLen * 4, U.MAP_READ | U.COPY_DST);
    this.bufs = [this.F, this.CO, this.PMb, this.MOb, this.REC, this.RD, this.SR, this.PAR, this.STEP, this.recStage, this.hzStage, this.rdStage];
    const mod = dev.createShaderModule({ code: WGSL }), st = type => ({ visibility: GPUShaderStage.COMPUTE, buffer: { type } });
    const bgl0 = dev.createBindGroupLayout({ entries: ['uniform', 'storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage', 'read-only-storage'].map((t, k) => Object.assign({ binding: k }, st(t))) });
    const bgl1 = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 48 } }] });
    const layout = dev.createPipelineLayout({ bindGroupLayouts: [bgl0, bgl1] }), pipe = ep => dev.createComputePipeline({ layout, compute: { module: mod, entryPoint: ep } });
    this.p = { H: pipe('updH'), SH: pipe('srcH'), E: pipe('updE'), SE: pipe('srcE'), R: pipe('rec'), D: pipe('rdft'), HD: pipe('hdft') };
    this.bg0 = dev.createBindGroup({ layout: bgl0, entries: [this.PAR, this.F, this.CO, this.PMb, this.MOb, this.REC, this.RD, this.SR].map((b, k) => ({ binding: k, resource: { buffer: b } })) });
    this.bg1 = dev.createBindGroup({ layout: bgl1, entries: [{ binding: 0, resource: { buffer: this.STEP, size: 48 } }] });
    this.gx = Math.ceil(G.nx / 16); this.gy = Math.ceil(G.ny / 16); this.gm = Math.ceil(M / 64); this.gr = [Math.ceil(R.w / 16), Math.ceil(R.h / 16)];
    this.stepData = new ArrayBuffer(MAX_STEPS * STRIDE); this.hz = new Float32Array(NN);
  }
  setCoef(cex, cey) { this.device.queue.writeBuffer(this.CO, 0, cex); this.device.queue.writeBuffer(this.CO, cex.byteLength, cey); }
  setSource(s) {
    const G = this.G, NN = G.NN, ns = s.hIdx.length, eo = s.comp === 'Ey' ? NN : 0, b = new ArrayBuffer(16 * ns), u = new Uint32Array(b), f = new Float32Array(b);
    for (let m = 0; m < ns; m++) { u[4 * m] = s.hIdx[m]; f[4 * m + 1] = s.hCoef[m]; u[4 * m + 2] = eo + s.eIdx[m]; f[4 * m + 3] = s.eCoef[m]; }
    this.device.queue.writeBuffer(this.SR, 0, b); this.ns = ns; this.gs = Math.ceil(Math.max(1, ns) / 64);
    const R = this.R, pb = new ArrayBuffer(64), pu = new Uint32Array(pb), pf = new Float32Array(pb);
    pu.set([G.nx, G.ny, G.W, NN, G.M, G.H, G.P, ns]); pf[8] = G.dt; pu.set([R.i0, R.j0, R.w, R.h, R.nf], 9);
    this.device.queue.writeBuffer(this.PAR, 0, pb);
  }
  reset() {
    const enc = this.device.createCommandEncoder(); enc.clearBuffer(this.F); enc.clearBuffer(this.RD); this.device.queue.submit([enc.finish()]);
  }
  async run(tab, rc, k, nRec) {
    const G = this.G, dev = this.device, NN = G.NN, M = Math.max(1, G.M), f = new Float32Array(this.stepData), u = new Uint32Array(this.stepData), q = STRIDE / 4;
    for (let s = 0; s < k; s++) {
      const o = 6 * s, b = s * q; f[b] = tab[o]; f[b + 1] = tab[o + 1]; u[b + 2] = tab[o + 5] >= 0 ? tab[o + 5] : 0; u[b + 3] = tab[o + 5] >= 0 ? 1 : 0;
      for (let c = 0; c < 4; c++) { f[b + 4 + c] = rc[8 * s + c]; f[b + 8 + c] = rc[8 * s + 4 + c]; }
    }
    dev.queue.writeBuffer(this.STEP, 0, this.stepData, 0, k * STRIDE);
    const enc = dev.createCommandEncoder(), pass = enc.beginComputePass();
    pass.setBindGroup(0, this.bg0);
    for (let s = 0; s < k; s++) {
      const o = 6 * s; pass.setBindGroup(1, this.bg1, [s * STRIDE]);
      pass.setPipeline(this.p.H); pass.dispatchWorkgroups(this.gx, this.gy);
      if (tab[o] !== 0) { pass.setPipeline(this.p.SH); pass.dispatchWorkgroups(this.gs); }
      pass.setPipeline(this.p.E); pass.dispatchWorkgroups(this.gx, this.gy);
      if (tab[o + 1] !== 0) { pass.setPipeline(this.p.SE); pass.dispatchWorkgroups(this.gs); }
      if (tab[o + 5] >= 0) {
        if (G.M) { pass.setPipeline(this.p.R); pass.dispatchWorkgroups(this.gm); }
        pass.setPipeline(this.p.D); pass.dispatchWorkgroups(...this.gr); pass.setPipeline(this.p.HD); pass.dispatchWorkgroups(this.gx, this.gy);
      }
    }
    pass.end();
    const rb = nRec * M * 2 * 4;
    if (rb) enc.copyBufferToBuffer(this.REC, 0, this.recStage, 0, rb);
    enc.copyBufferToBuffer(this.F, 2 * NN * 4, this.hzStage, 0, NN * 4);
    dev.queue.submit([enc.finish()]);
    const waits = [this.hzStage.mapAsync(GPUMapMode.READ)]; if (rb) waits.push(this.recStage.mapAsync(GPUMapMode.READ, 0, rb));
    await Promise.all(waits);
    const out = { rec: rb ? new Float32Array(this.recStage.getMappedRange(0, rb).slice(0)) : new Float32Array(0) };
    if (rb) this.recStage.unmap();
    this.hz.set(new Float32Array(this.hzStage.getMappedRange())); this.hzStage.unmap();
    return out;
  }
  async rd() {
    const enc = this.device.createCommandEncoder(); enc.copyBufferToBuffer(this.RD, 0, this.rdStage, 0, this.rdLen * 4); this.device.queue.submit([enc.finish()]);
    await this.rdStage.mapAsync(GPUMapMode.READ); const a = new Float32Array(this.rdStage.getMappedRange().slice(0)); this.rdStage.unmap(); return a;
  }
  dispose() { this.bufs.forEach(b => { try { b.destroy(); } catch (e) { /* gone */ } }); }
}

class InvCpu {
  constructor(G, R) {
    this.G = G; this.R = R; this.kind = 'cpu'; const NN = G.NN;
    this.Ex = new Float32Array(NN); this.Ey = new Float32Array(NN); this.Hz = new Float32Array(NN); this.Hx = new Float32Array(NN); this.Hy = new Float32Array(NN);
    this.Nr = R.w * R.h; this.RD = new Float64Array(4 * R.nf * this.Nr + 2 * NN); this.hz = this.Hz;
  }
  setCoef(cex, cey) { this.cex = cex; this.cey = cey; }
  setSource(s) { this.src = s; }
  reset() { [this.Ex, this.Ey, this.Hz, this.Hx, this.Hy, this.RD].forEach(a => a.fill(0)); }
  async run(tab, rc, k, nRec) {
    const G = this.G, R = this.R, nx = G.nx, ny = G.ny, W = G.W, P = G.P, dt = G.dt, PM = G.PM, H = G.H, NN = G.NN, Nr = this.Nr;
    const Ex = this.Ex, Ey = this.Ey, Hz = this.Hz, Hx = this.Hx, Hy = this.Hy, cex = this.cex, cey = this.cey, RD = this.RD;
    const oDB = W, oAE = 2 * W, oAH = 3 * W, oBH = 3 * W + H, oAEy = 3 * W + 2 * H;
    const src = this.src, hIdx = src.hIdx, hCoef = src.hCoef, eIdx = src.eIdx, eCoef = src.eCoef, srcEy = src.comp === 'Ey', ns = hIdx.length;
    const M = G.M, rec = new Float32Array(Math.max(1, nRec * M * 2)), monE = G.monE, monEy = G.monEy, monH1 = G.monH1, monH2 = G.monH2, oH = 4 * R.nf * Nr;
    let i, j, p, row, hx, hy;
    for (let s = 0; s < k; s++) {
      const o = 6 * s, sH = tab[o], sE = tab[o + 1];
      for (j = 0; j < ny; j++) {
        row = j * W; const ay = PM[oAH + j], by = PM[oBH + j], pml = j < P || j >= ny - P;
        for (i = 0; i < nx; i++) {
          p = row + i;
          if (!pml && i >= P && i < nx - P) Hz[p] += dt * (Ex[p + W] - Ex[p] - Ey[p + 1] + Ey[p]);
          else { hx = PM[i] * Hx[p] - PM[oDB + i] * (Ey[p + 1] - Ey[p]); hy = (pml ? ay : 1) * Hy[p] + by * (Ex[p + W] - Ex[p]); Hx[p] = hx; Hy[p] = hy; Hz[p] = hx + hy; }
        }
      }
      if (sH !== 0) for (let m = 0; m < ns; m++) { const q = hIdx[m], v = hCoef[m] * sH; Hz[q] += v; Hx[q] += v; }
      for (j = 1; j < ny; j++) { row = j * W; const ae = PM[oAEy + j]; for (i = 0; i < nx; i++) { p = row + i; Ex[p] = ae * Ex[p] + cex[p] * (Hz[p] - Hz[p - W]); } }
      for (j = 0; j < ny; j++) { row = j * W; for (i = 1; i < nx; i++) { p = row + i; Ey[p] = PM[oAE + i] * Ey[p] - cey[p] * (Hz[p] - Hz[p - 1]); } }
      if (sE !== 0) { const F = srcEy ? Ey : Ex; for (let m = 0; m < ns; m++) F[eIdx[m]] += eCoef[m] * sE; }
      const slot = tab[o + 5];
      if (slot >= 0) {
        const r0 = slot * M * 2; for (let m = 0; m < M; m++) { rec[r0 + 2 * m] = (monEy[m] ? Ey : Ex)[monE[m]]; rec[r0 + 2 * m + 1] = 0.5 * (Hz[monH1[m]] + Hz[monH2[m]]); }
        for (let f = 0; f < R.nf; f++) {
          const c = rc[8 * s + f], sn = rc[8 * s + 4 + f], b = 4 * f * Nr;
          for (let bj = 0; bj < R.h; bj++) for (let ai = 0; ai < R.w; ai++) {
            const pp = (R.j0 + bj) * W + R.i0 + ai, r = b + bj * R.w + ai, ex = Ex[pp], ey = Ey[pp];
            RD[r] += ex * c; RD[r + Nr] += ex * sn; RD[r + 2 * Nr] += ey * c; RD[r + 3 * Nr] += ey * sn;
          }
        }
        const c0 = rc[8 * s], s0 = rc[8 * s + 4]; for (let q = 0; q < NN; q++) { RD[oH + q] += Hz[q] * c0; RD[oH + NN + q] += Hz[q] * s0; }
      }
    }
    return { rec };
  }
  async rd() { return Float32Array.from(this.RD); }
  dispose() {}
}

// ---------------------------------------------------------------- one run to the end
async function runOnce(E, G, src, coef, freqs, opts) {
  E.setCoef(coef.cex, coef.cey); E.setSource(src); E.reset();
  const A = new Analyzer(G), dt = G.dt, decay = opts.decay || 1e-5, maxN = (opts.maxSteps || 1e6);
  const cells = G.nx * G.ny;
  let n = 0, eMax = 0, low = 0, k = E.kind === 'gpu' ? Math.max(10, Math.min(MAX_STEPS, Math.round(5e7 / cells))) : Math.max(20, Math.min(400, Math.round(4e6 / cells)));
  const Gs = Object.assign({}, G, { src });   // the step table takes the source's delay from G.src
  for (;;) {
    if (opts.isCancelled && opts.isCancelled()) throw new Error('cancelled');
    const T = stepTable(Gs, n, k), rc = new Float32Array(8 * k);
    for (let s = 0; s < k; s++) if (T.tab[6 * s + 5] >= 0) { const tE = (n + s + 1) * dt; for (let f = 0; f < freqs.length; f++) { rc[8 * s + f] = Math.cos(freqs[f] * tE); rc[8 * s + 4 + f] = -Math.sin(freqs[f] * tE); } }
    const tb = performance.now(), r = await E.run(T.tab, rc, k, T.steps.length);
    A.add(r.rec, T.steps); n += k;
    if (E.kind === 'gpu') k = Math.max(10, Math.min(MAX_STEPS, Math.round(k * Math.min(2, 150 / Math.max(performance.now() - tb, 1)))));
    else await new Promise(res => setTimeout(res, 0));
    const e = hzEnergy(G, E.hz); if (!(e < 1e30)) throw new Error('the run became unstable');
    eMax = Math.max(eMax, e);
    if (n * dt > G.tEnd && e < decay * eMax) { if (++low >= 2) break; } else low = 0;
    if (n > maxN) break;
  }
  return { A, rd: await E.rd(), steps: n };
}

// ---------------------------------------------------------------- the design region on the grid
// cells i in [ia, ib), j in [ja, jb); E nodes: Ex(i, j) for i in [ia, ib), j in [ja, jb]; Ey(i, j) for i in [ia, ib], j in [ja, jb)
function regionOf(G, box) {
  const d = G.d, P = G.P;
  const ia = Math.round(box[0] / d) + P, ib = Math.round(box[2] / d) + P, ja = Math.round(box[1] / d) + P, jb = Math.round(box[3] / d) + P;
  if (ib - ia < 4 || jb - ja < 4) throw new Error('the design region is smaller than four cells');
  if (ia < P + 2 || ja < P + 2 || ib > G.nx - P - 2 || jb > G.ny - P - 2) throw new Error('the design region has to stay inside the region, clear of the absorbing layers');
  const nxd = ib - ia, nyd = jb - ja, cell = (i, j) => (i >= ia && i < ib && j >= ja && j < jb) ? (j - ja) * nxd + (i - ia) : -1;
  const out = (i, j) => G.epsAt((i + 0.5 - P) * d, (j + 0.5 - P) * d);   // a cell outside the region: its painted eps
  const nodes = [];   // { p, comp: 0 Ex | 1 Ey, r (index in the node block), a, b (cells or -1), ea, eb (their eps outside) }
  for (let j = ja; j <= jb; j++) for (let i = ia; i < ib; i++) { const a = cell(i, j - 1), b = cell(i, j); nodes.push({ p: j * G.W + i, comp: 0, r: (j - ja) * (nxd + 1) + (i - ia), a, b, ea: a < 0 ? out(i, j - 1) : 0, eb: b < 0 ? out(i, j) : 0 }); }
  for (let j = ja; j < jb; j++) for (let i = ia; i <= ib; i++) { const a = cell(i - 1, j), b = cell(i, j); nodes.push({ p: j * G.W + i, comp: 1, r: (j - ja) * (nxd + 1) + (i - ia), a, b, ea: a < 0 ? out(i - 1, j) : 0, eb: b < 0 ? out(i, j) : 0 }); }
  return { ia, ib, ja, jb, nxd, nyd, nodes, block: { i0: ia, j0: ja, w: nxd + 1, h: nyd + 1 }, box: [(ia - P) * d, (ja - P) * d, (ib - P) * d, (jb - P) * d] };
}
// the coefficients for a set of node permittivities (the rest from the built grid)
function coefFor(G, reg, epsNode) {
  const cex = G.cex.slice(), cey = G.cey.slice(), dt = G.dt;
  reg.nodes.forEach((nd, q) => { (nd.comp ? cey : cex)[nd.p] = dt / epsNode[q]; });
  return { cex, cey };
}
function nodeEps(reg, epsCell) {
  const e = new Float64Array(reg.nodes.length);
  reg.nodes.forEach((nd, q) => { e[q] = 0.5 * ((nd.a >= 0 ? epsCell[nd.a] : nd.ea) + (nd.b >= 0 ? epsCell[nd.b] : nd.eb)); });
  return e;
}

// ---------------------------------------------------------------- filter and projection
function gaussKernel(sig) { const r = Math.max(1, Math.ceil(3 * sig)), k = []; for (let t = -r; t <= r; t++) k.push(Math.exp(-0.5 * t * t / (sig * sig))); return { r, k }; }
function blur(x, nx, ny, K) {   // separable, zero outside
  const tmp = new Float64Array(nx * ny), out = new Float64Array(nx * ny), { r, k } = K;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let t = -r; t <= r; t++) { const ii = i + t; if (ii >= 0 && ii < nx) s += k[t + r] * x[j * nx + ii]; } tmp[j * nx + i] = s; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let t = -r; t <= r; t++) { const jj = j + t; if (jj >= 0 && jj < ny) s += k[t + r] * tmp[jj * nx + i]; } out[j * nx + i] = s; }
  return out;
}
const tanhP = (v, b, h) => (Math.tanh(b * h) + Math.tanh(b * (v - h))) / (Math.tanh(b * h) + Math.tanh(b * (1 - h)));
const tanhD = (v, b, h) => b * (1 - Math.tanh(b * (v - h)) ** 2) / (Math.tanh(b * h) + Math.tanh(b * (1 - h)));

// ---------------------------------------------------------------- the optimization
// cfg: { scene, box: [x0, y0, x1, y1] (µm), nLo, nHi, goals: [{ port, mode, lam, weight }], iters, minFeature (µm),
//        symmetry: 'none' | 'y' | 'x', init: 'grey' | 'layout' | Float64Array, engine: 'auto' | 'cpu', lr, isCancelled }
// onStep(info) after every iteration; returns the design and its history
export async function optimize(cfg, onStep) {
  const goals = cfg.goals.filter(g => g.weight > 0); if (!goals.length) throw new Error('add at least one goal');
  const lams = [...new Set(goals.map(g => +g.lam.toFixed(6)))]; if (lams.length > 4) throw new Error('at most four different wavelengths');
  const scene = Object.assign({}, cfg.scene, { wavelength: Object.assign({}, cfg.scene.wavelength, { n: 3 }) });
  const G = buildGrid(scene);
  if (G.disp) throw new Error('inverse design uses constant indices: switch dispersion off');
  // the analyzer works at the goals' wavelengths only
  const setLams = g => { g.lam = Float64Array.from(lams); g.om = Float64Array.from(lams, l => 2 * Math.PI * g.d / l); g.nf = lams.length; };
  setLams(G);
  const freqs = Array.from(G.om), reg = regionOf(G, cfg.box), nC = reg.nxd * reg.nyd;
  const portIdx = name => { const k = G.ports.findIndex(o => o.name === name); if (k < 0) throw new Error('no port called ' + name); return k; };
  goals.forEach(g => { g.pi = portIdx(g.port); g.f = lams.indexOf(+g.lam.toFixed(6)); if (g.pi === G.srcPort) throw new Error('a goal cannot be the source port'); if ((g.mode | 0) >= G.ports[g.pi].nModes) throw new Error('port ' + g.port + ' records ' + G.ports[g.pi].nModes + ' mode(s); ask it for more'); });
  // one adjoint source per goal port and mode: that port's mode launched back into the device
  const adjKey = g => g.port + ':' + (g.mode | 0), adj = {};
  goals.forEach(g => {
    const key = adjKey(g); if (adj[key]) return;
    const o = G.ports[g.pi], p = cfg.scene.ports[g.pi], s2 = Object.assign({}, scene, { source: { center: p.center, normal: o.normal, dir: o.dir > 0 ? '-' : '+', span: p.span, port: p.name, mode: g.mode | 0 } });
    const Ga = buildGrid(s2); adj[key] = { src: Ga.src, C: null };
  });
  const maxSrc = Math.max(G.src.hIdx.length, ...Object.values(adj).map(a => a.src.hIdx.length));
  const R = Object.assign({ nf: lams.length, maxSrc }, reg.block);
  let E = null;
  if (cfg.engine !== 'cpu' && navigator.gpu) { try { E = await InvGpu.create(G, R); } catch (e) { E = null; } }
  if (!E) E = new InvCpu(G, R);
  const eLo = cfg.nLo * cfg.nLo, eHi = cfg.nHi * cfg.nHi, Nr = R.w * R.h;
  const opts = { decay: cfg.decay || 1e-5, isCancelled: cfg.isCancelled, maxSteps: Math.round(((cfg.scene.run && cfg.scene.run.maxTime) || 5000) * C_UM_FS / G.d / G.dt) };
  // the density: grey, or the layout's own cells
  let x = new Float64Array(nC);
  if (cfg.init instanceof Float64Array && cfg.init.length === nC) x.set(cfg.init);
  else if (cfg.init === 'layout') { for (let j = 0; j < reg.nyd; j++) for (let i = 0; i < reg.nxd; i++) { const e = G.epsAt((reg.ia + i + 0.5 - G.P) * G.d, (reg.ja + j + 0.5 - G.P) * G.d); x[j * reg.nxd + i] = Math.min(1, Math.max(0, (e - eLo) / (eHi - eLo))); } }
  else x.fill(0.5);
  const sym = v => {   // mirror symmetry of the density (and of the gradient)
    if (cfg.symmetry === 'y') for (let j = 0; j < reg.nyd >> 1; j++) for (let i = 0; i < reg.nxd; i++) { const a = j * reg.nxd + i, b = (reg.nyd - 1 - j) * reg.nxd + i, m = 0.5 * (v[a] + v[b]); v[a] = v[b] = m; }
    if (cfg.symmetry === 'x') for (let j = 0; j < reg.nyd; j++) for (let i = 0; i < reg.nxd >> 1; i++) { const a = j * reg.nxd + i, b = j * reg.nxd + reg.nxd - 1 - i, m = 0.5 * (v[a] + v[b]); v[a] = v[b] = m; }
  };
  sym(x);
  const K = gaussKernel(Math.max(0.5, (cfg.minFeature || 0.1) / (2 * G.d) / 1.2)), norm = blur(new Float64Array(nC).fill(1), reg.nxd, reg.nyd, K);
  const iters = Math.max(1, cfg.iters | 0), betas = [1, 2, 4, 8, 16, 32], perStage = Math.max(1, Math.ceil(iters / betas.length));
  const design = (xv, beta) => { const ft = blur(xv, reg.nxd, reg.nyd, K); for (let q = 0; q < nC; q++) ft[q] /= norm[q]; const rho = ft.map(v => tanhP(v, beta, 0.5)); return { ft, rho }; };
  const epsOf = rho => rho.map(r => eLo + r * (eHi - eLo));
  // a forward run and what the goals see
  const forward = async epsCell => {
    const en = nodeEps(reg, epsCell), run = await runOnce(E, G, G.src, coefFor(G, reg, en), freqs, opts), sp = run.A.spectra();
    const res = goals.map(g => {
      const o = G.ports[g.pi], a = run.A.amps(g.pi, g.f, g.mode | 0), xr = o.dir > 0 ? a.pr : a.mr, xi = o.dir > 0 ? a.pi : a.mi, Pin = sp.Pin[g.f] || 1e-300;
      return { xr, xi, N: a.N, Pin, T: 0.5 * (xr * xr + xi * xi) * a.N / Pin };
    });
    return { en, rd: run.rd, res, sp };
  };
  const adjRun = async (key, en) => (await runOnce(E, G, adj[key].src, coefFor(G, reg, en), freqs, opts)).rd;
  // z = E_fwd · E_adj on each design node at frequency f
  const zOf = (rf, ra, f) => {
    const z = new Float64Array(2 * reg.nodes.length), b = 4 * f * Nr;
    reg.nodes.forEach((nd, q) => { const o = b + (nd.comp ? 2 * Nr : 0) + nd.r, ar = rf[o], ai = rf[o + Nr], br = ra[o], bi = ra[o + Nr]; z[2 * q] = ar * br - ai * bi; z[2 * q + 1] = ar * bi + ai * br; });
    return z;
  };
  // the goals are met together: the objective is a soft minimum of T_k / w_k (weights scaled so the largest is 1), so
  // equal weights ask for equal powers and 2 : 1 for twice as much in the first; one goal is just its T
  const wmax = Math.max(...goals.map(g => g.weight)), TAU = 0.02;
  const share = res => {
    const u = res.map((r, gi) => r.T * wmax / goals[gi].weight), m = Math.min(...u), e = u.map(v => Math.exp(-(v - m) / TAU)), se = e.reduce((a, b) => a + b, 0);
    return { F: m, p: e.map(v => v / se), u };
  };
  const history = [];
  try {
    // ---- calibration: C for each goal (port, mode, frequency) from one small change along Re(conj z)
    let { rho } = design(x, betas[0]), fw = await forward(epsOf(rho));
    const adjRd = {}; for (const key of Object.keys(adj)) adjRd[key] = await adjRun(key, fw.en);
    const cal = [];
    for (const g of goals) {
      const key = adjKey(g), z = zOf(fw.rd, adjRd[key], g.f), n = reg.nodes.length;
      let mx = 0; for (let q = 0; q < n; q++) mx = Math.max(mx, Math.hypot(z[2 * q], z[2 * q + 1]));
      const de = new Float64Array(n), eta = 2e-3 * (eHi - eLo); let sr = 0, si = 0;
      for (let q = 0; q < n; q++) { de[q] = mx > 0 ? eta * z[2 * q] / mx : 0; sr += de[q] * z[2 * q]; si += de[q] * z[2 * q + 1]; }
      const en2 = fw.en.map((v, q) => v + de[q]), run2 = await runOnce(E, G, G.src, coefFor(G, reg, en2), freqs, opts);
      const o = G.ports[g.pi], a2 = run2.A.amps(g.pi, g.f, g.mode | 0), x2r = o.dir > 0 ? a2.pr : a2.mr, x2i = o.dir > 0 ? a2.pi : a2.mi, r0 = fw.res[goals.indexOf(g)];
      const dr = x2r - r0.xr, di = x2i - r0.xi, den = sr * sr + si * si;   // C = dx / (sum de z)
      const C = [(dr * sr + di * si) / den, (di * sr - dr * si) / den];
      const gk = key + '@' + g.f; adj[key]['C' + g.f] = C; cal.push({ goal: gk, C, dx: [dr, di] });
      if (onStep) onStep({ phase: 'calibrate', goal: gk });
    }
    // ---- the iterations
    const m1 = new Float64Array(nC), m2 = new Float64Array(nC), lr = cfg.lr || 0.05;
    for (let it = 0; it < iters; it++) {
      const beta = betas[Math.min(betas.length - 1, Math.floor(it / perStage))], dsn = design(x, beta);
      rho = dsn.rho;
      if (it > 0) { fw = await forward(epsOf(rho)); for (const key of Object.keys(adj)) adjRd[key] = await adjRun(key, fw.en); }
      // dF/d(eps) on the nodes, then on the cells, then through the projection and the filter
      const gN = new Float64Array(reg.nodes.length), sh = share(fw.res);
      goals.forEach((g, gi) => {
        const r = fw.res[gi], C = adj[adjKey(g)]['C' + g.f], z = zOf(fw.rd, adjRd[adjKey(g)], g.f), w = sh.p[gi] * wmax / g.weight, k = w * r.N / r.Pin;
        for (let q = 0; q < reg.nodes.length; q++) {   // Re[conj(x) C z]
          const cr = C[0] * z[2 * q] - C[1] * z[2 * q + 1], ci = C[0] * z[2 * q + 1] + C[1] * z[2 * q];
          gN[q] += k * (r.xr * cr + r.xi * ci);
        }
      });
      const gC = new Float64Array(nC);
      reg.nodes.forEach((nd, q) => { if (nd.a >= 0) gC[nd.a] += 0.5 * gN[q]; if (nd.b >= 0) gC[nd.b] += 0.5 * gN[q]; });
      for (let q = 0; q < nC; q++) gC[q] *= (eHi - eLo) * tanhD(dsn.ft[q], beta, 0.5) / norm[q];
      const gx = blur(gC, reg.nxd, reg.nyd, K); sym(gx);
      const F = sh.F;
      history.push({ it, F, T: fw.res.map(r => r.T), beta });
      if (onStep) onStep({ phase: 'iterate', it, iters, F, T: fw.res.map(r => r.T), beta, rho, nx: reg.nxd, ny: reg.nyd, hz: fw.rd.subarray(4 * R.nf * Nr), G, box: reg.box, cal, grad: gx, x });
      // Adam, ascending
      const t = it + 1;
      for (let q = 0; q < nC; q++) {
        m1[q] = 0.9 * m1[q] + 0.1 * gx[q]; m2[q] = 0.999 * m2[q] + 0.001 * gx[q] * gx[q];
        const mh = m1[q] / (1 - 0.9 ** t), vh = m2[q] / (1 - 0.999 ** t);
        x[q] = Math.min(1, Math.max(0, x[q] + lr * mh / (Math.sqrt(vh) + 1e-12)));
      }
      sym(x);
    }
    // ---- the binary design, run once more
    const fin = design(x, betas[betas.length - 1]).rho.map(v => v > 0.5 ? 1 : 0), fb = await forward(epsOf(fin));
    const Fb = share(fb.res).F;
    return { x, rho: fin, nx: reg.nxd, ny: reg.nyd, d: G.d, box: reg.box, history, final: { F: Fb, T: fb.res.map(r => r.T) }, cal, hz: fb.rd.subarray(4 * R.nf * Nr), G, engine: E.kind };
  } finally { E.dispose(); }
}

// ---------------------------------------------------------------- polygons from a density (for the FDTD tab and GDS)
// the 0.5 contour of a bilinearly upsampled density, linked into closed loops; holes are joined to the loop around
// them by a zero-width cut, so that each polygon is one even-odd loop; then simplified
export function densityPolygons(rho, nx, ny, box, up = 4) {
  const W = nx * up + 2, H = ny * up + 2, c = new Float32Array(W * H), hx = (box[2] - box[0]) / (nx * up), hy = (box[3] - box[1]) / (ny * up);
  const at = (u, v) => { u = Math.min(nx - 1, Math.max(0, u)); v = Math.min(ny - 1, Math.max(0, v)); const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, i1 = Math.min(nx - 1, i + 1), j1 = Math.min(ny - 1, j + 1);
    return (1 - fu) * (1 - fv) * rho[j * nx + i] + fu * (1 - fv) * rho[j * nx + i1] + (1 - fu) * fv * rho[j1 * nx + i] + fu * fv * rho[j1 * nx + i1]; };
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) c[j * W + i] = at((i - 0.5) / up - 0.5, (j - 0.5) / up - 0.5);
  // lattice node (i, j) sits at box + ((i - 0.5) hx, (j - 0.5) hy); the outer ring is empty so every loop closes
  const X = i => box[0] + (i - 0.5) * hx, Y = j => box[1] + (j - 0.5) * hy;
  const key = p => p[0].toFixed(7) + ',' + p[1].toFixed(7), segs = [];
  const pt = (i0, j0, i1, j1) => { const a = c[j0 * W + i0], b = c[j1 * W + i1], t = (0.5 - a) / (b - a); return [X(i0 + (i1 - i0) * t), Y(j0 + (j1 - j0) * t)]; };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = c[j * W + i], b = c[j * W + i + 1], d = c[(j + 1) * W + i + 1], e = c[(j + 1) * W + i];
    const code = (a > 0.5 ? 1 : 0) | (b > 0.5 ? 2 : 0) | (d > 0.5 ? 4 : 0) | (e > 0.5 ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const E = k => k === 0 ? pt(i, j, i + 1, j) : k === 1 ? pt(i + 1, j, i + 1, j + 1) : k === 2 ? pt(i, j + 1, i + 1, j + 1) : pt(i, j, i, j + 1);
    const add = (p, q) => segs.push([E(p), E(q)]), mid = (a + b + d + e) / 4 > 0.5;
    switch (code) {
      case 1: case 14: add(3, 0); break; case 2: case 13: add(0, 1); break; case 3: case 12: add(3, 1); break; case 4: case 11: add(1, 2); break;
      case 6: case 9: add(0, 2); break; case 7: case 8: add(3, 2); break;
      case 5: if (mid) { add(0, 1); add(2, 3); } else { add(3, 0); add(1, 2); } break;
      case 10: if (mid) { add(3, 0); add(1, 2); } else { add(0, 1); add(2, 3); } break;
    }
  }
  // link the segments into loops by their shared end points
  const ends = new Map(); segs.forEach((s, k) => { [0, 1].forEach(e => { const kk = key(s[e]); if (!ends.has(kk)) ends.set(kk, []); ends.get(kk).push(k); }); });
  const used = new Uint8Array(segs.length), loops = [];
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (used[s0]) continue;
    used[s0] = 1; const loop = [segs[s0][0], segs[s0][1]];
    for (let guard = 0; guard < segs.length; guard++) {
      const last = loop[loop.length - 1], nb = (ends.get(key(last)) || []).find(k => !used[k]);
      if (nb == null) break;
      used[nb] = 1; const s = segs[nb]; loop.push(key(s[0]) === key(last) ? s[1] : s[0]);
    }
    if (loop.length > 3 && key(loop[0]) === key(loop[loop.length - 1])) { loop.pop(); loops.push(simplify(loop, 0.3 * Math.min(hx, hy))); }
  }
  // nesting: a loop inside an odd number of others is a hole
  const area = L => { let s = 0; for (let k = 0; k < L.length; k++) { const a = L[k], b = L[(k + 1) % L.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const inside = (p, L) => { let c2 = false; for (let a = 0, b = L.length - 1; a < L.length; b = a++) { if ((L[a][1] > p[1]) !== (L[b][1] > p[1]) && p[0] < (L[b][0] - L[a][0]) * (p[1] - L[a][1]) / (L[b][1] - L[a][1]) + L[a][0]) c2 = !c2; } return c2; };
  const info = loops.filter(L => L.length >= 3 && Math.abs(area(L)) > 1e-8).map(L => ({ L, parents: [] }));
  info.forEach(a => { info.forEach(b => { if (a !== b && Math.abs(area(b.L)) > Math.abs(area(a.L)) && inside(a.L[0], b.L)) a.parents.push(b); }); });
  const outers = info.filter(a => a.parents.length % 2 === 0), holes = info.filter(a => a.parents.length % 2 === 1);
  const polys = outers.map(o => ({ o, pts: area(o.L) > 0 ? o.L.slice() : o.L.slice().reverse() }));
  holes.forEach(h => {
    const parent = h.parents.reduce((best, p) => !best || Math.abs(area(p.L)) < Math.abs(area(best.L)) ? p : best, null), poly = polys.find(p => p.o === parent);
    if (!poly) return;
    const hp = area(h.L) < 0 ? h.L.slice() : h.L.slice().reverse();   // holes run the other way
    // the cut: from the hole's leftmost point to the nearest vertex of the outer loop to its left
    let hi = 0; hp.forEach((p, k) => { if (p[0] < hp[hi][0]) hi = k; });
    const hpt = hp[hi]; let oi = -1, bd = Infinity;
    poly.pts.forEach((p, k) => { const dd = Math.hypot(p[0] - hpt[0], p[1] - hpt[1]); if (p[0] <= hpt[0] + 1e-9 && dd < bd) { bd = dd; oi = k; } });
    if (oi < 0) poly.pts.forEach((p, k) => { const dd = Math.hypot(p[0] - hpt[0], p[1] - hpt[1]); if (dd < bd) { bd = dd; oi = k; } });
    const ring = hp.slice(hi).concat(hp.slice(0, hi + 1));
    poly.pts.splice(oi + 1, 0, ...ring, poly.pts[oi].slice());
  });
  return polys.map(p => p.pts.map(q => [+q[0].toFixed(4), +q[1].toFixed(4)]));
}
// Douglas-Peucker on a closed loop
function simplify(L, tol) {
  if (L.length < 8) return L;
  const keep = new Uint8Array(L.length), stack = [[0, L.length - 1]]; keep[0] = keep[L.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(); let mx = -1, mk = -1;
    const ax = L[a][0], ay = L[a][1], dx = L[b][0] - ax, dy = L[b][1] - ay, l = Math.hypot(dx, dy) || 1e-12;
    for (let k = a + 1; k < b; k++) { const dd = Math.abs((L[k][0] - ax) * dy - (L[k][1] - ay) * dx) / l; if (dd > mx) { mx = dd; mk = k; } }
    if (mx > tol) { keep[mk] = 1; stack.push([a, mk], [mk, b]); }
  }
  return L.filter((p, k) => keep[k]);
}

// the whole layout (the structures of a scene, the design among them) as polygons on a fine lattice, for GDS
export function layoutPolygons(structures, box, h) {
  const shapes = structures.map(s => compileShape(s)), nx = Math.ceil((box[2] - box[0]) / h), ny = Math.ceil((box[3] - box[1]) / h), m = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = box[0] + (i + 0.5) * h, y = box[1] + (j + 0.5) * h;
    for (const s of shapes) { const bb = s.bb; if (x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3] && s.inside(x, y)) { m[j * nx + i] = 1; break; } }
  }
  return densityPolygons(m, nx, ny, box, 1);
}
