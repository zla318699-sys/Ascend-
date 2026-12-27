"""The version is written in several places, and /api/v1/health tells which one is running."""

import json
import os
import re
import shutil
import subprocess
import tomllib

import pytest

from ascend.core.config import REPO_ROOT
from ascend.main import VERSION


def test_every_part_names_the_version_that_was_released_last():
    changes = (REPO_ROOT / "CHANGELOG.md").read_text("utf-8")
    released = re.search(r"^## (\d+\.\d+\.\d+)", changes, re.MULTILINE)
    api = tomllib.loads((REPO_ROOT / "apps" / "api" / "pyproject.toml").read_text("utf-8"))["project"]["version"]
    web = json.loads((REPO_ROOT / "apps" / "web" / "package.json").read_text("utf-8"))["version"]
    assert released and {VERSION, api, web} == {released[1]}


def test_every_part_is_built_with_the_node_that_the_installer_asks_for():
    asked = json.loads((REPO_ROOT / "apps" / "web" / "package.json").read_text("utf-8"))["engines"]["node"]
    workflows = "".join(p.read_text("utf-8") for p in (REPO_ROOT / ".github" / "workflows").glob("*.yml"))
    in_ci = set(re.findall(r"node-version: (\S+)", workflows))
    in_image = re.search(r"^FROM node:([\d.]+)", (REPO_ROOT / "Dockerfile.vercel").read_text("utf-8"), re.MULTILINE)
    in_readme = re.search(r"Node ([\d.]+) or newer", (REPO_ROOT / "README.md").read_text("utf-8"))
    assert in_image and in_readme
    assert {asked.removeprefix(">="), *in_ci, in_image[1], in_readme[1]} == {"22.22.2"}


@pytest.mark.parametrize(
    ("node", "enough"),
    [(None, False), ("9.9.9", False), ("22.4.0", False), ("22.22.1", False), ("22.22.2", True), ("24.15.0", True)],
)
def test_the_installer_looks_at_the_whole_number_of_node(tmp_path, node, enough):
    bash = shutil.which("bash")
    if bash is None:
        pytest.skip("bash is not installed")
    for tool in ("sed", "sort", "head"):
        (tmp_path / tool).symlink_to(shutil.which(tool) or tool)
    if node:
        (tmp_path / "node").write_text(f"#!{bash}\necho {node}\n")
        (tmp_path / "node").chmod(0o755)
    script = (REPO_ROOT / "scripts" / "install.sh").read_text("utf-8")
    check = re.search(r"^node_min=.*?^}$", script, re.MULTILINE | re.DOTALL)
    assert check, "scripts/install.sh has no check of Node"
    done = subprocess.run(  # noqa: S603
        [bash, "-c", f"{check[0]}\nnode_ok"], cwd=REPO_ROOT, env={**os.environ, "PATH": str(tmp_path)}, check=False
    )
    assert (done.returncode == 0) is enough
