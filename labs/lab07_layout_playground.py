# SPDX-License-Identifier: MIT
# Copyright (c) 2026 the Open-Photonics authors
"""Lab 7 in the Photonics Playground: lay out your first chip, in your browser (Open-Photonics, Chapter 32).

This is lab07_layout.py without gdsfactory and KLayout, which have no browser build. In their place, a small layout
kit at the top of this file does what the lab used them for: cells that hold polygons and place other cells, the
PDK's grating coupler and Y-branch read from their own GDS files, straight waveguides, Euler bends by gdsfactory's
formula, Manhattan routes, rings and racetrack spirals drawn as ubcpdk draws them, SiEPIC's DevRec and PinRec shapes,
and a GDS reader and writer. Parts A to F, the chip itself, are the lab script's own code with gdsfactory's calls
swapped for the kit's. It draws the same chip as the lab's script: the same cells in the same places, the same route
lengths, footprint and labels, written to a GDS file that Lab 8 checks.

The two PDK cells are data/ebeam_gc_te1550.gds and data/ebeam_y_1550.gds, copied unchanged from ubcpdk 3.3.5 (the
SiEPIC EBeam PDK; both MIT licence, see data/EBeam_PDK_LICENSE.txt). It needs NumPy, SciPy (the Fresnel integrals of
the Euler bends), shapely (merging shapes) and Matplotlib, which the playground has; on a computer:
    python lab07_layout_playground.py            # every checkpoint, the GDS and lab07_layout_playground.png
    python lab07_layout_playground.py --no-plot  # GDS and numbers only
In the playground, the GDS file appears below the output, ready to save. Lengths are in micrometres. Change USER
below to your own name (letters and digits only) before you submit.
The lab page explains each part: https://www.kithminrw.com/silicon-photonics-lasers-tutorial/labs/lab-07/
"""
import math
import pathlib
import struct
import sys

import numpy as np

DATA = pathlib.Path(__file__).resolve().parent / "data"

USER = "YourName"           # your edX or GitHub name: it goes into every label and the file name
PREFIX = "EBeam"            # openEBL file-name prefix: EBeam_ (edX), ELEC413_, SiEPIC_Passives_ or openEBL_
TOP_NAME = f"{PREFIX}_{USER}_firstchip"

# ---------------------------------------------------------------------------------------------------------
# Part A. The openEBL rules this layout follows (sources on the lab page)
# ---------------------------------------------------------------------------------------------------------
FLOORPLAN = (605.0, 410.0)  # design area, um (siepic.ca/openebl; run_submission_checks.py: 605000 x 410000 dbu)
LAYER_SI = (1, 0)           # silicon, full 220 nm etch
LAYER_TEXT = (10, 0)        # text labels for automated measurement
LAYER_FLOORPLAN = (99, 0)   # marks the design area
GC = "ebeam_gc_te1550"      # the PDK's TE grating coupler, a black-box cell: never rename, edit or rotate it
GC_PITCH = 127.0            # fibre-array pitch (DFT.xml: gc-pitch 127)
XS = "strip"                # 500 x 220 nm strip, 10 um bend radius (Euler bends)

# The circuit (Chapters 6, 11, 12 and 7)
LAM, NG = 1.55, 4.18        # um; TE0 group index of the 500 x 220 nm strip (Chapter 6, femwell)
MZI_DL = 100.0              # MZI arm-length difference: FSR = lam^2 / (n_g dL) = 5.75 nm (Chapter 11)
RING_R = 10.0               # ring radius (Table 12.1)
RING_GAPS = (0.20, 0.25, 0.30)
SPIRALS = {"spiral1": (6, 20.0), "spiral2": (10, 50.0), "spiral3": (14, 60.0)}   # name: (loops, straight um)
SPIRAL_PITCH = 2.0          # centre-to-centre spacing of neighbouring spiral turns

# Floorplan: four columns of grating couplers, two devices (four couplers) per column
COLUMNS = [("loopback", "ring200"), ("ring250", "ring300"), ("mzi", "spiral1"), ("spiral2", "spiral3")]
Y_PAIRS = (20.0, 263.0)     # y of the lower coupler of the bottom and of the top device in each column
X_FIRST = 45.0              # x of the first column's coupler ports (each coupler reaches 40 um to the left)
COLUMN_GAP = 45.0           # from the right edge of one column's devices to the next column's coupler ports
LAYER_DEVREC = (68, 0)      # device recognition: SiEPIC-Tools finds a component by its DevRec shape...
LAYER_PINREC = (1, 10)      # ... and its connections by PinRec pins at its ports

# The strip cross-section, as ubcpdk defines it: 500 nm wide, 10 um bends, DevRec 0.5 um beyond each edge
WG_WIDTH, BEND_RADIUS, DEVREC_MARGIN = 0.5, 10.0, 0.5
BEND_P = 0.5                # gdsfactory's bend_euler: half of each 90 degree bend is Euler (clothoid), half arc
POINT_SPACING = 0.02        # gdsfactory's bend_points_distance: 20 nm between the points of a bend
DBU = 0.001                 # GDS database unit: 1 nm


# =========================================================================================================
# The layout kit: what this lab used from gdsfactory and KLayout
# =========================================================================================================
def transform(points, x=0.0, y=0.0, rotation=0.0, mirror=False):
    """Points under a GDS placement: mirror in the x axis (if asked), rotate anticlockwise (degrees), then move."""
    p = np.asarray(points, float).reshape(-1, 2)
    if mirror:
        p = p * [1.0, -1.0]
    a = math.radians(rotation)
    c, s = (round(math.cos(a)), round(math.sin(a))) if rotation % 90 == 0 else (math.cos(a), math.sin(a))
    return p @ np.array([[c, s], [-s, c]]) + [x, y]


class Port:
    """A waveguide end: centre, the direction it points out of its cell (degrees), and width."""

    def __init__(self, name, x, y, orientation, width=WG_WIDTH):
        self.name, self.dcenter, self.orientation, self.width = name, (float(x), float(y)), orientation % 360, width


