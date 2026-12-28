# The last run

Every check of CI and a few more, on the delivery build of commit `8dc08b0`, on 2026-12-28. Each row has its raw record beside this page. The databases were made for this run and were empty. `7e4d393` and `f1416b6` are the two commits after it. Each corrects one test of the server, and nothing that is built.

| What | Command | Commit | Result | Record |
|---|---|---|---|---|
| The server, all of it, on new and empty databases | `uv run pytest` | `f1416b6` | **706 passed**, 10 skipped, 0 failed | [server.txt](server.txt) |
| Of these and of the browser tests: institutes and spaces stay apart | `test_isolation, test_two_institutes, test_access, spaces.spec` | `f1416b6` | 16 on the server and 6 in the browser passed | [server.txt](server.txt) |
| Of these: without a network | `test_memory, test_notes, review.spec, notes.spec, spaces.spec, today.spec` | `f1416b6` | 4 on the server and 12 in the browser passed | [server.txt](server.txt) |
| Of these: no answer reaches the browser before an attempt | `test_memory, test_learning, test_tutor, test_mistakes, review.spec, centre.spec` | `f1416b6` | 19 on the server and 8 in the browser passed | [server.txt](server.txt) |
| Every journey and every page on a phone | `npx playwright test --project=phone` | `8dc08b0` | **267 passed**, 7 skipped, 0 failed | [phone.txt](phone.txt) |
| The same on a desktop | `npx playwright test --project=desktop` | `8dc08b0` | **259 passed**, 7 skipped, 0 failed | [desktop.txt](desktop.txt) |
| Every page on a tablet | `npx playwright test --project=tablet` | `8dc08b0` | **62 passed**, 1 skipped, 0 failed | [tablet.txt](tablet.txt) |
| Units, the 22 simulations and the engines in the browser | `npx vitest run` | `8dc08b0` | **271 passed** | [web-unit.txt](web-unit.txt) |
| Design tokens are the generated ones, and every contrast holds | `node build.mjs && node --test` | `8dc08b0` | **25 passed** | [ade.txt](ade.txt) |
| Style and types, both sides | `npm run lint && npm run typecheck; ruff check . && ruff format --check . && mypy ascend` | `8dc08b0` | no finding, no error |  |
| The published description of the API, and tables that match the code | `export_openapi.py; alembic check` | `8dc08b0` | the same, nothing missing |  |
| Script before the first page, 180 KB at most | `npm run budget` | `8dc08b0` | 157 KB to sign in, 177 for Today, 178 for a lesson | [budget.txt](budget.txt) |
| Every component, in both languages, nine styles, day and night | `npm run build && npm run check (apps/storybook)` | `8dc08b0` | 32 stories in 288 looks, nothing found | [storybook.txt](storybook.txt) |
| The server as on Supabase: its own database, pooler and file store, and the update of the tables from 0004 to 0007 | `infra/supabase/lab/test.sh` | `7e4d393` | **398 passed**, 6 skipped, 0 failed | [lab-server.txt](lab-server.txt) |
| Signing up, files, reviews and the installed app as on Vercel: two containers that are frozen between requests | `infra/supabase/lab/serve.sh; playwright closed gate library review` | `8dc08b0` | **20 passed**, 1 skipped, 0 failed | [lab-browser.txt](lab-browser.txt) |
| The start command, with one process and with two | `scripts/ascend start && status && stop` | `8dc08b0` | starts, answers 0.4.0, stops | [start-command.txt](start-command.txt) |
| 0.3.1, the published version, on the tables of 0.4.0, as between the two steps of publishing: its own tests of the server | `pytest tests/api of 0.3.1, on databases at step 0007` | `8dc08b0` | **301 passed**, 9 skipped, 0 failed | [old-on-new.txt](old-on-new.txt) |
| Secrets in any commit, known holes in packages, patterns in the code | `gitleaks, pip-audit, npm audit, bandit, semgrep` | `8dc08b0` | nothing found; one accepted advisory (Pillow, CVE-2026-137940) | [scans.txt](scans.txt) |
| Pull request 7 and then 0.4.0 on `main`, in a copy | `git merge` | `8dc08b0` | no conflict, and the result is 0.4.0 file for file | [merge.txt](merge.txt) |

## Skipped, and why

- Ten of the server: nine need Supabase’s laboratory and run there, and one asks the real model of the optional search by meaning, which needs a download of 130 MB.
- Seven on the phone, seven on the desktop, one on the tablet: a rule about a wide page is not tested on a narrow one, and the other way round, and pictures of the looks are compared on one size only.

## Not run, and why

| | Why |
|---|---|
| A real phone, installing on Android, an Android keyboard | There is none here |
| A real graphics card, a real screen reader, Safari and Firefox | There is none here, or no engine of it |
| The owner’s study files | They never enter a repository or a test. The owner puts one in by hand |
| Schemathesis, thousands of odd requests | It was run by hand on version 1. The addresses that are new since then have their own tests |
| GitHub’s own machines | They run the same by themselves when the branch is opened as a draft |
