"""WAN, networks that cross great distances: space. Every station is a planet with a dish, and the road is the signal that travels between them."""

from clay import _stuff
from shapes import *  # noqa: F403

# The planet, what lies on it, and its holes.
LOOKS = {"done-r": ("#2EC7B6", "#8CF0DF", "#1A9C9A"), "done-l": ("#F06AA8", "#FFC2DC", "#C43F80"), "here": ("#FF8A5B", "#FFC58E", "#E8603F"), "off": ("#8D8AC6", "#A6A3DA", "#7673B0")}
SIZE, HIGH = 1.04, 0.3


def light(w, h, k):
    return day(w, h, k, "#C9C4FF", "#7A3FB0", 0.5, 2.2, 190, "#FFF0E0", "#FFB08A", 42, 46, 8)


def dish(on, at, size, turn, colour, off=False):
    g = group(at, (math.radians(-38), 0, math.radians(turn)), size, on)
    w = clay("#9A97C9" if off else "#FFFFFF", 0.5, 0.1)
    reed([(0, 0, -0.5), (0, 0, 0)], 0.09, w, g)
    turned([(0, 0), (0.25, 0.03), (0.48, 0.13), (0.66, 0.3), (0.7, 0.36), (0.64, 0.34), (0.46, 0.19), (0.24, 0.1), (0, 0.07)], w, on=g)
    for a in (90, 210, 330):
        reed([(0.5 * math.cos(math.radians(a)), 0.5 * math.sin(math.radians(a)), 0.2), (0, 0, 0.62)], 0.025, w, g)
    ball(0.11, clay("#9A97C9") if off else shine(colour, 3.2), (0, 0, 0.64), on=g)


def bands(r, colour, on, tilt, zs):
    g = group(turn=(math.radians(tilt), math.radians(14), 0), on=on)
    for z, w in zs:
        math.sqrt(max(r * r - z * z, 0))
        turned([(math.sqrt(max((r + 0.012) ** 2 - (z + w * t) ** 2, 0)), z + w * t) for t in (i / 8 - 0.5 for i in range(9))], clay(colour, 0.6, 0.1), on=g)


def craters(r, colour, on, spots):
    for a, e, s in spots:
        p = Vector((math.cos(math.radians(a)) * math.cos(math.radians(e)), math.sin(math.radians(a)) * math.cos(math.radians(e)), math.sin(math.radians(e))))
        ball(s, clay(colour, 0.75, 0.05), p * (r - 0.02), (1, 1, 0.22), on).rotation_euler = p.to_track_quat("Z", "Y").to_euler()


def sat(at, size, turn, body="#FFC53A"):
    g = group(at, (math.radians(-28), math.radians(14), math.radians(turn)), size)
    frame, cell = clay("#FFFFFF"), shine("#4C7BFF", 0.25, 0.25, 0.5)
    block(0.6, 0.5, 0.6, 0.1, clay(body), on=g)
    reed([(-1.7, 0, 0), (1.7, 0, 0)], 0.04, frame, g)
    dish(g, (0, 0, 0.62), 0.5, 0, "#FF8FB0")
    for s in (-1, 1):
        block(1.06, 0.07, 0.62, 0.03, frame, (s * 1.1, 0, 0), g)
        for i in range(3):
            for j in range(2):
                block(0.29, 0.05, 0.25, 0.02, cell, (s * 1.1 + (i - 1) * 0.33, -0.035, (j - 0.5) * 0.29), g)


def rocket(at, size, lean):
    g = group(at, (math.radians(-20), math.radians(lean), 0), size)
    w, red = clay("#FFFFFF", 0.5, 0.15), clay("#FF5D6C")
    turned([(0, -0.1), (0.3, 0), (0.42, 0.4), (0.43, 0.8), (0.34, 1.3), (0.2, 1.62)], w, on=g)
    turned([(0.205, 1.6), (0.1, 1.85), (0, 1.98)], red, on=g)
    ring(0.42, 0.05, red, (0, 0, 0.42), g)
    o = disc(0.18, 0.12, 0.04, clay("#FFC53A"), (0, -0.38, 0.98), g)
    o.rotation_euler = (math.radians(86), 0, 0)
    o = disc(0.12, 0.08, 0.03, shine("#9BE8FF", 1.2), (0, -0.43, 0.98), g)
    o.rotation_euler = (math.radians(86), 0, 0)
    for a in (-90, 30, 150):
        plate([(0.3, 0.45), (0.3, 0.02), (0.72, -0.3), (0.68, 0.08)], 0.09, 0.03, red, turn=(math.radians(90), 0, math.radians(a)), on=g)
    turned([(0, -1.0), (0.16, -0.55), (0.24, -0.2), (0.14, -0.05)], shine("#FFB02E", 3.5), on=g)
    turned([(0, -0.7), (0.1, -0.4), (0.13, -0.15)], shine("#FFF3B0", 6), (0, -0.14, 0), on=g)


