"""Export generic laser, SOA, VCSEL and silicon-chip layer stacks to glTF (.glb) for Sections 25.9 and 38.4.

Unlike tools/export_3d.py, nothing here comes from a PDK: there is no open InP PDK with published layouts. Each model
is a short, cropped piece of a device, built from boxes and extruded polygons with the generic, illustrative layer
stacks the chapters already use, so that the 3D views and the 2D figures agree:

  ridge   Fabry-Perot ridge laser of Figure 25.1: the separate-confinement stack of Figure 24.3b (5 x 10 nm wells,
          10 nm barriers, 40 nm SCH layers), a 2 um p-InP ridge 1.80 um tall, etched to 0.35 um above the wells,
          p++ InGaAs cap 0.15 um, SiN passivation, BCB planarisation, Ti/Pt/Au contact with a pad arm on the BCB.
  bh      buried-heterostructure DFB laser: a 1.5 um mesa etched through the wells into the n-InP, regrown with
          semi-insulating Fe:InP, an InGaAsP grating (period 242 nm) above the wells, p-InP overgrowth, contact window.
  hetero  III-V-on-silicon laser of Table 28.1: 500 nm Si strip (0.5 um wide under the gain section, widening to 1.5 um),
          30 nm bonding oxide, 110 nm n-InP contact layer 12 um wide, 3 um mesa (300 nm MQW region, 1.5 um p-InP,
          100 nm p-InGaAs) tapering to a 0.6 um tip, n contacts beside the mesa, proton-implanted mesa edges.
  soa     output end of an angled-waveguide SOA (Figure 29.1): a 2.5 um ridge at 8 degrees to the facet normal, an
          unpumped InP window region 12 um long where the wells stop, and an AR coating on the facet.
  soi     the active SOI process of Figure 38.5 (Chapter 38): PN phase shifter, Ge photodiode, heater, grating
          coupler, W contacts, two metal levels, cladding with a pad opening and a grating window.
  heater  TiN heater over a 500 x 220 nm rib (90 nm slab) of Table 19.1: 2 um wide, 1.7 um above the rib, 2.3 um of
          cladding on a 2 um BOX, deep trenches through cladding and BOX 3 um either side, vias and pads at the ends.
  pn      lateral PN rib phase shifter of Worked Example 20.1: p and n halves (5e17 cm-3), the 69 nm depletion region at
          0 V, p++ and n++ contact strips from 1.2 um, tungsten plugs and two metal-1 electrodes.
  ge      vertical PIN germanium photodiode of Worked Example 22.1: a strip waveguide tapering onto a p-doped silicon pad,
          germanium 3.8 um x 0.5 um and 15 um long with an n++ cap, p++ silicon contacts at the sides, plugs and metal 1.
  qddfb   1.3 um quantum-dot laterally coupled DFB laser on GaAs after Li et al. (2018, open access): 8 InAs dot layers
          under 6 nm InGaAs caps, 33 nm GaAs barriers, Al0.3Ga0.7As claddings, a first-order grating (194 nm) etched
          beside a ridge that stops 280 nm above the dots; the dots themselves are drawn only at the front facet.
  rsoa    reflective SOA, the gain chip of Figure 27.4: the SOA ridge stack on a 200 um bend, square to an HR-coated
          rear facet (two Al2O3/a-Si quarter-wave pairs) and at 7 degrees to the AR-coated front facet.
  gelat   lateral PIN germanium photodiode butt-coupled to a strip (the type of Vivien et al., 2012): p++ and n++
          germanium along its sides, 1 um undoped between them, plugs on the germanium.
  gesic   silicon-contacted germanium fin photodiode (the type of Chen et al., 2016): no metal on the germanium.
  geapd   waveguide SACM avalanche photodiode with lateral multiplication gaps (the type of Martinez et al., 2016).
  vcsel   oxide-aperture VCSEL of Figure 25.7, cut open: 34-pair n-DBR and 20-pair p-DBR (AlGaAs, n = 3.52 / 3.05 at
          850 nm, quarter-wave layers), a one-wavelength cavity with three 8 nm wells, a 30 nm AlAs layer oxidised
          to a 6 um aperture, a 20 um mesa and a ring contact.

Thicknesses are to scale (z up, micrometres); lengths and widths are cropped (a real laser is 250-1000 um long and
a few hundred micrometres wide; its substrate is thinned to about 100 um). Each model is written twice: assembled,
and "exploded", with the layer groups lifted apart. A manifest, _data/stacks3d.json, gives the page its legends.

Run from the repository root (needs numpy, trimesh and shapely only):
    python3 -I tools/export_stacks.py
"""
from __future__ import annotations

import json
import math
import pathlib

import numpy as np
import trimesh
from shapely.geometry import LineString, Polygon, Point, box as sbox
from trimesh.visual.material import PBRMaterial

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "models"

