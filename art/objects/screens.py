"""One object for each screen. All of them are things of a glasshouse or of a study desk."""

import math

from objects.seed import cloche, pot, stand  # noqa: F401

TAU = math.tau


def curved_page(s, side, name, lift=0.0, stuff="paper"):
    """One leaf block of an open book: high at the gutter, flat at the edge."""
    import bpy

    cols, rows, w, d = 28, 2, 1.32, 1.72
    height = lambda x: 0.10 + lift + 0.17 * math.exp(-(((x - 0.16) / 0.26) ** 2)) * (1 - math.exp(-((x / 0.05) ** 2)) * 0.45)
    verts = [(side * w * i / cols, d * (j / rows - 0.5), height(w * i / cols)) for i in range(cols + 1) for j in range(rows + 1)]
    faces = [(i * (rows + 1) + j, (i + 1) * (rows + 1) + j, (i + 1) * (rows + 1) + j + 1, i * (rows + 1) + j + 1) for i in range(cols) for j in range(rows)]
    if side < 0:
        faces = [tuple(reversed(f)) for f in faces]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    obj = s.add(name, mesh, stuff)
    mod = obj.modifiers.new("block", "SOLIDIFY")
    mod.thickness, mod.offset = 0.085, -1
    return height


def book(s):
    """Study: a lesson is a page, and something grows from it."""
    with s.part("book", turn=(0, 0, -0.42), size=1.12):
        s.slab("cover", (2.86, 1.92, 0.06), "deep", radius=0.08, at=(0, 0, 0.0))
        for side in (1, -1):
            top = curved_page(s, side, f"pages{side}")
            for i in range(7):
                y, w = 0.62 - i * 0.17, (0.86, 0.94, 0.9, 0.5, 0.92, 0.88, 0.62)[i]
                if side < 0 and i < 4:
                    continue
                x0 = 0.28 if side > 0 else 0.28 + (0.94 - w)
                s.box(f"line{side}{i}", (w, 0.032, 0.006), "ink-soft", bevel=0.002, at=(side * (x0 + w / 2 + 0.02), y, top(x0 + w / 2) + 0.012), turn=(0, side * 0.03, 0))
        s.leaf("pressed", 0.74, 0.34, "leaf-deep", at=(-1.05, 0.12, 0.145), turn=(0, 0.0, 0.62), bend=0.02, fold=0.04)
        s.tube("ribbon", [(0.05, 0.86, 0.2), (0.1, 0.2, 0.25), (0.16, -0.7, 0.22), (0.2, -0.98, 0.12), (0.24, -1.2, 0.02)], 0.022, "accent")
        s.sprout(at=(0.0, 0.05, 0.2), size=1.75, turn=0.5)


def cabinet(s):
    """Library: a seed cabinet. A subject is a drawer."""
    with s.part("cabinet", turn=(0, 0, -0.5), size=0.84):
        s.box("body", (2.3, 1.12, 1.92), "wood", bevel=0.05, at=(0, 0, 1.04))
        s.slab("top", (2.46, 1.26, 0.08), "wood", radius=0.06, at=(0, 0, 2.0))
        for x in (-0.95, 0.95):
            for y in (-0.42, 0.42):
                s.rod("foot", 0.06, 0.1, "brass", at=(x, y, 0))
        for row in range(3):
            for col in range(3):
                pull = 0.52 if (row, col) == (1, 1) else 0.2 if (row, col) == (2, 0) else 0.0
                x, z = (col - 1) * 0.73, 0.42 + row * 0.6
                with s.part(f"drawer{row}{col}", at=(x, -0.57 - pull, z)):
                    s.box("front", (0.68, 0.07, 0.54), "ceramic" if (row + col) % 2 else "clay", bevel=0.03)
                    s.box("label", (0.3, 0.02, 0.12), "paper", bevel=0.008, at=(0, -0.042, 0.1))
                    s.ball("knob", 0.052, "brass", at=(0, -0.085, -0.1))
                    if pull:
                        s.box("tray", (0.6, pull + 0.1, 0.4), "wood", bevel=0.01, at=(0, (pull + 0.1) / 2, -0.03))
                        for k in range(5):
                            s.slab(f"card{k}", (0.5, 0.42, 0.018), ("paper", "leaf", "paper", "accent", "paper")[k], radius=0.05, bevel=0.006, at=(0.0, 0.1 + k * 0.085 * (pull / 0.52), 0.06 + (k % 2) * 0.04), turn=(math.pi / 2 - 0.12, 0, 0))
        pot(s, at=(-0.62, 0.05, 2.08), size=0.62, stuff="deep")
        s.sprout(at=(-0.62, 0.05, 2.5), size=1.15, turn=0.4)
        for k, (h, c) in enumerate(((0.62, "ceramic"), (0.54, "clay"), (0.66, "deep"))):
            s.box(f"book{k}", (0.13, 0.74, h), c, bevel=0.02, at=(0.42 + k * 0.155, 0, 2.08 + h / 2))


