"""python art/develop.py <folder of PNG> : makes the two sizes that the app serves, as AVIF.

Needs Pillow 11.3 or newer and NumPy only. The PNG are kept out of the repository; the AVIF go to
apps/web/public/objects/<room>/. AVIF because the same object, glass and soft shadow included, takes a quarter of what it
took as WebP: 22 KB instead of 80 for the plant under its glass.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

OUT = Path(__file__).resolve().parents[1] / "apps/web/public/objects"
SIZES = {"": 720, "-s": 360}
# Told apart from the PNG by nobody, at three times the size on a screen. Lower than this, brushed metal loses its grain.
KEEP = {"quality": 62, "speed": 4}

def clean(picture: Image.Image) -> Image.Image:
    """Takes away a veil that lies over the whole picture: whatever the empty corner holds is not part of the object."""
    a = np.asarray(picture.convert("RGBA"), np.float32) / 255
    veil = float(a[:3, :3, 3].mean())
    if veil <= 0:
        return picture.convert("RGBA")
    alpha = np.clip(1 - (1 - a[..., 3]) / (1 - veil), 0, 1)
    alpha[alpha < 0.008] = 0
    colour = np.where(alpha[..., None] > 0, a[..., :3] * a[..., 3:4] / np.maximum(alpha[..., None], 1e-4), 0)
    return Image.fromarray((np.dstack([np.clip(colour, 0, 1), alpha]) * 255 + 0.5).astype(np.uint8), "RGBA")


if __name__ == "__main__":
    folder, total = Path(sys.argv[1]), 0
    room = folder.name
    (OUT / room).mkdir(parents=True, exist_ok=True)
    # Behind the two styles that look through glass: leaves for one, and the palace out of focus for the other.
    if (folder / "foliage.png").exists():
        leaves = Image.open(folder / "foliage.png").convert("RGB").resize((1280, 800), Image.LANCZOS)
        # The page multiplies it by the room's own tint, so here it only has to hold the light: full range, less colour.
        leaves = ImageOps.autocontrast(ImageEnhance.Color(leaves).enhance(0.6), cutoff=(1, 1.5)).point(lambda v: round(255 * (0.34 + 0.66 * (v / 255) ** 0.52)))
        leaves.save(OUT / room / "liquid.avif", "AVIF", quality=50, speed=4)
    if (folder / "palace.png").exists():
        home = clean(Image.open(folder / "palace.png"))
        wall = Image.new("RGBA", (1280, 800), tuple(int(v) for v in np.asarray(home)[..., :3][np.asarray(home)[..., 3] > 250].mean(axis=0)) + (255,))
        near = home.resize((1500, round(1500 * home.height / home.width)), Image.LANCZOS)
        wall.paste(near, (-110, -230), near)
        ImageOps.autocontrast(wall.convert("RGB").filter(ImageFilter.GaussianBlur(13)), cutoff=1).point(lambda v: round(255 * (0.3 + 0.7 * v / 255))).resize((480, 300), Image.LANCZOS).save(OUT / room / "spatial.avif", "AVIF", quality=50, speed=4)
    for file in sorted(folder.glob("*.png")):
        if file.stem == "foliage":
            continue
        whole = clean(Image.open(file))
        for mark, width in SIZES.items():
            scale = 1.5 if file.stem == "palace" else 1
            size = (round(width * scale), round(width * scale * whole.height / whole.width))
            target = OUT / room / f"{file.stem}{mark}.avif"
            whole.resize(size, Image.LANCZOS).save(target, "AVIF", **KEEP)
            total += target.stat().st_size
    print(f"{room}: {total / 1024:.0f} KB")
