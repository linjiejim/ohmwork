"""
Espressif's ESP32-DevKitC V4 PCB layout (a PDF print of the layers) → the compact JSON the teardown lesson's
3D board is drawn from, in the same shape as eagle-board3d.py writes (src/widgets/boards/three/types.ts).

    python3 -I scripts/boards/esp32-pdf-board3d.py <esp32_devkitc_v4_pcb_layout.pdf> <out.json> \
        [--dxf esp32_devkitc_v4_dimensions.dxf] [--debug]

Sources (© Espressif, no licence stated; only facts are taken: outline, positions, copper geometry):
  esp32_devkitc_v4_pcb_layout.pdf   six vector pages, one layer set each (colours as Altium printed them):
      0  top copper with its pour (red)            1  top copper: pads and traces only (red)
      2  bottom copper with its pour (green)       3  bottom copper: pads and traces only (green)
      4  top silkscreen (grey), top pads (red), assembly outlines (orange)
      5  bottom silkscreen (cyan), vias and through-hole pads (green)
    Every page also carries invisible text: each reference designator centred on its part, and each pad
    named "<ref>x<pad>" at the pad's centre. That is how parts and pads are found.
  esp32_devkitc_v4_dimensions.dxf   the dimension drawing: board 27.94 × 48.26 mm, header rows 25.40 mm
    apart, module 18.00 mm wide and 6.04 mm past the board edge. Used to scale the PDF (optional; the same
    numbers are the defaults) and to check it.

What comes out, in millimetres, board coordinates (x right, y up, origin at the board's lower left):
  The layout draws the board upright (antenna up, USB down). The lesson's map has the USB on the left and
  the module on the right, so the board is turned a quarter turn clockwise: portrait (X, Y) → (Y, 27.94 − X).
  outline   the board edge (the rounded rectangle on every page)
  holes     none: the DevKitC V4 has no mounting holes
  pads      [x, y, w, h, rot°, shape, side, drill, net]; SMD lands from page 1, the header and USB-shell
            through-hole pads from the circles and slots on pages 1 and 3. Drills are not in the print:
            1.0 mm for the header pins, 0.6 mm for the USB shell slots (typical, approximate); the USB
            socket's two 0.6 mm locating pegs are written as plain holes the size of their circles.
            The unused footprint of the longer ESP32-WROVER module (U3) shares the module's lands and adds
            a few more beyond its end: they stay, bare, as the layout has them.
  vias      [x, y, diameter, drill, net]; the small circles on page 0 that aren't pads. Drill = half the
            diameter (not in the print; approximate).
  traces    [net, side, width, x1, y1, x2, y2]; every stroked segment on pages 1 and 3.
  pours     the filled regions on pages 0 and 2 with their real clearances. A region with holes is written
            as one ring: the outer edge, then each hole joined to it by a zero-width slit, holes running the
            other way round, so a nonzero fill leaves them empty.
  silk      top: the grey strokes on page 4 and its pin labels; bottom: the cyan labels on page 5.
  parts     [ref, value, package, x, y, rot°, side, [x0, y0, x1, y1]]: position from the pads (or, for the
            module and the USB socket, from their outlines), rotation from the pad pattern (PORTRAIT_ROT below,
            checked against the silkscreen), values from Espressif's schematic as the lesson reads it.
  nets      a PDF carries no net names: every net is −1 and `nets` is empty.

Reads the files only; runs nothing from them. Needs PyMuPDF (fitz).
"""
import argparse
import json
import math

import fitz

TOP, BOTTOM, BOTH = 0, 1, 2
# the board, as Espressif's dimension drawing gives it (portrait: 27.94 wide, 48.26 tall)
BOARD_W, BOARD_H = 27.94, 48.26
PAGE_TOP_POUR, PAGE_TOP, PAGE_BOTTOM_POUR, PAGE_BOTTOM, PAGE_TOP_SILK, PAGE_BOTTOM_SILK = range(6)

RED = (1.0, 0.0, 0.0)
GREEN = (0.0, 0.502, 0.0)
GREY = (0.7529, 0.7529, 0.7529)
CYAN = (0.0, 0.7529, 0.7529)
ORANGE = (1.0, 0.6784, 0.3569)
YELLOW = (1.0, 1.0, 0.0)

