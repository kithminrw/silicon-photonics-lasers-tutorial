# SPDX-License-Identifier: MIT
# Copyright (c) 2026 the Open-Photonics authors
"""Lab 8 in the Photonics Playground: check your first chip before you submit it, in your browser (Chapter 33).

This is lab08_checks.py without KLayout, which has no browser build. It reads the GDS file with the reader of
lab07_layout_playground.py (beside it) and does KLayout's region work with shapely: merging shapes, the extent, what
lies outside the floorplan, overlaps, and the width and space checks of the openEBL DRC deck, done as KLayout does
them, on pairs of edges (closer than the limit, facing each other across the silicon or across the gap, and less
than 80 degrees apart). The rules, the report and the figure are the lab script's own. KLayout counts a violation per
pair of edges too, but splits and merges edges differently, so a broken chip can show a different number of
violations at the same places.

SiEPIC-Tools' own verification (--siepic) needs KLayout, so it runs only on a computer, with lab08_checks.py.
It needs NumPy, shapely and Matplotlib, which the playground has; on a computer, in the folder of
lab07_layout_playground.py:
    python lab08_checks_playground.py                 # makes the Lab 7 chip and checks it, then a broken copy
    python lab08_checks_playground.py mychip.gds      # checks any GDS file
    python lab08_checks_playground.py --break gap     # breaks the chip on purpose: gap, label, overlap, outside, all
    python lab08_checks_playground.py --no-plot       # numbers only
Lengths are in micrometres. The lab page explains each check and where its rule comes from:
https://www.kithminrw.com/silicon-photonics-lasers-tutorial/labs/lab-08/
"""
import math
import os
import re
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True                      # no __pycache__ beside the scripts
import lab07_layout_playground as lab7              # noqa: E402  (the layout kit: GDS reader and writer, the chip)

# ---------------------------------------------------------------------------------------------------------
# The rules, with their sources (the lab page links each one)
# ---------------------------------------------------------------------------------------------------------
FLOORPLAN = (605.0, 410.0)  # siepic.ca/openebl; run_submission_checks.py: cell_Width 605000, cell_Height 410000
EXTENT_LAYERS = [(1, 0), (4, 0)]                    # run_submission_checks.py: layers whose extent is measured
SI, TEXT, FP, DEVREC = (1, 0), (10, 0), (99, 0), (68, 0)
# Layers of the openEBL passive run (README layer table), plus the two the PDK's couplers carry inside them
ALLOWED_LAYERS = {(1, 0): "Si", (99, 0): "FloorPlan", (10, 0): "Text", (68, 0): "DevRec", (1, 10): "PinRec",
                  (1, 99): "Waveguide", (200, 0): "SEM", (81, 0): "FbrTgt (inside the couplers)",
                  (998, 0): "BlackBox (inside the couplers)"}
MIN_WIDTH, MIN_SPACE, TOL = 0.060, 0.070, 0.002     # SiEPIC_EBeam_DRC.lydrc: width(0.06 - tol), space(0.07 - tol)
ANGLE_LIMIT = 80                                    # ... angle_limit(80)
# DFT.xml of the SiEPIC EBeam PDK
GC_CELLS = ("ebeam_gc_te1550", "ebeam_gc_tm1550", "GC_TE_1550_8degOxide_BB", "GC_TM_1550_8degOxide_BB",
            "GC_TE_1310_8degOxide_BB", "GC_TM_1310_8degOxide_BB")
GC_ORIENTATION = 0          # gc-orientation: the couplers are never rotated
GC_PITCH = 127.0            # gc-pitch
GC_ARRAY_ANGLE = 90         # gc-array-orientation: the couplers of a circuit form a vertical column
GC_ABOVE, GC_BELOW = 1, 2   # detectors-above-laser, detectors-below-laser
GC_MIN_SPACING = 60.0       # minimum-gc-spacing
LABEL_MAX_DISTANCE = 10.0   # opt_in max-distance-to-grating-coupler
LASERS = {("TE", 1550), ("TM", 1550), ("TE", 1310), ("TM", 1310)}   # tunable-laser entries
LABEL_RE = re.compile(r"^opt_in_(?P<pol>[A-Z]+)_(?P<wl>\d+)_(?P<type>[A-Za-z0-9]+)_(?P<id>[A-Za-z0-9]+)_(?P<name>\S+)$")

