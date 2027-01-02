"""Applied labs, microcontrollers: a room of robots. A robot wakes up when its chip gets its program, and the road is a flat cable."""

from shapes import *  # noqa: F403

# The body, what is pale on it, and its eyes.
LOOKS = {"done-r": ("#FF7A59", "#FFD9C8", "#8CF5E0"), "done-l": ("#35B7D9", "#D3F3FB", "#FFE48A"), "here": ("#FFC53A", "#FFF0C2", "#8CF5E0"), "off": ("#A9A3CC", "#BDB8DB", "#6F6A98")}
SIZE = 1.02


def light(w, h, k):
    return day(w, h, k, "#F6F3FF", "#9A86E8", 0.62, 2.5, 180)


def robot(on, n, look):
    a, b, eye = LOOKS[look]
    off = look == "off"
    skin, pale, dark = clay(a, 0.5, 0.12), clay(b, 0.5, 0.12), shine("#8B86B2" if off else "#2B2450", 0, 0.25, 0.5)
    metal = clay("#C2BEDD" if off else "#F4F1FF", 0.35, 0.05, 0.6)
    for s in (-1, 1):
        block(0.36, 0.5, 0.2, 0.09, metal, (s * 0.3, -0.06, 0.1), on)
    block(1.0, 0.72, 0.66, 0.24, skin, (0, 0, 0.5), on)
    block(0.5, 0.08, 0.26, 0.05, pale, (0, -0.35, 0.52), on)
    for i, c in enumerate(("#FF5D6C", "#FFD65A", "#5FE08A")):
        ball(0.055, clay("#9690B8") if off else shine(c, 2.6), (-0.14 + i * 0.14, -0.4, 0.52), on=on)
    head = group((0, 0, 0.98), (math.radians(8 if off else -12), 0, math.radians(0)), on=on)
    wide = (1.5, 1.38, 1.44, 1.36, 1.5)[n]
    tall = (1.02, 1.12, 0.98, 1.1, 1.0)[n]
    soft = (0.34, 0.5, 0.42, 0.3, 0.48)[n]
    block(wide, 0.98, tall, soft, skin, (0, 0, tall / 2), head)
    block(wide * 0.8, 0.16, tall * 0.66, 0.16, dark, (0, -0.47, tall * 0.5), head)
    y = -0.565
    face = clay("#C9C5E4") if off else shine(eye, 3.4)
    for s in (-1, 1):
        if off:
            reed([(s * 0.26 - 0.11, y, tall * 0.52), (s * 0.26, y, tall * 0.47), (s * 0.26 + 0.11, y, tall * 0.52)], 0.032, face, head)
        else:
            ball(0.13, face, (s * 0.26, y + 0.02, tall * 0.55), (0.85, 0.4, 1.15), head)
        disc(0.2, 0.2, 0.06, pale, (s * (wide / 2 + 0.05), 0, tall * 0.5), head).rotation_euler = (0, math.radians(90), 0)
    if not off:
        reed([(-0.12, y, tall * 0.35), (0, y, tall * 0.3), (0.12, y, tall * 0.35)], 0.032, face, head)
    reed([(0, 0, tall - 0.02), (0.0, 0, tall + 0.34)], 0.05, metal, head)
    ball(0.14, clay("#8E88B4") if off else shine("#FF5D6C" if look.startswith("done") else "#8CF5E0", 3.2), (0, 0, tall + 0.44), on=head)
    for s in (-1, 1):
        up = look == "here" and s == 1
        pts = [(s * 0.5, 0, 0.62), (s * 0.78, -0.08, 0.7 if up else 0.5), (s * 0.95, -0.14, 1.08 if up else 0.28)]
        reed(pts, 0.085, metal, on)
        ball(0.15, skin, pts[-1], on=on)


def led(at, size, colour, lit=True):
    g = group(at, (math.radians(-10), 0, 0), size)
    m = clay("#F4F1FF", 0.3, 0, 0.7)
    for s in (-1, 1):
        reed([(s * 0.15, 0, -0.1), (s * 0.15, 0, 0.5)], 0.045, m, g)
    s = shine(colour, 1.5 if lit else 0, 0.25, 0.6)
    turned([(0, 0.5), (0.44, 0.5), (0.45, 0.64), (0.37, 0.66), (0.36, 1.1), (0.31, 1.32), (0.18, 1.47), (0, 1.52)], s, on=g)