# values from the schematic (esp32_devkitc_v4_sch.pdf, Feb 2020) as the lesson's walk-throughs give them;
# parts the lesson doesn't discuss keep an empty value rather than a guess
VALUES = {
    "D2": "ESP32-WROOM-32E", "U1": "CP2102N", "U2": "AMS1117-3.3", "D3": "BAT760", "D1": "red",
    "D4": "LESD5D5.0", "D5": "LESD5D5.0", "D6": "LESD5D5.0", "Q1": "SS8050", "Q2": "SS8050",
    "C1": "22 μF", "C3": "22 μF", "C21": "22 μF", "C22": "0.1 μF", "C9": "0.1 μF", "C14": "0.1 μF", "C15": "NC",
    "R2": "2 kΩ", "R11": "10 kΩ", "R17": "0 Ω", "R18": "0 Ω", "R21": "10 kΩ", "R22": "10 kΩ",
    "R25": "22.1 kΩ", "R26": "47.5 kΩ", "SW1": "BOOT", "SW2": "EN", "J1": "Micro USB", "J2": "1×19", "J3": "1×19",
}

# package per part (sizes are in the scene's look, from datasheets)
PACKAGES = {
    "D2": "ESP32-WROOM-32E", "U1": "QFN28", "U2": "SOT223", "Q1": "SOT23", "Q2": "SOT23",
    "D3": "SOD323", "D4": "SOD523", "D5": "SOD523", "D6": "SOD523", "D1": "LED0603",
    "SW1": "SW-3X4", "SW2": "SW-3X4", "J1": "MICRO-USB", "J2": "HDR-1X19", "J3": "HDR-1X19",
}
# U3 is the footprint for the longer ESP32-WROVER module, sharing D2's pads; on a WROOM-32E board it's empty
NOT_PLACED = {"U3"}
# through-hole headers: on the DevKitC the male headers are soldered with their plastic under the board
SIDE = {"J2": BOTTOM, "J3": BOTTOM}

# rotation in the upright layout, by how the pads and silkscreen sit (the package's own frame: pin 1 or the
# first pad toward −x, as eagle packages are drawn):
#   D2  antenna end up (+y)                     U1  pin 1 at the top-right corner, pins run anticlockwise
#   U2  pins 1–3 on the left, the tab right     Q1  pins 1, 2 up, pin 3 down     Q2  pins 1, 2 down, pin 3 up
#   J1  the opening down, at the board edge     J2, J3 pin 1 at the top (antenna end)
#   D3  cathode left (the silk triangle points left)
PORTRAIT_ROT = {"D2": 0, "U1": 270, "U2": 270, "Q1": 180, "Q2": 0, "J1": 180, "J2": 270, "J3": 270, "D3": 0}


def close(a, b, eps=0.05):
    return all(abs(x - y) <= eps for x, y in zip(a, b))


def r3(v):
    return round(float(v), 3)


class Frame:
    """PDF points → board millimetres, turned so the USB end is on the left."""

    def __init__(self, outline_rect):
        self.x0, self.y0, self.x1, self.y1 = outline_rect
        self.sx = BOARD_W / (self.x1 - self.x0)
        self.sy = BOARD_H / (self.y1 - self.y0)

    def portrait(self, px, py):
        return (px - self.x0) * self.sx, (self.y1 - py) * self.sy

    def __call__(self, px, py):
        X, Y = self.portrait(px, py)
        return Y, BOARD_W - X

    def length(self, pt):
        return pt * (self.sx + self.sy) / 2

    def direction(self, dx, dy):
        """A direction on the page (y down) as a direction on the turned board (y up)."""
        return -dy, -dx


def bezier(p0, p1, p2, p3, n=6):
    out = []
    for k in range(1, n + 1):
        t = k / n
        u = 1 - t
        out.append((u**3 * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t**3 * p3.x, u**3 * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t**3 * p3.y))
    return out


