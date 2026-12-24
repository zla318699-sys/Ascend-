# Testing

What is tested, how to run it, and what is not. All of it runs in CI on every push.

## Results on 2026-12-23

| Suite | Result | Command |
|---|---|---|
| API and engines, Pytest with PostgreSQL 17 | 464 passed, 1 skipped | `cd apps/api && uv run pytest` |
| Web units, Vitest | 78 passed | `cd apps/web && npm test` |
| Journeys on a phone (Pixel 7) and a desktop, Playwright | 65 passed on the phone, 59 on the desktop | `npm run e2e` |
| Design tokens, Node | 9 passed | `cd packages/ade && node --test` |
| Types | no error | `uv run mypy ascend`, `npm run typecheck` |
| Style | no finding | `uv run ruff check .`, `npm run lint` |

The one skipped test asks the real model of the optional search by meaning. It needs a package and a 130 MB model, so it runs only when asked. On 2026-12-23 the first hit was right for 6 of 6 questions in Modern Standard Arabic, 5 of 6 in English and 4 of 6 in Egyptian Arabic. The way from an uploaded file to such a hit is in the suite, with a stand-in for the model.

```bash
cd apps/api && uv sync --extra semantic && ASCEND_TEST_SEMANTIC=1 uv run pytest tests/unit/test_semantic.py
```

Environment: Ubuntu 24.04, 4 processors, 16 GB, Python 3.13, Node 22, PostgreSQL 17.12 with pgvector 1.0.0, Chromium 143. Every person in a test is made up.

## The rules that matter most, and where they are proven

| Rule | Test |
|---|---|
| The next part opens only after recall | `test_engine.py`, `test_learning.py`, `study.spec.ts` |
| The answer is not in the browser before an attempt | The same, and a search in every response the page receives |
| A retry is counted once | `test_learning.py`, `test_memory.py`, `review.spec.ts` with the network off |
| Reviews come after 1, 4, 7, 14, 30, 60 days, then follow memory and the exam | `test_scheduler.py` |
| A review is open whenever the plan asks for it, in any time zone | `test_scheduler.py`, `test_memory.py`, `test_planner.py` |
| An exam closes on time with the browser shut | `test_the_deadline_closes_the_exam_even_if_the_browser_is_shut` |
| The plan never overlaps and says what does not fit | `test_solver.py` |
| A sentence without support in the file is refused | `test_agents.py` |
| A paid or unnamed service is never called | `test_gateway.py` |
| A scanned Arabic page is read, a broken one is said to be broken | `test_extract.py`, `test_library.py` |
| The estimate widens with less evidence | `test_mastery.py`, `test_insights.py` |
| A newer answer is never replaced by an older one | `newest.test.ts`, `study.spec.ts` on a slow line |
| Quick choices land on a slow processor | `settings.spec.ts` |
| Nothing depends on movement | `motion.spec.ts` |

## How well the marking agrees with a person

Written answers are marked by rules against the points of the model answer.

- 28 answers were used while the rules were tuned: 28 agree.
- 18 answers were written afterwards and never used for tuning: 15 agree (83%). The three misses were marked too low, so no wrong answer passed as fully right.

The sample is small and was written by the author of the rules. Real answers from real learners will be worse than this until more of them are looked at. For this reason a learner can claim a missed point, and a teacher's mark always wins.

## Run for real, outside the suites

| What | Result |
|---|---|
| `scripts/install.sh` in an empty Ubuntu 24.04, as an ordinary user | Ready in 76 seconds. 130 MB of memory at rest, 141 MB after reading a scan |
| `scripts/ascend` start, status and stop, with one process and with two | Works, and CI repeats it. The first version of the second case did not: see the [log](../../IMPLEMENTATION-LOG.md) |
| Search by meaning with the real server and the real model | A file uploaded before it was switched on was ready 8.5 seconds after the start, the model's download included. A question in English found its Arabic page. The first try failed, and why is in the [log](../../IMPLEMENTATION-LOG.md) |
| 11,988 odd requests to every address of the API, as two people | No server error, after two causes were found and fixed: see [security](security.md) |
| Backup, a new database, restore, and the old one kept | Every table and file equal. A damaged backup was refused |
| The three n8n workflows in n8n 2.50.19 | A file entered the library in 0.5 s and was read in 1.6 s; plan and diagnosis came back; the same file twice was kept once; with ASCEND off, four tries and then a failure that is kept |
| 14,600 answers of one learner in a table of 314,619 | See [performance](performance.md) |

## Not tested

- A real phone, a real Windows computer, Safari and Firefox.
- Google Drive with a real account, and the online AI services. One local model was tried: [what it did](live-model.md).
- A screen reader used by a person who needs one.
- Real students. No learning result is claimed.
