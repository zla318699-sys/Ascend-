"""python art/export.py [name ...] : the live objects as GLB files, and the room colours of every stuff.

Writes apps/web/public/models/<name>.glb and apps/web/src/three/stuffs.ts. A file holds shapes and names only: each
part is a node the app can move, each stuff a material the app paints in the colours of the room. Positions are 16 bit
and normals 8 bit (KHR_mesh_quantization), so no decoder has to be loaded.
"""

import json
import struct
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from objects.live import LIVE  # noqa: E402
from studio import ROOMS, Studio  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
#: Parts that stay apart. Everything else is joined to the part it lies in, one mesh for each stuff.
#: The blocks of the die are shapes and not holders, and are kept by name as well.
BLOCKS = {"control", "alu", "registers", "cache", "clock", "bus"}
APART = {
    "glasshouse": {"stand", "pot", "cloche"},
    "computer": {"case", "front-fan1", "front-fan2", "board", "cpu", "cooler", "cooler-fan", "ram", "gpu", "gpu-fan1", "gpu-fan2", "psu", "psu-fan", "storage", "cables"},
    "processor": {"socket", "board", "die", "lid"} | BLOCKS,
    "network": {"switch", "host"},
    "palace": {"room"},
}  # fmt: skip


class Live(Studio):
    """The same studio with fewer edges, because a live scene is drawn again for every frame."""

    detail = 0.36

    def material(self, name, colour, **how):
        self.kept = getattr(self, "kept", {})
        self.kept[name] = (self.colours[colour] if isinstance(colour, str) else colour, how)
        return super().material(name, colour, **how)

    def add(self, *a, **kw):
        kw["subdivide"] = min(1, kw.get("subdivide", 0))
        obj = super().add(*a, **kw)
        for mod in obj.modifiers:
            if mod.type == "BEVEL":
                mod.segments = 2 if mod.width > 0.02 else 1
        return obj

    def lathe(self, name, profile, stuff, *, steps=96, closed=True, **kw):
        radius = max(r for r, _ in profile)
        return super().lathe(name, profile, stuff, steps=max(10, round(steps * min(1, self.detail * (0.6 + radius)))), closed=closed, **kw)

    def tube(self, *a, **kw):
        obj = super().tube(*a, **kw)
        obj.data.bevel_resolution, obj.data.splines[0].resolution_u = 2, 6
        return obj

    def leaf(self, *a, **kw):
        obj = super().leaf(*a, **kw)
        mod = obj.modifiers.new("thin", "DECIMATE")
        mod.ratio = 0.3
        return obj


def gather(s: Live, name: str) -> dict:
    """Every kept part with its meshes, joined by stuff, in the part's own space and with y up."""
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    apart = APART[name]
    turn = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], dtype=np.float64)

    def called(obj):
        return obj.name.split(".")[0]

    def home(obj):
        while obj is not None and not (called(obj) in apart and (obj.type == "EMPTY" or (obj.type == "MESH" and called(obj) in BLOCKS))):
            obj = obj.parent
        return obj

    parts: dict[str, dict] = {}
    for obj in s.scene.objects:
        own = home(obj)
        if own is None or obj.type not in ("MESH", "CURVE", "EMPTY"):
            continue
        part = called(own)
        if part not in parts:
            above = home(own.parent) if own.parent else None
            # A part keeps its place; its turning is put into the shape, so the app moves it along plain axes.
            origin = np.array(own.matrix_world.translation)
            place = origin - (parts[called(above)]["origin"] if above else 0)
            parts[part] = {"at": turn @ place, "origin": origin, "above": called(above) if above else None, "stuffs": {}}
        if obj.type == "EMPTY":
            continue
        seen = obj.evaluated_get(deps)
        mesh = seen.to_mesh()
        mesh.calc_loop_triangles()
        points = np.empty(len(mesh.vertices) * 3)
        mesh.vertices.foreach_get("co", points)
        normals = np.empty(len(mesh.loops) * 3)
        mesh.corner_normals.foreach_get("vector", normals)
        corners = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int64)
        mesh.loop_triangles.foreach_get("loops", corners)
        at = np.empty(len(mesh.loops), dtype=np.int64)
        mesh.loops.foreach_get("vertex_index", at)
        world = np.array(obj.matrix_world)
        p = points.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3] - parts[part]["origin"]
        n = normals.reshape(-1, 3) @ np.linalg.inv(world[:3, :3])
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        tris = corners.reshape(-1, 3)
        if np.linalg.det(world[:3, :3]) < 0:
            tris = tris[:, ::-1]
        stuff = mesh.materials[0].name.split(".")[0]
        flat = tris.reshape(-1)
        parts[part]["stuffs"].setdefault(stuff, []).append((p[at[flat]] @ turn.T, n[flat] @ turn.T))
        seen.to_mesh_clear()
    return parts