def segments(drawing):
    """Each item of a vector drawing as a polyline of page points."""
    for it in drawing["items"]:
        if it[0] == "l":
            yield [(it[1].x, it[1].y), (it[2].x, it[2].y)]
        elif it[0] == "c":
            yield [(it[1].x, it[1].y)] + bezier(*it[1:5])
        elif it[0] == "qu":
            q = it[1]
            yield [(q.ul.x, q.ul.y), (q.ur.x, q.ur.y), (q.lr.x, q.lr.y), (q.ll.x, q.ll.y), (q.ul.x, q.ul.y)]
        elif it[0] == "re":
            r = it[1]
            yield [(r.x0, r.y0), (r.x1, r.y0), (r.x1, r.y1), (r.x0, r.y1), (r.x0, r.y0)]


def rings(drawing):
    """A filled path's subpaths: a new ring starts wherever an item doesn't begin where the last one ended."""
    out = []
    for seg in segments(drawing):
        if out and math.dist(out[-1][-1], seg[0]) < 0.02:
            out[-1] += seg[1:]
        else:
            out.append(list(seg))
    for r in out:
        if len(r) > 2 and math.dist(r[0], r[-1]) < 0.02:
            r.pop()
    return [r for r in out if len(r) >= 3]


def area(ring):
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1])) / 2


def inside(pt, ring):
    x, y = pt
    hit = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            hit = not hit
    return hit


def keyhole(outer, holes):
    """One ring for a region with holes: holes wound against the outer edge, each joined by a there-and-back slit."""
    sign = 1 if area(outer) > 0 else -1
    pts = outer + [outer[0]]
    for h in holes:
        h = h if area(h) * sign < 0 else list(reversed(h))
        pts += h + [h[0], outer[0]]
    return pts


def simplify(pts, tol):
    """Douglas–Peucker on an open polyline: drop points that stray less than `tol` from the line kept."""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy)
    far, at = -1.0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        d = abs(dy * (px - x1) - dx * (py - y1)) / norm if norm > 1e-9 else math.dist((px, py), (x1, y1))
        if d > far:
            far, at = d, i
    if far <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[: at + 1], tol)[:-1] + simplify(pts[at:], tol)


def simplify_ring(ring, tol=0.015):
    # split the closed ring at its point farthest from the start, so neither half is degenerate
    far = max(range(len(ring)), key=lambda i: math.dist(ring[0], ring[i]))
    a = simplify(ring[: far + 1], tol)
    b = simplify(ring[far:] + [ring[0]], tol)
    return a[:-1] + b[:-1]


def regions(drawing, frame):
    """Split a fill into regions (an outer ring and the holes in it), in board millimetres."""
    rs = [simplify_ring([frame(x, y) for x, y in r]) for r in rings(drawing)]
    rs = [r for r in rs if len(r) >= 3]
    rs.sort(key=lambda r: -abs(area(r)))
    depth, parent = [], []
    for i, r in enumerate(rs):
        owners = [j for j in range(i) if inside(r[0], rs[j])]
        p = owners[-1] if owners else None
        parent.append(p)
        depth.append(0 if p is None else depth[p] + 1)
    out = []
    for i, r in enumerate(rs):
        if depth[i] % 2 == 0:
            out.append(keyhole(r, [rs[j] for j in range(len(rs)) if parent[j] == i]))
    return out


def colour_is(c, ref):
    return c is not None and all(abs(a - b) < 0.01 for a, b in zip(c, ref))


def within(rect, board, margin=0.6):
    return rect.x0 >= board[0] - margin and rect.x1 <= board[2] + margin and rect.y0 >= board[1] - margin and rect.y1 <= board[3] + margin


def spans(page):
    for b in page.get_text("rawdict")["blocks"]:
        for line in b.get("lines", []):
            for s in line["spans"]:
                text = "".join(c["c"] for c in s["chars"])
                yield text, fitz.Rect(s["bbox"]), s["size"], line["dir"], s["font"]


def dxf_dimensions(path):
    """The measured values of the DIMENSION entities in a DXF (group code 42)."""
    lines = [l.strip() for l in open(path, encoding="latin-1").read().split("\n")]
    out, in_dim = [], False
    for code, val in zip(lines[0::2], lines[1::2]):
        if code == "0":
            in_dim = val == "DIMENSION"
        elif in_dim and code == "42":
            out.append(float(val))
    return out


