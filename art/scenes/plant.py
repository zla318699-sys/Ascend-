"""The plant of Today: under its glass, on a slab at the window, in the colours of a room, by day and by night."""

import json
from pathlib import Path

import numpy as np
from shapes import bend, box, camera, foliage, join, lathe, leaf, mesh, metal, plastic, rect, rgb, smooth, tube

ROOMS = {r["id"]: r["modes"] for r in json.loads((Path(__file__).resolve().parents[2] / "packages/ade/tokens.json").read_text())["themes"]}
# Where the camera stands and looks, how wide it sees, the size of the view, and the wall and table beside it that a window of
# another shape shows as well: a low wide one, and a phone whose browser takes a part of its height. The tall view has wall for
# a long name above the plant. sunlit.css counts from these numbers.
VIEWS = {
    "wide": ((4.2, -24, 5.6), (4.2, 0, 3.2), 32.5, 1440, 1080, 380, (0, 660)),
    "tall": ((-0.4, -24, 7.0), (0.30, 0, 5.15), 17, 390, 800, 460, (156, 156)),
}
BRASS = "#C08A4A"
# Each stem: where it begins, how it bends, how many pairs of leaves, how large.
STEMS = [
    ([(0, 0, 1.5), (0.05, 0, 2.5), (-0.06, 0.05, 3.6), (0.02, 0, 4.65)], 8, 1.0),
    ([(0.12, 0.05, 1.5), (0.45, 0.1, 2.2), (0.62, 0.15, 2.9), (0.78, 0.1, 3.55)], 5, 0.82),
    ([(-0.12, -0.03, 1.5), (-0.4, -0.12, 2.1), (-0.66, -0.2, 2.65), (-0.82, -0.25, 3.1)], 4, 0.78),
]


def between(a, b, t):
    """A colour a part of the way from one to the other."""
    x, y = ([int(h[i : i + 2], 16) for i in (1, 3, 5)] for h in (a, b))
    return "#" + "".join(f"{round(p + (q - p) * t):02x}" for p, q in zip(x, y, strict=True))


def turned(name, outline, stuff):
    return {name: mesh(name, *lathe(outline), stuff)}


def growth(C):
    chance, stems, light, deep = np.random.default_rng(11), [], [], []
    for number, (points, pairs, size) in enumerate(STEMS):
        line = bend(points, 70)
        stems.append([line, size])
        for i in range(pairs):
            t = 0.24 + 0.74 * i / (pairs - 1)
            azimuth = i * np.pi / 2 + number * 0.7 + 0.62 + chance.uniform(-0.25, 0.25)
            long = (1.02 - 0.62 * t) * 1.3 * size
            for side in (0, np.pi):
                rise = 0.55 + 0.55 * t + chance.uniform(-0.12, 0.12)
                shape = leaf(long * chance.uniform(0.92, 1.08), long * 0.34, line[int(t * 69)], azimuth + side + chance.uniform(-0.15, 0.15), rise, droop=0.95 - 0.35 * t + chance.uniform(-0.1, 0.15), fold=0.24, phase=chance.uniform(0, 6))
                (light if chance.random() < 0.6 else deep).append(shape)
    # A stem grows thinner towards its tip: in short pieces, each a little thinner than the last.
    pieces = [tube(line[i : i + 8], (0.05 - 0.032 * i / 70) * size**0.5, 14) for line, size in stems for i in range(0, 63, 7)]
    white = "#FFFFFF"
    return {"stems": mesh("stems", *join(pieces), plastic(C["plant-stem"], 0.6)), "light": mesh("light", *join(light), foliage(between(C["plant-leaf"], white, 0.16), 0.42)), "deep": mesh("deep", *join(deep), foliage(between(C["plant-leaf-deep"], white, 0.12), 0.38))}


def branch(sun, d, a, b):
    parts, chance = [], np.random.default_rng(5)
    for right, up in ((3.4, 1.7), (5.2, 0.4), (6.6, 2.6), (1.6, 3.3)):
        c = sun + d * 58
        line = bend([c + a * (right + x) + b * (up + y) for x, y in ((3.2, 2.6), (1.7, 1.7), (0, 0.7), (-1.2, -0.9))], 50)
        parts.append(tube(line, 0.035, 8))
        for i in range(9):
            for side in (-1, 1):
                way = (-a * 0.55 - b * 0.75) + side * (a * 0.9 - b * 0.5)
                parts.append(leaf(chance.uniform(0.8, 1.15), 0.27, line[int((0.12 + 0.86 * i / 8) * 49)], np.arctan2(way[1], way[0]), np.arcsin(np.clip(way[2] / np.linalg.norm(way), -1, 1)), droop=0.2, fold=0.1, twist=chance.uniform(-0.5, 0.5)))
    return {"branch": mesh("branch", *join(parts), plastic("#4c7055", 0.8))}


