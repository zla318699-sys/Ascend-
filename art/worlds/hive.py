"""Office and internet: a beehive, because in Arabic a cell of Excel and a cell of bees are one word. The ground is cells, and every station is a hive."""

from shapes import *  # noqa: F403

LOOKS = {"done-r": ("#F59A23", "#FFC24D"), "done-l": ("#E0578F", "#FF9CC0"), "here": ("#F2732E", "#FFA94A"), "off": ("#C9BBA0", "#D9CDB5")}
SIX = math.pi / 6
SIZE = 1.0


def light(w, h, k):
    return day(w, h, k, "#FFFBEC", "#F0A53A", 0.6, 2.5, 190)


def skep(on, look):
    a, b = LOOKS[look]
    off = look == "off"
    line = ((0.88, 0.1), (0.96, 0.34), (0.95, 0.58), (0.86, 0.82), (0.7, 1.04), (0.49, 1.22), (0.24, 1.34))
    for i, (r, z) in enumerate(line):
        ring(r - 0.1, 0.17, clay(a if i % 2 else b, 0.7, 0.15), (0, 0, z), on)
    turned([(0, 0), (0.8, 0), (0.82, 0.5), (0.6, 1.0), (0.2, 1.38), (0, 1.4)], clay(b, 0.7, 0.15), on=on)
    ball(0.16, clay(a), (0, 0, 1.47), on=on)
    door = group((0, -0.93, 0.36), (math.radians(80), 0, 0), on=on)
    if off:
        disc(0.27, 0.2, 0.06, clay("#C6AE7C"), on=door)
        disc(0.19, 0.06, 0.02, clay("#E8D8B2"), (0, 0, 0.11), door)
    else:
        ring(0.25, 0.08, clay("#8A4B1F"), (0, 0, 0.06), door)
        disc(0.22, 0.12, 0.03, shine("#FFF0A8", 2.4), on=door)


def bee(at, size, turn=0, crown=False, on=None, lean=-12):
    g = group(at, (math.radians(lean), 0, math.radians(turn)), size, on)
    y, d = clay("#FFC93C", 0.55, 0.2), clay("#4A2F2A", 0.55, 0.1)
    ball(0.5, y, (0, 0.28, 0), (0.95, 1.25, 0.92), g)
    for p, r in ((0.16, 0.49), (0.5, 0.455)):
        ring(r - 0.05, 0.085, d, (0, 0.28 + p - 0.1, 0), g).rotation_euler = (math.radians(90), 0, 0)
    ball(0.43, y, (0, -0.42, 0.1), on=g)
    wing = shine("#FFFFFF", 0.25, 0.25, 0.4)
    for s in (-1, 1):
        ball(0.1, shine("#2B2130", 0, 0.15, 0.6), (s * 0.17, -0.79, 0.17), (1, 0.6, 1.2), g)
        ball(0.03, shine("#FFFFFF", 2), (s * 0.17 + 0.03, -0.86, 0.22), on=g)
        ball(0.08, clay("#FF9A8A"), (s * 0.3, -0.72, 0.03), (1, 0.5, 0.7), g)
        reed([(s * 0.13, -0.5, 0.48), (s * 0.2, -0.6, 0.72), (s * 0.28, -0.68, 0.78)], 0.035, d, g)
        ball(0.07, d, (s * 0.28, -0.68, 0.78), on=g)
        o = ball(0.42, wing, (s * 0.5, 0.12, 0.52), (1.25, 0.7, 0.14), g)
        o.rotation_euler = (0, math.radians(-s * 32), math.radians(s * 24))
    reed([(-0.1, -0.84, 0.0), (0, -0.86, -0.05), (0.1, -0.84, 0.0)], 0.022, d, g)
    if crown:
        ring(0.24, 0.05, shine(GOLD, 0.5), (0, -0.42, 0.52), g)
        for i in range(6):
            a = 2 * math.pi * i / 6
            turned([(0.06, 0), (0, 0.22)], shine(GOLD, 0.5), (0.24 * math.cos(a), -0.42 + 0.24 * math.sin(a), 0.54), on=g, steps=12)


