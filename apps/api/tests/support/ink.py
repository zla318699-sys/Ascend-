"""Where a PDF page has ink, as pdfium draws it, for browser tests only: they compare the app's own drawing with it.

python tests/support/ink.py tests/fixtures/guide.pdf 1    a darkness from 0 to 255 for each cell, row by row, as JSON
"""

from __future__ import annotations

import json
import sys

import pypdfium2
from PIL import Image

# Cells of three points: narrower than a letter, so a letter in the wrong place shows.
CELLS = (200, 283)

if __name__ == "__main__":
    page = pypdfium2.PdfDocument(sys.argv[1])[int(sys.argv[2]) - 1]
    drawn = page.render(scale=2).to_pil().convert("L").resize(CELLS, Image.Resampling.BOX)
    json.dump([255 - level for level in drawn.tobytes()], sys.stdout)
