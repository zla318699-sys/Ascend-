"""The sheet of a review: a stack of thick paper, as many as wait, and apart from it the light that falls through a branch.

The app lays a stack under any amount of text by its nine parts, so only its edges and its shadow are photographed. The light lies over
the whole page: it is what is left of the sun where the leaves stand before it, so it goes with the colours of every room.
"""

import cv2
import mitsuba as mi
import numpy as np
from PIL import Image
from shapes import bend, box, camera, flat, join, leaf, mesh, plastic, rect, rgb, tube

CAMERA = ((0, -15, 37.5), (0, -0.25, 0), 26.5, 1440, 900, 440)
SUN = np.array([-42, 33, 57.0])
WAITING = (1, 2, 4, 7)
CROP = (240, 112, 1270, 780)  # the same for every stack, so that the words lie at the same place on each


def beam():
    d = -SUN / np.linalg.norm(SUN)
    a = np.cross(d, [0, 0, 1])
    a /= np.linalg.norm(a)
    return d, a, np.cross(a, d)


def table(white=False):
    d, a, b = beam()
    return {
        "type": "scene", "integrator": {"type": "path", "max_depth": 6},
        "floor": rect((0, 0, 0), (500, 0, 0), (0, 500, 0), flat("#FFFFFF") if white else plastic("#CDD0C1", 0.7, 0.4)),
        "sun": rect(SUN, b * 2.0, a * 2.0, None, [x * 3300 for x in (1, 0.9, 0.74)]),
        "sky": {"type": "constant", "radiance": {"type": "rgb", "value": [0.545, 0.54, 0.505]}},
    }


def sheets(count, stuff=None):
    out, chance = {}, np.random.default_rng(4)
    for i in range(count):
        top = i == count - 1
        v, f, n = box(11.6, 7.6, 0.15, 0.05, 6)
        turn = 0 if top else chance.uniform(-0.022, 0.022)
        c, s = np.cos(turn), np.sin(turn)
        m = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
        by = (0, 0) if top else (chance.uniform(-0.13, 0.13), chance.uniform(-0.13, 0.13))
        out[f"sheet{i}"] = mesh(f"sheet{i}", v @ m.T + np.array([*by, 0.08 + i * 0.158]), f, n @ m.T, stuff or plastic("#DDA15E" if i == count - 4 else "#FAFBF5", 0.8, 0.3))
    return out


def branch():
    """Between the sun and the table, far enough up for its shadow to be soft."""
    d, a, b = beam()
    parts, chance = [], np.random.default_rng(3)
    for right, up in ((5.2, -1.5), (8.2, 0.6), (2.6, 3.4), (6.4, 3.8), (-6.0, 4.4)):
        c = SUN + d * 60
        line = bend([c + a * (right + x) + b * (up + y) for x, y in ((3.2, 2.6), (1.7, 1.7), (0, 0.7), (-1.2, -0.9))], 50)
        parts.append(tube(line, 0.035, 8))
        for i in range(9):
            at = line[int((0.12 + 0.86 * i / 8) * 49)]
            for side in (-1, 1):
                way = (-a * 0.55 - b * 0.75) + side * (a * 0.9 - b * 0.5)
                parts.append(leaf(1.25 * chance.uniform(0.8, 1.15), 0.27 * 1.25, at, np.arctan2(way[1], way[0]), np.arcsin(np.clip(way[2] / np.linalg.norm(way), -1, 1)), droop=0.2, fold=0.1, twist=chance.uniform(-0.5, 0.5)))
    v, f, n = join(parts)
    return {"branch": mesh("branch", v, f, n, plastic("#4c7055", 0.8))}


def look(scene, scale, samples):
    origin, target, fov, w, h, cy = CAMERA
    loaded = mi.load_dict({**scene, "sensor": camera(origin, target, fov, round(w * scale), round(h * scale), cy * scale)})
    return np.mean([np.array(mi.render(loaded, spp=16, seed=i + 1))[..., :3] for i in range(samples // 16)], axis=0)


def stack(count, file, scale=1.0, samples=192):
    """Paper is opaque. Round it, only what it takes from the light is kept, as black that can be seen through."""
    lit, bare = look({**table(), **sheets(count)}, scale, samples), look(table(), scale, samples)
    glow = {"type": "twosided", "b": {"type": "diffuse", "reflectance": rgb("#000000")}}
    shape = {k: {**v, "bsdf": glow, "emitter": {"type": "area", "radiance": {"type": "rgb", "value": 1}}} for k, v in sheets(count).items()}
    black = {"type": "scene", "integrator": {"type": "direct"}, "floor": rect((0, 0, 0), (500, 0, 0), (0, 500, 0), flat("#000000")), **shape}
    paper = np.clip(look(black, scale, 64).mean(-1), 0, 1)
    dark = np.clip(1 - cv2.GaussianBlur((lit / np.maximum(bare, 1e-4)).mean(-1).astype(np.float32), (0, 0), 1.6 * scale), 0, 1)
    dark = 0.62 * np.clip((dark - 0.04) / 0.96, 0, 1)
    # The brightest sheet is white in every room; its own shade stays.
    face = np.clip(lit / np.percentile(lit[paper > 0.99], 96, axis=0), 0, 1)
    colour = np.where(face <= 0.0031308, face * 12.92, 1.055 * face ** (1 / 2.4) - 0.055)
    alpha = paper + (1 - paper) * dark
    colour = colour * (paper / np.maximum(alpha, 1e-4))[..., None]
    x, y, right, bottom = (round(v * scale) for v in CROP)
    picture = np.dstack([colour, alpha])[y:bottom, x:right]
    # The shadow is over before the picture is.
    h, w = picture.shape[:2]
    rim = np.minimum(np.clip((w - np.arange(w)) / (16 * scale), 0, 1)[None], np.clip((h - np.arange(h)) / (16 * scale), 0, 1)[:, None])
    picture[..., 3] *= np.where(paper[y:bottom, x:right] > 0.5, 1, rim)
    Image.fromarray((np.clip(picture, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(file)


def shade(file, scale=0.5, samples=256):
    """What the branch takes from the light at each place of the page, as black that can be seen through."""
    left = look({**table(True), **branch()}, scale, samples) / np.maximum(look(table(True), scale, samples), 1e-4)
    left = cv2.GaussianBlur(left.mean(-1).astype(np.float32), (0, 0), 3 * scale)
    taken = 1 - np.clip(left / np.percentile(left, 99), 0, 1) ** (1 / 2.2)
    picture = np.zeros((*taken.shape, 4), np.uint8)
    picture[..., 3] = np.clip((taken - 0.012) / 0.988, 0, 1) * 255 + 0.5
    Image.fromarray(picture, "RGBA").save(file)
