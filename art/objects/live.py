"""The objects of the live scenes. They are the photographed ones, made again from the same helpers with every part apart."""

import math

from . import palace, seed, subjects

HALF = math.pi / 2


def glasshouse(s):
    """Home: the stand, the pot and the glass. What grows inside is drawn by the app from the learner's own work."""
    with s.part("stand"):
        seed.stand(s)
    with s.part("pot", at=(0, 0, 0.29)):
        seed.pot(s)
    with s.part("cloche"):
        seed.cloche(s, wall=1.9, crown=1.08)


def computer(s):
    """An open case lying on its back wall, with everything that a learner takes out and puts back."""
    face = (HALF, 0, 0)
    with s.part("case"):
        for name, size, at in (
            ("floor", (2.6, 1.15, 0.09), (0, 0, 0.1)), ("roof", (2.6, 1.15, 0.09), (0, 0, 2.5)), ("back", (0.09, 1.15, 2.4), (-1.26, 0, 1.3)),
            ("front", (0.13, 1.15, 2.4), (1.24, 0, 1.3)), ("tray", (2.5, 0.05, 2.4), (0, 0.55, 1.3)), ("shelf", (1.3, 0.95, 0.04), (-0.55, 0.02, 0.78)),
        ):  # fmt: skip
            s.box(name, size, "ceramic", bevel=0.04, at=at)
        for x in (-1.0, 1.0):
            s.box("foot", (0.3, 0.9, 0.08), "wood", at=(x, 0, 0.03))
    for i in range(2):
        subjects.fan(s, f"front-fan{i + 1}", 0.44, (1.12, -0.02, 1.02 + i * 0.96), (0, HALF, 0), hub="brass")
    with s.part("board", at=(-0.3, 0.46, 1.6)):
        s.slab("plate", (1.7, 1.5, 0.05), "deep", radius=0.05, bevel=0.012, turn=face)
        s.slab("socket", (0.5, 0.5, 0.05), "ceramic", radius=0.03, bevel=0.01, at=(-0.18, -0.03, 0.26), turn=face)
        for i in range(4):
            s.box("slot", (0.05, 0.05, 0.8), "ink-soft", bevel=0.008, at=(0.44 + i * 0.1, -0.04, 0.26))
        s.box("lane", (1.2, 0.05, 0.05), "ink-soft", bevel=0.008, at=(-0.05, -0.04, -0.42))
        for i in range(7):
            s.box("chip", (0.12, 0.04, 0.06), "ink", bevel=0.01, at=(-0.62 + i * 0.2, -0.05, -0.62))
        for i in range(5):
            s.rod("cap", 0.035, 0.09, "steel", at=(-0.72, -0.03, -0.1 + i * 0.12), turn=(HALF, 0, 0))
    with s.part("cpu", at=(-0.48, 0.41, 1.86)):
        s.slab("green", (0.4, 0.4, 0.03), "leaf-deep", radius=0.02, bevel=0.006, turn=face)
        s.slab("lid", (0.3, 0.3, 0.04), "steel", radius=0.04, bevel=0.012, turn=face, at=(0, -0.02, 0))
        s.slab("mark", (0.05, 0.05, 0.006), "gold", radius=0.01, bevel=0.002, turn=face, at=(-0.17, -0.032, -0.17))
    with s.part("cooler", at=(-0.48, 0.22, 1.86)):
        for i in range(9):
            s.box("fin", (0.6, 0.24, 0.022), "steel", bevel=0.006, at=(0, 0, -0.28 + i * 0.07))
        for x in (-0.16, 0.16):
            s.rod("pipe", 0.026, 0.66, "brass", at=(x, 0.06, -0.33))
        subjects.fan(s, "cooler-fan", 0.29, (0, -0.17, 0), face, hub="clay", blade="ceramic")
    with s.part("ram", at=(0.29, 0.3, 1.86)):
        for i in range(2):
            s.box("stick", (0.05, 0.26, 0.78), ("clay", "leaf")[i], bevel=0.012, at=(-0.05 + i * 0.2, 0, 0))
            for k in range(4):
                s.box("chip", (0.062, 0.12, 0.13), "ink", bevel=0.006, at=(-0.05 + i * 0.2, 0, -0.27 + k * 0.18))
    with s.part("gpu", at=(-0.3, 0.12, 1.12)):
        s.slab("shroud", (1.6, 0.66, 0.2), "ink", radius=0.08, bevel=0.03)
        s.slab("plate", (1.6, 0.6, 0.03), "leaf-deep", radius=0.04, bevel=0.01, at=(0, 0, 0.215))
        for x in (-0.42, 0.42):
            s.slab("line", (0.5, 0.02, 0.05), "accent", radius=0.01, bevel=0.005, at=(x, -0.335, 0.08))
        for n, x in enumerate((-0.4, 0.4)):
            subjects.fan(s, f"gpu-fan{n + 1}", 0.26, (x, 0, -0.03), (math.pi, 0, 0), hub="clay", blade="stone")
    with s.part("psu", at=(-0.72, 0, 0.44)):
        s.box("box", (0.98, 0.86, 0.56), "ink", bevel=0.04)
        subjects.fan(s, "psu-fan", 0.21, (0, -0.44, 0), face, hub="ink", blade="steel")
    with s.part("storage", at=(0.62, -0.05, 0.3)):
        s.slab("drive", (0.8, 0.66, 0.16), "steel", radius=0.05, bevel=0.02)
        s.slab("label", (0.52, 0.4, 0.012), "paper", radius=0.03, bevel=0.003, at=(0.04, 0, 0.16))
    with s.part("cables"):
        s.tube("main", [(-0.4, -0.2, 0.66), (0.1, -0.15, 0.8), (0.52, 0.2, 0.98), (0.62, 0.34, 1.4), (0.5, 0.4, 1.7)], 0.04, "clay")
        s.tube("lead", [(-0.9, -0.1, 0.7), (-1.12, 0.2, 1.1), (-1.14, 0.36, 1.9), (-0.92, 0.4, 2.26)], 0.03, "accent")
        s.tube("data", [(1.02, -0.05, 0.4), (1.1, 0.2, 0.62), (0.86, 0.38, 0.9), (0.5, 0.42, 1.0)], 0.022, "leaf")


