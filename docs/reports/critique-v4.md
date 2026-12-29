# The owner's critique, line by line

*ASCEND STUDY, Master Critique and Redesign V3.1*, sent by the owner on 2026-12-25. It was written from 330 pictures and from the repository, and asks for proof in the running app. This page says what became of every point: what was true there, what was not, what is different now, and what proves it.

| | |
|---|---|
| Started from | `61eb620`, version 0.3.1, which is what is published. It has the tag `baseline-0.3.1` |
| Where the work is | 57 commits on the branch `claude/pensive-turing-r6ascv`, finished on 2026-12-28. **Nothing of this version was merged or published, and nothing was written to the published database** |
| Size | 364 files changed, 19799 insertions(+), 4759 deletions(-), without the pictures and the records |
| Packages | None added, none changed |
| Tables | Three steps (0005 to 0007). They only add or loosen. [The way back](../guides/rollback.ar.md) was walked in one browser |
| Points | 218: **215 pass, 3 could not be tried here, 0 fail** |
| Of those | 66 were defects that were seen in the running app, 44 were asked for and not there, 106 were right already and are held by a test now, 2 were in a picture only |
| Reviewer | The agent that wrote it. **No second person has looked**, and no learner was watched |

The same table with every column (files, command, fixture, evidence, limits) is [acceptance.csv](../evidence/v4/acceptance.csv). The names of tests are of files: `e2e/` is `apps/web/e2e`, `api/` and `unit/` are `apps/api/tests`, `web/` is a Vitest file beside its code.

## In short

| | 0.3.1 | Now |
|---|---|---|
| 23 pages on a phone, one under the other | 57 windows | 43 windows |
| Studio, look studio, your level on a phone | 6.1, 5.5 and 4.7 windows | 1.6, 3.1 and 3.0 |
| Pages with a head over 200 px before the work begins | 14 | 0 |
| Pages on which a picture lay on words with letters twice as large | 19 of 29 | 0 |
| The answer of a card or an open question before an attempt | In what the server sent, and from the tutor in other words | Nowhere |
| Two spaces of one person | Could mix | Cannot |
| Words typed in the last third of a second before a page closes | Lost | Kept |
| First visit on a slow phone, largest paint, usable | 1.94 s, 2.55 s | 1.93 s, 2.50 s |
| Tests | 579 server, 200 web, 133 on a phone, 128 on a desktop, 56 on a tablet | 706 server, 271 web, 267 on a phone, 259 on a desktop, 62 on a tablet |


## R01 Today

The critique: the picture is beautiful and takes the place of what to do. True. The step, its reason and one button come first, the numbers of the day under them, then the day itself.

