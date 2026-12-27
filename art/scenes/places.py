"""python art/scenes/places.py : writes where things lie in the photographs, for the app. No photograph is needed for it."""

import json
import re
from pathlib import Path

from stp import VIEWS, places

OUT = Path(__file__).resolve().parents[2] / "apps/web/src/features/stp/places.ts"

if __name__ == "__main__":
    text = json.dumps({view: {root: places(view, root) for root in ("none", "SW1", "SW2", "SW3")} for view in VIEWS}, separators=(",", ":")).replace('"', "")
    text = re.sub(r"(SW\d-SW\d):", r"'\1':", text)
    OUT.write_text(f"// Written by art/scenes/places.py from the scene. Do not edit by hand.\nimport type {{ Base, Plan, Shape }} from './way';\n\nexport const PLACES: Record<Shape, Record<Base, Plan>> = {text};\n")
