# What impeccable found, and what became of it

[impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0, skill 4.13.20, engine 0.1.55) is a skill for reviewing an interface: a detector that reads rendered pages, an audit of what can be measured, and a critique of what can only be judged. The owner asked for it on the whole app. It ran on 2026-12-24 and 25, on `083bc07` (version 0.2.0) and on version 0.3.0, and its detector and audit again on 2026-12-25 on version 0.4.0, each time on 41 pages, on a phone (390 px) and a desktop (1280 px), by day and by night, with fictional people. Its telemetry and its update check were off.

## Audit

What can be measured. Each line is scored from 0 to 4.

| # | Dimension | 0.2.0 | 0.3.0 | 0.4.0 | What decided it |
|---|---|---|---|---|---|
| 1 | Accessibility | 2 | 3 | 3 | The names on the floating bar fell to 3.3:1 over a dark tile, on every page. Now 4.5:1 or more over every colour of every room, held by a test. No screen reader user has tried it yet, so it is not a 4. **0.4.0:** Unchanged: no screen reader user has tried it yet. The bar was readable over the tiles of its own room only. In the look studio those of the other rooms pass under it, and there Snow White fell to 4.25:1. Now 4.5:1 over all of them |
| 2 | Performance | 3 | 3 | 3 | First files of 161, 174 and 178 KB of 180, largest paint in the lab under 2.5 s. Nothing is known from real phones in the field. **0.4.0:** Unchanged: 157, 177 and 178 KB of 180, and still nothing from a real phone |
| 3 | Theming | 4 | 4 | 4 | Every colour, radius, shadow and time comes from ADE; six rooms, nine styles, two modes, all measured. **0.4.0:** The same rule for 108 looks |
| 4 | Responsive | 3 | 4 | 4 | At 390 px, at 320 px, and with letters twice as large, no page is wider than its window and no name is cut: a test of every page. Before, 15 pages could be pushed sideways with large letters, file names broke, a title was cut in its button, and dates were cut. **0.4.0:** **The 4 of 0.3.0 was too high.** With letters twice as large a picture lay on words on 19 of 29 pages, and the test looked only at widths. It looks at pictures, corner buttons and broken words now, at 390 and 320 px |
| 5 | Implementation integrity | 3 | 4 | 4 | A system of its own, used everywhere. What is left of the detector's list is meant, or is a false alarm; both are explained below. **0.4.0:** The same system. Heads, rows and words that wait have one rule each |
| | **Total** | **15 / 20, good** | **18 / 20, excellent** | **18 / 20** | |

## Critique

