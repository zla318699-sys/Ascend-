"""Shapes, stuffs, camera and film of the scenes. The light is followed as it really travels, with Mitsuba."""

import os
import time
from pathlib import Path

import cv2
import mitsuba as mi
import numpy as np
import trimesh
from PIL import Image
from scipy.interpolate import CubicSpline, splev, splprep
from scipy.ndimage import median_filter
from scipy.spatial import ConvexHull

mi.set_variant("llvm_ad_rgb")
PLY = Path("/tmp/scene-ply")


def linear(h):
    h = h.lstrip("#")
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])
    return [float(x) for x in np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)]


def rgb(h, k=1):
    return {"type": "rgb", "value": [x * k for x in linear(h)]}


def mesh(name, v, f, n=None, bsdf=None):
    PLY.mkdir(exist_ok=True)
    file = PLY / f"{os.getpid()}_{name}.ply"
    v = np.asarray(v, "<f4")
    rows = np.hstack([v, np.asarray(n, "<f4")]) if n is not None else v
    faces = np.empty(len(f), dtype=[("c", "u1"), ("i", "<i4", 3)])
    faces["c"], faces["i"] = 3, np.asarray(f, "<i4")
    axes = ["x", "y", "z"] + (["nx", "ny", "nz"] if n is not None else [])
    head = ["ply", "format binary_little_endian 1.0", f"element vertex {len(v)}", *(f"property float {a}" for a in axes), f"element face {len(f)}", "property list uchar int vertex_indices", "end_header", ""]
    file.write_bytes("\n".join(head).encode() + rows.tobytes() + faces.tobytes())
    return {"type": "ply", "filename": str(file), "bsdf": bsdf}


def box(w, d, h, r, seg=16):
    """A box with round edges."""
    p = trimesh.creation.uv_sphere(radius=1, count=[seg + 1, seg * 2]).vertices
    points, normals = [], []
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1):
                q = p[(p[:, 0] * x >= -1e-6) & (p[:, 1] * y >= -1e-6) & (p[:, 2] * z >= -1e-6)]
                points.append(q * r + np.array([x * (w / 2 - r), y * (d / 2 - r), z * (h / 2 - r)]))
                normals.append(q)
    v, n = np.vstack(points), np.vstack(normals)
    f = ConvexHull(v, qhull_options="QJ Pp").simplices.copy()
    c = v[f]
    inward = (np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]) * c.mean(1)).sum(1) < 0
    f[inward] = f[inward][:, ::-1]
    return v, f, n


def tube(line, r, seg=20):
    line = np.asarray(line, float)
    t = np.gradient(line, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    u = np.cross(t[0], [0, 0, 1])
    if np.linalg.norm(u) < 1e-3:
        u = np.array([1, 0, 0.0])
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    points, normals, f = [], [], []
    for at, way in zip(line, t, strict=True):
        u = u - way * (u @ way)
        u /= np.linalg.norm(u)
        d = np.cos(a)[:, None] * u + np.sin(a)[:, None] * np.cross(way, u)
        points.append(at + d * r)
        normals.append(d)
    for i in range(len(line) - 1):
        for j in range(seg):
            k = (j + 1) % seg
            A, B, C, D = i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j
            f += [[A, B, C], [A, C, D]]
    return np.vstack(points), np.array(f), np.vstack(normals)


def spline(points, n=140):
    p = np.array(points, float)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1) ** 0.5)])
    return CubicSpline(s, p)(np.linspace(0, s[-1], n))


def bend(points, n=60):
    """A curve through the air, from its first point to its last."""
    p, t = [np.array(x, float) for x in points], np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t**3 * p[3]


