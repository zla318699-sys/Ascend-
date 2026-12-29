# The three screens in use: before and after, and ten minutes on a phone

**Before** is commit `54f381d`, version 0.4.0 as a whole. **After** is this branch, on commit `9e6508d`. The walks were recorded on `d017ae3` and walked again on `9e6508d`: each of the 40 moments shows the same, apart from the hours in the plan and where a frame was on its way. The corrections between the two show in other moments: opening the app anew without a network, an exam of a long name, a paper that is still open, and notes. Each ran with its own server on the same tables. Every walk had a made-up learner of its own, all with the same day: seven cards due, a lesson on spanning tree half way through, an exam in a week. A finger was sent to the page as a phone sends it, and the browser gave out every frame that it drew, about sixty in a second.

The recordings are not kept in the repository. The owner has them: one for each screen on a phone, and one on a computer. The pictures here are moments of the same walks, as the browser drew them. On the last one, which puts four corrections side by side, a grey box stands where the keyboard would be. In the recordings the round mark shows where the finger was, and the strip above says what is happening. Neither is a part of the app.

The browser drew without a graphics card. That a movement is smooth here does not prove it on a phone.

## The lesson

| | Before | After |
|---|---|---|
| A part opens | ![Before](before-lesson-part.webp) | ![After](now-lesson-part.webp) |
| The experiment | ![Before](before-lesson-experiment.webp) | ![After](now-lesson-experiment.webp) |
| A cable is cut. The lab asks first | A list of steps that runs by itself | ![After](now-lesson-asked.webp) |
| The question. What was explained is hidden | ![Before](before-lesson-question.webp) | ![After](now-lesson-question.webp) |
| What was right, what is missing, and the source | ![Before](before-lesson-marked.webp) | ![After](now-lesson-marked.webp) |

## Today

| | Before | After |
|---|---|---|
| The app opens | ![Before](before-today-first.webp) | ![After](now-today-first.webp) |
| The day in its order | ![Before](before-today-day.webp) | ![After](now-today-day.webp) |

## The review

| | Before | After |
|---|---|---|
| A question, and nothing of its answer | ![Before](before-review-question.webp) | ![After](now-review-question.webp) |
| What was written, beside the answer | ![Before](before-review-answer.webp) | ![After](now-review-answer.webp) |
| The network is gone | ![Before](before-review-offline.webp) | ![After](now-review-offline.webp) |

## What was corrected on the way

Using them, and running every check once more in the evening, found sixteen things that no test had said before. [Each with how it was found and what was wrong](../../../IMPLEMENTATION-LOG.md#what-was-found-by-using-the-three-screens-for-ten-minutes). Each has a test that failed first.

Before is here the state after Today was opened as a book, commit `57406d2`.

![Four of them, before and after](corrected.webp)

## Ten minutes on a phone, tried here first

The owner will do this on a real phone. This is what a browser said that is set as one.

| What | What was tried | What came of it |
|---|---|---|
| Install | Chromium was asked whether the app can be installed, and the button in the settings was looked for | It can, and the button is there. The icon on a real home screen was not seen |
| Write in Arabic | Letter by letter, as a keyboard composes them: in the answer of a lesson, on a card, to the tutor, and in the title and the text of a note. On a card also with the window as low as a keyboard leaves it | Every letter arrived once. The button is in the window, and one press is enough |
| Turn the network off and on | In the middle of a step of the lesson, of a card, and of a cold start | The lab and the cards go on. Today opens. A card that was graded is not asked again when the app is closed and opened. What was given meanwhile is sent once: one answer took the attempts from nine to ten, two cards the reviews from one to three. A step of the lesson that is pressed without a network waits about 18 seconds, says so, and keeps what was written |
| Change the account | Out and in as somebody else on the same device, with reviews still waiting | The second person sees nothing of the first. The reviews were sent before, or named |
| Update | An app that was opened with 0.3.1 while this version took its place | It goes on, says that there is a newer one, and changes with one press. Still signed in, and a review that waited arrives |

## What was measured

On `9e6508d`, and on `54f381d` where it says before. The cards were asked through the same request that the app sends.

| | |
|---|---|
| The very words of a card, written back, for 48 ideas | "known" is suggested for 48, and was for 24. Something is called missing in none, and was in 31 |
| A press on a button with the keyboard open, in five sizes of a phone | arrives in five, and in one before |
| Script before the first word: Today, a lesson, a lesson in its lab, the review | 158, 152, 164.6 and 159 KB, of 165 and of 180 for the review |
| Words that lie on others in the lab, for three switches as the root, three cables asked about and cut, and three sizes | none |

## The last run

Every check of CI, on commit `9e6508d`, on 2026-12-28. The databases were made for this run and were empty. The commits after it change documents only.

| What | Command | Result | Record |
|---|---|---|---|
| The server, all of it, on new and empty databases | `uv run pytest` | **734 passed**, 10 skipped, 0 failed | [server.txt](tests/server.txt) |
| Every journey and every page on a phone | `npx playwright test --project=phone` | **322 passed**, 14 skipped, 0 failed | [phone.txt](tests/phone.txt) |
| The same on a desktop | `npx playwright test --project=desktop` | **309 passed**, 19 skipped, 0 failed | [desktop.txt](tests/desktop.txt) |
| Every page on a tablet | `npx playwright test --project=tablet` | **68 passed**, 2 skipped, 0 failed | [tablet.txt](tests/tablet.txt) |
| Units and engines in the browser | `npx vitest run` | **377 passed** | [web-unit.txt](tests/web-unit.txt) |
| The server as on Supabase: its own database, pooler and file store | `infra/supabase/lab/test.sh` | **400 passed**, 6 skipped, 0 failed | [lab-server.txt](tests/lab-server.txt) |
| Signing up, files, reviews and the installed app as on Vercel, on two containers that are frozen between requests | `infra/supabase/lab/serve.sh` | **30 passed**, 1 skipped, 0 failed | [lab-served.txt](tests/lab-served.txt) |
| Every component, in both languages, nine styles, day and night | `npm run build && npm run check` in `apps/storybook` | 32 stories in 288 looks, nothing found | [storybook.txt](tests/storybook.txt) |
| Design tokens are the generated ones, and every contrast holds | `node build.mjs && node --test` | **31 passed** | [ade.txt](tests/ade.txt) |
| Script before the first word of a page | `npm run budget` | 137 KB to sign in, 158 for Today as a book and 161 in tiles, 152 for a lesson, 164.6 for a lesson in its lab, 159 for the review | [budget.txt](tests/budget.txt) |
| Style and types on both sides, the published description of the API, tables that match the code | `eslint`, `tsc`, `ruff`, `mypy`, `export_openapi.py`, `alembic check` | no finding, nothing missing |  |
| Secrets in any commit, known holes in packages, patterns in the code | `gitleaks`, `npm audit`, `pip-audit`, `bandit`, `semgrep` | nothing found; one accepted advisory (Pillow, CVE-2026-137940) |  |

Skipped on purpose: nine tests of the server need the Supabase lab and run there, one asks an optional model of 130 MB. A rule about a wide page is not tested on a narrow one, and the other way round.

## What was not tried

- **A real phone.** Not its keyboard, its icon, its notch, its battery or its speed.
- Safari and Firefox. Every picture, recording and test is from Chromium.
- A screen reader at work. Names, order and what is announced were checked, not heard.
- A graphics card. The movement was drawn by software.
- A line that is bad and not gone: lost packets, a change from Wi-Fi to the phone's own network. Off, on, slow and refused were tried.