def build(room, night=False):
    C = ROOMS[room]["dark" if night else "light"]["color"]
    S = {"type": "scene", "integrator": {"type": "path", "max_depth": 9}}
    S["wall"] = rect((0, 4.2, 14), (60, 0, 0), (0, 0, 32), plastic(C["wall"], 0.9, 0.2))
    S["table"] = rect((0, -6, 0), (40, 0, 0), (0, 20.4, 0), plastic(C["table"], 0.55, 0.6))
    v, f, n = box(4.7, 4.7, 0.42, 0.05)
    S["slab"] = mesh("slab", v + np.array([0, 0, 0.21]), f, n, plastic(C["feature"], 0.38))
    S |= turned("tray", smooth([(0, 0.46), (1.2, 0.46), (1.86, 0.47), (1.93, 0.53), (1.96, 0.62), (1.99, 0.62), (2.0, 0.52), (1.96, 0.44), (1.0, 0.42), (0, 0.42)]), metal(BRASS, 0.28))
    S |= turned("pot", smooth([(0, 0.5), (0.55, 0.5), (0.66, 0.54), (0.74, 0.8), (0.84, 1.3), (0.9, 1.55), (0.9, 1.62), (0.86, 1.64), (0.82, 1.6), (0.8, 1.5), (0, 1.5)], 10), plastic(ROOMS[room]["light"]["color"]["surface"], 0.5))
    S |= turned("soil", [(0, 1.53), (0.4, 1.55), (0.79, 1.51)], plastic("#35291f", 1, 0))
    S |= growth(C)
    clear = {"type": "thindielectric", "int_ior": 1.52, "specular_transmittance": {"type": "rgb", "value": [0.93, 0.95, 0.94]}}
    if night:  # A dark room shows every window in its glass. Most of that is left out, or it would lie over the leaves like a veil.
        clear["specular_reflectance"] = {"type": "rgb", "value": 0.3}
    S |= turned("glass", smooth([(1.72, 0.48), (1.72, 1.6), (1.72, 2.9), (1.7, 3.9), (1.55, 4.7), (1.2, 5.3), (0.68, 5.62), (0.2, 5.7), (0, 5.7)], 10), clear)
    S |= turned("lip", [(1.72 + 0.03 * np.cos(a), 0.5 + 0.03 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 14)], {"type": "thindielectric", "int_ior": 1.7})
    S |= turned("knob", smooth([(0, 5.68), (0.16, 5.7), (0.1, 5.8), (0.09, 5.88), (0.2, 6.0), (0.2, 6.12), (0.12, 6.24), (0, 6.27)], 9), metal(BRASS, 0.22))
    # A low sun from the left front through a branch, and the sky. At night the sun is a lamp in the street.
    sun = np.array([-39, -45, 45.0])
    d = np.array([0, 0, 2.4]) - sun
    d /= np.linalg.norm(d)
    a = np.cross(d, [0, 0, 1])
    a /= np.linalg.norm(a)
    b = np.cross(a, d)
    power, colour = (4300, (1.0, 0.74, 0.46)) if night else (2250, (1.0, 0.885, 0.70))
    S["sun"] = rect(sun, b * 2.2, a * 2.2, None, [x * power for x in colour])
    S["sky"] = {"type": "constant", "radiance": {"type": "rgb", "value": [0.085, 0.105, 0.125] if night else [0.36, 0.385, 0.39]}}
    S["pane"] = rect((-11, -9, 5.5), (1.1, -1.35, 0), (0, 0, 8), None, [5, 4.5, 3.8] if night else [13, 12.7, 12])
    return S | branch(sun, d, a, b)


def sensor(view, scale):
    origin, target, fov, w, h, cy, more = VIEWS[view]
    return camera(origin, target, fov, round(w * scale), round(h * scale), cy * scale, 0.10, (0, 0, 3), [round(m * scale) for m in more])