⚠️ DEGRADED: single-context (sub-agents are started here only when the owner asks for them, so one reader did both parts; the detector's first counts were already seen when the review by eye was finished)

| # | Heuristic | 0.2.0 | 0.3.0 | What decided it |
|---|---|---|---|---|
| 1 | Visibility of system status | 3 | 4 | A question on its way, a file being read and a copied code now say so where the eyes are |
| 2 | Match with the real world | 3 | 3 | Devices have names. The introductions stay Arabic inside an English interface |
| 3 | User control and freedom | 3 | 3 | Every other device can be signed out at once. What is deleted cannot be brought back; it is asked about first |
| 4 | Consistency and standards | 3 | 4 | One rule for objects and drawings, one place for what stands in a corner, one way out for everything that comes in |
| 5 | Error prevention | 3 | 3 | |
| 6 | Recognition rather than recall | 3 | 3 | A row of a file has two signs without words; their names appear on hover only |
| 7 | Flexibility and efficiency | 3 | 3 | Search and commands from every page, grades by key |
| 8 | Aesthetic and minimalist design | 2 | 3 | Labels over titles, parts of words, boxes for single numbers and cards for rows are gone. Today is still long on a phone |
| 9 | Error recovery | 3 | 3 | |
| 10 | Help and documentation | 2 | 2 | A first path and good hints, but no help inside the app. The guide is a page of the repository |
| | **Total** | **28 / 40, good** | **31 / 40, good** | |

The critique was not scored a third time for 0.4.0: the same reader would be judging his own work again. What it had left open is at the end of this page, with what became of it.

**Does it look like it was made for this product?** Yes: the wall in the light of the hour, the object that belongs to the subject, the Egyptian voice and the plant as the only measure of progress could not be moved to another app. What could be, before, were its letters (Roboto inside Vazirmatn), its empty pages, and the parts that were rows of equal cards.

## What was found, and what was done

| | Where | What | Now | Proof |
|---|---|---|---|---|
| **P1** | The bar on every page, `ade/styles.mjs` | A pane of 72% paper let a dark tile through: 17 of 144 pairs of ink and ground under 4.5:1, the worst 3.33 | 90% paper, 0 of 144 | `packages/ade/tokens.test.mjs`, "a floating pane" |
| **P1** | Numbers, `ade/source.mjs` | El Messiri rounds ٧ and ٨ until they read as a zero, and it set the days left before an exam, the cards that wait and the expected mark | Alyamama, in which they are strokes | [Side by side](../evidence/v3/README.md#letters), [decision 18](../adr/0018-letters-for-reading-and-letters-for-use.md) |
| **P1** | Letters, `ade/source.mjs` | I, l and 1, 0 and O alike, in material made of addresses and commands | Atkinson Hyperlegible for Latin | The same decision |
| **P2** | A subject, `library/subject.tsx` | The lesson's title was cut inside the button: "السويتش، جدول MAC …" | Its own line, in full | `e2e/access.spec.ts`, every page at 320 px and with letters twice as large |
| **P2** | Files, `library/files.tsx` | A badge that says "ready" on every row broke the names in two | Ready is a word in the line; a badge is for what is not | By eye |
| **P2** | Account, `settings/account.tsx` | Devices were called "X11، Linux x86_64", and a long list pushed the page to 374% of the window | "Chrome على لينكس", this device first, five at a time, one press for all others | `settings/device.test.ts`, `e2e/drawings.spec.ts`, `tests/api/test_identity.py` |
| **P2** | Less motion, `styles/app.css` | Everything was stopped, also the fade that shows what a press did | What moves stops. Colours and fades stay | `e2e/moves.spec.ts` |
| **P2** | Dialogs and messages | They came in with care and vanished | They go back the way they came, and cannot be pressed on the way | `e2e/moves.spec.ts` |
| **P2** | Empty pages | A sentence in a box | A drawing of what will be there | `e2e/drawings.spec.ts` |
| **P2** | The ladder of reviews, `settings/study.tsx` | "٢٨ ديس…" | Day and month under each other | The same test |
| **P2** | Library, notebook of mistakes on a phone | One subject filled a third of the screen; a card for every mistake | Rows; one sheet | By eye |
| **P2** | Every page, on a phone with letters twice as large | 15 of 36 pages could be pushed sideways. Measured by hand first, in a window that was not a phone's, and missed; the test found it | Nine places give way: a control with four choices takes a second row, a file's buttons go under its name | `e2e/access.spec.ts`, every page at 320 px and with letters twice as large |
| **P2** | Exams, question bank, Style Lab | An English name in an Arabic page stood at the far side, away from its own line | One rule for all names: the order is the name's, the side is the page's | `e2e/order.spec.ts` |
| **P2** | The bar at the bottom, on a phone with letters twice as large | "More" was off the screen, and it leads to six pages. The first test looked at the page and not at the bar | The five share the window. The test asks now whether anything to press or to write in is off the screen, on every page and in all 22 simulations; it found six simulations more, and they give way too | `e2e/squeezed.ts`, `e2e/studio.spec.ts` |
| **P2** | Studio, "From a drawing to tables" | 1:N was read as N:1, which is another relation | Every ratio keeps its order | The same test |
| **P2** | Week plan on a phone | The menu of a session fell on a line of its own, in the middle of nowhere | At the end of its row, in one column | The same test |
| **P2** | "A network you wire yourself" | Four of seven devices touched the frame, since version 2: a bare number means pixels in this version of React Flow, not a share | Room on every side | The same test |
| **P2** | Notes | The hint in the search field was half as strong as its words, 2.8:1 by day: no rule of ours said otherwise, and axe does not read hints | One rule for every hint, 4.5:1 or more in every room and style | `e2e/access.spec.ts` |
| **P3** | VB lab | The number of the running line had 3.8 to 4.3:1 in six of twelve looks. axe passes over a word of one letter | The ink of its line. The test no longer passes over anything | `e2e/access.spec.ts` |
| **P3** | Practice, Today | An Arabic zero alone is a dot, and looked like dust | Words, or nothing | By eye |
| **P3** | A learner's page, for a teacher | One column half a page longer than the other when there is little to show | The hours stand where there is room | Detector, by eye |
| **P3** | Exams | "and 4 more" ended a paragraph about something else | A line of its own, that says of what | By eye |
| **P3** | Style Lab | Names of our own for the reference pictures: I1 to I8 | Gone from the page | By eye |
| **P3** | Study, a lesson | A label over the title | The title alone; the step of the lesson is a stamp in the corner | By eye |
| **P3** | The great word on a phone | Half a word behind a bell | Whole, behind the object; not at all on low heads | By eye |
| **P3** | Institute | Four boxes for four small numbers | A sentence | By eye |
| **P3** | Focus | An empty bar with one button | The button | By eye |
| **P3** | Tabs | Cut at the edge, and the open one could be out of sight | They fade where there is more, and the open one is in view | `e2e/moves.spec.ts` |
| **P3** | Concept map | The name of the library that draws it: 10 px, 2.6:1 | 11 px, 4.5:1. It stays, as its makers ask | Detector |
| **P3** | The skip link | Grew by 81 px when it took the focus | Waits above the window in its full size | Detector |

## The detector, before and after

| Kind | 0.2.0 | 0.3.0 | 0.4.0 | |
|---|---|---|---|---|
| Low contrast (`low-contrast`) | 190 on 33 pages | 123 on 32 pages | 62 on 14 pages | See below |
| A movement that passes its end (`bounce-easing`) | 128 on 32 pages | 128 on 32 pages | 32 on 8 pages | Meant: springs |
| Something grows when it is pointed at (`hover-layout-shift`) | 124 on 31 pages | 0 | 0 | Put right |
| A card in a card (`nested-cards`) | 84 on 13 pages | 82 on 12 pages | 88 on 11 pages | False: a tray in a sheet |
| A picture that is almost not there (`buried-raster`) | 84 on 39 pages | 84 on 39 pages | 84 on 39 pages | Meant: the shadow of a branch |
| A halo (`radial-halo`) | 64 on 32 pages | 64 on 32 pages | 14 on 8 pages | Meant: the lamp of the room at night |
| A hard shadow (`hard-offset-shadow`) | 56 on 2 pages | 56 on 2 pages | 60 on 2 pages | Meant: Neo-brutalism in the Style Lab |
| Sizes of text that are too alike (`flat-type-hierarchy`) | 10 on 3 pages | 8 on 2 pages | 6 on 2 pages | False on Today: its largest line is not counted |
| Text too small (`undersized-ui-text`) | 8 on 2 pages | 0 | 0 | Put right |
| One column much longer than the other (`first-viewport-column-overflow`) | 4 on 2 pages | 0 | 2 on 1 page, then put right | Put right |
| A spotlight (`radial-spotlight-glow`) | 1 on 1 pages | 1 on 1 pages | 0 | Meant: the Style Lab |
| **Together** | **753** | **546** | **348** |  |

**Why it fell in 0.4.0.** The head of 0.3.1 was the same stage on almost every page: a lamp behind it was found on 32 of 41 by night, and something that sways on 32. Both stand on 8 now: the door, Today, the rooms in the look studio, and small drawings of the hour. Working pages have a head of one or two lines.

**What it found that was real, in 0.4.0.** Two things, both put right: the bar over the tiles of other rooms (above), and the notebook of mistakes on a desktop, where the causes went out of sight while one read down the ideas. They stay beside them now (`e2e/mend.spec.ts`).

**Meant, and kept.** The *leaf shadow* is a picture at an opacity of 0.13: it is the shadow of a branch on the wall. The *halo* at night is the lamp of the room, which follows the hour. *Hard shadows* belong to the style Neo-brutalism, shown in the Style Lab. The *great word* at 1.1:1 is hidden from whoever listens, and says nothing that the title does not. *Springs* that pass their end by less than 1% are ADE's, for things a hand has moved.

**False alarms.** The open tab and the chosen day are reported at 1.0:1 because their mark is a layer of its own under the words; on the pixels they are 8.7:1. The words on the dark tile of an exam are measured against the paper beside it; on the pixels of version 0.4.0 the lowest of 50 such lines is 5.1:1, by day. A page behind an open sheet is reported as pale, which is what the sheet does to it. Today is said to have sizes that are too alike, because its largest line is not counted. A tray inside a sheet (a control with its choices, the canvas of a simulation, a listing of code) is reported as a card in a card.

## What was left for another day

| | In 0.4.0 |
|---|---|
| Today is long on a phone: seven sheets under the first | 3.1 windows became 2.0. Which of its parts somebody really uses is still a question for people |
| Bringing back what was deleted | A note comes back, a moved session, a saved setting and a palace go back. Files, talks and classes do not, and say so first |
| Help inside the app, in the words of the guide | Still open. Settings, places and empty pages say what they are for; there is no page of help |
| A test with learners who listen to the page | Still open, and still the most useful next check |
