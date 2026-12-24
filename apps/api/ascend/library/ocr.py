"""Local OCR with Tesseract (Apache 2.0). Free, offline, Arabic and English."""

from __future__ import annotations

import os
import shutil
from functools import lru_cache
from pathlib import Path
from typing import Any

import pytesseract
from pytesseract import Output

_WINDOWS = Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe")


class Tesseract:
    languages = "ara+eng"

    @staticmethod
    @lru_cache
    def available() -> Tesseract | None:
        command = os.environ.get("ASCEND_TESSERACT") or shutil.which("tesseract")
        if not command and _WINDOWS.is_file():
            command = str(_WINDOWS)
        if not command:
            return None
        pytesseract.pytesseract.tesseract_cmd = command
        try:
            installed = set(pytesseract.get_languages(config=""))
        except (pytesseract.TesseractError, OSError):
            return None
        return Tesseract() if {"ara", "eng"} <= installed else None

    def read(self, image: Any) -> tuple[str, float]:
        data = pytesseract.image_to_data(
            image, lang=self.languages, config="--psm 3", output_type=Output.DICT, timeout=90
        )
        lines: dict[tuple[int, int, int], list[str]] = {}
        weighted = total = 0.0
        for i, word in enumerate(data["text"]):
            confidence = float(data["conf"][i])
            if not word.strip() or confidence < 0:
                continue
            key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
            lines.setdefault(key, []).append(word)
            weighted += confidence * len(word)
            total += len(word)
        text, last = [], None
        for key in sorted(lines):
            if last and key[:2] != last[:2]:
                text.append("")
            text.append(" ".join(lines[key]))
            last = key
        return "\n".join(text), (weighted / total / 100 if total else 0.0)
