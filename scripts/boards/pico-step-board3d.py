"""
Raspberry Pi Pico (Rev3): the official STEP model and BOM → the compact JSON the teardown lesson's 3D board is drawn from.

    uv run --with build123d --with openpyxl python -I scripts/boards/pico-step-board3d.py \\
        Pico-R3.step RPI-PICO_PCB-R3_BOM-R3-PUBLIC.xlsx src/widgets/boards/pico/board3d.json

Both files are Raspberry Pi's, released openly with no limitations (LICENSE.txt in the design-files zip). The
output has the same fields as scripts/boards/eagle-board3d.py writes (see there, and
src/widgets/boards/three/types.ts), in millimetres, board coordinates x right, y up, origin at the lower left.

What comes from where:

  outline   the board solid cut at mid-thickness: the 21 × 51 mm rectangle with its rounded corners and the
            43 half-holes of the castellations (40 on the long edges, 3 for SWD on the short edge)
  holes     the four 2.1 mm mounting holes (the 2.1 mm circles in that cut)
  pads      the copper the model carries as faces on the board's top and bottom: the 40 edge pads and the
            3 SWD pads (each a plated hole plus a land running out to the half-hole; the ground pads are
            square, the rest round at the inner end) and the ring round each mounting hole. All are on both
            sides. The model has no SMD lands and no test points, so neither does this file.
  parts     the model's components, matched to the BOM by maker and checked against the BOM's sizes
  nets, traces, vias, pours, silk    empty: the model carries no copper and no printing

The model has the board lying in its x–z plane with y up, the USB end at z = −51. The board is turned a
quarter turn here so it lies landscape with the USB on the left, as the lesson's block diagram has it:
board x = z + 51, board y = x. (A rotation, so the top is still seen from above, not mirrored.) Pin 1 (GP0)
ends up at the lower left, pin 40 (VBUS) at the upper left, the SWD pads on the right.

The STEP names its components by maker, not by reference, so two calls rest on the layout rather than on
the file, and are written down here:
  C1 / C2   the BOM's two 47 µF 2012 parts, both Murata. U2 sits between them with L1 beside it; the one
            next to D1 (whose output is VSYS) is taken as C1, the VSYS input, the other as C2, the 3V3 output.
  U1        a 7 × 7 mm block with no pin-1 mark. The flash U3 (QSPI, pins 51–56) is off its USB-end corner on
            the pin-1 side, the crystal X1 (XIN / XOUT, pins 20–21) off the opposite edge and the USB lines
            (pins 46–47) face the USB connector, which puts pin 1 at the corner nearest U3: rot 90 here.
Every other part's rotation only says which way its long side runs, which the model does give.

Reads the files, runs nothing from them.
"""
import argparse
import json
import math

TOP, BOTTOM, BOTH = 0, 1, 2

# STEP component (by the maker in its name) → BOM reference, and what the BOM row must say to match
STEP_PARTS = {
    "PICO_REF_MICROCONTROLLER": ("U1", lambda row: row["Part"] == "RP2040"),
    "PICO_RICHTEK": ("U2", lambda row: row["Manufacturer"] == "Richtek"),
    "PICO_WINBOND": ("U3", lambda row: row["Manufacturer"] == "Winbond"),
    "PICO_AEL": ("X1", lambda row: row["Manufacturer"] == "AEL"),
    "PICO_BOURNS": ("L1", lambda row: row["Manufacturer"] == "Bourns"),
    "PICO_DIODES": ("Q1", lambda row: row["Manufacturer"] == "Diodes Inc."),
    "PICO_REF_ONSEMI": ("D1", lambda row: row["Manufacturer"] == "OnSemi"),
    "PICO_REF_LED": ("D2", lambda row: "LED" in row["Description"]),
    "PICO_REF_SWITCH": ("SW1", lambda row: "switch" in row["Description"].lower()),
    "PICO_REF_USB": ("J1", lambda row: "uUSB" in row["Description"]),
    "PICO_MURATA": (("C1", "C2"), lambda row: row["Manufacturer"] == "Murata"),
}
# rotations the model can't give by itself (see above); everything else: 0 if its long side runs along x, else 90
ROTATION = {"U1": 90, "U2": 0, "J1": 0}