def leaf(length, width, at, azimuth, rise, droop=0.6, fold=0.35, twist=0.0, wave=0.03, phase=0.0, ns=36, nw=14):
    """A leaf that begins at `at`, goes up by `rise` and bends down by `droop` over its length."""
    s = np.linspace(0, 1, ns)
    angle = rise - droop * s**1.3
    dx, dz = np.cos(angle), np.sin(angle)
    x = np.concatenate([[0], np.cumsum((dx[1:] + dx[:-1]) / 2) * (s[1] - s[0])]) * length
    z = np.concatenate([[0], np.cumsum((dz[1:] + dz[:-1]) / 2) * (s[1] - s[0])]) * length
    half = width * np.clip(np.sin(np.pi * np.clip(s, 0, 1) ** 0.78), 0, None) ** 0.9 * (1 - 0.15 * s) + width * 0.03 * (1 - s)
    v = []
    for i in range(ns):
        up_ = np.array([-np.sin(angle[i]), 0, np.cos(angle[i])])
        lift = fold * (1 - 0.4 * s[i])
        for u in np.linspace(-1, 1, 2 * nw + 1):
            up = abs(u) ** 1.4 * half[i] * np.sin(lift) + wave * length * np.sin(9 * s[i] + phase + 2 * u) * abs(u) ** 2 * 0.6 - (0.012 * length if abs(u) < 1e-6 else 0)
            v.append(np.array([x[i], u * half[i] * np.cos(lift), z[i]]) + up_ * up)
    v, m = np.array(v), 2 * nw + 1
    f = np.array([t for i in range(ns - 1) for j in range(m - 1) for t in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])])
    if twist:
        c, s_ = np.cos(twist), np.sin(twist)
        v[:, 1], v[:, 2] = v[:, 1] * c - v[:, 2] * s_, v[:, 1] * s_ + v[:, 2] * c
    c, s_ = np.cos(azimuth), np.sin(azimuth)
    v = v @ np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]]).T + np.array(at)
    return v, f, trimesh.Trimesh(v, f, process=False).vertex_normals.copy()


def lathe(outline, seg=96):
    """A shape that was turned: its outline (radius, height) once round."""
    p = np.array(outline, float)
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    d = np.gradient(p, axis=0)
    out = np.stack([d[:, 1], -d[:, 0]], 1)
    out /= np.linalg.norm(out, axis=1)[:, None] + 1e-9
    v = np.vstack([np.stack([r * np.cos(a), r * np.sin(a), np.full(seg, z)], 1) for r, z in p])
    n = np.vstack([np.stack([x * np.cos(a), x * np.sin(a), np.full(seg, z)], 1) for x, z in out])
    f = [t for i in range(len(p) - 1) for j in range(seg) for k in [(j + 1) % seg] for t in ([i * seg + j, i * seg + k, (i + 1) * seg + k], [i * seg + j, (i + 1) * seg + k, (i + 1) * seg + j])]
    return v, np.array(f), n


def smooth(outline, n=8):
    p = np.array(outline, float).T
    curve, _ = splprep(p, s=0, k=3)
    return np.array(splev(np.linspace(0, 1, n * p.shape[1]), curve)).T


def join(parts):
    v, f, n, o = [], [], [], 0
    for a, b, c in parts:
        v.append(a)
        f.append(np.asarray(b) + o)
        n.append(c)
        o += len(a)
    return np.vstack(v), np.vstack(f), np.vstack(n)


def rect(origin, ex, ey, bsdf=None, emit=None):
    o, ex, ey = (np.array(a, float) for a in (origin, ex, ey))
    n = np.cross(ex, ey)
    m = np.eye(4)
    m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = ex / 2, ey / 2, n / np.linalg.norm(n), o
    d = {"type": "rectangle", "to_world": mi.ScalarTransform4f(m)}
    if bsdf:
        d["bsdf"] = bsdf
    if emit:
        d["emitter"] = {"type": "area", "radiance": {"type": "rgb", "value": emit}}
    return d


def flat(h):
    return {"type": "diffuse", "reflectance": rgb(h)}


def both(h):
    return {"type": "twosided", "b": flat(h)}


def plastic(h, rough=0.3, shine=1.0):
    return {"type": "twosided", "b": {"type": "principled", "base_color": rgb(h), "roughness": rough, "specular": 0.5 * shine}}


def foliage(h, rough=0.45):
    """Light goes through a leaf."""
    return {"type": "principledthin", "base_color": rgb(h), "roughness": rough, "diff_trans": 0.7, "eta": 1.45, "spec_trans": 0.0}


def metal(h, rough=0.25):
    return {"type": "twosided", "b": {"type": "principled", "base_color": rgb(h), "roughness": rough, "metallic": 1.0, "specular": 0.5}}


