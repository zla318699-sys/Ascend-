"""The world of Switching: a night with lit mushrooms on switches, and a cable for a road.

The picture holds the place. What changes with the learner is drawn by the app on top of it: the light on the track round a station, the signs, the names, the cable.
Everything stands in the points of the screen it is made for: 390 by 844 for a phone, 973 by 725 for a computer, which shows it 1.2414 times larger.

python art/worlds/switching.py FOLDER [name ...] [--samples 40]
"""

import argparse
import math
import random
from pathlib import Path

from clay import Camera, air, ball, block, bulb, clay, clean, disc, group, lamp, reed, ring, shine, slab, sun, take, turned, window

import bpy
from mathutils import Vector

# rim, middle, how strongly it shines, how much it lights the ground
LOOKS = {
    "pink": ("#FF6FB0", "#FFD0E6", 0.95, 34),
    "cyan": ("#35D3DC", "#CFFFF6", 1.0, 40),
    "gold": ("#FFB21E", "#FFF3B0", 1.35, 95),
    "mint": ("#4FD98B", "#DDFFE2", 0.95, 36),
    "here": ("#8E66FF", "#DCCBFF", 0.85, 40),
    "dim": ("#C98A66", "#F0C39A", 0.16, 5),
    "off": ("#7C78BE", "#A19CD2", 0, 0),
}
# Which station stands on which side of the road. A lit one has the colour of its place, first to fourth.
STATIONS = ("pink-l", "cyan-r", "gold-l", "mint-r", "here-l", "here-r", "dim-l", "dim-r", "off-l", "off-r")
TURN = {"l": 8, "r": -10}
FRAME, STANDS = (176, 190), (88, 126)  # the picture of one station, and where the middle of its stand is


def night(w, h, k):
    clean()
    camera = Camera(w, h, k)
    air("#a9b0ee", "#8a63bb", 0.55)
    sun(38, 50, 1.25, "#cfd6ff", 10)
    window((-9, -6, 7), (0, 0, 0), 7, 140, "#FFB98A")
    return camera


def mushroom(on, rim, middle, light):
    lit = light > 0.5
    stem = lamp("#EBC3A6" if lit else "#A9A3D6", "#FFF3E2" if lit else "#C4C0EA", light * 0.4)
    turned([(0.46, 0), (0.5, 0.12), (0.38, 0.5), (0.33, 1.25), (0, 1.35)], stem, on=on)
    head = group((0, 0, 1.12), (math.radians(2), 0, 0), on=on)
    turned([(0, 0.06), (0.5, -0.02), (1.0, -0.1), (1.2, 0.0), (1.17, 0.2), (0.98, 0.52), (0.6, 0.78), (0, 0.9)], lamp(rim, middle, light), on=head)
    for round_, up, r in ((-90, 30, 0.17), (-38, 30, 0.12), (-142, 34, 0.13), (-70, 64, 0.13), (25, 42, 0.1), (165, 45, 0.1)):
        a, e = math.radians(round_), math.radians(up)
        at = (1.13 * math.cos(a) * math.cos(e), 1.13 * math.sin(a) * math.cos(e), 0.88 * math.sin(e) + 0.03)
        spot = ball(r, shine("#FFFDF2" if lit else "#D9D8F8", light * 0.7, rough=0.3, coat=0.55), at, (1, 1, 0.45), head)
        spot.rotation_euler = Vector(at).to_track_quat("Z", "Y").to_euler()


def small(at, size, colour, light):
    mushroom(group(at, size=size), colour, colour, light)


def fern(at, size, colour):
    g = group(at, size=size)
    for a in range(-60, 61, 24):
        t = math.radians(a)
        leaf = [(0, 0, 0), (math.sin(t) * 0.45, -0.1, 0.6 * math.cos(t) + 0.1), (math.sin(t) * 1.0, -0.25, 0.75 * math.cos(t) + 0.05)]
        reed(leaf, 0.12, clay(colour), g, thin=[1, 0.9, 0.35])


