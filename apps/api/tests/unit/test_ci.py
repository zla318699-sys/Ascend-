"""The checks on GitHub, read as text: what would only fail there."""

import re

from ascend.core.config import REPO_ROOT

WORKFLOW = (REPO_ROOT / ".github" / "workflows" / "ci.yml").read_text("utf-8")
JOBS = {m[1]: m[2] for m in re.finditer(r"^  ([\w-]+):\n((?:(?:    .*)?\n)+)", WORKFLOW.split("\njobs:\n", 1)[1], re.M)}


def test_a_job_that_runs_in_parts_keeps_what_each_part_made():
    # GitHub refuses a second artifact with a name that the same run has used, and the part that came second would fail.
    in_parts = [name for name, text in JOBS.items() if "matrix:" in text]
    assert in_parts == ["browser"]
    names = re.findall(r"upload-artifact@.*\n\s+with:\n\s+name: (.+)", JOBS["browser"])
    assert len(names) >= 2
    assert [name for name in names if "${{ strategy.job-index }}" not in name] == []
