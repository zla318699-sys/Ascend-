# Performance

Measured on 2026-12-28 on the delivery build of 0.4.0 and, minutes apart, on 0.3.1 beside it, over the same made-up data. Browser and server are on one Linux computer (4 processors, 16 GB, no graphics card, Chrome 159). The limits in the directive are a largest paint within 2.5 seconds, a response within 200 ms, a layout shift of at most 0.1 and 180 KB of script. **All of this is a laboratory.** Nobody’s real use was measured, and no real phone. [The raw measures](../evidence/v4/measures/README.md).

## In the browser, as a slow phone

A Pixel 7 screen, a processor held four times slower and a line held to slow 4G (563 ms for each request, 1.4 Mbit/s). These are values the browser itself reports, not estimates. "Whole" is when the heading is there and nothing in the window is still waiting.

| Page | Largest paint, 0.3.1 | Now | Can be used, 0.3.1 | Now | Whole, 0.3.1 | Now | Layout shift now |
|---|---|---|---|---|---|---|---|
| **First visit ever**, sign-in, nothing stored, middle of seven | 1.94 s (1.91 to 1.96) | **1.93 s (1.92 to 1.97)** | 2.55 s | **2.50 s** | 2.58 s | 2.52 s | 0.0004 |
| Coming back: today, middle of three | 0.67 s | 0.68 s | 0.78 s | 0.79 s | 0.78 s | 0.79 s | 0.000 |
| Coming back: a lesson, middle of three | 0.70 s | 0.69 s | 1.29 s | 1.27 s | 1.29 s | 1.27 s | 0.000 |
| Coming back: study, middle of three | 0.69 s | 0.73 s | 1.89 s | 1.91 s | 1.89 s | 1.91 s | 0.000 |
| Coming back: library, middle of three | 0.73 s | 0.78 s | 0.70 s | 0.75 s | 1.29 s | 1.35 s | 0.000 |
| Coming back: review, middle of three | 0.74 s | 0.73 s | 0.71 s | 0.71 s | 1.29 s | 1.29 s | 0.000 |
| Coming back: exams, middle of three | 0.71 s | 0.72 s | 0.69 s | 0.69 s | 1.29 s | 1.31 s | 0.000 |
| Coming back: plan, middle of three | 0.71 s | 0.73 s | 1.34 s | 1.36 s | 1.34 s | 1.36 s | 0.000 |
| Coming back: ask, middle of three | 0.74 s | 0.74 s | 0.72 s | 0.70 s | 0.72 s | 1.28 s | 0.000 |
| Coming back: your level, middle of three | 0.70 s | 0.70 s | 1.25 s | 1.24 s | 1.92 s | 1.90 s | 0.000 |
| Coming back: the lessons of a subject, middle of three | 0.74 s | 0.72 s | 1.30 s | 1.25 s | 1.36 s | 1.32 s | 0.000 |
| Coming back: the concept map, middle of three | 0.71 s | 0.76 s | 1.27 s | 1.31 s | 2.20 s | 1.94 s | 0.000 |
| Coming back: the notebook of mistakes, middle of three | 0.72 s | 0.73 s | 0.69 s | 1.32 s | 1.39 s | 1.32 s | 0.000 |
| Coming back: the studio, middle of three | 0.83 s | 0.78 s | 1.28 s | 0.73 s | 1.28 s | 0.84 s | 0.000 |
| Coming back: a simulation, middle of three | 0.76 s | 0.75 s | 0.72 s | 0.71 s | 0.86 s | 0.84 s | 0.004 |
| Coming back: the memory palace, middle of three | 0.74 s | 0.72 s | 0.70 s | 1.88 s | 0.70 s | 1.88 s | 0.000 |
| Coming back: the look studio, middle of three | 0.84 s | 0.88 s | 0.78 s | 0.82 s | 1.05 s | 1.53 s | 0.000 |
| Coming back: notes, middle of three | 0.83 s | 0.81 s | 0.80 s | 0.78 s | 0.87 s | 0.85 s | 0.000 |

