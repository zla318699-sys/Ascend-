---
name: ascend-handoff-evidence
description: Hand work on ASCEND from one session or model to the next without losing or repeating it. Use at the start and at the end of every piece of work.
---

At the start: read docs/CURRENT_STATE.md and docs/DECISIONS.md, then check the commit, the open pull requests and the version yourself. Answer in five lines before any change.

At the end:

- A table of what was tried: the test, the commit, the command, the computer, and one of PASS, FAIL, SKIPPED, NOT RUN, BLOCKED with its reason. The commit is the one that is handed over, not an earlier one. A command without its result proves nothing.
- Separate what was run, what was read in a log, and what was only seen in a picture.
- Work that exists on one temporary computer is not finished. Send a bundle, an archive of what git does not hold (evidence, changed files), and a list of SHA-256 sums, without `.env`, `.data` or any key. Open it in an empty folder, count the commits, compare the sums.
- What could not be tried is a list of its own, with the reason.
- Write the proposed change of docs/CURRENT_STATE.md in the report. It goes into this repository only after the owner’s yes to that step. Never merge or publish from this skill.
- End with SUBMITTED. Only the owner writes ACCEPTED (docs/ACCEPTANCE_PROTOCOL.md).
