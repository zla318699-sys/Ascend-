"""KAB, a small business of one's own: a market. Every station is a stall that opens, and the end is the learner's own shop."""

from shapes import *  # noqa: F403

WOOD, DARK = "#C98752", "#9A5F3A"
# The cloth of the roof, twice, and what lies on the table.
LOOKS = {"done-r": ("#1FA99A", "#FFF4E2"), "done-l": ("#7B4FC4", "#FFF4E2"), "here": ("#F0503F", "#FFF4E2"), "off": ("#C9A3B4", "#DDC0CB")}
GOODS = {"done-r": ("#FF9A2E", "#FFB84A"), "done-l": ("#FF7A9A", "#FFC53A"), "here": ("#F6C22F", "#8CCB4B")}
RUGS = {"done-r": ("#2C7F8E", "#F7E6C6", "#E8684A"), "done-l": ("#C4447A", "#F7E6C6", "#F6B93B"), "here": ("#7B3FA0", "#F7E6C6", "#F0883E"), "off": ("#C98FA3", "#DDB0BF", "#C98FA3")}
SIZE = 0.955


def light(w, h, k):
    return day(w, h, k, "#FFF3EC", "#F0A0B0", 0.62, 2.5, 190)


def awning(w, d, n, a, b, at, on, drop=0.34):
    """Stripes that fall forward and end in a round hem."""
    g = group(at, on=on)
    s = w / n
    for i in range(n):
        stuff = clay(a if i % 2 == 0 else b, 0.66, 0.1)
        x = -w / 2 + s * (i + 0.5)
        o = block(s * 1.01, d, 0.09, 0.03, stuff, (x, -d / 2, -drop / 2), g)
        o.rotation_euler = (math.atan2(drop, d), 0, 0)
        c = disc(s / 2, 0.09, 0.03, stuff, (x, -d * 0.99, -drop + 0.03), g)
        c.rotation_euler = (math.radians(90), 0, 0)
        block(s * 1.01, 0.1, 0.2, 0.03, stuff, (x, -d * 0.985, -drop + 0.1), g)
    return g


def fruit(on, at, colours, w, rows=2, n=4, r=0.13):
    for j in range(rows):
        for i in range(n):
            ball(r, clay(colours[(i + j) % len(colours)], 0.5, 0.2), (at[0] - w / 2 + w * (i + 0.5) / n, at[1] + j * 0.2, at[2] + j * 0.08), on=on)


def crate(at, size, colours, on=None, turn=0):
    g = group(at, (0, 0, math.radians(turn)), size, on)
    block(1.0, 0.7, 0.36, 0.06, clay(WOOD), (0, 0, 0.18), g)
    for z in (0.12, 0.27):
        block(1.04, 0.74, 0.07, 0.02, clay("#DDA06A"), (0, 0, z), g)
    fruit(g, (0, -0.12, 0.38), colours, 0.9, 2, 4, 0.14)


def stall(on, look):
    a, b = LOOKS[look]
    off = look == "off"
    wood, dark = clay("#BE9AA8" if off else WOOD), clay("#A98796" if off else DARK)
    block(1.75, 0.72, 0.62, 0.08, wood, (0, -0.05, 0.36), on)
    for x in (-0.6, -0.2, 0.2, 0.6):
        block(0.36, 0.05, 0.46, 0.02, dark if off else clay("#DDA06A"), (x, -0.42, 0.36), on)
    for x in (-0.82, 0.82):
        for y, z in ((-0.36, 1.42), (0.42, 1.78)):
            reed([(x, y, 0.05), (x, y, z)], 0.055, wood, on)
    if off:
        block(1.62, 0.1, 0.9, 0.04, clay("#B58FA1"), (0, -0.3, 1.02), on)
        for z in (0.72, 0.9, 1.08, 1.26):
            block(1.6, 0.05, 0.05, 0.02, clay("#9F7B8C"), (0, -0.36, z), on)
    else:
        fruit(on, (0, -0.22, 0.72), GOODS[look], 1.6, 2, 6, 0.14)
        reed([(-0.8, 0.38, 1.16), (0.8, 0.38, 1.16)], 0.04, wood, on)
        for i, c in enumerate(("#FF8FB0", "#FFD65A", "#7FD6C6", "#FFF4E2")):
            turned([(0, 0), (0.1, 0), (0.12, 0.1), (0.1, 0.2), (0.06, 0.24), (0, 0.25)], clay(c), (-0.55 + i * 0.37, 0.36, 1.2), on=on, steps=24)
        ball(0.1, shine("#FFE08A", 3.2), (0, -0.2, 1.3), on=on)
    awning(2.0, 1.15, 7, a, b, (0, 0.5, 1.9), on)
    if look == "here":
        reed([(0, 0.5, 1.85), (0, 0.5, 2.6)], 0.04, clay(DARK), on)
        plate([(0, 0), (0.62, 0.18), (0, 0.36)], 0.06, 0.02, clay("#FFC53A"), (0.03, 0.5, 2.22), (math.radians(90), 0, 0), on)