class Cell:
    """A cell, as in a GDS file: polygons, paths and texts on layers, and placements (Ref) of other cells.

    Like a gdsfactory Component, it has ports and an info dict, and `c << other` places another cell in it.
    """

    def __init__(self, name):
        self.name, self.polygons, self.paths, self.texts, self.refs = name, [], [], [], []
        self.ports, self.info = {}, {}

    def add_polygon(self, points, layer):
        self.polygons.append((tuple(layer), np.asarray(points, float)))

    def add_path(self, points, width, layer):
        self.paths.append((tuple(layer), np.asarray(points, float), float(width)))

    def add_label(self, text, position, layer):
        self.texts.append((tuple(layer), text, float(position[0]), float(position[1])))

    def add_port(self, name, port):
        self.ports[name] = Port(name, *port.dcenter, port.orientation, port.width)

    def __lshift__(self, cell):
        ref = Ref(cell)
        self.refs.append(ref)
        return ref

    def shapes(self, layer=None, x=0.0, y=0.0, rotation=0.0, mirror=False):
        """Every polygon of `layer` (all layers if None) in this cell and the cells under it, as placed here.

        Paths become polygons. Yields (layer, points)."""
        for lay, pts in self.polygons:
            if layer is None or lay == layer:
                yield lay, transform(pts, x, y, rotation, mirror)
        for lay, pts, w in self.paths:
            if layer is None or lay == layer:
                yield lay, transform(path_polygon(pts, w), x, y, rotation, mirror)
        for r in self.refs:
            for lay, pts in r.cell.shapes(layer):
                yield lay, transform(r.apply(pts), x, y, rotation, mirror)

    def all_texts(self, x=0.0, y=0.0, rotation=0.0, mirror=False):
        """Every text in this cell and the cells under it, as placed here: (layer, text, x, y)."""
        for lay, t, tx, ty in self.texts:
            (tx, ty), = transform([(tx, ty)], x, y, rotation, mirror)
            yield lay, t, tx, ty
        for r in self.refs:
            for lay, t, tx, ty in r.cell.all_texts():
                (tx, ty), = transform(r.apply([(tx, ty)]), x, y, rotation, mirror)
                yield lay, t, tx, ty

    def dbbox(self, layer=None):
        """(left, bottom, right, top) of everything in the cell, or of one layer."""
        pts = [p for _, p in self.shapes(layer)]
        if not pts:
            return None
        allp = np.vstack(pts)
        return (*allp.min(axis=0), *allp.max(axis=0))

    def cells(self):
        """This cell and every cell under it, each once, children first (the order a GDS file wants)."""
        out, seen = [], set()

        def walk(c):
            for r in c.refs:
                if id(r.cell) not in seen:
                    walk(r.cell)
            if id(c) not in seen:
                seen.add(id(c))
                out.append(c)
        walk(self)
        return out


class Ref:
    """A placement of a cell: mirror (in the x axis) first, then rotation, then the move, as GDS has it."""

    def __init__(self, cell):
        self.cell, self.x, self.y, self.rotation, self.mirror = cell, 0.0, 0.0, 0.0, False

    def apply(self, points):
        return transform(points, self.x, self.y, self.rotation, self.mirror)

    @property
    def ports(self):
        out = {}
        for n, p in self.cell.ports.items():
            (x, y), = self.apply([p.dcenter])
            out[n] = Port(n, x, y, (-p.orientation if self.mirror else p.orientation) + self.rotation, p.width)
        return out

    def dmove(self, d):
        self.x += d[0]
        self.y += d[1]
        return self

    def drotate(self, angle):
        """Rotate about the origin of the cell it is placed in."""
        (self.x, self.y), = transform([(self.x, self.y)], rotation=angle)
        self.rotation = (self.rotation + angle) % 360
        return self

    def dmirror_y(self):
        """Mirror in the x axis (y to -y), as gdsfactory's dmirror_y does."""
        self.rotation, self.mirror, self.y = (-self.rotation) % 360, not self.mirror, -self.y
        return self

    def connect(self, name, other):
        """Place this cell (unmirrored) so that its port `name` meets port `other`, facing it."""
        p = self.cell.ports[name]
        self.mirror, self.rotation = False, (other.orientation + 180 - p.orientation) % 360
        (px, py), = transform([p.dcenter], rotation=self.rotation)
        self.x, self.y = other.dcenter[0] - px, other.dcenter[1] - py
        return self

    def dbbox(self):
        pts = [p for _, p in self.cell.shapes()]
        allp = self.apply(np.vstack(pts))
        return (*allp.min(axis=0), *allp.max(axis=0))


# ---- centre lines: gdsfactory's Euler bend, arcs and Bezier S-bends ----------------------------------------
def rotate(points, angle):
    return transform(points, rotation=angle)


def arc_points(radius, angle):
    """A circular bend from (0, 0), heading east and turning left (gdsfactory.path.arc)."""
    n = max(int(abs(angle) / 360 * radius / POINT_SPACING / 2), math.ceil(abs(angle) / 5.0) + 1, 2)
    t = np.radians(np.linspace(0, angle, n))
    return np.column_stack([radius * np.sin(t), radius * (1 - np.cos(t))])


def euler_points(radius, angle, p=BEND_P):
    """gdsfactory's partial Euler bend (path.euler with use_eff=True), heading east and turning left.

    The curvature rises linearly from zero (a clothoid) over a fraction p/2 of the turn, stays constant in the middle,
    and falls again, so light enters and leaves the bend without a jump in curvature (Section 8.5). It is scaled so
    that it starts and ends where a circular bend of `radius` would: a 90 degree bend fits the same 10 x 10 um corner.
    """
    if p == 0:
        return arc_points(radius, angle)
    from scipy.special import fresnel
    alpha = math.radians(angle)
    sp, rp = math.sqrt(p * alpha), 1 / math.sqrt(p * alpha)
    n = max(int(angle / 360 * radius / POINT_SPACING / 2), math.ceil(angle / 5.0) + 1, 2)
    n_euler = int(round(2 * p / (p + 1) * n))
    s, c = fresnel(np.linspace(0, sp / math.sqrt(2), n_euler) * math.sqrt(2 / math.pi))
    x1, y1 = math.sqrt(math.pi) * c, math.sqrt(math.pi) * s           # the clothoid
    q = np.sinc(p * alpha / (4 * math.pi))
    dx, dy = x1[-1] - sp / 2 * q * math.cos(p * alpha / 4), y1[-1] - sp ** 3 / 8 * q ** 2
    th = np.linspace(p * alpha / 2, alpha / 2, n - n_euler)            # the arc, to half the turn
    x = np.concatenate([x1, rp * np.sin(th[1:]) + dx])
    y = np.concatenate([y1, rp * (1 - np.cos(th[1:])) + dy])
    half = np.column_stack([x, y])
    other = rotate(np.flipud(np.column_stack([x, -y])), angle - 180)  # the second half: the first, turned round
    pts = np.vstack([half[:-1], other - other[0] + half[-1]])
    if abs(angle - 180) < 1e-3:
        reff = pts[-1, 1] / 2
    else:
        reff = pts[-1, 1] - math.tan(math.radians(angle - 90)) * pts[-1, 0]
    return pts * (radius / reff)