[Before](../evidence/v4/before/01-today.webp), [after](../evidence/v4/after/01-today.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R01-01 | Today `/` | 035: the plant fills half of the phone, the cards that wait lie under the bar | Defect, seen in the running app | At 390 x 844 the step, its reason, one button, the due cards, the exam and the time stand above the bar. The page is 2.0 windows long, it was 3.1 | `e2e/today` | **PASS** |  |
| R01-02 | Today, a new account | 001: a wide empty tile | Asked for | "Add your first subject", seven introductions that say who wrote them, no percentage | `e2e/today` | **PASS** |  |
| R01-03 | Today, no connection | Asked for in the critique | Asked for | The last day that was fetched, with a line on top that there is no network | `e2e/today` | **PASS** |  |
| R01-04 | Today, something overdue | Asked for in the critique | Was right, held now | What is late counts among what waits, and sessions that were missed are offered a place on the plan | `api/memory`, `e2e/week` | **PASS** |  |
| R01-05 | The same answer sent twice | Asked for in the critique | Was right, held now | One answer, one change of mastery, one review | `e2e/loop`, `api/learning`, `api/memory` | **PASS** | There are no points or streaks in ASCEND, so none can double |
| R01-06 | Go on with a lesson | 001: three buttons compete | Defect, seen in the running app | One primary button. It opens the part where the learner stopped | `e2e/hub`, `e2e/study` | **PASS** |  |
| R01-07 | The plant in 3D | Suggested: only when somebody asks for it | Asked for | No scene and no canvas until the button for it is pressed. Then no drawing while nobody touches it | Measured: Today before anybody asks | **PASS** | Software drawing only, no graphics card here |
| R01-08 | The week, before anything was studied in it | Found here | Defect, seen in the running app | "Your goal is 6 hours. You have not begun this week". Before: 0% and 0 minutes | `e2e/today` | **PASS** |  |

## R02 Study

The critique: the same hero as Today. True. Study is a short hub now: where you were, what else could be done and why, and the subjects.

[Before](../evidence/v4/before/02-study.webp), [after](../evidence/v4/after/02-study.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R02-01 | Study `/study`, a new learner | 036: the same picture and button as Today | Defect, seen in the running app | Two presses from the empty page to the first part of a lesson | `e2e/hub` | **PASS** |  |
| R02-02 | Study, somebody who comes back | 002 | Asked for | One press | `e2e/hub` | **PASS** |  |
| R02-03 | Other work beside the lesson | 002: an empty column | Asked for | Each way says why it is there, leads to its own page, and no clock starts again | `e2e/hub`, `e2e/plan` | **PASS** |  |
| R02-04 | What a lesson is built on | Suggested | Asked for | "Built on flooding, and that needs work", with a way there. The lesson is not locked | `e2e/hub` | **PASS** |  |
| R02-05 | The list of subjects | Suggested | Asked for | Found by an Arabic or a Latin name, or by the name of a lesson | `e2e/hub` | **PASS** |  |
| R02-06 | Study while it fills | Found here | Defect, seen in the running app | The lesson that was opened last, or nothing yet. Before, another lesson stood there first and changed under the hand when the answer about today came late | `e2e/hub` | **PASS** |  |

## R03 Library

The critique: one dark tile for four words, no filter, and names that seem to be there twice. The first two were true. The third was two different subjects.

[Before](../evidence/v4/before/03-library.webp), [after](../evidence/v4/after/03-library.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R03-01 | Library `/library`, search | 003 | Asked for | "mac" and "جدول ماك" find the subject, the idea and the page. Only what belongs to the open space | `e2e/shelf`, `api/library` | **PASS** |  |
| R03-02 | After a file is changed or deleted | Asked for in the critique | Was right, held now | The passages go with the file, and the names on the device are fetched again | `api/library`, `api/notes` | **PASS** |  |
| R03-03 | A page that cannot be read | Asked for in the critique | Was right, held now | The page is named as unreadable. No lesson, concept or question comes from it | `api/library` | **PASS** |  |
| R03-04 | Another institute | Asked for in the critique | Defect, seen in the running app | Nothing of one space is seen, found or written in another | `e2e/spaces`, `api/two_institutes`, `api/isolation` | **PASS** | Confirmed defect: a note that waited on the device could be stored in the institute after a move |
| R03-05 | The seven subjects of the Study Library | Asked for in the critique | Was right, held now | Seven introductions, each marked as written by ASCEND | `unit/starters` | **BLOCKED** | The approved Study Library with StudyGuide, Exams and ExamsSolutions was not found in the connected Drive, so it was not tried with real files |
| R03-06 | Two subjects with one name | 003: Switching and شبكات 2 | In the picture only | They are two subjects: one of the learner, one introduction. They stand in two groups now, and count by their id | `e2e/shelf` | **PASS** |  |
| R03-07 | Files by kind and by how they were read | Suggested | Asked for | Kind, ready, being read, unclear or failed. A file opens beside the list with each page and how it was read | `e2e/shelf` | **PASS** |  |
| R03-08 | The great tile of one subject | 003, 037: 300 px for four words | Defect, seen in the running app | Every subject has the same small tile, or a row. 1.7 windows on a phone, it was 3.1 | `e2e/shelf`, pictures 03 | **PASS** |  |

## R04 Review

The critique: a hero before the question, a percentage nobody can stand behind. Both true, and there was worse: the other side of the card was in what the server sent.

[Before](../evidence/v4/before/04-review.webp), [after](../evidence/v4/after/04-review.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R04-01 | Review `/review` | 004: a hero before the question; the back was in what the server sent | Defect, seen in the running app | The back is neither in the page nor in the answer of the server before an attempt or "I have forgotten" | `e2e/review`, `api/memory` | **PASS** | Without a network the pack for the day carries the backs sealed, so that they can be shown. Somebody who takes the app apart on their own device can open them |
| R04-02 | Right, wrong, and how sure | 038 | Asked for | What was written is held against the answer on the card, part by part, or against the key points where they are what the card says. The learner grades after that, and what fell out comes back as another question | `e2e/review` | **PASS** |  |
| R04-03 | Reviewed without a network, sent twice | Asked for in the critique | Was right, held now | One review for each card | `e2e/review`, `api/memory` | **PASS** |  |
| R04-04 | 1, 4, 7, 14, 30, 60 days | Asked for in the critique | Asked for | The default, shown with its dates before it is changed | `web/ladder`, `api/memory`, `unit/scheduler` | **PASS** |  |
| R04-05 | A percentage for a card | 004: 72%, and 68% at run time for a card seen twice | Defect, seen in the running app | "First review", or how often and when it was seen. No percentage | `e2e/review`, `api/memory` | **PASS** |  |

## R05 Exams

The critique: the real exam and the estimate look alike, and every exam is timed. True.

[Before](../evidence/v4/before/05-exams.webp), [after](../evidence/v4/after/05-exams.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R05-01 | The clock of an exam | 005 | Was right, held now | A device that is set two hours off changes nothing | `e2e/centre`, `api/assessment` | **PASS** |  |
| R05-02 | Reload, no connection, the end of the time | Asked for in the critique | Was right, held now | Answers survive a reload and a cut line. At the deadline what was saved is marked | `e2e/exam`, `api/assessment` | **PASS** |  |
| R05-03 | A solution before the paper is handed in | Asked for in the critique | Defect, seen in the running app | Practice, the notebook, review and the tutor are closed for what is on an open paper | `e2e/centre`, `api/mistakes` | **PASS** | Confirmed defect: an exam without a clock did not close the notebook and the tutor, and practice could show the solution |
| R05-04 | A result that is known beforehand | Asked for in the critique | Was right, held now | The mark is the one that was worked out by hand | `api/assessment`, `unit/grading` | **PASS** |  |
| R05-05 | An estimate from few answers | 005: "between 26% and 60%" | Defect, seen in the running app | "Not enough yet", with how many answers are missing. With enough: a range, what it rests on, and that it is not a promise | `e2e/centre`, `unit/mastery` | **PASS** | Never compared with a real mark, because there is none yet |
| R05-06 | With a clock or without | Suggested | Asked for | Both kinds are made, left, found again and marked | `e2e/centre` | **PASS** |  |
| R05-07 | What a topic rests on | 005: weights as wide tiles | Asked for | Weight, mastery, the answers and the pages behind it | `e2e/centre` | **PASS** |  |

## R06 Plan

The critique: glasses without hours, and a recovery that moves things before it asks. True.

[Before](../evidence/v4/before/06-plan.webp), [after](../evidence/v4/after/06-plan.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R06-01 | Hours, a day off, a ceiling | 006: glasses without hours | Defect, seen in the running app | Every day says it in words: planned, left, or no study time | `e2e/week`, `api/planner` | **PASS** |  |
| R06-02 | An exam that presses | Asked for in the critique | Was right, held now | What does not fit is named, not hidden | `api/planner`, `api/memory` | **PASS** |  |
| R06-03 | Sessions that were missed | 006, 040: recovery without a preview | Defect, seen in the running app | A day and a time for each, why there, and what it does to that day. Nothing moves before a yes, and a yes can be taken back | `e2e/week`, `api/planner` | **PASS** |  |
| R06-04 | Two sessions at one time | Asked for in the critique | Was right, held now | Refused, with the next free time | `api/planner`, `web/free-time` | **PASS** |  |
| R06-05 | Africa/Cairo and summer time | Asked for in the critique | Was right, held now | A day has 23 or 25 hours when it has | `unit/clock`, `unit/scheduler`, `api/memory` | **PASS** |  |
| R06-06 | One task twice | Asked for in the critique | Was right, held now | One block for one thing. What is past is not touched | `api/planner` | **PASS** |  |
| R06-07 | Nought, a minus, an end before its beginning | Asked for in the critique | Was right, held now | Refused, and the hours that were there stay | `api/planner` | **PASS** |  |
| R06-08 | Move by hand, and back | Suggested | Asked for | With a finger or the keyboard | `e2e/week` | **PASS** |  |
| R06-09 | 25, 40, 50 minutes | Suggested | Asked for | The three, and the length from the settings is chosen | `e2e/week` | **PASS** |  |
| R06-10 | The plan while it fills | Found here | Defect, seen in the running app | Nothing moves. Before, everything below jumped when the offer came (0.22 of the window) | `e2e/steady` | **PASS** |  |

## R07 Ask

The critique: keep the honesty, put the tutor beside the lesson. It is there. Two ways around it were found and closed.

[Before](../evidence/v4/before/07-ask.webp), [after](../evidence/v4/after/07-ask.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R07-01 | Ask `/ask`, with a source and without | 007 | Was right, held now | The words of the file with its page, or "not in your files" | `e2e/ask`, `api/tutor` | **PASS** |  |
| R07-02 | A deleted file, a page that was not used | Asked for in the critique | Was right, held now | Nothing is quoted from what is gone, and no page is named that holds nothing of the answer | `api/library`, `api/tutor`, `unit/tutor_sources` | **PASS** |  |
| R07-03 | Instructions hidden in a PDF | Asked for in the critique | Was right, held now | They stay text | `api/library`, `unit/knowledge` | **PASS** |  |
| R07-04 | During an exam | Asked for in the critique | Asked for | No answer, said before anyone writes, with the way back to the paper | `api/tutor`, `e2e/ask` | **PASS** |  |
| R07-05 | The keyboard of a phone | 041: the field near the bar | Defect, seen in the running app | In a window of 390 x 430 the field and its button are both there | `e2e/workspace` | **PASS** | A small window stands for the keyboard. No physical phone |
| R07-06 | Whose talks | Asked for in the critique | Was right, held now | Only the owner’s, in the space they were made in | `api/tutor`, `api/two_institutes` | **PASS** |  |
| R07-07 | Beside a lesson | Suggested | Asked for | Explain this part, the difference, the source, ask me | `e2e/workspace` | **PASS** |  |
| R07-08 | The answer to an open question, asked for in other words | Found here | Defect, seen in the running app | The first words and the source, never the answer | `api/tutor` | **PASS** | Confirmed defect: asked in its own words, the tutor gave the answer. A plain "the answer to this question" was answered with "not in your files" |
| R07-09 | The same question many times in the list | 007 | Defect, seen in the running app | Once, with the others under it, a search, and a way to delete | `e2e/ask` | **PASS** |  |

## R08 Your level

The critique: a range before what to do. True.

[Before](../evidence/v4/before/08-level.webp), [after](../evidence/v4/after/08-level.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R08-01 | Your level `/insights` | 008 | Was right, held now | Mastery follows from the answers that are listed | `api/evidence` | **PASS** |  |
| R08-02 | No data | 008 | Defect, seen in the running app | "Not started", "not enough yet". Never 0% for what nobody knows | `api/evidence`, `e2e/level` | **PASS** | Confirmed defect: one review was "100% remembered" |
| R08-03 | Which way time runs | 008, 042: the curve of forgetting | Was right, held now | From the right in Arabic, with the days written on it | `e2e/level`, `web/ticks` | **PASS** |  |
| R08-04 | A chart and its table | Asked for in the critique | Was right, held now | The same numbers | `e2e/level` | **PASS** |  |
| R08-05 | From a weak idea to the step that mends it | Asked for in the critique | Asked for | Subject, lesson, idea, its answers, the next step. Also from the keyboard | `e2e/level` | **PASS** |  |
| R08-06 | A day of the calendar | Asked for in the critique | Asked for | The name of the day and its minutes | `e2e/level` | **PASS** |  |
| R08-07 | The first window | 008: a range before what to do | Defect, seen in the running app | Learned, next and why, then the range. 3.0 windows on a phone, it was 4.7 | `e2e/level` | **PASS** |  |
| R08-08 | A nought that stands alone | Found here | Defect, seen in the running app | An Arabic nought looks like a dot of dust after a name. It is a word, or it is not there | `e2e/level`, `e2e/graph`, `e2e/mend` | **PASS** |  |

## R09 Classes

The critique: an empty page with two actions. True.

[Before](../evidence/v4/before/09-classes.webp), [after](../evidence/v4/after/09-classes.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R09-01 | A pupil and the work of a teacher | 009 | Was right, held now | Not shown, and refused by the server | `api/access`, `api/institute` | **PASS** |  |
| R09-02 | From one institute to another | Asked for in the critique | Defect, seen in the running app | Each space has its own shelf on the device, and each request says which space its page is in | `e2e/spaces`, `web/space`, `api/isolation` | **PASS** | Confirmed defect, see R03-04 |
| R09-03 | A wrong or a spent code | Asked for in the critique | Was right, held now | No membership comes of it | `api/institute` | **PASS** |  |
| R09-04 | Two made-up institutes, every address | Asked for in the critique | Was right, held now | Every read and write with a foreign id: refused as if it were not there | `api/two_institutes` | **PASS** |  |
| R09-05 | A learner without a class | 009: an empty page | Defect, seen in the running app | The field for the code, and the list of spaces with where one is | `e2e/desk` | **PASS** |  |
| R09-06 | What is due | 043 | Asked for | The nearest work, with its day | `e2e/desk`, `api/class_desk` | **PASS** |  |

## R10 Look studio

The critique: one preview for nine styles. True.

[Before](../evidence/v4/before/10-look.webp), [after](../evidence/v4/after/10-look.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R10-01 | Six rooms, nine styles, day and night | 010, 044 | Was right, held now | 108 looks: text 4.5:1, controls and large text 3:1, reading 7:1, on every material as it is composited | `packages/ade` | **PASS** |  |
| R10-02 | Whole screens in the looks | Asked for in the critique | Was right, held now | Six pages in eight other styles by day and by night, 32 stories in 288 looks | `e2e/looks`, `e2e/access`, Storybook check: 288 looks | **PASS** | Not every page in every one of the 108. The parts are tested in all |
| R10-03 | A look that is only tried | Asked for in the critique | Asked for | Today, reading, a form, a chart and a laboratory in the look that is tried. The account changes with "use it" | `e2e/settings` | **PASS** |  |
| R10-04 | After a reload, on another device | Asked for in the critique | Was right, held now | The look is on the page before its first paint | `e2e/settings`, `e2e/first` | **PASS** |  |
| R10-05 | Back | Suggested | Asked for | Both ways back | `e2e/settings` | **PASS** |  |
| R10-06 | Movement apart from the look | Suggested | Asked for | Quiet, light and still are three switches | `e2e/settings`, `e2e/motion` | **PASS** |  |
| R10-07 | Words while a look is changed | Found here | Defect, seen in the running app | Both arrive in one frame. Before, words were dark on dark for up to 0.42 s on a slow phone for somebody who asked for less movement | `e2e/settings` | **PASS** |  |
| R10-08 | The bar over the tiles of another room | Found here | Defect, seen in the running app | 4.5:1 for its small names over every tile of every room, by day and by night. Before, 4.25:1 at the lowest | `packages/ade` | **PASS** |  |

## R11 Memory palace

The critique: the best screen, with pins that are too close. True, and what one had named oneself was lost when the page was closed.

[Before](../evidence/v4/before/11-palace.webp), [after](../evidence/v4/after/11-palace.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R11-01 | Memory palace `/review/palace` | 011: "not saved yet", and names of one’s own were lost | Defect, seen in the running app | Places, their order and what stands in each come back, on another device too | `e2e/palace`, `api/palace` | **PASS** |  |
| R11-02 | The walk | Asked for in the critique | Defect, seen in the running app | It asks who stands there. The name comes after an answer or "I have forgotten" | `e2e/palace` | **PASS** |  |
| R11-03 | Every pin, by finger, by key, in the list | 045: small and close | Defect, seen in the running app | 44 px, apart, with its name from a wider window on | `e2e/palace` | **PASS** |  |
| R11-04 | No WebGL | Asked for in the critique | Was right, held now | The drawing and the list do everything | `e2e/palace`, `web/can-render` | **PASS** |  |
| R11-05 | Order, and undo | Suggested | Asked for | Each step back, one by one | `e2e/palace` | **PASS** |  |
| R11-06 | Seven rooms, one for each subject | Suggested | Asked for | A palace for each subject, with its own places and names | `api/palace` | **PASS** | One drawn house for all of them. Seven different drawn rooms were not made |

## R12 Study settings

The critique: a long form with its button far below. True.

[Before](../evidence/v4/before/12-study-settings.webp), [after](../evidence/v4/after/12-study-settings.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R12-01 | Study settings `/settings/study` | 012 | Asked for | Rising whole numbers, 2 to 10 of them, the first within a week | `web/ladder`, `e2e/settings`, `api/identity` | **PASS** |  |
| R12-02 | Save, and take back | 046: the button far below | Defect, seen in the running app | Kept as it is chosen, said at once, with a way back. What could not be kept says so | `e2e/settings` | **PASS** |  |
| R12-03 | Less movement | Asked for in the critique | Was right, held now | At once, without a reload | `e2e/settings`, `e2e/motion` | **PASS** |  |
| R12-04 | The time zone of a person and of an institute | Asked for in the critique | Defect, seen in the running app | It belongs to the person | `api/identity` | **PASS** |  |
| R12-05 | What mastery means | 012 | Defect, seen in the running app | Each one says what it does. Mastery is not the mark of an exam | `e2e/settings` | **PASS** |  |

## R13 Concept map

The critique: the drawing runs out of a phone, and red alone says what is weak. True.

[Before](../evidence/v4/before/13-map.webp), [after](../evidence/v4/after/13-map.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R13-01 | Concept map `/library/:id/map`, search | 013 | Asked for | Found in both, and brought into the window | `e2e/graph` | **PASS** |  |
| R13-02 | Zoom and move on a phone | 047: the drawing runs out of the window | Defect, seen in the running app | A list is the first thing on a phone. The drawing opens whole, moves inside its frame, and the page never moves sideways | `e2e/graph`, `e2e/widths` | **PASS** |  |
| R13-03 | Every idea without the drawing | Asked for in the critique | Was right, held now | All of them, in the order that they build on each other | `e2e/library`, `e2e/graph` | **PASS** |  |
| R13-04 | Filters | 013: red alone | Defect, seen in the running app | A word, a sign and a number for each state | `e2e/graph` | **PASS** |  |
| R13-05 | Circles, and four hundred ideas | Asked for in the critique | Was right, held now | Each idea on its own spot | `web/layout` | **PASS** |  |
| R13-06 | What is behind an idea | Suggested | Asked for | Answers, lesson, page, next step | `e2e/graph` | **PASS** |  |

## R14 Lessons of a subject

The critique: the lessons lack their source and what they stand on. True.

[Before](../evidence/v4/before/14-lessons.webp), [after](../evidence/v4/after/14-lessons.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R14-01 | Lessons `/library/:id/lessons`, long names | 048 | Was right, held now | Whole at 320 px, with letters of 200%, and with both | `e2e/path`, `e2e/access` | **PASS** |  |
| R14-02 | When a lesson is finished | Asked for in the critique | Defect, seen in the running app | When every part is passed. Leaving a part for later leaves the lesson open | `e2e/path`, `api/learning` | **PASS** |  |
| R14-03 | A lesson without a file | 014 | Asked for | "Written by ASCEND", or the file with its pages. A file that is gone is said to be gone | `e2e/path`, `api/learning` | **PASS** |  |
| R14-04 | Progress follows the answers | Asked for in the critique | Was right, held now | The latest result of each part counts | `api/learning` | **PASS** |  |
| R14-05 | A changed explanation | Suggested | Asked for | The first words are kept, and come back whole | `e2e/path`, `api/learning` | **PASS** |  |

## R15 Lesson

The critique: source and tutor are other pages. True. The state machine was there, and is the same.

[Before](../evidence/v4/before/15-lesson.webp), [after](../evidence/v4/after/15-lesson.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R15-01 | A lesson `/study/session/:id` | 015, 049 | Asked for | Text and experiment, source or tutor side by side. On a phone they are tabs, and each stays as it was left | `e2e/workspace` | **PASS** |  |
| R15-02 | Root Bridge, "the highest priority wins" | Asked for in the critique | Was right, held now | Marked as not right, corrected to the lowest Bridge ID, with where that is from | `e2e/loop` | **PASS** |  |
| R15-03 | The answer before an attempt | Asked for in the critique | Defect, seen in the running app | Not in the page, not in what the server sends, not from the tutor beside it, not in the list of the parts | `api/learning`, `e2e/workspace` | **PASS** |  |
| R15-04 | One event twice | Asked for in the critique | Was right, held now | Nothing changes | `api/learning` | **PASS** |  |
| R15-05 | Closed and opened again | Asked for in the critique | Was right, held now | The same part and the same question | `e2e/study`, `api/learning` | **PASS** |  |
| R15-06 | No next idea without an attempt | Asked for in the critique | Was right, held now | An attempt, or "I do not remember" | `api/learning`, `unit/engine` | **PASS** |  |
| R15-07 | A line that can be read | 015 | Was right, held now | 20.6 px on a desktop and 19 on a phone, 1.9 between the lines, about 50 letters in a full line beside the experiment | `e2e/letters` | **PASS** |  |

## R16 Mistakes

The critique: the solution stands beside the retry. True.

[Before](../evidence/v4/before/16-mistakes.webp), [after](../evidence/v4/after/16-mistakes.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R16-01 | Mistakes `/mistakes`, the reason | 016 | Asked for | Mixed up with another idea, a weak base, half known, haste, too sure, faded, or just new. Each with its fact | `e2e/mend`, `api/mistakes` | **PASS** |  |
| R16-02 | The same question again | Asked for in the critique | Was right, held now | It mends nothing | `api/mistakes` | **PASS** |  |
| R16-03 | Two other questions | Asked for in the critique | Was right, held now | The idea leaves the open ones | `e2e/mend`, `e2e/search` | **PASS** |  |
| R16-04 | Filter and count | Asked for in the critique | Was right, held now | The number on the filter is the number of rows | `e2e/mend` | **PASS** |  |
| R16-05 | No reason without evidence | Asked for in the critique | Was right, held now | "Still new", with one answer | `api/mistakes`, `unit/diagnosis` | **PASS** |  |
| R16-06 | The old question and its solution | 016: beside the retry | Defect, seen in the running app | Fetched only when it is asked for, and closed while a paper is open | `e2e/mend`, `api/mistakes` | **PASS** |  |
| R16-07 | A record of a year | Found here | Defect, seen in the running app | 8 answers are read for an idea, not every one. 44 ms with 14,600 answers | `api/mistakes` | **PASS** |  |
| R16-08 | The causes beside a long list | Found here | Defect, seen in the running app | They stay in the window. Before, half of the page was empty after one screen | `e2e/mend` | **PASS** |  |

## R17 Learning studio

The critique: six windows of cards, one of them twice, and no filter. True.

[Before](../evidence/v4/before/17-studio.webp), [after](../evidence/v4/after/17-studio.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R17-01 | Studio `/studio`, filters | 017, 051: six windows long on a phone | Defect, seen in the running app | Subject, time, aim, 3D. 1.6 windows on a phone, it was 6.1 | `e2e/launcher` | **PASS** |  |
| R17-02 | One simulation twice | 017 | Defect, seen in the running app | Each of the 22 once | `e2e/launcher`, `web/registry` | **PASS** |  |
| R17-03 | How far a laboratory is | Asked for in the critique | Was right, held now | One press for the one that is advised, two for any other | `e2e/launcher` | **PASS** |  |
| R17-04 | All 22 | Asked for in the critique | Was right, held now | All open, reach their last step, and keep their steps in the window. See the table of the 22 | `e2e/studio`, `e2e/launcher` | **PASS** |  |

## R18 Simulation

The critique: the numbers in the nodes and in the fields contradict each other. **They do in the picture, which is of the design file. They do not in the app**, neither in 0.3.1 nor now: a test chooses every kind of priority, cuts every cable, and compares drawing, fields, marks and words. The cause was found in the design file: when the page of 0.3.0 was turned into layers, every list was drawn with its first entry (24576) and not with the chosen one (32768).

[Before](../evidence/v4/before/18-simulation.webp), [after](../evidence/v4/after/18-simulation.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R18-01 | Spanning tree `/studio/stp`: 32768 in the nodes, 24576 in the fields | 018 | In the picture only | Not found in the running app, neither in 0.3.1 nor now: the numbers in the nodes follow the fields at every choice. **The picture is of the design file, and there the contradiction is real**: the tool that turned the page into layers drew the first entry of every list, 24576, in place of the chosen one, 32768 | `e2e/truth` | **PASS** | The pages of version 3 in the design file were left as they are. The new pages show the chosen entries |
| R18-02 | The lowest Bridge ID, and a tie | Asked for in the critique | Was right, held now | Priorities are multiples of 4096. The lowest wins, then the lowest MAC | `web/models`, `e2e/truth` | **PASS** |  |
| R18-03 | A cable is cut, and put back | Asked for in the critique | Was right, held now | Roles, marks and words change together. "Put back" gives the first state | `web/models`, `e2e/truth` | **PASS** |  |
| R18-04 | Guess first | 018: the explanation stands under the question | Defect, seen in the running app | The words, the marks and the drawing of the step wait for the guess | `e2e/truth` | **PASS** |  |
| R18-05 | No end | Asked for in the critique | Was right, held now | It stops at the last step. Nothing is drawn or planned after that, nor when the page is left | `e2e/studio`, measured: at rest | **PASS** |  |
| R18-06 | 802.1D and RSTP | Asked for in the critique | Asked for | "This is classic STP (802.1D), all links cost the same. RSTP is faster and has more roles than are drawn here" | Looked at, `e2e/studio` | **PASS** |  |
| R18-07 | The steps on a phone | 052: under the bar | Defect, seen in the running app | Steps above the bar, the fields open over the drawing | `e2e/launcher` | **PASS** |  |

## R19 A class

The critique: a table without a diagnosis. True.

[Before](../evidence/v4/before/19-class.webp), [after](../evidence/v4/after/19-class.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R19-01 | A class `/classes/:id`, who may | 019 | Was right, held now | Refused by the server | `api/access`, `api/institute` | **PASS** |  |
| R19-02 | One pupil and another | Asked for in the critique | Was right, held now | Nothing | `api/evidence`, `api/isolation` | **PASS** |  |
| R19-03 | A draft, and then work | 019 | Asked for | Seen as a learner sees it, then given. What somebody handed in cannot be deleted | `e2e/desk`, `e2e/institute` | **PASS** | Made-up classes only. Nothing was given to anybody real. Confirmed defect: work with answers in it could be deleted |
| R19-04 | The average of a class | 019 | Defect, seen in the running app | From three pupils on, or all of a small class | `api/class_desk` | **PASS** | Confirmed defect: the average of one was called the class |
| R19-05 | The report as a table | Suggested | Asked for | Names and numbers, recorded in the trail, at most 20 in an hour, and no cell begins a formula | `e2e/desk`, `api/class_desk` | **PASS** |  |
| R19-06 | Notes and talks of a pupil | 019 | Was right, held now | Not in any report | `api/institute` | **PASS** |  |
| R19-07 | Who needs help | Suggested | Asked for | Each with the fact that says so | `e2e/desk`, `api/class_desk` | **PASS** |  |

## R20 Sign in

The critique: the scene takes the window when the keyboard opens. True.

[Before](../evidence/v4/before/20-signin.webp), [after](../evidence/v4/after/20-signin.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R20-01 | Sign in `/signin` | 020 | Was right, held now | The same words for both. The address stays, the password too when the line was cut | `e2e/doors`, `api/identity` | **PASS** |  |
| R20-02 | The keyboard of a phone | 054: the scene takes the window | Defect, seen in the running app | Two fields and the button in a window of 390 x 430 | `e2e/doors` | **PASS** | A small window stands for the keyboard |
| R20-03 | A forgotten password | Asked for in the critique | Was right, held now | With a code that works once. ASCEND sends no mail | `api/identity` | **PASS** |  |
| R20-04 | A session that ended | 195 | Defect, seen in the running app | It says why, and leads back to the same page | `e2e/doors` | **PASS** |  |
| R20-05 | Installed on Android | Asked for in the critique | Was right, held now | Chromium accepts it | `e2e/gate` | **BLOCKED** | Installing on a physical Android phone was not tried: there is none here |
| R20-06 | An invitation | Suggested | Asked for | A link that waits through signing up | `e2e/doors` | **PASS** |  |

## R21 Break

The critique: good as it is, the time is small. Both true. Its composition was left alone.

[Before](../evidence/v4/before/21-break.webp), [after](../evidence/v4/after/21-break.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R21-01 | Break `/focus` after a sitting | 021: a small time, one button | Defect, seen in the running app | The time is the largest thing. It goes on after a reload, waits when asked, and is left with one press | `e2e/doors`, `web/rest-time` | **PASS** |  |
| R21-02 | Without movement | Asked for in the critique | Was right, held now | The glass is still and the time runs | `e2e/doors` | **PASS** |  |
| R21-03 | No sound by itself | Asked for in the critique | Was right, held now | There is no sound in ASCEND | Searched the code for anything that plays sound | **PASS** | An optional sound was suggested. None was added, because none with a licence was chosen |

## R22 A page that is not here

The critique: one way on. True.

[Before](../evidence/v4/before/22-missing.webp), [after](../evidence/v4/after/22-missing.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R22-01 | An address that leads nowhere | 022, 056 | Defect, seen in the running app | Back, today, search | `e2e/doors` | **PASS** |  |
| R22-02 | Deleted, or somebody else’s | Asked for in the critique | Defect, seen in the running app | The same page for both, without a name | `e2e/doors`, `e2e/states` | **PASS** |  |
| R22-03 | Back, and an address from outside | Asked for in the critique | Was right, held now | The page is found as it was left | `e2e/gate`, `e2e/ways` | **PASS** |  |

## R23 Notes

The critique: tie notes to their source, say where they are kept. True. Its lists stood on the wrong side in Arabic, and the last words typed before closing were lost.

[Before](../evidence/v4/before/23-note.webp), [after](../evidence/v4/after/23-note.webp)

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| R23-01 | Notes `/notes/:id`: title, points, table, link, paste, back and forth | 023, 118 | Was right, held now | All arrive in the account as they were written | `e2e/notebook`, `e2e/notes` | **PASS** |  |
| R23-02 | An Arabic keyboard on Android | Asked for in the critique | Was right, held now | Composed and corrected words arrive once | `e2e/notebook` | **BLOCKED** | Done with the browser’s own events for composing. A physical Android keyboard was not tried |
| R23-03 | Written without a network | Asked for in the critique | Was right, held now | Once | `e2e/notes`, `web/sync` | **PASS** |  |
| R23-04 | Two devices, one note | Asked for in the critique | Was right, held now | Both are kept | `e2e/notes`, `api/notes` | **PASS** |  |
| R23-05 | Closed, reloaded, signed out | Asked for in the critique | Defect, seen in the running app | Nothing is lost. Signing out asks first when something was not sent | `e2e/notes`, signing out says so when a note has not left the device | **PASS** | Confirmed defect: what was typed in the last 350 ms was lost, also a whole new note |
| R23-06 | A teacher and the notes of a pupil | Asked for in the critique | Was right, held now | Nothing, not even with SQL as the app | `api/isolation`, `api/notes` | **PASS** |  |
| R23-07 | Arabic lists | 118: marks on the left | Defect, seen in the running app | Each part on its own side | `e2e/notebook` | **PASS** |  |
| R23-08 | What a note was written beside | Suggested | Asked for | Lesson, idea, page or step | `e2e/notebook` | **PASS** |  |
| R23-09 | A deleted note | Suggested | Asked for | At once, or within thirty days on this device | `e2e/notebook` | **PASS** |  |
| R23-10 | A file to take away | Suggested | Asked for | Markdown and JSON | `e2e/notebook`, `web/export` | **PASS** |  |

## The ten paths

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| G01 | A learner from nothing to a review | Section 10.1 | Asked for | Empty day, introduction, lesson, question without its answer, one attempt, mark, card due tomorrow, a new Today | `e2e/loop` | **PASS** |  |
| G02 | Spanning tree, everything at once | Section 10.1 | Defect, seen in the running app | Drawing, values, reasons, steps, pause and speed from one state. 2D and 3D from one model where there is 3D | `e2e/truth`, `e2e/studio` | **PASS** |  |
| G03 | Seven subjects, a made-up file | Section 10.1 | Was right, held now | A made-up file with pages, questions and solutions is read, unclear pages are named, no solution before the paper is handed in | `api/library`, `api/learning`, `unit/starters`, `e2e/path` | **PASS** | Not with the owner’s own library, see R03-05 |
| G04 | Three roles, two institutes | Section 10.1 | Defect, seen in the running app | Addresses, lists, search, history, notes and export. What has no policy fails a test | `api/two_institutes`, `api/access`, `api/isolation`, `e2e/spaces` | **PASS** |  |
| G05 | Without a network | Section 10.1 | Defect, seen in the running app | Sent once, both versions of a conflict kept, a shelf for each space, everything gone after signing out | `e2e/review`, `e2e/notes`, `e2e/spaces`, `e2e/gate`, `web/sync`, `web/outbox`, `web/last-keys`, `web/space` | **PASS** | The cards of the day are kept sealed on the device, see R04-01 |
| G06 | Exams | Section 10.1 | Defect, seen in the running app | With and without a clock, the clock of the server, closed after handing in, how many answers a number rests on | `e2e/centre`, `e2e/exam`, `api/assessment` | **PASS** |  |
| G07 | Plan | Section 10.1 | Defect, seen in the running app | Deadlines, recovery, hours, Cairo, summer time, nought and minus | `api/planner`, `unit/clock`, `e2e/week`, `e2e/plan` | **PASS** |  |
| G08 | Account | Section 10.1 | Defect, seen in the running app | Sign in, an ended session, a missing page, day and night, both directions, keyboard, large letters, installable | `e2e/gate`, `e2e/doors`, `e2e/access`, `e2e/widths`, `e2e/order` | **PASS** |  |
| G09 | Notes | Section 10.1 | Defect, seen in the running app | See R23 | `e2e/notes`, `e2e/notebook`, `api/notes` | **PASS** | A physical Android keyboard was not tried |
| G10 | Looks | Section 10.1 | Asked for | Change, keep, take back, stand still, no WebGL. No sample is ever shown as the learner’s own | `e2e/settings`, `e2e/motion`, `e2e/gate`, `web/can-render` | **PASS** |  |

## Seen, touched, read

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| V-01 | Every page at 320, 360, 390, 412, 768, 1024, 1280, 1440, and a phone on its side | Section 10.2 | Was right, held now | No page moves sideways, and nothing to press is outside | `e2e/widths` | **PASS** |  |
| V-02 | Letters of 200%, also in a window of 320 px | Section 10.2 | Defect, seen in the running app | No picture and no bell on words, no word broken, nothing cut, nothing outside, on every page and in all 22 simulations | `e2e/access`, `e2e/studio` | **PASS** | In 0.3.1 the object of a page lay on words or a button on 19 of 29 pages |
| V-03 | Bars, and what lies under them | Section 10.2 | Defect, seen in the running app | Nothing that has the focus and no last word is under a bar | `e2e/access` | **PASS** |  |
| V-04 | 44 x 44 for a finger | Section 10.2 | Was right, held now | 24 px everywhere by WCAG 2.2, 44 px for what is pressed on the way (`.tap`) | `e2e/access` | **PASS** |  |
| V-05 | Names, headings, focus, dialogs, a way past the menu | Section 10.2 | Defect, seen in the running app | No finding of axe on 42 pages, after an answer, and at the last step of every simulation. A page keeps its heading while it waits and when it is refused | `e2e/access`, `e2e/studio`, `e2e/states` | **PASS** | No real screen reader was tried |
| V-06 | Contrast in 108 looks | Section 10.2 | Defect, seen in the running app | 4.5:1, and 3:1 for controls and large text, as it is drawn. At the end, words that were made quiet by half see-through were found at 2.7 to 4.5:1 by day in four places. They have a colour now | `packages/ade`, `e2e/access`, `web/classes` | **PASS** |  |
| V-07 | Arabic and Latin in one line | Section 10.2 | Was right, held now | Dates, MAC, 1:N and code keep their order. No raw name of a text on any page | `e2e/order` | **PASS** |  |
| V-08 | How many steps to a lesson and to a laboratory | Section 10.2 | Asked for | One from Today to the open lesson, one or two to a laboratory | `e2e/hub`, `e2e/launcher` | **PASS** | Counted in a browser. **No person was watched or asked** |
| V-09 | Waiting, refused, offline, denied, on every page | Section 10.1 | Defect, seen in the running app | It says that it waits, what went wrong and how to ask again, or that there is no network. Never a page of the browser, never "nothing here" while nothing has come | `e2e/states` | **PASS** |  |
| V-10 | Compared with Figma | Section 10.2 | Asked for | The layouts agree. What differs on purpose is listed | By eye, screen by screen | **PASS** | No number for likeness is claimed |

## Speed and movement

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| P-01 | First visit, seven times | LCP at most 2.5 s | Was right, held now | 1.93 s in the middle of seven, 1.92 to 1.97. 0.3.1 beside it: 1.94 s | Measured, docs/reports/performance.md | **PASS** | The screen of a Pixel 7, a processor four times slower and a slow line, on a computer. No real phone was measured |
| P-02 | Usable within 3 s | Section 10.3 | Was right, held now | 2.50 s. 0.3.1 beside it: 2.55 s | Measured | **PASS** |  |
| P-03 | Answer to a hand | INP at most 200 ms | Was right, held now | 80 ms at most, in 14 acts | Measured: 15 acts with a processor four times slower | **PASS** | In a laboratory. Nobody’s real use was measured |
| P-04 | Nothing jumps | CLS at most 0.1 | Defect, seen in the running app | 0.0044 at most when 17 pages are opened again, 0.0004 on a first visit | `e2e/steady`, measured | **PASS** |  |
| P-05 | Script before the first page | 180 KB gzip | Was right, held now | 157 KB to sign in, 177 for Today, 178 for a lesson | npm run budget | **PASS** | Two pages are within 3 KB of the limit |
| P-06 | A scene opened and left 12 times | Contexts opened and closed | Was right, held now | Opened and left 12 times: 13 contexts opened, 13 closed, always 1967 nodes. The heap goes from 12 to 15.2 MB, and what grows is code that the browser compiled | Measured, 24 times | **PASS** |  |
| P-07 | A scene that nobody touches | No drawing after 3 s | Was right, held now | 0 drawings and 0 frames asked for, in 6 cases | Measured: five scenes and Today | **PASS** | Software drawing. The frame rate on a graphics card is not known |
| P-08 | No WebGL | Section 10.3 | Was right, held now | A picture or a drawing, with the reason in words | `web/can-render`, `e2e/palace` | **PASS** |  |
| P-09 | 110 to 240 ms | Section 6 | Was right, held now | Presses, sheets and pages are within it. Moments of learning may take longer and can be stopped | `packages/ade`, `e2e/motion`, `e2e/moves` | **PASS** |  |
| P-10 | Memory of the computer | 1.5 GB free | Was right, held now | Reading a scan waits until there is room | `api/library` | **PASS** | The owner’s laptop was not measured |
| P-11 | The server with a year of answers | Found here | Defect, seen in the running app | With a year of answers, half of the requests and 95 in a hundred: home 40 and 51 ms, mistakes 47 and 53, your level 37 and 43. Thirty people at once: 95 in a hundred within 1.4 s, 0.3.1 1.4 | Measured, docs/reports/performance.md | **PASS** |  |
| P-12 | Work on the main thread while a page opens | Found here | Defect, seen in the running app | Study is busy for 92 ms while it opens. On the way to this version it was 427, because 140 search expressions were built to find a simulation; 0.3.1 has 94. The busiest page is now settings with 274, where 0.3.1 has 291 | `web/registry`, measured | **PASS** | A processor four times slower, in a laboratory |
| P-13 | One answer comes last, whichever it is | Found here | Defect, seen in the running app | Eight pages, each of their answers held back once: nothing moves. Before, seven of the eight moved, by up to 167 px | `e2e/steady` | **PASS** | The very first time the letters for reading are needed on a device, lines can be set twice within 15 ms |

## Safety

| AC | Where | Seen | | Now | Proof | Result | Limits |
|---|---|---|---|---|---|---|---|
| S-01 | Tests of the database | Section 10.4 | Defect, seen in the running app | Refused before anybody connects | `unit/guard` | **PASS** |  |
| S-02 | A copy, and back from it | Section 10.4 | Was right, held now | Every row and every file. 0007 to 0004 keeps 3,248 people and 1,189 notes | `api/backup`, `api/way_back` | **PASS** |  |
| S-03 | Who may, on every address | Section 10.4 | Was right, held now | The server decides | `api/access`, `api/isolation`, `api/two_institutes` | **PASS** |  |
| S-04 | Secrets | Section 10.4 | Was right, held now | 135 commits, no leak found | Gitleaks, every commit | **PASS** |  |
| S-05 | Files that are sent in | Section 10.4 | Was right, held now | Type by content, size, pages, parts | `api/uploads`, `api/library` | **PASS** |  |
| S-06 | Notes as code | Section 10.4 | Was right, held now | A named list of parts and links, checked by the server | `web/contract`, `api/notes`, `e2e/notebook` | **PASS** |  |
| S-07 | What a page may run, how often it may ask | Section 10.4 | Was right, held now | A strict content policy without eval, limits on every address | `api/identity` | **PASS** |  |
| S-08 | One event, once | Section 10.4 | Was right, held now | Once | `api/learning`, `api/notes`, `api/memory` | **PASS** |  |
| S-09 | Nothing leaves | Section 10.4 | Was right, held now | Without a key and a consent nothing is sent anywhere | `api/automation`, `api/tutor` | **PASS** |  |
| S-10 | Known holes in packages, and patterns in the code | Section 10.4 | Was right, held now | pip-audit, npm audit (web and laboratory), Bandit and Semgrep: nothing found, on 2026-12-28 | pip-audit, npm audit, Semgrep, Bandit | **PASS** | Pillow CVE-2026-137940 stays accepted: the part it is in is not used |
| S-11 | Packages | Section 9 | Was right, held now | None added, none changed | git diff baseline-0.3.1 on every manifest and lock file | **PASS** |  |

## The 22 simulations

All 22 were there and are the same 22. Each is a pure model with a test of its own, and one player for all: play, wait, step, back, again, speed, put back, guess first, all steps as a list. Five have a scene in 3D, drawn from the same state as the drawing. None is an exam question, and each says that it shows a general rule and not the learner’s files.

| | Simulation | Model | What its test holds | Result |
|---|---|---|---|---|
| 01 | A switch learning (`/studio/mac-learning`) | `web/models` | MAC learning: floods what it does not know, sends to one port once it does, stays inside a VLAN | **PASS** |
| 02 | Inside a frame (`/studio/frame`) | `web/models` | 64 to 1518 bytes, 1522 with a tag | **PASS** |
| 03 | A broadcast in a VLAN (`/studio/vlan`) | `web/models` | Stays in the VLAN of its sender | **PASS** |
| 04 | Spanning tree (`/studio/stp`) | `web/models`, `e2e/truth` | Lowest Bridge ID, a tie by MAC, one blocked port, the spare path after a cut | **PASS** |
| 05 | Port states (`/studio/port-states`) | `web/models` | 30 seconds from plugged in to forwarding, 50 when the way to the root is lost | **PASS** |
| 06 | A network to wire (`/studio/topology`) | `web/models`, `e2e/order` | Goes round for ever in a ring, and the tree stops it. 2D and 3D | **PASS** |
| 07 | The instruction cycle (`/studio/cpu-cycle`) | `web/models` | Fetch, decode, execute, one at a time | **PASS** |
| 08 | A processor to program (`/studio/cpu-lab`) | `web/cpu` | Every trip over the buses, a jump on nought, a program without an end is stopped. 2D and 3D | **PASS** |
| 09 | Inside a processor (`/studio/chip-layers`) | `web/inside` | Each part has its own sign. 2D and 3D | **PASS** |
| 10 | Inside the computer (`/studio/inside-computer`) | `web/inside` | Each part once, none outside the picture. 2D and 3D | **PASS** |
| 11 | Put a computer together (`/studio/assembly`) | `web/build` | Asks for what a piece stands on, can always be finished. 2D and 3D | **PASS** |
| 12 | What is wrong with it? (`/studio/faults`) | `web/build` | One cause, one look that finds it | **PASS** |
| 13 | A program, line by line (`/studio/vb-lab`) | `web/vb` | Types, order of signs, If, For, While, Select Case, InputBox, a mistake with its line | **PASS** |
| 14 | A path, word by word (`/studio/paths`) | `web/windows` | From the top or from here, and where it leads nowhere | **PASS** |
| 15 | Several programs, one processor (`/studio/processes`) | `web/windows` | Turns, a queue, first come first served with a long turn | **PASS** |
| 16 | Who may do what? (`/studio/permissions`) | `web/windows` | Groups add up, a denial wins, the narrower of two doors over a network | **PASS** |
| 17 | A query, step by step (`/studio/sql-lab`) | `web/sql` | The order a database reasons in, NULL, joins, groups, a mistake by its name | **PASS** |
| 18 | JOIN, row by row (`/studio/sql-join`) | `web/models` | INNER keeps matches, LEFT keeps every row of the first table | **PASS** |
| 19 | From a drawing to tables (`/studio/erd`) | `web/design` | The key goes to the many, many to many gets its own table | **PASS** |
| 20 | Normalisation, up to 3NF (`/studio/normal-forms`) | `web/design` | Loses no row and says each thing fewer times | **PASS** |
| 21 | Two transactions at once (`/studio/transactions`) | `web/design` | All or nothing, a value that never was only without isolation | **PASS** |
| 22 | Where does each sentence belong? (`/studio/report-parts`) | `web/registry` | Seven sentences, seven parts, each with its reason | **PASS** |

## What the critique asks of the whole

| Asked for | What was done | |
|---|---|---|
| Three layers that mean something: a quiet canvas, solid paper to read on, what can be pressed (3.1) | In every room and style. By night the action is a light tint of the room, so amber keeps its one meaning | `packages/ade`, [DESIGN.md](../../DESIGN.md) |
| Keep the letters of version 3, no five new families (3.2) | Kept. No comparison was made, because nothing pointed to a better one | |
| Do not repeat one head on every page; a rail with groups (3.3) | The stage belongs to Today and to the door. Three groups with names, a rail that opens or folds, five ways on a phone and an index of the rest. Since then the owner has chosen another rail: seven places, each a picture with its name under it, and the groups behind "more" ([decision 22](../adr/0022-today-is-an-open-book.md)) | `e2e/heads`, `e2e/ways` |
| A phone first: 320 to 412, one action that stays, safe edges, the keyboard (3.4) | Each bar says how high it is, pages stop short of it, and the dock leaves while somebody writes | `e2e/widths`, `e2e/workspace` |
| Nine styles that differ in how they are built, not in the colour of a button (5.1) | Glass has two layers, spatial has distance and no turned text, liquid is on what is pressed, bento has three ranks, clay is pressed or lies flat, the loud one is loud on Today only, brutal is flat, realism lights one object | [Before and after](../evidence/v4/README.md#nine-styles), `e2e/looks` |
| Six rooms with their own colours (5.2) | The colours of ADE were kept. Those in the critique came from the toolkit; where the two differ, ADE is the one that is measured | `packages/ade/tokens.test.mjs` |
| Movement that says something, nothing that loops or counts up at each visit (6) | Bars, rings, petals and percentages are whole when a page opens and move when their value has changed. The plant opens its leaves after a lesson that was just finished | `e2e/motion`, [motion](../design/motion.md) |
| React Spring, Lottie, ECharts only for a proven need (9.2) | No need was proven. None was added | |

### Suggestions that were not followed

| Suggestion | Why |
|---|---|
| Seven different drawn rooms for the palace | One house, a palace of its own for each subject, and places that people name themselves. Six more drawings would add weight and no memory |
| Optional sounds for the break | None with a licence was chosen, and nothing should play without being asked |
| Drag sentences in "Where does each sentence belong?" | They are placed with a press or a key, which works on every device. Dragging would be a second way to the same thing |
| A mastery that lights up the places of the palace | The word beside each idea says it. A light would have to be learned first |
| Another icon for the app | The plant is the one mark, in 180, 192 and 512 px and with a safe edge for round icons. The older signs were not mixed in |
| A score of 100 | The critique offers one. It would be a number of our own about ourselves |

### The systems of section 8

Each is a part of the server or the page that was there, and none became a service of its own.

| System | Where it is | Proof |
|---|---|---|
| Brain, study director, learning GPS | `analytics/insights.py`: the next step with its reason, the same for the same record, and never forced | `api/test_insights`, `e2e/today`, `e2e/level` |
| Mastery and what is not known | `analytics/mastery.py`: worked out again from the answers that are listed | `unit/test_mastery`, `api/test_evidence` |
| Mistake DNA, confusion | `assessment/why.py`: six causes, each with its fact, or "still new" | `unit/test_diagnosis`, `api/test_mistakes`, `e2e/mend` |
| Knowledge graph | `library/knowledge.py`: every idea with its page, inside one space | `unit/test_knowledge`, `api/test_two_institutes` |
| Exam intelligence | Weights from the learner’s own papers with page and question, and a range with what it rests on | `api/test_library`, `api/test_assessment`, `e2e/centre` |
| Forgetting and revision | 1, 4, 7, 14, 30, 60 days, stretched or shortened by what somebody remembers, in their time zone | `unit/test_scheduler`, `api/test_memory` |
| Adaptive tutor and difficulty | Short, everything, or an example first; another wording; harder and easier questions by real answers; a hint and never the answer | `api/test_tutor`, `api/test_assessment` |
| Source guardian | A claim must be in the passage it names, or it is not shown | `unit/test_agents`, `unit/test_tutor_sources` |
| Study recovery | An offer first, a yes, and a way back | `api/test_planner`, `e2e/week` |
| Arbitration between models | Only when two are set up. The lower mark stands until a person looks | `unit/test_agents` |
| Personal vault | Notes on the device first, both versions of a conflict, a file to take away | `web/sync`, `e2e/notebook` |
| Simulation engine | One state for the drawing, the scene, the numbers and the words | `web/models`, `e2e/truth` |
| Learning replay | Behind each idea: its answers with their days, and the way from wrong to right | `e2e/level`, `e2e/mend` |

Search and commands from every page, focus, quiet and light modes, notices, offline, onboarding for a learner and for a teacher were there and are held by `e2e/search`, `e2e/settings`, `e2e/week`, `e2e/gate` and `e2e/desk`. A split view is new with the lesson.

## What was used, and for what

A skill counts as used when it was opened for this work. That a name stands in a registry proves nothing, and nothing is claimed for it.

| | Version | For what | Proof |
|---|---|---|---|
| superpowers, test-driven-development | The owner’s plugin, opened on 2026-12-25 | Every change in behaviour: the test first, seen to fail, the smallest change | The commits: test and code together |
| superpowers, writing-plans and verification-before-completion | Opened for earlier versions in this same session, and followed here | The plan, and that nothing is called done without a fresh run | [The plan](../superpowers/plans/2026-12-25-ascend-v4-critique.md) |
| arabic-ux-microcopy, educational-motion-review | The same | The 641 new Arabic strings were read in one go and five were corrected. Each movement was held against "what does it teach" | `docs/design/motion.md` |
| figma-use, figma-generate-design | Figma’s plugin, the same | New pages in the design file | [Figma](../design/figma.md) |
| The four skills of the toolkit: design system, learning engine, motion review, governance | Pull request 3 of the toolkit at `aad82d6e`, read and not merged | Their rules as lists to check against | |
| impeccable | Skill 4.13.20, engine 0.1.55, Apache 2.0 | Its detector on 41 pages, two sizes, day and night | [Impeccable](impeccable.md) |
| Playwright, axe-core, Vitest, Storybook, pytest | 1.63, 4.14, 5.1, 11.1, 9 | The tests | [Testing](testing.md) |
| Gitleaks, Semgrep, Bandit, pip-audit, npm audit | 8.30.1, by uvx, 1.9, by uv, npm’s | Secrets, patterns, packages | [Security](security.md) |
| MCP: Figma | Connected | The copy of the screens | The file |
| MCP: Context7, GitHub, Supabase, Vercel, Google Drive, Mobbin, Sentry, Firecrawl | There, **not called for this version** | Nothing new was taken from a library, and nothing was published. The state of the pull requests was read with `gh`. The file store was searched for the Study Library earlier, and it was not there | |
| MCP: Chrome DevTools, DeepWiki, Microsoft Learn, tldraw, Wolfram, Composio | Not connected here | The first is replaced by the browser’s own protocol through Playwright | |
| React Spring, Lottie, ECharts, n8n, Freefall, LiteLLM, Astryx, Stitch, UI/UX Pro Max | Not used | Not needed, or ruled out | |
| Models | One agent wrote and checked this. No other model was asked, and none is claimed | | |

The libraries inside the app are the ones of version 3, with the same versions: Motion, Three.js, React Three Fiber, Drei, React Flow, Recharts, TipTap, MiniSearch, Dexie, pdf.js, Workbox, hairline, thinking-orbs, border-beam. [Their register](dependencies-v3.md) stands.

## The archive of pictures

**The archive itself (330 pictures, 74 MB) did not arrive with the critique.** The link in it opens for the owner’s account only. What the critique says of a picture was held against the running app, and the numbers of pictures in the tables above are its own. What it wants to keep from the generations before is below; whether a detail of an old picture was missed cannot be said without it.

| From | To be kept | Where it is |
|---|---|---|
| V3 in Figma (001 to 056) | The plant, the house, the way of mistakes, the learner’s own apart from introductions | Kept |
| V2 rooms (057 to 102) | Choose a room at the start, explain beside the drawing, recall and then feedback, sources by kind, the clock of an exam, short settings | R15, R04, R03, R05, R12, and the welcome |
| V2 app (103 to 142) | Pins with a closer look, putting a computer together, a processor in layers, the laboratories of all subjects, the editor | R11, the 22 simulations, R23 |
| Quiet Home (143 to 152) | One point of attention, one action, stairs for the days of review | R01, and the ladder in R12 |
| Aurora Nova (153 to 184) | Data beside its drawing, focus, one way through a subject | R18, R21, R14 |
| Claude Code (185 to 212) | An ended session, spaces and roles, honest emptiness | R20, R09, every empty page |
| First prototype (213 to 216) | One prompt, one field, one’s own grade after the answer | R04 |
| Cobalt (217 to 272) | Source, lesson and bank apart, "no data" instead of a number | R14, R08 |
| Colour trials (273 to 301) | The same functions in every colour | R10 |
| First versions (302 to 328) | An answer with its page, results after handing in, strengths and weak points | R07, R05, R08. The raw name `insights.level_unknown` of picture 317 cannot come back: both languages must hold every key |
| Icons (329, 330) | One mark | The plant, see above |

### What the critique says and the app does not show

- The contradiction in the numbers of spanning tree (018). It is in the design file, where every list of version 3 shows its first entry. The new pages show the chosen ones.
- Two subjects that seem to be one (003). They are two.
- Bars that hide the last lines of a page (035 to 056). On long pictures the bar is in the middle. In a window, the end of a page stops above it; what was wrong was the focus, and that was put right in 0.3.1.

## What could not be tried here

| | Why | Instead |
|---|---|---|
| The owner’s Study Library (R03-05) | The seven subjects with their guides, exams and solutions were not found in the connected Drive | Made-up files with pages, questions and solutions, and seven introductions that say who wrote them |
| Installing on Android (R20-05), an Android keyboard (R23-02), the feel of a real phone | There is no phone here | Chromium’s own check, the browser’s events for composing, a processor four times slower and a slow line |
| A real graphics card | There is none here | The scenes are drawn in software: that they rest, close and give way is proven, how smoothly they run is not |
| A real screen reader, a person who relies on one | Neither was here | axe on every page, names, order and focus by test. **This is still the most useful next check** |
| Learners | Nobody was asked or watched | Presses were counted in a browser |
| The owner’s laptop | Not reached | Reading a scan waits for 1.5 GB of free memory |
| Vercel itself, and its network | Nothing was published | Supabase’s own database, pooler and file store ran here in containers: the server’s tests in them, the update of the tables as the owner will do it, and signing up, files, reviews and the installed app on two containers that are frozen between requests |

[What else is known](../known-issues.md).

## Again

```bash
cd apps/api && uv run pytest && uv run mypy ascend && uv run ruff check .
```

```bash
cd apps/web && npm run check && npm run budget && npm run e2e
```

```bash
cd apps/storybook && npm run build && npm run check
```

```bash
cd packages/ade && node --test
```

The way back to 0.3.1 is [a page of its own](../guides/rollback.ar.md).
