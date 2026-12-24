"""The memory palace: one home, five stations, seen from above as a dolls' house without its front walls.

The stations are the five the app starts with: door, living room, kitchen, desk, bed. Each one is a named part, so the
live scene can walk to it, and `anchors()` says where each one lies in the picture, so pins can stand on the still.
"""

import math

from objects.seed import pot

HALF = math.pi / 2
W = 6.4  # the floor is a square of this side, centred on the origin
H = 2.7  # height of the walls
SHAPE = (1.2, 1.0)
VIEW = {"ortho": 10.4, "eye": (-14, -14, 13.2), "look": (0.1, 0.1, 0.95)}
STATIONS = {"door": (-3.0, -1.75, 0.85), "living": (-0.35, -1.0, 0.95), "kitchen": (2.55, -0.9, 1.25), "desk": (0.75, 2.5, 1.45), "bed": (-1.95, 1.6, 0.95)}


def build(s):
    floor(s)
    door(s)
    living(s)
    kitchen(s)
    desk(s)
    bed(s)


def floor(s):
    with s.part("house"):
        s.box("base", (W + 0.5, W + 0.5, 0.3), "stone", bevel=0.08, at=(0, 0, -0.27))
        for i in range(16):
            y = -W / 2 + 0.2 + i * 0.4
            s.box("plank", (W, 0.385, 0.05), "pale" if i % 3 else "wood-light", bevel=0.008, at=(0, y, -0.1))
        # The two far walls. The near ones are left out, so one can look in.
        s.box("wall-back", (W + 0.36, 0.2, H), "wall", bevel=0.03, at=(0.08, W / 2 + 0.1, H / 2 - 0.12))
        s.box("wall-side", (0.2, W + 0.2, H), "wall-deep", bevel=0.03, at=(W / 2 + 0.1, 0, H / 2 - 0.12))
        s.box("skirt", (W, 0.05, 0.16), "ceramic", bevel=0.01, at=(0, W / 2 - 0.02, 0.0))
        s.box("skirt2", (0.05, W, 0.16), "ceramic", bevel=0.01, at=(W / 2 - 0.02, 0, 0.0))
        # A low wall divides the bedroom from the living room.
        s.box("divide", (0.14, 1.9, 0.95), "wall", bevel=0.03, at=(-0.55, W / 2 - 0.95, 0.36))
        s.slab("shelf", (0.24, 1.9, 0.05), "wood", radius=0.03, bevel=0.01, at=(-0.55, W / 2 - 0.95, 0.83))
        pot(s, at=(-0.55, 1.62, 0.88), size=0.3, stuff="clay")
        s.sprout(at=(-0.55, 1.62, 1.08), size=0.62, turn=0.5)


def arch(s, name, width, height, depth, stuff, at, turn=(0, 0, 0), bevel=0.02):
    """The arched window of ASCEND, as a solid."""
    import bpy

    r, n = width / 2, 20
    ring = [(-r, 0), (r, 0)] + [(r * math.cos(a), height - r + r * math.sin(a)) for a in (math.pi * i / n for i in range(n + 1))]
    k = len(ring)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -depth / 2, z) for x, z in ring] + [(x, depth / 2, z) for x, z in ring], [], [tuple(range(k)), tuple(reversed(range(k, 2 * k)))] + [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)])
    return s.add(name, mesh, stuff, at=at, turn=turn, bevel=bevel)


def door(s):
    with s.part("door", at=(-W / 2 - 0.02, -1.75, -0.07), turn=(0, 0, HALF)):
        arch(s, "frame", 1.3, 2.3, 0.2, "ceramic", (0, 0, 0))
        arch(s, "leaf", 1.06, 2.14, 0.24, "deep", (0, 0, 0))
        for z in (0.5, 1.12):
            s.slab("panel", (0.66, 0.44, 0.03), "leaf-deep", radius=0.05, bevel=0.01, at=(0, 0.11, z), turn=(-HALF, 0, 0))
            s.slab("panel", (0.66, 0.44, 0.03), "leaf-deep", radius=0.05, bevel=0.01, at=(0, -0.11, z), turn=(HALF, 0, 0))
        for y in (-0.17, 0.17):
            s.ball("handle", 0.055, "brass", at=(0.38, y, 0.98))
        s.slab("mat", (1.1, 0.6, 0.04), "accent", radius=0.1, bevel=0.012, at=(0, -0.62, 0.02))
    pot(s, at=(-2.72, -2.82, -0.07), size=0.5, stuff="clay")
    for i in range(6):
        a = i * 1.05
        s.leaf(f"palm{i}", 0.86, 0.3, "leaf" if i % 2 else "leaf-deep", at=(-2.72, -2.82, 0.28), turn=(0, -0.95 - 0.12 * (i % 3), a), bend=0.62, fold=0.25)


