"""Advanced databases: a harbour. What comes in and what goes out travels in containers, and the bridges link one quay to the next."""

from shapes import *  # noqa: F403

# The three containers on a quay.
LOOKS = {"done-r": ("#FF7A59", "#FFC53A", "#2F6FE0"), "done-l": ("#1FA99A", "#FF9ABF", "#8E5BE8"), "here": ("#F0503F", "#FFC53A", "#8E5BE8"), "off": ("#8FB6C4", "#9DC1CE", "#84ABBA")}
SIZE = 1.02


def light(w, h, k):
    return day(w, h, k, "#F1FBFF", "#58C6D0", 0.6, 2.6, 190)


def container(w, d, h, colour, at, on, turn=0, front=None, off=False):
    g = group(at, (0, 0, math.radians(turn)), on=on)
    stuff = clay(colour, 0.55, 0.1)
    block(w, d, h, 0.07, stuff, (0, 0, h / 2), g)
    n = round(w / 0.17)
    for i in range(n):
        block(0.075, d + 0.07, h * 0.78, 0.03, stuff, (-w / 2 + w * (i + 0.5) / n, 0, h / 2), g)
    for j in range(round(d / 0.19)):
        block(w + 0.06, 0.075, h * 0.78, 0.03, stuff, (0, -d / 2 + 0.1 + j * 0.19, h / 2), g)
    for z in (0.04, h - 0.04):
        block(w + 0.08, d + 0.08, 0.09, 0.04, stuff, (0, 0, z), g)
    if front:
        block(w * 0.62, 0.1, h * 0.72, 0.04, clay("#FFF4E2"), (0, -d / 2 - 0.02, h / 2), g)
        block(w * 0.5, 0.06, h * 0.56, 0.03, front, (0, -d / 2 - 0.07, h / 2), g)
    return g


def crane(on, at, size, colour):
    g = group(at, size=size, on=on)
    c = clay(colour)
    block(0.7, 0.7, 0.22, 0.08, clay("#33507A"), (0, 0, 0.11), g)
    block(0.26, 0.26, 2.7, 0.08, c, (0, 0, 1.5), g)
    block(2.2, 0.2, 0.2, 0.07, c, (-0.62, 0, 2.85), g)
    block(0.5, 0.42, 0.4, 0.1, clay("#FFF4E2"), (0.15, -0.05, 2.5), g)
    block(0.34, 0.06, 0.2, 0.04, shine("#9BE8FF", 0.9), (0.12, -0.27, 2.54), g)
    block(0.34, 0.34, 0.3, 0.07, clay("#33507A"), (0.42, 0, 2.78), g)
    reed([(-1.5, 0, 2.8), (-1.5, 0, 2.15)], 0.03, clay("#33507A"), g)
    return g


def buoy(at, size, a="#F0503F", b="#FFF4E2"):
    g = group(at, size=size)
    turned([(0, -0.2), (0.5, -0.1), (0.52, 0.1), (0.36, 0.3), (0, 0.3)], clay(a), on=g, steps=40)
    turned([(0.3, 0.3), (0.24, 0.62), (0, 0.62)], clay(b), on=g, steps=32)
    turned([(0.24, 0.62), (0.15, 0.95), (0, 0.95)], clay(a), on=g, steps=32)
    ball(0.13, shine("#FFE48A", 2), (0, 0, 1.03), on=g)


def hull(l, w, h, colour, at, on, stripe="#FFF4E2"):
    side = [(l / 2, 0), (l * 0.4, w * 0.36), (l * 0.2, w / 2), (-l * 0.42, w / 2), (-l / 2, w * 0.36), (-l / 2, -w * 0.36), (-l * 0.42, -w / 2), (l * 0.2, -w / 2), (l * 0.4, -w * 0.36)]
    fine = []
    for i, p in enumerate(side):
        q = side[(i + 1) % len(side)]
        fine += [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in (0.1, 0.5, 0.9)]
    plate(fine, h, 0.12, clay(colour), (at[0], at[1], at[2] + h / 2), on=on)
    plate([(x * 1.015, y * 1.03) for x, y in fine], h * 0.2, 0.04, clay(stripe), (at[0], at[1], at[2] + h * 0.84), on=on)
    plate([(x * 0.92, y * 0.84) for x, y in fine], 0.06, 0.02, clay("#FBDDAF"), (at[0], at[1], at[2] + h + 0.01), on=on)


