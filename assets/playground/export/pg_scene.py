"""Photonics Playground scene -> plain geometry, shared by the MEEP, Tidy3D and beamz converters.

A scene is the JSON the playground shows under "Scene as JSON" (or exports): a 2D region from (0, 0) to size (um),
structures with an index or a material, a mode source and ports. This module turns it into boxes, disks and
polygons with an index at the centre wavelength, the band, and the source and ports. Structures that reach the
edge of the region are carried on outwards, so they run through the absorbing layers as in the playground.
"""
import json
import math

# the Appendix B Sellmeier fits, for scenes that name library materials
def _sell(terms):
    return lambda l: math.sqrt(1 + sum(B * l * l / (l * l - C) for B, C in terms))

LIB = {
    'Si': lambda l: math.sqrt(11.6858 + 0.939816 / l**2 + 0.00810461 * 1.1071**2 / (l**2 - 1.1071**2)),
    'SiO2': _sell([(0.6961663, 0.0684043**2), (0.4079426, 0.1162414**2), (0.8974794, 9.896161**2)]),
    'SiN': _sell([(3.0249, 0.1353406**2), (40314, 1239.842**2)]),
    'LNe': _sell([(2.9804, 0.02047), (0.5981, 0.0666), (8.9543, 416.08)]),
    'LNo': _sell([(2.6734, 0.01764), (1.2290, 0.05914), (12.614, 474.6)]),
    'air': lambda l: 1.0,
    'water': lambda l: 1.318,
}


def material_fn(m, named=None):
    """Any playground material -> n(lam): a number, {n}, {lam, n} table, {sellmeier}, {lib}, or a name."""
    named = named or {}
    if isinstance(m, (int, float)):
        return lambda l: float(m)
    if isinstance(m, str):
        if m in named:
            return material_fn(named[m])
        if m in LIB:
            return LIB[m]
        raise ValueError('unknown material %r' % m)
    if 'n' in m and isinstance(m['n'], (int, float)):
        return lambda l: float(m['n'])
    if 'lib' in m:
        return LIB[m['lib']]
    if 'sellmeier' in m:
        return _sell(m['sellmeier'])
    L, N = m['lam'], m['n']
    def table(l):
        if l <= L[0]:
            return N[0]
        if l >= L[-1]:
            return N[-1]
        k = 1
        while L[k] < l:
            k += 1
        return N[k - 1] + (N[k] - N[k - 1]) * (l - L[k - 1]) / (L[k] - L[k - 1])
    return table


