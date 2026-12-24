"""python art/render.py <room> <folder> <object>... [--size 640] [--samples 40]

Renders objects one after another. See README.md for the list and for how Blender is installed.
"""

import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from objects import CATALOGUE  # noqa: E402
from studio import Studio  # noqa: E402

if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("room"), ask.add_argument("folder"), ask.add_argument("objects", nargs="*")
    ask.add_argument("--size", type=int, default=640), ask.add_argument("--samples", type=int, default=40)
    a = ask.parse_args()
    folder = Path(a.folder).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    for name in a.objects or CATALOGUE:
        began, thing = time.time(), CATALOGUE[name]
        w, h = thing.get("shape", (1, 1))
        s = Studio(a.room, size=(round(a.size * w), round(a.size * h)), samples=a.samples, **thing.get("view", {})).standard()
        thing["build"](s)
        s.snap(folder / f"{name}.png") if thing.get("plain") else s.shoot(folder / f"{name}.png")
        print(f"{name} {a.room} {time.time() - began:.1f} s", flush=True)