def rock(at, size, seed, colour="#7B77B8"):
    random.seed(seed)
    o = ball(size, clay(colour, 0.9, 0), at, (1, 0.8, 0.75))
    o.rotation_euler = (random.random() * 3, random.random() * 3, 0)
    for v in o.data.vertices:
        n = v.co.normalized()
        v.co *= 1 + 0.14 * math.sin(4 * n.x + seed) * math.cos(3 * n.y + seed) + 0.06 * math.sin(9 * n.z)


def stand(side):
    """The path of its moon: before the planet below, and behind it above."""
    return moved(poly(64, 1.52), (0, 0, HIGH - 0.1), (math.radians(9), math.radians(-7 if side == "r" else 7), 0), SIZE)


def station(camera, at, look, side):
    a, b, c = LOOKS[look if look in LOOKS else f"{look}-{side}"]
    off, g = look == "off", group(camera.at(*at) + Vector((0, 0, HIGH * SIZE)), size=SIZE)
    ball(1.0, clay(a, 0.55, 0.18), on=g)
    if look == "here":
        craters(1.0, c, g, ((-100, 20, 0.3), (-50, 42, 0.2), (-140, 52, 0.16), (-70, -12, 0.16), (-20, 10, 0.22), (-165, 15, 0.24), (-115, -18, 0.12)))
    elif (side == "r") == (not off):
        bands(1.0, b, g, 12, ((0.45, 0.2), (-0.05, 0.28), (-0.5, 0.14)))
    else:
        bands(1.0, b, g, -14, ((0.6, 0.12), (0.2, 0.16)))
        craters(1.0, c, g, ((-70, 10, 0.2), (-120, -8, 0.16)))
    dish(g, (0.12, 0.05, 1.28), 0.95, 22 if side == "r" else -22, "#FFE07A", off)
    if not off:
        for x, z in ((-0.62, 0.15), (-0.5, 0.15), (-0.56, 0.02), (0.5, -0.2), (0.62, -0.2), (0.56, -0.08), (0.44, -0.33)):
            ball(0.045, shine("#FFF0A8", 3), (x, -math.sqrt(1 - x * x - z * z), z), on=g)


def goal(camera, at):
    g = group(camera.at(at[0], at[1] - 18, 0.7), (math.radians(-6), math.radians(-10), 0), 0.9)
    w, v, glass = clay("#FFFFFF", 0.5, 0.15), clay("#8E6BFF"), shine("#FFE48A", 2.2)
    ring(1.75, 0.24, w, on=g)
    ring(1.75, 0.255, v, (0, 0, -0.0), g).scale = (1, 1, 0.35)
    for i in range(20):
        a = 2 * math.pi * (i + 0.5) / 20
        ball(0.085, glass, (1.97 * math.cos(a), 1.97 * math.sin(a), 0.05), on=g)
    for a in (20, 110, 200, 290):
        reed([(0, 0, 0), (1.6 * math.cos(math.radians(a)), 1.6 * math.sin(math.radians(a)), 0)], 0.11, w, g)
    turned([(0, -0.45), (0.5, -0.4), (0.68, -0.1), (0.68, 0.35), (0.5, 0.62), (0, 0.68)], w, on=g)
    ring(0.68, 0.07, v, (0, 0, 0.14), g)
    for a in range(-150, -20, 26):
        ball(0.1, glass, (0.68 * math.cos(math.radians(a)), 0.68 * math.sin(math.radians(a)), 0.34), on=g)
    dish(g, (0, 0, 1.15), 1.35, 12, "#FF8FB0")