def cards(s):
    """Review: soft cards, thick enough to feel in the hand."""
    with s.part("cards", turn=(0, 0, -0.35), size=1.1):
        for k, (stuff, spin, x, y) in enumerate((("deep", 0.34, 0.1, 0.05), ("leaf", 0.14, 0.02, 0.0), ("clay", -0.06, -0.03, -0.02), ("ceramic", -0.24, -0.1, -0.05))):
            s.slab(f"card{k}", (2.05, 1.42, 0.13), stuff, radius=0.26, bevel=0.055, at=(x, y, k * 0.145), turn=(0, 0, spin))
        with s.part("lifted", at=(0.16, 0.42, 0.68), turn=(1.05, 0.0, 0.16)):
            s.slab("card", (1.98, 1.36, 0.14), "ceramic", radius=0.26, bevel=0.06, at=(0, 0.55, 0))
            s.leaf("mark", 0.62, 0.32, "leaf-deep", at=(-0.02, 0.32, 0.165), turn=(0, 0, 0.95), bend=0.03, fold=0.1)
            s.leaf("mark2", 0.5, 0.26, "leaf", at=(0.0, 0.32, 0.165), turn=(0, 0, 2.2), bend=0.03, fold=0.1)
            for i, w in enumerate((0.8, 0.5)):
                s.slab(f"line{i}", (w, 0.075, 0.02), "stone", radius=0.03, bevel=0.008, at=(0, 0.18 - i * 0.14, 0.135))


def hourglass(s):
    """Exams: time that can be seen and does not hurry."""
    with s.part("hourglass", turn=(0, 0, 0.25)):
        for z in (0, 2.42):
            s.lathe(f"cap{z}", [(0, 0), (0.86, 0), (0.92, 0.05), (0.92, 0.15), (0.86, 0.2), (0, 0.2)], "wood", at=(0, 0, z))
            s.lathe(f"band{z}", [(0.60, 0), (0.66, 0), (0.68, 0.035), (0.66, 0.07), (0.60, 0.07)], "brass", at=(0, 0, 0.2 if z == 0 else 2.35))
        for k in range(3):
            a = TAU * k / 3 + 0.5
            x, y = 0.77 * math.cos(a), 0.77 * math.sin(a)
            s.rod(f"post{k}", 0.05, 2.24, "brass", at=(x, y, 0.19))
            s.ball(f"bead{k}", 0.085, "brass", at=(x, y, 1.31))
        bulb = [(0.56, 0.24), (0.58, 0.45), (0.56, 0.72), (0.44, 0.98), (0.2, 1.18), (0.07, 1.3), (0.07, 1.32), (0.2, 1.44), (0.44, 1.64), (0.56, 1.9), (0.58, 2.17), (0.56, 2.38)]
        s.lathe("glass", bulb, "glass", thick=0.02, subdivide=2)
        s.lathe("lower", [(0, 0.86), (0.12, 0.8), (0.34, 0.62), (0.52, 0.46), (0.53, 0.3), (0.5, 0.26), (0, 0.26)], "clay")
        s.lathe("upper", [(0, 1.36), (0.05, 1.36), (0.17, 1.46), (0.39, 1.65), (0.47, 1.78), (0.3, 1.74), (0, 1.66)], "clay")
        s.rod("stream", 0.012, 0.6, "clay", at=(0, 0, 0.78))