DEFAULT_GDS = "EBeam_YourName_firstchip.gds"
BREAKS = {  # what --break does to the Lab 7 chip (keyword arguments of lab07_layout_playground.build_chip)
    "gap": dict(ring_gaps=(0.05, 0.25, 0.30)),                  # ring200's gap shrunk to 50 nm
    "label": dict(move_label=("ring250", 0.0, -15.0)),          # a label 15 um below its coupler
    "overlap": dict(move_device=("spiral2", -60.0, 0.0)),       # spiral2 pushed into the MZI
    "outside": dict(move_device=("spiral3", 40.0, 0.0)),        # spiral3 pushed past the right edge
}
BREAKS["all"] = {**BREAKS["gap"], **BREAKS["label"], **BREAKS["outside"]}


class Report:
    """Collects PASS/FAIL lines and the places that failed (for the figure)."""

    def __init__(self):
        self.results, self.markers = [], []

    def check(self, name, ok, detail, where=(), tag=None):
        self.results.append((name, ok))
        print(f"   [{'PASS' if ok else 'FAIL'}] {name}: {detail}")
        if not ok:
            self.markers.extend((tag or name.strip(), xy) for xy in where)
        return ok


# ---------------------------------------------------------------------------------------------------------
# Reading the layout (KLayout's Layout, Region and recursive shape iterators, redone on the kit and shapely)
# ---------------------------------------------------------------------------------------------------------
def placement(ref):
    """A placement as a 3 x 3 matrix (mirror in x, then rotate, then move)."""
    a = math.radians(ref.rotation)
    c, s = (round(math.cos(a)), round(math.sin(a))) if ref.rotation % 90 == 0 else (math.cos(a), math.sin(a))
    m = -1.0 if ref.mirror else 1.0
    return np.array([[c, -s * m, ref.x], [s, c * m, ref.y], [0, 0, 1]])


def apply(t, pts):
    pts = np.asarray(pts, float).reshape(-1, 2)
    return pts @ t[:2, :2].T + t[:2, 2]


def walk(cell, t=None, skip=()):
    """(cell, matrix) for the cell and every cell under it, as placed in `cell`; cells named in `skip` left out."""
    t = np.eye(3) if t is None else t
    yield cell, t
    for r in cell.refs:
        if r.cell.name not in skip:
            yield from walk(r.cell, t @ placement(r), skip)


def region(cell, layer, skip_cells=(), t=None):
    """Every shape of `layer` under `cell`, flattened and merged (shapely), optionally skipping cells by name."""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    polys = []
    for c, m in walk(cell, t, skip_cells):
        polys += [Polygon(apply(m, p)).buffer(0) for lay, p in c.polygons if lay == layer]
        polys += [Polygon(apply(m, lab7.path_polygon(p, w))).buffer(0) for lay, p, w in c.paths if lay == layer]
    return unary_union(polys)


def pieces(geom):
    return [g for g in getattr(geom, "geoms", [geom]) if not g.is_empty]


def layers_used(top):
    """Every layer with at least one shape (polygon, path or text) under the top cell."""
    used = set()
    for c, _ in walk(top):
        used |= {lay for lay, _ in c.polygons} | {lay for lay, _, _ in c.paths} | {lay for lay, *_ in c.texts}
    return sorted(used)


def is_gc(cell_name):
    return cell_name.startswith(GC_CELLS)


def find_gcs(top):
    """Every grating coupler instance: (device, cell name, x, y, rotation in degrees, mirrored)."""
    out = []

    def go(cell, t, device):
        for r in cell.refs:
            m = t @ placement(r)
            dev = device or r.cell.name
            if is_gc(r.cell.name):
                out.append(dict(device=dev, cell=r.cell.name, x=m[0, 2], y=m[1, 2],
                                angle=math.degrees(math.atan2(m[1, 0], m[0, 0])) % 360,
                                mirror=np.linalg.det(m[:2, :2]) < 0))
            else:
                go(r.cell, m, dev)
    go(top, np.eye(3), None)
    return out