def write(path: Path, parts: dict, colours: dict) -> tuple[int, int]:
    blob = bytearray()
    views, accessors, meshes, nodes, stuffs = [], [], [], [], []
    count = 0

    def view(data: bytes, target: int, stride: int | None = None) -> int:
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), "target": target, **({"byteStride": stride} if stride else {})})
        blob.extend(data)
        return len(views) - 1

    index = {name: i for i, name in enumerate(parts)}
    nodes += [{"name": name, "translation": [round(float(v), 5) for v in part["at"]], "children": []} for name, part in parts.items()]
    for name, part in parts.items():
        if part["above"]:
            nodes[index[part["above"]]]["children"].append(index[name])
        groups = {stuff: (np.concatenate([a for a, _ in sets]), np.concatenate([b for _, b in sets])) for stuff, sets in part["stuffs"].items()}
        if not groups:
            continue
        everything = np.concatenate([p for p, _ in groups.values()])
        low, high = everything.min(0), everything.max(0)
        middle, half = (low + high) / 2, max(float((high - low).max()) / 2, 1e-6)
        primitives = []
        for stuff, (p, n) in groups.items():
            q = np.round((p - middle) / half * 32767).astype(np.int16)
            m = np.round(n * 127).astype(np.int8)
            both, back = np.unique(np.concatenate([q, m], axis=1), axis=0, return_inverse=True)
            tris = back.reshape(-1, 3)
            tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
            wide = len(both) > 65535
            pad = np.zeros((len(both), 1), dtype=np.int16)
            at = view(np.concatenate([both[:, :3].astype(np.int16), pad], axis=1).tobytes(), 34962, 8)
            facing = view(np.concatenate([both[:, 3:].astype(np.int8), pad.astype(np.int8)], axis=1).tobytes(), 34962, 4)
            order = view(tris.astype(np.uint32 if wide else np.uint16).tobytes(), 34963)
            accessors.append({"bufferView": at, "componentType": 5122, "normalized": True, "count": len(both), "type": "VEC3", "min": both[:, :3].min(0).tolist(), "max": both[:, :3].max(0).tolist()})
            accessors.append({"bufferView": facing, "componentType": 5120, "normalized": True, "count": len(both), "type": "VEC3"})
            accessors.append({"bufferView": order, "componentType": 5125 if wide else 5123, "count": int(tris.size), "type": "SCALAR"})
            if stuff not in stuffs:
                stuffs.append(stuff)
            primitives.append({"attributes": {"POSITION": len(accessors) - 3, "NORMAL": len(accessors) - 2}, "indices": len(accessors) - 1, "material": stuffs.index(stuff)})
            count += len(tris)
        meshes.append({"name": name, "primitives": primitives})
        nodes.append({"name": f"{name}-shape", "mesh": len(meshes) - 1, "translation": [round(float(v), 5) for v in middle], "scale": [half] * 3})
        nodes[index[name]]["children"].append(len(nodes) - 1)
    for node in nodes:
        if not node.get("children"):
            node.pop("children", None)
    materials = []
    for stuff in stuffs:
        colour, how = colours[stuff]
        glass = how.get("glass", 0) > 0
        materials.append({"name": stuff, "pbrMetallicRoughness": {"baseColorFactor": [*(round(float(v), 4) for v in colour[:3]), 0.12 if glass else 1], "metallicFactor": how.get("metal", 0.0), "roughnessFactor": how.get("rough", 0.5)}, **({"alphaMode": "BLEND"} if glass else {})})
    scene = [i for i, name in enumerate(parts) if parts[name]["above"] is None]
    while len(blob) % 4:
        blob.append(0)
    doc = {"asset": {"version": "2.0", "generator": "ASCEND art/export.py"}, "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"], "scene": 0, "scenes": [{"nodes": scene}], "nodes": nodes, "meshes": meshes, "materials": materials, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}  # fmt: skip
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(text) + 8 + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + bytes(blob))
    return count, path.stat().st_size


def code(colour) -> str:
    """A linear colour as the app writes it."""
    srgb = [12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055 for v in (min(1, max(0, float(c))) for c in colour[:3])]
    return "#" + "".join(f"{round(v * 255):02x}" for v in srgb)


if __name__ == "__main__":
    wanted = sys.argv[1:] or list(LIVE)
    for name in wanted:
        studio = Live("sage-whiskers", samples=1).standard()
        LIVE[name](studio)
        found = gather(studio, name)
        triangles, size = write(ROOT / f"apps/web/public/models/{name}.glb", found, studio.kept)
        print(f"{name}: {triangles} triangles, {size / 1024:.0f} KB, parts: {', '.join(found)}")
    rooms = {}
    for room in ROOMS:
        studio = Live(room, samples=1).standard()
        rooms[room] = {n: [code(c), h.get("rough", 0.5), h.get("metal", 0.0), h.get("emit", 0.0)] for n, (c, h) in studio.kept.items()}
    lines = "".join(f"  '{room}': {{ " + ", ".join(f"'{n}': ['{c}', {r:.2f}, {m:.2f}, {e:.1f}]" for n, (c, r, m, e) in stuffs.items()) + " },\n" for room, stuffs in rooms.items())
    (ROOT / "apps/web/src/three/stuffs.ts").write_text(f"/** Written by art/export.py: colour, roughness, metal and light of every stuff, in every room. The photographs use the same. */\nexport const STUFFS = {{\n{lines}}} as const satisfies Record<string, Record<string, readonly [string, number, number, number]>>;\n")
