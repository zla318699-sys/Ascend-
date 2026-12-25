# ASCEND STUDY 0.4.0: the owner's critique, carried out

**Goal:** every screen has the composition its work needs, the path from today's step to the next review is one path, and nothing that works today is lost.

**Spec:** `ASCEND_MASTER_CRITIQUE_AND_REDESIGN_V3.md`, sent by the owner on 2026-12-25 (R01 to R23, sections 3, 5, 6, 7, 8, 10). It was written against 0.3.0 (`7c742d8`) and pictures. The work starts from 0.3.1 (`61eb620`, tag `baseline-0.3.1`), which is what is published.

**Architecture:** the same modular monolith, the same stack, no new library unless something is proven to need one. The server changes only where an answer, a source or a date is at stake.

## Global constraints

- Local commits on `claude/pensive-turing-r6ascv` only. **No push, no merge, no deployment, no write to the published database** without the owner's separate word.
- No rebuild, nothing that works is taken away, no real learner's data, no invented curriculum, page, exam, mark or progress.
- Nothing paid. No Google Stitch, no n8n dependency. Figma for layouts, in new pages: the pages of versions 1 to 3 stay as they are.
- No solution before an attempt or a deliberate "I don't remember": not in the page, not in the answer of the server, not from the tutor.
- 180 KB of script in gzip for the first load of a page, 110 to 240 ms for the interface, WCAG 2.2 AA, 320 to 1440 px, letters twice as large, Arabic from the right.
- Database tests run only against a database made for tests (`tests/support/guard.py`, done first).
- What was not tried is written as not tried.

## What is true of the running app (looked at on 2026-12-25)

| | True today | There already | Changes |
|---|---|---|---|
| Heads | The same stage takes 200 px of the first window on 14 working pages | | A low head for working pages. The stage stays on Today and at the door. The great word goes, except where a loud style is made of it |
| Navigation | 13 equal ways in the rail | Five ways on a phone, search from everywhere | Groups with names, a rail that opens, an indexed "More" |
| R01 Today | On a phone the plant takes half of the window, the cards that wait are under the bar | One next step with its reason, time, exam | The step, its reason, the cards, the exam and the time in the first window |
| R02 Study | The same picture and lesson as Today | Practice, studio, mistakes, subjects | A short hub: where I was, three ways to work, subjects that can be searched |
| R03 Library | One tile of 300 px for four words. No filter, order or list | Search inside files, reading states, introductions apart | A toolbar, a grid or a list, a drawer for a source |
| R04 Review | 215 px before the question. "68%" for a card seen twice. The back is in what the server sends | Check of what was written, grades, offline | The question first, "I don't remember", a word instead of a number without evidence, the back folded until it is turned |
| R05 Exams | Always timed | Server clock, flags, resume, range with its basis | With or without a clock, what is not known said first |
| R06 Plan | Glasses without hours, recovery without a preview | Hours, exams, recovery, focus | Hours in words, agenda first on a phone, recovery shown before it is kept, undo |
| R07 Ask | Only a page of its own | Quotes, sources, "not in your files", silence during an exam | The same tutor beside a lesson, about the part that is open |
| R08 Level | The range before what to do | Basis, heatmap, forgetting, table | What was learned, what is next and why, then the range |
| R10 Look | One surface in the preview | Try without keeping, nine styles | Five surfaces, contrast said, back to the start |
| R11 Palace | One room for every subject | Walk, list, offline | A room for each subject, a place that can be moved and put back |
| R13 Map | On a phone the graph runs out of the window | Folds, weak only, list | List first on a phone, search, kind of relation in words |
| R15 Lesson | The source is another page, the tutor another | State machine, other ways to explain, notes, simulation | Explanation, source and experiment side by side, or as three tabs on a phone |
| R16 Mistakes | The past answer is one press from the retry | Cause, two different questions | Grouped by idea, the past answer apart from the retry |
| R17, R18 Studio | One simulation twice, no filter. Steps under the bar on a phone | 22 models with players, predict first | Filters, one recommendation, steps under the thumb |
| R23 Notes | Marks of a list on the wrong side in Arabic | Editor, offline, conflicts | Lists by their own direction, a source, undo of a deletion, a file to take away |

R09, R12, R14, R19, R20, R21 and R22 are looked at the same way, each with its own row in the report.

## Order

1. **Guard for database tests.** Done: `341dc47`.
2. **Heads and navigation** (`ui/stage.tsx`, `app/shell.tsx`, ADE): everything after stands on it.
3. **Learning loop**: Today, Study, Review, Lesson, the tutor beside it. Path G01 as one test.
4. **Simulations**: one state for drawing, numbers and words, checked at run time; predict first; launcher.
5. **Sources and notes.**
6. **Decisions**: exams, plan, level, mistakes, map, palace.
7. **The other pages.**
8. **Styles, rooms, motion.**
9. **Everything measured again**, evidence, a copy in Figma, the report with one row for each criterion.

Each step: the test first, seen to fail; the smallest change; the page looked at, on a phone and a desktop; a local commit.

## Review focus

- A learner with nothing yet, with everything overdue, and without a network, on each of the pages above.
- Letters twice as large and 320 px, because every head and every bar changes.
- The nine styles, because eight of them compose Today by hand.
- An answer that leaks: search, tutor, map, palace and mistakes while a question is open.
- Pages that other pages hand a picture or a name to while one opens the other.