def find_labels(top):
    """Every text on the Text layer that starts with opt_, at its position in the top cell."""
    out = []
    for c, m in walk(top):
        for lay, text, x, y in c.texts:
            if lay == TEXT and text.startswith("opt_"):
                (px, py), = apply(m, [(x, y)])
                out.append(dict(text=text, x=px, y=py))
    return out


def edge_pairs(geom, limit, inside):
    """KLayout's width (inside=True) or space (inside=False) check on a merged region, as pairs of edges.

    Two edges are a violation when they are closer than `limit`, face each other across the silicon (width) or across
    the gap (space), are not neighbours, and run within ANGLE_LIMIT degrees of opposite ways, as the two sides of a
    strip or of a gap do. (Edges a few nanometres apart along a curve run the same way, and are not a violation.)
    Returns [(distance, centre)]. All the edges are tested at once, with shapely's tree and vectorised geometry.
    """
    import shapely
    from shapely.geometry.polygon import orient
    a, b = [], []
    for poly in pieces(geom):
        poly = orient(poly, 1.0)                     # outside to the right of every edge, holes included
        for ring in [poly.exterior, *poly.interiors]:
            p = np.asarray(ring.coords)
            a.append(p[:-1])
            b.append(p[1:])
    if not a:
        return []
    a, b = np.vstack(a), np.vstack(b)
    ok = np.hypot(*(b - a).T) > 0
    a, b = a[ok], b[ok]
    d = (b - a) / np.hypot(*(b - a).T)[:, None]      # unit directions
    n = np.column_stack([d[:, 1], -d[:, 0]])         # outward normals
    lines = shapely.linestrings(np.stack([a, b], axis=1))
    i, j = shapely.STRtree(lines).query(lines, predicate="dwithin", distance=limit)
    keep = i < j
    i, j = i[keep], j[keep]
    near = lambda p, q: np.all(np.abs(p - q) < 1e-9, axis=1)
    neighbours = near(a[i], a[j]) | near(a[i], b[j]) | near(b[i], a[j]) | near(b[i], b[j])
    opposite = np.einsum("ij,ij->i", d[i], d[j]) < -math.cos(math.radians(ANGLE_LIMIT))
    keep = ~neighbours & opposite
    i, j = i[keep], j[keep]
    if not len(i):
        return []
    ends = shapely.get_coordinates(shapely.shortest_line(lines[i], lines[j])).reshape(-1, 2, 2)
    p1, p2 = ends[:, 0], ends[:, 1]
    v = p2 - p1
    dist = np.hypot(*v.T)
    f1, f2 = np.einsum("ij,ij->i", v, n[i]), np.einsum("ij,ij->i", -v, n[j])
    facing = (f1 < -1e-12) & (f2 < -1e-12) if inside else (f1 > 1e-12) & (f2 > 1e-12)
    sel = facing & (dist > 0) & (dist < limit)
    return list(zip(dist[sel], map(tuple, (p1[sel] + p2[sel]) / 2)))