def bezier_points(control, n=99):
    """A cubic Bezier curve (gdsfactory's bend_s: control points (0,0), (dx/2,0), (dx/2,dy), (dx,dy))."""
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = (np.array(c, float) for c in control)
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def length_of(points):
    return float(np.sum(np.hypot(*np.diff(points, axis=0).T)))


def offset_curve(points, d, a0, a1):
    """The curve moved sideways by d (to the left of the direction of travel); a0, a1: the end directions (deg)."""
    pts = np.asarray(points, float)
    ang = np.empty(len(pts))
    ang[0], ang[-1] = math.radians(a0), math.radians(a1)
    if len(pts) > 2:
        t = pts[2:] - pts[:-2]
        ang[1:-1] = np.arctan2(t[:, 1], t[:, 0])
    return pts + d * np.column_stack([-np.sin(ang), np.cos(ang)])


def extrude(points, width, a0, a1):
    """A waveguide of `width` along the centre line: one polygon."""
    return np.vstack([offset_curve(points, width / 2, a0, a1), offset_curve(points, -width / 2, a0, a1)[::-1]])


def path_polygon(points, width):
    """A GDS path (flush ends) as a polygon."""
    pts = np.asarray(points, float)
    d = np.diff(pts, axis=0)
    a = np.degrees(np.arctan2(d[:, 1], d[:, 0]))
    return extrude(pts, width, a[0], a[-1])


# ---- components --------------------------------------------------------------------------------------------
_cells = {}


def cached(name, make):
    """One cell per name, as gdsfactory's @gf.cell keeps one component per set of arguments."""
    if name not in _cells:
        _cells[name] = make(name)
    return _cells[name]


def fmt(v):
    return f"{round(v, 6):g}".replace(".", "p").replace("-", "m")


def waveguide(name, points, a0, a1):
    """A strip waveguide along a centre line, with its DevRec cladding (ubcpdk's strip) and ports o1, o2."""
    c = Cell(name)
    c.add_polygon(extrude(points, WG_WIDTH, a0, a1), LAYER_SI)
    c.add_polygon(extrude(points, WG_WIDTH + 2 * DEVREC_MARGIN, a0, a1), LAYER_DEVREC)
    c.add_port("o1", Port("o1", *points[0], a0 + 180))
    c.add_port("o2", Port("o2", *points[-1], a1))
    c.info["length"] = length_of(points)
    return c


def straight(length):
    """gf.c.straight: from (0, 0) east to (length, 0)."""
    return cached(f"straight_L{fmt(length)}", lambda n: waveguide(n, np.array([[0, 0], [length, 0]]), 0, 0))


def bend_euler(angle=90, radius=BEND_RADIUS, p=BEND_P):
    """gf.c.bend_euler: from (0, 0) heading east, turning left by `angle` (radius is its effective radius)."""
    def make(n):
        c = waveguide(n, euler_points(radius, angle, p), 0, angle)
        c.info["dy"] = radius
        return c
    return cached(f"bend_euler_A{fmt(angle)}_R{fmt(radius)}_P{fmt(p)}", make)


def bend_s(dx, dy):
    """gf.c.bend_s: a Bezier S-bend from (0, 0) to (dx, dy), level at both ends."""
    return cached(f"bend_s_{fmt(dx)}_{fmt(dy)}",
                  lambda n: waveguide(n, bezier_points(((0, 0), (dx / 2, 0), (dx / 2, dy), (dx, dy))), 0, 0))


def flatten(cell):
    """Every shape of a cell and the cells under it, copied into the cell itself (gdsfactory's flatten)."""
    flat = Cell(cell.name)
    for lay, pts in cell.shapes():
        flat.add_polygon(pts, lay)
    for lay, t, x, y in cell.all_texts():
        flat.add_label(t, (x, y), lay)
    flat.ports, flat.info = dict(cell.ports), dict(cell.info)
    return flat


def merged(polys):
    """The union of polygons (shapely), as a list of shapely polygons."""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    u = unary_union([Polygon(p).buffer(0) for p in polys])
    return list(getattr(u, "geoms", [u]))


def without_holes(poly):
    """A shapely polygon with holes cut into polygons without (GDS polygons have none): split across each hole."""
    from shapely.geometry import LineString
    from shapely.ops import split
    if not poly.interiors:
        return [np.array(poly.exterior.coords)[:-1]]
    x = poly.interiors[0].centroid.x
    y0, y1 = poly.bounds[1] - 1, poly.bounds[3] + 1
    out = []
    for piece in split(poly, LineString([(x, y0), (x, y1)])).geoms:
        out.extend(without_holes(piece))
    return out


# =========================================================================================================
# The lab: the same functions as lab07_layout.py, on the kit
# =========================================================================================================
def um(route):
    """Length of a route in um (here a route is a list of the waveguide cells placed for it)."""
    return sum(r.cell.info["length"] for r in route)


def siepic(component):
    """One flat SiEPIC component: its silicon, one DevRec polygon and a PinRec pin at every port.

    SiEPIC-Tools (and openEBL's verification) trace a circuit from pin to pin. The routed straights and bends, and
    the parts inside the rings and spirals, would carry no pins, so without this the netlist would be empty.
    """
    c = flatten(component)
    devrec = merged([p for lay, p in c.polygons if lay == LAYER_DEVREC])
    c.polygons = [(lay, p) for lay, p in c.polygons if lay != LAYER_DEVREC]
    if len(devrec) > 1 or sum(len(d.exterior.coords) for d in devrec) > 4000:
        x0, y0, x1, y1 = (min(d.bounds[0] for d in devrec), min(d.bounds[1] for d in devrec),
                          max(d.bounds[2] for d in devrec), max(d.bounds[3] for d in devrec))
        devrec = [np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])]   # one DevRec polygon: the bounding box
    else:
        devrec = [q for d in devrec for q in without_holes(d)]
    for d in devrec:
        c.add_polygon(d, LAYER_DEVREC)
    for i, p in enumerate(c.ports.values()):         # a 20 nm path across the port, pointing out, as SiEPIC draws it
        (x, y), a = p.dcenter, math.radians(p.orientation)
        dx, dy = 0.01 * math.cos(a), 0.01 * math.sin(a)
        c.add_path([(x - dx, y - dy), (x + dx, y + dy)], p.width, LAYER_PINREC)
        c.add_label(f"opt{i + 1}", (x, y), LAYER_PINREC)
    return c


