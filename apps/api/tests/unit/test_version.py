"""The version is written in several places, and /api/v1/health tells which one is running."""

import json
import re
import tomllib

from ascend.core.config import REPO_ROOT
from ascend.main import VERSION


def test_every_part_names_the_version_that_was_released_last():
    changes = (REPO_ROOT / "CHANGELOG.md").read_text("utf-8")
    released = re.search(r"^## (\d+\.\d+\.\d+)", changes, re.MULTILINE)
    api = tomllib.loads((REPO_ROOT / "apps" / "api" / "pyproject.toml").read_text("utf-8"))["project"]["version"]
    web = json.loads((REPO_ROOT / "apps" / "web" / "package.json").read_text("utf-8"))["version"]
    assert released and {VERSION, api, web} == {released[1]}
