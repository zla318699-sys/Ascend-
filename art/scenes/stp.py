"""The spanning tree lab: three switches on plinths, their cables on the floor, round each other the rings of cost.

It is built in any state the lab can be in: which switch is the root, which cable is cut, day or night, for a wide window or a phone.
"""

import numpy as np
import trimesh
from shapes import both, box, camera, flat, join, mesh, metal, plastic, project, rect, rgb, spline, tube

W, D, H = 4.3, 2.35, 0.6  # a switch
FLOOR = 0.09  # where a cable lies
# From which port of which switch to which port of which. Eight ports each, 2 and 5 are used.
LINKS = {"SW1-SW2": ("SW1", 5, "SW2", 2), "SW1-SW3": ("SW1", 2, "SW3", 5), "SW2-SW3": ("SW2", 5, "SW3", 2)}
# Where SW2 stands (SW3 across from it), the camera, what it looks at, its angle, the size of the picture, the height it looks at.
VIEWS = {
    "wide": ((5.1, -1.9), (3.45, -40, 22), (3.45, -1.9, 0.6), 29.8, 1440, 900, 450),
    "tall": ((2.95, -3.1), (0, -34, 26), (0, -2.1, 0.4), 16.4, 390, 600, 262),
}
DAY = {"body": "#344E41", "front": "#1d2e25", "plinth": "#F6F6EF", "live": "#344E41", "spare": "#F4F4EC", "cut": "#8d9a8c", "brass": "#C98F52", "floor": "#DDDFD2", "axis": "#BFC3B3", "ring": "#AEB3A2", "first ring": "#B27935"}
NIGHT = {"body": "#5B8069", "front": "#22342A", "plinth": "#7C8A80", "live": "#7FB096", "spare": "#EDEDE2", "cut": "#5F6A62", "brass": "#E1AD73", "floor": "#2B362F", "axis": "#46534A", "ring": "#56645A", "first ring": "#C98F52"}
LIT, WIRE = "#7fe0a4", "#E1AD73"


def across(port):
    return (port - 3.5) * 0.455


def port(at, i, out=0.0):
    return np.array([across(i), -D / 2 - 0.03 - out, 0.29]) + np.array(at)


def switch(S, name, at, colours, lit):
    def put(part, shape, by, stuff):
        v, f, n = shape
        S[name + part] = mesh(name + part, v + np.array(by) + np.array(at), f, n, stuff)

    def row(shape, dy, z):
        v, f, n = shape
        return join([(v + np.array([across(i), -D / 2 + dy, z]) + np.array(at), f, n) for i in range(8)])

    put("body", box(W, D, H, 0.09, 10), (0, 0, H / 2 + 0.05), plastic(colours["body"], 0.34))
    put("front", box(W - 0.16, 0.05, H - 0.14, 0.02, 10), (0, -D / 2, H / 2 + 0.05), plastic(colours["front"], 0.4))
    put("strip", box(W - 0.5, 0.045, 0.03, 0.01, 6), (0, -D / 2 + 0.14, H + 0.058), flat(colours["brass"]))
    S[name + "frames"] = mesh(name + "frames", *row(box(0.34, 0.05, 0.27, 0.02, 6), -0.02, 0.30), metal("#ced0d1", 0.35))
    S[name + "holes"] = mesh(name + "holes", *row(box(0.27, 0.06, 0.19, 0.01, 6), -0.026, 0.29), plastic("#0c1410", 0.6))
    for i in range(8):
        ball = trimesh.creation.icosphere(subdivisions=2, radius=0.026)
        put(f"lamp{i}", (np.array(ball.vertices), ball.faces, ball.vertices / 0.026), (across(i), -D / 2 - 0.028, 0.515), flat("#000000") if i in lit else both("#6B705C"))
        if i in lit:
            S[f"{name}lamp{i}"]["emitter"] = {"type": "area", "radiance": rgb(LIT, 2.6)}
    foot = box(0.3, 0.3, 0.08, 0.03, 6)
    put("feet", join([(foot[0] + np.array([x * (W / 2 - 0.4), y * (D / 2 - 0.35), 0.04]), foot[1], foot[2]) for x, y in ((-1, -1), (1, -1), (-1, 1), (1, 1))]), (0, 0, 0), plastic("#1d2e25", 0.7))


