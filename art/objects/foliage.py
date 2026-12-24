"""Behind the glass styles: a close look into leaves, with light through them. A picture of its own, without an object."""

import math
import random

VIEW = {"eye": (0, -5.2, 0.4), "look": (0, 0, 0), "lens": 46.0}
SHAPE = (1.6, 1.0)


def build(s):
    import bpy

    rng = random.Random(5)
    s.material("deepest", s.colours["feature-deep"], rough=0.9)
    s.box("back", (16, 0.1, 10), "deepest", bevel=0.0, at=(0, 3.4, 0))
    stuffs = ("leaf-deep", "leaf-deep", "leaf", "deep", "leaf-deep")
    for i in range(74):
        depth = rng.random()
        x, z, y = rng.uniform(-4.4, 4.4), rng.uniform(-2.8, 2.8), 2.7 - depth * 3.4
        size = rng.uniform(1.2, 2.3) * (0.75 + 0.5 * (1 - depth))
        s.leaf(f"leaf{i}", size, size * rng.uniform(0.36, 0.52), stuffs[i % 5], at=(x, y, z), turn=(rng.uniform(-0.7, 0.9) + math.pi / 2, rng.uniform(-0.6, 0.6), rng.uniform(0, math.tau)), bend=rng.uniform(0.2, 0.7), fold=0.24)
    for i in range(5):
        s.ball(f"bloom{i}", rng.uniform(0.05, 0.11), "bloom", at=(rng.uniform(-3, 3), rng.uniform(-0.6, 0.4), rng.uniform(-1.6, 1.6)))
    camera = bpy.context.scene.camera.data
    camera.dof.use_dof, camera.dof.focus_distance, camera.dof.aperture_fstop = True, 5.0, 0.35
    s.area("sun", (-5, -3.5, 5.5), (0, 0.5, 0), (1.2, 1.2), 900, (1.0, 0.93, 0.8))
