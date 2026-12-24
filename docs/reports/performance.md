# Performance

Measured on 2026-12-24 on version 2, with the browser and the server on the same Linux computer (4 processors, 16 GB, no graphics card, Chrome 159). The limits in the directive are a largest paint within 2.5 seconds, a response within 200 ms, a layout shift of at most 0.1 and 180 KB of script in gzip before the first screen. **No physical phone, no graphics card and no Windows computer was measured**, and there are no numbers from real visitors yet.

## In the browser, as a slow phone

A Pixel 7 screen, a processor held four times slower and a line held to slow 4G (563 ms for each request, 1.4 Mbit/s). These are values the browser itself reports, not estimates. "Whole" is when the heading is there and nothing in the window is still waiting.

| Page | Largest paint | Whole | Layout shift |
|---|---|---|---|
| **First visit ever**, sign-in, nothing stored, middle of seven | **1.98 s** (1.95 to 2.00) | 2.72 s | 0.0002 |
| Coming back: today | 0.87 s | 1.0 s | 0 |
| Coming back: study | 0.86 s | 2.1 s | 0 |
| Coming back: review | 0.85 s | 1.4 s | 0.002 |
| Coming back: your level | 0.81 s | 2.1 s | 0 |
| Coming back: plan | 0.92 s | 1.7 s | 0 |
| Coming back: library | 0.88 s | 1.5 s | 0 |
| Coming back: exams and readiness | 0.86 s | 1.5 s | 0 |
| Coming back: a lesson | 0.86 s | 1.8 s | 0.001 |
| Coming back: the studio | 0.86 s | 1.2 s | 0.036 |
| Coming back: a simulation | 0.86 s | 1.0 s | 0 |
| Coming back: the concept map | 0.82 s | 2.4 s | 0.004 |
| Coming back: notes | 0.86 s | 0.9 s | 0 |
| Coming back: the notebook of mistakes | 0.75 s | 1.4 s | 0 |
| Coming back: the memory palace | 0.92 s | 2.0 s | 0.011 |
| Coming back: the look studio | 1.08 s | 1.5 s | 0 |

**Read the largest paint with care.** On most pages the browser counts the shadow of the leaves, which lies over the whole window and is there early. "Whole" says more about waiting. On the first visit the greeting is there after 1.8 s, the plant after about 2.3 s, and the form can be used after 2.7 s. Version 1 drew everything at once, after 2.4 s: the greeting now comes earlier and the form a little later.

| What was done, in two rounds | Slowest response |
|---|---|
| Typing in the sign-in form | 48 ms |
| Signing in | 56 ms |
| Writing, turning and grading a card | 96 ms |
| Changing the day of the plan | 176 ms |
| Opening the hours, closing them | 144 ms |
| Opening the search | 32 ms |
| Choosing an answer in practice, asking for the solution | 48 ms |
| Playing a simulation, changing its values | 56 ms |
| Folding the map, choosing a concept | 104 ms |
| Writing a note | 88 ms |
| Trying another room, another style | 184 ms, 40 ms |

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

Five live scenes: the plant, the computer, the processor, the network and the palace. The photograph is on the page first. The model, 19 to 230 KB compressed, and Three.js, 266 KB, are fetched only on a device with a graphics card, four processors and 4 GB, without data saving.

Measured with software drawing, which the app itself would refuse, so the first column is about behaviour and not about speed:

| | Drawings | Main thread |
|---|---|---|
| Each of the five scenes, untouched for three seconds | 0 | 0 to 2% |
| The plant, scrolled out of the window | 0 | 0% |
| The processor while it is turned by hand | 2,100 in 80 frames | |
| The same after the hand let go | None after 1.7 seconds | |
| Ten pages without a scene, untouched | 0, and no frame is asked for | under 1% |

**Memory.** The same scene was opened and left twelve times. 13 graphics contexts were opened and 13 closed, and the page held 936 nodes and 289 listeners after the first time and after the twelfth. The heap went from 10.1 to 12.7 MB. A comparison of two pictures of it shows that what grew is code that the browser compiled: no shape, stuff or picture of a scene was left behind.

**Not known:** the frame rate on a real graphics card. There is none on this computer.

## The server

One learner with 14,600 answers over a year and 300 notes, in a table of 314,600 answers. Milliseconds, half of the requests and 95 in a hundred:

| Request | 50% | 95% |
|---|---|---|
| Who is signed in | 12 | 22 |
| Home | 73 | 93 |
| Your level | 40 | 47 |
| Am I ready? | 41 | 48 |
| The notebook of mistakes | 52 | 63 |
| What changed in the notes | 37 | 42 |
| Names for the search without a connection | 21 | 24 |
| Next practice question | 17 | 20 |
| Rebuild the plan | 56 | 62 |
| Reviews of today | 20 | 24 |
| Search in the text of files | 18 | 22 |

The notebook first took 116 and 289 ms, because it loaded every answer of four months to show forty. It reads only what decides now.

Thirty people opening the app in the same second, five requests each: 95 in a hundred are answered within 2.2 s by one process and within 1.3 s by two (`ASCEND_WORKERS=2`). Version 1 needed 1.5 and 1.0 s: Home does more now.

## Memory of the server

Measured on version 1, on an empty Ubuntu 24.04: ASCEND 130 MB at rest and 141 MB after reading a scanned page, PostgreSQL about 76 MB. Two processes take 287 MB at rest and 310 MB with a class of thirty. Reading a scan waits until 1.5 GB is free, and one file is read at a time.

Search by meaning, when it is switched on, brings the server from 133 MB to 625 MB as soon as it is first used. The first question after a start takes about a second, the next ones 4 ms.

## Run it again

The numbers above came from Playwright, Chromium's own protocol and Lighthouse against the production build. In the repository: `npm run budget` for the download, `npm run e2e` for what jumps, for the first visit, and for quick choices on a processor six times slower.
