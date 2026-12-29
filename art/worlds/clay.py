"""What the worlds are made of: soft clay and things that shine, a few round shapes, the lights, and a camera that is told its places in the points of a screen."""

import math

import bpy  # first: it brings the two below with it
import bmesh
from mathutils import Vector

_stuffs = {}


def rgb(colour):
    channels = [int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels), 1)


def clean():
    """An empty scene, a film without a ground of its own, and colours that come out as they were given."""
    _stuffs.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine, s.cycles.device = "CYCLES", "CPU"
    s.cycles.use_denoising, s.cycles.denoiser = True, "OPENIMAGEDENOISE"
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.glossy_bounces, s.cycles.transmission_bounces = 6, 3, 3, 4
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.view_settings.view_transform, s.view_settings.look = "Khronos PBR Neutral", "None"
    s.render.film_transparent, s.render.image_settings.file_format, s.render.image_settings.color_mode = True, "PNG", "RGBA"
    s.world = bpy.data.worlds.new("world")
    return s


def air(above, below, strength):
    """The light that comes from everywhere: one colour from above, another from below."""
    bpy.context.scene.world.use_nodes = True
    tree = bpy.context.scene.world.node_tree
    tree.nodes.clear()
    out, ground = tree.nodes.new("ShaderNodeOutputWorld"), tree.nodes.new("ShaderNodeBackground")
    where, split, span = (tree.nodes.new("ShaderNode" + n) for n in ("TexCoord", "SeparateXYZ", "MapRange"))
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ground.inputs[1].default_value, span.inputs[1].default_value = strength, -1
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = rgb(below), rgb(above)
    for a, b in (
        (where.outputs["Generated"], split.inputs[0]),
        (split.outputs[2], span.inputs[0]),
        (span.outputs[0], ramp.inputs[0]),
        (ramp.outputs[0], ground.inputs[0]),
        (ground.outputs[0], out.inputs[0]),
    ):
        tree.links.new(a, b)


