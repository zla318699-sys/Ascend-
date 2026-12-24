"""python art/leaves.py : the shadow that a branch outside the window throws on the wall.

One small picture for all rooms: black, transparent, very soft. The page decides how strong it is.
"""

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / "apps/web/public/objects/leaves.webp"
W, H, SEED = 1200, 900, 11


def leaf(draw, x, y, angle, length, width):
    side = [(t / 14, width * math.sin(math.pi * (t / 14) ** 0.8) ** 0.9 if 0 < t < 14 else 0) for t in range(15)]
    outline = [(t * length, w / 2) for t, w in side] + [(t * length, -w / 2) for t, w in reversed(side)]
    c, s = math.cos(angle), math.sin(angle)
    draw.polygon([(x + a * c - b * s, y + a * s + b * c) for a, b in outline], fill=255)


def branch(draw, rng, x, y, angle, length, size):
    steps = 10
    for i in range(steps):
        t = i / steps
        bend = angle + 0.5 * t
        nx, ny = x + math.cos(bend) * length / steps, y + math.sin(bend) * length / steps
        draw.line([(x, y), (nx, ny)], fill=255, width=max(2, int(7 * (1 - t))))
        for side in (-1, 1):
            leaf(draw, nx, ny, bend + side * (0.75 + rng.random() * 0.35), size * (1.1 - 0.5 * t) * (0.8 + rng.random() * 0.4), size * 0.34 * (1.1 - 0.4 * t))
        x, y = nx, ny


if __name__ == "__main__":
    rng = random.Random(SEED)
    near, far = Image.new("L", (W, H)), Image.new("L", (W, H))
    for at, angle, length, size in (((-30, 120), 0.12, 1000, 128), ((300, -60), 0.95, 720, 118), ((-40, 470), -0.02, 620, 120)):
        branch(ImageDraw.Draw(near), rng, *at, angle, length, size)
    for at, angle, length, size in (((90, -70), 0.95, 900, 96), ((640, -80), 0.8, 640, 92)):
        branch(ImageDraw.Draw(far), rng, *at, angle, length, size)
    soft = Image.new("L", (W, H))
    soft.paste(255, mask=near.filter(ImageFilter.GaussianBlur(6)))
    veil = far.filter(ImageFilter.GaussianBlur(15)).point(lambda v: int(v * 0.55))
    both = Image.composite(soft, veil, soft)
    # Fades away from the window, so the picture has no edge.
    fade = Image.new("L", (W, H))
    fade.putdata([int(255 * max(0, 1 - (x / W) ** 1.7) * max(0, 1 - (y / H) ** 2.2)) for y in range(H) for x in range(W)])
    alpha = Image.new("L", (W, H))
    alpha.paste(both, mask=fade)
    picture = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    picture.putalpha(alpha)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    picture.resize((480, 360), Image.LANCZOS).save(OUT, "WEBP", quality=30, alpha_quality=92, method=6)
    print(OUT.stat().st_size, "bytes")
