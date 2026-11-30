"""
EAGLE board (.brd, XML) → the compact JSON the teardown lessons' 3D boards are drawn from.

    python3 -I scripts/boards/eagle-board3d.py <board.brd> <out.json> --id arduino-uno

Keeps what a picture of the board needs, in millimetres, board coordinates (x right, y up, origin at the
board's lower left as in the CAD file):

  outline   the board edge (layer 20), arcs flattened
  holes     unplated mounting holes
  pads      every pad and SMD land: [x, y, w, h, rot°, shape, side, drill, net]
  vias      [x, y, diameter, drill, net]
  traces    [net, side, width, x1, y1, x2, y2]
  pours     copper pours: {net, side, pts}
  silk      top / bottom silkscreen lines [x1, y1, x2, y2, width], circles [x, y, r, width], texts
  parts     [ref, value, package, x, y, rot°, side, [x0, y0, x1, y1] the package outline in its own coordinates]

side is 0 for the top, 1 for the bottom, 2 for both (through-hole). Nets are indices into `nets`.
Stdlib only; reads the file, runs nothing from it.
"""
import argparse
import json
import math
import xml.etree.ElementTree as ET

TOP, BOTTOM, BOTH = 0, 1, 2
SILK_TOP, SILK_BOTTOM = {"21", "25"}, {"22", "26"}


def r3(v):
    return round(float(v), 3)


def parse_rot(rot):
    """'MR90' → (90.0, True); 'R180' → (180.0, False); None → (0, False). Ignores the spin flag."""
    if not rot:
        return 0.0, False
    mirror = "M" in rot
    angle = float(rot.replace("M", "").replace("S", "").replace("R", "") or 0)
    return angle, mirror


def arc_points(x1, y1, x2, y2, curve, steps=8):
    """Points along an EAGLE arc from (x1, y1) to (x2, y2) bending `curve` degrees (counter-clockwise positive)."""
    a = math.radians(curve)
    dx, dy = x2 - x1, y2 - y1
    chord = math.hypot(dx, dy)
    if chord == 0 or a == 0:
        return [(x2, y2)]
    radius = chord / (2 * math.sin(a / 2))
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    # centre is on the chord's perpendicular bisector
    h = radius * math.cos(a / 2)
    nx, ny = -dy / chord, dx / chord
    cx, cy = mx + nx * h, my + ny * h
    start = math.atan2(y1 - cy, x1 - cx)
    return [(cx + abs(radius) * math.cos(start + a * k / steps), cy + abs(radius) * math.sin(start + a * k / steps)) for k in range(1, steps + 1)]