# ---------------------------------------------------------------------------------------------------------
# The checks
# ---------------------------------------------------------------------------------------------------------
def check_layout(path):
    cells = lab7.read_gds(path)
    used_as_child = {r.cell.name for c in cells.values() for r in c.refs}
    tops = [c for n, c in cells.items() if n not in used_as_child]
    top = tops[0]
    rep = Report()
    print(f"Checking {os.path.basename(path)}\n")

    # ---- A. File, top cell, floorplan and layers (run_submission_checks.py, the DRC deck)
    print("A. Top cell, floorplan and layers")
    rep.check("one top cell", len(tops) == 1, ", ".join(c.name for c in tops))
    stem = os.path.splitext(os.path.basename(path))[0]
    rep.check("top cell named after the file (convention)", top.name == stem, f"{top.name} in {stem}.gds")
    from shapely.ops import unary_union
    ext = unary_union([region(top, layer) for layer in EXTENT_LAYERS])
    x0, y0, x1, y1 = ext.bounds
    rep.check("extent of 1/0 and 4/0 within 605 x 410 um", x1 - x0 <= FLOORPLAN[0] and y1 - y0 <= FLOORPLAN[1],
              f"{x1 - x0:.1f} x {y1 - y0:.1f} um")
    fp = region(top, FP)
    fx0, fy0, fx1, fy1 = fp.bounds if not fp.is_empty else (0, 0, 0, 0)
    rep.check("floorplan box on 99/0", not fp.is_empty and abs(fx1 - fx0 - FLOORPLAN[0]) < 1e-3
              and abs(fy1 - fy0 - FLOORPLAN[1]) < 1e-3, f"{fx1 - fx0:.1f} x {fy1 - fy0:.1f} um at"
              f" ({fx0:.1f}, {fy0:.1f})")
    outside = pieces(region(top, SI).difference(fp))
    outside = [p for p in outside if p.area > 1e-9]
    rep.check("all silicon inside the floorplan", not outside,
              "none outside" if not outside else f"{len(outside)} piece(s) outside, x up to"
              f" {max(p.bounds[2] for p in outside):.1f} um",
              [(p.centroid.x, p.centroid.y) for p in outside], "outside the floorplan")
    used = layers_used(top)
    bad = [l for l in used if l not in ALLOWED_LAYERS]
    rep.check("only allowed layers", not bad, "uses " + ", ".join(f"{a}/{b}" for a, b in used)
              + (f"; not allowed: {', '.join(f'{a}/{b}' for a, b in bad)}" if bad else ""))
    gc_names = sorted({n for n in cells if is_gc(n)})
    renamed = sorted(n for n in cells if any(n.startswith(g + "$") for g in GC_CELLS))
    rep.check("black-box couplers keep their PDK names", not renamed and bool(gc_names),
              ", ".join(gc_names) + (f"; renamed: {', '.join(renamed)}" if renamed else ""))
    print()

    # ---- B. Minimum width and space of the silicon (SiEPIC_EBeam_DRC.lydrc), black boxes skipped
    print("B. Minimum width and space of silicon (black-box couplers skipped: the foundry replaces them)")
    si = region(top, SI, skip_cells=gc_names)
    w = edge_pairs(si, MIN_WIDTH - TOL, inside=True)
    s = edge_pairs(si, MIN_SPACE - TOL, inside=False)
    rep.check("width >= 60 nm", not w, f"{len(w)} violation(s)", [c for _, c in w], "width")
    rep.check("space >= 70 nm", not s, f"{len(s)} violation(s)" + (
              ", narrowest " + ", ".join(sorted({f"{d * 1e3:.0f} nm" for d, _ in s})) if s else ""),
              [c for _, c in s], "space < 70 nm")
    gaps = []
    for r in top.refs:                               # the narrowest gap inside each device, for information
        sp = edge_pairs(region(r.cell, SI, skip_cells=gc_names), 0.5, inside=False)
        if sp:
            gaps.append(f"{r.cell.name} {min(d for d, _ in sp) * 1e3:.0f} nm")
    print(f"   narrowest gaps under 500 nm: {', '.join(gaps) or 'none'}")
    print()

    # ---- C. Grating couplers (DFT.xml)
    print("C. Grating couplers (design-for-test rules)")
    gcs = find_gcs(top)
    devices = {}
    for g in gcs:
        devices.setdefault(g["device"], []).append(g)
    rep.check("grating couplers found", bool(gcs), f"{len(gcs)} in {len(devices)} devices")
    wrong = [g for g in gcs if round(g["angle"]) % 360 != GC_ORIENTATION or g["mirror"]]
    rep.check("all couplers unrotated", not wrong, f"{len(wrong)} rotated or mirrored", [(g["x"], g["y"]) for g in wrong],
              "rotated coupler")
    close = [(a, b) for i, a in enumerate(gcs) for b in gcs[i + 1:]
             if math.hypot(a["x"] - b["x"], a["y"] - b["y"]) < GC_MIN_SPACING]
    dmin = min(math.hypot(a["x"] - b["x"], a["y"] - b["y"]) for i, a in enumerate(gcs) for b in gcs[i + 1:])
    rep.check("couplers at least 60 um apart", not close, f"closest pair {dmin:.1f} um apart",
              [(a["x"], a["y"]) for a, b in close], "couplers too close")
    print()

    # ---- D. Labels (DFT.xml and SiEPIC-Tools' label format)
    print("D. opt_in labels")
    labels = find_labels(top)
    rep.check("labels found", bool(labels), f"{len(labels)} on layer 10/0")
    names = [l["text"] for l in labels]
    dup = sorted({n for n in names if names.count(n) > 1})
    rep.check("labels unique", not dup, "all different" if not dup else "repeated: " + ", ".join(dup))
    labelled = {}
    for l in labels:
        m = LABEL_RE.match(l["text"])
        ok = bool(m) and (m["pol"], int(m["wl"])) in LASERS and m["type"] == "device"
        g = min(gcs, key=lambda g: math.hypot(g["x"] - l["x"], g["y"] - l["y"]))
        dist = math.hypot(g["x"] - l["x"], g["y"] - l["y"])
        near = dist <= LABEL_MAX_DISTANCE
        print(f"   {l['text']:<42} ({l['x']:6.1f}, {l['y']:6.1f})  nearest coupler {dist:5.1f} um, in {g['device']}")
        rep.check("  format opt_in_<TE|TM>_<1550|1310>_device_<you>_<name>", ok,
                  f"{m['pol']} {m['wl']} nm, device ID {m['id']}, name {m['name']}" if m else "not parsed")
        rep.check("  on a coupler (<= 10 um)", near, f"{dist:.1f} um from {g['device']}'s coupler",
                  [] if near else [(l["x"], l["y"])], "label off its coupler")
        if near:
            labelled.setdefault(g["device"], []).append((l, g))
            col = devices[g["device"]]
            others = [h for h in col if h is not g]
            steps = [(h["x"] - g["x"], (h["y"] - g["y"]) / GC_PITCH) for h in others]
            ok_col = all(abs(dx) < 1e-3 and abs(k - round(k)) < 1e-5 and -GC_BELOW <= round(k) <= GC_ABOVE
                         and round(k) != 0 for dx, k in steps)
            rep.check("  its circuit's couplers on the fibre array", ok_col, "others at "
                      + ", ".join(f"{k:+.3f} x 127 um" for _, k in steps) + " (allowed: +1, -1, -2)",
                      [(h["x"], h["y"]) for h in others], "coupler off the array")
    missing = [d for d in devices if d not in labelled]
    rep.check("every device has a label", not missing, "all labelled" if not missing else "missing: " + ", ".join(missing),
              [max(((g["x"], g["y"]) for g in devices[d]), key=lambda p: p[1]) for d in missing], "no label")
    print()

    # ---- E. Devices do not overlap (DevRec, as SiEPIC-Tools checks components)
    print("E. Overlaps")
    recs = {r.cell.name: region(r.cell, DEVREC, t=placement(r)) for r in top.refs
            if not r.cell.name.startswith("FloorPlan")}
    hits = []
    for i, a in enumerate(recs):
        for b in list(recs)[i + 1:]:
            ov = recs[a].intersection(recs[b])
            if ov.area > 1e-9:
                hits.append((a, b, (ov.centroid.x, ov.centroid.y)))
    rep.check("devices do not overlap", not hits, f"{len(recs)} devices" + (
              "; overlapping: " + ", ".join(f"{a} and {b}" for a, b, _ in hits) if hits else ""), [h[2] for h in hits],
              "overlap")
    print()
    n_fail = sum(not ok for _, ok in rep.results)
    print(f"Summary: {len(rep.results) - n_fail} checks passed, {n_fail} failed\n")
    return rep, top


