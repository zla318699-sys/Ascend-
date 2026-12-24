"""The photo studio: one light, one camera and one set of materials for every object of ASCEND.

Everything here is modelled by these scripts. The colours come from ADE (packages/ade/tokens.json), so an object
stands in all six rooms. Run with Blender as a library (bpy), see README.md.
"""

from __future__ import annotations

import json
import math
from contextlib import contextmanager
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
TOKENS = json.loads((ROOT / "packages/ade/tokens.json").read_text("utf-8"))
ROOMS = {t["id"]: t for t in TOKENS["themes"]}


def linear(code: str) -> tuple[float, float, float, float]:
    code = code.lstrip("#")
    parts = [int(code[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*(p / 12.92 if p <= 0.04045 else ((p + 0.055) / 1.055) ** 2.4 for p in parts), 1.0)


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


class Studio:
    """An empty scene with a soft key from the upper left, as in a glasshouse in the morning."""

    def __init__(self, room: str, *, size=(960, 960), samples=64, lens=70.0, eye=(0, -9.0, 3.1), look=(0, 0, 1.05), ortho: float | None = None):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = scene = bpy.context.scene
        self.room = ROOMS[room]
        self.colours = {k: linear(v) for k, v in self.room["modes"]["light"]["color"].items() if isinstance(v, str) and v.startswith("#")}
        self.materials: dict[str, bpy.types.Material] = {}
        self.parent: bpy.types.Object | None = None
        render = scene.render
        render.engine = "CYCLES"
        render.resolution_x, render.resolution_y = size
        render.film_transparent = False
        render.image_settings.file_format = "PNG"
        render.image_settings.color_mode = "RGBA"
        render.dither_intensity = 0
        cycles = scene.cycles
        cycles.device, cycles.samples, cycles.use_denoising = "CPU", samples, True
        cycles.max_bounces, cycles.transmission_bounces, cycles.transparent_max_bounces = 8, 8, 12
        cycles.caustics_reflective = cycles.caustics_refractive = False
        cycles.sample_clamp_indirect = 6
        scene.view_settings.view_transform = "Khronos PBR Neutral"
        self._world()
        self._lights()
        camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
        camera.data.lens = lens
        if ortho:
            camera.data.type, camera.data.ortho_scale = "ORTHO", ortho
        camera.location = eye
        camera.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(camera)
        scene.camera = camera

    # Light -------------------------------------------------------------------------------------------------------
    def _world(self):
        world = bpy.data.worlds.new("daylight")
        self.scene.world = world
        world.use_nodes = True
        tree = world.node_tree
        tree.nodes.clear()
        out, back = tree.nodes.new("ShaderNodeOutputWorld"), tree.nodes.new("ShaderNodeBackground")
        ramp, grad = tree.nodes.new("ShaderNodeValToRGB"), tree.nodes.new("ShaderNodeSeparateXYZ")
        where = tree.nodes.new("ShaderNodeNewGeometry")
        # Bright sky, darker ground: enough for soft reflections without a photograph.
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.36, (0.30, 0.29, 0.27, 1)
        ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.78, (1.0, 0.985, 0.95, 1)
        half = tree.nodes.new("ShaderNodeMapRange")
        half.inputs["From Min"].default_value, half.inputs["From Max"].default_value = 1, -1
        tree.links.new(where.outputs["Incoming"], grad.inputs[0])
        tree.links.new(grad.outputs["Z"], half.inputs["Value"])
        tree.links.new(half.outputs["Result"], ramp.inputs["Fac"])
        tree.links.new(ramp.outputs["Color"], back.inputs["Color"])
        back.inputs["Strength"].default_value = 0.62
        # What the camera sees behind the object, and through its glass, is a plain colour. Two shots, one on white
        # and one on black, then give a clean edge and a clean transparency. See shoot().
        plain, path, either = tree.nodes.new("ShaderNodeBackground"), tree.nodes.new("ShaderNodeLightPath"), tree.nodes.new("ShaderNodeMath")
        choose = tree.nodes.new("ShaderNodeMixShader")
        either.operation = "MAXIMUM"
        tree.links.new(path.outputs["Is Camera Ray"], either.inputs[0])
        tree.links.new(path.outputs["Is Transmission Ray"], either.inputs[1])
        tree.links.new(either.outputs[0], choose.inputs["Fac"])
        tree.links.new(back.outputs["Background"], choose.inputs[1])
        tree.links.new(plain.outputs["Background"], choose.inputs[2])
        tree.links.new(choose.outputs[0], out.inputs["Surface"])
        self.backdrop = plain

    def area(self, name, at, to, size, power, colour=(1, 1, 1)):
        light = bpy.data.lights.new(name, "AREA")
        light.shape, light.size, light.size_y = "RECTANGLE", size[0], size[1]
        light.energy, light.color = power, colour
        obj = bpy.data.objects.new(name, light)
        obj.location = at
        obj.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        self.scene.collection.objects.link(obj)
        return obj

    def _lights(self):
        self.area("key", (-4.6, -4.2, 6.2), (0, 0, 0.8), (3.0, 3.0), 700, (1.0, 0.95, 0.86))
        self.area("fill", (5.5, -5.5, 2.4), (0, 0, 1.0), (5.0, 5.0), 120, (0.92, 0.96, 1.0))
        self.area("rim", (3.0, 5.0, 4.6), (0, 0, 1.2), (3.0, 1.6), 380, (1.0, 0.97, 0.92))

    # Materials ---------------------------------------------------------------------------------------------------
    def material(self, name: str, colour, *, rough=0.5, metal=0.0, coat=0.0, sheen=0.0, glass=0.0, ior=1.45, emit=0.0, subsurface=0.0, bump=0.0, bump_scale=60.0) -> bpy.types.Material:
        if name in self.materials:
            return self.materials[name]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        tree = m.node_tree
        b = tree.nodes["Principled BSDF"]
        colour = self.colours[colour] if isinstance(colour, str) else colour
        b.inputs["Base Color"].default_value = colour
        b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = rough, metal
        b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = coat, 0.12
        b.inputs["Sheen Weight"].default_value, b.inputs["Transmission Weight"].default_value = sheen, glass
        b.inputs["IOR"].default_value = ior
        b.inputs["Subsurface Weight"].default_value = subsurface
        if subsurface:
            b.inputs["Subsurface Radius"].default_value = (0.06, 0.08, 0.03)
        if emit:
            b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = colour, emit
        if bump:
            noise, node = tree.nodes.new("ShaderNodeTexNoise"), tree.nodes.new("ShaderNodeBump")
            noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = bump_scale, 6
            node.inputs["Strength"].default_value, node.inputs["Distance"].default_value = bump, 0.02
            tree.links.new(noise.outputs[0], node.inputs["Height"])
            tree.links.new(node.outputs["Normal"], b.inputs["Normal"])
        self.materials[name] = m
        return m

    def grain(self, name, light, dark, rings=9.0):
        """Growth rings around the object's own Z axis. They wander a little, as rings do."""
        m = self.material(name, light, rough=0.55, coat=0.12)
        t = m.node_tree
        at, noise, warp = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeTexNoise"), t.nodes.new("ShaderNodeMix")
        wave, ramp = t.nodes.new("ShaderNodeTexWave"), t.nodes.new("ShaderNodeValToRGB")
        noise.inputs["Scale"].default_value = 1.7
        warp.data_type, warp.inputs["Factor"].default_value = "VECTOR", 0.17
        wave.wave_type, wave.rings_direction, wave.wave_profile = "RINGS", "Z", "SAW"
        wave.inputs["Scale"].default_value, wave.inputs["Distortion"].default_value = rings / 6.2, 0.6
        wave.inputs["Detail"].default_value, wave.inputs["Detail Scale"].default_value = 3.0, 2.5
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.0, light
        ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 1.0, dark
        ramp.color_ramp.elements.new(0.62).color = mix(light, dark, 0.32)
        t.links.new(at.outputs["Object"], noise.inputs["Vector"])
        t.links.new(at.outputs["Object"], warp.inputs[4])
        t.links.new(noise.outputs["Color"], warp.inputs[5])
        t.links.new(warp.outputs[1], wave.inputs["Vector"])
        t.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
        t.links.new(ramp.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
        return m

    def standard(self):
        """The room's own stuffs. Objects name a stuff and not a colour."""
        c, s = self.colours, self.room["material"]
        self.material("brass", mix(c["feature-action"], (1, 0.86, 0.62, 1), 0.12), rough=0.24, metal=0.85, coat=0.2)
        self.material("clay", "feature-action", rough=max(0.42, s["roughness"]), coat=s["clearcoat"] * 0.6, bump=0.12, bump_scale=90)
        self.material("deep", "feature", rough=0.45, coat=0.25)
        self.material("paper", mix(c["surface"], (1, 1, 1, 1), 0.35), rough=0.8)
        self.material("ceramic", mix(c["surface"], (1, 1, 1, 1), 0.2), rough=0.32, coat=0.55)
        self.material("stone", mix(c["bg"], c["secondary"], 0.22), rough=0.85, bump=0.25, bump_scale=40)
        self.material("ink", mix(c["text"], (0, 0, 0, 1), 0.25), rough=0.42, coat=0.15)
        self.material("ink-soft", mix(c["surface"], c["text"], 0.62), rough=0.8)
        self.material("pale", mix((0.62, 0.42, 0.22, 1), c["surface"], 0.45), rough=0.6, coat=0.1)
        self.material("wood-light", mix((0.42, 0.25, 0.12, 1), c["surface"], 0.3), rough=0.55, coat=0.15)
        self.material("wall", mix(c["bg"], c["surface"], 0.4), rough=0.9)
        self.material("wall-deep", mix(c["bg"], c["secondary"], 0.38), rough=0.9)
        self.material("sky", mix((0.55, 0.78, 0.95, 1), c["surface"], 0.35), rough=0.2, emit=0.55)
        self.material("ringline", mix((0.30, 0.16, 0.07, 1), c["feature-action"], 0.35), rough=0.6, coat=0.1)
        self.material("bark", (0.055, 0.032, 0.018, 1), rough=0.95, bump=1.0, bump_scale=9)
        self.material("accent", "accent", rough=0.5, coat=0.15)
        self.material("primary", "primary", rough=0.45, coat=0.2)
        self.material("leaf", "plant-leaf", rough=0.46, subsurface=0.08, coat=0.2)
        self.material("leaf-deep", "plant-leaf-deep", rough=0.44, subsurface=0.06, coat=0.22)
        self.material("stem", "plant-stem", rough=0.6)
        self.material("bloom", "plant-bloom", rough=0.55, subsurface=0.25)
        self.material("soil", (0.035, 0.022, 0.014, 1), rough=1, bump=1.0, bump_scale=28)
        self.material("wood", mix((0.20, 0.10, 0.045, 1), c["primary"], 0.18), rough=0.5, coat=0.2, bump=0.08, bump_scale=14)
        self.material("steel", (0.62, 0.63, 0.64, 1), rough=0.3, metal=0.95)
        self.material("glass", (1, 1, 1, 1), rough=0.015, glass=1.0, ior=1.18)
        self.material("light", mix(c["accent"], (1, 0.9, 0.6, 1), 0.4), emit=3.2)
        self.material("go", (0.10, 0.75, 0.30, 1), emit=2.4)
        self.material("wire", mix(c["secondary"], (0, 0, 0, 1), 0.2), rough=0.55, sheen=0.2)
        self.material("gold", (0.93, 0.66, 0.26, 1), rough=0.25, metal=1.0)
        return self

    # Shapes ------------------------------------------------------------------------------------------------------
    @contextmanager
    def part(self, name, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
        """Everything made inside moves together. The live scenes find the part by this name."""
        holder = bpy.data.objects.new(name, None)
        holder.location, holder.rotation_euler, holder.scale = at, turn, (size, size, size)
        self._place(holder)
        before, self.parent = self.parent, holder
        yield holder
        self.parent = before

    def _place(self, obj):
        self.scene.collection.objects.link(obj)
        obj.parent = self.parent

    def add(self, name: str, mesh: bpy.types.Mesh, stuff: str | None = None, *, at=(0, 0, 0), turn=(0, 0, 0), smooth=True, bevel=0.0, thick=0.0, subdivide=0):
        obj = bpy.data.objects.new(name, mesh)
        obj.location, obj.rotation_euler = at, turn
        self._place(obj)
        if stuff:
            mesh.materials.append(self.materials[stuff])
        if smooth:
            mesh.shade_smooth()
        if stuff == "glass":
            obj.visible_shadow = False  # Light passes; the glass is seen by what it reflects.
        if thick:
            mod = obj.modifiers.new("thick", "SOLIDIFY")
            mod.thickness, mod.offset = thick, 0
        if subdivide:
            mod = obj.modifiers.new("smooth", "SUBSURF")
            mod.levels = mod.render_levels = subdivide
        if bevel:
            mod = obj.modifiers.new("bevel", "BEVEL")
            mod.width, mod.segments, mod.limit_method, mod.harden_normals = bevel, 4, "ANGLE", True
        return obj

    def lathe(self, name, profile, stuff, *, steps=96, closed=True, **kw):
        """Turns a list of (radius, height) around the axis."""
        n, verts, faces = len(profile), [], []
        for i in range(steps):
            a = 2 * math.pi * i / steps
            verts += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
        for i in range(steps):
            j = (i + 1) % steps
            faces += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.validate()
        return self.add(name, mesh, stuff, **kw)

    def box(self, name, size, stuff, *, bevel=0.04, **kw):
        x, y, z = (s / 2 for s in size)
        verts = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)])
        return self.add(name, mesh, stuff, bevel=min(bevel, min(size) * 0.49), **kw)

    def slab(self, name, size, stuff, *, radius=0.12, bevel=0.03, **kw):
        """A plate with round corners. It lies on its underside, from z = 0 up."""
        w, d, h = size
        r = min(radius, w / 2 - 1e-4, d / 2 - 1e-4)
        ring = [(cx + r * math.cos(math.radians(start + i * 11.25)), cy + r * math.sin(math.radians(start + i * 11.25)))
                for cx, cy, start in ((w / 2 - r, d / 2 - r, 0), (r - w / 2, d / 2 - r, 90), (r - w / 2, r - d / 2, 180), (w / 2 - r, r - d / 2, 270)) for i in range(9)]
        n = len(ring)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, y, 0) for x, y in ring] + [(x, y, h) for x, y in ring], [], [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
        return self.add(name, mesh, stuff, bevel=min(bevel, h * 0.45), **kw)

    def ball(self, name, radius, stuff, *, squash=1.0, **kw):
        half = [(radius * math.sin(math.pi * i / 24), -radius * squash * math.cos(math.pi * i / 24)) for i in range(25)]
        half[0], half[-1] = (0, -radius * squash), (0, radius * squash)
        return self.lathe(name, half, stuff, steps=48, **kw)

    def rod(self, name, radius, height, stuff, *, bevel=0.0, **kw):
        b = min(bevel or radius * 0.18, height * 0.3)
        return self.lathe(name, [(0, 0), (radius - b, 0), (radius, b), (radius, height - b), (radius - b, height), (0, height)], stuff, steps=48, **kw)

    def sprout(self, at=(0, 0, 0), size=1.0, turn=0.0):
        """The mark of ASCEND: two leaves on a stem. Every object carries one."""
        with self.part("sprout", at=at, turn=(0, 0, turn), size=size):
            self.tube("stem", [(0, 0, 0), (0.03, 0, 0.18), (-0.03, 0.01, 0.38), (0.01, 0, 0.56)], 0.022, "stem")
            self.leaf("one", 0.46, 0.27, "leaf", at=(0.02, -0.01, 0.55), turn=(0.5, -0.62, 0.12), bend=0.45, fold=0.22)
            self.leaf("two", 0.42, 0.25, "leaf-deep", at=(0, -0.01, 0.55), turn=(-0.45, -0.72, math.pi - 0.2), bend=0.42, fold=0.22)

    def tube(self, name, points, radius, stuff, **kw):
        curve = bpy.data.curves.new(name, "CURVE")
        curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", radius, 6, True
        line = curve.splines.new("NURBS")
        line.points.add(len(points) - 1)
        for p, q in zip(line.points, points):
            p.co = (*q, 1)
        line.use_endpoint_u, line.order_u, line.resolution_u = True, min(4, len(points)), 12
        obj = bpy.data.objects.new(name, curve)
        obj.location, obj.rotation_euler = kw.get("at", (0, 0, 0)), kw.get("turn", (0, 0, 0))
        curve.materials.append(self.materials[stuff])
        self._place(obj)
        return obj

    def leaf(self, name, length, width, stuff, *, bend=0.35, fold=0.28, tip=0.58, **kw):
        """A leaf along +X with a midrib, a fold and a bend. `tip` is where it is widest."""
        rows, cols, verts, faces = 18, 8, [], []
        for i in range(rows + 1):
            t = i / rows
            half = width / 2 * (math.sin(math.pi * t ** (math.log(0.5) / math.log(tip))) ** 0.85 if 0 < t < 1 else 0)
            for j in range(cols + 1):
                s = j / cols * 2 - 1
                verts.append((length * (t - bend * 0.18 * t * t), half * s, abs(half * s) * fold - bend * length * t * t * 0.55 - (0.012 * length if j == cols // 2 else 0)))
        for i in range(rows):
            for j in range(cols):
                a = i * (cols + 1) + j
                faces.append((a, a + cols + 1, a + cols + 2, a + 1))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        return self.add(name, mesh, stuff, thick=0.012, subdivide=1, **kw)

    # Photographs -------------------------------------------------------------------------------------------------
    def _shot(self, path: Path, *, size: int = 100, samples: int | None = None) -> np.ndarray:
        render, cycles = self.scene.render, self.scene.cycles
        before = render.resolution_percentage, cycles.samples
        render.resolution_percentage, cycles.samples = size, samples or cycles.samples
        render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        render.resolution_percentage, cycles.samples = before
        out = np.asarray(Image.open(path).convert("RGBA"), np.float32) / 255
        path.unlink()
        return out

    def _matte(self, path: Path, **how) -> np.ndarray:
        """On white and on black. Where the two differ the backdrop came through, and that is the transparency."""
        shots = []
        for level in (1.0, 0.0):
            self.backdrop.inputs["Color"].default_value = (level, level, level, 1)
            shots.append(self._shot(path.with_suffix(f".{level:.0f}.png"), **how)[..., :3])
        white, black = shots
        # The film never records full white, so the difference is measured against the empty corner of the picture.
        through = (white - black).mean(axis=2)
        alpha = np.clip(1 - through / max(through[:3, :3].mean(), 1e-3), 0, 1)
        alpha[alpha < 0.012] = 0
        colour = np.where(alpha[..., None] > 0, black / np.maximum(alpha[..., None], 1e-3), 0)
        return np.dstack([np.clip(colour, 0, 1), alpha])

    def _frame(self, path: Path, *, fill=0.84, foot=0.915):
        """Fills the picture with the object and stands it on the same line as all the others."""
        self.scene.cycles.use_denoising = False
        rough = self._matte(path, size=25, samples=2)[..., 3] > 0.2
        self.scene.cycles.use_denoising = True
        h, w = rough.shape
        rows, cols = np.flatnonzero(rough.any(axis=1)), np.flatnonzero(rough.any(axis=0))
        top, bottom, left, right = rows[0] / h, (rows[-1] + 1) / h, cols[0] / w, (cols[-1] + 1) / w
        zoom = fill / max(right - left, (bottom - top) / 0.98)
        camera, longest = self.scene.camera.data, max(w, h)
        if camera.type == "ORTHO":
            camera.ortho_scale /= zoom
        else:
            camera.lens *= zoom
        camera.shift_x = ((left + right) / 2 - 0.5) * zoom * w / longest
        camera.shift_y = (foot - 0.5 - (bottom - 0.5) * zoom) * h / longest

    def _shadow(self, path: Path) -> np.ndarray:
        """What the object takes from a white table: soft where it is far and dark where it touches."""
        mesh = bpy.data.meshes.new("table")
        mesh.from_pydata([(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [], [(0, 1, 2, 3)])
        low = min((obj.matrix_world @ Vector(c)).z for obj in self.scene.objects if obj.type in ("MESH", "CURVE") for c in obj.bound_box)
        table = self.add("table", mesh, at=(0, 0, low))
        table.is_shadow_catcher = True
        things = [o for o in self.scene.objects if o.type in ("MESH", "CURVE") and o is not table]
        for o in things:
            o.visible_camera = False
        self.scene.render.film_transparent = True
        out = self._shot(path.with_suffix(".shadow.png"), size=50, samples=48)[..., 3]
        self.scene.render.film_transparent = False
        for o in things:
            o.visible_camera = True
        bpy.data.objects.remove(table)
        w, h = self.scene.render.resolution_x, self.scene.render.resolution_y
        soft = Image.fromarray((out * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)).resize((w, h), Image.BICUBIC)
        # Fades before the edge of the picture, so no edge is ever seen.
        x, y = np.linspace(0, 1, w), np.linspace(0, 1, h)
        edge = np.minimum(np.minimum(x, 1 - x) / 0.09, 1)[None, :] * np.minimum((1 - y) / 0.06, 1)[:, None]
        return np.asarray(soft, np.float32) / 255 * np.clip(edge, 0, 1) ** 1.4

    def snap(self, path: str | Path):
        """A whole picture with its own background."""
        whole = self._shot(Path(path))[..., :3]
        Image.fromarray((whole * 255 + 0.5).astype(np.uint8), "RGB").save(path)

    def shoot(self, path: str | Path):
        path = Path(path)
        bpy.context.view_layer.update()
        self._frame(path)
        shadow = self._shadow(path)
        thing = self._matte(path)
        dark = np.array([(12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055) for c in self.colours["text"][:3]], np.float32) * 0.55
        under, over = np.clip(shadow * 0.62, 0, 1), thing[..., 3]
        alpha = over + under * (1 - over)
        colour = (thing[..., :3] * over[..., None] + dark * (under * (1 - over))[..., None]) / np.maximum(alpha[..., None], 1e-4)
        Image.fromarray((np.dstack([np.clip(colour, 0, 1), alpha]) * 255 + 0.5).astype(np.uint8), "RGBA").save(path)
