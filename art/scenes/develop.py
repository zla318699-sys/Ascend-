"""python art/scenes/develop.py <folder> : makes the AVIF that the app serves from what take.py left there. Needs Pillow 11.3 or newer only."""

import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "apps/web/public/objects"

if __name__ == "__main__":
    for file in sorted(Path(sys.argv[1]).glob("*/*.png")):
        out = OUT / file.parent.name / f"{file.stem}.avif"
        out.parent.mkdir(parents=True, exist_ok=True)
        if out.exists() and out.stat().st_mtime > file.stat().st_mtime:
            continue
        # Light and shadow without edges need little. What has edges is told apart from its PNG by nobody.
        Image.open(file).save(out, "AVIF", quality=50 if file.stem == "shade" else 62, speed=3)
        print(out.name, out.stat().st_size // 1024, "KB")
