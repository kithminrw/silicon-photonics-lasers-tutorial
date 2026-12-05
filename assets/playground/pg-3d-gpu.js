// Photonics Playground: the 3D FDTD on WebGPU. The same update as Cpu3D in pg-3d.js: totals inside, split parts in the
// PML (stored only there); optionally a mirror plane at the core's mid-height (build3D's mirrorZ); the TF/SF source; records of the port planes; two slices for the pictures (H_z across the core layer, |E|^2
// in a cross-section); and, for the 3D view, H_z in the whole volume between the absorbing layers (every vf-th node)
// with its running DFT at the centre wavelength.
import { getDevice } from './pg-gpu.js';
import { pmlCells } from './pg-3d.js';

const WGSL = /* wgsl */`
struct Par { nx: u32, ny: u32, nz: u32, Wx: u32, Sz: u32, N: u32, P: u32, nMon: u32, nSrc: u32, dt: f32, srcY: u32, oPy: u32, oPz: u32, kTop: u32, iSide: u32, Hy: u32,
  vx: u32, vy: u32, vz: u32, vf: u32, oV: u32, Nv: u32, mz: u32, kM: u32, kHi: u32, nS: u32, tm: u32, r2: u32 };
struct Step { srcH: f32, srcE: f32, slot: u32, pad: u32, c: f32, s: f32, pad2: u32, pad3: u32 };
@group(0) @binding(0) var<uniform> A: Par;
@group(0) @binding(1) var<storage, read_write> F: array<f32>;    // Ex Ey Ez (N each)
@group(0) @binding(2) var<storage, read_write> S: array<f32>;    // Exy Exz Eyz Eyx Ezx Ezy | Hxy Hxz Hyz Hyx Hzx Hzy (nS each, PML only)
@group(0) @binding(3) var<storage, read> EI: array<f32>;         // 1/eps at Ex, Ey, Ez
@group(0) @binding(4) var<storage, read> PC: array<f32>;         // per axis aI bI aH bH (n+1 each): x, then y at oPy, z at oPz
@group(0) @binding(5) var<storage, read> AUX: array<u32>;        // monitors: 6 indices each; then the source: hIdx, hCoef, eIdx, eCoef
@group(0) @binding(6) var<storage, read_write> REC: array<f32>;
@group(0) @binding(7) var<storage, read_write> SL: array<f32>;   // H_z at plane kTop | |E|^2 at column iSide | DFT of H_z at kTop (re | im)
                                                                 // | from oV the volume: DFT re | im | H_z now | |DFT| (Nv each)
@group(0) @binding(8) var<storage, read_write> H: array<f32>;    // Hx Hy Hz (N each): apart from F, so that each buffer stays under 2 GiB
@group(1) @binding(0) var<uniform> T: Step;
// a field by its index in the six laid end to end (Ex 0, Ey 1, Ez 2, Hx 3, Hy 4, Hz 5, times N), as the monitors give it
fn fld(ix: u32) -> f32 { if (ix < 3u * A.N) { return F[ix]; } return H[ix - 3u * A.N]; }

fn inside(i: u32, j: u32, k: u32) -> bool { return i >= A.P && i < A.nx - A.P && j >= A.P && j < A.ny - A.P && k >= A.P && k < A.kHi; }
// the split parts live only in the absorbing layers, packed slab by slab: z low, z high (none under a mirror plane),
// then between those y low, y high, then between those x low, x high (pmlCells in pg-3d.js counts them)
fn sIdx(i: u32, j: u32, k: u32) -> u32 {
  let P = A.P; let nx = A.nx; let ny = A.ny; let kh = A.kHi; let nzm = kh - P; let nym = ny - 2u * P;
  if (k < P) { return (k * ny + j) * nx + i; }
  var o = nx * ny * P;
  if (k >= kh) { return o + ((k - kh) * ny + j) * nx + i; }
  o = o + nx * ny * (A.nz - kh);
  let kk = k - P;
  if (j < P) { return o + (kk * P + j) * nx + i; }
  o = o + nx * P * nzm;
  if (j >= ny - P) { return o + (kk * P + j - (ny - P)) * nx + i; }
  o = o + nx * P * nzm;
  let jj = j - P;
  if (i < P) { return o + (kk * nym + jj) * P + i; }
  o = o + P * nym * nzm;
  return o + (kk * nym + jj) * P + i - (nx - P);
}
// the node q's split-part index, or nS if q is inside
fn sOf(q: u32) -> u32 { let k = q / A.Sz; let r = q - k * A.Sz; let j = r / A.Wx; let i = r - j * A.Wx; if (inside(i, j, k)) { return A.nS; } return sIdx(i, j, k); }
// a, b at integer (o = 0) or half-integer (o = 2) positions on axis with offset base and n = length - 1
fn ax(base: u32, n: u32, idx: u32, o: u32) -> f32 { return PC[base + o * (n + 1u) + idx]; }
fn bx(base: u32, n: u32, idx: u32, o: u32) -> f32 { return PC[base + (o + 1u) * (n + 1u) + idx]; }

@compute @workgroup_size(WG3)
fn updH(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y; let k = g.z;
  if (i >= A.nx || j >= A.ny || k >= A.nz) { return; }
  let N = A.N; let Wx = A.Wx; let Sz = A.Sz; let p = k * Sz + j * Wx + i;
  let dEzy = F[2u*N + p + Wx] - F[2u*N + p]; let dEyz = F[N + p + Sz] - F[N + p];
  let dExz = F[p + Sz] - F[p]; let dEzx = F[2u*N + p + 1u] - F[2u*N + p];
  let dEyx = F[N + p + 1u] - F[N + p]; let dExy = F[p + Wx] - F[p];
  let top = A.mz > 0u && k == A.kM;   // H_x, H_y of the top row lie on the mirror plane (mz 1) or are its image (mz 2): kept 0
  if (inside(i, j, k)) {
    if (!top) {
      H[p] = H[p] - A.dt * (dEzy - dEyz);
      H[N + p] = H[N + p] - A.dt * (dExz - dEzx);
    }
    H[2u*N + p] = H[2u*N + p] - A.dt * (dEyx - dExy);
    return;
  }
  let oy = A.oPy; let oz = A.oPz; let s = sIdx(i, j, k); let nS = A.nS;
  var a = 0.0; var b = 0.0;
  if (!top) {
    a = ax(oy, A.ny, j, 2u) * S[6u*nS + s] - bx(oy, A.ny, j, 2u) * dEzy;
    b = ax(oz, A.nz, k, 2u) * S[7u*nS + s] + bx(oz, A.nz, k, 2u) * dEyz;
    S[6u*nS + s] = a; S[7u*nS + s] = b; H[p] = a + b;
    a = ax(oz, A.nz, k, 2u) * S[8u*nS + s] - bx(oz, A.nz, k, 2u) * dExz;
    b = ax(0u, A.nx, i, 2u) * S[9u*nS + s] + bx(0u, A.nx, i, 2u) * dEzx;
    S[8u*nS + s] = a; S[9u*nS + s] = b; H[N + p] = a + b;
  }
  a = ax(0u, A.nx, i, 2u) * S[10u*nS + s] - bx(0u, A.nx, i, 2u) * dEyx;
  b = ax(oy, A.ny, j, 2u) * S[11u*nS + s] + bx(oy, A.ny, j, 2u) * dExy;
  S[10u*nS + s] = a; S[11u*nS + s] = b; H[2u*N + p] = a + b;
}

@compute @workgroup_size(WG3)
fn updE(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x; let j = g.y; let k = g.z;
  if (i >= A.nx || j >= A.ny || k >= A.nz) { return; }
  let N = A.N; let Wx = A.Wx; let Sz = A.Sz; let p = k * Sz + j * Wx + i;
  let top = A.mz > 0u && k == A.kM;   // the top row: its E_z lies on the mirror plane or above it, kept 0
  let doX = j >= 1u && k >= 1u; let doY = i >= 1u && k >= 1u; let doZ = i >= 1u && j >= 1u && !top;
  var dHzy = 0.0; var dHyz = 0.0; var dHxz = 0.0; var dHzx = 0.0; var dHyx = 0.0; var dHxy = 0.0;
  if (j >= 1u) { dHzy = H[2u*N + p] - H[2u*N + p - Wx]; dHxy = H[p] - H[p - Wx]; }
  if (k >= 1u) { dHyz = H[N + p] - H[N + p - Sz]; dHxz = H[p] - H[p - Sz]; }
  if (top && A.mz == 2u) { dHyz = -2.0 * H[N + p - Sz]; dHxz = -2.0 * H[p - Sz]; }   // H_x, H_y above: minus those below
  if (i >= 1u) { dHzx = H[2u*N + p] - H[2u*N + p - 1u]; dHyx = H[N + p] - H[N + p - 1u]; }
  let ex = EI[p]; let ey = EI[N + p]; let ez = EI[2u*N + p];
  if (inside(i, j, k)) {
    if (doX) { F[p] = F[p] + A.dt * ex * (dHzy - dHyz); }
    if (doY) { F[N + p] = F[N + p] + A.dt * ey * (dHxz - dHzx); }
    if (doZ) { F[2u*N + p] = F[2u*N + p] + A.dt * ez * (dHyx - dHxy); }
    return;
  }
  let oy = A.oPy; let oz = A.oPz; let s = sIdx(i, j, k); let nS = A.nS;
  if (doX) { let a = ax(oy, A.ny, j, 0u) * S[s] + bx(oy, A.ny, j, 0u) * ex * dHzy; let b = ax(oz, A.nz, k, 0u) * S[nS + s] - bx(oz, A.nz, k, 0u) * ex * dHyz; S[s] = a; S[nS + s] = b; F[p] = a + b; }
  if (doY) { let a = ax(oz, A.nz, k, 0u) * S[2u*nS + s] + bx(oz, A.nz, k, 0u) * ey * dHxz; let b = ax(0u, A.nx, i, 0u) * S[3u*nS + s] - bx(0u, A.nx, i, 0u) * ey * dHzx; S[2u*nS + s] = a; S[3u*nS + s] = b; F[N + p] = a + b; }
  if (doZ) { let a = ax(0u, A.nx, i, 0u) * S[4u*nS + s] + bx(0u, A.nx, i, 0u) * ez * dHyx; let b = ax(oy, A.ny, j, 0u) * S[5u*nS + s] - bx(oy, A.ny, j, 0u) * ez * dHxy; S[4u*nS + s] = a; S[5u*nS + s] = b; F[2u*N + p] = a + b; }
}

@compute @workgroup_size(64)
fn srcH(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x; if (m >= A.nSrc) { return; }
  let o = 6u * A.nMon + 4u * m; let q = AUX[o]; let v = bitcast<f32>(AUX[o + 1u]) * T.srcH; let N = A.N;
  if (A.tm == 1u) { H[N + q] = H[N + q] + v; } else { H[2u*N + q] = H[2u*N + q] + v; }   // TM: H_y, else H_z
  let s = sOf(q); if (s == A.nS) { return; }
  if (A.tm == 1u) { S[9u*A.nS + s] = S[9u*A.nS + s] + v; }
  else if (A.srcY == 0u) { S[10u*A.nS + s] = S[10u*A.nS + s] + v; } else { S[11u*A.nS + s] = S[11u*A.nS + s] + v; }
}

@compute @workgroup_size(64)
fn srcE(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x; if (m >= A.nSrc) { return; }
  let o = 6u * A.nMon + 4u * m; let q = AUX[o + 2u]; let v = bitcast<f32>(AUX[o + 3u]) * T.srcE; let N = A.N;
  let s = sOf(q); let pml = s < A.nS;
  if (A.tm == 1u) { F[2u*N + q] = F[2u*N + q] + v; if (pml) { S[4u*A.nS + s] = S[4u*A.nS + s] + v; } return; }   // TM: E_z
  if (A.srcY == 0u) { F[N + q] = F[N + q] + v; if (pml) { S[3u*A.nS + s] = S[3u*A.nS + s] + v; } } else { F[q] = F[q] + v; if (pml) { S[s] = S[s] + v; } }
}

@compute @workgroup_size(64)
fn rec(@builtin(global_invocation_id) g: vec3<u32>) {
  let m = g.x; if (m >= A.nMon) { return; }
  let b = 6u * m; let o = (T.slot * A.nMon + m) * 4u;
  REC[o] = fld(AUX[b]); REC[o + 1u] = fld(AUX[b + 1u]);
  REC[o + 2u] = 0.5 * (fld(AUX[b + 2u]) + fld(AUX[b + 3u])); REC[o + 3u] = 0.5 * (fld(AUX[b + 4u]) + fld(AUX[b + 5u]));
}

@compute @workgroup_size(16, 16)
fn slice(@builtin(global_invocation_id) g: vec3<u32>) {
  let a = g.x; let b = g.y; let N = A.N;
  if (a < A.Wx && b < A.Hy) { SL[b * A.Wx + a] = H[2u*N + A.kTop * A.Sz + b * A.Wx + a]; }
  if (a < A.Hy && b <= A.nz) { let p = b * A.Sz + a * A.Wx + A.iSide; SL[A.Sz + b * A.Hy + a] = F[p] * F[p] + F[N + p] * F[N + p] + F[2u*N + p] * F[2u*N + p]; }
}

// the running DFT of H_z on the top plane at the centre wavelength (on the recorded steps; c, s from the step table)
@compute @workgroup_size(16, 16)
fn dft(@builtin(global_invocation_id) g: vec3<u32>) {
  let a = g.x; let b = g.y;
  if (a >= A.Wx || b >= A.Hy) { return; }
  let q = b * A.Wx + a; let v = H[2u*A.N + A.kTop * A.Sz + q]; let o = A.Sz + A.Hy * (A.nz + 1u);
  SL[o + q] = SL[o + q] + v * T.c; SL[o + A.Sz + q] = SL[o + A.Sz + q] + v * T.s;
}

// the volume for the 3D view: voxel v is node (P + vf ii, P + vf jj, P + vf kk), inside the absorbing layers
fn vcell(v: u32) -> u32 { let ii = v % A.vx; let r = v / A.vx; let jj = r % A.vy; let kk = r / A.vy; return (A.P + kk * A.vf) * A.Sz + (A.P + jj * A.vf) * A.Wx + A.P + ii * A.vf; }
@compute @workgroup_size(256)
fn vdft(@builtin(global_invocation_id) g: vec3<u32>) {
  let v = g.x; if (v >= A.Nv) { return; }
  let h = H[2u*A.N + vcell(v)];
  SL[A.oV + v] = SL[A.oV + v] + h * T.c; SL[A.oV + A.Nv + v] = SL[A.oV + A.Nv + v] + h * T.s;
}
@compute @workgroup_size(256)
fn vout(@builtin(global_invocation_id) g: vec3<u32>) {
  let v = g.x; if (v >= A.Nv) { return; }
  let re = SL[A.oV + v]; let im = SL[A.oV + A.Nv + v];
  SL[A.oV + 2u * A.Nv + v] = H[2u*A.N + vcell(v)]; SL[A.oV + 3u * A.Nv + v] = sqrt(re * re + im * im);
}
`;

