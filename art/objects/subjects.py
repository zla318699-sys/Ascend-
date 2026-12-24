"""One object for each subject, and a notebook for subjects the learner makes. No maker's marks and no one's logo."""

import math

from objects.screens import cards  # noqa: F401
from objects.seed import pot

HALF = math.pi / 2


def plug(s, name, x, stuff, away, drop):
    """A patch cable that leaves a port, bends, and lies on the table."""
    with s.part(name):
        s.box("boot", (0.2, 0.3, 0.19), stuff, bevel=0.03, at=(x, -1.02, 0.36))
        s.box("clip", (0.1, 0.2, 0.03), "ceramic", bevel=0.01, at=(x, -0.98, 0.47))
        s.tube("wire", [(x, -1.1, 0.36), (x, -1.35, 0.36), (x + away * 0.12, -1.62, 0.2), (x + away * 0.34, -1.86, 0.055), (x + away * 0.7, -1.96 + drop, 0.05), (x + away * 0.96, -1.72 + drop, 0.05)], 0.052, stuff)


def switch(s):
    """Switching: eight ports that learn who is behind them."""
    with s.part("switch", at=(0, 0.42, 0), turn=(0, 0, -0.42), size=0.98):
        s.slab("case", (2.95, 1.78, 0.56), "deep", radius=0.12, bevel=0.05, at=(0, 0, 0.1))
        s.slab("face", (2.8, 0.05, 0.44), "ink", radius=0.02, bevel=0.015, at=(0, -0.89, 0.16))
        for x in (-1.2, 1.2):
            for y in (-0.6, 0.6):
                s.rod("foot", 0.1, 0.1, "ink", at=(x, y, 0))
        for i in range(8):
            x = -1.12 + i * 0.32
            with s.part(f"port{i + 1}"):
                s.box("frame", (0.25, 0.05, 0.25), "steel", bevel=0.015, at=(x, -0.905, 0.35))
                s.box("hole", (0.19, 0.06, 0.17), "ink", bevel=0.01, at=(x, -0.912, 0.34))
                s.ball("lamp", 0.03, "go" if i in (0, 2, 5) else "light" if i == 6 else "stone", at=(x, -0.925, 0.55))
        for i in range(9):
            s.slab("vent", (0.07, 0.62, 0.012), "ink", radius=0.03, bevel=0.004, at=(-0.96 + i * 0.16, 0.28, 0.655))
        plug(s, "cable1", -1.12, "clay", -1, 0.0)
        plug(s, "cable3", -0.48, "leaf", -1, -0.22)
        plug(s, "cable6", 0.48, "ceramic", 1, -0.05)
        s.sprout(at=(0.98, 0.3, 0.64), size=1.3, turn=0.4)


def chip_layers(s, gap=0.0):
    """The processor as layers. The live scene moves the same parts apart."""
    with s.part("socket"):
        s.slab("frame", (2.62, 2.62, 0.16), "ink", radius=0.18, bevel=0.04)
        for x in (-1.2, 1.2):
            for y in (-1.2, 1.2):
                s.rod("screw", 0.075, 0.08, "gold", at=(x, y, 0.14))
    with s.part("board", at=(0, 0, 0.2 + gap)):
        s.slab("green", (2.1, 2.1, 0.1), "deep", radius=0.08, bevel=0.02)
        for i in range(11):
            for side in range(4):
                a = side * HALF
                u, v = -0.85 + i * 0.17, 0.95
                s.box("pad", (0.09, 0.09, 0.02), "gold", bevel=0.008, at=(u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a), 0.105))
    with s.part("die", at=(0, 0, 0.32 + gap * 2)):
        s.slab("silicon", (1.36, 1.36, 0.07), "ink", radius=0.05, bevel=0.015)
        for name, x, y, w, d, stuff in (("control", -0.33, 0.33, 0.6, 0.6, "accent"), ("alu", 0.33, 0.33, 0.6, 0.6, "leaf"), ("registers", -0.33, -0.18, 0.6, 0.32, "ceramic"), ("cache", 0.33, -0.33, 0.6, 0.6, "steel"), ("clock", -0.33, -0.52, 0.6, 0.22, "gold")):
            s.slab(name, (w, d, 0.05), stuff, radius=0.05, bevel=0.015, at=(x, y, 0.065))
        for i in range(5):
            s.box("bus", (0.03, 1.24, 0.012), "gold", bevel=0.003, at=(-0.06 + i * 0.03, 0, 0.068))


