// Photonics Playground: what a grating coupler's side-view run means for a fibre (Chapter 15, Lab 6).
//
// The run launches the slab's TE mode from the waveguide; by reciprocity, the light the grating sends up, overlapped
// with the fibre's mode, is the fibre-to-chip coupling. On the line above the grating the run gives E_z and H_x at every
// wavelength. The fibre's mode there is a Gaussian of waist w0, tilted by the fibre's angle (Snell's law into the
// cladding): e_z = exp[-((x - x_f) cos th / w0)^2] exp(-j k0 n_c sin th (x - x_f)), h_x = n_c cos th e_z, and the share
// of the upward power that enters it is
//   eta = Re[(int E h*)(int e H*) / int E H*] / Re int e h*,
// the fibre's own power taken over all x (it reaches past the line's ends). The coupling efficiency is the upward
// power times eta; the fibre sits where the best wavelength couples most, then stays put, as on a probe station.
// (The playground's DFT runs exp(-j w t) over real fields, so a wave moving towards +x has the phase exp(-j k x).)

export const W0 = 5.2;   // SMF-28: 10.4 µm mode field diameter

// the fields on a port's line at frequency f: x (µm), E = E_z and H = H_x, complex as [re, im] arrays
export function lineFields(G, A, pi, f) {
  const o = G.ports[pi], L = o.L, acc = A.acc, b = f * G.M * 4 + 4 * o.off;
  const x = new Float64Array(L), Er = new Float64Array(L), Ei = new Float64Array(L), Hr = new Float64Array(L), Hi = new Float64Array(L);
  for (let m = 0; m < L; m++) {
    const k = b + 4 * m;
    x[m] = (o.a + m + 0.5 - G.P) * G.d;
    Hr[m] = acc[k]; Hi[m] = acc[k + 1];      // the Et record of a y-normal port: H_x
    Er[m] = acc[k + 2]; Ei[m] = acc[k + 3];  // the Hz record: E_z
  }
  return { x, Er, Ei, Hr, Hi };
}

// the share eta of the line's upward power that a fibre centred at xf takes, at wavelength lam (µm)
function overlap(F, xf, lam, nc, thAir, w0) {
  const th = Math.asin(Math.sin(thAir) / nc), k = 2 * Math.PI * nc / lam, ks = k * Math.sin(th), ct = Math.cos(th), hn = nc * ct, dx = F.x[1] - F.x[0];
  let ar = 0, ai = 0, br = 0, bi = 0, cr = 0, ci = 0;
  for (let m = 0; m < F.x.length; m++) {
    const X = F.x[m] - xf, g = Math.exp(-Math.pow(X * ct / w0, 2)), ph = -ks * X, er = g * Math.cos(ph), ei = g * Math.sin(ph);
    const Er = F.Er[m], Ei = F.Ei[m], Hr = F.Hr[m], Hi = F.Hi[m];
    ar += hn * (Er * er + Ei * ei); ai += hn * (Ei * er - Er * ei);         // E h*
    br += er * Hr + ei * Hi; bi += ei * Hr - er * Hi;                     // e H*
    cr += Er * Hr + Ei * Hi; ci += Ei * Hr - Er * Hi;                     // E H*
  }
  const nr = ar * br - ai * bi, ni = ar * bi + ai * br, den = cr * cr + ci * ci;
  return den > 0 ? ((nr * cr + ni * ci) / den) * dx / (nc * w0 * Math.sqrt(Math.PI / 2)) : 0;
}