def processor(s):
    """The processor in layers, each block of the die apart, so that the one at work can light up."""
    subjects.chip_layers(s)
    with s.part("lid", at=(0, 0, 0.52)):
        s.slab("cap", (1.66, 1.66, 0.16), "steel", radius=0.2, bevel=0.06)
        s.leaf("mark", 0.5, 0.28, "ink-soft", at=(0, -0.22, 0.17), turn=(0, 0, 1.0), bend=0.02, fold=0.02)
        s.leaf("mark2", 0.42, 0.24, "ink-soft", at=(0, -0.22, 0.17), turn=(0, 0, 2.2), bend=0.02, fold=0.02)


def network(s):
    """A switch and a computer, small enough to stand many on one table."""
    with s.part("switch"):
        s.slab("case", (1.5, 0.92, 0.3), "deep", radius=0.08, bevel=0.03, at=(0, 0, 0.05))
        s.slab("face", (1.4, 0.03, 0.22), "ink", radius=0.015, bevel=0.008, at=(0, -0.46, 0.09))
        for i in range(6):
            x = -0.55 + i * 0.22
            s.box("port", (0.15, 0.03, 0.12), "steel", bevel=0.01, at=(x, -0.475, 0.18))
            s.box("hole", (0.11, 0.035, 0.08), "ink", bevel=0.006, at=(x, -0.478, 0.178))
        for i in range(5):
            s.slab("vent", (0.05, 0.4, 0.008), "ink", radius=0.02, bevel=0.003, at=(-0.24 + i * 0.12, 0.1, 0.35))
    with s.part("host"):
        s.slab("stand", (0.42, 0.28, 0.04), "wood", radius=0.08, bevel=0.012)
        s.box("neck", (0.07, 0.05, 0.22), "steel", bevel=0.01, at=(0, 0.03, 0.14))
        s.box("screen", (0.86, 0.06, 0.56), "ceramic", bevel=0.03, at=(0, 0, 0.52))
        s.box("glass", (0.76, 0.01, 0.46), "ink", bevel=0.004, at=(0, -0.032, 0.52))


def room(s):
    """The memory palace, the same room as its picture."""
    with s.part("room"):
        palace.build(s)


LIVE = {"glasshouse": glasshouse, "computer": computer, "processor": processor, "network": network, "palace": room}