# material: (label, RGBA 0-1, metallic, role shown in the legend's tooltip)
MAT = {
    "pmetal":  ("p contact, Ti/Pt/Au", (0.95, 0.76, 0.33, 1.0), 0.85, "injects holes; ohmic on the p++ InGaAs"),
    "nmetal":  ("n contact, AuGe/Ni/Au", (0.86, 0.70, 0.36, 1.0), 0.85, "injects electrons"),
    "cap":     ("p++ InGaAs contact layer", (0.32, 0.20, 0.18, 1.0), 0.05, "narrow gap and heavy doping: a low-resistance contact"),
    "pinp":    ("p-InP cladding", (0.93, 0.74, 0.64, 1.0), 0.05, "confines the light from above and carries the holes"),
    "estop":   ("InGaAsP etch stop", (0.50, 0.40, 0.26, 1.0), 0.05, "stops the ridge etch at a fixed height"),
    "sch":     ("InGaAsP SCH and barriers", (0.46, 0.38, 0.22, 1.0), 0.05, "guides the light onto the wells and feeds them carriers"),
    "qw":      ("quantum wells", (0.85, 0.12, 0.10, 1.0), 0.05, "the gain: carriers recombine here and amplify the light"),
    "ninp":    ("n-InP buffer and cladding", (0.66, 0.73, 0.86, 1.0), 0.05, "confines the light from below and carries the electrons"),
    "sub":     ("n-InP substrate (cut short)", (0.50, 0.56, 0.68, 1.0), 0.05, "mechanical support, thinned to about 100 µm"),
    "sin":     ("SiN passivation", (0.86, 0.62, 0.25, 0.75), 0.05, "seals the etched surfaces and insulates them"),
    "bcb":     ("BCB planarisation", (0.80, 0.86, 0.80, 0.40), 0.0, "low-permittivity polymer: flat surface, low pad capacitance"),
    "feinp":   ("Fe:InP, semi-insulating", (0.58, 0.58, 0.56, 1.0), 0.05, "regrown beside the mesa: blocks current, buries the wells"),
    "grating": ("InGaAsP grating", (0.36, 0.28, 0.14, 1.0), 0.05, "DFB feedback: a period of 242 nm selects one wavelength"),
    "window":  ("InP window (no wells)", (0.80, 0.80, 0.80, 1.0), 0.05, "unpumped and transparent: the beam spreads before the facet"),
    "ar":      ("AR coating", (0.45, 0.85, 0.92, 0.45), 0.0, "anti-reflection layers on the facet"),
    "implant": ("proton-implanted p-InP", (0.70, 0.58, 0.88, 0.9), 0.05, "made resistive by H⁺ implantation: steers current to the centre"),
    "mqw":     ("MQW region", (0.85, 0.12, 0.10, 1.0), 0.05, "wells and barriers, 300 nm: the gain"),
    "nlayer":  ("n-InP contact layer", (0.66, 0.73, 0.86, 1.0), 0.05, "thin and wide: electrons flow sideways to the mesa"),
    "bond":    ("bonding oxide", (0.55, 0.75, 0.95, 0.5), 0.0, "30 nm of oxide joining the III–V to the silicon"),
    "si":      ("silicon waveguide", (0.47, 0.58, 0.76, 1.0), 0.05, "carries the light outside the gain section"),
    "ox":      ("oxide (BOX and fill)", (0.55, 0.75, 0.95, 0.22), 0.0, "buried oxide and the fill around the waveguide"),
    "sisub":   ("Si substrate (cut short)", (0.62, 0.70, 0.80, 1.0), 0.05, "the silicon wafer"),
    "gaas":    ("n-GaAs substrate (cut short)", (0.88, 0.90, 0.93, 1.0), 0.05, "the GaAs wafer"),
    "dbrh":    ("DBR, high-index AlGaAs", (0.86, 0.88, 0.92, 1.0), 0.05, "quarter-wave layers, n = 3.52: half of each mirror pair"),
    "dbrl":    ("DBR, low-index AlGaAs", (0.30, 0.36, 0.52, 1.0), 0.05, "quarter-wave layers, n = 3.05: the other half"),
    "cav":     ("AlGaAs cavity", (0.72, 0.66, 0.82, 1.0), 0.05, "one wavelength thick; the wells sit at its centre"),
    "alox":    ("aluminium oxide (oxidised AlAs)", (0.99, 0.98, 0.93, 1.0), 0.0, "insulating ring: funnels current and light into the aperture"),
    "alas":    ("AlAs aperture (unoxidised)", (0.35, 0.62, 0.86, 1.0), 0.05, "the 6 µm conducting disc left in the middle"),

    "pdop":    ("p-doped silicon", (0.95, 0.66, 0.62, 1.0), 0.05, "the p side of the junction"),
    "ndop":    ("n-doped silicon", (0.62, 0.74, 0.92, 1.0), 0.05, "the n side of the junction"),
    "pp":      ("p++ silicon", (0.85, 0.36, 0.32, 1.0), 0.05, "heavily doped: a low-resistance path to the contacts"),
    "nn":      ("n++ silicon", (0.30, 0.48, 0.80, 1.0), 0.05, "heavily doped: a low-resistance path to the contacts"),
    "ge":      ("germanium", (0.45, 0.46, 0.50, 1.0), 0.1, "absorbs 1550 nm light: the photodiode"),
    "tin":     ("TiN heater", (0.88, 0.54, 0.23, 1.0), 0.6, "a resistive film 1.9 µm above the waveguide: the thermo-optic phase shifter"),
    "wplug":   ("tungsten contacts and vias", (0.72, 0.74, 0.78, 1.0), 0.8, "vertical plugs from silicon and germanium to the metal levels"),
    "metal1":  ("metal 1", (0.93, 0.74, 0.36, 1.0), 0.85, "first interconnect level"),
    "metal2":  ("metal 2 (pads)", (0.98, 0.82, 0.42, 1.0), 0.85, "second interconnect level, opened as bond pads"),
    "clad":    ("oxide cladding", (0.55, 0.75, 0.95, 0.10), 0.0, "the deposited dielectrics, opened over the pad and the grating coupler"),
    "tin18":   ("TiN heater", (0.88, 0.54, 0.23, 1.0), 0.6, "a resistive film 2 µm wide, 1.7 µm above the waveguide (Table 19.1)"),
    "box":     ("buried oxide, 2 µm", (0.55, 0.75, 0.95, 0.30), 0.0, "insulates the waveguide from the substrate, thermally too"),
    "cladx":   ("oxide cladding, 2.3 µm", (0.55, 0.75, 0.95, 0.14), 0.0, "deposited oxide; the trenches cut through it and the BOX"),
    "dep":     ("depletion region", (0.97, 0.97, 0.90, 1.0), 0.05, "69 nm wide at 0 V, 123 nm at 2 V: where the carriers are swept out"),
    "gei":     ("germanium, undoped", (0.45, 0.46, 0.50, 1.0), 0.1, "absorbs 1550 nm light; the field across it collects the carriers"),
    "nge":     ("n++ germanium cap", (0.30, 0.48, 0.80, 1.0), 0.05, "the top contact of the vertical PIN"),

    # quantum-dot DFB laser on GaAs
    "nalgaas": ("n-Al₀.₃Ga₀.₇As cladding", (0.66, 0.73, 0.86, 1.0), 0.05, "confines the light from below and carries the electrons"),
    "palgaas": ("p-Al₀.₃Ga₀.₇As cladding", (0.93, 0.74, 0.64, 1.0), 0.05, "confines the light from above and carries the holes"),
    "gaasb":   ("GaAs barriers, 33 nm", (0.82, 0.78, 0.68, 1.0), 0.05, "separate the dot layers; p-doped near each layer to help the holes"),
    "ingaas":  ("InGaAs caps, 6 nm", (0.98, 0.62, 0.38, 1.0), 0.05, "a thin well over each dot layer: lowers the strain, red-shifts the dots to 1.3 µm"),
    "qd":      ("InAs quantum dots", (0.85, 0.12, 0.10, 1.0), 0.05, "the gain: islands about 20 nm wide and 6 nm tall, drawn only at the front facet"),
    "lcg":     ("first-order grating beside the ridge", (0.62, 0.40, 0.50, 1.0), 0.05, "period 194 nm, 135 nm deep: feedback from the edges of the mode"),
    "pgaas":   ("p++ GaAs contact layer", (0.32, 0.20, 0.18, 1.0), 0.05, "heavily doped: a low-resistance contact"),
    # reflective SOA
    "hrlo":    ("HR coating, Al₂O₃ layers", (0.92, 0.93, 0.96, 0.85), 0.0, "quarter-wave low-index layers of the rear mirror"),
    "hrhi":    ("HR coating, amorphous Si layers", (0.30, 0.33, 0.42, 0.95), 0.1, "quarter-wave high-index layers: two pairs reflect about 90 %"),
    # more germanium photodiodes
    "pge":     ("p++ germanium", (0.85, 0.36, 0.32, 1.0), 0.05, "implanted into the germanium: one side of the lateral PIN"),
    "nge2":    ("n++ germanium", (0.30, 0.48, 0.80, 1.0), 0.05, "implanted into the germanium: the other side"),
    "pgecap":  ("p++ germanium cap", (0.85, 0.36, 0.32, 1.0), 0.05, "the top contact: collects the holes"),
    "charge":  ("p charge layer (silicon)", (0.98, 0.78, 0.56, 1.0), 0.05, "a thin sheet of acceptors that sets where the field is high"),
    "mult":    ("multiplication gap, undoped silicon", (0.97, 0.97, 0.90, 1.0), 0.05, "about 400 kV/cm: electrons gain enough energy to ionise and multiply"),
}


class Model:
    def __init__(self, slug):
        self.slug, self.parts = slug, []     # (mesh, material key, group)

    def add(self, mesh, mat, group):
        self.parts.append((mesh, mat, group))

    def box(self, x0, x1, y0, y1, z0, z1, mat, group):
        if x1 - x0 <= 1e-9 or y1 - y0 <= 1e-9 or z1 - z0 <= 1e-9:
            return
        m = trimesh.creation.box(extents=[x1 - x0, y1 - y0, z1 - z0])
        m.apply_translation([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
        self.add(m, mat, group)

    def prism(self, poly, z0, z1, mat, group):
        """Extrude a shapely polygon (x, y) between z0 and z1."""
        if poly.is_empty or z1 - z0 <= 1e-9:
            return
        geoms = getattr(poly, "geoms", [poly])
        for p in geoms:
            m = trimesh.creation.extrude_polygon(p, z1 - z0)
            m.apply_translation([0, 0, z0])
            self.add(m, mat, group)

    def export(self, explode_dz, meta):
        entry = dict(meta, slug=self.slug)
        used = []
        for exploded in (False, True):
            sc = trimesh.Scene()
            meshes = {}
            for mesh, mat, grp in self.parts:
                mm = mesh.copy()
                if exploded:
                    mm.apply_translation([0, 0, grp * explode_dz])
                meshes.setdefault(mat, []).append(mm)
            for mat, ms in meshes.items():
                label, rgba, metal, role = MAT[mat]
                g = trimesh.util.concatenate(ms)
                g.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(
                    name=mat, baseColorFactor=[int(255 * c) for c in rgba], metallicFactor=metal,
                    roughnessFactor=0.4 if metal > 0.5 else 0.65, alphaMode="BLEND" if rgba[3] < 1 else "OPAQUE", doubleSided=True))
                sc.add_geometry(g, geom_name=mat)
                if mat not in used:
                    used.append(mat)
            if not exploded:
                (bx0, by0, bz0), (bx1, by1, bz1) = sc.bounds
            sc.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))   # glTF is y-up
            name = f"stack-{self.slug}{'-x' if exploded else ''}.glb"
            sc.export(OUT / name)
            entry["file_x" if exploded else "file"] = name
            entry["kb_x" if exploded else "kb"] = round((OUT / name).stat().st_size / 1024)
        # legend in stacking order of first appearance from the bottom up, metals last
        order = sorted(used, key=lambda k: (MAT[k][2] > 0.5, min(p[0].bounds[0][2] for p in self.parts if p[1] == k)))
        entry["layers"] = [{"key": k, "label": MAT[k][0], "role": MAT[k][3],
                            "colour": "#%02x%02x%02x" % tuple(int(255 * c) for c in MAT[k][1][:3])} for k in order]
        entry["size_um"] = [round(bx1 - bx0, 1), round(by1 - by0, 1), round(bz1 - bz0, 2)]
        print(f"{self.slug:7s} {entry['size_um']} um  {entry['kb']} kB / exploded {entry['kb_x']} kB  layers={len(order)}")
        return entry