def flower(at, r, petals, heart="#FFC53A", n=7):
    g = group(at, size=r)
    reed([(0, 0, -0.6), (0, 0, 0.1)], 0.1, clay("#4CBB7A"), g)
    for i in range(n):
        a = 2 * math.pi * i / n
        ball(0.36, clay(petals, 0.6, 0.25), (0.62 * math.cos(a), 0.62 * math.sin(a), 0.14), (1.15, 0.7, 0.4), g).rotation_euler = (0, math.radians(-14), a)
    ball(0.34, clay(heart), (0, 0, 0.2), (1, 1, 0.6), g)


def jar(at, size):
    g = group(at, size=size)
    turned([(0, 0), (0.5, 0), (0.6, 0.12), (0.62, 0.72), (0.5, 0.9), (0.46, 0.95), (0, 0.95)], shine("#FFA51E", 0.35, 0.15, 0.7), on=g)
    turned([(0.52, 0.93), (0.54, 1.12), (0.48, 1.18), (0, 1.18)], clay("#F0594A"), on=g)
    block(0.56, 0.1, 0.4, 0.05, clay("#FFF4E2"), (0, -0.6, 0.46), g)


def stand(_side):
    return moved(poly(6, 1.72, SIX), (0, 0, 0.12), size=SIZE)


def station(camera, at, look, side):
    shadow_only("#F0A63A")
    which, off = (look if look in LOOKS else f"{look}-{side}"), look == "off"
    g = group(camera.at(*at), size=SIZE)
    plate(poly(6, 1.42, SIX), 0.3, 0.09, clay("#CFC2A6" if off else "#FFFFFF" if look == "here" else "#FFF4E2"), (0, 0, 0.12), on=g)
    plate(poly(6, 1.2, SIX), 0.06, 0.02, clay("#DDD1B8" if off else "#FFD98A"), (0, 0, 0.28), on=g)
    skep(group((0, 0.1, 0.27), on=g), which)
    if look == "here":
        bee((0.95, -0.35, 1.52), 0.5, 24, on=g)
        bee((-1.0, -0.1, 1.07), 0.36, -28, on=g)
    if look == "done":
        bee((-0.9 if side == "r" else 0.9, -0.3, 1.37), 0.42, -20 if side == "r" else 20, on=g)