def processor(s):
    """Processors: the lid is off, so the work can be seen."""
    with s.part("processor", at=(0, 0, 0), turn=(0, 0, 0.62), size=1.0):
        chip_layers(s)
    with s.part("lid", at=(0.42, 0.52, 1.72), turn=(0.62, 0.22, 0.62)):
        s.slab("cap", (1.66, 1.66, 0.16), "steel", radius=0.2, bevel=0.06)
        s.leaf("mark", 0.5, 0.28, "ink-soft", at=(0, -0.22, 0.17), turn=(0, 0, 1.0), bend=0.02, fold=0.02)
        s.leaf("mark2", 0.42, 0.24, "ink-soft", at=(0, -0.22, 0.17), turn=(0, 0, 2.2), bend=0.02, fold=0.02)


def fan(s, name, radius, at, turn, hub="ceramic", blade="stone"):
    with s.part(name, at=at, turn=turn):
        s.lathe("ring", [(radius * 0.92, -0.05), (radius, -0.05), (radius, 0.05), (radius * 0.92, 0.05), (radius * 0.92, -0.05)], "ink")
        s.rod("hub", radius * 0.26, 0.08, hub, at=(0, 0, -0.03))
        for i in range(7):
            s.slab(f"blade{i}", (radius * 0.6, radius * 0.34, 0.02), blade, radius=radius * 0.12, bevel=0.005, at=(radius * 0.56 * math.cos(math.tau * i / 7), radius * 0.56 * math.sin(math.tau * i / 7), 0), turn=(0.5, 0, math.tau * i / 7 + 0.3))


def computer(s):
    """Computer services: an open case. Every part has a place and a reason."""
    face = (HALF, 0, 0)
    with s.part("computer", at=(0, 0.1, 0), turn=(0, 0, -0.52), size=0.94):
        with s.part("case"):
            for name, size, at in (("floor", (2.6, 1.15, 0.09), (0, 0, 0.1)), ("roof", (2.6, 1.15, 0.09), (0, 0, 2.5)), ("back", (0.09, 1.15, 2.4), (-1.26, 0, 1.3)), ("front", (0.13, 1.15, 2.4), (1.24, 0, 1.3)), ("tray", (2.5, 0.06, 2.4), (0, 0.52, 1.3))):
                s.box(name, size, "ceramic", bevel=0.04, at=at)
            for x in (-1.0, 1.0):
                s.box("foot", (0.3, 0.9, 0.08), "wood", at=(x, 0, 0.03))
        with s.part("motherboard", at=(-0.3, 0.46, 1.6)):
            s.slab("plate", (1.7, 1.5, 0.05), "deep", radius=0.05, bevel=0.012, turn=face)
            for i in range(7):
                s.box("chip", (0.12, 0.04, 0.06), "ink", bevel=0.01, at=(-0.62 + i * 0.2, -0.07, -0.62))
        with s.part("cooler", at=(-0.48, 0.3, 1.86)):
            s.box("fins", (0.62, 0.3, 0.62), "steel", bevel=0.03)
            fan(s, "fan", 0.29, (0, -0.2, 0), face, hub="clay", blade="ceramic")
        for i in range(4):
            with s.part(f"memory{i + 1}", at=(0.14 + i * 0.1, 0.3, 1.86)):
                s.box("stick", (0.05, 0.26, 0.78), ("clay", "leaf")[i % 2], bevel=0.012)
        with s.part("graphics", at=(-0.3, 0.12, 1.12)):
            s.slab("shroud", (1.6, 0.66, 0.2), "ink", radius=0.08, bevel=0.03, at=(0, 0, 0))
            for x in (-0.42, 0.42):
                s.slab("line", (0.5, 0.02, 0.05), "accent", radius=0.01, bevel=0.005, at=(x, -0.335, 0.08))
        with s.part("power", at=(-0.72, 0, 0.44)):
            s.box("box", (0.98, 0.86, 0.56), "ink", bevel=0.04)
            fan(s, "fan", 0.21, (0, -0.44, 0), face, hub="ink", blade="steel")
        for i in range(2):
            with s.part(f"storage{i + 1}", at=(0.62, -0.05, 0.3 + i * 0.26)):
                s.slab("drive", (0.8, 0.66, 0.16), ("steel", "leaf-deep")[i], radius=0.05, bevel=0.02)
        for i in range(2):
            fan(s, f"front fan{i + 1}", 0.44, (1.12, -0.02, 1.02 + i * 0.96), (0, HALF, 0), hub="brass")
        s.tube("lead", [(-0.4, -0.2, 0.66), (0.1, -0.15, 0.8), (0.52, 0.2, 0.98), (0.62, 0.34, 1.4), (0.5, 0.4, 1.7)], 0.035, "clay")
        pot(s, at=(0.8, 0.0, 2.55), size=0.44, stuff="clay")
        s.sprout(at=(0.8, 0.0, 2.85), size=0.78, turn=0.4)