def main():
    global BOARD_W, BOARD_H
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("out")
    ap.add_argument("--dxf")
    ap.add_argument("--debug", action="store_true")
    args = ap.parse_args()

    if args.dxf:
        dims = [round(d, 2) for d in dxf_dimensions(args.dxf)]
        print("dimension drawing:", dims)
        assert 27.94 in dims and 48.26 in dims, "the dimension drawing no longer gives a 27.94 × 48.26 mm board"

    doc = fitz.open(args.pdf)
    assert len(doc) == 6, "expected the six-page layout print"
    pages = [doc[i].get_drawings() for i in range(6)]

    # ── the board edge, which also fixes the scale ──
    edge = next(d for d in pages[PAGE_TOP] if colour_is(d.get("color"), YELLOW))
    board = (edge["rect"].x0, edge["rect"].y0, edge["rect"].x1, edge["rect"].y1)
    frame = Frame(board)
    outline = []
    for seg in segments(edge):
        for x, y in seg if not outline else seg[1:]:
            p = frame(x, y)
            if not outline or math.dist(p, outline[-1]) > 0.01:
                outline.append(p)
    if math.dist(outline[0], outline[-1]) < 0.01:
        outline.pop()
    print(f"scale {1 / frame.sx:.4f} × {1 / frame.sy:.4f} pt/mm")

    # ── pads ──
    pads = []

    def add_pad(x, y, w, h, shape, side, drill):
        row = [r3(x), r3(y), r3(w), r3(h), 0, shape, side, r3(drill), -1]
        if not any(close(row[:4], p[:4], 0.02) and p[6] == side for p in pads):
            pads.append(row)

    def box_mm(rect):
        (ax, ay), (bx, by) = frame(rect.x0, rect.y0), frame(rect.x1, rect.y1)
        return (ax + bx) / 2, (ay + by) / 2, abs(bx - ax), abs(by - ay)

    for d in pages[PAGE_TOP]:
        r = d["rect"]
        if r.width < 0.5 or r.height < 0.5 or not colour_is(d.get("fill"), RED):
            continue
        kinds = {it[0] for it in d["items"]}
        if d["type"] == "f" and kinds == {"l"}:
            # an SMD land: a filled quad (all of them are square to the board)
            x, y, w, h = box_mm(r)
            add_pad(x, y, w, h, "rect", TOP, 0)
        elif d["type"] == "fs" and kinds == {"c"}:
            x, y, w, h = box_mm(r)
            if w > 1.2:
                add_pad(x, y, w, h, "round", BOTH, 1.0)  # header pin, 1.5 mm pad
            else:
                add_pad(x, y, w, h, "round", BOTH, w)  # the USB socket's locating pegs: plain holes
        elif d["type"] == "fs" and kinds == {"c", "l"} and (d.get("width") or 0) < 0.5:
            x, y, w, h = box_mm(r)
            add_pad(x, y, w, h, "long", BOTH, 0.6)  # the USB shell's slotted legs
    # check: the bottom print has the same through-hole pads and no lands of its own
    bottom_round = [d for d in pages[PAGE_BOTTOM] if d["type"] == "fs" and colour_is(d.get("fill"), GREEN) and d["rect"].width > 0.5]
    print(f"through-hole on the bottom print: {len(bottom_round)}, on the top: {sum(1 for p in pads if p[6] == BOTH)}")

    # ── vias: the circles on the pour page that aren't pads ──
    vias = []
    for d in pages[PAGE_TOP_POUR]:
        if d["type"] != "fs" or not colour_is(d.get("fill"), RED) or {it[0] for it in d["items"]} != {"c"}:
            continue
        x, y, w, _ = box_mm(d["rect"])
        if any(math.dist((x, y), p[:2]) < 0.05 for p in pads):
            continue
        vias.append([r3(x), r3(y), r3(w), r3(w / 2), -1])

    # ── traces ──
    traces = []
    for page, colour, side in ((PAGE_TOP, RED, TOP), (PAGE_BOTTOM, GREEN, BOTTOM)):
        for d in pages[page]:
            if d["type"] != "s" or not colour_is(d.get("color"), colour) or (d.get("width") or 0) < 0.5:
                continue
            width = frame.length(d["width"])
            for seg in segments(d):
                for a, b in zip(seg, seg[1:]):
                    (x1, y1), (x2, y2) = frame(*a), frame(*b)
                    if math.dist((x1, y1), (x2, y2)) > 1e-3:
                        traces.append([-1, side, r3(width), r3(x1), r3(y1), r3(x2), r3(y2)])

    # ── pours, with their real clearances ──
    pours = []
    for page, colour, side in ((PAGE_TOP_POUR, RED, TOP), (PAGE_BOTTOM_POUR, GREEN, BOTTOM)):
        seen = []
        for d in pages[page]:
            if d["type"] != "fs" or not colour_is(d.get("fill"), colour) or abs((d.get("width") or 0) - 1.14) > 0.05:
                continue
            key = tuple(round(v, 1) for v in d["rect"])
            if key in seen:
                continue
            seen.append(key)
            for pts in regions(d, frame):
                pours.append({"net": -1, "side": side, "isolate": 0, "pts": [[round(x, 2), round(y, 2)] for x, y in pts]})

    # ── silkscreen ──
    silk_lines, silk_circles, texts = [[], []], [[], []], []
    for d in pages[PAGE_TOP_SILK]:
        if d["type"] != "s" or not colour_is(d.get("color"), GREY) or (d.get("width") or 0) < 0.5 or not within(d["rect"], board):
            continue
        width = frame.length(d["width"])
        for seg in segments(d):
            for a, b in zip(seg, seg[1:]):
                (x1, y1), (x2, y2) = frame(*a), frame(*b)
                if math.dist((x1, y1), (x2, y2)) > 1e-3:
                    silk_lines[TOP].append([r3(x1), r3(y1), r3(x2), r3(y2), r3(width)])
    for page, colour, side in ((PAGE_TOP_SILK, GREY, TOP), (PAGE_BOTTOM_SILK, CYAN, BOTTOM)):
        # the printed labels are filled glyph outlines with the same text laid invisibly over them: keep a text
        # where glyphs were printed, and draw it as text
        glyphs = [d["rect"] for d in pages[page] if "f" in d["type"] and colour_is(d.get("fill"), colour) and within(d["rect"], board)]
        for text, rect, size, (dx, dy), font in spans(doc[page]):
            text = text.strip()
            if not text or not within(rect, board) or not any(rect.intersects(g) for g in glyphs):
                continue
            ax, ay = frame.direction(dx, dy)
            rot = math.degrees(math.atan2(ay, ax)) if side == TOP else math.degrees(math.atan2(-ay, -ax))
            x, y, _, _ = box_mm(rect)
            # the painter sets its font at 1.25 × size (EAGLE's size is about the cap height)
            texts.append({"x": r3(x), "y": r3(y), "size": r3(frame.length(size) / 1.25), "rot": round(rot % 360, 1), "side": side, "text": text, "align": "center"})

    # ── parts: invisible designators and pad names ──
    names = [(t, r) for t, r, *_ in spans(doc[PAGE_TOP_POUR]) if t.strip()]
    refs = {t: r for t, r in names if "x" not in t and t[0].isalpha() and t[-1].isdigit()}
    pad_of = {}
    for t, r in names:
        ref, _, num = t.rpartition("x")
        if ref in refs and num.isdigit():
            c = ((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)
            pad_of.setdefault(ref, {})[int(num)] = frame(*c)

    # the module: its 18 × 25.5 mm outline on the assembly layer (orange), antenna end past the board edge
    module = next(d["rect"] for d in pages[PAGE_TOP_SILK] if colour_is(d.get("color"), ORANGE) and {it[0] for it in d["items"]} == {"qu"} and abs(frame.length(d["rect"].width) - 18.0) < 0.2)
    # the USB socket: its silkscreen outline, the grey strokes inside the box of its (invisible) designator
    j1 = refs["J1"] + (-1, -1, 1, 1)
    usb = [d["rect"] for d in pages[PAGE_TOP_SILK] if colour_is(d.get("color"), GREY) and (d.get("width") or 0) > 0.5 and d["rect"] in j1]
    usb_box = fitz.Rect(min(r.x0 for r in usb), min(r.y0 for r in usb), max(r.x1 for r in usb), max(r.y1 for r in usb))
    print(f"USB socket outline {frame.length(usb_box.width):.2f} × {frame.length(usb_box.height):.2f} mm, front {frame.length(usb_box.y1 - board[3]):.2f} mm past the board edge")
    print(f"module {frame.length(module.width):.2f} × {frame.length(module.height):.2f} mm, {frame.length(board[1] - module.y0):.2f} mm past the board edge")

    parts = []
    for ref in sorted(refs, key=lambda r: (r[0], int("".join(ch for ch in r if ch.isdigit())))):
        if ref in NOT_PLACED:
            continue
        # each pad name sits roughly on its pad: take the centre of the land itself
        mine = {}
        for num, c in pad_of.get(ref, {}).items():
            near = min(pads, key=lambda p: math.dist(c, p[:2]))
            mine[num] = tuple(near[:2]) if math.dist(c, near[:2]) < 0.6 else c
        if ref == "D2":
            x, y, _, _ = box_mm(module)
        elif ref == "J1":
            x, y, _, _ = box_mm(usb_box)
        elif mine:
            xs, ys = [p[0] for p in mine.values()], [p[1] for p in mine.values()]
            x, y = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        else:
            x, y, _, _ = box_mm(refs[ref])
        # rotation: from the table, or for two-pad parts along the line from pad 1 to pad 2
        if ref in PORTRAIT_ROT:
            rot = (PORTRAIT_ROT[ref] - 90) % 360
        elif 1 in mine and 2 in mine:
            (x1, y1), (x2, y2) = mine[1], mine[2]
            rot = round(math.degrees(math.atan2(y2 - y1, x2 - x1)) / 90) * 90 % 360
        else:
            rot = 0
        # the extent in the package's own frame: its pads, or the module's outline
        a = math.radians(-rot)
        local = [((px - x) * math.cos(a) - (py - y) * math.sin(a), (px - x) * math.sin(a) + (py - y) * math.cos(a)) for px, py in mine.values()]
        if ref == "D2":
            box = [-9.0, -12.75, 9.0, 12.75]
        elif local:
            box = [r3(min(p[0] for p in local) - 0.3), r3(min(p[1] for p in local) - 0.3), r3(max(p[0] for p in local) + 0.3), r3(max(p[1] for p in local) + 0.3)]
        else:
            box = [-0.5, -0.5, 0.5, 0.5]
        # two-pad chips: 0402 lands sit 1.0 mm apart, 0603 lands 1.65 mm
        pkg = PACKAGES.get(ref) or ({"C": "C", "R": "R"}.get(ref[0], "") + ("0402" if local and max(abs(p[0]) for p in local) < 0.7 else "0603"))
        parts.append([ref, VALUES.get(ref, ""), pkg, r3(x), r3(y), rot, SIDE.get(ref, TOP), box])
        if args.debug:
            print(f"  {ref:4} {pkg:16} ({x:6.2f}, {y:6.2f}) rot {rot:3}  pads {len(mine):2}  box {box}  text at {tuple(round(v, 2) for v in box_mm(refs[ref])[:2])}")

    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    out = {
        "id": "esp32-devkitc",
        "size": {"w": r3(max(xs) - min(xs)), "h": r3(max(ys) - min(ys)), "t": 1.6},
        "origin": [r3(min(xs)), r3(min(ys))],
        "outline": [[r3(x), r3(y)] for x, y in outline],
        "holes": [],
        "nets": [],
        "parts": parts,
        "pads": pads,
        "vias": vias,
        "traces": traces,
        "pours": pours,
        "silk": {"lines": silk_lines, "circles": silk_circles, "texts": texts},
    }
    with open(args.out, "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{args.out}: {len(parts)} parts, {len(pads)} pads, {len(traces)} traces, {len(vias)} vias, {len(pours)} pours "
          f"({sum(len(p['pts']) for p in pours)} points), {sum(map(len, silk_lines))} silk lines, {len(texts)} texts")


if __name__ == "__main__":
    main()