// the volume sampling for the 3D view: every node inside the absorbing layers up to about 1.5 million of them, else
// every second node along each axis
export function volDims(G) {
  const nzi = G.kHi - G.P, ni = (G.nx - 2 * G.P) * (G.ny - 2 * G.P) * nzi, vf = ni <= 1.5e6 ? 1 : 2;
  const vx = Math.ceil((G.nx - 2 * G.P) / vf), vy = Math.ceil((G.ny - 2 * G.P) / vf), vz = Math.ceil(nzi / vf);
  return { vx, vy, vz, vf, Nv: vx * vy * vz };
}

const STRIDE = 256;
export const MAX_STEPS_3D = 1024;

export class Gpu3D {
  // the workgroup of the field updates (x fastest in memory)
  static wg = [8, 8, 4];
  static async create(G) {
    if (!navigator.gpu) throw new Error('WebGPU is not available in this browser');
    const d = await getDevice(Math.max(3 * G.N, 12 * pmlCells(G)) * 4);
    const e = new Gpu3D(); e.G = G; e.kind = 'gpu'; e.dev = d; e.device = d.device; e.info = d.info; e._init(); return e;
  }
  _init() {
    const G = this.G, dev = this.device, U = GPUBufferUsage, N = G.N, M = Math.max(1, G.M);
    const buf = (size, usage) => dev.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage });
    const put = (b, data) => dev.queue.writeBuffer(b, 0, data);
    this.F = buf(3 * N * 4, U.STORAGE | U.COPY_SRC); this.H = buf(3 * N * 4, U.STORAGE | U.COPY_SRC);
    const nS = this.nS = pmlCells(G);
    this.S = buf(12 * nS * 4, U.STORAGE);
    const EI = new Float32Array(3 * N); EI.set(G.eix, 0); EI.set(G.eiy, N); EI.set(G.eiz, 2 * N);
    this.EI = buf(EI.byteLength, U.STORAGE | U.COPY_DST); put(this.EI, EI);
    const pc = [], offs = [];
    [G.px, G.py, G.pz].forEach(p => { offs.push(pc.length); [p.aI, p.bI, p.aH, p.bH].forEach(a => pc.push(...a)); });
    const PC = new Float32Array(pc);
    this.PC = buf(PC.byteLength, U.STORAGE | U.COPY_DST); put(this.PC, PC);
    const s = G.src, ns = s.hIdx.length, AUXb = new ArrayBuffer(4 * (6 * M + 4 * ns)), au = new Uint32Array(AUXb), af = new Float32Array(AUXb);
    au.set(G.monIdx.subarray(0, 6 * M), 0);
    for (let m = 0; m < ns; m++) { const o = 6 * M + 4 * m; au[o] = s.hIdx[m]; af[o + 1] = s.hCoef[m]; au[o + 2] = s.eIdx[m]; af[o + 3] = s.eCoef[m]; }
    this.AUX = buf(AUXb.byteLength, U.STORAGE | U.COPY_DST); put(this.AUX, AUXb);
    this.maxRec = Math.ceil(MAX_STEPS_3D / G.K) + 2;
    this.recBytes = this.maxRec * M * 4 * 4;
    this.REC = buf(this.recBytes, U.STORAGE | U.COPY_SRC);
    this.slBytes = (3 * G.Sz + G.Hy * G.Dz) * 4;
    const V = this.V = volDims(G); V.oV = 3 * G.Sz + G.Hy * G.Dz;
    this.SL = buf(this.slBytes + 16 * V.Nv, U.STORAGE | U.COPY_SRC);
    this.kTop = G.k0 + Math.floor(G.kt / 2); this.iSide = G.ports.length ? G.ports[G.ports.length - 1].pl.k : Math.floor(G.nx / 2);
    const parB = new ArrayBuffer(112), pu = new Uint32Array(parB), pf = new Float32Array(parB);
    pu.set([G.nx, G.ny, G.nz, G.Wx, G.Sz, N, G.P, G.M, ns]); pf[9] = G.dt; pu[10] = s.normal === 'y' ? 1 : 0; pu[11] = offs[1]; pu[12] = offs[2]; pu[13] = this.kTop; pu[14] = this.iSide; pu[15] = G.Hy;
    pu.set([V.vx, V.vy, V.vz, V.vf, V.oV, V.Nv, G.mz || 0, G.mz ? G.kM : 0, G.kHi, nS, G.src.tm ? 1 : 0], 16);
    this.PAR = buf(112, U.UNIFORM | U.COPY_DST); put(this.PAR, parB);
    this.STEP = buf(MAX_STEPS_3D * STRIDE, U.UNIFORM | U.COPY_DST);
    this.recStage = buf(this.recBytes, U.MAP_READ | U.COPY_DST); this.slStage = buf(this.slBytes, U.MAP_READ | U.COPY_DST); this.volStage = buf(8 * V.Nv, U.MAP_READ | U.COPY_DST);
    this.bufs = [this.F, this.H, this.S, this.EI, this.PC, this.AUX, this.REC, this.SL, this.PAR, this.STEP, this.recStage, this.slStage, this.volStage];
    const wg = Gpu3D.wg, mod = dev.createShaderModule({ code: WGSL.replaceAll('WG3', wg.join(', ')) }), st = type => ({ visibility: GPUShaderStage.COMPUTE, buffer: { type } });
    const bgl0 = dev.createBindGroupLayout({ entries: ['uniform', 'storage', 'storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage', 'storage'].map((t, k) => Object.assign({ binding: k }, st(t))) });
    const bgl1 = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 32 } }] });
    const layout = dev.createPipelineLayout({ bindGroupLayouts: [bgl0, bgl1] }), pipe = ep => dev.createComputePipeline({ layout, compute: { module: mod, entryPoint: ep } });
    this.p = { H: pipe('updH'), E: pipe('updE'), SH: pipe('srcH'), SE: pipe('srcE'), R: pipe('rec'), SL: pipe('slice'), D: pipe('dft'), VD: pipe('vdft'), VO: pipe('vout') };
    this.bg0 = dev.createBindGroup({ layout: bgl0, entries: [this.PAR, this.F, this.S, this.EI, this.PC, this.AUX, this.REC, this.SL, this.H].map((b, k) => ({ binding: k, resource: { buffer: b } })) });
    this.bg1 = dev.createBindGroup({ layout: bgl1, entries: [{ binding: 0, resource: { buffer: this.STEP, size: 32 } }] });
    this.g3 = [Math.ceil(G.nx / wg[0]), Math.ceil(G.ny / wg[1]), Math.ceil(G.nz / wg[2])]; this.gm = Math.ceil(M / 64); this.gs = Math.ceil(Math.max(1, ns) / 64);
    this.gsl = [Math.ceil(Math.max(G.Wx, G.Hy) / 16), Math.ceil(Math.max(G.Hy, G.Dz) / 16)]; this.gtop = [Math.ceil(G.Wx / 16), Math.ceil(G.Hy / 16)]; this.gv = Math.ceil(V.Nv / 256);
    this.stepData = new ArrayBuffer(MAX_STEPS_3D * STRIDE);
    this.top = new Float32Array(G.Sz); this.side = new Float32Array(G.Hy * G.Dz); this.topRe = new Float32Array(G.Sz); this.topIm = new Float32Array(G.Sz);
    this.vNow = null; this.vMag = null;
  }
  get lost() { return this.dev.lost; }
  async run(tab, k, nRec, want) {
    const G = this.G, dev = this.device, M = Math.max(1, G.M), f = new Float32Array(this.stepData), u = new Uint32Array(this.stepData), q = STRIDE / 4;
    for (let s = 0; s < k; s++) { const o = 6 * s, b = s * q; f[b] = tab[o]; f[b + 1] = tab[o + 1]; u[b + 2] = tab[o + 5] >= 0 ? tab[o + 5] : 0; f[b + 4] = tab[o + 2]; f[b + 5] = tab[o + 3]; }
    if (k) dev.queue.writeBuffer(this.STEP, 0, this.stepData, 0, k * STRIDE);
    const enc = dev.createCommandEncoder(), pass = enc.beginComputePass();
    pass.setBindGroup(0, this.bg0);
    for (let s = 0; s < k; s++) {
      const o = 6 * s;
      pass.setBindGroup(1, this.bg1, [s * STRIDE]);
      pass.setPipeline(this.p.H); pass.dispatchWorkgroups(...this.g3);
      if (tab[o] !== 0) { pass.setPipeline(this.p.SH); pass.dispatchWorkgroups(this.gs); }
      pass.setPipeline(this.p.E); pass.dispatchWorkgroups(...this.g3);
      if (tab[o + 1] !== 0) { pass.setPipeline(this.p.SE); pass.dispatchWorkgroups(this.gs); }
      if (tab[o + 5] >= 0 && G.M) { pass.setPipeline(this.p.R); pass.dispatchWorkgroups(this.gm); }
      if (tab[o + 5] >= 0) { pass.setPipeline(this.p.D); pass.dispatchWorkgroups(this.gtop[0], this.gtop[1]); pass.setPipeline(this.p.VD); pass.dispatchWorkgroups(this.gv); }
    }
    if (want && want.slices) { pass.setBindGroup(1, this.bg1, [0]); pass.setPipeline(this.p.SL); pass.dispatchWorkgroups(...this.gsl); }
    if (want && want.vol) { pass.setBindGroup(1, this.bg1, [0]); pass.setPipeline(this.p.VO); pass.dispatchWorkgroups(this.gv); }
    pass.end();
    const rb = nRec * M * 4 * 4;
    if (rb) enc.copyBufferToBuffer(this.REC, 0, this.recStage, 0, rb);
    if (want && want.slices) enc.copyBufferToBuffer(this.SL, 0, this.slStage, 0, this.slBytes);
    const V = this.V;
    if (want && want.vol) enc.copyBufferToBuffer(this.SL, 4 * (V.oV + 2 * V.Nv), this.volStage, 0, 8 * V.Nv);
    dev.queue.submit([enc.finish()]);
    const waits = [];
    if (rb) waits.push(this.recStage.mapAsync(GPUMapMode.READ, 0, rb));
    if (want && want.slices) waits.push(this.slStage.mapAsync(GPUMapMode.READ));
    if (want && want.vol) waits.push(this.volStage.mapAsync(GPUMapMode.READ));
    if (!waits.length) await dev.queue.onSubmittedWorkDone(); else await Promise.all(waits);
    const out = { rec: rb ? new Float32Array(this.recStage.getMappedRange(0, rb).slice(0)) : new Float32Array(0) };
    if (rb) this.recStage.unmap();
    if (want && want.slices) { const a = new Float32Array(this.slStage.getMappedRange()), o = G.Sz + G.Hy * G.Dz; this.top.set(a.subarray(0, G.Sz)); this.side.set(a.subarray(G.Sz, o)); this.topRe.set(a.subarray(o, o + G.Sz)); this.topIm.set(a.subarray(o + G.Sz, o + 2 * G.Sz)); this.slStage.unmap(); }
    if (want && want.vol) { const a = new Float32Array(this.volStage.getMappedRange()); this.vNow = a.slice(0, V.Nv); this.vMag = a.slice(V.Nv, 2 * V.Nv); this.volStage.unmap(); }
    return out;
  }
  slices() { return { top: this.top, side: this.side, re: this.topRe, im: this.topIm, kTop: this.kTop, iSide: this.iSide }; }
  vol() { return this.vNow ? Object.assign({ now: this.vNow, mag: this.vMag }, this.V) : null; }
  dispose() { this.bufs.forEach(b => { try { b.destroy(); } catch (e) { /* gone */ } }); }
}