def window(s, name, size, at, turn, frame, bar, lines=()):
    w, h = size
    with s.part(name, at=at, turn=turn):
        with s.part("upright", turn=(HALF, 0, 0)):
            s.slab("sheet", (w, h, 0.09), frame, radius=0.13, bevel=0.03, at=(0, h / 2, 0))
            s.slab("bar", (w - 0.08, 0.2, 0.03), bar, radius=0.08, bevel=0.01, at=(0, h - 0.15, 0.085))
            for i, stuff in enumerate(("clay", "accent", "leaf")):
                s.ball("dot", 0.035, stuff, squash=0.6, at=(-w / 2 + 0.17 + i * 0.11, h - 0.15, 0.12))
            for x, y, lw, lh, stuff in lines:
                s.slab("line", (lw, lh, 0.025), stuff, radius=min(lw, lh) * 0.35, bevel=0.008, at=(x, y, 0.085))


def events(s):
    """Visual Basic: a button is pressed, a condition is asked, something happens."""
    with s.part("events", turn=(0, 0, -0.38), size=1.02):
        s.slab("ground", (3.0, 1.6, 0.14), "stone", radius=0.4, bevel=0.05, at=(0, 0, 0))
        window(s, "form", (1.32, 1.24), (-0.72, 0.18, 0.18), (-0.1, 0, 0.12), "ceramic", "deep", ((0, 0.72, 0.9, 0.16, "stone"), (0, 0.32, 0.7, 0.26, "clay")))
        with s.part("question", at=(0.58, -0.12, 0.62), turn=(HALF - 0.1, 0, 0)):
            s.slab("diamond", (0.52, 0.52, 0.16), "accent", radius=0.1, bevel=0.05, turn=(0, 0, math.pi / 4))
        with s.part("answer", at=(1.02, 0.34, 1.32), turn=(HALF - 0.1, 0, -0.1)):
            s.slab("block", (0.86, 0.6, 0.14), "deep", radius=0.12, bevel=0.04)
            for i, w in enumerate((0.5, 0.36, 0.44)):
                s.slab("code", (w, 0.055, 0.02), ("leaf", "ceramic", "accent")[i], radius=0.02, bevel=0.006, at=(-0.3 + w / 2, 0.15 - i * 0.14, 0.135))
        s.tube("one", [(-0.36, -0.02, 0.52), (-0.05, -0.32, 0.56), (0.12, -0.3, 0.62), (0.26, -0.16, 0.64)], 0.026, "brass")
        s.tube("two", [(0.62, -0.12, 0.98), (0.66, -0.06, 1.16), (0.76, 0.1, 1.24), (0.86, 0.22, 1.3)], 0.026, "brass")
        for p in ((-0.36, -0.02, 0.52), (0.26, -0.16, 0.64), (0.62, -0.12, 0.98)):
            s.ball("joint", 0.05, "brass", at=p)
        s.sprout(at=(-1.25, -0.42, 0.13), size=0.9, turn=0.4)


def folder(s, at, size, stuff, papers=True):
    with s.part("folder", at=at, size=size):
        with s.part("upright", turn=(HALF - 0.12, 0, 0)):
            s.slab("back", (1.2, 0.86, 0.05), stuff, radius=0.1, bevel=0.015, at=(0, 0.45, -0.1))
            s.slab("tab", (0.46, 0.2, 0.05), stuff, radius=0.07, bevel=0.015, at=(-0.34, 0.9, -0.1))
            if papers:
                for i, (x, h) in enumerate(((-0.1, 0.98), (0.12, 0.92))):
                    s.slab("paper", (0.86, h, 0.02), "paper", radius=0.05, bevel=0.005, at=(x, h / 2 + 0.03, -0.04 + i * 0.03), turn=(0, 0, 0.05 - i * 0.1))
        with s.part("flap", turn=(HALF - 0.32, 0, 0)):
            s.slab("front", (1.24, 0.72, 0.05), stuff, radius=0.1, bevel=0.015, at=(0, 0.36, 0.06))


