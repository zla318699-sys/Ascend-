# Performance

Measured on 2026-12-23, with the browser and the server on the same Linux computer (4 processors, 16 GB, no graphics card, Chromium 143). The limits in the brief are a largest paint within 2.5 seconds, a response within 200 ms and a layout shift of at most 0.1. **No physical phone and no Windows computer was measured.**

## In the browser, as a slow phone

A Pixel 7 screen, a processor held four times slower and a line held to slow 4G (563 ms for each request, 1.4 Mbit/s). These are values the browser itself reports, not estimates.

| Page | Largest paint | Layout shift |
|---|---|---|
| **First visit ever**, sign-in, nothing stored | **2.41 s** (middle of seven: 2.40 to 2.52) | 0.0005 |
| Coming back: today | 1.11 s | 0 |
| Coming back: study | 2.00 s | 0 |
| Coming back: review | 1.38 s | 0.002 |
| Coming back: your level | 2.02 s | 0 |
| Coming back: plan | 1.44 s | 0 |
| Coming back: library | 1.41 s | 0 |

The first visit is close to the limit, not comfortably under it. Counting the round before this one, whose middle was 2.44 s, three visits of fourteen were above 2.5 s, the slowest at 2.55 s.

| What was done | Slowest response |
|---|---|
| Typing in the sign-in form | 32 ms |
| Signing in | 56 ms |
| Writing, turning and grading a card | 64 ms |
| Changing the day of the plan, opening the hours | 104 ms |
| Choosing an answer in practice | 24 ms |
| Changing the room | 112 ms |

## Lighthouse 13.9

The middle of three runs for each page. On a phone Lighthouse calculates a slow line instead of using one, and its paint times are higher than those the browser measured above.

| Page | Phone: score | Largest paint | Blocking | Desktop: score | Largest paint |
|---|---|---|---|---|---|
| Sign-in | 96 | 2.8 s | 86 ms | 100 | 0.66 s |
| Today | 92 | 3.0 s | 246 ms | 100 | 0.73 s |
| Study | 90 | 3.4 s | 164 ms | 100 | 0.77 s |
| Review | 92 | 3.3 s | 113 ms | 100 | 0.74 s |
| A subject | 90 | 3.4 s | 163 ms | 100 | 0.78 s |
| Your level | 87 | 3.3 s | 266 ms | 100 | 0.73 s |
| Plan | 89 | 3.4 s | 197 ms | 100 | 0.77 s |

Accessibility is 100 on every page. Best practices is 100, and 96 on the sign-in page, because a visitor who is not signed in gets a 401 and the browser writes it in its console.

## What the first visit downloads

| | Before | Now |
|---|---|---|
| Script, style and page, compressed | 1,944 KB, sent uncompressed | 143 KB |
| Largest paint on the slow phone, by Lighthouse | 13.3 s | 2.8 s |

How: [decision 11](../adr/0011-a-small-first-visit.md). `npm run budget` fails in CI above 180 KB.

## The server

One learner with 14,600 answers over a year, in a table of 314,619. Milliseconds, half of the requests and 95 in a hundred:

| Request | 50% | 95% |
|---|---|---|
| Who is signed in | 9 | 11 |
| Home | 52 | 60 |
| Your level | 41 | 45 |
| Next practice question | 13 | 14 |
| Rebuild the plan | 44 | 45 |
| Reviews of today | 18 | 20 |
| Search | 15 | 16 |

Thirty people opening the app in the same second, five requests each: 95 in a hundred are answered within 1.5 s by one process (148 MB) and within 1.0 s by two (310 MB, `ASCEND_WORKERS=2`). At rest they take 124 MB and 287 MB.

## Memory

On an empty Ubuntu 24.04: ASCEND 130 MB at rest and 141 MB after reading a scanned page, PostgreSQL about 76 MB. Reading a scan waits until 1.5 GB is free, and one file is read at a time.

Search by meaning, when it is switched on, brings the server from 133 MB to 625 MB as soon as it is first used. The first question after a start takes about a second, the next ones 4 ms.

## 3D

The plant and the computer are drawings first. The 3D file, 217 KB compressed, is fetched only on a device with a graphics card, four processors and 4 GB, without data saving. The scene paints when something changes and then rests: it uses nothing while it is looked at. Frame rate on a real graphics card was not measured, because this computer has none.

## Run it again

The numbers above came from Playwright and Lighthouse against the production build. In the repository: `npm run budget` for the download, `npm run e2e` for quick choices on a processor six times slower.
