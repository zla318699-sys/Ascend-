# The lab and the paper on 0.4.0: before and after

**Before** is 0.4.0, commit `54f381d`. **After** is this branch. Both ran on one computer at the same time, each with its own server and its own new database, with a made-up person and the introductory lesson that ASCEND wrote. The pictures were taken by a browser from the running app. Nothing on them was drawn by hand or put together.

## The lesson on spanning tree

| | Before | After |
|---|---|---|
| A part is explained, on a phone | ![Before](before-phone-light-lesson-part.webp) | ![After](now-phone-light-lesson-part.webp) |
| Its question is open. Nothing of the scene speaks | ![Before](before-phone-light-lesson-question.webp) | ![After](now-phone-light-lesson-question.webp) |
| The answer was right | ![Before](before-phone-light-lesson-answer.webp) | ![After](now-phone-light-lesson-answer.webp) |
| By night | ![Before](before-phone-dark-lesson-part.webp) | ![After](now-phone-dark-lesson-part.webp) |
| On a desktop | ![Before](before-desktop-light-lesson-part.webp) | ![After](now-desktop-light-lesson-part.webp) |
| The question on a desktop | ![Before](before-desktop-light-lesson-question.webp) | ![After](now-desktop-light-lesson-question.webp) |

In 0.4.0 the experiment was the second tab on a phone. Now it is the place where the lesson happens. The words, the questions, the steps and the order of the lesson are the same.

## A card

| | Before | After |
|---|---|---|
| The question, on a phone | ![Before](before-phone-light-card-question.webp) | ![After](now-phone-light-card-question.webp) |
| What was written, the answer, and the four grades | ![Before](before-phone-light-card-answer.webp) | ![After](now-phone-light-card-answer.webp) |
| By night | ![Before](before-phone-dark-card-answer.webp) | ![After](now-phone-dark-card-answer.webp) |
| On a desktop | ![Before](before-desktop-light-card-answer.webp) | ![After](now-desktop-light-card-answer.webp) |

The row of pieces above the card is gone: the stack under the sheet is as thick as what is left, and the words above it say the number.

## What was measured

[Speed on a slow phone, and the weight of each page](../../reports/performance.md#what-a-page-needs-before-its-first-word). Words on the photographs and beside them, measured against what is really drawn behind them: at least 5.5 in the base look by day and by night, and at least 4.5 in the three looks of glass (`apps/web/e2e/photograph.spec.ts`). All 28 looks were measured once on a phone and once on a desktop. Under 5.5 was the filled button of one room (5.2, its accepted colour) and one mark on a phone (5.3 to 5.5).

## The last run

Every check of CI, on commit `5067088`, on 2026-12-28. The databases were made for this run and were empty. The commits after it change documents only. The server and the Supabase lab were run some commits earlier, and nothing of the server has changed since.

| What | Command | Result | Record |
|---|---|---|---|
| The server, all of it, on new and empty databases | `uv run pytest` | **733 passed**, 10 skipped, 0 failed | [server.txt](tests/server.txt) |
| Every journey and every page on a phone | `npx playwright test --project=phone` | **292 passed**, 9 skipped, 0 failed | [phone.txt](tests/phone.txt) |
| The same on a desktop | `npx playwright test --project=desktop` | **284 passed**, 9 skipped, 0 failed | [desktop.txt](tests/desktop.txt) |
| Every page on a tablet | `npx playwright test --project=tablet` | **68 passed**, 1 skipped, 0 failed | [tablet.txt](tests/tablet.txt) |
| Units and engines in the browser | `npx vitest run` | **322 passed** | [web-unit.txt](tests/web-unit.txt) |
| The server as on Supabase: its own database, pooler and file store | `infra/supabase/lab/test.sh` | **399 passed**, 6 skipped, 0 failed | [lab-server.txt](tests/lab-server.txt) |
| Every component, in both languages, nine styles, day and night | `npm run build && npm run check` in `apps/storybook` | 32 stories in 288 looks, nothing found | [storybook.txt](tests/storybook.txt) |
| Design tokens are the generated ones, and every contrast holds | `node build.mjs && node --test` | **29 passed** | [ade.txt](tests/ade.txt) |
| Script before the first word of a page | `npm run budget` | 137 KB to sign in, 155 for Today, 151 for a lesson, 164 for a lesson in its lab, 157 for the review | [budget.txt](tests/budget.txt) |
| Style and types on both sides, the published description of the API, tables that match the code | `eslint`, `tsc`, `ruff`, `mypy`, `export_openapi.py`, `alembic check` | no finding, nothing missing |  |
| Secrets in any commit, known holes in packages, patterns in the code | `gitleaks`, `npm audit`, `pip-audit`, `bandit`, `semgrep` | nothing found; one accepted advisory (Pillow, CVE-2026-137940) |  |

Skipped on purpose: nine tests of the server need the Supabase lab and run there, one asks an optional model of 130 MB. A rule about a wide page is not tested on a narrow one, and the other way round.

## What was not tried

- **A real phone.** The sizes, the touch and the slow line are the browser's own. No device was held in a hand, and no keyboard of a phone was opened over the field of a card.
- **Safari and Firefox.** Every picture and every test is from Chromium.
- **A person who listens instead of looks.** Names, order and states were tested as a screen reader is told them, and no screen reader was run.
- **A real file of the owner.** The two columns were tested with files that were made for it.
- **The trial online.** Nothing was published, and nothing on it was changed.