def room(C, night):
    S = {"type": "scene", "integrator": {"type": "path", "max_depth": 7}, "floor": rect((0, 0, 0), (500, 0, 0), (0, 500, 0), plastic(C["floor"], 0.55, 0.6))}
    for j, (r, thick) in enumerate(((7.0, 0.03), (11.5, 0.018), (16.5, 0.014))):  # the cost of the way to the root
        n, a = 240, np.linspace(0, 2 * np.pi, 240)
        v = np.vstack([np.stack([(r + e * thick) * np.cos(a), 1.2 + (r + e * thick) * np.sin(a), np.full(n, 0.004)], 1) for e in (-1, 1)])
        f = [t for i in range(n - 1) for t in ([i, i + 1, n + i + 1], [i, n + i + 1, n + i])]
        S[f"ring{j}"] = mesh(f"ring{j}", v, f, None, both(C["ring" if j else "first ring"]))
    for k in range(-15, 16, 5):
        S[f"along{k + 15}"] = rect((k, 0, 0.002), (0.03, 0, 0), (0, 60, 0), flat(C["axis"]))
        S[f"across{k + 15}"] = rect((0, k, 0.002), (60, 0, 0), (0, 0.03, 0), flat(C["axis"]))
    sun = np.array([-14, 10, 20.0])
    d = -sun / np.linalg.norm(sun)
    u = np.cross(d, [0, 0, 1])
    u /= np.linalg.norm(u)
    warm, power = ((1, 0.84, 0.62), 44) if night else ((1, 0.92, 0.78), 78)
    S["sun"] = rect(sun, np.cross(u, d) * 4, u * 4, None, [x * power for x in warm])
    S["sky"] = {"type": "constant", "radiance": {"type": "rgb", "value": [0.20, 0.235, 0.23] if night else [0.62, 0.65, 0.655]}}
    S["fill"] = rect((4, -42, 20), (18, 0, 0), (0, 6, 10), None, [0.8, 0.86, 0.86] if night else [1.6, 1.6, 1.55])
    return S


def lean(line, s=5):
    """A cable has no corners: every point leans on its neighbours, less so near the plugs."""
    n = len(line)
    weight = np.exp(-0.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2)
    long = np.vstack([np.repeat(line[:1], 3 * s, 0), line, np.repeat(line[-1:], 3 * s, 0)])
    soft = np.stack([np.convolve(long[:, k], weight / weight.sum(), "valid") for k in range(3)], 1)
    t = np.clip(np.minimum(np.arange(n), n - 1 - np.arange(n)) / 12 - 0.4, 0, 1)[:, None]
    return line * (1 - t) + soft * t


def ways(view, root):
    """Between its two plugs, the points each cable passes."""
    (x, y), z = VIEWS[view][0], FLOOR
    q, o = x / 5.1, y + 1.9
    if view == "tall":
        right = [(0.42, -0.9, 0.5), (0.27, -3.0, z), (0.42, -5.7, z), (1.5, -6.5, z)]
        between = [(3.7, -6.4, z), (2.4, -7.8, z), (0, -8.2, z), (-2.4, -7.8, z), (-3.7, -6.4, z)]
    else:
        right = [(1.55 * q, -1.0, 0.5), (2.2 * q, -3.0 + o * 0.5, z), (3.4 * q, -4.6 + o, z)]
        between = [(5.4 * q, -5.2 + o, z), (3.2 * q, -6.6 + o, z), (0, -7.0 + o, z), (-3.2 * q, -6.6 + o, z), (-5.4 * q, -5.2 + o, z)]
    if root != "SW1":  # the way down from the low back switch is short, so the cable lies on the floor sooner
        right = [(right[0][0], right[0][1] - 0.1, 0.16), *right[1:]]
    return {"SW1-SW2": right, "SW1-SW3": [(-a, b, c) for a, b, c in right], "SW2-SW3": between}