def button(at, size, colour):
    g = group(at, size=size)
    block(0.9, 0.9, 0.3, 0.1, clay("#F4F1FF"), (0, 0, 0.15), g)
    disc(0.31, 0.3, 0.08, clay(colour), (0, 0, 0.4), g)


def digit(at, size, which, colour="#FF5D6C", turn=0):
    g = group(at, (math.radians(-24), 0, math.radians(turn)), size)
    block(1.1, 0.4, 1.6, 0.1, clay("#3A3168"), (0, 0, 0.8), g)
    seg = {"a": (0, 1.38, 1), "g": (0, 0.8, 1), "d": (0, 0.22, 1), "f": (-0.34, 1.09, 0), "b": (0.34, 1.09, 0), "e": (-0.34, 0.51, 0), "c": (0.34, 0.51, 0)}
    for s, (x, z, flat_) in seg.items():
        block(0.5 if flat_ else 0.13, 0.06, 0.13 if flat_ else 0.44, 0.05, shine(colour, 2.6) if s in which else clay("#574D92"), (x, -0.21, z), g)


def motor(at, size, colour, turn=0):
    g = group(at, (0, 0, math.radians(turn)), size)
    m = clay("#F4F1FF", 0.35, 0.05, 0.6)
    turned([(0, 0), (0.5, 0), (0.52, 0.1), (0.52, 0.72), (0.46, 0.8), (0, 0.8)], m, on=g)
    ring(0.52, 0.05, clay(colour), (0, 0, 0.4), g)
    turned([(0.1, 0.8), (0.1, 1.1), (0, 1.12)], m, on=g, steps=24)
    for a in (0, 120, 240):
        ball(0.5, clay(colour), (0.5 * math.cos(math.radians(a)), 0.5 * math.sin(math.radians(a)), 1.05), (1, 0.42, 0.12), g).rotation_euler = (math.radians(14), 0, math.radians(a))


def battery(at, size, turn=0):
    g = group(at, (0, 0, math.radians(turn)), size)
    turned([(0, 0), (0.36, 0), (0.38, 0.05), (0.38, 0.8), (0, 0.8)], clay("#5FD38A"), on=g)
    turned([(0, 0.8), (0.38, 0.8), (0.38, 1.1), (0.34, 1.15), (0, 1.15)], clay(GOLD), on=g)
    turned([(0.13, 1.15), (0.13, 1.27), (0, 1.28)], clay("#F4F1FF"), on=g, steps=24)


def stand(_side):
    return moved(soft_rect(3.28, 2.86, 0.4), (0, 0, 0.07), size=SIZE * 0.94)


def station(camera, at, look, side):
    shadow_only("#BCAEF2")
    which, off = (look if look in LOOKS else f"{look}-{side}"), look == "off"
    g = group(camera.at(*at), size=SIZE * 0.94)
    leg = clay("#BDB9DA" if off else "#F4F1FF", 0.3, 0, 0.7)
    for s in (-1, 1):
        for i in range(6):
            block(0.3, 0.16, 0.1, 0.04, leg, (s * 1.34, -0.95 + i * 0.38, 0.07), g)
            block(0.12, 0.16, 0.22, 0.04, leg, (s * 1.24, -0.95 + i * 0.38, 0.14), g)
    plate(soft_rect(2.42, 2.4, 0.2), 0.3, 0.07, clay("#8A85B4" if off else "#3A3168", 0.45, 0.05), (0, 0, 0.2), on=g)
    plate(soft_rect(2.12, 2.1, 0.14), 0.04, 0.01, clay("#9893C0" if off else "#4A4082", 0.5, 0.05), (0, 0, 0.35), on=g)
    disc(0.11, 0.04, 0.01, clay("#C9C5E4" if off else GOLD), (-0.85, -0.82, 0.38), g)
    robot(group((0, 0.12, 0.36), (0, 0, math.radians(-10 if side == "r" else 10)), 0.95, g), {"here": 1, "off": 2}.get(look, 0) + (side == "r") * 2, which)


