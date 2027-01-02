"""What the six worlds of the second term share: flat shapes with a soft edge, a thing that is laid again and again, and places that are told in the points of a screen."""

import math
import random

import bmesh  # noqa: F401  (the worlds take it from here)
import bpy
from clay import *  # noqa: F403
from clay import _stuff  # noqa: F401
from mathutils import Euler, Vector

GOLD = "#FFC53A"
STAND = (104, 150)  # the picture of a station is 208 by 216 points, and the middle of its stand is here
GOAL = (110, 150)  # the end of the road: 220 by 196


def outline_mesh(outline, h, edge):
    line = bpy.data.curves.new("plate", "CURVE")
    line.dimensions, line.fill_mode, line.extrude, line.bevel_depth, line.bevel_resolution, line.offset = "2D", "BOTH", max(h / 2 - edge, 0.001), edge, 4, -edge
    s = line.splines.new("POLY")
    s.points.add(len(outline) - 1)
    s.use_cyclic_u = True
    for q, (x, y) in zip(s.points, outline, strict=True):
        q.co = (x, y, 0, 1)
    o = bpy.data.objects.new("plate", line)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    shape = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    shape.materials.clear()
    return shape


def plate(outline, h, edge, stuff, at=(0, 0, 0), turn=(0, 0, 0), on=None, size=(1, 1, 1)):
    shape = outline_mesh(outline, h, edge)
    o = put(shape, stuff, at, turn, size, on)
    shape.set_sharp_from_angle(angle=math.radians(40))
    return o


def rim(outline, r, stuff, at=(0, 0, 0), on=None, turn=(0, 0, 0)):
    """A round line that closes on itself: the light round a stand."""
    line = bpy.data.curves.new("rim", "CURVE")
    line.dimensions, line.bevel_depth, line.bevel_resolution = "3D", r, 6
    s = line.splines.new("POLY")
    s.points.add(len(outline) - 1)
    s.use_cyclic_u = True
    for q, (x, y) in zip(s.points, outline, strict=True):
        q.co = (x, y, 0, 1)
    return put(line, stuff, at, turn, on=on, smooth=False)


def again(o, at, stuff=None, turn=None, size=None, on=None):
    shape = o.data.copy()
    if stuff:
        shape.materials.clear()
        shape.materials.append(stuff)
    n = bpy.data.objects.new("again", shape)
    bpy.context.collection.objects.link(n)
    n.location, n.rotation_euler, n.scale, n.parent = at, turn or o.rotation_euler, size or o.scale, on
    return n


def poly(n, r, start=0.0):
    return [(r * math.cos(start + 2 * math.pi * i / n), r * math.sin(start + 2 * math.pi * i / n)) for i in range(n)]


def soft_rect(w, d, r, n=6):
    pts = []
    for cx, cy, a in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return pts


def plain(colour, rough=0.9, z=0.0, stuff=None):
    bpy.ops.mesh.primitive_plane_add(size=120)
    o = bpy.context.object
    o.location.z = z
    o.data.materials.append(stuff or clay(colour, rough, 0))
    return o


def seen(camera, points):
    """Where points of the scene stand on the screen."""
    return [(camera.w / 2 + p.x * camera.UNIT, camera.h / 2 - (p.y * math.sin(camera.up) + p.z * math.cos(camera.up)) * camera.UNIT) for p in points]


def moved(outline, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
    """A flat outline where it lies in the scene."""
    how = Euler(turn).to_matrix()
    return [(how @ Vector((x, y, 0)) + Vector(at)) * size for x, y in outline]


def scattered(w, h, many, seed, keep=lambda x, y: True):
    """Places on the whole picture, the same ones every time."""
    dice = random.Random(seed)
    for _ in range(many):
        x, y = dice.uniform(0, w), dice.uniform(0, h)
        if keep(x, y):
            yield x, y, dice


def day(w, h, k, above, below, strength, sunny, warm, sun_colour="#FFF2DC", warm_colour="#FFD0A0", up=46, round_=42, soft=12):
    """An empty place with its air, its sun and a warm window."""
    clean()
    camera = Camera(w, h, k)
    air(above, below, strength)
    sun(up, round_, sunny, sun_colour, soft)
    window((-9, -6, 9), (0, 0, 0), 8, warm, warm_colour)
    return camera


def shadow_only(colour):
    """A ground that is not seen, only the shadow on it."""
    plain(colour).is_shadow_catcher = True
