"""python art/anchors.py : where the stations of the memory palace lie in its picture, for the pins of the page.

Writes apps/web/src/three/palace-anchors.ts, in per cent from the upper left. The same in every room.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from objects import CATALOGUE, palace  # noqa: E402
from studio import Studio  # noqa: E402

if __name__ == "__main__":
    import bpy

    thing = CATALOGUE["palace"]
    s = Studio("sage-whiskers", size=(864, 720), samples=1, **thing["view"]).standard()
    thing["build"](s)
    bpy.context.view_layer.update()
    out = Path(__file__).resolve().parents[1] / "apps/web/src/three/palace-anchors.ts"
    out.parent.mkdir(parents=True, exist_ok=True)
    s._frame(out.with_suffix(".png"))
    found = palace.anchors(s)
    lines = "".join(f"  {name}: [{x}, {y}],\n" for name, (x, y) in found.items())
    out.write_text(f"/** Written by art/anchors.py: where each station lies in the picture of the palace, in per cent from the upper left. */\nexport const anchors = {{\n{lines}}} as const satisfies Record<string, readonly [number, number]>;\n", "utf-8")
    print(found)