def pdk_cell(name):
    """A fixed cell of the EBeam PDK, as in its GDS file, with ports where its PinRec pins are."""
    def make(_):
        cells = read_gds(DATA / f"{name}.gds")
        c = cells[name]
        labels = [(t, x, y) for lay, t, x, y in c.texts if lay == LAYER_PINREC]
        for k, (lay, pts, w) in enumerate(p for p in c.paths if p[0] == LAYER_PINREC and len(p[1]) == 2):
            (x0, y0), (x1, y1) = pts                 # a pin: a short path from inside the cell to outside
            x, y = (x0 + x1) / 2, (y0 + y1) / 2
            near = [t for t, tx, ty in labels if abs(tx - x) < 0.02 and abs(ty - y) < 0.02 and t.startswith("opt")]
            n = "o" + near[0][3:] if near else f"o{k + 1}"   # named by its pin label (opt1 is o1), else in order
            c.add_port(n, Port(n, x, y, math.degrees(math.atan2(y1 - y0, x1 - x0)), w))
        return c
    return cached(name, make)


def straight_pins(length):
    return cached(f"straight_pins_L{fmt(length)}", lambda n: renamed(siepic(straight(length)), n))


def bend_pins(angle=90):
    return cached(f"bend_pins_A{fmt(angle)}_R{fmt(BEND_RADIUS)}", lambda n: renamed(siepic(bend_euler(angle)), n))


def renamed(c, name):
    c.name = name
    return c


# ---------------------------------------------------------------------------------------------------------
# Part B. Two couplers on the fibre-array pitch, and the loopback (Chapters 15 and 17)
# ---------------------------------------------------------------------------------------------------------
def coupler_pair(name):
    """A device cell with two couplers 127 um apart, facing east: input (upper) at (0, 127), output at (0, 0)."""
    c = Cell(name)
    gc_out = c << pdk_cell(GC)
    gc_in = c << pdk_cell(GC)
    gc_in.dmove((0, GC_PITCH))
    c.info["routes"] = []                          # (what, length in um) of every routed waveguide
    return c, gc_in, gc_out


def corners_between(p1, p2):
    """The corners of the shortest Manhattan route from port p1 to port p2 (as gdsfactory's route_single draws them
    for these cases): none if they face each other on a line, two for a U-turn between ports that point the same way.
    """
    (x1, y1), (x2, y2) = p1.dcenter, p2.dcenter
    a1, a2 = round(p1.orientation) % 360, round(p2.orientation) % 360
    d1 = (round(math.cos(math.radians(a1))), round(math.sin(math.radians(a1))))
    if (a1 - a2) % 360 == 180 and abs((x2 - x1) * d1[1] - (y2 - y1) * d1[0]) < 1e-6:
        return []                                  # facing each other, in line
    if a1 == a2:                                   # a U-turn: out past both, across, and back
        if d1[1] == 0:
            x = (max(x1, x2) if d1[0] > 0 else min(x1, x2)) + d1[0] * BEND_RADIUS
            return [(x, y1), (x, y2)]
        y = (max(y1, y2) if d1[1] > 0 else min(y1, y2)) + d1[1] * BEND_RADIUS
        return [(x1, y), (x2, y)]
    if (a1 - a2) % 180 == 90:                      # an L: one corner where the two lines cross
        return [(x2, y1)] if d1[1] == 0 else [(x1, y2)]
    xm, ym = (x1 + x2) / 2, (y1 + y2) / 2          # facing each other, offset: an S through the middle
    return [(xm, y1), (xm, y2)] if d1[1] == 0 else [(x1, ym), (x2, ym)]


def route_single(c, p1, p2, waypoints=None):
    """A Manhattan route from port p1 to port p2 through `waypoints` (or the shortest corners): a straight along each
    leg and a 10 um Euler bend at each corner. Returns the placed straights and bends."""
    pts = [np.array(p1.dcenter)] + [np.array(w, float) for w in (waypoints or corners_between(p1, p2))] \
        + [np.array(p2.dcenter)]
    pieces, start = [], pts[0]
    for k in range(1, len(pts)):
        d = pts[k] - pts[k - 1]
        leg = np.hypot(*d)
        u = d / leg
        end = pts[k] - (u * BEND_RADIUS if k < len(pts) - 1 else 0)  # stop where the next bend begins
        run = float(np.hypot(*(end - start)))
        if run > 1e-6:
            s = c << straight_pins(round(run, 6))
            s.rotation, s.x, s.y = math.degrees(math.atan2(u[1], u[0])) % 360, *start
            pieces.append(s)
        if k < len(pts) - 1:                          # the bend at corner k
            v = (pts[k + 1] - pts[k]) / np.hypot(*(pts[k + 1] - pts[k]))
            left = u[0] * v[1] - u[1] * v[0] > 0
            b = c << bend_pins()
            b.mirror, b.rotation = not left, math.degrees(math.atan2(u[1], u[0])) % 360
            b.x, b.y = end
            pieces.append(b)
            start = pts[k] + v * BEND_RADIUS
    return pieces


def route(c, p1, p2, what, **kw):
    r = route_single(c, p1, p2, **kw)
    c.info["routes"] = c.info["routes"] + [(what, um(r))]
    return r


def loopback(name="loopback"):
    """Two couplers joined by the shortest waveguide: the coupler reference for every other device."""
    c, gc_in, gc_out = coupler_pair(name)
    route(c, gc_in.ports["o1"], gc_out.ports["o1"], "coupler to coupler")
    return c


# ---------------------------------------------------------------------------------------------------------
# Part C. An unbalanced Mach-Zehnder interferometer (Chapter 11)
# ---------------------------------------------------------------------------------------------------------
def mzi(name="mzi", dl=MZI_DL, arm=50.0):
    """Two Y-branches; the long arm dips down by `depth` so that it is dl longer than the straight arm."""
    c, gc_in, gc_out = coupler_pair(name)
    y1 = c << pdk_cell("ebeam_y_1550")
    p = y1.ports["o1"].dcenter
    y1.dmove((10.0 - p[0], GC_PITCH - p[1]))       # splitter input 10 um east of the input coupler
    y2 = c << pdk_cell("ebeam_y_1550")
    y2.drotate(180)                                 # combiner faces back: its o3 (upper) and o2 (lower) face west
    a, b = y1.ports["o2"].dcenter, y2.ports["o3"].dcenter
    y2.dmove((a[0] + arm - b[0], a[1] - b[1]))      # straight arm of length `arm`
    bend = bend_euler()
    extra = 4 * (2 * bend.info["dy"] - bend.info["length"])   # four Euler bends are shorter than their corners
    depth = (dl + extra) / 2                         # the dip adds 2 x depth, less what the bends save
    route(c, gc_in.ports["o1"], y1.ports["o1"], "input")
    route(c, y1.ports["o2"], y2.ports["o3"], "short arm")
    s, e = y1.ports["o3"].dcenter, y2.ports["o2"].dcenter
    r = bend.info["dy"]
    route(c, y1.ports["o3"], y2.ports["o2"], "long arm",
          waypoints=[(s[0] + r, s[1]), (s[0] + r, s[1] - depth), (e[0] - r, e[1] - depth), (e[0] - r, e[1])])
    route(c, y2.ports["o1"], gc_out.ports["o1"], "output")
    arms = dict(c.info["routes"])
    c.info["dL"] = arms["long arm"] - arms["short arm"]
    return c


