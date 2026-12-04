// Photonics Playground: the WebGPU engine. The same Yee update as CpuEngine in pg-core.js (split-field PML, TF/SF
// source, full-field DFT at the centre wavelength, monitor records), run as compute shaders. Every H_z node keeps its
// two split parts, so one kernel serves the PML and the interior alike.

const WGSL = /* wgsl */`
struct Params { nx: u32, ny: u32, W: u32, N: u32, nMon: u32, H: u32, P: u32, nSrc: u32, dt: f32, c1: f32, c3: f32, te: u32 };
struct Step { srcH: f32, srcE: f32, c: f32, s: f32, dft: u32, slot: u32, p0: u32, p1: u32 };
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> F: array<f32>;   // Ex | Ey | Hz | Hzx | Hzy (split only in the PML) | Px | Py | Px old | Py old
@group(0) @binding(2) var<storage, read> CO: array<f32>;        // cex | cey, then for dispersive scenes dEps at Ex | at Ey | 1/epsInf at Ex | at Ey; for TE scenes 1/epsInf at the E_z (Hz) nodes | (dispersive) dEps there
@group(0) @binding(3) var<storage, read> PM: array<f32>;        // axh dbxh axe (W each) | ayh dbyh aye (H each)
@group(0) @binding(4) var<storage, read> MO: array<u32>;        // per monitor cell: E index into F, two Hz nodes
@group(0) @binding(5) var<storage, read_write> REC: array<f32>;
@group(0) @binding(6) var<storage, read_write> DF: array<f32>;  // re | im of H_z at the centre wavelength
@group(0) @binding(7) var<storage, read> SR: array<u32>;        // per source node: Hz node, its coefficient, E index into F, its coefficient
@group(1) @binding(0) var<uniform> S: Step;

@compute @workgroup_size(16, 16)
fn updH(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let W = P.W; let N = P.N; let p = j * W + i;
  let dEy = F[N + p + 1u] - F[N + p];
  let dEx = F[p + W] - F[p];
  var iz = 1.0;                                                     // TE scenes (E_z in the Hz array): 1/eps here
  if (P.te != 0u) { iz = CO[2u * N + p]; }
  var hz: f32;
  if (i >= P.P && i < P.nx - P.P && j >= P.P && j < P.ny - P.P) {   // inside: the plain update
    hz = F[2u * N + p] + P.dt * iz * (dEx - dEy);
  } else {                                                          // in the PML: split H_z and damp each part
    let hx = PM[i] * F[3u * N + p] - PM[W + i] * iz * dEy;
    let hy = PM[3u * W + j] * F[4u * N + p] + PM[3u * W + P.H + j] * iz * dEx;
    F[3u * N + p] = hx; F[4u * N + p] = hy;
    hz = hx + hy;
  }
  F[2u * N + p] = hz;
}

// TE scenes with dispersion: the Hz array is E_z, and its update carries the Lorentz ADE, as updED does for Ex and Ey;
// inside, F[5N] holds P; in the PML the two split parts of E_z carry their own P (F[5N], F[6N]; the old ones F[7N], F[8N])
@compute @workgroup_size(16, 16)
fn updHD(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let W = P.W; let N = P.N; let p = j * W + i;
  let dEy = F[N + p + 1u] - F[N + p];
  let dEx = F[p + W] - F[p];
  let iz = CO[2u * N + p]; let de = CO[3u * N + p];
  var hz: f32;
  if (i >= P.P && i < P.nx - P.P && j >= P.P && j < P.ny - P.P) {
    let ez = F[2u * N + p]; var corr = 0.0;
    if (de != 0.0) { let p0 = F[5u * N + p]; let pn = P.c1 * p0 - F[7u * N + p] + P.c3 * de * ez; corr = iz * (pn - p0); F[7u * N + p] = p0; F[5u * N + p] = pn; }
    hz = ez + P.dt * iz * (dEx - dEy) - corr;
  } else {
    let ax = PM[i]; let ay = PM[3u * W + j]; let hxo = F[3u * N + p]; let hyo = F[4u * N + p]; var cx = 0.0; var cy = 0.0;
    if (de != 0.0) {
      let x0 = F[5u * N + p]; let xn = P.c1 * x0 - F[7u * N + p] + P.c3 * de * hxo; cx = iz * (xn - ax * x0); F[7u * N + p] = x0; F[5u * N + p] = xn;
      let y0 = F[6u * N + p]; let yn = P.c1 * y0 - F[8u * N + p] + P.c3 * de * hyo; cy = iz * (yn - ay * y0); F[8u * N + p] = y0; F[6u * N + p] = yn;
    }
    let hx = ax * hxo - PM[W + i] * iz * dEy - cx;
    let hy = ay * hyo + PM[3u * W + P.H + j] * iz * dEx - cy;
    F[3u * N + p] = hx; F[4u * N + p] = hy;
    hz = hx + hy;
  }
  F[2u * N + p] = hz;
}

@compute @workgroup_size(64)
fn srcH(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x;
  if (m >= P.nSrc) { return; }
  let q = SR[4u * m]; let v = bitcast<f32>(SR[4u * m + 1u]) * S.srcH; let N = P.N;
  F[2u * N + q] = F[2u * N + q] + v;
  F[3u * N + q] = F[3u * N + q] + v;
}

@compute @workgroup_size(16, 16)
fn dft(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let N = P.N; let p = j * P.W + i; let hz = F[2u * N + p];
  DF[p] = DF[p] + hz * S.c; DF[N + p] = DF[N + p] + hz * S.s;
}

@compute @workgroup_size(16, 16)
fn updE(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let W = P.W; let N = P.N; let p = j * W + i;
  let hz = F[2u * N + p];
  if (j >= 1u) { F[p] = PM[3u * W + 2u * P.H + j] * F[p] + CO[p] * (hz - F[2u * N + p - W]); }
  if (i >= 1u) { F[N + p] = PM[2u * W + i] * F[N + p] - CO[N + p] * (hz - F[2u * N + p - 1u]); }
}

// dispersive materials: the Lorentz ADE, P(n+1) = c1 P(n) - P(n-1) + c3 dEps E(n); the PML damps D = epsInf E + P:
// E(n+1) = a E(n) + c curl H - (P(n+1) - a P(n)) / epsInf
@compute @workgroup_size(16, 16)
fn updED(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y;
  if (i >= P.nx || j >= P.ny) { return; }
  let W = P.W; let N = P.N; let p = j * W + i;
  let hz = F[2u * N + p];
  if (j >= 1u) {
    let de = CO[2u * N + p]; let ex = F[p]; let a = PM[3u * W + 2u * P.H + j]; var corr = 0.0;
    if (de != 0.0) { let p0 = F[5u * N + p]; let pn = P.c1 * p0 - F[7u * N + p] + P.c3 * de * ex; corr = CO[4u * N + p] * (pn - a * p0); F[7u * N + p] = p0; F[5u * N + p] = pn; }
    F[p] = a * ex + CO[p] * (hz - F[2u * N + p - W]) - corr;
  }
  if (i >= 1u) {
    let de = CO[3u * N + p]; let ey = F[N + p]; let a = PM[2u * W + i]; var corr = 0.0;
    if (de != 0.0) { let p0 = F[6u * N + p]; let pn = P.c1 * p0 - F[8u * N + p] + P.c3 * de * ey; corr = CO[5u * N + p] * (pn - a * p0); F[8u * N + p] = p0; F[6u * N + p] = pn; }
    F[N + p] = a * ey - CO[N + p] * (hz - F[2u * N + p - 1u]) - corr;
  }
}

@compute @workgroup_size(64)
fn srcE(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x;
  if (m >= P.nSrc) { return; }
  let q = SR[4u * m + 2u];
  F[q] = F[q] + bitcast<f32>(SR[4u * m + 3u]) * S.srcE;
}

@compute @workgroup_size(64)
fn rec(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x;
  if (m >= P.nMon) { return; }
  let N = P.N;
  let o = (S.slot * P.nMon + m) * 2u;
  REC[o] = F[MO[3u * m]];
  REC[o + 1u] = 0.5 * (F[2u * N + MO[3u * m + 1u]] + F[2u * N + MO[3u * m + 2u]]);
}
`;