class Placement:
    """An element's transform: package coordinates → board coordinates."""

    def __init__(self, x, y, rot):
        self.x, self.y = float(x), float(y)
        self.angle, self.mirror = parse_rot(rot)
        self.cos, self.sin = math.cos(math.radians(self.angle)), math.sin(math.radians(self.angle))

    def point(self, px, py):
        px, py = float(px), float(py)
        if self.mirror:
            px = -px
        return self.x + px * self.cos - py * self.sin, self.y + px * self.sin + py * self.cos

    def turn(self, local_rot):
        """A pad's own rotation, combined with the element's."""
        own, _ = parse_rot(local_rot)
        return ((-own if self.mirror else own) + self.angle) % 360


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("brd")
    ap.add_argument("out")
    ap.add_argument("--id", required=True)
    args = ap.parse_args()

    root = ET.parse(args.brd).getroot()
    board = root.find("drawing/board")
    plain = board.find("plain")

    # board edge: chain the layer-20 wires into one closed outline
    segments = []
    for w in plain.findall("wire"):
        if w.get("layer") != "20":
            continue
        x1, y1, x2, y2 = (float(w.get(k)) for k in ("x1", "y1", "x2", "y2"))
        pts = arc_points(x1, y1, x2, y2, float(w.get("curve"))) if w.get("curve") else [(x2, y2)]
        segments.append([(x1, y1)] + pts)
    outline = segments.pop(0)
    while segments:
        end = outline[-1]
        for i, seg in enumerate(segments):
            if math.dist(seg[0], end) < 0.01:
                outline += seg[1:]
                segments.pop(i)
                break
            if math.dist(seg[-1], end) < 0.01:
                outline += list(reversed(seg))[1:]
                segments.pop(i)
                break
        else:
            raise SystemExit(f"outline does not close at {end}")
    if math.dist(outline[0], outline[-1]) < 0.01:
        outline.pop()
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]

    holes = [{"x": r3(h.get("x")), "y": r3(h.get("y")), "d": r3(h.get("drill"))} for h in plain.findall("hole")]

    # nets, and which pad of which element is on which net
    signals = board.find("signals")
    nets = sorted(s.get("name") for s in signals)
    net_index = {n: i for i, n in enumerate(nets)}
    pad_net = {}
    for s in signals:
        for c in s.findall("contactref"):
            pad_net[(c.get("element"), c.get("pad"))] = net_index[s.get("name")]

    packages = {}
    for lib in board.find("libraries"):
        pk = lib.find("packages")
        if pk is None:
            continue
        for p in pk:
            packages[(lib.get("name"), p.get("name"))] = p

    pads, parts, silk_lines, silk_circles, texts = [], [], [[], []], [[], []], []
    for e in board.find("elements"):
        package = packages[(e.get("library"), e.get("package"))]
        place = Placement(e.get("x"), e.get("y"), e.get("rot"))
        side = BOTTOM if place.mirror else TOP
        # the package's extent in its own coordinates (silkscreen and documentation outlines, pads)
        ext = []
        for c in package:
            if c.tag == "wire" and c.get("layer") in {"21", "51"}:
                ext += [(float(c.get("x1")), float(c.get("y1"))), (float(c.get("x2")), float(c.get("y2")))]
            elif c.tag == "rectangle" and c.get("layer") in {"21", "51"}:
                ext += [(float(c.get("x1")), float(c.get("y1"))), (float(c.get("x2")), float(c.get("y2")))]
            elif c.tag == "circle" and c.get("layer") in {"21", "51"}:
                cx, cy, cr = float(c.get("x")), float(c.get("y")), float(c.get("radius"))
                ext += [(cx - cr, cy - cr), (cx + cr, cy + cr)]
            elif c.tag in {"smd", "pad"}:
                ext.append((float(c.get("x")), float(c.get("y"))))
        box = [r3(min(p[0] for p in ext)), r3(min(p[1] for p in ext)), r3(max(p[0] for p in ext)), r3(max(p[1] for p in ext))] if ext else [0, 0, 0, 0]
        parts.append([e.get("name"), e.get("value") or "", e.get("package"), r3(place.x), r3(place.y), place.angle, side, box])
        for c in package:
            if c.tag == "smd":
                x, y = place.point(c.get("x"), c.get("y"))
                layer_side = TOP if (c.get("layer") == "1") != place.mirror else BOTTOM
                shape = "round" if float(c.get("roundness") or 0) >= 50 else "rect"
                pads.append([r3(x), r3(y), r3(c.get("dx")), r3(c.get("dy")), round(place.turn(c.get("rot")), 1), shape, layer_side, 0, pad_net.get((e.get("name"), c.get("name")), -1)])
            elif c.tag == "pad":
                x, y = place.point(c.get("x"), c.get("y"))
                drill = float(c.get("drill"))
                d = float(c.get("diameter") or 0) or drill + 0.6
                shape = {"octagon": "oct", "long": "long", "square": "rect"}.get(c.get("shape") or "", "round")
                w, h = (2 * d, d) if shape == "long" else (d, d)
                pads.append([r3(x), r3(y), r3(w), r3(h), round(place.turn(c.get("rot")), 1), shape, BOTH, r3(drill), pad_net.get((e.get("name"), c.get("name")), -1)])
            elif c.tag == "wire" and c.get("layer") in {"21", "22"}:
                x1, y1 = place.point(c.get("x1"), c.get("y1"))
                x2, y2 = place.point(c.get("x2"), c.get("y2"))
                silk_side = (TOP if c.get("layer") == "21" else BOTTOM) if not place.mirror else (BOTTOM if c.get("layer") == "21" else TOP)
                if c.get("curve"):
                    pts = [(x1, y1)] + [place.point(*p) for p in arc_points(float(c.get("x1")), float(c.get("y1")), float(c.get("x2")), float(c.get("y2")), float(c.get("curve")))]
                    for a, b in zip(pts, pts[1:]):
                        silk_lines[silk_side].append([r3(a[0]), r3(a[1]), r3(b[0]), r3(b[1]), r3(c.get("width"))])
                else:
                    silk_lines[silk_side].append([r3(x1), r3(y1), r3(x2), r3(y2), r3(c.get("width"))])
            elif c.tag == "circle" and c.get("layer") in {"21", "22"}:
                x, y = place.point(c.get("x"), c.get("y"))
                silk_side = (TOP if c.get("layer") == "21" else BOTTOM) if not place.mirror else (BOTTOM if c.get("layer") == "21" else TOP)
                silk_circles[silk_side].append([r3(x), r3(y), r3(c.get("radius")), r3(c.get("width"))])

    for c in plain:
        layer = c.get("layer")
        if layer not in SILK_TOP | SILK_BOTTOM:
            continue
        side = TOP if layer in SILK_TOP else BOTTOM
        if c.tag == "wire":
            silk_lines[side].append([r3(c.get("x1")), r3(c.get("y1")), r3(c.get("x2")), r3(c.get("y2")), r3(c.get("width"))])
        elif c.tag == "circle":
            silk_circles[side].append([r3(c.get("x")), r3(c.get("y")), r3(c.get("radius")), r3(c.get("width"))])
        elif c.tag == "text" and (c.text or "").strip():
            angle, mirror = parse_rot(c.get("rot"))
            texts.append({"x": r3(c.get("x")), "y": r3(c.get("y")), "size": r3(c.get("size")), "rot": angle, "side": BOTTOM if mirror or side == BOTTOM else TOP, "text": c.text.strip(), "align": c.get("align") or "bottom-left"})

    traces, vias, pours = [], [], []
    for s in signals:
        n = net_index[s.get("name")]
        for w in s.findall("wire"):
            if w.get("layer") not in {"1", "16"}:
                continue
            traces.append([n, TOP if w.get("layer") == "1" else BOTTOM, r3(w.get("width")), r3(w.get("x1")), r3(w.get("y1")), r3(w.get("x2")), r3(w.get("y2"))])
        for v in s.findall("via"):
            drill = float(v.get("drill"))
            vias.append([r3(v.get("x")), r3(v.get("y")), r3(float(v.get("diameter") or 0) or drill + 0.5), r3(drill), n])
        for p in s.findall("polygon"):
            if p.get("layer") not in {"1", "16"}:
                continue
            pts = [[r3(v.get("x")), r3(v.get("y"))] for v in p.findall("vertex")]
            pours.append({"net": n, "side": TOP if p.get("layer") == "1" else BOTTOM, "isolate": r3(p.get("isolate") or 0.3), "pts": pts})

    out = {
        "id": args.id,
        "size": {"w": r3(max(xs) - min(xs)), "h": r3(max(ys) - min(ys)), "t": 1.6},
        "origin": [r3(min(xs)), r3(min(ys))],
        "outline": [[r3(x), r3(y)] for x, y in outline],
        "holes": holes,
        "nets": nets,
        "parts": parts,
        "pads": pads,
        "vias": vias,
        "traces": traces,
        "pours": pours,
        "silk": {"lines": silk_lines, "circles": silk_circles, "texts": texts},
    }
    with open(args.out, "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{args.out}: {len(parts)} parts, {len(pads)} pads, {len(traces)} traces, {len(vias)} vias, {len(pours)} pours, "
          f"{sum(map(len, silk_lines))} silk lines, {len(texts)} texts")


if __name__ == "__main__":
    main()