def build(view, root, state, night=False):
    """`state`: whole, open (the root is chosen, no port is stopped yet) or the cable that is cut. `root` may be none."""
    C, (x, y) = NIGHT if night else DAY, VIEWS[view][0]
    S = room(C, night)
    at = {i: (*p, 1.7 if i == root else 0.45) for i, p in {"SW1": (0, 2.6), "SW2": (x, y), "SW3": (-x, y)}.items()}
    lit = {i: {k for link, ends in LINKS.items() if link != state for s, k in (ends[:2], ends[2:]) if s == i} for i in at}
    for i, a in at.items():
        switch(S, i, a, C, lit[i])
        wide = 5.3 if i == "SW1" or view == "wide" else 4.7
        v, f, n = box(wide, 3.3, a[2], 0.05, 10)
        S[i + "plinth"] = mesh(i + "plinth", v + np.array([a[0], a[1], a[2] / 2]), f, n, plastic(C["plinth"], 0.5))
        if i == root:
            v, f, n = box(wide + 0.04, 3.34, 0.05, 0.02, 8)
            S["rim"] = mesh("rim", v + np.array([a[0], a[1], a[2] - 0.16]), f, n, flat(C["brass"]))
    lines, middle, down = {}, ways(view, root), np.array([0, -0.35, -0.02])
    for link, (a, i, b, j) in LINKS.items():
        p, e, k = port(at[a], i, 0.3), port(at[b], j, 0.3), "cable" + link
        line = lean(spline([p, p + down, *middle[link], e + down, e]))
        line[:, 2] = np.maximum(line[:, 2], 0.08)
        lines[link] = line
        for end, (s, n_) in enumerate(((a, i), (b, j))):
            v, f, n = box(0.23, 0.42, 0.17, 0.03, 8)
            S[f"{k}plug{end}"] = mesh(f"{k}plug{end}", v + np.array([across(n_), -D / 2 - 0.2, 0.29]) + np.array(at[s]), f, n, plastic("#FBFCF7", 0.3))
        if link != state:
            spare = state == "whole" and root != "none" and root not in link
            S[k] = mesh(k, *tube(line, 0.075, 18), plastic(C["spare"], 0.5) if spare else plastic(C["live"], 0.28))
            continue
        for end, half in enumerate((line[:64].copy(), line[76:][::-1].copy())):
            half[-14:, 2] += np.linspace(0, 0.16, 14)
            S[f"{k}half{end}"] = mesh(f"{k}half{end}", *tube(half, 0.075, 18), plastic(C["cut"], 0.4))
            t = (half[-1] - half[-3]) / np.linalg.norm(half[-1] - half[-3])
            for n, (u, w) in enumerate(((-0.03, 0.02), (0.03, 0.02), (0, -0.03))):
                S[f"{k}wire{end}{n}"] = mesh(f"{k}wire{end}{n}", *tube(np.stack([half[-1] + np.array([u, 0, w]) + t * s for s in np.linspace(-0.02, 0.2, 6)]), 0.017, 8), metal(WIRE, 0.2))
    return S, at, lines


def sensor(view, scale):
    _, origin, target, fov, w, h, cy = VIEWS[view]
    return camera(origin, target, fov, round(w * scale), round(h * scale), cy * scale)


def places(view, root):
    """Where the cables, the switches and their ports lie in the picture, for everything that moves on top of it."""
    _, at, lines = build(view, root, "whole")
    _, origin, target, fov, w, _, cy = VIEWS[view]

    def r(p):
        return [round(x, None if view == "wide" else 1) for x in project(p, origin, target, fov, w, cy)]

    def device(a):
        x, y, z = a
        return {"back": r((x, y + D / 2, z + H + 0.05)), "top": r((x, y, z + H + 0.05)), "left": r((x - W / 2, y - D / 2, z + 0.3)), "right": r((x + W / 2, y - D / 2, z + 0.3)), "foot": r((x, y - 1.65, 0)), **{str(k): r(port(a, k, 0.1)) for k in (2, 5)}}

    def thin(line):
        few = line[::3]
        return [c for p in [*few[::2], *([few[-1]] if len(few) % 2 == 0 else [])] for c in r(p)]

    return {"links": {link: thin(line) for link, line in lines.items()}, "switches": {i: device(a) for i, a in at.items()}}