def sundial(s):
    """Plan: the day, read by light."""
    with s.part("sundial", turn=(0, 0, 0.42)):
        s.lathe("plinth", [(0, 0), (0.78, 0), (0.82, 0.06), (0.74, 0.16), (0.52, 0.3), (0.46, 0.62), (0.52, 0.86), (0.8, 1.0), (0.82, 1.06), (0, 1.06)], "stone")
        s.lathe("dial", [(0, 1.06), (1.42, 1.06), (1.5, 1.12), (1.5, 1.22), (1.42, 1.28), (0, 1.28)], "ceramic")
        s.lathe("ring", [(1.12, 1.28), (1.3, 1.28), (1.31, 1.3), (1.3, 1.32), (1.12, 1.32), (1.11, 1.3)], "brass")
        for h in range(12):
            a = TAU * h / 12
            big = h % 3 == 0
            s.box(f"hour{h}", (0.2 if big else 0.11, 0.05 if big else 0.032, 0.035), "deep", bevel=0.01, at=(0.96 * math.cos(a), 0.96 * math.sin(a), 1.295), turn=(0, 0, a))
        import bpy

        blade = bpy.data.meshes.new("gnomon")
        blade.from_pydata([(-0.52, -0.03, 0), (0.62, -0.03, 0), (0.62, -0.03, 0.95), (-0.52, 0.03, 0), (0.62, 0.03, 0), (0.62, 0.03, 0.95)], [], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
        s.add("gnomon", blade, "brass", smooth=False, bevel=0.012, at=(0.0, 0, 1.28), turn=(0, 0, -0.62))
        s.leaf("fallen", 0.6, 0.34, "leaf", at=(-0.72, -0.78, 1.33), turn=(0.05, -0.12, 0.7), bend=0.25, fold=0.2)
        s.leaf("fallen2", 0.44, 0.26, "accent", at=(0.72, -0.96, 1.32), turn=(-0.05, -0.1, 2.0), bend=0.3, fold=0.2)


def lens(s):
    """Ask: the answer is on the page, under the glass."""
    with s.part("lens", turn=(0, 0, -0.32), size=1.08):
        s.slab("board", (2.3, 2.06, 0.09), "wood", radius=0.1, at=(0, 0, 0))
        s.slab("sheet", (2.02, 1.8, 0.02), "paper", radius=0.03, bevel=0.005, at=(0, 0, 0.095), turn=(0, 0, 0.03))
        s.tube("twig", [(-0.62, -0.62, 0.135), (-0.3, -0.18, 0.14), (0.1, 0.22, 0.14), (0.34, 0.66, 0.135)], 0.017, "stem")
        for k, (x, y, a, n) in enumerate(((-0.46, -0.4, 2.0, 0.42), (-0.4, -0.32, 0.12, 0.46), (-0.2, -0.05, 2.15, 0.48), (-0.12, 0.02, 0.2, 0.5), (0.1, 0.24, 2.25, 0.44), (0.16, 0.3, 0.3, 0.44), (0.32, 0.6, 1.2, 0.42))):
            s.leaf(f"leaf{k}", n, n * 0.5, "leaf-deep" if k % 2 else "leaf", at=(x, y, 0.14), turn=(0, 0, a), bend=0.02, fold=0.05)
        for i, w in enumerate((0.62, 0.5, 0.56)):
            s.box(f"note{i}", (w, 0.035, 0.006), "ink-soft", bevel=0.002, at=(0.66 - (0.62 - w) / 2, -0.52 - i * 0.12, 0.122))
        with s.part("glass", at=(0.2, 0.05, 0.92), turn=(0.42, 0.12, 0.5)):
            s.lathe("rim", [(0.70, -0.06), (0.78, -0.06), (0.8, 0), (0.78, 0.06), (0.70, 0.06), (0.69, 0)] + [(0.70, -0.06)], "brass")
            s.lathe("pane", [(0, 0.075), (0.35, 0.06), (0.7, 0.0), (0.35, -0.06), (0, -0.075)], "glass")
            s.rod("neck", 0.055, 0.2, "brass", at=(0, -0.78, 0), turn=(math.pi / 2, 0, 0))
            s.lathe("handle", [(0, 0), (0.07, 0.0), (0.085, 0.06), (0.11, 0.4), (0.105, 0.8), (0.07, 0.95), (0, 0.97)], "deep", at=(0, -0.95, 0), turn=(math.pi / 2, 0, 0))


def rings(s):
    """Progress: the rings of a tree. Every season of study leaves one."""
    from studio import mix

    c = s.colours
    s.grain("grain", mix((0.72, 0.5, 0.28, 1), c["surface"], 0.35), mix((0.30, 0.13, 0.05, 1), c["feature-action"], 0.12), rings=10)
    wob = lambda a: 1 + 0.03 * math.sin(3 * a + 0.6) + 0.018 * math.sin(5 * a) + 0.008 * math.sin(11 * a)
    with s.part("rings", at=(-0.12, 0.1, 0), turn=(0, 0, 0.34)):
        s.slab("foot", (2.4, 1.1, 0.2), "stone", radius=0.5, bevel=0.07, at=(0.18, -0.08, 0))
        with s.part("slice", at=(0, 0.06, 1.36), turn=(math.pi / 2 - 0.2, 0, 0)):
            _blob(s, "bark", 1.27, 0.36, wob, "bark", bevel=0.05)
            _blob(s, "wood", 1.18, 0.385, wob, "grain", bevel=0.02)
            for a, n, w in ((0.9, 0.95, 0.03), (3.6, 0.5, 0.018), (5.2, 0.42, 0.016)):
                s.box("crack", (n, w, 0.02), "bark", bevel=0.004, at=(math.cos(a) * (1.14 - n / 2), math.sin(a) * (1.14 - n / 2), 0.188), turn=(0, 0, a))
        s.sprout(at=(0.92, -0.42, 0.16), size=1.2, turn=-0.3)


def _blob(s, name, radius, depth, wobble, stuff, bevel=0.0):
    import bpy

    n = 96
    ring = [(radius * wobble(TAU * i / n) * math.cos(TAU * i / n), radius * wobble(TAU * i / n) * math.sin(TAU * i / n)) for i in range(n)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, y, -depth / 2) for x, y in ring] + [(x, y, depth / 2) for x, y in ring], [], [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    s.add(name, mesh, stuff, bevel=bevel)


def bench(s):
    """Classes: plants that grow side by side."""
    with s.part("bench", turn=(0, 0, -0.3)):
        s.slab("tray", (3.0, 1.2, 0.16), "wood", radius=0.14, at=(0, 0, 0.12))
        for x in (-1.2, 1.2):
            s.box("leg", (0.14, 0.9, 0.14), "wood", at=(x, 0, 0.07))
        for k, (x, size, stuff, grow) in enumerate(((-0.96, 0.82, "deep", 1.0), (0.0, 0.92, "clay", 1.7), (0.96, 0.82, "ceramic", 1.3))):
            pot(s, at=(x, 0, 0.27), size=size, stuff=stuff)
            s.sprout(at=(x, 0, 0.27 + 0.68 * size), size=grow, turn=0.3 - k * 0.4)
            if grow > 1.2:
                s.leaf(f"more{k}", 0.4 * grow * 0.7, 0.22 * grow * 0.7, "leaf", at=(x, 0, 0.27 + 0.68 * size + 0.3 * grow), turn=(0.4, -0.5, 1.9), bend=0.4, fold=0.2)
            s.slab(f"label{k}", (0.2, 0.34, 0.02), "paper", radius=0.05, bevel=0.005, at=(x + 0.3, -0.3, 0.27 + 0.72 * size), turn=(math.pi / 2 - 0.15, 0, 0.15))


def swatches(s):
    """Settings: six rooms, one chip each, in their own colours."""
    from studio import ROOMS, linear

    with s.part("swatches", at=(0, -0.55, 0.12), turn=(0.62, 0, 0)):
        for k, (name, room) in enumerate(ROOMS.items()):
            colour = room["modes"]["light"]["color"]
            s.material(f"chip-{name}", linear(colour["feature"]), rough=0.42, coat=0.25)
            s.material(f"dot-{name}", linear(colour["feature-action"]), rough=0.35, coat=0.3)
            with s.part(f"chip{k}", at=(0, 0, k * 0.085), turn=(0, 0, 1.0 - k * 0.4)):
                s.slab("chip", (0.78, 2.35, 0.07), f"chip-{name}", radius=0.2, bevel=0.028, at=(0, 1.0, 0))
                s.rod("dot", 0.17, 0.03, f"dot-{name}", at=(0, 1.72, 0.065))
        s.rod("pin", 0.12, 0.66, "brass", at=(0, 0, -0.04))


def key(s):
    """Account: a key whose bow is a pair of leaves."""
    with s.part("key", at=(0, 0, 0.36), turn=(0, 0, -0.5), size=1.15):
        s.slab("cushion", (2.7, 1.5, 0.3), "deep", radius=0.6, bevel=0.14, at=(0, 0, -0.36))
        with s.part("body", at=(-0.72, 0, 0.1), turn=(0.0, 0.0, 0.0)):
            s.rod("shaft", 0.075, 1.7, "brass", at=(0.1, 0, 0), turn=(0, math.pi / 2, 0))
            s.lathe("collar", [(0.0, 0), (0.13, 0.0), (0.14, 0.05), (0.1, 0.1), (0.0, 0.1)], "brass", at=(0.42, 0, 0), turn=(0, math.pi / 2, 0))
            for x, h in ((1.38, 0.34), (1.6, 0.24), (1.72, 0.3)):
                s.box("bit", (0.09, h, 0.08), "brass", bevel=0.015, at=(x, -h / 2 - 0.02, 0))
            import bpy

            ring = bpy.data.curves.new("bow", "CURVE")
            ring.dimensions, ring.bevel_depth, ring.bevel_resolution = "3D", 0.07, 8
            for sign in (1, -1):
                line = ring.splines.new("NURBS")
                pts = [(0.16, 0, 0), (-0.02, 0.44 * sign, 0), (-0.42, 0.62 * sign, 0), (-0.66, 0.34 * sign, 0), (-0.42, 0.06 * sign, 0), (0.16, 0, 0)]
                line.points.add(len(pts) - 1)
                for q, c in zip(line.points, pts):
                    q.co = (*c, 1)
                line.use_endpoint_u, line.order_u, line.resolution_u = True, 4, 16
            bow = bpy.data.objects.new("bow", ring)
            ring.materials.append(s.materials["brass"])
            s._place(bow)
        s.sprout(at=(0.78, 0.42, -0.08), size=0.95, turn=0.2)


def chest(s):
    """Your data: a box that belongs to the learner. It opens, and it can be carried away."""
    with s.part("chest", turn=(0, 0, -0.48), size=1.05):
        s.box("body", (2.3, 1.4, 1.0), "wood", bevel=0.06, at=(0, 0, 0.5))
        for x in (-0.8, 0.8):
            s.box("strap", (0.16, 1.44, 1.04), "brass", bevel=0.02, at=(x, 0, 0.5))
        s.box("inside", (2.1, 1.2, 0.04), "ink", bevel=0.01, at=(0, 0, 1.0))
        with s.part("lid", at=(0, 0.7, 1.02), turn=(-0.95, 0, 0)):
            s.box("lid", (2.34, 1.44, 0.3), "wood", bevel=0.08, at=(0, -0.72, 0.15))
            for x in (-0.8, 0.8):
                s.box("strap", (0.16, 1.48, 0.34), "brass", bevel=0.02, at=(x, -0.72, 0.15))
        for k, (stuff, x, tilt, h) in enumerate((("paper", -0.62, 0.1, 0.62), ("accent", -0.3, -0.05, 0.5), ("ceramic", 0.02, 0.06, 0.7), ("leaf", 0.36, -0.08, 0.52), ("paper", 0.66, 0.04, 0.6))):
            s.slab(f"folder{k}", (0.9, 0.9, 0.05), stuff, radius=0.07, bevel=0.015, at=(x * 0.62, -0.32 + k * 0.17, 0.62 + h * 0.42), turn=(math.pi / 2 - 0.1, tilt, 0))
        s.box("lock", (0.34, 0.08, 0.36), "brass", bevel=0.04, at=(0, -0.74, 0.82))
        s.rod("hole", 0.045, 0.03, "ink", at=(0, -0.775, 0.84), turn=(math.pi / 2, 0, 0))
