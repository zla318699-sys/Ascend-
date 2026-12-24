# Performance

Measured on 2026-12-24 on version 2, with the browser and the server on the same Linux computer (4 processors, 16 GB, no graphics card, Chromium 143). The limits in the directive are a largest paint within 2.5 seconds, a response within 200 ms, a layout shift of at most 0.1 and 180 KB of script in gzip before the first screen. **No physical phone, no graphics card and no Windows computer was measured**, and there are no numbers from real visitors yet.

## In the browser, as a slow phone

A Pixel 7 screen, a processor held four times slower and a line held to slow 4G (563 ms for each request, 1.4 Mbit/s). These are values the browser itself reports, not estimates. "Whole" is when the heading is there and nothing in the window is still waiting.

| Page | Largest paint | Whole | Layout shift |
|---|---|---|---|
| **First visit ever**, sign-in, nothing stored, middle of seven | **2.00 s** (1.97 to 2.00) | 2.74 s | 0.0003 |
| Coming back: today | 0.84 s | 1.0 s | 0 |
| Coming back: study | 0.77 s | 1.9 s | 0 |
| Coming back: review | 0.82 s | 1.3 s | 0.002 |
| Coming back: your level | 0.80 s | 2.1 s | 0 |
| Coming back: plan | 0.87 s | 1.6 s | 0 |
| Coming back: library | 0.80 s | 1.4 s | 0 |
| Coming back: exams and readiness | 0.93 s | 1.5 s | 0 |
| Coming back: a lesson | 0.97 s | 2.1 s | 0.001 |
| Coming back: the studio | 0.90 s | 1.6 s | 0.036 |
| Coming back: a simulation | 0.94 s | 1.1 s | 0 |
| Coming back: the concept map | 0.85 s | 2.5 s | 0.004 |
| Coming back: notes | 0.85 s | 0.9 s | 0 |
| Coming back: the notebook of mistakes | 0.85 s | 1.5 s | 0 |
| Coming back: the memory palace | 0.88 s | 2.0 s | 0.011 |
| Coming back: the look studio | 1.10 s | 1.7 s | 0 |

**Read the largest paint with care.** On most pages the browser counts the shadow of the leaves, which lies over the whole window and is there early. "Whole" says more about waiting. On the first visit the greeting is there after 1.8 s, the plant after about 2.3 s, and the form can be used after 2.7 s.

| What was done | Slowest response |
|---|---|
| Typing in the sign-in form | 48 ms |
| Signing in | 56 ms |
| Writing, turning and grading a card | 96 ms |
| Changing the day of the plan | 136 ms |
| Opening the hours, closing them | 144 ms |
| Opening the search | 24 ms |
| Choosing an answer in practice, asking for the solution | 48 ms |
| Playing a simulation, changing its values | 40 ms |
| Folding the map, choosing a concept | 104 ms |
| Writing a note | 88 ms |
| Trying another room, another style | 176 ms, 40 ms |

### What the first round of this version found

The new look had made the app slower than the limits in three ways, and none of it could be seen on a fast computer.

| Found | Why | Now |
|---|---|---|
| Largest paint of a first visit at 3.6 s | The app's code had to arrive and run before anything was drawn, then the pictures were asked for | The greeting is in the page itself, and the pictures are AVIF: [decision 17](../adr/0017-the-welcome-is-in-the-page.md) |
| Fourteen pages moved by 0.10 to 0.39 while they filled | Late parts had no place of their own, or a smaller one | Each has its place from the start. `e2e/steady.spec.ts` opens 38 pages with answers that come late and in another order. The most is 0.08 |
| Trying another room took 328 ms, opening the hours 208 | The whole preview was drawn before the choice was shown, and every number and date made a formatter of its own | The preview follows the choice, and each kind of formatter is made once |

## Lighthouse 13.9

The middle of three runs on a phone and one on a desktop. On a phone Lighthouse calculates a slow line instead of using one.

| Page | Phone: score, before | Now | Largest paint | Blocking | Desktop: score | Largest paint |
|---|---|---|---|---|---|---|
| Sign-in | 96 | 99 | 2.1 s | 60 ms | 100 | 0.52 s |
| Today | 92 | 99 | 1.8 s | 119 ms | 100 | 0.62 s |
| Study | 90 | 99 | 1.7 s | 93 ms | 100 | 0.69 s |
| Review | 92 | 99 | 1.7 s | 117 ms | 100 | 0.50 s |
| A subject | 90 | 98 | 1.7 s | 149 ms | 100 | 0.47 s |
| Your level | 87 | 97 | 1.7 s | 177 ms | 100 | 0.41 s |
| Plan | 89 | 96 | 1.7 s | 204 ms | 100 | 0.40 s |

Accessibility is 100 on every page. Best practices is 100, and 96 on the sign-in page, because a visitor who is not signed in gets a 401 and the browser writes it in its console. The score is a calculation: it does not replace the table above, and neither replaces a real phone.

## What a page needs before its first word

Script in gzip, as the directive counts it, and what is really sent with Brotli, style and page included.

| Page | Script, gzip | Limit | Sent |
|---|---|---|---|
| Sign-in | 162 KB | 180 | 162 KB |
| Today | 175 KB | 180 | 174 KB |
| A lesson | 178 KB | 180 | 176 KB |

`npm run budget` fails in CI above the limit, when Three.js, charts, the map, the editor or PDF.js slip in, and when two files import each other. Until version 2 the script counted Brotli, which flatters by a tenth; counted in gzip, a lesson stood at 198 KB, so its drawings and its end are now fetched after its words. Five kilobytes are left on Today and two in a lesson.

Pictures: 264 files that weighed 8.8 MB as WebP weigh 3.6 MB as AVIF. The plant is 14 KB on a phone, where it was 78.

## 3D