def deep(tree, skin):
    """No ground at all: clouds of violet, far below."""
    skin["Base Color"].default_value, skin["Roughness"].default_value, skin["Specular IOR Level"].default_value = rgb("#000000"), 1, 0
    place, noise, ramp = tree.nodes.new("ShaderNodeNewGeometry"), tree.nodes.new("ShaderNodeTexNoise"), tree.nodes.new("ShaderNodeValToRGB")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 0.13, 2
    tree.links.new(place.outputs["Position"], noise.inputs["Vector"])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.34, rgb("#1B1550"), 0.7, rgb("#6A35A8")
    e.new(0.52).color = rgb("#33227E")
    tree.links.new(noise.outputs[0], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], skin["Emission Color"])
    skin["Emission Strength"].default_value = 0.9


def ground(camera, w, h):
    plain("", stuff=_stuff(("deep",), deep), z=-4)
    for x, y, dice in scattered(w, h, round(w * h / 1270), 3):
        ball(dice.choice((0.018, 0.022, 0.03, 0.045)), shine(dice.choice(("#FFFFFF", "#FFF3B0", "#C9D8FF", "#FFC9E6")), 5), camera.at(x, y, -3.6))


SUN, PINK, MINT = "#FFC53A", "#FF8FB0", "#8CF0DF"
PLACES = {
    "strip": {
        "stars": [(30, 34, 0.14), (122, 88, 0.14), (168, 40, 0.1)],
        "satellites": [(130, 52, 0.46, -24, SUN)],
        "rockets": [(56, 84, 0.66, 30)],
        "rocks": [(94, 96, 0.2), (28, 92, 0.16)],
    },
    "phone": {
        "stars": [(196, 330, 0.12), (372, 300, 0.1), (16, 440, 0.11), (196, 500, 0.12), (372, 586, 0.1), (194, 600, 0.1), (24, 214, 0.1)],
        "satellites": [(360, 200, 0.5, 24, SUN), (196, 410, 0.4, -30, PINK)],
        "rockets": [(20, 620, 0.6, 24), (374, 420, 0.5, -24)],
        "rocks": [(16, 316, 0.26), (36, 298, 0.13), (376, 500, 0.24), (360, 516, 0.12), (14, 520, 0.2), (200, 690, 0.26), (364, 674, 0.34), (380, 650, 0.16)],
    },
    "computer": {
        "stars": [
            (60, 90, 0.2),
            (400, 46, 0.18),
            (590, 180, 0.16),
            (150, 330, 0.16),
            (396, 300, 0.14),
            (36, 480, 0.18),
            (600, 470, 0.16),
            (396, 560, 0.14),
            (160, 690, 0.18),
            (540, 690, 0.18),
            (950, 150, 0.16),
            (958, 480, 0.18),
            (760, 712, 0.14),
        ],
        "satellites": [(54, 200, 0.6, 24, SUN), (500, 90, 0.76, -30, PINK), (598, 566, 0.56, 18, MINT), (110, 600, 0.8, -20, MINT)],
        "rockets": [(56, 380, 1.0, 26), (596, 330, 0.72, -24), (608, 690, 0.62, 30), (956, 330, 0.8, -20)],
        "rocks": [
            (330, 110, 0.34),
            (362, 90, 0.18),
            (160, 470, 0.34),
            (188, 450, 0.18),
            (30, 270, 0.3),
            (604, 410, 0.24),
            (30, 690, 0.5),
            (70, 712, 0.24),
            (460, 640, 0.3),
            (940, 620, 0.46),
            (962, 590, 0.22),
            (620, 50, 0.3),
        ],
    },
}


def things(camera, name):
    star = [(q * math.sin(math.pi * i / 4), q * math.cos(math.pi * i / 4)) for i, q in enumerate([1, 0.28] * 4)]
    for x, y, r in PLACES[name]["stars"]:
        plate(star, 0.14, 0.04, shine("#FFE48A", 2.6), camera.at(x, y, 0.4), (math.radians(50), 0, 0), size=(r * 1.5,) * 3)
    for x, y, s, t, c in PLACES[name]["satellites"]:
        sat(camera.at(x, y, 0.5), s, t, c)
    for x, y, s, lean in PLACES[name]["rockets"]:
        rocket(camera.at(x, y, 0.3), s, lean)
    for i, (x, y, s) in enumerate(PLACES[name]["rocks"]):
        rock(camera.at(x, y, 0.3), s, i, ("#8A80CF", "#B06FB8", "#6F7FD0")[i % 3])