def tug(at, size, colour, turn):
    g = group(at, (0, 0, math.radians(turn)), size)
    hull(1.9, 0.95, 0.5, colour, (0, 0, -0.08), g)
    block(0.6, 0.56, 0.5, 0.09, clay("#FFF4E2"), (-0.1, 0, 0.66), g)
    block(0.72, 0.68, 0.1, 0.04, clay(colour), (-0.1, 0, 0.94), g)
    block(0.3, 0.05, 0.2, 0.03, shine("#9BE8FF", 1), (-0.1, -0.29, 0.7), g)
    turned([(0.1, 0), (0.1, 0.35), (0, 0.35)], clay("#33507A"), (-0.28, 0.05, 0.98), on=g, steps=20)


def gull(at, size, turn):
    g = group(at, (0, 0, math.radians(turn)), size)
    w = clay("#FFFFFF", 0.7, 0.2)
    ball(0.28, w, (0, 0, 0), (0.8, 1.5, 0.75), g)
    reed([(0, 0, 0.05), (0.5, 0.1, 0.3), (1.05, -0.05, 0.12)], 0.1, w, g, thin=[1.3, 1, 0.3])
    reed([(0, 0, 0.05), (-0.5, 0.1, 0.3), (-1.05, -0.05, 0.12)], 0.1, w, g, thin=[1.3, 1, 0.3])
    turned([(0.07, 0), (0, 0.2)], clay("#FFB02E"), (0, -0.4, 0), (math.radians(90), 0, 0), g, 16)


def load(g, look):
    a, b, c = LOOKS[look]
    off = look == "off"
    on = group((0, 0.1, 0.36), on=g)
    if off:
        container(1.5, 0.72, 0.66, a, (-0.08, 0.1, 0), on, 4)
        container(1.3, 0.68, 0.62, b, (0.06, 0.12, 0.7), on, -5)
        return
    glow = shine("#FFE48A", 2.2)
    container(1.0, 0.72, 0.68, a, (-0.56, 0.1, 0), on, 2, glow)
    container(1.0, 0.72, 0.68, c, (0.58, 0.14, 0), on, -2)
    container(1.25, 0.7, 0.64, b, (0.0, 0.14, 0.72), on, 6, glow if look == "here" else None)
    if look == "here":
        crane(on, (0.98, 0.6, -0.02), 0.84, "#FFF4E2")
        container(0.62, 0.42, 0.4, "#1FA99A", (-0.28, 0.6, 1.5), on, 12)


def stand(_side):
    return moved(soft_rect(3.02, 2.52, 0.48), (0, 0, 0.1), size=SIZE)


def station(camera, at, look, side):
    shadow_only("#2FAFC0")
    which, off = (look if look in LOOKS else f"{look}-{side}"), look == "off"
    g = group(camera.at(*at), size=SIZE)
    plate(soft_rect(2.7, 2.2, 0.35), 0.42, 0.08, clay("#7FA3B3" if off else "#F4D8A8"), (0, 0, 0.1), on=g)
    for i in range(7):
        block(2.5, 0.25, 0.06, 0.02, clay("#9DBECB" if off else ("#FFE9C4", "#FBDDAF")[i % 2]), (0, -0.87 + i * 0.29, 0.33), g)
    for x in (-1.18, 1.18):
        for y in (-0.92, 0.92):
            turned([(0, 0), (0.13, 0), (0.13, 0.2), (0.17, 0.24), (0.17, 0.32), (0, 0.34)], clay("#6E93A4" if off else "#33507A"), (x, y, 0.33), on=g, steps=28)
    load(g, which)


