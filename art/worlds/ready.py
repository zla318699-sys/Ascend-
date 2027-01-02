"""From the drawn pieces of the six worlds to what the app loads: a shadow that ends before its picture does, and AVIF that a phone can bring quickly.

It also writes the line of the light round each stand, as an SVG path that begins at the front: a third of it is the light of what is fading.

python art/worlds/ready.py DRAWN READY [world ...]
"""

import json
import math
import sys
from pathlib import Path

import numpy as np
from finish import fewer, smooth
from PIL import Image, ImageFilter
from term import END, GOAL, GROUNDS, STAND, STATION, WORLDS

MOST = {"phone": 40, "computer": 76, "goal": 14, "strip": 8}  # kilobytes; a station has 11
# A shadow on a bright ground is a deeper colour of that ground. Black would lie on it like dirt.
SHADE = {"market": (104, 30, 54), "canopy": (4, 46, 26), "harbour": (4, 56, 76), "space": (8, 2, 38), "robots": (54, 34, 122), "hive": (112, 54, 4)}


def soften(picture, frame, middle, colour):
    """Only the thing itself keeps its edge. Its shadow is calm, has a colour, and has faded before the picture ends, or the picture would be seen."""
    a = np.array(picture.convert("RGBA")).astype(float)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w] / (w / frame[0])
    solid = Image.fromarray(((a[:, :, 3] > 250) * 255).astype("uint8"))
    thing = np.array(solid.filter(ImageFilter.MaxFilter(7))) > 0
    # The grain of the drawing goes out of the shadow, and nothing of the thing comes into it.
    calm = ImageFilter.GaussianBlur(3)
    around = np.array(Image.fromarray((~thing * 255).astype("uint8")).filter(calm)) / 255
    shade = np.array(Image.fromarray(np.where(thing, 0, a[:, :, 3]).astype("uint8")).filter(calm)) / np.maximum(around, 0.05)
    from_edge = np.minimum.reduce([x, frame[0] - x, y, frame[1] - y])
    far = np.hypot((x - middle[0]) / 104, (y - middle[1] + 6) / 62)
    shade *= smooth(from_edge / 16) * smooth((1.08 - far) / 0.5) * 1.16
    black = np.clip(1 - a[:, :, :3].max(axis=2, keepdims=True) / 90, 0, 1) * (a[:, :, 3:] < 250)
    a[:, :, :3] = np.where(thing[:, :, None], np.minimum(a[:, :, :3] + black * colour, 255), colour)
    a[:, :, 3] = np.where(thing, a[:, :, 3], np.minimum(shade, 255))
    a[a[:, :, 3] < 3, 3] = 0
    return Image.fromarray(a.round().astype("uint8"))


def light(path, most):
    """As good as its weight allows."""
    return lambda picture: next(size for q in range(78, 34, -4) if (size := (picture.save(path, quality=q, speed=3) or path.stat().st_size / 1024)) <= most or q < 40)


def line(points):
    """Round the stand, from its front on the left, along the front first."""
    cx, cy = (sum(v) / len(points) for v in zip(*points, strict=True))
    start = min(range(len(points)), key=lambda i: abs(math.degrees(math.atan2(points[i][1] - cy, points[i][0] - cx)) - 150) % 360)
    round_ = points[start:] + points[:start]
    if sum(x * v - u * y for (x, y), (u, v) in zip(round_, round_[1:] + round_[:1], strict=True)) > 0:
        round_ = [round_[0], *round_[:0:-1]]
    half = len(round_) // 2
    some = fewer(round_[: half + 1], 0.35)[:-1] + fewer([*round_[half:], round_[0]], 0.35)[:-1]
    return "M" + "L".join(f"{x:g} {y:g}" for x, y in some) + "Z"


def main(drawn, ready, worlds):
    lines = {}
    for world in worlds:
        (ready / world).mkdir(parents=True, exist_ok=True)
        sides = {side: line([tuple(p) for p in points]) for side, points in json.loads((drawn / world / "shapes.json").read_text()).items()}
        lines[world] = sides
        said = []
        for file in sorted((drawn / world).glob("*.png")):
            picture, name = Image.open(file), file.stem
            picture = picture.convert("RGB") if name in GROUNDS else soften(picture, END, GOAL, SHADE[world]) if name == "goal" else soften(picture, STATION, STAND, SHADE[world])
            said.append(f"{name} {light(ready / world / f'{name}.avif', MOST.get(name, 11))(picture):.0f}")
        print(world, ", ".join(said), "KB")
    print(json.dumps(lines, indent=1))


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:] or WORLDS)