def living(s):
    with s.part("living", at=(-0.75, -1.55, -0.07)):
        s.rod("rug", 1.28, 0.03, "leaf", at=(0, 0, 0.0))
        s.rod("rug2", 1.08, 0.034, "ceramic", at=(0, 0, 0.0))
        with s.part("sofa", at=(0.05, 0.98, 0)):
            s.slab("seat", (1.86, 0.84, 0.34), "deep", radius=0.16, bevel=0.07, at=(0, 0, 0.12))
            s.slab("rest", (1.86, 0.3, 0.78), "deep", radius=0.12, bevel=0.07, at=(0, 0.34, 0.12))
            for x in (-0.86, 0.86):
                s.slab("arm", (0.24, 0.84, 0.56), "deep", radius=0.11, bevel=0.07, at=(x, 0, 0.12))
            for x, stuff, t in ((-0.42, "accent", 0.2), (0.38, "ceramic", -0.15)):
                s.slab("cushion", (0.46, 0.46, 0.16), stuff, radius=0.12, bevel=0.07, at=(x, 0.16, 0.66), turn=(HALF - 0.35, t, 0))
        with s.part("table", at=(-0.08, -0.12, 0)):
            s.rod("top", 0.46, 0.07, "wood", at=(0, 0, 0.36))
            for i in range(3):
                a = math.tau * i / 3
                s.rod("leg", 0.035, 0.36, "wood", at=(0.3 * math.cos(a), 0.3 * math.sin(a), 0.02))
            s.slab("book", (0.34, 0.24, 0.05), "clay", radius=0.02, bevel=0.01, at=(-0.08, 0.04, 0.43), turn=(0, 0, 0.4))
            s.lathe("cup", [(0, 0), (0.06, 0), (0.08, 0.1), (0.07, 0.1), (0.05, 0.02), (0, 0.02)], "ceramic", at=(0.2, -0.12, 0.43))
        with s.part("lamp", at=(1.2, 0.86, 0)):
            s.rod("foot", 0.17, 0.04, "brass")
            s.rod("pole", 0.022, 1.5, "brass", at=(0, 0, 0.03))
            s.lathe("shade", [(0.3, 0), (0.2, 0.32), (0.19, 0.32), (0.28, 0.01)], "ceramic", at=(0, 0, 1.4))
            s.ball("bulb", 0.09, "light", at=(0, 0, 1.5))


def kitchen(s):
    with s.part("kitchen", at=(2.78, -1.1, -0.07)):
        s.box("counter", (0.74, 2.7, 0.84), "ceramic", bevel=0.03, at=(0, 0, 0.44))
        s.slab("worktop", (0.84, 2.8, 0.08), "wood", radius=0.04, bevel=0.02, at=(-0.02, 0, 0.86))
        for i in range(4):
            y = -0.99 + i * 0.66
            s.box("front", (0.03, 0.6, 0.66), "leaf" if i != 1 else "ink", bevel=0.012, at=(-0.385, y, 0.44))
            s.rod("pull", 0.018, 0.26, "brass", at=(-0.42, y - 0.13, 0.7), turn=(-HALF, 0, 0))
        for i in range(2):
            s.rod("ring", 0.15, 0.02, "ink", at=(0, -0.5 + i * 0.38, 0.945))
        s.lathe("pan", [(0, 0), (0.13, 0), (0.16, 0.13), (0.145, 0.13), (0.12, 0.02), (0, 0.02)], "clay", at=(0, -0.5, 0.965))
        s.rod("grip", 0.02, 0.26, "wood", at=(-0.15, -0.5, 1.07), turn=(0, -HALF, 0))
        s.slab("sink", (0.46, 0.56, 0.03), "steel", radius=0.1, bevel=0.01, at=(0, 0.6, 0.935))
        s.tube("tap", [(0.24, 0.6, 0.94), (0.24, 0.6, 1.22), (0.12, 0.6, 1.3), (0.02, 0.6, 1.2)], 0.024, "brass")
        s.slab("shelf", (0.3, 2.2, 0.06), "wood", radius=0.03, bevel=0.012, at=(0.2, 0, 1.72))
        for i, (y, h, stuff) in enumerate(((-0.86, 0.26, "clay"), (-0.6, 0.2, "ceramic"), (-0.36, 0.3, "deep"), (0.3, 0.2, "ceramic"), (0.54, 0.28, "clay"))):
            s.lathe(f"jar{i}", [(0, 0), (0.09, 0), (0.1, 0.03), (0.1, h - 0.05), (0.07, h), (0, h)], stuff, at=(0.2, y, 1.78))
        pot(s, at=(0.2, 0.92, 1.78), size=0.24, stuff="deep")
        s.sprout(at=(0.2, 0.92, 1.94), size=0.46, turn=0.2)