def goal(camera, at):
    shadow_only("#BCAEF2")
    g = group(camera.at(at[0], at[1] + 2), size=0.94)
    skin, pale, dark = clay("#7B5CFF", 0.5, 0.12), clay("#FFFFFF", 0.5, 0.1), shine("#2B2450", 0, 0.25, 0.5)
    plate(soft_rect(3.6, 2.7, 0.4), 0.3, 0.09, clay("#FFFFFF"), (0, 0, 0.13), on=g)
    plate(soft_rect(3.3, 2.4, 0.3), 0.06, 0.02, clay("#D6CCFF"), (0, 0, 0.29), on=g)
    for s in (-1, 1):
        block(0.62, 0.8, 0.34, 0.15, pale, (s * 0.5, -0.05, 0.45), g)
    block(1.9, 1.15, 1.05, 0.36, skin, (0, 0, 1.05), g)
    block(1.05, 0.12, 0.5, 0.1, dark, (0, -0.58, 1.05), g)
    for i in range(5):
        block(0.12, 0.06, 0.12 + 0.06 * i, 0.02, shine("#8CF5E0", 2.6), (-0.34 + i * 0.17, -0.65, 0.92 + 0.03 * i), g)
    h = group((0, 0, 1.62), (math.radians(-10), 0, 0), on=g)
    block(2.25, 1.4, 1.45, 0.6, skin, (0, 0, 0.72), h)
    block(1.85, 0.2, 0.98, 0.3, dark, (0, -0.66, 0.74), h)
    for s in (-1, 1):
        ball(0.19, shine("#FFE48A", 3.2), (s * 0.4, -0.76, 0.82), (0.9, 0.35, 1.15), h)
        disc(0.3, 0.26, 0.08, pale, (s * 1.16, 0, 0.72), h).rotation_euler = (0, math.radians(90), 0)
        pts = [(s * 0.95, 0, 1.25), (s * 1.5, -0.05, 1.5), (s * 1.62, -0.1, 2.15)]
        reed(pts, 0.13, pale, g)
        ball(0.24, skin, pts[-1], on=g)
    reed([(-0.24, -0.78, 0.53), (0, -0.78, 0.42), (0.24, -0.78, 0.53)], 0.05, shine("#FFE48A", 3.2), h)
    reed([(0, 0, 1.42), (0, 0, 1.85)], 0.07, pale, h)
    ball(0.2, shine("#FF5D6C", 2.8), (0, 0, 1.98), on=h)