**Read the largest paint with care.** On most pages the browser counts the shadow of the leaves, which lies over the whole window and is there early. "Can be used" is when the button or the field that the page is for is there and enabled, and "whole" is when nothing in the window is still waiting. Both say more. On the first visit the first words are there after 1.80 s (0.3.1: 1.79 s).

A page that was opened once gives a rough number: one opening of the same page differs from the next by a few tenths of a second.

**Slower than 0.3.1 on this line**, by more than 0.3 s until they are whole: ask (0.7 s, now 1.3), the memory palace (0.7 s, now 1.9), the look studio (1.0 s, now 1.5). They bring more from the server than before. The palace keeps names and places there now, and can ask for them only when it knows the subject, one round trip later. **Faster** by as much: the studio (1.3 s, now 0.8).

| What was done | Slowest response |
|---|---|
| Opening the search | 24 ms |
| A lesson: opening the experiment beside the text | 72 ms |
| A lesson: "I understand, ask me" | 40 ms |
| Writing an answer | 16 ms |
| The plan: another day | 56 ms |
| The plan: opening the hours | 80 ms |
| A simulation: the next step | 32 ms |
| A simulation: play | 24 ms |
| Finding an idea on the map | 24 ms |
| Finding a subject in the library | 56 ms |
| A new note | 24 ms |
| Writing in it | 40 ms |
| Trying another room | 80 ms |
| Trying another style | 48 ms |

### What version 0.4.0 found

| Found | Why | Now |
|---|---|---|
| Study kept a slow phone busy for 427 ms while it opened | To find the simulation of an idea it built 140 search expressions | 92 ms, where 0.3.1 has 94: one look at each letter, and what was found is remembered |
| Seven pages moved by up to 167 pixels when one certain answer came last, and Study showed another lesson first | The test that opens pages with late answers had always made the same ones late | Each answer is held back once, and a page waits for what decides its shape: `e2e/steady.spec.ts` |
| The introductions in the library came 0.6 s after everything else on a slow line | They were asked for after the subjects had come | All of it is asked for at once |

### What version 3 found

| Found | Why | Now |
|---|---|---|
| The way in could be used after 3.2 s of a first visit instead of 2.7 | It had been given a file of its own, which makes every other page lighter. But the file was asked for by the code, one round trip after everything else | The page itself asks for it, when nobody has been here before, and for the shadow on the wall before both: 2.6 s. A test holds the code back and looks for the file (`e2e/first.spec.ts`) |

### What the first round of version 2 found

The new look had made the app slower than the limits in three ways, and none of it could be seen on a fast computer.

| Found | Why | Now |
|---|---|---|
| Largest paint of a first visit at 3.6 s | The app's code had to arrive and run before anything was drawn, then the pictures were asked for | The greeting is in the page itself, and the pictures are AVIF: [decision 17](../adr/0017-the-welcome-is-in-the-page.md) |
| Fourteen pages moved by 0.10 to 0.39 while they filled | Late parts had no place of their own, or a smaller one | Each has its place from the start. `e2e/steady.spec.ts` opens 38 pages with answers that come late and in another order. The most is 0.08 |
| Trying another room took 328 ms, opening the hours 208 | The whole preview was drawn before the choice was shown, and every number and date made a formatter of its own | The preview follows the choice, and each kind of formatter is made once |

## Lighthouse 13.9

The middle of three runs on a phone and one on a desktop. On a phone Lighthouse calculates a slow line instead of using one.

| Page | Phone: score, version 3 | Now | Largest paint | Blocking | Desktop: score | Largest paint |
|---|---|---|---|---|---|---|
| Sign-in | 99 | 99 | 2.1 s | 30 ms | 100 | 0.52 s |
| Today | 99 | 99 | 1.1 s | 102 ms | 100 | 0.43 s |
| Study | 100 | 99 | 1.1 s | 143 ms | 100 | 0.28 s |
| Review | 99 | 100 | 1.1 s | 88 ms | 100 | 0.28 s |
| A subject | 99 | 100 | 1.1 s | 88 ms | 100 | 0.28 s |
| Your level | 99 | 99 | 1.1 s | 98 ms | 100 | 0.47 s |
| Plan | 99 | 99 | 1.1 s | 130 ms | 100 | 0.45 s |