class Scene:
    def __init__(self, scene):
        sc = json.loads(scene) if isinstance(scene, str) else scene
        self.raw = sc
        self.Lx, self.Ly = float(sc['size'][0]), float(sc['size'][1])
        wl = sc.get('wavelength', {'min': 1.5, 'max': 1.6, 'n': 101})
        self.lmin, self.lmax = min(wl['min'], wl['max']), max(wl['min'], wl['max'])
        self.lc = 0.5 * (self.lmin + self.lmax)
        self.nf = int(wl.get('n', 101))
        named = sc.get('materials', {})
        self.n_of = lambda spec: material_fn(spec, named)
        bg = sc.get('background', 1.0)
        self.n_bg = self.n_of(bg)(self.lc)
        self.n_bg_fn = self.n_of(bg)
        cells = (sc.get('grid') or {}).get('cellsPerWavelength', 16)
        nmax = max([self.n_bg] + [self.n_of(s.get('material', s.get('n')))(self.lc) for s in sc['structures']])
        self.dx = (sc.get('grid') or {}).get('dx') or self.lc / (nmax * cells)
        self.source = sc['source']
        self.ports = sc['ports']
        self.src_port = self.source.get('port', self.ports[0]['name'] if self.ports else None)

    def structures(self, extend=1.5):
        """(kind, data, n, nfn) in order (later on top): ('box', (x0, y0, x1, y1)), ('disk', (cx, cy, r)),
        ('poly', [(x, y), ...]). A ring is an outer disk of its material and an inner disk of the background.
        Boxes that touch an edge of the region are extended outwards by 'extend' um."""
        out = []
        for s in self.raw['structures']:
            spec = s.get('material', s.get('n'))
            fn = self.n_of(spec)
            n = fn(self.lc)
            t = s['type']
            if t == 'box':
                (cx, cy), (w, h) = s['center'], s['size']
                x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
                e = 1e-9
                x0 = -extend if x0 <= e else x0
                y0 = -extend if y0 <= e else y0
                x1 = self.Lx + extend if x1 >= self.Lx - e else x1
                y1 = self.Ly + extend if y1 >= self.Ly - e else y1
                out.append(('box', (x0, y0, x1, y1), n, fn))
            elif t == 'disk':
                out.append(('disk', (s['center'][0], s['center'][1], s['radius']), n, fn))
            elif t == 'ring':
                cx, cy = s['center']
                out.append(('disk', (cx, cy, s['radius'] + s['width'] / 2), n, fn))
                out.append(('disk', (cx, cy, s['radius'] - s['width'] / 2), self.n_bg, self.n_bg_fn))
            elif t == 'arc':
                out.append(('poly', _arc(s), n, fn))
            elif t == 'polygon':
                out.append(('poly', [tuple(p) for p in s['points']], n, fn))
            elif t == 'path':
                hw, p = s['width'] / 2, s['points']
                for a, b in zip(p[:-1], p[1:]):
                    out.append(('poly', _segment(a, b, hw), n, fn))
                for q in p[1:-1]:
                    out.append(('disk', (q[0], q[1], hw), n, fn))
            elif t == 'sbend':
                out.append(('poly', _sbend(s), n, fn))
            else:
                raise ValueError('unknown structure type %r' % t)
        return out

    def plane(self, d):
        """center (x, y), size (sx, sy) and axis of a source or port line; dir +1 / -1"""
        (cx, cy), span = d['center'], float(d.get('span', 2))
        normal = d.get('normal', 'x')
        size = (0.0, span) if normal == 'x' else (span, 0.0)
        return (cx, cy), size, normal, (-1 if d.get('dir') == '-' else 1)

    def lams(self):
        return [self.lmin + (self.lmax - self.lmin) * k / (self.nf - 1) for k in range(self.nf)] if self.nf > 1 else [self.lc]


def _arc(s, step_deg=2.0):
    cx, cy = s['center']
    R, hw = s['radius'], s['width'] / 2
    a0 = s['start'] % 360
    sweep = (s['end'] - s['start']) % 360 or 360
    n = max(8, int(math.ceil(sweep / step_deg)))
    angs = [math.radians(a0 + sweep * k / n) for k in range(n + 1)]
    outer = [(cx + (R + hw) * math.cos(a), cy + (R + hw) * math.sin(a)) for a in angs]
    inner = [(cx + (R - hw) * math.cos(a), cy + (R - hw) * math.sin(a)) for a in reversed(angs)]
    return outer + inner


def _segment(a, b, hw):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L * hw, dx / L * hw
    return [(a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny), (b[0] - nx, b[1] - ny), (a[0] - nx, a[1] - ny)]


def _sbend(s, n=80):
    vert = s.get('axis') == 'y'
    u0, v0 = (s['start'][1], s['start'][0]) if vert else (s['start'][0], s['start'][1])
    L, D, hw = s['length'], s['offset'], s['width'] / 2
    upper, lower = [], []
    for k in range(n + 1):
        t = k / n
        u = u0 + L * t
        vc = v0 + D * 0.5 * (1 - math.cos(math.pi * t))
        sl = D * math.pi / (2 * L) * math.sin(math.pi * t)
        h = hw * math.sqrt(1 + sl * sl)
        upper.append((u, vc + h))
        lower.append((u, vc - h))
    pts = upper + lower[::-1]
    return [(v, u) for u, v in pts] if vert else pts