def goal(camera, at):
    shadow_only("#F0A63A")
    g = group(camera.at(at[0], at[1] - 5), size=0.88)
    plate(poly(6, 2.05, SIX), 0.3, 0.1, clay("#FFF4E2"), (0, 0, 0.16), on=g)
    plate(poly(6, 1.84, SIX), 0.06, 0.02, clay("#FFD98A"), (0, 0, 0.32), on=g)
    for x, y, s, look in ((0, 0.25, 1.5, "done-r"), (-1.15, -0.25, 0.72, "here"), (1.15, -0.25, 0.72, "here")):
        skep(group((x, y, 0.3), size=s, on=g), look)
    for a in (-160, -125, -90, -55, -20):  # honey that runs down from the top
        t = math.radians(a)
        l = (0.5, 0.75, 0.45, 0.8, 0.55)[(a + 160) // 35]
        c, s = math.cos(t), math.sin(t)
        reed(
            [(0.0, 0.25, 2.5), (0.5 * c, 0.25 + 0.5 * s, 2.35), (1.0 * c, 0.25 + 1.0 * s, 2.15 - l), (1.1 * c, 0.25 + 1.1 * s, 2.0 - l)],
            0.15,
            shine("#FFB01E", 0.3, 0.12, 0.8),
            g,
            thin=[1, 1, 0.9, 1.1],
        )
    ball(0.5, shine("#FFB01E", 0.3, 0.12, 0.8), (0, 0.25, 2.42), (1.1, 1.1, 0.4), g)
    bee((0.0, 0.1, 3.05), 0.66, 10, True, g)


def ground(camera, w, h):
    plain("#E8921C")
    dice, r = random.Random(7), 0.86
    dx, dy = r * math.sqrt(3), r * 1.5
    wall = plate(poly(6, r * 0.985, SIX), 0.26, 0.05, clay("#FFD56B", 0.7, 0.1), (0, 0, -9))
    wax = plate(poly(6, r * 0.8, SIX), 0.1, 0.04, clay("#FFE7A6"), (0, 0, -9))
    honey = [shine(c, s, 0.14, 0.7) for c, s in (("#F9AE2E", 0.1), ("#F6A126", 0.08), ("#FFBE3D", 0.12))]
    across, down = math.ceil(w / 100 / dx) + 1, math.ceil(h / 100 / math.sin(camera.up) / dy) + 1
    for j in range(-down, down + 1):
        for i in range(-across, across + 1):
            x, y = i * dx + (dx / 2 if j % 2 else 0), j * dy
            again(wall, (x, y, 0.1))
            again(wax, (x, y, 0.215), dice.choice(honey) if dice.random() < 0.7 else clay("#FFD877"))


WHITE, PINK, VIOLET = "#FFFFFF", "#FF9CC0", "#C9A2FF"
PLACES = {
    "strip": {
        "flowers": [(32, 84, 0.5, WHITE), (54, 98, 0.32, PINK), (154, 92, 0.4, VIOLET)],
        "bees": [(86, 58, 0.66, 24), (128, 84, 0.42, -20)],
        "jars": [],
    },
    "phone": {
        "flowers": [
            (372, 206, 0.5, WHITE),
            (356, 230, 0.32, VIOLET),
            (16, 300, 0.46, PINK),
            (374, 346, 0.46, VIOLET),
            (16, 440, 0.4, WHITE),
            (196, 400, 0.28, PINK),
            (376, 524, 0.46, WHITE),
            (18, 604, 0.5, VIOLET),
            (38, 628, 0.3, WHITE),
            (196, 572, 0.3, PINK),
            (366, 680, 0.56, PINK),
        ],
        "bees": [(364, 288, 0.44, -30), (196, 478, 0.38, 22), (22, 372, 0.38, 40), (194, 316, 0.34, -18), (374, 610, 0.44, -24)],
        "jars": [(374, 440, 0.46), (20, 536, 0.44)],
    },
    "computer": {
        "flowers": [
            (50, 120, 0.8, WHITE),
            (84, 150, 0.5, VIOLET),
            (330, 60, 0.66, PINK),
            (560, 110, 0.7, WHITE),
            (590, 138, 0.44, PINK),
            (36, 340, 0.76, PINK),
            (150, 400, 0.5, WHITE),
            (392, 276, 0.46, VIOLET),
            (600, 290, 0.6, VIOLET),
            (604, 450, 0.56, WHITE),
            (110, 560, 0.76, VIOLET),
            (140, 590, 0.46, WHITE),
            (398, 560, 0.5, PINK),
            (600, 610, 0.66, PINK),
            (40, 696, 0.8, WHITE),
            (400, 700, 0.7, WHITE),
            (560, 706, 0.6, VIOLET),
            (956, 150, 0.66, PINK),
            (958, 440, 0.7, WHITE),
            (800, 714, 0.6, PINK),
        ],
        "bees": [
            (130, 230, 0.86, 24),
            (450, 70, 0.74, -26),
            (40, 460, 0.7, 36),
            (608, 372, 0.6, -24),
            (160, 680, 0.8, 18),
            (480, 650, 0.6, -14),
            (954, 300, 0.66, -30),
            (240, 60, 0.56, 14),
            (400, 430, 0.5, -20),
        ],
        "jars": [(150, 310, 0.66), (600, 530, 0.7), (60, 590, 0.76), (300, 700, 0.66), (954, 600, 0.76)],
    },
}


def things(camera, name):
    for x, y, r, c in PLACES[name]["flowers"]:
        flower(camera.at(x, y, 0.3), r, c)
    for x, y, s, t in PLACES[name]["bees"]:
        bee(camera.at(x, y, 1.0), s, t)
    for x, y, s in PLACES[name]["jars"]:
        jar(camera.at(x, y, 0.24), s)
