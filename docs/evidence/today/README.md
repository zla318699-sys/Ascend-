# Today as an open book, and the rail: before and after

**Before** is commit `a778995`, where the lab and the paper were put on 0.4.0. Today and the rail are there as in 0.4.0. **After** is this branch. Both ran on one computer at the same time, each with its own server, on the same tables, so the two pictures in a row show the same made-up person at the same minute. The pictures were taken by a browser from the running app. Nothing on them was drawn by hand or put together.

The look was chosen by the owner on 27 December. [Why it is made this way](../../adr/0022-today-is-an-open-book.md).

## Today

| | Before | After |
|---|---|---|
| The first window of a phone, 390 x 844 | ![Before](before-phone-light.webp) | ![After](now-phone-light.webp) |
| By night | ![Before](before-phone-dark.webp) | ![After](now-phone-dark.webp) |
| The same phone when the browser takes a part of the window, 390 x 664 | ![Before](before-phone-low.webp) | ![After](now-phone-low.webp) |
| The first day of an account, with nothing in it yet | ![Before](before-phone-first-day.webp) | ![After](now-phone-first-day.webp) |
| The whole page on a phone | ![Before](before-phone-whole.webp) | ![After](now-phone-whole.webp) |
| A desktop, 1440 x 900 | ![Before](before-desktop-light.webp) | ![After](now-desktop-light.webp) |
| By night | ![Before](before-desktop-dark.webp) | ![After](now-desktop-dark.webp) |
| In English, where the window is seen from the other side | ![Before](before-desktop-english.webp) | ![After](now-desktop-english.webp) |
| The whole page on a desktop | ![Before](before-desktop-whole.webp) | ![After](now-desktop-whole.webp) |
| The first day on a desktop | ![Before](before-desktop-first-day.webp) | ![After](now-desktop-first-day.webp) |
| A tablet, 820 x 1180 | ![Before](before-tablet.webp) | ![After](now-tablet.webp) |

What the page says is the same, word for word: a test compares the open book with the tiles that the other eight styles keep, on twenty kinds of day, in both languages. What changed is where it stands.

![Six rooms, by day and by night](rooms.webp)

## The rail

| Before | After |
|---|---|
| ![Before](before-desktop-rail.webp) | ![After](now-desktop-rail.webp) |

A name stands under every picture, always, and the open place is filled. The rest is behind "more", in the same three groups as before.

![The rail in nine styles, by day and by night](rails.webp)

## What was measured

| | |
|---|---|
| Every word of Today against what is really drawn behind it, down to the end of the page, in six rooms, by day and by night, on a phone and on a desktop | 5.5 or more |
| The names of the ways, in nine styles, by day and by night, over Today and over a page of work | 5.5 or more |
| axe, on the same twelve looks of Today, and on the first day of an account and the day after it, by day and by night, in Arabic and in English, on a phone and on a desktop | no violation |
| The smallest letter of Today on a phone, and in the bar at its foot | 15 px |
| What waits today is in the first window, above the bar | on eight phones from 320 x 640 to 430 x 932, and on eight wide windows, in Arabic and in English |
| Today on a slow phone | can be used after 3.34 seconds, 3.15 before: [what the photograph costs](../../reports/performance.md#what-a-page-needs-before-its-first-word) |
| Letters of 200%, with a full day and long names | every word whole, nothing wider than the window, the button in the first window of a phone |

## The last run

Every check of CI, on commit `67189d7`, on 2026-12-28. The databases were made for this run and were empty. The commits after it change documents only. Nothing of the server has changed since [the lab and the paper](../lab/README.md#the-last-run), whose 399 tests in the Supabase lab were not run again.

| What | Command | Result | Record |
|---|---|---|---|
| The server, all of it, on new and empty databases | `uv run pytest` | **733 passed**, 10 skipped, 0 failed | [server.txt](tests/server.txt) |
| Every journey and every page on a phone | `npx playwright test --project=phone` | **306 passed**, 13 skipped, 0 failed | [phone.txt](tests/phone.txt) |
| The same on a desktop | `npx playwright test --project=desktop` | **300 passed**, 11 skipped, 0 failed | [desktop.txt](tests/desktop.txt) |
| Every page on a tablet | `npx playwright test --project=tablet` | **68 passed**, 2 skipped, 0 failed | [tablet.txt](tests/tablet.txt) |
| Units and engines in the browser | `npx vitest run` | **372 passed** | [web-unit.txt](tests/web-unit.txt) |
| Every component, in both languages, nine styles, day and night | `npm run build && npm run check` in `apps/storybook` | 32 stories in 288 looks, nothing found | [storybook.txt](tests/storybook.txt) |
| Design tokens are the generated ones, and every contrast holds | `node build.mjs && node --test` | **31 passed** | [ade.txt](tests/ade.txt) |
| Script before the first word of a page | `npm run budget` | 137 KB to sign in, 158 for Today as a book and 161 in tiles, 152 for a lesson, 164 for a lesson in its lab, 158 for the review | [budget.txt](tests/budget.txt) |
| Style and types on both sides, the published description of the API, tables that match the code | `eslint`, `tsc`, `ruff`, `mypy`, `export_openapi.py`, `alembic check` | no finding, nothing missing |  |
| Secrets in any commit, known holes in packages, patterns in the code | `gitleaks`, `npm audit`, `pip-audit`, `bandit`, `semgrep` | nothing found; one accepted advisory (Pillow, CVE-2026-137940) |  |

Skipped on purpose: nine tests of the server need the Supabase lab and run there, one asks an optional model of 130 MB. A rule about a wide page is not tested on a narrow one, and the other way round.

## What was not tried

- **A real phone.** The sizes, the touch and the slow line are the browser's own. No device was held in a hand.
- **Safari and Firefox.** Every picture and every test is from Chromium.
- **A person who listens instead of looks.** Names, order and states were tested as a screen reader is told them, and no screen reader was run.
- **The living plant on a real graphics card.** This computer draws it in software. Its button, its window and the way back were tried on a phone and on a desktop.
- **The trial online.** Nothing was published, and nothing on it was changed.
- **The drawings in Figma** still show Today in tiles and the rail with groups. ADE and the app are ahead of them.