# ---------------------------------------------------------------------------------------------------------
# Part D. All-pass rings with three gaps (Chapter 12)
# ---------------------------------------------------------------------------------------------------------
def ring_single(gap=0.2, radius=RING_R, length_x=0.0):
    """ubcpdk's ring_single with circular bends and no vertical straights: a straight bus from (-radius - length_x, 0)
    to (radius, 0), and above it, `gap` from it, a racetrack of two half circles joined by straights of length_x
    (a circle when length_x = 0). Ports o1 (west) and o2 (east) at the ends of the bus."""
    def make(n):
        c = Cell(n)
        x0, x1 = -radius - length_x, radius
        c.add_polygon([(x0, -WG_WIDTH / 2), (x1, -WG_WIDTH / 2), (x1, WG_WIDTH / 2), (x0, WG_WIDTH / 2)], LAYER_SI)
        c.add_polygon([(x0, -WG_WIDTH / 2 - DEVREC_MARGIN), (x1, -WG_WIDTH / 2 - DEVREC_MARGIN),
                       (x1, WG_WIDTH / 2 + DEVREC_MARGIN), (x0, WG_WIDTH / 2 + DEVREC_MARGIN)], LAYER_DEVREC)
        yc = WG_WIDTH + gap + radius                 # height of the centres of the ring's two half circles
        half = arc_points(radius, 180) / radius      # a unit half circle from (0, 0) via (1, 1) to (0, 2)
        for width, layer in ((WG_WIDTH, LAYER_SI), (WG_WIDTH + 2 * DEVREC_MARGIN, LAYER_DEVREC)):
            ro, ri = radius + width / 2, radius - width / 2          # outer and inner edge
            outer, inner = half * ro + [0, yc - ro], half * ri + [0, yc - ri]
            c.add_polygon(np.vstack([outer, inner[::-1]]), layer)   # the right half, centred on x = 0
            c.add_polygon(np.vstack([inner, outer[::-1]]) * [-1, 1] - [length_x, 0], layer)   # the left, at -length_x
            if length_x > 0:                         # the straights that join them, below and above
                for y in (yc - radius, yc + radius):
                    c.add_polygon([(-length_x, y - width / 2), (0, y - width / 2), (0, y + width / 2),
                                   (-length_x, y + width / 2)], layer)
        c.add_port("o1", Port("o1", x0, 0, 180))
        c.add_port("o2", Port("o2", x1, 0, 0))
        return c
    return cached(f"ring_single_G{fmt(gap)}_R{fmt(radius)}_L{fmt(length_x)}", make)


def ring_cell(gap=0.2, radius=RING_R):
    """ubcpdk's ring_single as a circle (no straight sections), as one SiEPIC component."""
    return cached(f"ring_cell_G{fmt(gap)}_R{fmt(radius)}",
                  lambda n: renamed(siepic(ring_single(gap=gap, radius=radius, length_x=0.0)), n))


def ring(name, gap, radius=RING_R):
    """A point-coupled circular ring below a straight bus between the two couplers."""
    c, gc_in, gc_out = coupler_pair(name)
    rg = c << ring_cell(gap=gap, radius=radius)
    rg.dmirror_y()                                  # ring below the bus, away from the next device up
    p = rg.ports["o1"].dcenter
    rg.dmove((25.0 - p[0], GC_PITCH - p[1]))
    route(c, gc_in.ports["o1"], rg.ports["o1"], "input")
    route(c, rg.ports["o2"], gc_out.ports["o1"], "output")
    c.info["routes"] = c.info["routes"] + [("bus", rg.ports["o2"].dcenter[0] - rg.ports["o1"].dcenter[0])]
    c.info["gap"], c.info["ring_length"] = gap, 2 * math.pi * radius
    return c


# ---------------------------------------------------------------------------------------------------------
# Part E. Cutback spirals (Chapter 7)
# ---------------------------------------------------------------------------------------------------------
def spiral_racetrack(straight_length=20.0, spacings=(2.0,) * 6, min_radius=BEND_RADIUS):
    """gdsfactory's racetrack spiral: an S-bend in the middle, and from each of its ends, turn after turn, a 180 degree
    Euler bend and a straight, each bend `spacing` wider than the last, so the two halves wind round each other."""
    def make(n):
        c = Cell(n)
        s = c << bend_s(straight_length, -min_radius * 2 + spacings[0])
        c.info["length"] = s.cell.info["length"]
        ends = []
        for port in (s.ports["o1"], s.ports["o2"]):
            for i in range(len(spacings)):
                b = (c << bend_euler(180, min_radius + sum(spacings[:i]))).connect("o1", port)
                st = (c << straight(straight_length)).connect("o1", b.ports["o2"])
                port = st.ports["o2"]
                c.info["length"] += b.cell.info["length"] + st.cell.info["length"]
            ends.append(port)
        c.add_port("o1", ends[0])
        c.add_port("o2", ends[1])
        return c
    return cached(f"spiral_racetrack_S{fmt(straight_length)}_N{len(spacings)}_P{fmt(spacings[0])}", make)


def spiral_cell(loops=6, straight_len=20.0):
    """A racetrack spiral with straight leads out to its bounding box, as one SiEPIC component."""
    def make(n):
        c = Cell(n)
        s = c << spiral_racetrack(straight_length=straight_len, spacings=(SPIRAL_PITCH,) * loops)
        bb = np.round(np.array(s.dbbox()) / DBU) * DBU    # on the 1 nm grid, as gdsfactory has it: the leads end there
        lead_in = (c << straight(s.ports["o1"].dcenter[0] - bb[0])).connect("o2", s.ports["o1"])
        lead_out = (c << straight(bb[2] - s.ports["o2"].dcenter[0])).connect("o1", s.ports["o2"])
        c.add_port("o1", lead_in.ports["o1"])
        c.add_port("o2", lead_out.ports["o2"])
        c.info["length"] = s.cell.info["length"] + lead_in.cell.info["length"] + lead_out.cell.info["length"]
        return renamed(siepic(c), n)
    return cached(f"spiral_cell_L{loops}_S{fmt(straight_len)}", make)