def camera(origin, target, fov, w, h, cy, lens=0.0, sharp=None, more=(0, 0)):
    """
    `cy` is the height in the picture where the camera looks, so a picture can have more floor below than wall above.
    `more` is how much of the scene is taken along at the left and at the right of a view that itself stays what it was.
    """
    full = round(2 * max(cy, h - cy))
    left, right = more
    across = w + 2 * max(left, right)
    fov = float(np.degrees(2 * np.arctan(np.tan(np.radians(fov) / 2) * across / w)))
    film = {"type": "hdrfilm", "width": across, "height": full, "crop_offset_x": max(left, right) - left, "crop_offset_y": round(full / 2 - cy), "crop_width": left + w + right, "crop_height": h, "rfilter": {"type": "gaussian"}, "pixel_format": "rgb"}
    look = mi.ScalarTransform4f().look_at(origin=list(origin), target=list(target), up=[0, 0, 1])
    eye = {"type": "thinlens", "aperture_radius": lens, "focus_distance": float(np.linalg.norm(np.subtract(origin, sharp)))} if lens else {"type": "perspective"}
    return {**eye, "fov": fov, "fov_axis": "x", "to_world": look, "film": film, "sampler": {"type": "independent", "sample_count": 8}}


def project(point, origin, target, fov, w, cy):
    """Where a point of the scene lies in the picture."""
    o, t = np.array(origin, float), np.array(target, float)
    f = (t - o) / np.linalg.norm(t - o)
    r = np.cross(f, [0, 0, 1])
    r /= np.linalg.norm(r)
    d = np.array(point, float) - o
    k = w / 2 / np.tan(np.radians(fov) / 2) / (d @ f)
    return [float(w / 2 + k * (d @ r)), float(cy - k * (d @ np.cross(r, f)))]


def ungrain(im):
    """Takes out single bright grains: a pixel much brighter than the middle of its neighbours."""
    im = np.array(im)[..., :3].copy()
    middle = np.stack([median_filter(im[..., c], 5) for c in range(3)], -1)
    k = im.mean(-1) > middle.mean(-1) * 1.6 + 0.04
    im[k] = middle[k]
    return im


def unspeck(im, across=19, most=170, calm=9):
    """
    Takes out what looks like dust on the finished picture: a speck of light on even ground, a few pixels wide. On a dark wall the
    last single grains are stars, and the sun in a glass is a white dot. What lies on an edge, on brass or on a leaf stays.
    """
    grey = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY)
    rise = cv2.subtract(grey, cv2.morphologyEx(grey, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (across, across))))
    count, found, sizes, _ = cv2.connectedComponentsWithStats((rise > 7).astype(np.uint8), connectivity=8)
    mask = np.zeros_like(grey)
    for i in range(1, count):
        x, y, w, h, area = sizes[i]
        if area > most or max(w, h) > across:
            continue
        near = np.s_[max(0, y - across) : y + h + across, max(0, x - across) : x + w + across]
        own = found[near] == i
        if grey[near][~own].std() < calm:
            mask[near][own] = 255
    return cv2.inpaint(im, cv2.dilate(mask, np.ones((5, 5), np.uint8)), 4, cv2.INPAINT_TELEA)


def tone(im, exposure):
    """A film with a gentle shoulder that leaves values under .72 alone."""
    a, k = np.maximum(im * exposure, 0), 0.72
    b = np.where(a < k, a, k + (1 - k) * (1 - np.exp(-(a - k) / (1 - k))))
    s = np.where(b <= 0.0031308, b * 12.92, 1.055 * b ** (1 / 2.4) - 0.055)
    return (np.clip(s, 0, 1) * 255 + 0.5).astype(np.uint8)


def photograph(scene, sensor, samples, file, exposure, budget=240, calm=2, clean=False):
    """In small passes, until there are enough samples or the time (in seconds) is over. `clean` is for walls that are looked at for themselves."""
    loaded, start, total, n = mi.load_dict({**scene, "sensor": sensor}), time.time(), 0, 0
    while n < samples and time.time() - start < budget:
        total = total + np.array(mi.render(loaded, spp=8, seed=n + 1))
        n += 8
    picture = tone(ungrain(total / (n / 8)), exposure)
    picture = cv2.fastNlMeansDenoisingColored(picture[..., ::-1].copy(), None, calm, calm, 5, 15)[..., ::-1]
    if clean:
        picture = unspeck(picture.copy())
    Image.fromarray(picture).save(file)
    print(file, picture.shape, n, "samples", round(time.time() - start), "s", flush=True)