const STRIDE = 256;   // bytes per step in the dynamic uniform buffer
export const MAX_STEPS = 2048;

export async function gpuAvailable() {
  try { if (!navigator.gpu) return false; const a = await navigator.gpu.requestAdapter(); return !!a; } catch (e) { return false; }
}

// one device for the whole session, re-requested only when a grid needs larger buffers than it allows
let DEV = null;
export async function getDevice(need) {
  if (DEV && !DEV.lost && need <= DEV.device.limits.maxStorageBufferBindingSize && need <= DEV.device.limits.maxBufferSize) return DEV;
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('no WebGPU adapter');
  const lim = adapter.limits;
  if (need > lim.maxStorageBufferBindingSize || need > lim.maxBufferSize) throw new Error('the grid is too large for this GPU');
  // ask for the adapter's largest buffers at once, so one device serves the 2D and the 3D engines; an older device is
  // left alone (not destroyed), since an engine of another tab may still be using it
  const requiredLimits = { maxStorageBufferBindingSize: lim.maxStorageBufferBindingSize, maxBufferSize: lim.maxBufferSize };
  const device = await adapter.requestDevice({ requiredLimits });
  const d = { device, lost: false, info: adapter.info ? [adapter.info.vendor, adapter.info.architecture].filter(Boolean).join(' ') : '' };
  device.lost.then(() => { d.lost = true; });
  DEV = d;
  return d;
}

