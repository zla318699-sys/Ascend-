"""Memory check before heavy local work, for machines with little RAM."""

from __future__ import annotations

import psutil

from .config import get_settings


def free_memory_gb() -> float:
    return psutil.virtual_memory().available / 1024**3


def needed_memory_gb() -> float:
    return get_settings().min_free_ram_gb


def enough_memory() -> bool:
    return free_memory_gb() >= needed_memory_gb()