def desk(s):
    with s.part("desk", at=(0.95, 2.62, -0.07)):
        s.slab("top", (1.9, 0.84, 0.07), "wood", radius=0.06, bevel=0.018, at=(0, 0, 0.8))
        for x in (-0.84, 0.84):
            for y in (-0.32, 0.32):
                s.rod("leg", 0.04, 0.8, "brass", at=(x, y, 0))
        s.box("drawers", (0.5, 0.7, 0.4), "ceramic", bevel=0.02, at=(0.6, 0, 0.6))
        with s.part("lamp", at=(-0.72, 0.16, 0.87)):
            s.rod("foot", 0.12, 0.03, "brass")
            s.tube("arm", [(0, 0, 0.02), (-0.04, 0.02, 0.3), (0.04, 0, 0.5), (0.2, -0.08, 0.56)], 0.018, "brass")
            s.lathe("shade", [(0.14, 0), (0.06, 0.13), (0, 0.14), (0.05, 0.12), (0.12, 0)], "deep", at=(0.24, -0.1, 0.46))
            s.ball("bulb", 0.05, "light", at=(0.24, -0.1, 0.49))
        s.slab("open", (0.56, 0.38, 0.03), "paper", radius=0.02, bevel=0.006, at=(-0.12, -0.1, 0.87), turn=(0, 0, 0.12))
        for i, (h, stuff) in enumerate(((0.36, "clay"), (0.42, "deep"), (0.34, "ceramic"), (0.4, "leaf"), (0.38, "accent"))):
            s.box("book", (0.075, 0.27, h), stuff, bevel=0.012, at=(0.36 + i * 0.09, 0.2, 0.87 + h / 2))
        # The arched window above the desk.
        arch(s, "frame", 1.36, 1.36, 0.1, "ceramic", (0, 0.5, 1.12))
        arch(s, "sky", 1.16, 1.24, 0.12, "sky", (0, 0.5, 1.16))
        s.box("bar", (0.04, 0.14, 1.2), "ceramic", bevel=0.01, at=(0, 0.49, 1.74))
        s.box("bar2", (1.16, 0.14, 0.04), "ceramic", bevel=0.01, at=(0, 0.49, 1.78))
        with s.part("chair", at=(-0.1, -0.86, 0), turn=(0, 0, 0.3)):
            s.slab("seat", (0.54, 0.52, 0.09), "clay", radius=0.12, bevel=0.035, at=(0, 0, 0.46))
            s.slab("rest", (0.52, 0.42, 0.08), "clay", radius=0.12, bevel=0.03, at=(0, -0.24, 0.8), turn=(HALF - 0.1, 0, 0))
            for x in (-0.2, 0.2):
                for y in (-0.2, 0.2):
                    s.rod("leg", 0.028, 0.46, "wood", at=(x, y, 0))
            for x in (-0.18, 0.18):
                s.rod("post", 0.022, 0.4, "wood", at=(x, -0.22, 0.52))


def bed(s):
    with s.part("bed", at=(-1.95, 1.88, -0.07)):
        s.slab("frame", (1.62, 2.24, 0.24), "wood", radius=0.1, bevel=0.03, at=(0, 0, 0.1))
        s.slab("mattress", (1.5, 2.1, 0.26), "ceramic", radius=0.16, bevel=0.08, at=(0, 0, 0.32))
        s.slab("cover", (1.56, 1.36, 0.14), "leaf-deep", radius=0.14, bevel=0.06, at=(0, -0.36, 0.5))
        s.slab("fold", (1.56, 0.32, 0.17), "accent", radius=0.12, bevel=0.06, at=(0, 0.2, 0.5))
        for x in (-0.36, 0.36):
            s.slab("pillow", (0.62, 0.42, 0.2), "paper", radius=0.16, bevel=0.09, at=(x, 0.76, 0.54), turn=(0.16, 0, 0))
        s.slab("head", (1.74, 0.12, 1.06), "wood", radius=0.05, bevel=0.03, at=(0, 1.16, 0.0))
        with s.part("stand", at=(1.02, 0.86, 0)):
            s.box("box", (0.42, 0.42, 0.46), "wood", bevel=0.03, at=(0, 0, 0.25))
            s.lathe("base", [(0, 0), (0.07, 0), (0.05, 0.1), (0.02, 0.16), (0, 0.16)], "brass", at=(0, 0, 0.48))
            s.ball("globe", 0.13, "light", at=(0, 0, 0.74))


def anchors(s) -> dict[str, tuple[float, float]]:
    """Where each station lies in the picture, in per cent from the upper left."""
    import bpy
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector

    bpy.context.view_layer.update()
    out = {}
    for name, at in STATIONS.items():
        p = world_to_camera_view(s.scene, s.scene.camera, Vector(at))
        out[name] = (round(p.x * 100, 2), round((1 - p.y) * 100, 2))
    return out