export class GpuEngine {
  static async create(G) {
    if (!navigator.gpu) throw new Error('WebGPU is not available in this browser');
    const d = await getDevice((G.disp ? 9 : 5) * G.NN * 4);
    const e = new GpuEngine();
    e.G = G; e.kind = 'gpu'; e.dev = d; e.device = d.device; e.info = d.info;
    e._init();
    return e;
  }
  get lost() { return this.dev.lost; }
  _init() {
    const G = this.G, dev = this.device, NN = G.NN, M = Math.max(1, G.M), U = GPUBufferUsage;
    const buf = (size, usage) => dev.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage });
    this.F = buf((G.disp ? 9 : 5) * NN * 4, U.STORAGE | U.COPY_SRC | U.COPY_DST);
    // coefficients cex, cey (and the dispersive strengths); the source as a list of nodes
    const CO = new Float32Array((G.te ? (G.disp ? 4 : 3) : G.disp ? 6 : 2) * NN);
    CO.set(G.cex, 0); CO.set(G.cey, NN);
    if (G.te) { CO.set(G.iz, 2 * NN); if (G.disp) CO.set(G.dez, 3 * NN); }
    else if (G.disp) { CO.set(G.dex, 2 * NN); CO.set(G.dey, 3 * NN); CO.set(G.eix, 4 * NN); CO.set(G.eiy, 5 * NN); }
    this.CO = buf(CO.byteLength, U.STORAGE | U.COPY_DST); dev.queue.writeBuffer(this.CO, 0, CO);
    const s = G.src, ns = s.hIdx.length, eo = s.comp === 'Ey' ? NN : 0, SRb = new ArrayBuffer(16 * ns), su = new Uint32Array(SRb), sf = new Float32Array(SRb);
    for (let m = 0; m < ns; m++) { su[4 * m] = s.hIdx[m]; sf[4 * m + 1] = s.hCoef[m]; su[4 * m + 2] = eo + s.eIdx[m]; sf[4 * m + 3] = s.eCoef[m]; }
    this.SR = buf(SRb.byteLength, U.STORAGE | U.COPY_DST); dev.queue.writeBuffer(this.SR, 0, SRb);
    this.ns = ns;
    this.PMb = buf(G.PM.byteLength, U.STORAGE | U.COPY_DST); dev.queue.writeBuffer(this.PMb, 0, G.PM);
    const MO = new Uint32Array(3 * M);
    for (let m = 0; m < G.M; m++) { MO[3 * m] = (G.monEy[m] ? NN : 0) + G.monE[m]; MO[3 * m + 1] = G.monH1[m]; MO[3 * m + 2] = G.monH2[m]; }
    this.MOb = buf(MO.byteLength, U.STORAGE | U.COPY_DST); dev.queue.writeBuffer(this.MOb, 0, MO);
    this.maxRec = Math.ceil(MAX_STEPS / G.K) + 2;
    this.recBytes = this.maxRec * M * 2 * 4;
    this.REC = buf(this.recBytes, U.STORAGE | U.COPY_SRC);
    this.DF = buf(2 * NN * 4, U.STORAGE | U.COPY_SRC);
    const parB = new ArrayBuffer(48), par = new Uint32Array(parB);
    par.set([G.nx, G.ny, G.W, NN, G.M, G.H, G.P, ns]);
    const pf = new Float32Array(parB); pf[8] = G.dt; if (G.disp) { pf[9] = G.disp.c1; pf[10] = G.disp.c3; }
    par[11] = G.te ? 1 : 0;
    this.PAR = buf(48, U.UNIFORM | U.COPY_DST); dev.queue.writeBuffer(this.PAR, 0, parB);
    this.STEP = buf(MAX_STEPS * STRIDE, U.UNIFORM | U.COPY_DST);
    this.recStage = buf(this.recBytes, U.MAP_READ | U.COPY_DST);
    this.hzStage = buf(NN * 4, U.MAP_READ | U.COPY_DST);
    this.dfStage = buf(2 * NN * 4, U.MAP_READ | U.COPY_DST);
    this.bufs = [this.F, this.CO, this.SR, this.PMb, this.MOb, this.REC, this.DF, this.PAR, this.STEP, this.recStage, this.hzStage, this.dfStage];
    const mod = dev.createShaderModule({ code: WGSL });
    const st = (type) => ({ visibility: GPUShaderStage.COMPUTE, buffer: { type } });
    const bgl0 = dev.createBindGroupLayout({ entries: [
      Object.assign({ binding: 0 }, st('uniform')), Object.assign({ binding: 1 }, st('storage')), Object.assign({ binding: 2 }, st('read-only-storage')),
      Object.assign({ binding: 3 }, st('read-only-storage')), Object.assign({ binding: 4 }, st('read-only-storage')), Object.assign({ binding: 5 }, st('storage')),
      Object.assign({ binding: 6 }, st('storage')), Object.assign({ binding: 7 }, st('read-only-storage'))] });
    const bgl1 = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 32 } }] });
    const layout = dev.createPipelineLayout({ bindGroupLayouts: [bgl0, bgl1] });
    const pipe = (entryPoint) => dev.createComputePipeline({ layout, compute: { module: mod, entryPoint } });
    this.pH = pipe(G.te && G.disp ? 'updHD' : 'updH'); this.pE = pipe(G.disp && !G.te ? 'updED' : 'updE'); this.pR = pipe('rec'); this.pSH = pipe('srcH'); this.pSE = pipe('srcE'); this.pD = pipe('dft');
    this.bg0 = dev.createBindGroup({ layout: bgl0, entries: [this.PAR, this.F, this.CO, this.PMb, this.MOb, this.REC, this.DF, this.SR].map((b, k) => ({ binding: k, resource: { buffer: b } })) });
    this.bg1 = dev.createBindGroup({ layout: bgl1, entries: [{ binding: 0, resource: { buffer: this.STEP, size: 32 } }] });
    this.gx = Math.ceil(G.nx / 16); this.gy = Math.ceil(G.ny / 16); this.gm = Math.ceil(Math.max(1, G.M) / 64); this.gs = Math.ceil(Math.max(1, ns) / 64);
    this.stepData = new ArrayBuffer(MAX_STEPS * STRIDE);
    this.hz = new Float32Array(NN); this.re = new Float32Array(NN); this.im = new Float32Array(NN);
  }
  // run k steps (k <= MAX_STEPS) of the table and read back the records, plus H_z and/or the DFT field if asked
  async run(tab, k, nRec, want) {
    want = want || {};
    if (this.lost) throw new Error('the GPU device was lost');
    const G = this.G, dev = this.device, NN = G.NN, M = Math.max(1, G.M);
    const f = new Float32Array(this.stepData), u = new Uint32Array(this.stepData), q = STRIDE / 4;
    for (let s = 0; s < k; s++) {
      const o = 6 * s, b = s * q;
      f[b] = tab[o]; f[b + 1] = tab[o + 1]; f[b + 2] = tab[o + 2]; f[b + 3] = tab[o + 3];
      u[b + 4] = tab[o + 4] ? 1 : 0; u[b + 5] = tab[o + 5] >= 0 ? tab[o + 5] : 0;
    }
    dev.queue.writeBuffer(this.STEP, 0, this.stepData, 0, k * STRIDE);
    const enc = dev.createCommandEncoder(), pass = enc.beginComputePass();
    pass.setBindGroup(0, this.bg0);
    for (let s = 0; s < k; s++) {
      const o = 6 * s;
      pass.setBindGroup(1, this.bg1, [s * STRIDE]);
      pass.setPipeline(this.pH); pass.dispatchWorkgroups(this.gx, this.gy);
      if (tab[o] !== 0) { pass.setPipeline(this.pSH); pass.dispatchWorkgroups(this.gs); }
      if (tab[o + 4]) { pass.setPipeline(this.pD); pass.dispatchWorkgroups(this.gx, this.gy); }
      pass.setPipeline(this.pE); pass.dispatchWorkgroups(this.gx, this.gy);
      if (tab[o + 1] !== 0) { pass.setPipeline(this.pSE); pass.dispatchWorkgroups(this.gs); }
      if (tab[o + 5] >= 0 && G.M) { pass.setPipeline(this.pR); pass.dispatchWorkgroups(this.gm); }
    }
    pass.end();
    const rb = nRec * M * 2 * 4;
    if (rb) enc.copyBufferToBuffer(this.REC, 0, this.recStage, 0, rb);
    if (want.hz) enc.copyBufferToBuffer(this.F, 2 * NN * 4, this.hzStage, 0, NN * 4);
    if (want.dft) enc.copyBufferToBuffer(this.DF, 0, this.dfStage, 0, 2 * NN * 4);
    dev.queue.submit([enc.finish()]);
    const waits = [];
    if (rb) waits.push(this.recStage.mapAsync(GPUMapMode.READ, 0, rb));
    if (want.hz) waits.push(this.hzStage.mapAsync(GPUMapMode.READ));
    if (want.dft) waits.push(this.dfStage.mapAsync(GPUMapMode.READ));
    if (!waits.length) await dev.queue.onSubmittedWorkDone(); else await Promise.all(waits);
    const out = { rec: rb ? new Float32Array(this.recStage.getMappedRange(0, rb).slice(0)) : new Float32Array(0) };
    if (rb) this.recStage.unmap();
    if (want.hz) { this.hz.set(new Float32Array(this.hzStage.getMappedRange())); this.hzStage.unmap(); }
    if (want.dft) { const a = new Float32Array(this.dfStage.getMappedRange()); this.re.set(a.subarray(0, NN)); this.im.set(a.subarray(NN)); this.dfStage.unmap(); }
    return out;
  }
  // the last fields read back (CpuEngine returns its live arrays the same way)
  fields() { return { hz: this.hz, re: this.re, im: this.im }; }
  dispose() { this.bufs.forEach(b => { try { b.destroy(); } catch (e) { /* gone */ } }); }
}