# ------------------------------------------------------------------------------------------------ helpers
def sch_mqw(m, x0, x1, y0, y1, z, group, nw=5, tw=0.010, tb=0.010, ts=0.040):
    """Separate-confinement stack of Figure 24.3b from height z; returns its top."""
    m.box(x0, x1, y0, y1, z, z + ts, "sch", group); z += ts
    for k in range(nw):
        m.box(x0, x1, y0, y1, z, z + tw, "qw", group); z += tw
        if k < nw - 1:
            m.box(x0, x1, y0, y1, z, z + tb, "sch", group); z += tb
    m.box(x0, x1, y0, y1, z, z + ts, "sch", group)
    return z + ts


# ------------------------------------------------------------------------------------------------ models
def ridge():
    m = Model("ridge")
    L, Y, RW = 30.0, 8.0, 2.0                       # length, half width, ridge width
    m.box(0, L, -Y, Y, -4.4, -4.0, "nmetal", 0)
    m.box(0, L, -Y, Y, -4.0, -0.5, "sub", 1)
    m.box(0, L, -Y, Y, -0.5, 0.0, "ninp", 2)
    zt = sch_mqw(m, 0, L, -Y, Y, 0.0, 3)            # 0.17
    zr = zt + 0.33
    m.box(0, L, -Y, Y, zt, zr, "pinp", 4)
    m.box(0, L, -Y, Y, zr, zr + 0.02, "estop", 4); zr += 0.02          # residual cladding 0.35 um in all
    ztop = zt + 1.80
    m.box(0, L, -RW / 2, RW / 2, zr, ztop, "pinp", 5)
    m.box(0, L, -RW / 2, RW / 2, ztop, ztop + 0.15, "cap", 5); ztop += 0.15
    t = 0.2                                          # SiN on the floor and the ridge walls (open on the ridge top)
    for s in (-1, 1):
        m.box(0, L, *sorted((s * RW / 2, s * Y)), zr, zr + t, "sin", 6)
        m.box(0, L, *sorted((s * RW / 2, s * (RW / 2 + t))), zr + t, ztop, "sin", 6)
        m.box(0, L, *sorted((s * (RW / 2 + t), s * Y)), zr + t, ztop, "bcb", 7)
    m.box(0, L, -3.0, 3.0, ztop, ztop + 0.3, "pmetal", 8)
    m.box(12, L, 3.0, 7.0, ztop, ztop + 0.3, "pmetal", 8)            # arm towards a bond pad on the BCB
    return m.export(0.9, dict(
        title="Ridge-waveguide Fabry–Pérot laser (InP)", short="ridge laser",
        blurb="The laser of Figure 25.1 and Worked Example 25.1. The p-InP ridge is etched down to an etch-stop layer 0.35 µm above the wells, which stay unetched under the whole chip; the ridge's small index step guides the light sideways, and the current spreads a little beyond it. BCB fills the etched area so the contact can cross it to a pad.",
        orbit="-75deg 68deg 75%"))


def bh():
    m = Model("bh")
    L, Y, MW = 24.0, 8.0, 1.5
    PER = 0.2422                                     # 1550 nm / (2 x 3.2)
    m.box(0, L, -Y, Y, -4.4, -4.0, "nmetal", 0)
    m.box(0, L, -Y, Y, -4.0, -1.0, "sub", 1)
    m.box(0, L, -Y, Y, -1.0, -0.8, "ninp", 2)
    m.box(0, L, -MW / 2, MW / 2, -0.8, 0.0, "ninp", 2)                   # mesa: etched 0.8 um into the n-InP
    zt = sch_mqw(m, 0, L, -MW / 2, MW / 2, 0.0, 3)
    m.box(0, L, -MW / 2, MW / 2, zt, zt + 0.10, "pinp", 4)
    zg = zt + 0.10
    n = int(L / PER)
    for k in range(n):                                                   # grating teeth, overgrown with p-InP
        m.box(k * PER, k * PER + PER / 2, -MW / 2, MW / 2, zg, zg + 0.05, "grating", 4)
        m.box(k * PER + PER / 2, (k + 1) * PER, -MW / 2, MW / 2, zg, zg + 0.05, "pinp", 4)
    zm = zg + 0.05 + 0.15
    m.box(0, L, -MW / 2, MW / 2, zg + 0.05, zm, "pinp", 4)
    for s in (-1, 1):
        m.box(0, L, *sorted((s * MW / 2, s * Y)), -0.8, zm, "feinp", 3)
    m.box(0, L, -Y, Y, zm, zm + 1.8, "pinp", 5); zm += 1.8
    m.box(0, L, -Y, Y, zm, zm + 0.2, "cap", 6); zm += 0.2
    for s in (-1, 1):
        m.box(0, L, *sorted((s * 2.0, s * Y)), zm, zm + 0.2, "sin", 7)
    m.box(0, L, -2.0, 2.0, zm, zm + 0.2, "pmetal", 8)
    m.box(0, L, -6.0, 6.0, zm + 0.2, zm + 0.6, "pmetal", 8)
    return m.export(0.9, dict(
        title="Buried-heterostructure DFB laser (InP)", short="buried heterostructure",
        blurb="A mesa 1.5 µm wide is etched through the wells and regrown on both sides with semi-insulating Fe:InP, so the active region is buried in InP on every side: no exposed surface, current only through the mesa, strong guiding. An InGaAsP grating above the wells, period 242 nm, gives the feedback of a DFB laser (Chapter 27).",
        orbit="-75deg 68deg 75%"))