def spiral(name, loops, straight_len):
    """A racetrack spiral, in and back out, between the two couplers."""
    c, gc_in, gc_out = coupler_pair(name)
    sp = c << spiral_cell(loops=loops, straight_len=straight_len)
    p = sp.ports["o1"].dcenter
    sp.dmove((5.0 - p[0], GC_PITCH - p[1]))         # its input 5 um east of the coupler
    route(c, gc_in.ports["o1"], sp.ports["o1"], "input")
    route(c, sp.ports["o2"], gc_out.ports["o1"], "output")
    c.info["routes"] = c.info["routes"] + [("spiral", sp.cell.info["length"])]
    return c


def build_devices(ring_gaps=RING_GAPS, dl=MZI_DL, suffix=""):
    """Every device, keyed by its name in COLUMNS; `suffix` keeps cell names unique if you build two chips."""
    devs = {"loopback": loopback("loopback" + suffix), "mzi": mzi("mzi" + suffix, dl=dl)}
    for key, g in zip(("ring200", "ring250", "ring300"), ring_gaps):
        devs[key] = ring(key + suffix, g)
    for key, (n, s) in SPIRALS.items():
        devs[key] = spiral(key + suffix, n, s)
    return devs


# ---------------------------------------------------------------------------------------------------------
# Part F. The floorplan, the labels and the GDS file
# ---------------------------------------------------------------------------------------------------------
def label_text(name, user=USER):
    """opt_in_<polarisation>_<wavelength>_<type>_<deviceID>_<params>, as SiEPIC-Tools reads it."""
    return f"opt_in_TE_1550_device_{user}_{name}"


def build_chip(top_name=TOP_NAME, ring_gaps=RING_GAPS, dl=MZI_DL, move_label=None, move_device=None, suffix=""):
    """The whole chip. move_label = (name, dx, dy) and move_device = (name, dx, dy) break it on purpose (Lab 8)."""
    devs = build_devices(ring_gaps, dl, suffix)
    chip = Cell(top_name)
    chip.add_polygon([(0, 0), (FLOORPLAN[0], 0), FLOORPLAN, (0, FLOORPLAN[1])], layer=LAYER_FLOORPLAN)
    placed, x = {}, X_FIRST
    for column in COLUMNS:
        width = 0.0
        for name, y0 in zip(column, Y_PAIRS):
            d = devs[name]
            ref = chip << d
            dx, dy = (move_device[1:] if move_device and move_device[0] == name else (0.0, 0.0))
            ref.dmove((x + dx, y0 + dy))
            in_xy = (x + dx, y0 + dy + GC_PITCH)
            lx, ly = (move_label[1:] if move_label and move_label[0] == name else (0.0, 0.0))
            chip.add_label(label_text(name), position=(in_xy[0] + lx, in_xy[1] + ly), layer=LAYER_TEXT)
            placed[name] = dict(cell=d, ref=ref, gc_in=in_xy, gc_out=(x + dx, y0 + dy), label=label_text(name))
            width = max(width, d.dbbox()[2])
        x = math.ceil(x + width + COLUMN_GAP)        # next column, on a whole micrometre
    return chip, placed


def silicon_bbox(chip):
    """Bounding box of the silicon layer, as the openEBL submission check measures it: (left, bottom, right, top)."""
    return chip.dbbox(LAYER_SI)


def write_gds(chip, path=None):
    path = pathlib.Path(path or f"{chip.name}.gds")
    path.write_bytes(gds_bytes(chip))
    return path


# =========================================================================================================
# GDS files: the reader and the writer of the kit (the GDSII stream format: records of 2-byte length, type, data)
# =========================================================================================================
_REC = dict(HEADER=0x0002, BGNLIB=0x0102, LIBNAME=0x0206, UNITS=0x0305, ENDLIB=0x0400, BGNSTR=0x0502, STRNAME=0x0606,
            ENDSTR=0x0700, BOUNDARY=0x0800, PATH=0x0900, SREF=0x0A00, AREF=0x0B00, TEXT=0x0C00, LAYER=0x0D02,
            DATATYPE=0x0E02, WIDTH=0x0F03, XY=0x1003, ENDEL=0x1100, SNAME=0x1206, COLROW=0x1302, TEXTTYPE=0x1602,
            PRESENTATION=0x1701, STRING=0x1906, STRANS=0x1A01, MAG=0x1B05, ANGLE=0x1C05, PATHTYPE=0x2102,
            BOX=0x2D00, BOXTYPE=0x2E02)


def _real8(x):
    """An IBM excess-64 hexadecimal float, as GDS stores reals."""
    if x == 0:
        return b"\0" * 8
    sign = 0x80 if x < 0 else 0
    x, e = abs(x), 64
    while x >= 1:
        x, e = x / 16, e + 1
    while x < 1 / 16:
        x, e = x * 16, e - 1
    m = int(round(x * 2 ** 56))
    if m >= 2 ** 56:
        m, e = m >> 4, e + 1
    return bytes([sign | e]) + m.to_bytes(7, "big")


def _from_real8(b):
    e = (b[0] & 0x7F) - 64
    m = int.from_bytes(b[1:8], "big") / 2 ** 56
    return (-1 if b[0] & 0x80 else 1) * m * 16.0 ** e