def tower(at, size, h):
    g = group(at, size=size)
    block(0.9, 0.7, h, 0.12, shine("#4A48A8"), (0, 0, h / 2), g)
    for i in range(int(h / 0.34)):
        for j in range(3):
            glass = shine(("#FFD65A", "#8FF5E0", "#FFB4D8")[(i * 2 + j) % 3], 2.6 if (i + j * 2) % 3 else 0.3)
            block(0.16, 0.05, 0.13, 0.03, glass, (-0.24 + j * 0.24, -0.35, 0.26 + i * 0.32), g)


def lantern(at, size):
    g = group(at, size=size)
    reed([(0, 0, 0), (0, 0, 0.9)], 0.07, clay("#8E87D6"), g)
    ball(0.26, shine("#FFC85A", 2.2), (0, 0, 1.08), on=g)


def lake(camera, x, y, rx, ry):
    at, u = camera.at(x, y), camera.UNIT
    side = [
        (rx / u * math.cos(t) * (1 + 0.07 * math.sin(3 * t) + 0.05 * math.cos(5 * t)), ry / u / math.sin(camera.up) * math.sin(t) * (1 + 0.08 * math.cos(2 * t)))
        for t in (2 * math.pi * i / 60 for i in range(60))
    ]
    slab([(a * 1.045, b * 1.05) for a, b in side], 0.10, 0.04, clay("#7A74C6", 0.8, 0), (at.x, at.y, 0.0))
    slab(side, 0.12, 0.02, clay("#2A3C8F", 0.07, 0, gleam=0.9), (at.x, at.y, 0.02))


def ground(camera, top, hills):
    far = camera.at(0, top).y
    bpy.ops.mesh.primitive_plane_add(size=1)
    plain = bpy.context.object
    plain.scale, plain.location = (80, 60, 1), (0, far - 30, 0)
    plain.data.materials.append(clay("#5A57A6", 0.9, 0))
    for x, y, rx, ry, h, colour in hills:
        ball(1, clay(colour, 0.92, 0), camera.at(x, y), (rx / camera.UNIT, ry / camera.UNIT * 1.2, h))


def fireflies(camera, many, x, y):
    random.seed(8)
    for _ in range(many):
        r = random.uniform(0.022, 0.042)
        ball(r, shine("#FFE9A0", 4.5), camera.at(random.uniform(*x), random.uniform(*y), random.uniform(1.0, 2.2)))