// peak (a parabola through the top 0.5 dB, in dB) and the 1 dB bandwidth, as in Lab 6
export function peakOf(lam, ce) {
  const n = lam.length, db = Array.from(ce, v => 10 * Math.log10(Math.max(v, 1e-12)));
  let i = 0; for (let k = 1; k < n; k++) if (db[k] > db[i]) i = k;
  const top = []; for (let k = 0; k < n; k++) if (db[k] > db[i] - 0.5) top.push(k);
  let lp = lam[i], dp = db[i];
  if (top.length >= 3) {   // least-squares parabola in (lam - lam_i)
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
    top.forEach(k => { const u = lam[k] - lam[i], y = db[k]; s0++; s1 += u; s2 += u * u; s3 += u * u * u; s4 += u * u * u * u; t0 += y; t1 += u * y; t2 += u * u * y; });
    const M = [[s4, s3, s2], [s3, s2, s1], [s2, s1, s0]], v = [t2, t1, t0], det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(M), col = c => M.map((r, a) => r.map((x, b) => b === c ? v[a] : x));
    if (Math.abs(D) > 1e-30) { const A2 = det(col(0)) / D, B = det(col(1)) / D, C = det(col(2)) / D; if (A2 < 0) { const u = -B / (2 * A2); lp = lam[i] + u; dp = A2 * u * u + B * u + C; } }
  }
  const edge = dir => {
    let j = i;
    while (j + dir > 0 && j + dir < n - 1 && db[j + dir] > dp - 1) j += dir;
    const k = j + dir; if (k < 0 || k >= n || db[k] === db[j]) return NaN;
    return lam[j] + (dp - 1 - db[j]) * (lam[k] - lam[j]) / (db[k] - db[j]);
  };
  return { lam: lp, db: dp, bw: edge(1) - edge(-1) };
}

// the whole analysis of a finished (or running) grating-coupler run
export function analyse(G, A, sp, opt) {
  const idx = n => G.ports.findIndex(o => o.name === n), iu = idx('up'), idn = idx('down'), it = idx('through');
  if (iu < 0 || !sp || !sp.ok) return null;
  const nf = G.nf, lam = G.lam, nc = opt.nc, thAir = opt.angle * Math.PI / 180, w0 = opt.w0 || W0;
  const up = sp.ports[iu].Ttot, down = idn >= 0 ? sp.ports[idn].Ttot : null, thr = it >= 0 ? sp.ports[it].Ttot : null;
  const F = []; for (let f = 0; f < nf; f++) F.push(lineFields(G, A, iu, f));
  const ce = xf => { const out = new Float64Array(nf); for (let f = 0; f < nf; f++) out[f] = Math.max(0, overlap(F[f], xf, lam[f], nc, thAir, w0)) * up[f]; return out; };
  const best = xf => { const c = ce(xf); let m = 0; for (let f = 0; f < nf; f++) m = Math.max(m, c[f]); return m; };
  // the fibre's place: a 0.25 µm scan along the grating, then a golden-section refinement
  const x0 = opt.xg, L = opt.L;
  let xb = x0, vb = -1;
  for (let xf = x0; xf <= x0 + L + 1e-9; xf += 0.25) { const v = best(xf); if (v > vb) { vb = v; xb = xf; } }
  let a = xb - 0.25, b = xb + 0.25; const gr = (Math.sqrt(5) - 1) / 2;
  for (let it2 = 0; it2 < 25; it2++) { const c = b - gr * (b - a), d = a + gr * (b - a); if (best(c) > best(d)) b = d; else a = c; }
  const xf = 0.5 * (a + b), CE = ce(xf), pk = peakOf(lam, CE);
  const at = (arr, l) => { if (!arr) return NaN; let k = 0; while (k < nf - 2 && lam[k + 1] < l) k++; const t = (l - lam[k]) / (lam[k + 1] - lam[k]); return arr[k] + t * (arr[k + 1] - arr[k]); };
  const U = at(up, pk.lam), Dn = at(down, pk.lam), T = at(thr, pk.lam), R = at(sp.R, pk.lam);
  // grating strength: the slope of ln|E_z|^2 along the line, 2 µm in from each end, at the peak
  let fk = 0; for (let f = 1; f < nf; f++) if (Math.abs(lam[f] - pk.lam) < Math.abs(lam[fk] - pk.lam)) fk = f;
  const Fp = F[fk]; let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
  for (let m = 0; m < Fp.x.length; m++) { const x = Fp.x[m] - x0; if (x > 2 && x < L - 2) { const y = Math.log(Fp.Er[m] ** 2 + Fp.Ei[m] ** 2 + 1e-300); sx += x; sy += y; sxx += x * x; sxy += x * y; n++; } }
  const alpha = n > 2 ? -((n * sxy - sx * sy) / (n * sxx - sx * sx)) / 2 : NaN;
  return { CE, xf: xf - x0, peak: pk, up: U, down: Dn, T, R, dir: U / (U + Dn), eta: at(CE, pk.lam) / U, alpha, thC: Math.asin(Math.sin(thAir) / nc) * 180 / Math.PI };
}
