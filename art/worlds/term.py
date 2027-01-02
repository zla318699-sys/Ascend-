"""The six worlds of the second term, in the pieces that the app puts together: an empty place for a phone and one for a computer, each station by what is remembered of it, and the end of the road.

What the app draws by itself is the road, the light round a stand, and every word. `shapes` prints the line of that light in the points of the picture of a station.

python art/worlds/term.py FOLDER [world] [name ...] [--samples 32] [--scale 1]
"""

import argparse
import importlib
import json
import time
from pathlib import Path

from clay import Camera, clean, take
from shapes import GOAL, STAND, seen
from mathutils import Vector

WORLDS = ("market", "canopy", "harbour", "space", "robots", "hive")
GROUNDS = {"phone": (390, 844, 1080 / 390), "computer": (973, 725, 2), "strip": (390, 116, 1080 / 390)}
STATION, END, K = (208, 216), (220, 196), 2.6  # points, and pixels to a point
STATIONS = tuple(f"{look}-{side}" for look in ("done", "here", "off") for side in "lr")


def picture(world, name, scale):
    """Draws it, and leaves it to the camera."""
    if name in GROUNDS:
        w, h, k = GROUNDS[name]
        camera = world.light(w, h, k * scale)
        world.ground(camera, w, h)
        world.things(camera, name)
    elif name == "goal":
        world.goal(world.light(*END, K * scale), GOAL)
    else:
        look, side = name.split("-")
        world.station(world.light(*STATION, K * scale), STAND, look, side)


def shapes(world):
    """The light round a stand, as it is seen: a line for each side of the road."""
    clean()
    camera = Camera(*STATION, 1)
    middle = camera.at(*STAND)
    return {side: [(round(x, 1), round(y, 1)) for x, y in seen(camera, [middle + Vector(p) for p in world.stand(side)])] for side in "lr"}


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("folder", type=Path)
    ask.add_argument("world", nargs="?", choices=WORLDS)
    ask.add_argument("names", nargs="*")
    ask.add_argument("--samples", type=int, default=32)
    ask.add_argument("--scale", type=float, default=1)
    said = ask.parse_args()
    for each in [said.world] if said.world else WORLDS:
        world, folder = importlib.import_module(each), said.folder / each
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "shapes.json").write_text(json.dumps(shapes(world)))
        for name in said.names or [*GROUNDS, "goal", *STATIONS]:
            began = time.time()
            picture(world, name, said.scale)
            take(folder / f"{name}.png", said.samples)
            print(each, name, round(time.time() - began), "s", flush=True)
