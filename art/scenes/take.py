"""python art/scenes/take.py <folder> [names ...] : takes the photographs, as PNG. Those already in the folder are left alone.

A name is a folder and a picture, as the app asks for them: stp/wide-SW1-whole, stp/tall-SW2-SW1-SW3-night, review/stack-4, review/shade,
today/sage-whiskers-wide-night. Without names all are taken, and with a folder alone (stp, review, today) all of that folder. The lab
takes an hour on four cores, the plant in all its rooms three quarters of an hour, the paper five minutes.
"""

import sys
from pathlib import Path

import paper
import plant
import stp
from shapes import photograph

DAYS = ("", "-night")
SWITCHES = ("SW1", "SW2", "SW3")
NAMES = [
    *(f"stp/{view}-{root}-{state}{night}" for night in DAYS for root, state in [("none", "whole"), *((r, s) for r in SWITCHES for s in ("whole", "open", *stp.LINKS))] for view in stp.VIEWS),
    "review/shade", *(f"review/stack-{n}" for n in paper.WAITING),
    *(f"today/{room}-{view}{night}" for room in plant.ROOMS for night in DAYS for view in plant.VIEWS),
]


def take(name, file):
    night = name.endswith("-night")
    folder, rest = name.removesuffix("-night").split("/")
    if name == "review/shade":
        paper.shade(file)
    elif folder == "review":
        paper.stack(int(rest.removeprefix("stack-")), file)
    elif folder == "today":
        room, view = rest.rsplit("-", 1)
        scale, samples = (1.25, 96) if view == "wide" else (2, 144)
        photograph(plant.build(room, night), plant.sensor(view, scale), samples, file, 1.5 if night else 1.28, 240, 3, clean=True)
    else:
        view, root, state = rest.split("-", 2)
        scale, samples, light = (1.5, 80, (1.15, 1.75)) if view == "wide" else (2, 96, (1.1, 1.7))
        photograph(stp.build(view, root, state, night)[0], stp.sensor(view, scale), samples, file, light[night])


if __name__ == "__main__":
    asked = sys.argv[2:] or NAMES
    for name in [n for n in NAMES if n in asked or n.split("/")[0] in asked]:
        file = Path(sys.argv[1]) / f"{name}.png"
        file.parent.mkdir(parents=True, exist_ok=True)
        if not file.exists():
            take(name, file)
