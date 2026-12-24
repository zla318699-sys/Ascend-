"""What Home shows before anything was learned: a sprout under glass. It stands for a beginning and for nothing measured."""

import math


def cloche(s, radius=1.13, foot=0.33, wall=1.5, crown=1.0):
    dome = [(radius, foot), (radius, wall)] + [(radius * math.cos(a), wall + crown * math.sin(a)) for a in (math.pi / 2 * i / 22 for i in range(1, 23))]
    dome[-1] = (0.0, wall + crown)
    s.lathe("cloche", dome, "glass", thick=0.028)
    top = wall + crown
    s.lathe("knob", [(0, top - 0.02), (0.07, top), (0.05, top + 0.06), (0.11, top + 0.13), (0.12, top + 0.19), (0.08, top + 0.26), (0, top + 0.28)], "brass")


def stand(s):
    s.lathe("base", [(0, 0), (1.42, 0), (1.5, 0.05), (1.5, 0.2), (1.42, 0.27), (0, 0.27)], "wood")
    s.lathe("ring", [(1.2, 0.27), (1.26, 0.27), (1.28, 0.31), (1.26, 0.35), (1.17, 0.35), (1.15, 0.31), (1.2, 0.27)], "brass")


def pot(s, at=(0, 0, 0), size=1.0, stuff="clay"):
    p = [(0, 0.30), (0.46, 0.30), (0.5, 0.33), (0.62, 0.88), (0.68, 0.90), (0.7, 0.95), (0.7, 1.04), (0.67, 1.07), (0.6, 1.07), (0.585, 1.0), (0.56, 0.95)]
    s.lathe("pot", [(r * size, (z - 0.3) * size) for r, z in p], stuff, at=at)
    s.lathe("soil", [(0, 0.71 * size), (0.3 * size, 0.72 * size), (0.575 * size, 0.67 * size)], "soil", at=at)


def build(s):
    stand(s)
    pot(s, at=(0, 0, 0.29))
    s.tube("stem", [(0, 0, 0.95), (0.03, 0.0, 1.2), (-0.04, 0.01, 1.45), (0.02, 0, 1.68)], 0.028, "stem")
    s.leaf("one", 0.62, 0.36, "leaf", at=(0.03, -0.01, 1.66), turn=(0.5, -0.62, 0.12), bend=0.45, fold=0.22)
    s.leaf("two", 0.56, 0.33, "leaf-deep", at=(0.01, -0.01, 1.66), turn=(-0.45, -0.72, math.pi - 0.2), bend=0.42, fold=0.22)
    s.leaf("new", 0.3, 0.13, "leaf", at=(0.02, 0, 1.67), turn=(0.2, -1.2, 0.9), bend=0.2, fold=0.6)
    s.leaf("newer", 0.24, 0.11, "leaf", at=(0.02, 0, 1.67), turn=(0.2, -1.3, 3.6), bend=0.2, fold=0.6)
    cloche(s)