def system(s):
    """Windows systems: processes in layers, files in folders, and a guard for who may open them."""
    with s.part("system", turn=(0, 0, -0.36), size=1.02):
        for i, (stuff, bar, x, y, h) in enumerate((("deep", "leaf-deep", 0.5, 0.62, 1.86), ("leaf", "deep", 0.12, 0.3, 1.6), ("ceramic", "deep", -0.3, 0.0, 1.32))):
            lines = ((-0.34, 0.86, 0.56, 0.1, "stone"), (-0.42, 0.66, 0.4, 0.1, "stone"), (-0.38, 0.46, 0.48, 0.1, "clay"), (0.42, 0.62, 0.46, 0.5, "stone")) if i == 2 else ()
            window(s, f"window{i + 1}", (1.7, h), (x, y, 0.02), (-0.08, 0, 0.06 * i), stuff, bar, lines)
        folder(s, (-0.72, -0.62, 0.0), 0.86, "clay")
        with s.part("guard", at=(0.62, -0.5, 0.42), turn=(HALF - 0.1, 0, 0.1)):
            import bpy

            pts = [(0, 0.42), (0.36, 0.3), (0.36, -0.02), (0.26, -0.26), (0, -0.44), (-0.26, -0.26), (-0.36, -0.02), (-0.36, 0.3)]
            for name, k, z, h, stuff in (("rim", 1.0, 0, 0.12, "brass"), ("field", 0.8, 0.03, 0.12, "deep")):
                mesh = bpy.data.meshes.new(name)
                mesh.from_pydata([(x * k, y * k, z) for x, y in pts] + [(x * k, y * k, z + h) for x, y in pts], [], [tuple(range(8)), tuple(reversed(range(8, 16)))] + [(i, 8 + i, 8 + (i + 1) % 8, (i + 1) % 8) for i in range(8)])
                s.add(name, mesh, stuff, bevel=0.03)
            s.leaf("mark", 0.3, 0.17, "leaf", at=(0, -0.14, 0.16), turn=(0, 0, 1.05), bend=0.02, fold=0.05)
            s.leaf("mark2", 0.26, 0.15, "leaf", at=(0, -0.14, 0.16), turn=(0, 0, 2.15), bend=0.02, fold=0.05)


def database(s):
    """Databases: rows that are kept in order, and a key that joins them."""
    with s.part("database", turn=(0, 0, -0.32), size=1.04):
        for i, stuff in enumerate(("deep", "ceramic", "clay")):
            z = 0.02 + i * 0.6
            s.lathe(f"store{i + 1}", [(0, 0), (0.76, 0), (0.84, 0.05), (0.84, 0.44), (0.76, 0.5), (0, 0.5)], stuff, at=(-0.62, 0.32, z))
            s.lathe(f"band{i + 1}", [(0.8, 0.5), (0.845, 0.52), (0.845, 0.56), (0.8, 0.58), (0.7, 0.58), (0.7, 0.5)], "brass", at=(-0.62, 0.32, z))
            for k in range(3):
                s.ball("lamp", 0.03, "go" if k < 2 else "light", at=(-0.62 + 0.83 * math.cos(-1.35 - k * 0.14), 0.32 + 0.83 * math.sin(-1.35 - k * 0.14), z + 0.26))
        with s.part("table", at=(0.82, -0.1, 0.0), turn=(HALF - 0.3, 0, -0.12)):
            s.slab("plate", (1.42, 1.34, 0.08), "ceramic", radius=0.12, bevel=0.03, at=(0, 0.7, 0))
            s.slab("head", (1.3, 0.22, 0.03), "deep", radius=0.07, bevel=0.01, at=(0, 1.2, 0.075))
            for row in range(4):
                for col in range(3):
                    s.slab("cell", (0.36, 0.12, 0.02), "accent" if col == 0 and row == 1 else "stone", radius=0.04, bevel=0.006, at=(-0.43 + col * 0.43, 0.96 - row * 0.2, 0.075))
        with s.part("key", at=(-0.2, -0.86, 0.1), turn=(0, 0, 0.25), size=0.8):
            s.lathe("bow", [(0.15, -0.045), (0.24, -0.045), (0.26, 0), (0.24, 0.045), (0.15, 0.045), (0.13, 0), (0.15, -0.045)], "gold")
            s.rod("shaft", 0.05, 0.86, "gold", at=(0.22, 0, 0), turn=(0, HALF, 0))
            for x, h in ((0.82, 0.2), (0.96, 0.15)):
                s.box("bit", (0.06, h, 0.06), "gold", bevel=0.01, at=(x, -h / 2, 0))
        s.sprout(at=(-0.62, 0.32, 1.84), size=1.15, turn=0.4)