# ---------------------------------------------------------------------------------------------------------
def make_chip(breaks=None):
    """Build the Lab 7 chip (broken on purpose if `breaks` is given) and write it; returns the GDS path."""
    if breaks:
        name = f"{lab7.TOP_NAME}_broken"
        chip, _ = lab7.build_chip(top_name=name, suffix="_b", **breaks)
    else:
        chip, _ = lab7.build_chip()
    return str(lab7.write_gds(chip))


def draw(results):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
    from matplotlib.patches import Rectangle

    fig, axes = plt.subplots(1, len(results), figsize=(6 * len(results), 4.6), squeeze=False)
    for ax, (title, path, rep, top) in zip(axes[0], results):
        polys = [q for p in pieces(region(top, SI)) for q in lab7.without_holes(p)]   # a ring keeps its hole
        ax.add_collection(PolyCollection(polys, facecolor="0.55", edgecolor="0.55", linewidth=0.3))
        ax.add_patch(Rectangle((0, 0), *FLOORPLAN, fill=False, ec="k", lw=1.0, ls="--"))
        gcs = find_gcs(top)
        for l in find_labels(top):
            g = min(gcs, key=lambda g: math.hypot(g["x"] - l["x"], g["y"] - l["y"]))
            ok = math.hypot(g["x"] - l["x"], g["y"] - l["y"]) <= LABEL_MAX_DISTANCE
            ax.plot([l["x"]], [l["y"]], "o", ms=5, color="tab:green" if ok else "tab:red", zorder=3)
            if not ok:
                ax.plot([l["x"], g["x"]], [l["y"], g["y"]], color="tab:red", lw=1)
        for g in gcs:
            ax.plot([g["x"]], [g["y"]], marker=">", ms=4, color="tab:blue", zorder=3)
        shown = []
        for name, (x, y) in rep.markers:
            if any(n == name and math.hypot(x - a, y - b) < 20 for n, (a, b) in shown):
                continue                             # one marker per place
            shown.append((name, (x, y)))
            ax.plot([x], [y], marker="o", ms=16, mfc="none", mec="tab:red", mew=1.6, zorder=4)
            dxy = {"no label": (11, 5), "label off its coupler": (11, -12), "space < 70 nm": (11, -15)}.get(name, (9, 7))
            ax.annotate(name.strip(), (x, y), xytext=dxy, textcoords="offset points", fontsize=7.5,
                        color="tab:red")
        n_fail = sum(not ok for _, ok in rep.results)
        ax.set(xlim=(-10, FLOORPLAN[0] + 60), ylim=(-10, FLOORPLAN[1] + 10), aspect="equal", xlabel="x (µm)",
               ylabel="y (µm)",
               title=f"{title}: {len(rep.results) - n_fail} checks passed, {n_fail} failed")
    ax.plot([], [], ">", color="tab:blue", ms=4, label="grating coupler port")
    ax.plot([], [], "o", color="tab:green", ms=5, label="opt_in label on a coupler")
    ax.plot([], [], "o", color="tab:red", ms=5, label="label off its coupler")
    ax.plot([], [], "o", ms=10, mfc="none", mec="tab:red", label="failed check")
    fig.legend(*ax.get_legend_handles_labels(), loc="lower center", ncol=4, fontsize=8, frameon=False)
    fig.tight_layout(rect=(0, 0.06, 1, 1))
    fig.savefig("lab08_checks_playground.png", dpi=150)
    print("Saved the figure as lab08_checks_playground.png")


