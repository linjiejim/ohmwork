"""Give a film a silent timeline before its narration is recorded.

  python3 scripts/silent-film.py src/films/motors/dc-motor [...]

Reads <dir>/film.json and writes the same two files `npx jim-learn-films build` does:
  timing.json  every line, beat and caption, timed by how long this course's narrator takes to say it
               (a least-squares fit over the recorded lines: 0.196 s a character, 0.55 s a pause, off by 0.36 s
               a line on average), and "silent": true
  audio.mp3    that much silence: the player's clock

Nothing is sent anywhere. When the voice is recorded, `jim-learn-films build` replaces both files and the
"silent" mark goes with them; the pictures follow the beats, so they need no change.
List what still waits for a voice:  grep -l '"silent": true' src/films/*/*/timing.json
"""
import json, os, re, subprocess, sys

PUNCT = "，、：；。！？,.;:!?"
SENTENCE_END = "。！？!?"
PER_CHAR, PER_PAUSE, OFFSET = 0.1955, 0.55, -0.29


def spoken(s):
    return sum(1 for c in s if c not in PUNCT and not c.isspace())


def clauses(text):
    """[(start, end, t0, t1, characters)]: where each clause sits in the line and when it is said."""
    parts, a = [], 0
    for i, c in enumerate(text):
        if c in PUNCT:
            parts.append((a, i + 1))
            a = i + 1
    if a < len(text):
        parts.append((a, len(text)))
    out, t = [], 0.0
    scale = max(0.5, spoken(text) * PER_CHAR + OFFSET) / max(1, spoken(text))
    for a, b in parts:
        n = spoken(text[a:b])
        out.append((a, b, t, t + n * scale, n))
        t += n * scale + PER_PAUSE
    return out


def build(d):
    film = json.load(open(os.path.join(d, "film.json"), encoding="utf-8"))
    t, lines, beats, captions = film.get("lead", 0.8), [], {}, []

    def beat(name, at):
        if name in beats:
            sys.exit(f"{d}: '{name}' is used twice: line ids and beat names share one namespace")
        beats[name] = round(at, 3)

    for line in film["lines"]:
        text, start = line["text"], t
        cl = clauses(text)
        end = start + cl[-1][3]
        lines.append({"id": line["id"], "text": text, "start": round(start, 3), "end": round(end, 3)})
        beat(line["id"], start)
        cursor = 0
        for name, at in (line.get("beats") or {}).items():
            if not isinstance(at, (int, float)):
                i = text.find(at, cursor)
                if i < 0:
                    sys.exit(f"{d}: beat {name}: '{at}' not found in '{text}' after position {cursor}")
                cursor = i + len(at)
                a, _, t0, t1, n = next(c for c in cl if c[0] <= i < c[1])
                at = t0 + (t1 - t0) * min(1, (i - a) / max(1, n))
            beat(name, start + at)
        shown = [s.strip() for s in re.findall(r"[^。！？!?]+[。！？!?]?", line.get("caption", text))]
        spans, first = [], cl[0]
        for c in cl:
            if text[c[1] - 1] in SENTENCE_END or c is cl[-1]:
                spans.append((start + first[2], start + c[3]))
                first = next((k for k in cl if k[0] == c[1]), c)
        if len(shown) != len(spans):
            spans, shown = [(spans[0][0], spans[-1][1])], ["".join(shown)]
        captions += [{"start": round(a, 3), "end": round(b, 3), "text": s} for (a, b), s in zip(spans, shown)]
        t = end + line.get("gapAfter", film.get("gap", 0.45))
    total = lines[-1]["end"] + film.get("tail", 1.5)
    for e in film.get("sfx", []):
        if e["at"] not in beats:
            sys.exit(f"{d}: sfx at '{e['at']}': no such beat or line")
    timing = {"silent": True, "duration": round(total, 3), "lines": lines, "beats": beats, "captions": captions}
    with open(os.path.join(d, "timing.json"), "w", encoding="utf-8") as f:
        json.dump(timing, f, ensure_ascii=False, indent=1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=16000:cl=mono", "-t", f"{total:.3f}",
                    "-b:a", "8k", os.path.join(d, "audio.mp3")], check=True)
    narration = "".join(l["text"] for l in film["lines"])
    billed = sum(2 if "\u4e00" <= c <= "\u9fff" else 1 for c in narration)
    print(f"{d}: {total:.1f} s, {len(lines)} lines, {len(beats)} beats, {billed} billed characters")


if __name__ == "__main__":
    for d in sys.argv[1:]:
        build(d.rstrip("/"))