def _bumps(tree, skin):
    """The marks of fingers on clay: wide waves, small grain, and a whorl here and there."""

    def sums(kind, a, b):
        n = tree.nodes.new("ShaderNodeMath")
        n.operation = kind
        for i, v in enumerate((a, b)):
            if hasattr(v, "default_value"):
                tree.links.new(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[0]

    wide, fine, whorl = tree.nodes.new("ShaderNodeTexNoise"), tree.nodes.new("ShaderNodeTexNoise"), tree.nodes.new("ShaderNodeTexWave")
    wide.inputs["Scale"].default_value, wide.inputs["Detail"].default_value = 2.4, 2
    fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 14, 3
    whorl.wave_type = "RINGS"
    for name, value in (("Scale", 5), ("Distortion", 6), ("Detail", 1), ("Detail Scale", 0.6)):
        whorl.inputs[name].default_value = value
    place = tree.nodes.new("ShaderNodeNewGeometry")
    for n in (wide, fine, whorl):
        tree.links.new(place.outputs["Position"], n.inputs["Vector"])
    here = sums("GREATER_THAN", wide.outputs[0], 0.56)
    marks = sums("MULTIPLY", sums("MULTIPLY", whorl.outputs[1], here), 0.035)
    height = sums("ADD", sums("MULTIPLY", wide.outputs[0], 1.0), sums("ADD", sums("MULTIPLY", fine.outputs[0], 0.22), marks))
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.55, 0.12
    tree.links.new(height, bump.inputs["Height"])
    tree.links.new(bump.outputs[0], skin["Normal"])


def _stuff(key, make):
    if key not in _stuffs:
        _stuffs[key] = m = bpy.data.materials.new(str(key))
        m.use_nodes = True
        make(m.node_tree, m.node_tree.nodes["Principled BSDF"].inputs)
    return _stuffs[key]


def clay(colour, rough=0.72, soft=0.12, gleam=0.35):
    def make(tree, skin):
        skin["Base Color"].default_value, skin["Roughness"].default_value = rgb(colour), rough
        skin["Subsurface Weight"].default_value, skin["Subsurface Scale"].default_value = soft, 0.25
        skin["Subsurface Radius"].default_value, skin["Specular IOR Level"].default_value = (0.35, 0.2, 0.15), gleam
        _bumps(tree, skin)

    return _stuff(("clay", colour, rough, soft, gleam), make)


def shine(colour, light=0, rough=0.4, coat=0.2, soft=0.22):
    """Smooth, and lit from inside when it is given a light."""

    def make(_tree, skin):
        skin["Base Color"].default_value, skin["Roughness"].default_value = rgb(colour), rough
        skin["Subsurface Weight"].default_value, skin["Subsurface Scale"].default_value = soft, 0.25
        skin["Subsurface Radius"].default_value = (0.35, 0.2, 0.15)
        skin["Coat Weight"].default_value, skin["Coat Roughness"].default_value = coat, 0.12
        if light:
            skin["Emission Color"].default_value, skin["Emission Strength"].default_value = rgb(colour), light

    return _stuff(("shine", colour, light, rough, coat, soft), make)


def lamp(edge, core, light):
    """The cap of a mushroom: brighter where it faces us than at its rim."""

    def make(tree, skin):
        shine_inputs = {"Roughness": 0.45, "Subsurface Weight": 0.3, "Subsurface Scale": 0.25, "Coat Weight": 0.15, "Coat Roughness": 0.12}
        for name, value in shine_inputs.items():
            skin[name].default_value = value
        skin["Subsurface Radius"].default_value, skin["Emission Strength"].default_value = (0.35, 0.2, 0.15), light
        facing, ramp = tree.nodes.new("ShaderNodeLayerWeight"), tree.nodes.new("ShaderNodeValToRGB")
        facing.inputs[0].default_value = 0.42
        ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = rgb(core), rgb(edge)
        tree.links.new(facing.outputs["Facing"], ramp.inputs[0])
        tree.links.new(ramp.outputs[0], skin["Base Color"])
        tree.links.new(ramp.outputs[0], skin["Emission Color"])

    return _stuff(("lamp", edge, core, light), make)


def put(shape, stuff, at=(0, 0, 0), turn=(0, 0, 0), size=(1, 1, 1), on=None, smooth=True):
    o = bpy.data.objects.new("part", shape)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale, o.parent = at, turn, size, on
    shape.materials.append(stuff)
    if smooth and hasattr(shape, "polygons"):
        shape.polygons.foreach_set("use_smooth", [True] * len(shape.polygons))
    return o


def group(at=(0, 0, 0), turn=(0, 0, 0), size=1, on=None):
    e = bpy.data.objects.new("group", None)
    bpy.context.collection.objects.link(e)
    e.location, e.rotation_euler, e.scale, e.parent = at, turn, (size,) * 3, on
    return e


def ball(r, stuff, at=(0, 0, 0), size=(1, 1, 1), on=None):
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=48, v_segments=28, radius=r)
    shape = bpy.data.meshes.new("ball")
    b.to_mesh(shape)
    b.free()
    return put(shape, stuff, at, size=size, on=on)


def block(w, d, h, r, stuff, at=(0, 0, 0), on=None):
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts)
    bmesh.ops.bevel(b, geom=list(b.edges), offset=min(r, min(w, d, h) * 0.499), offset_type="OFFSET", segments=8, profile=0.5, affect="EDGES")
    shape = bpy.data.meshes.new("block")
    b.to_mesh(shape)
    b.free()
    return put(shape, stuff, at, on=on)


def turned(line, stuff, at=(0, 0, 0), turn=(0, 0, 0), on=None, steps=72):
    """A shape from the lathe: the line of its side, turned all the way round."""
    points = [(max(r, 1e-4) * math.cos(2 * math.pi * i / steps), max(r, 1e-4) * math.sin(2 * math.pi * i / steps), z) for r, z in line for i in range(steps)]
    faces = [(j * steps + i, j * steps + (i + 1) % steps, (j + 1) * steps + (i + 1) % steps, (j + 1) * steps + i) for j in range(len(line) - 1) for i in range(steps)]
    shape = bpy.data.meshes.new("turned")
    shape.from_pydata(points, [], faces)
    shape.update()
    return put(shape, stuff, at, turn, on=on)