PLACES = {
    "phone": {
        "size": (390, 844), "top": 236, "flies": (24, (15, 375), (260, 640)), "lakes": [(246, 616, 108, 28)],
        "hills": [(345, 214, 150, 22, 1.05, "#4B4799"), (205, 214, 120, 20, 0.7, "#5550A8"), (10, 214, 120, 22, 0.95, "#4B4799"), (430, 262, 90, 34, 0.9, "#4E6FA6"), (-40, 320, 90, 60, 0.7, "#5C55AE"),
                  (440, 430, 120, 70, 0.6, "#4F8595"), (-60, 520, 110, 70, 0.55, "#4F8595"), (470, 700, 140, 90, 0.5, "#6A559F"), (-50, 740, 170, 90, 0.5, "#4F8595")],
        "towers": [(192, 243, 0.36, 1.5), (208, 241, 0.36, 2.5), (226, 243, 0.36, 1.9), (243, 242, 0.36, 2.2)],
        "lanterns": [(186, 602, 0.62), (338, 602, 0.62)],  # none where a station's name stands
        "ferns": [(30, 480, 0.8, "#3FB6A8"), (372, 560, 0.85, "#3FB6A8"), (196, 480, 0.55, "#4F8CE8"), (214, 352, 0.55, "#3FB6A8"), (24, 352, 0.7, "#8A6BEA"), (372, 404, 0.6, "#4F8CE8"),
                  (352, 272, 0.5, "#8A6BEA"), (366, 640, 0.9, "#4F8CE8"), (190, 660, 0.7, "#3FB6A8")],
        "small": [(42, 466, 0.24, "#5FE3E8", 1.0), (58, 474, 0.15, "#5FE3E8", 1.0), (208, 462, 0.16, "#FF8FC0", 0.8), (358, 408, 0.2, "#B79CFF", 0.9), (38, 338, 0.2, "#FF8FC0", 0.8),
                  (206, 556, 0.16, "#B79CFF", 0.9), (362, 548, 0.24, "#FFC85A", 0.9), (34, 664, 0.3, "#5FE3E8", 0.9), (54, 674, 0.18, "#FF8FC0", 0.9)],
    },
    "computer": {
        "size": (973, 725), "top": 205, "flies": (46, (15, 958), (225, 700)), "lakes": [(150, 640, 140, 34), (618, 690, 84, 19)],
        "hills": [(860, 184, 210, 24, 1.1, "#4B4799"), (600, 184, 190, 22, 0.75, "#5550A8"), (330, 184, 170, 20, 0.9, "#4B4799"), (70, 184, 180, 24, 1.0, "#4B4799"), (1010, 300, 150, 60, 0.9, "#4E6FA6"),
                  (-60, 330, 130, 80, 0.7, "#5C55AE"), (1010, 520, 140, 80, 0.6, "#4F8595"), (-80, 540, 150, 90, 0.55, "#4F8595"), (990, 770, 190, 100, 0.5, "#6A559F"), (60, 790, 230, 80, 0.5, "#4F8595"),
                  (420, 790, 190, 50, 0.4, "#6A559F")],
        "towers": [(560, 212, 0.4, 1.5), (578, 210, 0.4, 2.6), (598, 212, 0.4, 2.0), (616, 211, 0.4, 2.3), (636, 213, 0.4, 1.4)],
        "lanterns": [(62, 632, 0.66), (236, 634, 0.66), (556, 684, 0.56), (684, 686, 0.56), (30, 360, 0.5)],
        "ferns": [(58, 470, 0.95, "#3FB6A8"), (120, 330, 0.7, "#8A6BEA"), (556, 300, 0.5, "#8A6BEA"), (598, 470, 0.75, "#4F8CE8"), (884, 500, 0.85, "#4F8CE8"), (196, 404, 0.6, "#4F8CE8"),
                  (334, 690, 0.95, "#3FB6A8"), (34, 704, 1.0, "#8A6BEA"), (872, 712, 0.85, "#3FB6A8"), (470, 640, 0.65, "#3FB6A8"), (836, 560, 0.55, "#3FB6A8")],
        "small": [(76, 456, 0.28, "#5FE3E8", 1.0), (97, 466, 0.17, "#5FE3E8", 1.0), (134, 316, 0.21, "#FF8FC0", 0.8), (612, 456, 0.21, "#FF8FC0", 0.8), (866, 486, 0.24, "#B79CFF", 0.9), (210, 392, 0.17, "#B79CFF", 0.9),
                  (352, 676, 0.32, "#5FE3E8", 0.9), (375, 688, 0.19, "#FF8FC0", 0.9), (54, 690, 0.3, "#FF8FC0", 0.9), (888, 700, 0.24, "#FFC85A", 0.9), (456, 628, 0.18, "#B79CFF", 0.9), (568, 290, 0.16, "#5FE3E8", 0.9)],
    },
}


def world(name, k):
    p = PLACES[name]
    camera = night(*p["size"], k)
    ground(camera, p["top"], p["hills"])
    for each in p["lakes"]:
        lake(camera, *each)
    for x, y, size, h in p["towers"]:
        tower(camera.at(x, y), size, h)
    for x, y, size, colour in p["ferns"]:
        fern(camera.at(x, y), size, colour)
    for x, y, size, colour, light in p["small"]:
        small(camera.at(x, y), size, colour, light)
    for x, y, size in p["lanterns"]:
        lantern(camera.at(x, y), size)
    fireflies(camera, *p["flies"])


def shadow_only():
    bpy.ops.mesh.primitive_plane_add(size=80)
    bpy.context.object.data.materials.append(clay("#5A57A6", 0.9, 0))
    bpy.context.object.is_shadow_catcher = True