def r3(v):
    return round(float(v), 3)


def read_bom(path):
    """Reference → the BOM row as a dict (Part, Package, Size, Manufacturer, Description…)."""
    import openpyxl

    sheet = openpyxl.load_workbook(path, read_only=True, data_only=True).worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    head = [str(h) for h in rows[0]]
    out = {}
    for values in rows[1:]:
        if not values or values[2] is None:
            continue
        row = {h: ("" if v is None else str(v)) for h, v in zip(head, values)}
        for ref in row["Reference"].split(","):
            out[ref.strip()] = row
    return out


def bom_size(row):
    """'2.0x1.25x1.25mm' → sorted footprint (two largest of l, w; the BOM gives l × w × h)."""
    s = row["Size"].replace("mm", "")
    if not s or "x" not in s:
        return None
    dims = [float(v) for v in s.split("x")]
    return sorted(dims[:2])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("step")
    ap.add_argument("bom")
    ap.add_argument("out")
    args = ap.parse_args()

    from build123d import Face, Plane, import_step
    from OCP.BRepAdaptor import BRepAdaptor_Curve, BRepAdaptor_Surface
    from OCP.BRepTools import BRepTools_WireExplorer
    from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Line, GeomAbs_Plane
    from OCP.TopAbs import TopAbs_REVERSED

    bom = read_bom(args.bom)
    root = import_step(args.step)
    assembly = root.children[0]
    board = next(k for k in assembly.children if k.label.startswith("PICO_REF_BOARD"))
    bb = board.bounding_box()
    x0, z0 = bb.min.X, bb.min.Z
    y_top, y_bottom = bb.max.Y, bb.min.Y
    thickness = y_top - y_bottom

    def to_board(x, z):
        return (z - z0, x - x0)

    def wire_points(wire, step=0.15):
        """The wire as a polyline in board coordinates, arcs sampled about every `step` mm."""
        pts = []
        exp = BRepTools_WireExplorer(wire.wrapped)
        while exp.More():
            edge = exp.Current()
            curve = BRepAdaptor_Curve(edge)
            a, b = curve.FirstParameter(), curve.LastParameter()
            if curve.GetType() == GeomAbs_Line:
                n = 1
            else:
                length = abs(b - a) * (curve.Circle().Radius() if curve.GetType() == GeomAbs_Circle else 1)
                n = max(2, math.ceil(length / step))
            params = [a + (b - a) * k / n for k in range(n + 1)]
            if edge.Orientation() == TopAbs_REVERSED:
                params.reverse()
            for p in params[:-1]:
                v = curve.Value(p)
                pts.append(to_board(v.X(), v.Z()))
            exp.Next()
        return pts

    def circles(wire):
        """The circles a wire is made of: [(cx, cy, r)] in board coordinates."""
        out = []
        exp = BRepTools_WireExplorer(wire.wrapped)
        while exp.More():
            curve = BRepAdaptor_Curve(exp.Current())
            if curve.GetType() == GeomAbs_Circle:
                c = curve.Circle()
                out.append((*to_board(c.Location().X(), c.Location().Z()), c.Radius()))
            exp.Next()
        return out

    # ── the outline and the holes: the board cut at mid-thickness ──
    cut = Face.make_rect(200, 200, Plane(origin=(bb.center().X, (y_top + y_bottom) / 2, bb.center().Z), x_dir=(1, 0, 0), z_dir=(0, 1, 0)))
    section = max(board.intersect(cut).faces(), key=lambda f: f.area)
    outline = wire_points(section.outer_wire())
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    width, height = max(xs) - min(xs), max(ys) - min(ys)
    holes, drills = [], []
    for inner in section.inner_wires():
        cs = circles(inner)
        cx, cy, r = cs[0]
        if r > 0.9:
            holes.append({"x": r3(cx), "y": r3(cy), "d": r3(2 * r)})
        else:
            drills.append((cx, cy, r))

    # ── pads: the copper faces on the top and bottom of the board ──
    def copper(y):
        faces = []
        for f in board.faces():
            if BRepAdaptor_Surface(f.wrapped).GetType() != GeomAbs_Plane:
                continue
            fb = f.bounding_box()
            if abs(fb.min.Y - y) < 1e-6 and abs(fb.max.Y - y) < 1e-6:
                faces.append(f)
        # the largest is the bare board around them
        faces.sort(key=lambda f: f.area)
        return faces[:-1]

    def pad_rows(face):
        fb = face.bounding_box()
        (bx0, by0), (bx1, by1) = to_board(fb.min.X, fb.min.Z), to_board(fb.max.X, fb.max.Z)
        bx0, bx1 = sorted((bx0, bx1))
        by0, by1 = sorted((by0, by1))
        inner = [c for w in face.inner_wires() for c in circles(w)]
        outer = circles(face.outer_wire())
        if not inner:
            raise SystemExit(f"pad without a hole at {bx0:.2f}, {by0:.2f}")
        hx, hy, hr = inner[0]
        if hr > 0.9:
            # the ring round a mounting hole
            return [[r3(hx), r3(hy), r3(bx1 - bx0), r3(by1 - by0), 0, "round", None, r3(2 * hr), -1]]
        # an edge pad: a land from the board edge in to the plated hole, round or square at its inner end
        w_along_x = bx1 - bx0 < by1 - by0  # the land runs along y (long edges) or along x (the SWD end)
        size = (bx1 - bx0) if w_along_x else (by1 - by0)
        rounded = any(abs(r - size / 2) < 0.02 for _, _, r in outer)
        if w_along_x:
            edge_y = 0.0 if abs(by0) < 0.01 else height
            span = abs(hy - edge_y) if rounded else (by1 - by0)
            cy = (hy + edge_y) / 2 if rounded else (by0 + by1) / 2
            land = [r3(hx), r3(cy), r3(size), r3(span), 0, "rect", None, 0, -1]
        else:
            edge_x = width if abs(bx1 - width) < 0.01 else 0.0
            span = abs(hx - edge_x) if rounded else (bx1 - bx0)
            cx = (hx + edge_x) / 2 if rounded else (bx0 + bx1) / 2
            land = [r3(cx), r3(hy), r3(span), r3(size), 0, "rect", None, 0, -1]
        ring = [r3(hx), r3(hy), r3(size), r3(size), 0, "round", None, r3(2 * hr), -1]
        return [land, ring]

    top = [row for f in copper(y_top) for row in pad_rows(f)]
    bottom = [row for f in copper(y_bottom) for row in pad_rows(f)]
    key = lambda p: (p[0], p[1], p[2], p[3], p[5])
    bottom_keys = {key(p) for p in bottom}
    pads = []
    for p in top:
        p[6] = BOTH if key(p) in bottom_keys else TOP
        pads.append(p)
    top_keys = {key(p) for p in top}
    for p in bottom:
        if key(p) not in top_keys:
            p[6] = BOTTOM
            pads.append(p)
    pads.sort(key=lambda p: (p[1] > height / 2, p[0], p[1]))

    # ── the parts ──
    parts = []
    murata = []
    for k in assembly.children:
        name = k.label.replace("_STEP", "")
        if name == "PICO_REF_BOARD":
            continue
        if name not in STEP_PARTS:
            raise SystemExit(f"unknown component in the model: {k.label}")
        ref, check = STEP_PARTS[name]
        kb = k.bounding_box()
        (ax, ay), (bx, by) = to_board(kb.min.X, kb.min.Z), to_board(kb.max.X, kb.max.Z)
        ax, bx = sorted((ax, bx))
        ay, by = sorted((ay, by))
        entry = {"box": (ax, ay, bx, by), "height": kb.max.Y - y_top}
        if isinstance(ref, tuple):
            murata.append((entry, ref, check))
            continue
        parts.append((ref, entry, check))
    # the two 47 µF: C1 (VSYS) is the one next to D1, C2 (3V3) the other (see the note at the top)
    if murata:
        d1 = next(e for r, e, _ in parts if r == "D1")["box"]
        d1c = ((d1[0] + d1[2]) / 2, (d1[1] + d1[3]) / 2)
        murata.sort(key=lambda m: math.dist(d1c, ((m[0]["box"][0] + m[0]["box"][2]) / 2, (m[0]["box"][1] + m[0]["box"][3]) / 2)))
        for (entry, refs, check), ref in zip(murata, murata[0][1]):
            parts.append((ref, entry, check))

    rows = []
    for ref, entry, check in parts:
        row = bom.get(ref)
        if row is None or not check(row):
            raise SystemExit(f"{ref}: the BOM row doesn't match the model's component")
        ax, ay, bx, by = entry["box"]
        lx, ly = bx - ax, by - ay
        expected = bom_size(row)
        if expected and (abs(sorted((lx, ly))[0] - expected[0]) > 0.3 or abs(sorted((lx, ly))[1] - expected[1]) > 0.6):
            print(f"note: {ref} is {lx:.2f} × {ly:.2f} in the model, {row['Size']} in the BOM")
        rot = ROTATION.get(ref, 0 if lx >= ly else 90)
        l, w = (lx, ly) if rot in (0, 180) else (ly, lx)
        package = row["Package"] or row["Manuf. Part No"]
        rows.append([ref, row["Part"], package, r3((ax + bx) / 2), r3((ay + by) / 2), float(rot), TOP, [r3(-l / 2), r3(-w / 2), r3(l / 2), r3(w / 2)]])

    # the castellated footprints are BOM lines too (J0, the 40 edge pads; J2, the 3 SWD pads), fitted with nothing
    def footprint(ref, members):
        row = bom[ref]
        x_lo = min(p[0] - p[2] / 2 for p in members)
        x_hi = max(p[0] + p[2] / 2 for p in members)
        y_lo = min(p[1] - p[3] / 2 for p in members)
        y_hi = max(p[1] + p[3] / 2 for p in members)
        cx, cy = (x_lo + x_hi) / 2, (y_lo + y_hi) / 2
        rows.append([ref, row["Part"], row["Part"], r3(cx), r3(cy), 0.0, TOP, [r3(x_lo - cx), r3(y_lo - cy), r3(x_hi - cx), r3(y_hi - cy)]])

    edge_pads = [p for p in pads if p[7] < 1.5]  # all but the rings round the mounting holes
    footprint("J0", [p for p in edge_pads if p[1] < 3 or p[1] > height - 3])
    footprint("J2", [p for p in edge_pads if 3 <= p[1] <= height - 3])
    rows.sort(key=lambda r: (r[0][0], int("".join(c for c in r[0] if c.isdigit()) or 0)))

    out = {
        "id": "raspberry-pi-pico",
        "size": {"w": r3(width), "h": r3(height), "t": r3(thickness)},
        "origin": [r3(min(xs)), r3(min(ys))],
        "outline": [[r3(x), r3(y)] for x, y in outline],
        "holes": sorted(holes, key=lambda h: (h["x"], h["y"])),
        "nets": [],
        "parts": rows,
        "pads": pads,
        "vias": [],
        "traces": [],
        "pours": [],
        "silk": {"lines": [[], []], "circles": [[], []], "texts": []},
    }
    with open(args.out, "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{args.out}: {width:.2f} × {height:.2f} × {thickness:.2f} mm, {len(outline)} outline points, {len(holes)} holes, "
          f"{len(drills)} plated holes, {len(rows)} parts, {len(pads)} pads")


if __name__ == "__main__":
    main()