def gds_bytes(top, libname="LIB"):
    out = bytearray()

    def rec(kind, data=b""):
        out.extend(struct.pack(">HH", 4 + len(data), _REC[kind]) + data)

    def s(text):
        b = text.encode("ascii")
        return b + (b"\0" if len(b) % 2 else b"")

    def xy(pts):
        return struct.pack(f">{2 * len(pts)}i", *np.round(np.asarray(pts, float) / DBU).astype(int).ravel())

    def lay(layer, kind="DATATYPE"):
        rec("LAYER", struct.pack(">h", layer[0]))
        rec(kind, struct.pack(">h", layer[1]))

    stamp = struct.pack(">12h", 2026, 1, 1, 0, 0, 0, 2026, 1, 1, 0, 0, 0)   # a fixed date: the same file each run
    rec("HEADER", struct.pack(">h", 600))
    rec("BGNLIB", stamp)
    rec("LIBNAME", s(libname))
    rec("UNITS", _real8(DBU) + _real8(DBU * 1e-6))
    for c in top.cells():
        rec("BGNSTR", stamp)
        rec("STRNAME", s(c.name))
        for layer, pts in c.polygons:
            if len(pts) > 8190:
                raise ValueError(f"a polygon of {len(pts)} points in {c.name}: GDS takes at most 8190")
            rec("BOUNDARY")
            lay(layer)
            rec("XY", xy([*pts, pts[0]]))             # a GDS polygon repeats its first point at the end
            rec("ENDEL")
        for layer, pts, w in c.paths:
            rec("PATH")
            lay(layer)
            rec("PATHTYPE", struct.pack(">h", 0))
            rec("WIDTH", struct.pack(">i", int(round(w / DBU))))
            rec("XY", xy(pts))
            rec("ENDEL")
        for layer, text, x, y in c.texts:
            rec("TEXT")
            lay(layer, "TEXTTYPE")
            rec("XY", xy([(x, y)]))
            rec("STRING", s(text))
            rec("ENDEL")
        for r in c.refs:
            rec("SREF")
            rec("SNAME", s(r.cell.name))
            if r.mirror or r.rotation:
                rec("STRANS", struct.pack(">H", 0x8000 if r.mirror else 0))
                if r.rotation:
                    rec("ANGLE", _real8(r.rotation))
            rec("XY", xy([(r.x, r.y)]))
            rec("ENDEL")
        rec("ENDSTR")
    rec("ENDLIB")
    return bytes(out)


def read_gds(path):
    """Every cell of a GDS file, by name (polygons, paths, texts and placements; boxes become polygons)."""
    data = pathlib.Path(path).read_bytes()
    codes = {v: k for k, v in _REC.items()}
    cells, pending, cur, el, unit = {}, [], None, None, 0.001
    i = 0
    while i < len(data):
        n, code = struct.unpack(">HH", data[i:i + 4])
        body = data[i + 4:i + n]
        i += n
        kind = codes.get(code)
        if kind == "UNITS":
            unit = _from_real8(body[8:16]) * 1e6        # metres per database unit, in um
        elif kind == "STRNAME":
            cur = Cell(body.rstrip(b"\0").decode("ascii"))
            cells[cur.name] = cur
        elif kind in ("BOUNDARY", "BOX", "PATH", "TEXT", "SREF", "AREF"):
            el = dict(kind=kind, width=0.0, mirror=False, angle=0.0, mag=1.0)
        elif kind in ("LAYER", "DATATYPE", "TEXTTYPE", "BOXTYPE", "PATHTYPE") and el is not None:
            el[kind] = struct.unpack(">h", body[:2])[0]
        elif kind == "WIDTH" and el is not None:
            el["width"] = abs(struct.unpack(">i", body)[0]) * unit
        elif kind == "XY" and el is not None:
            el["xy"] = np.array(struct.unpack(f">{len(body) // 4}i", body), float).reshape(-1, 2) * unit
        elif kind == "STRING" and el is not None:
            el["string"] = body.rstrip(b"\0").decode("ascii", "replace")
        elif kind == "SNAME" and el is not None:
            el["sname"] = body.rstrip(b"\0").decode("ascii")
        elif kind == "STRANS" and el is not None:
            el["mirror"] = bool(struct.unpack(">H", body)[0] & 0x8000)
        elif kind == "ANGLE" and el is not None:
            el["angle"] = _from_real8(body)
        elif kind == "MAG" and el is not None:
            el["mag"] = _from_real8(body)
        elif kind == "COLROW" and el is not None:
            el["colrow"] = struct.unpack(">hh", body)
        elif kind == "ENDEL" and el is not None:
            k = el["kind"]
            if k in ("BOUNDARY", "BOX"):
                cur.add_polygon(el["xy"][:-1], (el["LAYER"], el.get("DATATYPE", el.get("BOXTYPE", 0))))
            elif k == "PATH":
                cur.add_path(el["xy"], el["width"], (el["LAYER"], el.get("DATATYPE", 0)))
            elif k == "TEXT":
                cur.add_label(el.get("string", ""), el["xy"][0], (el["LAYER"], el.get("TEXTTYPE", 0)))
            elif k == "SREF":
                pending.append((cur, el["sname"], el["xy"][0], el["angle"], el["mirror"]))
            elif k == "AREF":                         # an array: one placement per element
                cols, rows = el["colrow"]
                o, pc, pr = el["xy"]
                for a in range(cols):
                    for b in range(rows):
                        pending.append((cur, el["sname"], o + (pc - o) * a / cols + (pr - o) * b / rows,
                                        el["angle"], el["mirror"]))
            el = None
    for parent, name, (x, y), angle, mirror in pending:
        r = parent << cells[name]
        r.x, r.y, r.rotation, r.mirror = float(x), float(y), angle % 360, mirror
    return cells


