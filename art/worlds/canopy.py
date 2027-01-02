"""Linux: the big tree. Everything grows from one root, and the road is a branch. Every station is an acorn that opens into a house."""

from shapes import *  # noqa: F403

# The nut, its cap, and what holds it.
LOOKS = {"done-r": ("#F6C58A", "#D9532F", "#8E2F1C"), "done-l": ("#F4D9A2", "#B7467E", "#7A2453"), "here": ("#FFD79A", "#F0902B", "#A85412"), "off": ("#93AE96", "#6F927C", "#56765F")}
LEAVES = {"done-r": "#4FC46A", "done-l": "#3FBF8C", "here": "#8FD84F", "off": "#6FA487"}
SIZE = 0.97


def light(w, h, k):
    return day(w, h, k, "#F2FFE4", "#2C7A58", 0.55, 2.7, 200)


def leaf(w, h, n=26, dent=0.0):
    """Round at the stalk, pointed at the tip."""
    right = [(w / 2 * math.sin(math.pi * t) ** 0.8 * (1 - 0.35 * t) * 1.25, h * (t - 0.42)) for t in (i / n for i in range(n + 1))]
    return right + [(-x, y) for x, y in right[-2:0:-1]]


def acorn(on, look):
    body, cap, knob = LOOKS[look]
    off = look == "off"
    on = group((0, 0.1, 0), (math.radians(-17), 0, 0), on=on)
    turned([(0, 0), (0.34, 0.03), (0.62, 0.2), (0.82, 0.55), (0.88, 0.95), (0.85, 1.35), (0.76, 1.62), (0, 1.66)], clay(body, 0.6, 0.15), on=on)
    head = group((0, 0, 1.5), on=on)
    skin = clay(cap, 0.75, 0.08)
    turned([(0, -0.06), (0.72, -0.1), (0.95, -0.05), (1.0, 0.08), (0.9, 0.3), (0.64, 0.5), (0.3, 0.6), (0, 0.62)], skin, on=head)
    for j, (z, r, n) in enumerate(((0.03, 0.97, 20), (0.17, 0.95, 19), (0.3, 0.85, 17), (0.42, 0.7, 14), (0.52, 0.5, 10))):
        for i in range(n):
            t = 2 * math.pi * (i + 0.5 * (j % 2)) / n
            ball(0.125, skin, (r * math.cos(t), r * math.sin(t), z), (1, 1, 0.55), head)
    reed([(0, 0, 0.56), (0.03, 0, 0.8), (0.15, 0, 0.98)], 0.085, clay(knob), head)
    if off:
        ring(0.9, 0.05, clay(cap), (0, 0, 1.0), on)
        return
    glow = shine("#FFE48A", 2.6)
    arch = lambda r, low: [(r * math.cos(a), 0.12 + r * math.sin(a)) for a in (math.pi * i / 12 for i in range(13))] + [(-r, low), (r, low)]
    door = group((0, -0.8, 0.52), (math.radians(90), 0, 0), on=on)
    plate(arch(0.3, -0.4), 0.16, 0.04, clay(knob), on=door)
    plate(arch(0.215, -0.34), 0.08, 0.02, glow, (0, 0, 0.08), on=door)
    for s in (-1, 1):
        w = group((s * 0.58, -0.66, 0.95), (math.radians(90), 0, math.radians(s * 41)), on=on)
        disc(0.2, 0.12, 0.03, clay(knob), on=w)
        disc(0.14, 0.06, 0.02, glow, (0, 0, 0.07), w)


def blossom(at, r, petals, heart="#FFC53A"):
    g = group(at, size=r)
    for i in range(5):
        ball(0.5, clay(petals, 0.6, 0.25), (0.62 * math.cos(2 * math.pi * i / 5), 0.62 * math.sin(2 * math.pi * i / 5), 0), (1, 1, 0.45), g)
    ball(0.34, clay(heart), (0, -0.05, 0.16), on=g)


