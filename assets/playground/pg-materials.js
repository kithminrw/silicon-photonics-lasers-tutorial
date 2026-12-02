// Photonics Playground: materials and layer stacks.
//
// The material library uses the Sellmeier fits of Appendix B (Table B.2), so the numbers match the book's femwell runs.
// A layer stack (a "platform") is flattened to 2D by the effective-index method, as varFDTD does: the core region takes
// the TE-like index of its vertical slab, a rib's etched region the index of the thinner slab, and a strip's sides the
// cladding seen through the core slab's vertical mode. Done at every wavelength, this gives the 2D model its dispersion.

const sell = (terms) => l => { const l2 = l * l; let e = 1; terms.forEach(([B, C]) => { e += B * l2 / (l2 - C); }); return Math.sqrt(e); };

export const LIB = {
  Si: { name: 'Si (Li 1980)', n: l => { const l1 = 1.1071; return Math.sqrt(11.6858 + 0.939816 / (l * l) + 0.00810461 * l1 * l1 / (l * l - l1 * l1)); } },
  SiO2: { name: 'SiO₂ (Malitson 1965)', n: sell([[0.6961663, 0.0684043 ** 2], [0.4079426, 0.1162414 ** 2], [0.8974794, 9.896161 ** 2]]) },
  SiN: { name: 'SiN, LPCVD (Luke 2015)', n: sell([[3.0249, 0.1353406 ** 2], [40314, 1239.842 ** 2]]) },
  LNe: { name: 'LiNbO₃, extraordinary (Zelmon 1997)', n: sell([[2.9804, 0.02047], [0.5981, 0.0666], [8.9543, 416.08]]) },
  LNo: { name: 'LiNbO₃, ordinary (Zelmon 1997)', n: sell([[2.6734, 0.01764], [1.2290, 0.05914], [12.614, 474.6]]) },
  air: { name: 'air', n: () => 1 },
  water: { name: 'water (1.318)', n: () => 1.318 }
};

// the fundamental (m = 0) or higher TE / TM mode of a three-layer slab: substrate | core of thickness t | cover
export function slab3(ns, nf, nc, t, lam, pol, m) {
  const k0 = 2 * Math.PI / lam, lo0 = Math.max(ns, nc);
  if (nf <= lo0) return NaN;
  const ps = pol === 'TM' ? (nf * nf) / (ns * ns) : 1, pc = pol === 'TM' ? (nf * nf) / (nc * nc) : 1;
  const f = n => { const k = k0 * Math.sqrt(nf * nf - n * n), gs = k0 * Math.sqrt(n * n - ns * ns), gc = k0 * Math.sqrt(n * n - nc * nc);
    return k * t - Math.atan(ps * gs / k) - Math.atan(pc * gc / k) - (m || 0) * Math.PI; };
  let lo = lo0 + 1e-12, hi = nf - 1e-12;
  if (f(lo) < 0) return NaN;   // not guided
  for (let it = 0; it < 80; it++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

// the share of a TE slab mode's |E|^2 below the core, in it, and above it
function slabShares(ns, nf, nc, t, lam, n) {
  const k0 = 2 * Math.PI / lam, k = k0 * Math.sqrt(nf * nf - n * n), gs = k0 * Math.sqrt(n * n - ns * ns), gc = k0 * Math.sqrt(n * n - nc * nc);
  const ph = Math.atan(gs / k), c0 = Math.cos(ph), ct = Math.cos(k * t - ph);
  const below = c0 * c0 / (2 * gs), above = ct * ct / (2 * gc);
  const inside = t / 2 + (Math.sin(2 * (k * t - ph)) + Math.sin(2 * ph)) / (4 * k);
  const s = below + inside + above;
  return { below: below / s, core: inside / s, above: above / s };
}

export const PLATFORMS = [
  { id: 'soi', name: 'SOI: 220 nm Si, oxide cladding', core: 'Si', box: 'SiO2', clad: 'SiO2', t: 0.22, slab: 0 },
  { id: 'soiair', name: 'SOI: 220 nm Si, air on top', core: 'Si', box: 'SiO2', clad: 'air', t: 0.22, slab: 0 },
  { id: 'rib', name: 'SOI rib: 220 nm, 90 nm slab', core: 'Si', box: 'SiO2', clad: 'SiO2', t: 0.22, slab: 0.09 },
  { id: 'sin', name: 'SiN: 400 nm, oxide cladding', core: 'SiN', box: 'SiO2', clad: 'SiO2', t: 0.4, slab: 0 },
  { id: 'tfln', name: 'Thin-film LiNbO₃: 600 nm rib, 300 nm slab', core: 'LNe', box: 'SiO2', clad: 'air', t: 0.6, slab: 0.3 }
];

// the 2D indices of a platform at one wavelength: core (full thickness) and the region beside it
export function platformIndices(pf, lam) {
  const ns = LIB[pf.box].n(lam), nf = LIB[pf.core].n(lam), nc = LIB[pf.clad].n(lam);
  const core = slab3(ns, nf, nc, pf.t, lam, 'TE', 0);
  let side;
  if (pf.slab > 0) side = slab3(ns, nf, nc, pf.slab, lam, 'TE', 0);
  else {   // beside a strip there is no slab: the cladding as the core slab's mode sees it (below: box, at the core and above: cover)
    const sh = slabShares(ns, nf, nc, pf.t, lam, core);
    side = Math.sqrt(sh.below * ns * ns + (sh.core + sh.above) * nc * nc);
  }
  return { core, side, nCore: nf, nBox: ns, nClad: nc };
}

// tabulated 2D indices of a platform over a band, for the scene's materials
export function platformMaterials(pf, lmin, lmax, k) {
  const lam = [], core = [], side = [];
  for (let i = 0; i < k; i++) { const l = lmin + (lmax - lmin) * i / (k - 1); const r = platformIndices(pf, l); lam.push(+l.toFixed(6)); core.push(+r.core.toFixed(6)); side.push(+r.side.toFixed(6)); }
  return { core: { lam, n: core }, side: { lam, n: side } };
}

// any material description -> n(λ): a number, {n}, {lam, n} (a table), {sellmeier: [[B, C], ...]}, {lib: 'Si'}
export function materialFn(m, named) {
  if (typeof m === 'number') return () => m;
  if (typeof m === 'string') { if (named && named[m] !== undefined) return materialFn(named[m]); if (LIB[m]) return LIB[m].n; throw new Error('unknown material "' + m + '"'); }
  if (!m || typeof m !== 'object') throw new Error('a material must be a number, a name or an object');
  if (typeof m.n === 'number') return () => m.n;
  if (m.lib) { if (!LIB[m.lib]) throw new Error('no material "' + m.lib + '" in the library'); return LIB[m.lib].n; }
  if (Array.isArray(m.sellmeier)) return sell(m.sellmeier);
  if (Array.isArray(m.lam) && Array.isArray(m.n) && m.lam.length === m.n.length && m.lam.length >= 2) {
    const L = m.lam, N = m.n;
    return l => {   // linear interpolation, flat beyond the ends
      if (l <= L[0]) return N[0]; if (l >= L[L.length - 1]) return N[N.length - 1];
      let k = 1; while (L[k] < l) k++;
      return N[k - 1] + (N[k] - N[k - 1]) * (l - L[k - 1]) / (L[k] - L[k - 1]);
    };
  }
  throw new Error('a material needs n, lam + n, sellmeier or lib');
}