def hetero():
    m = Model("hetero")
    L, Y, XG = 50.0, 7.0, 20.0                       # length, half width, end of the gain section
    TSI, TB = 0.5, 0.03
    m.box(0, L, -Y, Y, -3.0, -2.0, "sisub", 0)
    m.box(0, L, -Y, Y, -2.0, 0.0, "ox", 1)
    wsi = lambda x: 0.5 if x <= XG else 0.5 + (x - XG) / (L - XG) * 1.0
    si = Polygon([(0, -0.25), (XG, -0.25), (L, -wsi(L) / 2), (L, wsi(L) / 2), (XG, 0.25), (0, 0.25)])
    m.prism(si, 0, TSI, "si", 2)
    m.prism(sbox(0, -Y, L, Y).difference(si), 0, TSI, "ox", 2)
    m.box(0, L, -Y, Y, TSI, TSI + TB, "bond", 3)
    z = TSI + TB
    m.box(0, L, -6.0, 6.0, z, z + 0.11, "nlayer", 4); z += 0.11
    wm = lambda x: 3.0 if x <= XG else 3.0 - (x - XG) / (L - XG) * 2.4
    mesa = Polygon([(0, -1.5), (XG, -1.5), (L, -wm(L) / 2), (L, wm(L) / 2), (XG, 1.5), (0, 1.5)])
    m.prism(mesa, z, z + 0.30, "mqw", 5); zq = z + 0.30
    # p-InP: in the gain section its outer 0.75 um on each side is proton-implanted (top part)
    taper = mesa.intersection(sbox(XG, -Y, L, Y))
    m.prism(taper, zq, zq + 1.5, "pinp", 6)
    m.box(0, XG, -0.75, 0.75, zq, zq + 1.5, "pinp", 6)
    for s in (-1, 1):
        y0, y1 = sorted((s * 0.75, s * 1.5))
        m.box(0, XG, y0, y1, zq, zq + 0.3, "pinp", 6)
        m.box(0, XG, y0, y1, zq + 0.3, zq + 1.5, "implant", 6)
    zc = zq + 1.5
    m.prism(mesa, zc, zc + 0.10, "cap", 7); zc += 0.10
    # SiN on the mesa walls and the n-layer between the mesa and the n contacts; contacts in the gain section
    t = 0.15
    for s in (-1, 1):
        wall = Polygon([(0, s * 1.5), (XG, s * 1.5), (L, s * wm(L) / 2), (L, s * (wm(L) / 2 + t)), (XG, s * (1.5 + t)), (0, s * (1.5 + t))])
        m.prism(wall, z, zc, "sin", 8)
        floor = Polygon([(0, s * (1.5 + t)), (XG, s * (1.5 + t)), (L, s * (wm(L) / 2 + t)), (L, s * 3.4), (0, s * 3.4)])
        m.prism(floor, z, z + t, "sin", 8)                                 # follows the mesa wall along the taper
        m.box(0, XG - 1, *sorted((s * 3.6, s * 5.6)), z, z + 0.5, "nmetal", 9)
    m.box(0, XG - 1, -1.4, 1.4, zc, zc + 0.4, "pmetal", 9)
    return m.export(0.8, dict(
        title="III–V-on-silicon laser: gain section and taper", short="III–V on silicon",
        blurb="The stack of Table 28.1. Under the gain section (front, with contacts) the silicon strip is 0.5 µm wide and the light lives in the III–V mesa; along the taper the mesa narrows to a 0.6 µm tip while the silicon widens to 1.5 µm, and the light moves down into the silicon (Figure 28.3). Both contacts are on top: electrons flow sideways through the thin n-InP layer, and implanted mesa edges steer the holes to the centre.",
        orbit="-62deg 64deg 80%"))


def soa():
    m = Model("soa")
    L, Y, RW, ANG, XW = 40.0, 10.0, 2.5, 8.0, 12.0
    ta = math.tan(math.radians(ANG)); hw = RW / 2 / math.cos(math.radians(ANG))
    yc = lambda x: (x - L / 2) * ta
    m.box(0, L, -Y, Y, -4.4, -4.0, "nmetal", 0)
    m.box(0, L, -Y, Y, -4.0, -0.5, "sub", 1)
    m.box(0, L, -Y, Y, -0.5, 0.0, "ninp", 2)
    zt = sch_mqw(m, XW, L, -Y, Y, 0.0, 3)                                 # wells stop 12 um before the facet
    m.box(0, XW, -Y, Y, 0.0, zt, "window", 3)
    zr = zt + 0.33
    m.box(0, L, -Y, Y, zt, zr, "pinp", 4)
    m.box(0, L, -Y, Y, zr, zr + 0.02, "estop", 4); zr += 0.02
    ztop = zt + 1.80
    ridge = Polygon([(0, yc(0) - hw), (L, yc(L) - hw), (L, yc(L) + hw), (0, yc(0) + hw)])
    m.prism(ridge, zr, ztop, "pinp", 5)
    m.prism(ridge, ztop, ztop + 0.15, "cap", 5); ztop += 0.15
    t = 0.2
    floor = sbox(0, -Y, L, Y).difference(ridge)
    m.prism(floor, zr, zr + t, "sin", 6)
    walls = ridge.buffer(t, join_style=2).intersection(sbox(0, -Y, L, Y)).difference(ridge)
    m.prism(walls, zr + t, ztop, "sin", 6)
    m.prism(floor.difference(ridge.buffer(t, join_style=2)), zr + t, ztop, "bcb", 7)
    pm = Polygon([(XW + 2, yc(XW + 2) - 2.5), (L, yc(L) - 2.5), (L, yc(L) + 2.5), (XW + 2, yc(XW + 2) + 2.5)])
    m.prism(pm, ztop, ztop + 0.3, "pmetal", 8)
    m.box(-0.27, 0, -Y, Y, -4.0, ztop, "ar", 9)
    return m.export(0.9, dict(
        title="Angled-waveguide SOA: the output facet", short="SOA facet",
        blurb="The output end of the SOA of Figure 29.1. The ridge crosses the chip at 8° to the facet normal, so what the AR coating fails to suppress is reflected away from the waveguide. The wells stop 12 µm before the facet: in the unpumped InP window the beam spreads, so even less of the reflection finds its way back. The contact ends before the window.",
        orbit="-62deg 60deg 80%"))