def bird(at, size, colour, belly, turn=0):
    g = group(at, (0, 0, math.radians(turn)), size)
    ball(0.5, clay(colour, 0.6, 0.15), (0, 0, 0.5), (1, 1.05, 0.95), g)
    ball(0.38, clay(belly), (0, -0.2, 0.42), (0.95, 0.9, 0.9), g)
    for s in (-1, 1):
        ball(0.07, shine("#25232F", 0, 0.2, 0.6), (s * 0.19, -0.45, 0.66), on=g)
        ball(0.24, clay(colour), (s * 0.46, 0.06, 0.45), (0.4, 1, 0.8), g)
    turned([(0.09, 0), (0, 0.2)], clay("#FFB02E"), (0, -0.5, 0.55), (math.radians(90), 0, 0), g, 20)


def stand(side):
    s = 1 if side == "r" else -1
    return moved(leaf(3.25, 3.85), (0.1 * s, 0, 0.08), (0, 0, math.radians(-62 * s)), SIZE)


def station(camera, at, look, side):
    shadow_only("#2FA06C")
    which = look if look in LOOKS else f"{look}-{side}"
    s, off = (1 if side == "r" else -1), look == "off"
    g, turn = group(camera.at(*at), size=SIZE), (0, 0, math.radians(-62 * s))
    plate(leaf(2.9, 3.5), 0.13, 0.05, clay(LEAVES[which], 0.6, 0.15), (0.1 * s, 0, 0.1), turn, g)
    r, vein = group((0.1 * s, 0, 0.17), turn, on=g), clay("#8DBA9F" if off else "#DDF7A8")
    reed([(0, -1.3, 0), (0, 0.2, 0.02), (0, 1.85, 0)], 0.045, vein, r, thin=[1, 1, 0.4])
    for t in (-0.7, -0.1, 0.5, 1.0):
        for q in (-1, 1):
            reed([(0, t, 0), (q * (0.95 - 0.35 * abs(t)), t + 0.5, 0)], 0.03, vein, r, thin=[1, 0.5])
    acorn(group((0, 0.05, 0.16), (0, 0, math.radians(-8 * s)), 0.92, g), which)


def goal(camera, at):
    shadow_only("#2FA06C")
    g = group(camera.at(*at, 0.05), size=0.9)
    plate(
        [(1.75 * (1 + 0.04 * math.sin(5 * a)) * math.cos(a), 1.5 * (1 + 0.04 * math.cos(4 * a)) * math.sin(a)) for a in (2 * math.pi * i / 48 for i in range(48))],
        0.24,
        0.08,
        clay("#B9783F"),
        (0, 0, 0.12),
        on=g,
    )
    plate([(1.58 * math.cos(a), 1.33 * math.sin(a)) for a in (2 * math.pi * i / 48 for i in range(48))], 0.1, 0.03, clay("#F2C88C"), (0, 0, 0.24), on=g)
    for r in (0.5, 0.9, 1.25):
        rim([(r * math.cos(a), r * 0.84 * math.sin(a)) for a in (2 * math.pi * i / 40 for i in range(40))], 0.02, clay("#D9A05E"), (0, 0, 0.29), g)
    acorn(group((-0.55, 0.25, 0.25), size=1.05, on=g), "done-r")
    acorn(group((0.78, -0.1, 0.25), size=0.68, on=g), "here")
    for i in range(13):
        a = math.pi * (1.02 + 0.96 * i / 12)
        reed([(1.48 * math.cos(a), 1.24 * math.sin(a), 0.2), (1.48 * math.cos(a), 1.24 * math.sin(a), 0.62)], 0.045, clay("#FFF1D6"), g)
    reed([(1.48 * math.cos(a), 1.24 * math.sin(a), 0.62) for a in (math.pi * (1.02 + 0.96 * i / 16) for i in range(17))], 0.05, clay("#FFF1D6"), g)
    reed([(0.16, 1.0, 2.2), (0.16, 1.0, 3.35)], 0.05, clay("#8E2F1C"), g)
    plate([(0, 0), (0.72, 0.2), (0, 0.42)], 0.06, 0.02, clay(GOLD), (0.19, 1.0, 2.9), (math.radians(90), 0, 0), g)


