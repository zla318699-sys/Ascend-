"""From the drawn pieces to what the app loads: the shadow fades before the picture ends, the edge of the thing itself stays as it was drawn, and each piece becomes WebP.

It also works out where the light on the track passes behind a station, as an SVG path in the points of the station's own picture (176 by 190).

python art/worlds/finish.py DRAWN READY
"""

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

K = 3  # pixels to a point in every piece but the two worlds
MIDDLE = (88, 126)
UP = math.radians(40)
RINGS = {"track": (1.0, 0.225), "round": (1.42, 0.06)}  # how far from the middle, and how high: in units of 50 points
SKY = {"phone": 165 / 844, "computer": 140 / 725}  # above this part of its height a world holds nothing: the app draws the sky


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def soften(name, picture):
    a = np.array(picture.convert("RGBA")).astype(float)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    solid = Image.fromarray(((a[:, :, 3] > 250) * 255).astype("uint8"))
    thing = np.array(solid.filter(ImageFilter.MaxFilter(7))) > 0
    from_edge = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / K
    station = w == 176 * K
    shade = a[:, :, 3] * smooth(from_edge / (22 if station else 10))
    if station:
        shade *= smooth((1.12 - np.hypot((x - 88 * K) / (86 * K), (y - 122 * K) / (62 * K))) / 0.42)
    if name == "moon":
        shade *= smooth((y / K - 108) / 14)  # no shadow stands in the sky
    a[:, :, 3] = np.where(thing, a[:, :, 3], shade)
    a[a[:, :, 3] < 5, 3] = 0
    return Image.fromarray(a.round().astype("uint8"))


def outline(picture):
    """The side of what stands in front of the track, down its left and up its right."""
    solid = np.array(picture.convert("RGBA"))[:, :, 3] > 128
    rows = [(y, np.flatnonzero(row)) for y, row in enumerate(solid) if row.sum() > 2]
    return [(r[0] / K, (y + 0.5) / K) for y, r in rows], [((r[-1] + 1) / K, (y + 0.5) / K) for y, r in rows][::-1]


def fewer(points, off=0.22):
    """The same line with only the points that it needs."""
    if len(points) < 3:
        return points
    (ax, ay), (bx, by) = points[0], points[-1]
    long = math.hypot(bx - ax, by - ay) or 1
    away = [abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long for x, y in points[1:-1]]
    most = max(range(len(away)), key=away.__getitem__)
    return [points[0], points[-1]] if away[most] <= off else fewer(points[: most + 2], off)[:-1] + fewer(points[most + 1 :], off)


def main(drawn, ready):
    ready.mkdir(parents=True, exist_ok=True)
    shapes = {name: {"cy": round(MIDDLE[1] - z * math.cos(UP) * 50, 2), "rx": R * 50, "ry": round(R * 50 * math.sin(UP), 2)} for name, (R, z) in RINGS.items()}
    for file in sorted(drawn.glob("*.png")):
        picture, name = Image.open(file), file.stem
        if name.startswith("outline-"):
            left, right = outline(picture)
            shapes[name] = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in fewer(left) + fewer(right)) + "Z"
            continue
        if name in SKY:
            picture = picture.crop((0, int(picture.height * SKY[name]), picture.width, picture.height))
        else:
            picture = soften(name, picture)
        picture.save(ready / f"{name}.webp", quality=74, method=6, alpha_quality=70)
        print(f"{name:10} {picture.width}x{picture.height} {(ready / f'{name}.webp').stat().st_size / 1024:.1f} KB")
    (ready / "shapes.json").write_text(json.dumps(shapes, indent=1) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