def palm(at, size):
    g = group(at, size=size)
    turned([(0, 0), (0.34, 0), (0.42, 0.35), (0.4, 0.5), (0.33, 0.5), (0.3, 0.42), (0, 0.4)], clay("#E8684A"), on=g, steps=40)
    ring(0.38, 0.04, clay("#F7E6C6"), (0, 0, 0.3), g)
    for i in range(9):
        t = 2 * math.pi * i / 9
        c, s = math.cos(t), math.sin(t)
        reed([(0, 0, 0.45), (0.35 * c, 0.35 * s, 1.15), (0.9 * c, 0.9 * s, 0.95 + 0.1 * (i % 2))], 0.12, clay(("#2FA36B", "#4CBB7A")[i % 2]), g, thin=[0.5, 1, 0.3])


def umbrella(at, size, a, b):
    g = group(at, size=size)
    reed([(0, 0, 0), (0, 0, 1.6)], 0.05, clay("#FFF4E2"), g)
    n = 8
    for i in range(n):
        t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        b_ = bmesh.new()
        top = b_.verts.new((0, 0, 1.95))
        rings = []
        for r, z in ((0.45, 1.84), (0.85, 1.6), (1.1, 1.3)):
            rings.append([b_.verts.new((r * math.cos(t0 + (t1 - t0) * j / 6), r * math.sin(t0 + (t1 - t0) * j / 6), z - 0.05 * math.sin(math.pi * j / 6))) for j in range(7)])
        for j in range(6):
            b_.faces.new((top, rings[0][j], rings[0][j + 1]))
        for p, q in zip(rings, rings[1:]):
            for j in range(6):
                b_.faces.new((p[j], q[j], q[j + 1], p[j + 1]))
        m = bpy.data.meshes.new("u")
        b_.to_mesh(m)
        b_.free()
        o = put(m, clay(a if i % 2 else b), on=g)
        o.modifiers.new("t", "SOLIDIFY").thickness = 0.05
    ball(0.08, clay("#FFC53A"), (0, 0, 1.98), on=g)


def stand(_side):
    return moved(soft_rect(3.15, 2.5, 0.3), (0, -0.1, 0.06), size=SIZE)


def station(camera, at, look, side):
    shadow_only("#EDA7B5")
    which = look if look in LOOKS else f"{look}-{side}"
    g = group(camera.at(*at), size=SIZE)
    a, b, c = RUGS[which]
    plate(soft_rect(2.7, 2.1, 0.16), 0.08, 0.03, clay(a), (0, -0.1, 0.05), on=g)
    plate(soft_rect(2.36, 1.76, 0.12), 0.05, 0.02, clay(b), (0, -0.1, 0.09), on=g)
    plate(soft_rect(2.2, 1.6, 0.1), 0.05, 0.02, clay(c), (0, -0.1, 0.105), on=g)
    for s in (-1, 1):
        for i in range(9):
            block(0.14, 0.09, 0.05, 0.02, clay(b), (s * 1.42, -1.0 + i * 0.225, 0.05), g)
        for i in range(5):
            plate(poly(4, 0.13), 0.04, 0.01, clay(b), (-0.88 + i * 0.44, -0.1 + s * 0.66, 0.13), on=g)
    stall(group((0, 0.12, 0.1), (0, 0, math.radians(-10 if side == "r" else 10)), 0.98, g), which)


def goal(camera, at):
    shadow_only("#EDA7B5")
    g = group(camera.at(*at), (0, 0, math.radians(6)), 0.84)
    plate(soft_rect(4.3, 2.9, 0.3), 0.16, 0.05, clay("#FFF4E2"), (0, 0, 0.08), on=g)
    block(3.1, 1.7, 1.7, 0.14, clay("#FFE2A8"), (0, 0.25, 0.95), g)
    block(2.5, 1.5, 1.15, 0.14, clay("#F0503F"), (0, 0.32, 2.3), g)
    block(3.25, 1.82, 0.16, 0.06, clay("#FFF4E2"), (0, 0.25, 1.8), g)
    block(2.66, 1.64, 0.16, 0.06, clay("#FFF4E2"), (0, 0.32, 2.9), g)
    glass = shine("#FFE9A0", 1.5)
    for x in (-0.95, 0.95):
        block(0.85, 0.08, 0.8, 0.06, glass, (x, -0.62, 0.82), g)
    block(0.62, 0.1, 1.1, 0.08, clay("#1FA99A"), (0, -0.62, 0.62), g)
    ball(0.05, clay(GOLD), (0.2, -0.7, 0.62), on=g)
    for x in (-0.75, 0, 0.75):
        disc(0.24, 0.1, 0.04, glass, (x, -0.44, 2.3), g).rotation_euler = (math.radians(90), 0, 0)
    awning(3.3, 0.95, 9, "#1FA99A", "#FFF4E2", (0, -0.55, 1.75), g, 0.36)
    for i in range(9):
        plate(
            [(-0.13, 0), (0.13, 0), (0, -0.27)], 0.04, 0.01, clay(("#F0503F", "#FFC53A", "#1FA99A", "#7B3FA0")[i % 4]), (-1.14 + i * 0.285, -0.55, 2.84 - 0.05 * (i % 2)), (math.radians(80), 0, 0), g
        )
    for x in (-0.95, 0.95):
        turned([(0, 0), (0.2, 0), (0.24, 0.24), (0, 0.24)], clay("#E8684A"), (x, 0.35, 2.96), on=g, steps=24)
        ball(0.3, clay("#4CBB7A"), (x, 0.35, 3.34), (1, 1, 0.9), g)
    star = [(r * math.sin(math.pi * i / 5), r * math.cos(math.pi * i / 5)) for i, r in enumerate([0.42, 0.19] * 5)]
    reed([(0, 0.3, 2.9), (0, 0.3, 3.35)], 0.06, clay("#9A5F3A"), g)
    plate(star, 0.16, 0.05, shine(GOLD, 0.7), (0, 0.3, 3.6), (math.radians(80), 0, 0), g)