def ground(camera, w, h):
    plain("#1F7A58")
    dice, greens = random.Random(11), ("#2FA06C", "#38AE74", "#279363", "#45BB7C", "#2B9A74")
    for j in range(math.ceil((h + 40) / 21)):
        for i in range(math.ceil((w + 80) / 37)):
            x, y = -30 + i * 37 + dice.uniform(-9, 9) + (18 if j % 2 else 0), -10 + j * 21 + dice.uniform(-6, 6)
            edge = min(x, w - x) < 46 or y < 60 or y > h - 64
            high = dice.uniform(0.18, 0.34) + (0.3 if edge else 0)
            ball(dice.uniform(0.62, 0.86), clay(dice.choice(greens), 0.85, 0.05), camera.at(x, y), (1, 1, high / 0.7))


WHITE, PINK, BLUE, RED, SUN = "#FFFFFF", "#FFC1D8", "#4FA8F0", "#F0594A", "#FFC53A"
PLACES = {
    "strip": {
        "blossoms": [(34, 74, 0.42, WHITE), (118, 92, 0.34, PINK), (152, 50, 0.24, WHITE)],
        "birds": [(76, 78, 0.8, BLUE, "#FFF4E2", 16)],
        "berries": [(150, 92), (28, 38)],
    },
    "phone": {
        "blossoms": [
            (366, 196, 0.34, WHITE),
            (24, 286, 0.3, PINK),
            (196, 312, 0.2, WHITE),
            (370, 346, 0.3, PINK),
            (16, 418, 0.26, WHITE),
            (196, 470, 0.24, PINK),
            (372, 524, 0.32, WHITE),
            (22, 604, 0.34, PINK),
            (196, 588, 0.24, WHITE),
            (366, 660, 0.34, PINK),
        ],
        "birds": [(372, 426, 0.66, BLUE, "#FFF4E2", 20), (26, 500, 0.6, RED, "#FFE2C2", -18), (366, 262, 0.5, SUN, "#FFF4E2", 14)],
        "berries": [(372, 600), (30, 236), (200, 400), (18, 680)],
    },
    "computer": {
        "blossoms": [
            (60, 120, 0.5, WHITE),
            (110, 170, 0.32, PINK),
            (340, 50, 0.4, WHITE),
            (540, 90, 0.44, PINK),
            (36, 330, 0.5, PINK),
            (150, 372, 0.34, WHITE),
            (388, 262, 0.3, PINK),
            (600, 250, 0.4, WHITE),
            (590, 430, 0.44, PINK),
            (110, 560, 0.5, WHITE),
            (400, 560, 0.34, WHITE),
            (600, 600, 0.44, WHITE),
            (40, 690, 0.5, PINK),
            (380, 690, 0.44, PINK),
            (560, 706, 0.5, WHITE),
            (960, 120, 0.44, WHITE),
            (962, 420, 0.5, PINK),
            (820, 712, 0.46, PINK),
        ],
        "birds": [
            (120, 470, 0.9, BLUE, "#FFF4E2", 20),
            (440, 110, 0.72, SUN, "#FFF4E2", -14),
            (604, 520, 0.76, RED, "#FFE2C2", -18),
            (52, 226, 0.66, RED, "#FFE2C2", 14),
            (250, 690, 0.8, SUN, "#FFF4E2", 12),
        ],
        "berries": [(180, 90), (600, 340), (40, 430), (396, 410), (160, 660), (470, 700), (950, 280), (954, 600)],
    },
}


def things(camera, name):
    for x, y, r, c in PLACES[name]["blossoms"]:
        blossom(camera.at(x, y, 0.5), r, c)
    for x, y, s, c, b, t in PLACES[name]["birds"]:
        bird(camera.at(x, y, 0.35), s, c, b, t)
    for x, y in PLACES[name]["berries"]:
        for dx, dy in ((0, 0), (11, 5), (4, -9)):
            ball(0.14, shine(RED, 0, 0.3, 0.6), camera.at(x + dx, y + dy, 0.55))