# =========================================================================================================
def main(plot=True):
    print("Lab 7: lay out your first chip (the playground's layout kit, with the SiEPIC EBeam PDK's cells)\n")
    chip, placed = build_chip()

    # ---- Part A
    print("A. The openEBL rules this layout follows")
    print(f"   design area {FLOORPLAN[0]:.0f} x {FLOORPLAN[1]:.0f} um on layer {LAYER_FLOORPLAN[0]}/{LAYER_FLOORPLAN[1]};"
          f" silicon on {LAYER_SI[0]}/{LAYER_SI[1]}, labels on {LAYER_TEXT[0]}/{LAYER_TEXT[1]}")
    print(f"   grating coupler '{GC}', unrotated, on a {GC_PITCH:.0f} um pitch; top cell '{chip.name}'")
    print(f"   label format: {label_text('<name>')}\n")

    # ---- Part B
    lb = placed["loopback"]["cell"]
    print("B. Couplers and the loopback")
    print(f"   input coupler 127 um above the output one; loopback waveguide {lb.info['routes'][0][1]:.1f} um\n")

    # ---- Part C
    m = placed["mzi"]["cell"]
    arms = dict(m.info["routes"])
    fsr = 1e3 * LAM ** 2 / (NG * m.info["dL"])
    print("C. The unbalanced MZI")
    print(f"   short arm {arms['short arm']:.3f} um, long arm {arms['long arm']:.3f} um: dL = {m.info['dL']:.3f} um"
          f" (target {MZI_DL:.0f})")
    print(f"   FSR = lam^2 / (n_g dL) = {LAM ** 2:.4f} / ({NG} x {m.info['dL'] * 1e-3:.4f} mm) = {fsr:.2f} nm"
          "   (Chapter 11: 5.75 nm for 100 um)\n")

    # ---- Part D
    print("D. Rings (R = 10 um, point-coupled)")
    for k in ("ring200", "ring250", "ring300"):
        d = placed[k]["cell"]
        print(f"   {k}: gap {1e3 * d.info['gap']:.0f} nm, circumference {d.info['ring_length']:.2f} um,"
              f" FSR {1e3 * LAM ** 2 / (NG * d.info['ring_length']):.2f} nm   (Table 12.1; Chapter 12: 9.1 nm)")
    print()

    # ---- Part E
    print("E. Waveguide length per device (routes + spirals; fixed PDK cells not counted)")
    for name, p in placed.items():
        tot = sum(l for _, l in p["cell"].info["routes"])
        p["length"] = tot
        print(f"   {name:<9} {tot:8.1f} um   " + ", ".join(f"{w} {l:.1f}" for w, l in p["cell"].info["routes"]))
    cut = sorted(placed[k]["length"] for k in ("loopback", "spiral1", "spiral2", "spiral3"))
    print(f"   cutback set: {', '.join(f'{1e-3 * l:.2f}' for l in cut)} mm; at 2 dB/cm the longest adds"
          f" {0.2 * 1e-3 * (cut[-1] - cut[0]):.2f} dB over the loopback\n")

    # ---- Part F
    left, bottom, right, top = silicon_bbox(chip)
    fits = left >= 0 and bottom >= 0 and right <= FLOORPLAN[0] and top <= FLOORPLAN[1]
    print("F. Floorplan, labels and the GDS")
    print(f"   {len(placed)} devices, {2 * len(placed)} grating couplers in {len(COLUMNS)} columns")
    print(f"   silicon footprint x {left:.1f} .. {right:.1f}, y {bottom:.1f} .. {top:.1f} um"
          f" ({right - left:.1f} x {top - bottom:.1f} um)")
    print(f"   fits the {FLOORPLAN[0]:.0f} x {FLOORPLAN[1]:.0f} um floorplan: {'yes' if fits else 'NO'}"
          f" (margins {left:.1f}, {FLOORPLAN[0] - right:.1f}, {bottom:.1f}, {FLOORPLAN[1] - top:.1f} um)")
    print("   labels (at the input coupler of each device):")
    for name, p in placed.items():
        print(f"     {p['label']:<40} at ({p['gc_in'][0]:.0f}, {p['gc_in'][1]:.0f})")
    path = write_gds(chip)
    print(f"   wrote {path.name}, top cell {chip.name}")

    if plot:
        draw(path, placed)


def draw(gds_path, placed):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
    from matplotlib.patches import Rectangle

    cells = read_gds(gds_path)                       # drawn from the file, as KLayout would read it
    top = cells[TOP_NAME] if TOP_NAME in cells else list(cells.values())[-1]
    colours = {"loopback": "tab:grey", "mzi": "tab:purple", "ring": "tab:blue", "spiral": "tab:green"}
    fig = plt.figure(figsize=(11.5, 5.5))
    ax = fig.add_axes([0.05, 0.08, 0.60, 0.86])
    axm = fig.add_axes([0.70, 0.56, 0.28, 0.38])
    axr = fig.add_axes([0.70, 0.08, 0.28, 0.38])

    gc_polys, dev_polys = [], {}
    for inst in top.refs:
        kind = next(k for k in colours if inst.cell.name.startswith(k))
        for sub in inst.cell.refs:
            polys = [inst.apply(sub.apply(p)) for _, p in sub.cell.shapes(LAYER_SI)]
            (gc_polys if sub.cell.name == GC else dev_polys.setdefault(kind, [])).extend(polys)
    for a in (ax, axm, axr):
        a.add_collection(PolyCollection(gc_polys, facecolor="0.55", edgecolor="none"))
        for kind, polys in dev_polys.items():
            a.add_collection(PolyCollection(polys, facecolor=colours[kind], edgecolor=colours[kind], linewidth=0.4))
        a.set_aspect("equal")
    ax.add_patch(Rectangle((0, 0), *FLOORPLAN, fill=False, ec="k", lw=1.2, ls="--"))
    for name, p in placed.items():
        x, y = p["gc_in"]
        ax.plot([x], [y], marker="o", ms=4, color="tab:red")
        ax.text(x + 4, y + 6, name, fontsize=7.5, color="tab:red")
    x0, y0 = placed["loopback"]["gc_out"]
    ax.annotate("", xy=(x0 - 22, y0), xytext=(x0 - 22, y0 + GC_PITCH),
                arrowprops=dict(arrowstyle="<->", color="k", lw=0.8))
    ax.text(x0 - 20, y0 + GC_PITCH / 2, "127 µm", fontsize=8, rotation=90, va="center")
    ax.set(xlim=(-10, FLOORPLAN[0] + 10), ylim=(-10, FLOORPLAN[1] + 10), xlabel="x (µm)", ylabel="y (µm)",
           title=f"(a) {top.name}: {FLOORPLAN[0]:.0f} × {FLOORPLAN[1]:.0f} µm, {len(placed)} devices")
    ax.text(FLOORPLAN[0] / 2, FLOORPLAN[1] / 2, "design area (floorplan, layer 99/0)", fontsize=8, ha="center",
            va="center", color="0.4")
    ax.plot([], [], "o", color="tab:red", ms=4, label="opt_in label (input coupler)")
    ax.legend(fontsize=8, loc="lower right", framealpha=0.9)

    # (b) the MZI and (c) a ring's coupler
    mx, my = placed["mzi"]["gc_out"]
    axm.set(xlim=(mx - 45, mx + 130), ylim=(my + 50, my + 145), xlabel="x (µm)",
            title=f"(b) MZI, ΔL = {placed['mzi']['cell'].info['dL']:.1f} µm")
    rx, ry = placed["ring200"]["gc_in"]
    cx = rx + 25.0 + RING_R                          # the bus reaches the coupler 25 + R um east of the input port
    axr.set(xlim=(cx - 3, cx + 3), ylim=(ry - 2.2, ry + 0.8), xlabel="x (µm)",
            title="(c) ring coupler, 200 nm gap")
    axr.annotate("", xy=(cx, ry - 0.25), xytext=(cx, ry - 0.45), arrowprops=dict(arrowstyle="<->", color="k", lw=0.8,
                 shrinkA=0, shrinkB=0))
    axr.text(cx + 0.15, ry - 0.36, "200 nm gap", fontsize=8, va="center")
    axr.text(cx - 2.8, ry, "bus, 500 nm", fontsize=8, color="w", va="center")
    axr.text(cx - 2.8, ry - 1.9, f"ring, R = {RING_R:.0f} µm", fontsize=8, va="center")
    fig.savefig("lab07_layout_playground.png", dpi=150)
    print("Saved the figure as lab07_layout_playground.png")


if __name__ == "__main__":
    main(plot="--no-plot" not in sys.argv)