def ground(camera, w, h):
    plain("#EDA7B5")
    dice, tones = random.Random(4), ("#F8C6CD", "#F6C0C8", "#FACDD2", "#F5BBC5")
    tile = plate(soft_rect(1.5, 1.5, 0.12), 0.09, 0.03, clay(tones[0]), (0, 0, -9))
    across, down = math.ceil(w / 50 / 2 / 1.56) + 1, math.ceil(h / 50 / 2 / math.sin(camera.up) / 1.56) + 1
    for i in range(-across, across + 1):
        for j in range(-down, down + 1):
            again(tile, (i * 1.56 + (0.78 if j % 2 else 0), j * 1.56, 0), clay(dice.choice(tones)))


RED, TEAL, VIOLET, ORANGE, CREAM = "#F0503F", "#1FA99A", "#7B3FA0", "#F0883E", "#FFF4E2"
PLACES = {
    "strip": {
        "umbrellas": [(46, 66, 0.72, RED)],
        "palms": [(104, 92, 0.62)],
        "crates": [(74, 100, 0.5, ("#F6C22F", "#FF9A2E"), 10), (150, 96, 0.42, (RED, "#8CCB4B"), -12)],
    },
    "phone": {
        "umbrellas": [(378, 330, 0.62, RED), (12, 424, 0.66, TEAL), (380, 528, 0.6, VIOLET), (10, 690, 0.6, ORANGE)],
        "palms": [(366, 214, 0.74), (18, 306, 0.66), (18, 566, 0.74), (372, 640, 0.8)],
        "crates": [
            (196, 462, 0.48, (RED, "#FF7A5A"), 12),
            (190, 312, 0.44, ("#8CCB4B", "#F6C22F"), -14),
            (352, 352, 0.4, ("#FF9A2E",), 20),
            (38, 446, 0.42, (VIOLET, "#B06AD0"), -8),
            (194, 570, 0.48, ("#F6C22F", "#FF9A2E"), 6),
            (352, 552, 0.42, (RED, "#8CCB4B"), -18),
        ],
    },
    "computer": {
        "umbrellas": [(70, 130, 0.86, RED), (112, 452, 0.84, TEAL), (594, 330, 0.66, VIOLET), (436, 74, 0.72, ORANGE), (604, 640, 0.8, RED), (958, 470, 0.9, TEAL), (60, 690, 0.8, VIOLET)],
        "palms": [(40, 262, 0.95), (330, 60, 0.7), (566, 118, 0.84), (28, 560, 1.0), (366, 690, 0.95), (962, 210, 0.9), (610, 500, 0.7), (800, 712, 0.9), (150, 60, 0.6)],
        "crates": [
            (112, 158, 0.56, (RED, "#FF7A5A"), 12),
            (150, 330, 0.56, ("#8CCB4B", "#F6C22F"), -14),
            (380, 268, 0.46, ("#FF9A2E",), 20),
            (152, 486, 0.52, (VIOLET, "#B06AD0"), -8),
            (398, 420, 0.46, ("#F6C22F", "#FF9A2E"), 6),
            (410, 560, 0.5, (RED, "#8CCB4B"), -18),
            (474, 100, 0.5, (TEAL, "#8CCB4B"), 16),
            (560, 676, 0.56, ("#FF9A2E", RED), 10),
            (200, 660, 0.5, ("#8CCB4B", "#F6C22F"), -10),
        ],
    },
}


def things(camera, name):
    for x, y, s, c in PLACES[name]["umbrellas"]:
        umbrella(camera.at(x, y), s, c, CREAM)
    for x, y, s in PLACES[name]["palms"]:
        palm(camera.at(x, y), s)
    for x, y, s, c, t in PLACES[name]["crates"]:
        crate(camera.at(x, y), s, c, turn=t)