def goal(camera, at):
    shadow_only("#2FAFC0")
    g = group(camera.at(at[0] + 4, at[1] + 2), (0, 0, math.radians(8)), 0.93)
    hull(4.3, 1.7, 0.95, "#2F55C8", (0, 0, -0.1), g)
    glass = shine("#9BE8FF", 1.0)
    block(0.95, 1.15, 1.2, 0.12, clay("#FFF4E2"), (-1.35, 0, 1.45), g)
    block(1.15, 1.35, 0.16, 0.06, clay("#F0503F"), (-1.35, 0, 2.08), g)
    for i in range(3):
        block(0.2, 0.06, 0.24, 0.04, glass, (-1.64 + i * 0.29, -0.58, 1.68), g)
    turned([(0.26, 0), (0.24, 0.75), (0, 0.75)], clay("#F0503F"), (-1.4, 0.12, 2.1), on=g, steps=32)
    ring(0.25, 0.07, clay("#FFF4E2"), (-1.4, 0.12, 2.66), g)
    for s, r in ((0.3, 0.2), (0.62, 0.27), (1.05, 0.33)):
        ball(r, clay("#FFFFFF", 0.9, 0.3), (-1.4 - s * 0.55, 0.15, 2.85 + s * 0.42), on=g)
    for i, (x, z, c) in enumerate(((-0.4, 0.9, "#FF7A59"), (0.42, 0.9, "#FFC53A"), (1.2, 0.9, "#1FA99A"), (-0.02, 1.48, "#8E5BE8"), (0.78, 1.48, "#F0503F"))):
        container(0.74, 1.05, 0.54, c, (x, 0, z), g)
    reed([(1.72, 0, 0.9), (1.72, 0, 1.9)], 0.04, clay("#FFF4E2"), g)
    plate([(0, 0), (-0.55, 0.16), (0, 0.34)], 0.05, 0.02, clay(GOLD), (1.7, 0, 1.55), (math.radians(90), 0, 0), g)


def ground(camera, w, h):
    plain("", stuff=clay("#2FAFC0", 0.3, 0, gleam=0.6))
    foam = clay("#BDF1EE", 0.6, 0)
    for x, y, dice in scattered(w, h, round(w * h / 2300), 5):
        p, r = camera.at(x, y, 0.02), dice.uniform(0.22, 0.5)
        reed([p + Vector((-r, 0, 0)), p + Vector((-r / 2, 0.1, 0)), p, p + Vector((r / 2, 0.1, 0)), p + Vector((r, 0, 0))], 0.022, foam, thin=[0.3, 1, 1, 1, 0.3], steps=5)


RED, VIOLET, ORANGE = "#F0503F", "#8E5BE8", "#F0883E"
PLACES = {
    "strip": {
        "buoys": [(128, 86, 0.5), (160, 56, 0.4)],
        "tugs": [(66, 76, 0.86, RED, 12)],
        "gulls": [(128, 42, 0.5, 20)],
        "islands": [],
    },
    "phone": {
        "buoys": [(372, 306, 0.44), (16, 326, 0.44), (196, 392, 0.38), (378, 452, 0.42), (14, 470, 0.42), (196, 560, 0.38), (376, 596, 0.48), (22, 636, 0.5)],
        "tugs": [(360, 206, 0.62, ORANGE, 160), (30, 566, 0.56, VIOLET, 24), (360, 680, 0.7, RED, -14)],
        "gulls": [(200, 300, 0.5, 20), (362, 384, 0.5, -24), (26, 250, 0.46, 12)],
        "islands": [(400, 530, 0.9, 0.45), (-14, 716, 1.3, 0.5)],
    },
    "computer": {
        "buoys": [
            (150, 250, 0.56),
            (40, 420, 0.6),
            (392, 280, 0.46),
            (596, 260, 0.5),
            (164, 520, 0.56),
            (404, 430, 0.46),
            (604, 452, 0.54),
            (400, 640, 0.56),
            (580, 690, 0.6),
            (958, 330, 0.56),
            (770, 714, 0.5),
        ],
        "tugs": [(76, 170, 1.0, ORANGE, 20), (470, 76, 0.9, VIOLET, 168), (104, 614, 1.1, RED, -14), (606, 580, 0.76, "#1FA99A", 20), (956, 560, 0.8, ORANGE, 160)],
        "gulls": [(330, 60, 0.7, 20), (140, 370, 0.7, -24), (560, 150, 0.6, -10), (250, 700, 0.7, 16), (606, 370, 0.56, 24)],
        "islands": [(-10, 316, 1.9, 0.6), (990, 160, 1.8, 0.6), (460, 742, 2.2, 0.6), (-20, 740, 2.0, 0.6), (980, 690, 1.9, 0.6)],
    },
}


def things(camera, name):
    for x, y, s in PLACES[name]["buoys"]:
        buoy(camera.at(x, y), s)
    for each in PLACES[name]["tugs"]:
        tug(camera.at(*each[:2]), *each[2:])
    for x, y, s, t in PLACES[name]["gulls"]:
        gull(camera.at(x, y, 1.5), s, t)
    for x, y, r, high in PLACES[name]["islands"]:
        ball(r, clay("#FBE3B4"), camera.at(x, y), (1, 0.9, high / r))
        ball(r * 0.7, clay("#4CBB7A"), camera.at(x, y) + Vector((0, 0.1, 0.12)), (1, 0.9, high / r * 1.2))
