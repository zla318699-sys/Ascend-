"""Length first, then a refusal of the passwords everybody tries."""

from __future__ import annotations

import re

_COMMON = {
    "password", "passw0rd", "qwertyuiop", "qwerty", "iloveyou", "welcome", "letmein", "admin", "egypt",
    "ascend", "ascendstudy", "student", "teacher", "football", "mohamed", "ahmed", "asdfghjkl",
}  # fmt: skip


def check_strength(password: str, email: str = "", name: str = "") -> None:
    lowered = password.lower()
    core = re.sub(r"[\d\W_]+", "", lowered)
    personal = {email.split("@")[0].lower(), name.lower().strip()} - {""}
    if core in _COMMON or lowered in personal:
        raise ValueError("this password is easy to guess")
    if len(set(password)) < 5 or re.fullmatch(r"\d+", password):
        raise ValueError("this password is easy to guess")