def switch(on, look):
    rim, middle, light, reach = LOOKS[look]
    off = look == "off"
    block(1.42, 0.95, 0.56, 0.18, shine("#6A66B2" if off else "#5C62E8"), (0, 0, 0.34), on)
    block(1.2, 0.08, 0.3, 0.07, clay("#221F58"), (0, -0.47, 0.34), on)
    for j, colour in enumerate(("#8FF5E0", "#FFD65A", "#FF8FC8", "#8FF5E0")):
        block(0.19, 0.08, 0.15, 0.03, shine("#A7A3DC" if off else "#F3EEFF"), (-0.42 + j * 0.28, -0.5, 0.3), on)
        ball(0.035, shine(colour, 2.6 if light > 0.4 else 0.5 if light else 0), (-0.42 + j * 0.28, -0.51, 0.43), on=on)
    mushroom(group((0, 0, 0.42), size=0.74, on=on), rim, middle, light)
    return rim, reach


def station(look, side, k):
    """A station on its stand. The track round it is empty: the app lays the light on it."""
    camera = night(*FRAME, k)
    shadow_only()
    g = group(camera.at(*STANDS))
    disc(1.16, 0.24, 0.1, clay("#6F6AB4" if look == "off" else "#9690E0"), (0, 0, 0.1), g)
    ring(1.0, 0.05, clay("#5B56A0"), (0, 0, 0.225), g)
    colour, reach = switch(group((0, 0, 0.2), (0, 0, math.radians(TURN[side])), on=g), look)
    if reach:
        bulb(camera.at(*STANDS) + Vector((0, -1.5, 1.1)), colour, reach)


def outline(side, k):
    """Only what stands in front of the track. finish.py reads where the light has to pass behind it."""
    camera = night(*FRAME, k)
    g = group(camera.at(*STANDS))
    switch(group((0, 0, 0.2), (0, 0, math.radians(TURN[side])), on=g), "off")


def moon(k):
    camera = night(140, 160, k)
    shadow_only()
    at = camera.at(70, 122)
    g = group(at, size=0.95)
    ball(1.12, shine("#FFF1C2", 1.3), (0, 0.4, 1.2), on=g)
    disc(1.05, 0.2, 0.09, clay("#9690E0"), (0, 0, 0.08), g)
    for x, z, r in ((-0.47, 0.42, 0.24), (0.40, 0.14, 0.16), (0.1, 0.64, 0.13), (-0.12, -0.1, 0.12)):
        ball(r, shine("#F3D88F", 0.95), (x, 0.4 - math.sqrt(1.104**2 - x * x - z * z), 1.2 + z), (1, 0.3, 1), g)
    bulb(at + Vector((0, -2.0, 1.8)), "#FFE3A0", 60, 1)


def around(which, k):
    """The small ones that light up beside a station when it does."""
    camera = night(60, 64, k)
    shadow_only()
    for x, y, size, colour, light in {"a": ((22, 46, 0.24, "#FFC85A", 1.1), (44, 52, 0.16, "#5FE3E8", 1.0)), "b": ((22, 46, 0.2, "#FFC85A", 1.1), (42, 42, 0.16, "#FF8FC0", 1.0))}[which]:
        small(camera.at(x, y), size, colour, light)


PICTURES = {
    "phone": lambda: world("phone", 1080 / 390),
    "computer": lambda: world("computer", 2),
    "moon": lambda: moon(3),
    **{f"around-{w}": (lambda w=w: around(w, 3)) for w in "ab"},
    **{f"outline-{s}": (lambda s=s: outline(s, 3)) for s in "lr"},
    **{name: (lambda name=name: station(*name.split("-"), 3)) for name in STATIONS},
}

if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("folder", type=Path)
    ask.add_argument("names", nargs="*", default=list(PICTURES))
    ask.add_argument("--samples", type=int, default=40)
    said = ask.parse_args()
    said.folder.mkdir(parents=True, exist_ok=True)
    for name in said.names or PICTURES:
        PICTURES[name]()
        take(said.folder / f"{name}.png", 4 if name.startswith("outline") else said.samples)
