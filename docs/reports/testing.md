# Testing

What is tested, how to run it, and what is not. All of it runs in CI on every push to a pull request.

## Results on 2026-12-28, version 0.4.0

| Suite | Result | Command |
|---|---|---|
| API and engines, Pytest with PostgreSQL 17 | 706 passed, 10 skipped | `cd apps/api && uv run pytest` |
| Web units, simulations and engines in the browser, Vitest | 271 passed | `cd apps/web && npm test` |
| Journeys and every page, on a phone (Pixel 7) and a desktop, Playwright | 267 passed on the phone, 259 on the desktop | `npm run e2e` |
| Every page on a tablet (820 x 1180) | 62 passed | `npx playwright test --project=tablet` |
| Component laboratory, Storybook | 32 stories in 288 looks: no script error, no sideways scrolling, nothing for axe | `cd apps/storybook && npm run build && npm run check` |
| The API as on Vercel, through Supabase's own pooler and file store | 398 passed, 6 skipped, and the tables were brought from 0004 to 0007 as the owner will do it | `infra/supabase/lab/test.sh` |
| Signing up, files, reviews and the installed app as on Vercel, on two containers that are frozen between requests | 20 passed, 1 skipped | `infra/supabase/lab/serve.sh` |
| Design tokens, Node | 25 passed | `cd packages/ade && node --test` |
| Types | no error | `uv run mypy ascend`, `npm run typecheck` |
| Style | no finding | `uv run ruff check .`, `npm run lint` |

[The last run, with its commit, its commands and the raw record of every test](../evidence/v4/tests/README.md). The databases were made for that run and were empty.

Nine of the skipped tests of the server need the lab in the next section. The tenth asks the real model of the optional search by meaning. It needs a package and a 130 MB model, so it runs only when asked. On 2026-12-23 the first hit was right for 6 of 6 questions in Modern Standard Arabic, 5 of 6 in English and 4 of 6 in Egyptian Arabic. The way from an uploaded file to such a hit is in the suite, with a stand-in for the model.

```bash
cd apps/api && uv sync --extra semantic && ASCEND_TEST_SEMANTIC=1 uv run pytest tests/unit/test_semantic.py
```

Environment: Ubuntu 24.04, 4 processors, 16 GB, Python 3.13, Node 22, PostgreSQL 17.12 with pgvector 1.0.0, Chrome 159 (153 on GitHub). Every person in a test is made up.

Seven tests are skipped on the phone, seven on the desktop and one on the tablet, on purpose: a rule about a wide page is not tested on a narrow one, and the other way round, and pictures of the looks are compared on one size only.

### New on top of 0.4.0: the three screens in use