def disc(r, h, edge, stuff, at=(0, 0, 0), on=None):
    edge = min(edge, h * 0.499)
    low = [(r - edge + edge * math.cos(a), -h / 2 + edge + edge * math.sin(a)) for a in (-math.pi / 2 + i * math.pi / 16 for i in range(9))]
    high = [(r - edge + edge * math.cos(a), h / 2 - edge + edge * math.sin(a)) for a in (i * math.pi / 16 for i in range(9))]
    return turned([(0, -h / 2), *low, *high, *(((r - edge) * (1 - i / 8), h / 2) for i in range(1, 8)), (0, h / 2)], stuff, at, on=on)


def ring(R, r, stuff, at=(0, 0, 0), on=None):
    return turned([(R + r * math.cos(t), r * math.sin(t)) for t in (2 * math.pi * j / 14 for j in range(15))], stuff, at, on=on)


def reed(points, r, stuff, on=None, thin=None, steps=16):
    """A round line through the points, thinner where `thin` says so, closed with a ball at each end."""
    line = bpy.data.curves.new("reed", "CURVE")
    line.dimensions, line.bevel_depth, line.bevel_resolution, line.resolution_u, line.use_fill_caps = "3D", r, 8, steps, True
    s = line.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for i, (b, p) in enumerate(zip(s.bezier_points, points, strict=True)):
        b.co, b.handle_left_type, b.handle_right_type = p, "AUTO", "AUTO"
        if thin:
            b.radius = thin[i]
    put(line, stuff, on=on, smooth=False)
    for i in (0, -1):
        ball(r * (thin[i] if thin else 1), stuff, points[i], on=on)


def slab(outline, h, edge, stuff, at):
    """A flat shape with a round edge."""
    line = bpy.data.curves.new("slab", "CURVE")
    line.dimensions, line.fill_mode, line.extrude, line.bevel_depth, line.bevel_resolution, line.offset = "2D", "BOTH", max(h / 2 - edge, 0.001), edge, 6, -edge
    s = line.splines.new("POLY")
    s.points.add(len(outline) - 1)
    s.use_cyclic_u = True
    for q, (x, y) in zip(s.points, outline, strict=True):
        q.co = (x, y, 0, 1)
    o = bpy.data.objects.new("slab", line)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    shape = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    shape.materials.clear()
    put(shape, stuff, at)
    shape.set_sharp_from_angle(angle=math.radians(40))


def _light(kind, colour, energy):
    data = bpy.data.lights.new(kind, kind)
    data.energy, data.color = energy, rgb(colour)[:3]
    o = bpy.data.objects.new(kind, data)
    bpy.context.collection.objects.link(o)
    return data, o


def sun(up, round_, energy, colour, soft):
    data, o = _light("SUN", colour, energy)
    data.angle, o.rotation_euler = math.radians(soft), (math.radians(90 - up), 0, math.radians(round_))


def bulb(at, colour, energy, size=0.5):
    data, o = _light("POINT", colour, energy)
    data.shadow_soft_size, o.location = size, at


def window(at, to, size, energy, colour):
    data, o = _light("AREA", colour, energy)
    data.shape, data.size, o.location = "DISK", size, at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()


class Camera:
    """Looks down at 40 degrees without perspective, so a point of the screen is always the same length on the ground."""

    UNIT = 50  # points of the screen to a unit of the scene

    def __init__(self, w, h, k, up=40):
        self.w, self.h, self.up = w, h, math.radians(up)
        data = bpy.data.cameras.new("camera")
        data.type, data.sensor_fit, data.ortho_scale, data.clip_end = "ORTHO", "HORIZONTAL", w / self.UNIT, 500
        o = bpy.data.objects.new("camera", data)
        bpy.context.collection.objects.link(o)
        o.location, o.rotation_euler = (0, -60 * math.cos(self.up), 60 * math.sin(self.up)), (math.pi / 2 - self.up, 0, 0)
        s = bpy.context.scene
        s.camera, s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = o, round(w * k), round(h * k), 100

    def at(self, x, y, z=0):
        """The place on the ground that stands at this point of the screen."""
        return Vector(((x - self.w / 2) / self.UNIT, ((self.h / 2 - y) / self.UNIT - z * math.cos(self.up)) / math.sin(self.up), z))


def take(path, samples):
    s = bpy.context.scene
    s.cycles.samples, s.render.filepath = samples, str(path)
    bpy.ops.render.render(write_still=True)