def report(s):
    """Technical reports: cover, contents, evidence, and a pen that signs."""
    with s.part("report", turn=(0, 0, -0.46), size=1.1):
        s.slab("back", (1.98, 2.42, 0.05), "deep", radius=0.08, bevel=0.015, at=(0, 0, 0))
        s.slab("pages", (1.88, 2.3, 0.24), "paper", radius=0.05, bevel=0.01, at=(0.02, 0, 0.05))
        for i, stuff in enumerate(("clay", "leaf", "accent", "ceramic")):
            s.slab(f"tab{i + 1}", (0.26, 0.3, 0.04), stuff, radius=0.07, bevel=0.012, at=(1.02, 0.78 - i * 0.42, 0.12 + (3 - i) * 0.035))
        s.slab("cover", (1.98, 2.42, 0.06), "deep", radius=0.08, bevel=0.02, at=(0, 0, 0.29))
        s.slab("plate", (1.2, 0.78, 0.02), "ceramic", radius=0.07, bevel=0.008, at=(0.08, 0.52, 0.348))
        for i, w in enumerate((0.8, 0.94, 0.5)):
            s.slab("line", (w, 0.07, 0.015), "ink-soft" if i == 0 else "stone", radius=0.03, bevel=0.005, at=(0.08, 0.72 - i * 0.19, 0.366))
        for i in range(5):
            s.lathe("coil", [(0.10, -0.018), (0.13, -0.018), (0.13, 0.018), (0.10, 0.018), (0.10, -0.018)], "brass", at=(-0.97, 0.88 - i * 0.44, 0.19), turn=(HALF, 0, 0))
        with s.part("pen", at=(0.1, -0.52, 0.44), turn=(0, HALF, 0.55)):
            s.lathe("barrel", [(0, -0.78), (0.06, -0.78), (0.085, -0.7), (0.09, 0.0), (0.075, 0.5), (0, 0.5)], "ink")
            s.lathe("grip", [(0, 0.5), (0.072, 0.5), (0.05, 0.74), (0, 0.74)], "brass")
            s.lathe("nib", [(0, 0.72), (0.045, 0.74), (0.02, 0.92), (0, 1.0)], "gold")
            s.lathe("band", [(0.085, -0.02), (0.1, -0.01), (0.1, 0.05), (0.085, 0.06)], "gold")
        s.leaf("mark", 0.4, 0.22, "leaf", at=(-0.5, -0.86, 0.36), turn=(0, 0, 1.0), bend=0.05, fold=0.1)


def notebook(s):
    """A subject of the learner's own."""
    with s.part("notebook", turn=(0, 0, -0.4), size=1.08):
        s.slab("under", (2.1, 2.66, 0.2), "ceramic", radius=0.12, bevel=0.03, at=(-0.06, -0.05, 0.0), turn=(0, 0, 0.16))
        with s.part("top", at=(0, 0, 0.21)):
            s.slab("back", (1.9, 2.5, 0.05), "clay", radius=0.12, bevel=0.018)
            s.slab("pages", (1.8, 2.4, 0.2), "paper", radius=0.09, bevel=0.01, at=(0.02, 0, 0.05))
            s.slab("cover", (1.9, 2.5, 0.05), "clay", radius=0.12, bevel=0.018, at=(0, 0, 0.25))
            s.slab("band", (0.1, 2.54, 0.33), "deep", radius=0.03, bevel=0.012, at=(0.68, 0, -0.012))
            s.leaf("mark", 0.86, 0.46, "leaf-deep", at=(-0.22, -0.36, 0.31), turn=(0, 0, 0.98), bend=0.02, fold=0.08)
            s.leaf("mark2", 0.7, 0.38, "leaf", at=(-0.22, -0.36, 0.31), turn=(0, 0, 2.2), bend=0.02, fold=0.08)
        with s.part("pencil", at=(1.28, -0.35, 0.09), turn=(0, HALF, 1.36)):
            s.lathe("wood", [(0, -0.95), (0.075, -0.95), (0.075, 0.62), (0, 0.62)], "accent", steps=6, smooth=False)
            s.lathe("cone", [(0.075, 0.62), (0.02, 0.84), (0, 0.84)], "pale", steps=24)
            s.lathe("lead", [(0.022, 0.83), (0, 0.92)], "ink", steps=12)
            s.lathe("cap", [(0, -1.12), (0.07, -1.12), (0.08, -0.95), (0, -0.95)], "brass", steps=24)