The last run, on commit `9e6508d`: 734 tests of the server, 322 in the browser on a phone, 309 on a desktop and 68 on a tablet, 377 units, 400 in the Supabase lab, and none failed ([its records](../evidence/use/README.md#the-last-run)).

| Rule | Test |
|---|---|
| What is pressed below the lab on a phone is seen in it, and the keyboard keeps its place | `lab.spec.ts` |
| No word of the lab lies on another, whichever switch is the root and whichever cable is cut, on three sizes. The letters are measured as they are drawn | `lab.spec.ts` |
| The scene stays where it is when its lowest cable gets the focus | `lab.spec.ts` |
| Without a network the lab goes on, and what says so covers nothing of it | `lab.spec.ts` |
| With the keyboard of a phone open the press on a button arrives, by finger and by a slow mouse, and the bar comes back after it | `ways.spec.ts` |
| With the keyboard open both buttons of a card are in the window, on four sizes, also after four lines | `review.spec.ts` |
| Without a network a card keeps its buttons in the window | `review.spec.ts` |
| Whoever writes the very words of a card is told that it is known, for all 48 ideas, and a wrong answer is not | `test_memory.py` |
| Nothing is suggested and nothing is called missing where no word was found. Of an answer that says a part, both parts are named | `review.spec.ts`, `desk.test.tsx`, `access.spec.ts` |
| Reviews that wait go out from any page, once, and signing out sends them first or names them | `review.spec.ts` |
| A card that was reviewed without a network is not asked again, on another visit and when the app is opened anew | `review.spec.ts` |
| What is being written runs the way of all its letters | `field.test.tsx` |
| With an exam of a long name, or with no time left today, what waits stays above the bar on eight phones, in both languages | `book.spec.ts` |
| Every line of Today is measured above the bar once, and none is left out | `book.spec.ts` |
| A note is said to be in the account when its last words are there, and not before, in the notebook and beside a lesson | `notebook.spec.ts` |
| Whoever writes with short pauses has the first words in the account before the last are written | `notes.spec.ts` |
| While a paper is open nothing that a card says is missing is a point of its key, for every idea on it | `test_mistakes.py` |

### New on top of 0.4.0: Today as an open book, and the rail

The last run, on commit `67189d7`: 733 tests of the server, 306 in the browser on a phone, 300 on a desktop and 68 on a tablet, 372 units, and none failed ([its records](../evidence/today/README.md#the-last-run)).

| Rule | Test |
|---|---|
| The open book and the tiles say the same, word for word, with the same ways and headings, on twenty kinds of day and in both languages | `arrangements.test.tsx` |
| In twenty-three windows, from 320 to 3440 px wide, the words stand on the wall, the plant beside or under them, and the book on its table. The photograph fills the window from edge to edge, also after the language was changed | `book.spec.ts` |
| In sixteen of them, the usual phones and laptops, the cards, the exam and the time are in the first window, above the bar | `book.spec.ts`, `today.spec.ts` |
| The photograph is really drawn: a leaf is dark where the camera has a leaf, and the wall is light | `book.spec.ts` |
| What Today is made of, the code, its style and the photograph, is asked for before the app is here and once, and at every width it is the photograph that is shown | `book.spec.ts` |
| Without the photograph, and without a network, every word can be read | `book.spec.ts` |
| The tiles of the other eight styles come up whenever their file comes | `first-page.test.tsx` |
| Every word on the photograph and on the paper, down to the end of the page, is measured against what is drawn behind it, in six rooms, by day and by night: 5.5 or more | `book.spec.ts`, and `tokens.test.mjs` for the colours themselves |
| At 320 px and in letters twice as large, with a full day and long names, no word is broken, nothing is wider than the window, and the button stays in the first one | `book.spec.ts` |
| A drop of the week is as full as that day was | `book.spec.ts` |
| The 24 photographs are there, small, and all in the frame that the page counts with | `pictures.test.ts` |
| Nothing of the living plant is fetched before its button is pressed, and a device that cannot carry it is not offered it | `living.test.tsx` |
| The names in the rail stand under their pictures in every window, all places are in sight in a low one, one is marked, and everything else is behind "more" | `ways.spec.ts` |
| The names of the ways can be read in nine styles, by day and by night, and those in a phone's bar are 15 px and whole, on 320 px too | `ways.spec.ts` |
| The bell says that its list did not come when it is opened, and asks again | `states.spec.ts` |

### New on top of 0.4.0: the lab, the paper, and what a page weighs

The last run, on commit `5067088`: 733 tests of the server, 292 in the browser on a phone, 284 on a desktop and 68 on a tablet, 322 units, 399 in the Supabase lab, and none failed ([its records](../evidence/lab/README.md#the-last-run)).

| Rule | Test |
|---|---|
| While a question is open its answer is in no answer of the server, and nothing of it is on the page: read at every question of a whole lesson in the lab | `lab.spec.ts`, `desk.test.tsx`, `review.spec.ts` |
| The whole lesson in the lab is done with the keyboard alone | `lab.spec.ts` |
| On three phones the scene, the name of the part, its first words and what can be done stand in one window | `lab.spec.ts` |
| While a question is open nothing shows through the photograph | `lab.spec.ts` |
| Words on a photograph are measured against what is really drawn behind them, by day and by night | `photograph.spec.ts` |
| No letter is under 15 px on a phone, on the pages that were drawn anew | `lab.spec.ts`, `review.spec.ts`, `type.test.mjs` |
| No word of the Arabic list is left out of a build, and every page, opened by itself, speaks in words | `said.test.ts`, `words.spec.ts` |
| The mark behind the chosen one glides there from the last place, and not for whoever asked for stillness | `glide.test.tsx`, `motion.spec.ts` |
| Today, a lesson and a lesson in its lab need no more than 165 KB of script, signing in and the review no more than 180 | `npm run budget` |
| Two columns are read one after the other, and nothing is taught from the row of a table | `test_regions.py` |

### New with version 0.4.0

| Rule | Test |
|---|---|
| Tests of the server touch only a database that was made for them | `test_guard.py`, before anybody connects |
| The other side of a card and the answer of an open question are nowhere before an attempt: not on the page, not in what the server sends, not from the tutor | `review.spec.ts`, `test_memory.py`, `test_tutor.py` |
| A question on an open paper is asked, marked and explained nowhere else | `centre.spec.ts`, `test_assessment.py`, `test_mistakes.py` |
| Two spaces of one person never mix, also without a network and in a tab that stayed open | `spaces.spec.ts`, `space.test.ts`, `outbox-spaces.test.ts` |
| The words of the last moment are kept | `last-keys.test.ts`, `sync.test.ts` |
| Nothing that was missed moves before a yes, and it can go back | `week.spec.ts`, `test_planner.py` |
| A page keeps its name while it waits, says what failed, and can be asked again | `states.spec.ts` |
| A number that rests on too little is not shown as a number | `level.spec.ts`, `test_evidence.py`, `test_class_desk.py` |
| The drawing, the fields, the marks and the words of a simulation say the same | `truth.spec.ts` |
| On a phone the steps of every simulation stand above the bar | `launcher.spec.ts` |
| No page is wider than its window in nine windows, and with letters twice as large no picture lies on words and no word is cut | `widths.spec.ts`, `squeezed.ts` |
| A figure is whole from its first moment | `motion.spec.ts` |
| A change of look takes words and ground in one step | `settings.spec.ts` |
| The way back from 0007 to 0004 keeps every person and every note | `test_way_back.py` |

### New after version 0.3.0

| Rule | Test |
|---|---|
| Whatever the Tab key reaches is on the screen and under no bar, and no bar lies over the last words of a page | `covered.ts`, for every page in `access.spec.ts`, on the desktop also in the window of a small laptop, and for a page of a file in `library.spec.ts` |
| The marks of the progress, the time and the buttons in the bar over a lesson or an exam do not run into each other | `squeezed.ts`, and an exam of thirty questions in `access.spec.ts` |

### New with version 3

| Rule | Test |
|---|---|
| Each script is set in its own letters, a lesson like a page of a book, and nobody fetches letters that are not on the page | `letters.spec.ts`, `packages/ade/type.test.mjs` |
| The names on a floating pane can be read over every tile of every room | `packages/ade/tokens.test.mjs` |
| No page is wider than a window of 320 px, nor with letters twice as large; no name is cut, and nothing to press or to write in is off the screen | `squeezed.ts`, for every page in `access.spec.ts` and every simulation in `studio.spec.ts`, on the phone |
| Numbers and signs of one letter have their contrast as well, and so has the hint in an empty field: axe passes over both | `access.spec.ts` |
| A name in the other script stands on the page's side and keeps its order, and 1:N is not read as N:1 | `order.spec.ts` |
| What came in goes back the way it came, cannot be pressed on its way out, and stands still for whoever asked for stillness | `moves.spec.ts` |
| An empty page has its drawing, each simulation has its own, and a drawing waits until it is about to be seen | `drawings.spec.ts` |
| The steps behind an answer are the ones that happened, and they open in view | `ask.spec.ts` |
| Every other device can be signed out at once, and nobody else's | `test_identity.py`, `drawings.spec.ts` |
| Opening a note changes nothing in it, and its words stay in place while they are kept | `notes.spec.ts` |

### New with version 2

| Rule | Test |
|---|---|
| The welcome of a first visit does not move when the app takes over | `first.spec.ts` |
| Nothing jumps while a page fills, however late and in whatever order the answers come | `steady.spec.ts`, 38 pages in three sizes |
| Nine styles, and six rooms at night, look as they did | `looks.spec.ts`, against pictures in `e2e/looks` |
| A look that is compared stays itself, whatever look the reader has | `looks.spec.ts` |
| Words on raised controls can be read in every style, by day and by night | `access.spec.ts` |
| No great word and no pattern runs through what is written | `access.spec.ts` |
| A simulation says the truth at every step | a test for each model beside it, and `studio.spec.ts` in the browser |
| A note is never lost: offline, on two devices, at signing out | `test_notes.py`, `sync.test.ts`, `notes.spec.ts` |
| A mistake leaves the notebook after two right answers to two questions | `test_mistakes.py`, `search.spec.ts` |
| An open or installed app takes a newer version and keeps everything, also from a page whose code is gone | `update.spec.ts`. The step from 0.1.0 to 0.2.0 was walked in two browsers, with both versions behind one address |
| Going back to the version before keeps every word, and the owner's update file leads forward again | `test_way_back.py`, and on Supabase's own database in the lab |
| No page brings more than 180 KB of script in gzip before its first word, nor Three.js without a scene | `npm run budget` |

## As on Supabase and Vercel

`infra/supabase/lab` runs Supabase's own database 17.12, pooler 2.10.6 and file store 1.112 in containers. In front of ASCEND's container stands a small server that does what Vercel's documentation says Vercel does: it refuses a body over 4.5 MB, freezes a container as soon as none of its requests is open, ends a request after five minutes, and gives each of two containers its turn. Each has 2 GB, one processor, a disk that cannot be written to but for 500 MB, and no rights.

| What | Result |
|---|---|
| The server's tests before any change | 56 of 210 failed or stopped |
| The same now | 268 passed, 6 skipped: five about backups and one about the permanent worker, which are for a computer |
| Every journey, on two containers | All passed. 9,014 requests, none failed, frozen 396 times, 53% of the time |
| From nothing to the first answer | 2.2 s |
| From frozen to an answer | 41 ms |
| 24 MB in six parts, read back byte for byte | 0.6 s and 0.1 s, on this computer's own network |
| A scan of 30 pages on one processor | 24 s, also when it was cut into turns of a few seconds |
| Files left after deleting the account | None |

The scan was made from clean pages, slightly turned and blurred. Real scans will take longer.

What a lab cannot show is the real network, Vercel's processor, and what it counts. That is the next part.

## On the real services

One free project at Supabase and one at Vercel, both in Frankfurt, on 24 December 2026. The accounts were made up, and erased at the end. The checks ran from the United States, and that way adds about 140 ms to every answer.

| What | Result |
|---|---|
| A learner on a phone's size: signs up with the code, starts a lesson, sends three files, searches, asks, opens it without a network, signs out and in, takes a copy, erases the account | All 16 steps. No server error in 324 requests |
| Ordinary answers, measured on the server | Half under 48 ms, 95% under 214 ms |
| 24 MB in six parts, on that network | Sent in 9 to 10 s, put together in 2 s, read 1.4 s after that. It came back byte for byte |
| The same file in one piece | Refused with 413, as Vercel's documentation says |
| A copy of everything, 24 MB in one answer | Arrived whole |
| A scan of 30 pages | 20.6 s, of which 19 s of processor |
| Coming back after the server slept, with the app installed | Today is on the screen after 0.6 s, from the device, and the server's answer after 5.5 s. Before the last change, 6.1 s of waiting |
| A browser that never saw the app, while the server sleeps | 0.8 s to the first words when Vercel has a copy of the page, and 6 s when it does not. It had none after a new version, and none six hours later |
| Left alone for six hours | The round for reminders ran by itself and was answered, and nothing failed |
| What a visit costs | One server, counted until five minutes after the last request. One that was awake for 17 minutes and worked for one second was counted for 17 |
| The pooler's certificate | Checked in full against Supabase's own root |
| What Supabase's public key can read | No table. The file store refused a wrong key |
| Files and rows left after erasing the accounts | None |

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
