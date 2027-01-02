"""What lies on the table of a lesson of Switching: the switch, running and out, the spark that shows where a mistake is, the light it becomes, and the notebook.

The app draws the rest by itself: the tray, the cables, the shadows, the names and the numbers, because they change with what the learner does.
Sizes are points of a phone's screen.

python art/worlds/lesson.py FOLDER [name ...] [--samples 40]
"""

import argparse
import math
from pathlib import Path

from clay import Camera, air, ball, block, bulb, clean, group, reed, shine, slab, sun, take, window
from switching import mushroom

import bpy
from mathutils import Vector

UP = 52  # degrees: a switch shows its lid, where its name stands, and its ports


class Table(Camera):
    UNIT = 40


def table(w, h, k, up):
    """A bright room. What lies in it has no shadow of its own, because a tray is light by day and dark by night."""
    clean()
    camera = Table(w, h, k, up)
    air("#ffffff", "#f3efff", 0.98)
    sun(58, -35, 1.7, "#fff8ee", 16)
    window((5, -10, 10), (0, 0, 0), 9, 200, "#ffffff")
    return camera


def switch(camera, x, y, size, lit=True):
    g = group(camera.at(x, y), size=size)
    # A step darker than the first drawing: a white name on it has to be read (5.5 to 1 at least).
    lid = shine("#393DB2" if lit else "#4E4B70", rough=0.55, coat=0.15, soft=0)
    block(2.76, 1.72, 0.62, 0.17, lid, (0, 0, 0.36), g)
    block(2.44, 0.08, 0.34, 0.06, shine("#201D4E", rough=0.6, coat=0.1, soft=0), (0, -0.85, 0.34), g)
    for j in range(8):
        x0 = -1.03 + j * 0.295
        block(0.21, 0.07, 0.17, 0.03, shine("#EDEBFA", rough=0.6, coat=0.1, soft=0), (x0, -0.89, 0.3), g)
        ball(0.028, shine("#7CF0C8", 1.6) if lit else shine("#B8B4D2"), (x0, -0.9, 0.45), on=g)


# How far each ray of the spark reaches, one after the other: a spark is never even.
RAYS = (1.0, 0.6, 0.82, 0.5, 0.94, 0.58, 0.76, 0.52, 0.88)


def burst(size, inside, turn=0.2):
    edge = []
    for i, far in enumerate(RAYS):
        for r, a in ((far, i), (inside * (0.9 + 0.2 * (i % 2)), i + 0.5)):
            t = turn + math.pi / 2 + a * 2 * math.pi / len(RAYS)
            edge.append((size * r * math.cos(t), size * r * math.sin(t)))
    return edge


def spark(camera):
    """It stands up and looks at us. Two embers fly off, so it is no star."""
    g = group(camera.at(25, 27, 0), (math.radians(90) - camera.up, 0, 0))
    for size, h, stuff, z in ((0.5, 0.14, shine("#EE4F0A", 0.35, rough=0.35, soft=0), 0), (0.3, 0.22, shine("#FFC23A", 1.1, rough=0.35, soft=0), 0.02)):
        slab(burst(size, 0.42), h, 0.05, stuff, (0, 0, z))
        bpy.context.collection.objects[-1].parent = g
    ball(0.05, shine("#F26A1B", 0.5), (0.43, 0.42, 0.05), on=g)
    ball(0.036, shine("#F58A2A", 0.6), (-0.5, 0.33, 0.05), on=g)


def light(camera):
    """What a spark becomes: one of the small mushrooms of this world, lit."""
    g = group(camera.at(24, 44), size=0.4)
    mushroom(g, "#FF8A00", "#FFC533", 0.52)
    bulb(camera.at(24, 46, 0.3) + Vector((0, -1, 0)), "#FFC85A", 6, 0.3)


def star(camera):
    """The same light where no mushrooms grow."""
    g = group(camera.at(24, 27, 0), (math.radians(90) - camera.up, 0, 0))
    edge = [((0.5 if i % 2 == 0 else 0.27) * math.sin(math.pi * i / 5), (0.5 if i % 2 == 0 else 0.27) * math.cos(math.pi * i / 5)) for i in range(10)]
    for size, h, stuff, z in ((1, 0.16, shine("#FF9F0A", 0.5, rough=0.35, soft=0), 0), (0.62, 0.24, shine("#FFE27A", 1.5, rough=0.35, soft=0), 0.02)):
        slab([(x * size, y * size) for x, y in edge], h, 0.06, stuff, (0, 0, z))
        bpy.context.collection.objects[-1].parent = g


def notebook(camera):
    g = group(camera.at(31, 31), (0, 0, math.radians(-14)))
    cover = shine("#E0609A", rough=0.5, coat=0.2, soft=0)
    block(1.0, 1.28, 0.07, 0.05, cover, (0, 0, 0.06), g)
    block(0.93, 1.2, 0.16, 0.03, shine("#FFF9EC", rough=0.8, coat=0, soft=0), (0.02, 0, 0.16), g)
    block(1.0, 1.28, 0.07, 0.05, cover, (0, 0, 0.27), g)
    block(0.5, 0.3, 0.03, 0.03, shine("#FFF3E2", rough=0.7, coat=0, soft=0), (0.06, 0.24, 0.31), g)
    block(0.075, 1.3, 0.05, 0.02, shine("#FFC62B", rough=0.4, coat=0.3, soft=0), (0.32, 0, 0.3), g)
    for i in range(6):
        y = -0.5 + i * 0.2
        reed([(-0.4, y, 0.3), (-0.55, y, 0.33), (-0.6, y, 0.17), (-0.52, y, 0.03)], 0.028, shine("#8E87D6", rough=0.3, coat=0.4, soft=0), g, steps=8)


# what, how large its picture is, how many pixels to a point, from how high it is seen
PIECES = {
    "switch": (lambda c: switch(c, 58, 40, 0.96), (116, 72), 4, UP),
    "switch-out": (lambda c: switch(c, 58, 40, 0.96, lit=False), (116, 72), 4, UP),
    "spark": (spark, (50, 50), 5, UP),
    "light": (light, (48, 48), 5, 18),
    "star": (star, (48, 48), 5, UP),
    "notebook": (notebook, (60, 56), 5, UP),
}

if __name__ == "__main__":
    asked = argparse.ArgumentParser()
    asked.add_argument("folder", type=Path)
    asked.add_argument("names", nargs="*")
    asked.add_argument("--samples", type=int, default=40)
    a = asked.parse_args()
    for name in a.names or PIECES:
        draw, size, k, up = PIECES[name]
        draw(table(*size, k, up))
        take(a.folder / f"{name}.png", a.samples)