def main():
    t0 = time.time()
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    breaks = sys.argv[sys.argv.index("--break") + 1] if "--break" in sys.argv else None
    if breaks:
        args = [a for a in args if a != breaks]
    print("Lab 8: pre-flight checks for an openEBL submission (the playground's version: shapely in KLayout's place)\n")
    results = []
    if breaks:
        if breaks not in BREAKS:
            sys.exit(f"--break takes one of {', '.join(BREAKS)}")
        print(f"Breaking the Lab 7 chip on purpose: {breaks} -> {BREAKS[breaks]}")
        path = make_chip(BREAKS[breaks])
        title = f"(b) broken: {breaks}"
    else:
        path = args[0] if args else DEFAULT_GDS
        if not os.path.exists(path):
            print(f"{path} not found: making it with lab07_layout_playground.py")
            path = make_chip()
        title = "(a) the Lab 7 chip"
    rep, top = check_layout(path)
    results.append((title, path, rep, top))
    plot = "--no-plot" not in sys.argv
    if plot and not breaks:                          # the figure shows the chip and the all-broken version
        print("For the figure, the same checks on a broken copy (--break all):\n")
        bpath = make_chip(BREAKS["all"])
        brep, btop = check_layout(bpath)
        results.append(("(b) broken: label, gap, outside", bpath, brep, btop))
    if "--siepic" in sys.argv:
        print("F. SiEPIC-Tools verification needs KLayout: run lab08_checks.py --siepic on a computer\n")
    print(f"Took {time.time() - t0:.0f} s")
    if plot:
        draw(results)


if __name__ == "__main__":
    main()