Accessibility is 100 on every page. On the way to this version the plan had 96: a sentence was too pale, and [that led to four more](accessibility.md#what-version-040-found-and-put-right). Best practices is 100, and 96 on the sign-in page, because a visitor who is not signed in gets a 401 and the browser writes it in its console. The score is a calculation: it does not replace the table above, and neither replaces a real phone.

## What a page needs before its first word

Script in gzip, as the directive counts it, and what is really sent with Brotli, style and page included.

| Page | Script, gzip | Limit | Sent |
|---|---|---|---|
| Sign-in | 157 KB | 180 | 161 KB |
| Today | 177 KB | 180 | 179 KB |
| A lesson | 178 KB | 180 | 180 KB |

`npm run budget` fails in CI above the limit, when Three.js, charts, the map, the editor or PDF.js slip in, and when two files import each other. Until version 2 the script counted Brotli, which flatters by a tenth; counted in gzip, a lesson stood at 198 KB, so its drawings and its end are now fetched after its words. Three kilobytes are left on Today and two in a lesson.

**On top of 0.4.0** ([decision 21](../adr/0021-a-page-weighs-what-it-is-made-of.md)). The check had not counted the review, nor what the lab of a lesson is made of. It counts five pages now.

| Page | 0.4.0 | Now | Limit |
|---|---|---|---|
| Sign-in, with its form | 160 KB | 137 KB | 180 |
| Today | 177 KB | 155 KB | 165 |
| A lesson | 178 KB | 151 KB | 165 |
| A lesson in its lab | 192 KB when it was put on 0.4.0 | 164 KB | 165 |
| Review | 191 KB | 157 KB | 180 |

And what that is worth on a phone with a slow line (the Pixel 7 of the first table: a processor four times slower, 563 ms for each request, 1.4 Mbit/s), with nothing kept on it. The middle of three, 0.4.0 and this version one after the other on one computer.

| Page | Can be used: 0.4.0 | now | Moved while it filled: 0.4.0 | now | Fetched: 0.4.0 | now |
|---|---|---|---|---|---|---|
| Sign-in | 2.49 s | 2.36 s | 0 | 0 | 322 KB | 266 KB |
| Today | 3.46 s | 3.33 s | 0 | 0 | 371 KB | 315 KB |
| A lesson | 4.61 s | 3.77 s | 0.142 | 0 | 403 KB | 341 KB |
| The lesson on spanning tree, now in its lab | 4.60 s | 4.55 s | 0.002 | 0 | 403 KB | 363 KB, the first photograph among them |
| Review | 3.88 s | 3.61 s | 0 | 0 | 366 KB | 309 KB |

The lines of a lesson were set twice in 0.4.0, once in the letters of the device and again when the letters for reading had come. They are asked for by the page itself now.

**Today as an open book** ([decision 22](../adr/0022-today-is-an-open-book.md)). The same phone and the same made-up person, on the commit before the book and on this one. The published site speaks HTTP/2 and the server on this computer HTTP/1.1, so both were measured.

| Page | Can be used: before | now | Over HTTP/2: before | now | Fetched before it: before | now |
|---|---|---|---|---|---|---|
| Today in the house style | 3.37 s | 3.58 s | 3.15 s | 3.34 s | 315 KB | 337 KB, the photograph among them |
| Today in one of the other styles | | | 3.70 s | 3.73 s | 337 KB | 345 KB |
| A lesson in its lab | 4.56 s | 4.56 s | 4.12 s | 4.11 s | 363 KB | 363 KB |

A lesson, the review and signing in are as they were, to a hundredth of a second. Nothing moves while a page fills. The fifth of a second on Today is what the photograph costs, 16 KB: it is there with the first words. On the whole Today fetches 338 KB on a phone, where it was 398, because the small objects of the tiles are gone.

The first build of the book was half a second slower than that. Its style was asked for when the code had run, and nothing is drawn before a style has come. The page asks for it with the code now. The eight other styles still ask for theirs that late, as in 0.4.0, on every page: half a second could be won there.

Script in gzip: 158 KB for the book and 161 for the tiles, of 165. The other pages are as in the table above, or one more.

Pictures: 264 files that weighed 8.8 MB as WebP weigh 3.6 MB as AVIF. The plant is 14 KB on a phone, where it was 78.

## What version 3 fetches later

The drawings (43.5 KB) come when the first of them is about to be seen, the working signs (10.5 KB) with the first wait, the light around a question (12.8 KB) with the first question, the glass of the break (4 KB, and Three.js) with the first break. Letters: 100 KB on a first visit, where it was 103. A lesson adds 32 KB of them once.

## 3D

Five live scenes: the plant, the computer, the processor, the network and the palace. The photograph is on the page first. The model, 19 to 230 KB compressed, and Three.js, 266 KB, are fetched only on a device with a graphics card, four processors and 4 GB, without data saving.

Measured with software drawing, which the app itself would refuse, so the first column is about behaviour and not about speed:

| | Drawings | Main thread |
|---|---|---|
| Each of the five scenes, untouched for three seconds, again on 0.4.0 | 0 | 0 to 1.3% |
| The plant, scrolled out of the window | 0 | 0% |
| The processor while it is turned by hand | 2,100 in 80 frames | |
| The same after the hand let go | None after 1.7 seconds | |
| Ten pages without a scene, untouched | 0, and no frame is asked for | under 1% |

**Memory**, on 0.4.0. The same scene was opened and left twelve times. 13 graphics contexts were opened and 13 closed, and the page held 1967 nodes and 365 listeners after the first time and after the twelfth. The heap went from 12.0 to 15.2 MB. On version 3 a comparison of two pictures of it showed that what grew is code that the browser compiled: no shape, stuff or picture of a scene was left behind.

**Not known:** the frame rate on a real graphics card. There is none on this computer.

## The server

One learner with 14,600 answers over a year and 300 notes, in a table of 314,600 answers. Milliseconds, half of the requests and 95 in a hundred:

| Request | 0.3.1: 50%, 95% | Now: 50%, 95% |
|---|---|---|
| Who is signed in | 7, 8 | 7, 8 |
| Home | 39, 51 | 40, 51 |
| Your level | 22, 26 | 37, 43 |
| Am I ready? | 22, 24 | 25, 28 |
| The notebook of mistakes | 38, 40 | 47, 53 |
| The plan | 14, 16 | 16, 21 |
| What was missed, and where it could go |  | 14, 15 |
| The lessons of a subject | 8, 9 | 13, 16 |
| The palace |  | 7, 8 |
| What changed in the notes | 24, 26 | 23, 26 |
| Names for the search without a connection | 13, 14 | 13, 14 |
| Next practice question | 9, 9 | 10, 12 |
| Rebuild the plan | 31, 35 | 35, 40 |
| Reviews of today | 12, 13 | 11, 13 |
| Reviews for a day without a network |  | 13, 14 |
| Search in the text of files | 10, 12 | 10, 12 |

The notebook first took 116 and 289 ms, because it loaded every answer of four months to show forty. It reads only what decides now.

Thirty people opening the app in the same second, five requests each, against one process: 95 in a hundred are answered within 1.4 s, and by 0.3.1 beside it within 1.4 s. On an earlier day, with version 3, it was 2.2 s, and 1.3 s with two processes (`ASCEND_WORKERS=2`).

## Memory of the server

Measured on version 1, on an empty Ubuntu 24.04: ASCEND 130 MB at rest and 141 MB after reading a scanned page, PostgreSQL about 76 MB. Two processes take 287 MB at rest and 310 MB with a class of thirty. Reading a scan waits until 1.5 GB is free, and one file is read at a time.

Search by meaning, when it is switched on, brings the server from 133 MB to 625 MB as soon as it is first used. The first question after a start takes about a second, the next ones 4 ms.

## Run it again

The numbers above came from Playwright, Chromium's own protocol and Lighthouse against the production build. In the repository: `npm run budget` for the download, `npm run e2e` for what jumps, for the first visit, and for quick choices on a processor six times slower.