TRACES = {
    "strip": [(-5, 40, ((60, 0), (26, 26), (80, 0), (20, -24), (0, -60))), (395, 90, ((-90, 0), (-26, -26), (-60, 0)))],
    "phone": [
        (-5, 250, ((60, 0), (30, 40), (0, 60))),
        (395, 300, ((-50, 0), (-30, 34), (0, 70))),
        (-5, 470, ((36, 0), (20, 26), (0, 40))),
        (395, 470, ((-40, 0), (-24, 30), (0, 60), (30, 30))),
        (160, 130, ((0, 40), (30, 36), (70, 0), (20, -24), (0, -30))),
        (150, 700, ((0, -40), (26, -30), (60, 0))),
        (-5, 760, ((90, 0), (40, 40), (160, 0), (40, -44), (100, 0))),
        (300, 120, ((0, 30), (30, 34), (80, 0))),
        (40, 110, ((0, 40), (-44, 46))),
        (200, 420, ((0, 30), (-24, 26), (0, 30))),
        (150, 250, ((40, 0), (16, 20))),
    ],
    "computer": [
        (-5, 90, ((120, 0), (40, 40), (90, 0), (30, -30), (0, -110))),
        (300, -5, ((0, 60), (44, 44), (130, 0), (30, -30), (0, -80))),
        (-5, 300, ((90, 0), (34, 34), (0, 70), (30, 30))),
        (-5, 520, ((60, 0), (40, 40), (0, 60), (-30, 30), (0, 80))),
        (360, 240, ((60, 0), (30, 30), (0, 50))),
        (640, -5, ((0, 130), (-34, 34), (0, 120), (-30, 30))),
        (620, 730, ((0, -110), (-30, -30), (-60, 0), (-24, -24), (0, -60))),
        (978, 90, ((-60, 0), (-30, 30), (-200, 0), (-30, -30), (0, -96))),
        (978, 400, ((-24, 0), (0, 150), (30, 30))),
        (340, 730, ((0, -60), (40, -40), (50, 0))),
        (200, 730, ((0, -40), (-40, -40), (0, -40))),
        (730, 730, ((0, -18), (190, 0), (0, 20))),
    ],
}
RED, SUN, GREEN, BLUE = "#FF5D6C", "#FFC53A", "#3CCB8C", "#4C8BFF"
PLACES = {
    "strip": {
        "leds": [(40, 90, 0.62, RED), (150, 90, 0.5, SUN)],
        "digits": [(114, 88, 0.5, "abgcd", RED, -8)],
        "motors": [(76, 84, 0.6, BLUE, 20)],
        "batteries": [],
        "buttons": [(176, 64, 0.36, GREEN)],
    },
    "phone": {
        "leds": [(196, 318, 0.5, RED), (374, 356, 0.56, GREEN), (16, 292, 0.5, SUN), (196, 580, 0.56, BLUE), (18, 590, 0.56, RED), (376, 560, 0.5, SUN)],
        "digits": [(366, 216, 0.54, "abgcd", RED, -10), (196, 450, 0.42, "abged", "#8CF5E0", 8)],
        "motors": [(18, 436, 0.5, "#FF8A3D", 0), (366, 690, 0.66, BLUE, 30)],
        "batteries": [(374, 640, 0.56), (20, 690, 0.56)],
        "buttons": [(196, 500, 0.4, RED), (374, 462, 0.4, BLUE), (16, 510, 0.38, GREEN), (366, 278, 0.36, SUN)],
    },
    "computer": {
        "leds": [(60, 190, 0.9, RED), (110, 150, 0.7, SUN), (590, 300, 0.7, GREEN), (150, 440, 0.76, BLUE), (400, 60, 0.7, GREEN), (606, 520, 0.76, RED), (380, 700, 0.8, SUN), (958, 300, 0.76, BLUE)],
        "digits": [(500, 90, 0.86, "abgcd", RED, -10), (66, 372, 0.84, "abged", "#8CF5E0", 10), (950, 620, 0.76, "fgbc", SUN, -12)],
        "motors": [(40, 500, 0.9, "#FF8A3D", 0), (590, 690, 0.9, BLUE, 30), (586, 140, 0.74, GREEN, 10)],
        "batteries": [(120, 620, 0.9), (394, 300, 0.56), (958, 180, 0.76), (440, 640, 0.7)],
        "buttons": [(150, 260, 0.6, BLUE), (396, 470, 0.5, RED), (604, 400, 0.54, SUN), (40, 680, 0.8, RED), (220, 690, 0.64, GREEN), (330, 130, 0.54, SUN), (760, 714, 0.6, BLUE)],
    },
}


def ground(camera, w, h):
    plain("#BCAEF2")
    line, pad = clay("#D6CCFB", 0.7, 0.05), clay("#F1ECFF", 0.6, 0.05)
    for x, y, steps in TRACES["strip" if h < 200 else "phone" if w < 600 else "computer"]:
        pts = [camera.at(x, y, 0.01)]
        for dx, dy in steps:
            x, y = x + dx, y + dy
            pts.append(camera.at(x, y, 0.01))
        for a, b in zip(pts, pts[1:], strict=False):
            reed([a, b], 0.07, line, steps=2)
        disc(0.21, 0.08, 0.03, pad, pts[-1])
        disc(0.08, 0.1, 0.02, clay("#9A86E8"), pts[-1])


def things(camera, name):
    p = PLACES[name]
    for x, y, s, c in p["leds"]:
        led(camera.at(x, y), s, c)
    for x, y, s, which, c, t in p["digits"]:
        digit(camera.at(x, y), s, which, c, t)
    for x, y, s, c, t in p["motors"]:
        motor(camera.at(x, y), s, c, t)
    for x, y, s in p["batteries"]:
        battery(camera.at(x, y), s)
    for x, y, s, c in p["buttons"]:
        button(camera.at(x, y), s, c)