def vcsel(seg=56):
    m = Model("vcsel")
    lam, nh, nl = 0.850, 3.52, 3.05
    th, tl = lam / (4 * nh), lam / (4 * nl)
    R_MESA, R_OUT, R_AP = 10.0, 16.0, 3.0
    wedge = Polygon([(0, 0)] + [(40 * math.cos(math.radians(a)), 40 * math.sin(math.radians(a))) for a in np.linspace(0, 270, 28)])   # 270-degree cut-away

    def disc(r, r_in=0.0):
        p = Point(0, 0).buffer(r, resolution=seg // 4)
        if r_in > 0:
            p = p.difference(Point(0, 0).buffer(r_in, resolution=seg // 4))
        return p.intersection(wedge)

    m.prism(disc(R_OUT), -1.5, 0.0, "gaas", 0)
    z = 0.0
    for k in range(34):                                                    # n-DBR, wide
        m.prism(disc(R_OUT), z, z + th, "dbrh", 1); z += th
        m.prism(disc(R_OUT), z, z + tl, "dbrl", 1); z += tl
    zc = z; tc = lam / 3.40                                                # one-wavelength cavity, three 8 nm wells in the middle
    zw = zc + tc / 2 - (3 * 0.008 + 2 * 0.010) / 2
    m.prism(disc(R_MESA), zc, zw, "cav", 2)
    for k in range(3):
        m.prism(disc(R_MESA), zw, zw + 0.008, "qw", 2); zw += 0.008
        if k < 2:
            m.prism(disc(R_MESA), zw, zw + 0.010, "cav", 2); zw += 0.010
    m.prism(disc(R_MESA), zw, zc + tc, "cav", 2)
    z = zc + tc
    for k in range(20):                                                    # p-DBR in the mesa; the first low layer holds the AlAs
        m.prism(disc(R_MESA), z, z + th, "dbrh", 3); z += th
        if k == 0:
            m.prism(disc(R_MESA), z, z + 0.020, "dbrl", 3)
            m.prism(disc(R_AP), z + 0.020, z + 0.050, "alas", 3)
            m.prism(disc(R_MESA, R_AP), z + 0.020, z + 0.050, "alox", 3)
            m.prism(disc(R_MESA), z + 0.050, z + tl, "dbrl", 3)
        else:
            m.prism(disc(R_MESA), z, z + tl, "dbrl", 3)
        z += tl
    m.prism(disc(8.0, 4.0), z, z + 0.3, "pmetal", 4)
    m.prism(disc(15.0, 12.0), zc, zc + 0.3, "nmetal", 4)
    return m.export(0.6, dict(
        title="Oxide-aperture VCSEL, cut open", short="VCSEL",
        blurb="The VCSEL of Figure 25.7 and Worked Example 25.3, with a quarter cut away. Under 20 p-type mirror pairs a one-wavelength cavity holds three wells, and below it 34 n-type pairs. One AlAs layer, oxidised in from the wall of the 20 µm mesa, leaves a 6 µm conducting aperture that funnels current and light into the centre; the light leaves through the ring contact.",
        orbit="45deg 64deg 85%"))


def soi():
    """The active SOI process of Figure 38.5 (Chapter 38), the same cross-section extruded along y and given ends:
    a PN rib phase shifter (90 nm slab, p++/p/n/n++), a vertical Ge photodiode (4 um x 0.5 um, 10 um long) on a
    p-doped pad fed by a strip, a strip under a TiN heater 1.9 um above it, a shallow-etched grating coupler under an
    oxide window, W contacts, two metal levels and a pad opening. Heights as in figsrc/ch37_figs.py."""
    m = Model("soi")
    T, SLAB = 0.22, 0.09
    M1, M2, PAS = (2.6, 3.2), (4.0, 5.2), 5.9
    X0, X1, Y0, Y1 = -0.4, 23.6, 0.0, 16.0
    m.box(X0, X1, Y0, Y1, -3.0, -2.0, "sisub", 0)
    m.box(X0, X1, Y0, Y1, -2.0, 0.0, "ox", 1)
    # PN phase shifter, centred at x = 2.5
    xc = 2.5
    for xa, xb, mat in ((0.3, 1.3, "pp"), (1.3, xc, "pdop"), (xc, 3.7, "ndop"), (3.7, 4.7, "nn")):
        m.box(xa, xb, Y0, Y1, 0, SLAB, mat, 2)
    m.box(xc - 0.25, xc, Y0, Y1, SLAB, T, "pdop", 2); m.box(xc, xc + 0.25, Y0, Y1, SLAB, T, "ndop", 2)
    # Ge photodiode on a p-doped pad, fed by a strip
    xg = 9.75
    m.box(9.5, 10.0, Y0, 3.0, 0, T, "si", 2)
    m.box(7.2, 12.3, 3.0, 13.0, 0, T, "pdop", 2)
    m.box(6.2, 7.2, 3.0, 13.0, 0, T, "pp", 2); m.box(12.3, 13.3, 3.0, 13.0, 0, T, "pp", 2)
    m.box(xg - 1.9, xg + 1.9, 4.0, 12.0, T, T + 0.42, "ge", 3)
    m.box(xg - 1.85, xg + 1.85, 4.0, 12.0, T + 0.42, T + 0.5, "nn", 3)
    # strip waveguide under a TiN heater with contact pads at its ends
    xh = 16.0
    m.box(xh - 0.25, xh + 0.25, Y0, Y1, 0, T, "si", 2)
    m.box(xh - 1.0, xh + 1.0, 2.5, 13.5, 1.9, 2.02, "tin", 4)
    for ya, yb in ((1.0, 2.5), (13.5, 15.0)):
        m.box(xh - 1.0, xh + 1.0, ya, yb, 1.9, 2.02, "tin", 4)
    # shallow-etched grating coupler: 150 nm slab, 70 nm teeth on the 607 nm period of Chapter 16
    m.box(19.4, 23.4, 2.0, 14.0, 0, 0.15, "si", 2)
    x = 19.7
    while x < 23.3:
        m.box(x, x + 0.3035, 2.0, 14.0, 0.15, T, "si", 2); x += 0.607
    m.box(17.0, 19.4, 7.75, 8.25, 0, T, "si", 2)
    # W contacts to metal 1, in rows along y
    def plugs(xm, z0, z1, ya=1.0, yb=15.0, step=2.0, w=0.22, zgrp=5):
        y = ya
        while y <= yb + 1e-9:
            m.box(xm - w / 2, xm + w / 2, y - w / 2, y + w / 2, z0, z1, "wplug", zgrp); y += step
    plugs(0.8, SLAB, M1[0]); plugs(4.2, SLAB, M1[0])
    plugs(6.7, T, M1[0], 4.0, 12.0); plugs(12.8, T, M1[0], 4.0, 12.0); plugs(xg, T + 0.5, M1[0], 5.0, 11.0)
    plugs(xh, 2.02, M1[0], 1.75, 1.75); plugs(xh, 2.02, M1[0], 14.25, 14.25)
    # metal 1
    for xa, xb, ya, yb in ((0.3, 1.3, Y0, Y1), (3.7, 4.7, Y0, Y1), (6.2, 7.2, 3.0, 13.0), (12.3, 13.3, 3.0, 13.0),
                           (xg - 0.6, xg + 0.6, 4.5, 11.5), (xh - 0.8, xh + 0.8, 0.8, 2.7), (xh - 0.8, xh + 0.8, 13.3, 15.2)):
        m.box(xa, xb, ya, yb, M1[0], M1[1], "metal1", 6)
    # vias to metal 2 and metal 2 (a pad over the phase shifter, a line over the photodiode)
    plugs(0.8, M1[1], M2[0], 3.0, 13.0, 2.0, 0.3, 7); plugs(xg, M1[1], M2[0], 6.0, 10.0, 2.0, 0.3, 7)
    m.box(-0.2, 5.4, 2.0, 14.0, M2[0], M2[1], "metal2", 8)
    m.box(8.2, 11.3, 4.0, 12.0, M2[0], M2[1], "metal2", 8)
    # oxide cladding, opened over the pad and over the grating coupler
    area = sbox(X0, Y0, X1, Y1)
    window = sbox(19.0, Y0, X1, Y1)
    padopen = sbox(0.5, 4.0, 4.3, 12.0)
    m.prism(area, 0.0, 1.1, "clad", 9)
    m.prism(area.difference(window), 1.1, M2[1], "clad", 9)
    m.prism(area.difference(window).difference(padopen), M2[1], PAS, "clad", 9)
    return m.export(0.9, dict(
        title="Active silicon photonics chip (SOI)", short="silicon chip",
        blurb="The process of Figure 38.5 in three dimensions: from left to right a PN rib phase shifter with its p, n and heavily doped contact strips, a germanium photodiode on a p-doped silicon pad fed by a strip waveguide, a strip under a TiN heater, and a shallow-etched grating coupler under an oxide window. Tungsten plugs rise to metal 1, vias to metal 2, and the cladding is opened over a bond pad.",
        orbit="-28deg 62deg 80%"))


def heater():
    """TiN heater of Table 19.1 and Figure 19.1a, with the deep trenches of Section 19.4."""
    m = Model("heater")
    X0, X1, Y0, Y1 = -9.0, 9.0, 0.0, 30.0
    T, SLAB, ZH, TH, ZC = 0.22, 0.09, 0.22 + 1.7, 0.12, 0.22 + 2.3
    trench = [sbox(3.0, 4.0, 7.0, 26.0), sbox(-7.0, 4.0, -3.0, 26.0)]
    area = sbox(X0, Y0, X1, Y1)
    keep = area.difference(trench[0]).difference(trench[1])
    m.box(X0, X1, Y0, Y1, -3.0, -2.0, "sisub", 0)
    m.prism(keep, -2.0, 0.0, "box", 1)
    m.prism(keep, 0.0, SLAB, "si", 2)                                     # the 90 nm slab, cut by the trenches
    m.box(-0.25, 0.25, Y0, Y1, SLAB, T, "si", 2)                         # the rib
    m.prism(keep.difference(sbox(-0.25, Y0, 0.25, Y1)), SLAB, T, "cladx", 3)
    m.prism(keep, T, ZC, "cladx", 3)
    m.box(-1.0, 1.0, 3.0, 27.0, ZH, ZH + TH, "tin18", 4)                 # the heater over the waveguide
    for ya, yb in ((0.8, 3.0), (27.0, 29.2)):
        m.box(-1.5, 1.5, ya, yb, ZH, ZH + TH, "tin18", 4)                 # its contact pads
        for xv in (-0.8, 0.0, 0.8):
            m.box(xv - 0.15, xv + 0.15, (ya + yb) / 2 - 0.15, (ya + yb) / 2 + 0.15, ZH + TH, ZC, "wplug", 5)
        m.box(-1.6, 1.6, ya - 0.1, yb + 0.1, ZC, ZC + 0.6, "metal1", 6)
    return m.export(0.7, dict(
        title="Thermo-optic phase shifter with deep trenches", short="TiN heater",
        blurb="The heater of Table 19.1: a TiN strip 2 µm wide, 1.7 µm above a 500 × 220 nm rib with a 90 nm slab, in 2.3 µm of oxide on a 2 µm BOX. Deep trenches 3 µm either side cut through the cladding, the slab and the BOX, so the heat must go down to the substrate through the narrow ridge of oxide under the waveguide: 16 mW per π instead of 26 mW, but a slower response (Section 19.4). Vias and metal pads at both ends carry the current.",
        orbit="-58deg 62deg 80%"))


def pn():
    """Lateral PN rib phase shifter of Worked Example 20.1 and Figure 20.2a."""
    m = Model("pn")
    X0, X1, Y0, Y1 = -3.6, 3.6, 0.0, 20.0
    T, SLAB = 0.22, 0.09
    M1, CL = (2.6, 3.2), 3.4
    W2 = 0.0345                                                          # half the 69 nm depletion width at 0 V
    m.box(X0, X1, Y0, Y1, -3.0, -2.0, "sisub", 0)
    m.box(X0, X1, Y0, Y1, -2.0, 0.0, "box", 1)
    for xa, xb, mat in ((-2.2, -1.2, "pp"), (-1.2, -W2, "pdop"), (-W2, W2, "dep"), (W2, 1.2, "ndop"), (1.2, 2.2, "nn")):
        m.box(xa, xb, Y0, Y1, 0, SLAB, mat, 2)
    m.box(-0.25, -W2, Y0, Y1, SLAB, T, "pdop", 2); m.box(-W2, W2, Y0, Y1, SLAB, T, "dep", 2); m.box(W2, 0.25, Y0, Y1, SLAB, T, "ndop", 2)
    area = sbox(X0, Y0, X1, Y1)
    m.prism(area.difference(sbox(-2.2, Y0, 2.2, Y1)), 0.0, SLAB, "cladx", 3)
    m.prism(area.difference(sbox(-0.25, Y0, 0.25, Y1)), SLAB, T, "cladx", 3)
    for xm in (-1.7, 1.7):
        y = 1.0
        while y <= Y1 - 1.0 + 1e-9:
            m.box(xm - 0.11, xm + 0.11, y - 0.11, y + 0.11, SLAB, M1[0], "wplug", 3); y += 2.0
        m.box(xm - 0.6, xm + 0.6, Y0, Y1, M1[0], M1[1], "metal1", 3)     # plugs and metal stay in their cladding
    m.prism(area, T, CL, "cladx", 3)
    return m.export(0.7, dict(
        title="Depletion-mode PN phase shifter", short="PN phase shifter",
        blurb="The lateral junction of Worked Example 20.1 in a 500 × 220 nm rib with a 90 nm slab: p and n halves doped 5 × 10¹⁷ cm⁻³ meet in the middle of the rib, where a depletion region 69 nm wide at 0 V (pale) widens to 123 nm at 2 V reverse bias and changes the index the light sees. Heavily doped strips from 1.2 µm carry the current to rows of tungsten plugs and two metal electrodes, kept away from the mode to add little loss.",
        orbit="-58deg 62deg 80%"))


def gepd():
    """Vertical PIN germanium photodiode of Worked Example 22.1 and Figure 22.1a, fed by a strip waveguide."""
    m = Model("ge")
    X0, X1, Y0, Y1 = -4.6, 4.6, 0.0, 24.0
    T, M1, CL = 0.22, (2.6, 3.2), 3.4
    m.box(X0, X1, Y0, Y1, -3.0, -2.0, "sisub", 0)
    m.box(X0, X1, Y0, Y1, -2.0, 0.0, "box", 1)
    feed = Polygon([(-0.25, 0.0), (0.25, 0.0), (0.25, 2.0), (2.55, 4.0), (-2.55, 4.0), (-0.25, 2.0)])
    m.prism(feed, 0.0, T, "si", 2)
    m.box(-2.55, 2.55, 4.0, 22.0, 0.0, T, "pdop", 2)
    m.box(-3.55, -2.55, 4.0, 22.0, 0.0, T, "pp", 2); m.box(2.55, 3.55, 4.0, 22.0, 0.0, T, "pp", 2)
    m.box(-1.9, 1.9, 5.5, 20.5, T, T + 0.42, "gei", 3)
    m.box(-1.85, 1.85, 5.5, 20.5, T + 0.42, T + 0.5, "nge", 3)
    for xm, ya, yb in ((-3.05, 5.0, 21.0), (3.05, 5.0, 21.0), (0.0, 7.0, 19.0)):
        y = ya; z0 = T + 0.5 if xm == 0.0 else T
        while y <= yb + 1e-9:
            m.box(xm - 0.11, xm + 0.11, y - 0.11, y + 0.11, z0, M1[0], "wplug", 4); y += 2.0
    for xa, xb in ((-3.55, -2.55), (2.55, 3.55), (-0.6, 0.6)):
        m.box(xa, xb, 4.5 if xb < 0 or xa > 0 else 6.5, 21.5 if xb < 0 or xa > 0 else 19.5, M1[0], M1[1], "metal1", 4)
    area = sbox(X0, Y0, X1, Y1)                      # the cladding lifts as one piece with its plugs and metal
    si = feed.union(sbox(-3.55, 4.0, 3.55, 22.0))
    m.prism(area.difference(si), 0.0, T, "cladx", 4)
    m.prism(area.difference(sbox(-1.9, 5.5, 1.9, 20.5)), T, T + 0.5, "cladx", 4)
    m.prism(area, T + 0.5, CL, "cladx", 4)
    return m.export(0.7, dict(
        title="Vertical germanium photodiode", short="Ge photodiode",
        blurb="The PIN of Worked Example 22.1: a strip waveguide tapers onto a p-doped silicon pad, and on it sits germanium 3.8 µm wide, 0.5 µm thick and 15 µm long, undoped except for an n++ cap. The light leaks up into the germanium along its length and is absorbed (89.5 % in 15 µm, Figure 22.1c); the field across its thickness sweeps the carriers to the n++ cap above and to the p++ silicon strips at the sides, which tungsten plugs connect to metal 1.",
        orbit="-50deg 62deg 80%"))


# ------------------------------------------------------------------------------------------------ more lasers and amplifiers
def _dot(x0, y0, z0, b=0.018, top=0.008, h=0.006):
    """A quantum dot: a truncated square pyramid, base b, top face 'top', height h, its base corner at (x0, y0, z0)."""
    m = trimesh.creation.box(extents=[b, b, h])
    v = m.vertices.copy(); up = v[:, 2] > 0
    v[up, 0] *= top / b; v[up, 1] *= top / b
    m.vertices = v
    m.apply_translation([x0 + b / 2, y0 + b / 2, z0 + h / 2])
    return m


def qddfb():
    """1.3 um quantum-dot laterally coupled DFB laser on GaAs, after Li et al. (Nanoscale Res. Lett. 13:267, 2018, CC BY):
    8 x (2.7 ML InAs dots under a 6 nm InGaAs cap, 33 nm GaAs barriers), Al0.3Ga0.7As claddings (2.8 um n, 1.8 um p),
    the ridge etched to 280 nm above the dots and a first-order grating (194 nm, 135 nm deep) etched into the floor
    beside it. Ridge width (3 um), contact layer, BCB and metals illustrative."""
    m = Model("qddfb")
    L, Y, RW, PER, GW = 30.0, 8.0, 3.0, 0.194, 1.5           # length, half width, ridge, grating period, grating width per side
    m.box(0, L, -Y, Y, -6.1, -5.8, "nmetal", 0)
    m.box(0, L, -Y, Y, -5.8, -2.8, "gaas", 1)
    m.box(0, L, -Y, Y, -2.8, 0.0, "nalgaas", 2)
    z = 0.0
    m.box(0, L, -Y, Y, z, z + 0.033, "gaasb", 3); z += 0.033
    for k in range(8):                                          # dot layers: the dots are drawn at the front facet only
        m.box(0, L, -Y, Y, z, z + 0.006, "ingaas", 3)
        y = -2.2
        while y < 2.2:
            m.add(_dot(-0.004, y + (0.02 if k % 2 else 0.0), z), "qd", 3); y += 0.06
        z += 0.006
        m.box(0, L, -Y, Y, z, z + 0.033, "gaasb", 3); z += 0.033
    zq = z                                                      # top of the active region, 0.345 um
    zf, zg = zq + 0.280, zq + 0.280 - 0.135                     # etched floor; bottom of the grating grooves
    m.box(0, L, -Y, Y, zq, zg, "palgaas", 4)
    for sgn in (-1, 1):
        a, b = sorted((sgn * RW / 2, sgn * (RW / 2 + GW)))
        x = 0.0
        while x < L - 1e-9:                                     # teeth (half the period) and grooves filled with BCB
            m.box(x, min(x + PER / 2, L), a, b, zg, zf, "lcg", 4)
            m.box(x + PER / 2, min(x + PER, L), a, b, zg, zf, "bcb", 6)
            x += PER
        a, b = sorted((sgn * (RW / 2 + GW), sgn * Y))
        m.box(0, L, a, b, zg, zf, "palgaas", 4)
    m.box(0, L, -RW / 2, RW / 2, zg, zf, "palgaas", 4)
    ztop = zq + 1.8
    m.box(0, L, -RW / 2, RW / 2, zf, ztop, "palgaas", 5)
    m.box(0, L, -RW / 2, RW / 2, ztop, ztop + 0.2, "pgaas", 5); ztop += 0.2
    for sgn in (-1, 1):
        m.box(0, L, *sorted((sgn * RW / 2, sgn * Y)), zf, ztop, "bcb", 6)
    m.box(0, L, -1.4, 1.4, ztop, ztop + 0.3, "pmetal", 7)
    m.box(14, L, 1.4, 6.5, ztop, ztop + 0.3, "pmetal", 7)      # arm towards a bond pad on the BCB
    return m.export(0.8, dict(
        title="Quantum-dot DFB laser on GaAs (1.3 µm)", short="quantum-dot DFB laser",
        blurb="A laterally coupled DFB laser after the open design of Li et al. (2018). Eight layers of InAs quantum dots, each under a 6 nm InGaAs cap and 33 nm of GaAs, sit between Al₀.₃Ga₀.₇As claddings on a GaAs wafer. The ridge is etched to 280 nm above the dots, and a first-order grating, period 194 nm and 135 nm deep, is cut into the floor on both sides of it, where it catches the edges of the mode. The grating needs no regrowth over the aluminium-bearing cladding. Zoom in on the front facet (right-drag or drag with two fingers to move the view there) to see the dots, drawn about 60 nm apart as a cross-section would cut them.",
        orbit="-62deg 66deg 80%",
        credit="Generic, illustrative device drawn for this tutorial after an open-access paper (Li et al., 2018), not any company's product; thicknesses to scale, length and width cut short, ridge width and metals illustrative."))


def rsoa():
    """Reflective SOA, the gain chip of Figure 27.4: the ridge stack of the SOA (Figure 29.1) on a curved path that
    meets the HR-coated rear facet square and the AR-coated front facet at 7 degrees. About 1 mm long, cut to 80 um."""
    m = Model("rsoa")
    L, Y, RW, ANG, R = 80.0, 10.0, 2.5, 7.0, 200.0
    a = math.radians(ANG)
    pts = [(-2.0, -3.0), (30.0, -3.0)]
    for t in np.linspace(0, a, 25)[1:]:                         # the bend: radius 200 um, through 7 degrees
        pts.append((30.0 + R * math.sin(t), -3.0 + R * (1 - math.cos(t))))
    xe, ye = pts[-1]
    pts.append((L + 3.0, ye + (L + 3.0 - xe) * math.tan(a)))
    chip = sbox(0, -Y, L, Y)
    ridge = LineString(pts).buffer(RW / 2, cap_style=2, join_style=2).intersection(chip)
    m.box(0, L, -Y, Y, -4.4, -4.0, "nmetal", 0)
    m.box(0, L, -Y, Y, -4.0, -0.5, "sub", 1)
    m.box(0, L, -Y, Y, -0.5, 0.0, "ninp", 2)
    zt = sch_mqw(m, 0, L, -Y, Y, 0.0, 3)
    zr = zt + 0.33
    m.box(0, L, -Y, Y, zt, zr, "pinp", 4)
    m.box(0, L, -Y, Y, zr, zr + 0.02, "estop", 4); zr += 0.02
    ztop = zt + 1.80
    m.prism(ridge, zr, ztop, "pinp", 5)
    m.prism(ridge, ztop, ztop + 0.15, "cap", 5); ztop += 0.15
    t = 0.2
    floor = chip.difference(ridge)
    m.prism(floor, zr, zr + t, "sin", 6)
    walls = ridge.buffer(t, join_style=2).intersection(chip).difference(ridge)
    m.prism(walls, zr + t, ztop, "sin", 6)
    m.prism(floor.difference(ridge.buffer(t, join_style=2)), zr + t, ztop, "bcb", 7)
    pm = LineString(pts).buffer(2.5, cap_style=2, join_style=2).intersection(sbox(3.0, -Y, L - 4.0, Y))
    m.prism(pm, ztop, ztop + 0.3, "pmetal", 8)
    # rear facet: two quarter-wave pairs at 1550 nm (Al2O3 n = 1.62, a-Si n = 3.5); front facet: AR coating
    x = 0.0
    for k in range(2):
        m.box(x - 0.239, x, -Y, Y, -4.0, ztop, "hrlo", 9); x -= 0.239
        m.box(x - 0.111, x, -Y, Y, -4.0, ztop, "hrhi", 9); x -= 0.111
    m.box(L, L + 0.27, -Y, Y, -4.0, ztop, "ar", 9)
    return m.export(0.9, dict(
        title="Reflective SOA (InP): HR rear facet, angled front", short="reflective SOA",
        blurb="The gain chip of the external-cavity laser of Figure 27.4, with the ridge stack of the SOA of Figure 29.1. Light enters and leaves through the front facet, which the ridge meets at 7° under an AR coating, so the coating's residual reflection is thrown out of the waveguide. It is amplified on the way in, reflected by the HR coating on the rear facet, which the ridge meets square, and amplified again on the way out. A bend of 200 µm radius joins the two ends. The coatings are quarter-wave layers for 1550 nm; a real chip is about 1 mm long.",
        orbit="-24deg 58deg 100%"))


# ------------------------------------------------------------------------------------------------ more germanium photodiodes
def _soi_pd_base(m, X0, X1, Y0, Y1):
    m.box(X0, X1, Y0, Y1, -3.0, -2.0, "sisub", 0)
    m.box(X0, X1, Y0, Y1, -2.0, 0.0, "box", 1)


def _plug_row(m, xm, ya, yb, z0, z1, grp, step=2.0, w=0.22):
    y = ya
    while y <= yb + 1e-9:
        m.box(xm - w / 2, xm + w / 2, y - w / 2, y + w / 2, z0, z1, "wplug", grp); y += step


PD_CREDIT = ("Generic, illustrative device drawn for this tutorial after open-access papers; not a device from any "
             "foundry's PDK. Thicknesses to scale, lengths cut short, doping and spacings illustrative.")


def gelat():
    """Lateral PIN in germanium, butt-coupled (the type of Vivien et al., Opt. Express 20:1096, 2012): germanium in a
    recess at the end of a strip waveguide, p++ and n++ implanted along its sides, metal on the germanium."""
    m = Model("gelat")
    X0, X1, Y0, Y1 = -4.0, 4.0, 0.0, 17.5
    T, M1, CL = 0.22, (2.6, 3.2), 3.4
    GW, GL, YG, ZR, TG = 4.0, 10.0, 5.0, 0.05, 0.55              # Ge width, length, start; recess floor; Ge top
    _soi_pd_base(m, X0, X1, Y0, Y1)
    m.box(-0.25, 0.25, Y0, YG, 0.0, T, "si", 2)                 # the feeding strip ends against the germanium
    m.box(-GW / 2 - 0.5, GW / 2 + 0.5, YG, YG + GL + 0.5, 0.0, ZR, "si", 2)   # seed silicon left under the recess
    for xa, xb, mat in ((-2.0, -1.0, "pge"), (-1.0, 1.0, "gei"), (1.0, 2.0, "nge2")):
        m.box(xa, xb, YG, YG + GL, ZR, TG, mat, 3)
    for xm, ya, yb in ((-1.5, YG + 1.0, YG + GL - 1.0), (1.5, YG + 1.0, YG + GL - 1.0)):
        _plug_row(m, xm, ya, yb, TG, M1[0], 4)
        m.box(xm - 0.5, xm + 0.5, YG + 0.5, YG + GL - 0.5, M1[0], M1[1], "metal1", 4)
    area = sbox(X0, Y0, X1, Y1)
    strip = sbox(-0.25, Y0, 0.25, YG)
    seed = sbox(-GW / 2 - 0.5, YG, GW / 2 + 0.5, YG + GL + 0.5)
    ge = sbox(-GW / 2, YG, GW / 2, YG + GL)
    m.prism(area.difference(strip).difference(seed), 0.0, ZR, "cladx", 4)
    m.prism(area.difference(strip).difference(ge), ZR, T, "cladx", 4)
    m.prism(area.difference(ge), T, TG, "cladx", 4)
    m.prism(area, TG, CL, "cladx", 4)
    return m.export(0.7, dict(
        title="Lateral germanium photodiode, butt-coupled", short="lateral Ge photodiode",
        blurb="The lateral PIN of Figure 22.1b, of the kind Vivien et al. (2012) built. The strip waveguide ends against a block of germanium 10 µm long, grown selectively in a recess, so the light enters its end face (butt coupling) and is absorbed within a few micrometres. Strips along the two sides of the germanium are implanted p⁺⁺ and n⁺⁺, leaving 1 µm of undoped germanium between them: the field is horizontal and its width is set by lithography, not by the layer thickness. Tungsten plugs land on the doped germanium.",
        orbit="-50deg 62deg 80%", credit=PD_CREDIT))


def gesic():
    """Silicon-contacted lateral PIN (the type of Chen et al., Opt. Express 24:4622, 2016): an undoped germanium fin
    grown in a trench in the silicon, whose doped walls are the contacts; no metal touches the germanium. The fin
    geometry is illustrative."""
    m = Model("gesic")
    X0, X1, Y0, Y1 = -4.6, 4.6, 0.0, 24.0
    T, M1, CL = 0.22, (2.6, 3.2), 3.4
    FW, ZF, TG, YG, YE = 0.8, 0.05, 0.50, 5.0, 20.0             # fin width, trench floor, fin top, fin start and end
    _soi_pd_base(m, X0, X1, Y0, Y1)
    feed = Polygon([(-0.25, 0.0), (0.25, 0.0), (0.25, 1.0), (2.0, 4.0), (-2.0, 4.0), (-0.25, 1.0)])
    m.prism(feed, 0.0, T, "si", 2)
    m.box(-2.0, 2.0, 4.0, YG, 0.0, T, "si", 2)
    m.box(-FW / 2, FW / 2, YG, YE, 0.0, ZF, "si", 2)            # seed under the fin
    m.box(-2.0, -FW / 2, YG, YE, 0.0, T, "pdop", 2); m.box(FW / 2, 2.0, YG, YE, 0.0, T, "ndop", 2)
    m.box(-3.6, -2.0, YG, YE, 0.0, T, "pp", 2); m.box(2.0, 3.6, YG, YE, 0.0, T, "nn", 2)
    m.box(-FW / 2, FW / 2, YG, YE, ZF, TG, "gei", 3)
    for xm in (-2.8, 2.8):
        _plug_row(m, xm, YG + 1.0, YE - 1.0, T, M1[0], 4)
        m.box(xm - 0.6, xm + 0.6, YG + 0.5, YE - 0.5, M1[0], M1[1], "metal1", 4)
    area = sbox(X0, Y0, X1, Y1)
    si = feed.union(sbox(-2.0, 4.0, 2.0, YG)).union(sbox(-3.6, YG, 3.6, YE))
    fin = sbox(-FW / 2, YG, FW / 2, YE)
    m.prism(area.difference(si), 0.0, T, "cladx", 4)
    m.prism(area.difference(fin), T, TG, "cladx", 4)
    m.prism(area, TG, CL, "cladx", 4)
    return m.export(0.7, dict(
        title="Silicon-contacted germanium fin photodiode", short="Si-contacted Ge photodiode",
        blurb="A lateral PIN with no metal on the germanium, the silicon-contacted type of Chen et al. (2016). A taper widens the strip waveguide onto a silicon pad, and an undoped germanium fin 0.8 µm wide is grown in a trench along its centre, so the light runs into the fin's end. The silicon walls of the trench are doped p on one side and n on the other, with p⁺⁺ and n⁺⁺ strips further out under the plugs. The field crosses the narrow fin sideways, so the carriers have little distance to go, and keeping the contacts off the germanium lowers the optical loss and the capacitance.",
        orbit="-50deg 62deg 80%", credit=PD_CREDIT))


def geapd():
    """Waveguide Ge-on-Si SACM APD with lateral multiplication regions (the type of Martinez et al., Opt. Express
    24:19072, 2016): undoped germanium on a p charge layer, undoped silicon gaps either side where the electrons
    multiply, n++ silicon beyond, a p++ germanium cap on top."""
    m = Model("geapd")
    X0, X1, Y0, Y1 = -4.6, 4.6, 0.0, 24.0
    T, M1, CL = 0.22, (2.6, 3.2), 3.4
    GW, GAP, YG, YE = 2.0, 0.4, 5.5, 20.5
    _soi_pd_base(m, X0, X1, Y0, Y1)
    feed = Polygon([(-0.25, 0.0), (0.25, 0.0), (0.25, 1.5), (GW / 2, 4.0), (-GW / 2, 4.0), (-0.25, 1.5)])
    m.prism(feed, 0.0, T, "si", 2)
    m.box(-GW / 2, GW / 2, 4.0, YE + 0.5, 0.0, T, "charge", 2)
    for sgn in (-1, 1):
        m.box(*sorted((sgn * GW / 2, sgn * (GW / 2 + GAP))), 4.0, YE + 0.5, 0.0, T, "mult", 2)
        m.box(*sorted((sgn * (GW / 2 + GAP), sgn * (GW / 2 + GAP + 1.4))), 4.0, YE + 0.5, 0.0, T, "nn", 2)
    m.box(-GW / 2 + 0.05, GW / 2 - 0.05, YG, YE, T, T + 0.42, "gei", 3)
    m.box(-GW / 2 + 0.10, GW / 2 - 0.10, YG, YE, T + 0.42, T + 0.5, "pgecap", 3)
    xn = GW / 2 + GAP + 0.7
    for xm, z0, ya, yb in ((-xn, T, YG, YE), (xn, T, YG, YE), (0.0, T + 0.5, YG + 1.5, YE - 1.5)):
        _plug_row(m, xm, ya, yb, z0, M1[0], 4)
        m.box(xm - 0.5, xm + 0.5, ya - 0.5, yb + 0.5, M1[0], M1[1], "metal1", 4)
    area = sbox(X0, Y0, X1, Y1)
    w = GW / 2 + GAP + 1.4
    si = feed.union(sbox(-w, 4.0, w, YE + 0.5))
    ge = sbox(-GW / 2 + 0.05, YG, GW / 2 - 0.05, YE)
    m.prism(area.difference(si), 0.0, T, "cladx", 4)
    m.prism(area.difference(ge), T, T + 0.5, "cladx", 4)
    m.prism(area, T + 0.5, CL, "cladx", 4)
    return m.export(0.7, dict(
        title="Germanium-on-silicon avalanche photodiode", short="Ge/Si APD",
        blurb="A waveguide SACM APD with lateral multiplication regions, the type Martinez et al. (2016) built, and Section 22.5's way of combining the two materials. The light is absorbed in undoped germanium on a silicon charge layer, which keeps the field in the germanium low. The holes leave through the p⁺⁺ germanium cap; the electrons drop into the silicon and cross a 0.4 µm undoped gap to the n⁺⁺ strips on either side, where the high field multiplies them. Silicon's small ionisation ratio, k ≈ 0.1, keeps the excess noise low.",
        orbit="-50deg 62deg 80%", credit=PD_CREDIT))


if __name__ == "__main__":
    import sys
    OUT.mkdir(parents=True, exist_ok=True)
    ALL = {"ridge": ridge, "bh": bh, "hetero": hetero, "soa": soa, "vcsel": vcsel, "soi": soi, "heater": heater, "pn": pn, "ge": gepd,
           "qddfb": qddfb, "rsoa": rsoa, "gelat": gelat, "gesic": gesic, "geapd": geapd}
    names = sys.argv[1:] or list(ALL)                 # name some models to export only those; the manifest keeps the others
    man = ROOT / "_data" / "stacks3d.json"
    old = {e["slug"]: e for e in json.loads(man.read_text(encoding="utf-8"))} if man.exists() else {}
    new = {}
    for n in names:
        e = ALL[n]()
        e.setdefault("credit", "Generic, illustrative stack drawn for this tutorial (not any company's process); thicknesses to scale, length and width cut short.")
        new[e["slug"]] = e
    order = list(old) + [k for k in new if k not in old]
    entries = [new.get(k, old.get(k)) for k in order]
    man.write_text(json.dumps(entries, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("wrote _data/stacks3d.json:", ", ".join(order))
