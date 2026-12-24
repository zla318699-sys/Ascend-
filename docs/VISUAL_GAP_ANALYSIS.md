# Visual gap analysis

What the app looked like on 2026-12-24 at `55a9ddf`, screen by screen, against the owner's references ([matrix](VISUAL_REFERENCE_MATRIX.md)), and what each screen must become. The state after the work is in [the evidence](evidence/v2/README.md).

## How it was looked at

| | |
|---|---|
| Published app | The public pages at `my-ascend-study.vercel.app`, desktop and phone, opened in a browser. Nothing behind an account was opened there: signing up needs the owner's code, and an audit should not write to a live service. The page that is published is the build of the same commit |
| The rest | The same commit on this computer, with two made-up accounts: one new and empty, one in use (four subjects, four lessons, reviews due, an exam in nine days), and a made-up institute with a teacher and three students |
| Sizes | 1280 x 800, 820 x 1180, 390 x 844 |
| Looks | Six rooms by day and by night ([earlier previews](previews/README.md)), and night again here |
| Counted | On the ten main pages of the empty account, and on the public pages of the published app: 0 `canvas`, 0 `img`, 0 `video`. Drawings are SVG |
| Not looked at | A real phone, a real graphics card, Windows. They need the owner's devices |

Each picture below shows, from left to right, the empty account, the account in use, and the phone. Pages behind data have one or two of them.

## What is wrong, in one paragraph

Nothing is broken: the functions work, the text is clear, contrast and direction are right. But every page is built from one flat card, one heading size and one beige, so nothing is seen before it is read. There is no object to look at, no light, no depth and no difference between a page that matters now and one that does not. An empty account, which is where everyone starts, shows a sentence and a button on seven of ten pages. Motion is limited to a plant that opens once, a title that moves and colours that fade.

## Causes in the code

| Cause | Where |
|---|---|
| Home hides everything but the first block without a plant | `features/today/today.tsx:76` |
| The 3D plant is asked for only when there are leaves | `plant/stage.tsx:28` |
| An empty state may have a picture, and no page passes one | `ui/feedback.tsx:61` and its callers |
| One surface, two shadows, three radii for everything | `styles/app.css`, `packages/ade/source.mjs` |
| A button changes colour only | `ui/button.tsx:7` |
| Settings choose a room, not a style, and do not say why 3D is off | `features/settings/look.tsx`, `rooms.tsx` |
| No test looks at an empty account or at motion as a person sees it | `e2e/motion.spec.ts` |

## The owner's own audit

`ASCEND_VISUAL_GAP_ANALYSIS.md`, handed over with the directive, was read and checked against the code: its causes are confirmed, and the numbers S01 to S14 are kept here. One thing differs: it saw seven videos, and this work received six (V5 is missing), so nothing here claims to have analysed V5.

## Screens

### S01 Home, `/`

![S01-home](evidence/v2/before/S01-home.webp)

| | |
|---|---|
| Reference | I8, I4, V1; I1, V7 |
| Layout | One green block, then lists. An empty account shows the block alone and nothing under it (`today.tsx:76` hides every other part) |
| Type | Heading of 28 px, no display line, no large figure |
| Colour | Two flat greens. The room changes the buttons more than the light |
| Spacing | Tiles of one width, 60 per cent of an empty first page is blank |
| Order | Everything has the same weight |
| 2D motion missing | Only the plant opens, once in a session. Numbers and the week jump into place |
| 3D missing | None with an empty account (`plant/stage.tsx:28` needs at least one leaf). A stem in an arch otherwise |
| Function missing | Journey of the day, focus state, exam countdown as a tile, a first path for a new account |
| Correction | A stage with one real object, a display line and one action, then a bento: journey, reviews, week, exam, weak points, subjects. The same frame for an empty account with true zeros and "not started" |
| Tools | ADE, Motion, the studio, R3F |
| Accepted when | An empty and a used account both fill 1280 x 800 and 390 x 844. No number without a source. One object is on the page before any script for 3D |

### S02 Study, `/study`

![S02-study](evidence/v2/before/S02-study.webp)

| | |
|---|---|
| Reference | I2; I5, V5 |
| Layout | A coloured bar and a list of rows. Empty: a sentence and a button in the middle of a blank page |
| Type | One size of heading (28 px) on every page |
| Colour | Two flat bars, green and sand |
| Spacing | Long rows with nothing between title and button |
| Order | The next lesson and the others look alike after the first bar |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | What a lesson looks like before one exists. Notes, recovery session, saved position |
| Correction | A workbench: continue, a shelf of lessons by subject with progress, a recovery session, notes. Empty: the cycle of a lesson shown with an example that is marked as an example |
| Tools | ADE, Motion, the studio |
| Accepted when | The cycle can be stepped through by hand and by keyboard. Nothing it shows is stored |

### S03 Library, `/library`

![S03-library](evidence/v2/before/S03-library.webp)

| | |
|---|---|
| Reference | I4, V7; I8 |
| Layout | Four identical cards, then a text list of seven introductions |
| Type | One size of heading (28 px) on every page |
| Colour | White cards on beige |
| Spacing | Cards hold two words and 60 per cent air |
| Order | A subject cannot be told from another without reading |
| 2D motion missing | None on arrival; the title moves to the subject page |
| 3D missing | None |
| Function missing | Search across everything, resume in a subject, mastery on the card |
| Correction | A shelf: each subject has its object, its mastery and its next step. Introductions are objects too. Search on top. The object travels into the subject page |
| Tools | The studio, Motion, MiniSearch |
| Accepted when | Seven subjects, seven objects, a notebook for the learner's own. Search answers without a connection |

### S04 Review, `/review`

![S04-review](evidence/v2/before/S04-review.webp)

| | |
|---|---|
| Reference | I5; I8, V5 |
| Layout | A form with a question. Empty: one sentence |
| Type | One size of heading (28 px) on every page |
| Colour | White on beige |
| Spacing | Good |
| Order | Question first, which is right |
| 2D motion missing | The card turns, the grades do not answer |
| 3D missing | None |
| Function missing | Dates to come, and how the intervals work, when nothing is due |
| Correction | A soft card one can hold, grades that give under the finger, the next date after each. Empty: the path 1, 4, 7, 14, 30, 60 as a method, marked so, and the real next date when there is one |
| Tools | ADE, Motion, the studio |
| Accepted when | The answer never shows before a try or a skip. Without motion the card changes without turning |

### S05 Exams, `/exams`

![S05-exams](evidence/v2/before/S05-exams.webp)

| | |
|---|---|
| Reference | I4; V5 |
| Layout | Title, button, one sentence |
| Type | One size of heading (28 px) on every page |
| Colour | Beige only |
| Spacing | Blank from 200 px down |
| Order | Nothing leads |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | Readiness, past papers, distribution of topics, all in one place |
| Correction | A readiness centre for each subject: range, weight of topics against mastery, days left, what to do next. Then papers. Making an exam in three steps |
| Tools | Recharts or SVG, Motion, the studio |
| Accepted when | A range and its evidence, never one number. "Not enough answers" says how many are missing |

### S06 Plan, `/plan`

![S06-plan](evidence/v2/before/S06-plan.webp)

| | |
|---|---|
| Reference | I4, I2; V2 |
| Layout | A list of the day and three small boxes. Empty: a sentence, although the week exists |
| Type | One size of heading (28 px) on every page |
| Colour | Beige and white |
| Spacing | Good in use |
| Order | The day is clear, the week is five grey dashes |
| 2D motion missing | Days change at once |
| 3D missing | None |
| Function missing | Seeing the hours of a week, missed work brought back in sight |
| Correction | The week as columns with free and busy hours, the day beside it, reasons on each block, missed work in its own strip |
| Tools | ADE, Motion, the studio |
| Accepted when | An empty week still shows its hours. A moved block is seen moving |

### S07 Ask, `/ask`

![S07-ask](evidence/v2/before/S07-ask.webp)

| | |
|---|---|
| Reference | I1, I3; V6 |
| Layout | A field at the bottom of an empty page |
| Type | One size of heading (28 px) on every page |
| Colour | Beige |
| Spacing | The field and the examples are 400 px apart |
| Order | Nothing says where answers come from |
| 2D motion missing | Answers appear at once |
| 3D missing | None |
| Function missing | Ask about this page, from anywhere |
| Correction | The object of the page, examples from the learner's own concepts, the source card first in the answer. A panel that opens over any lesson or file |
| Tools | ADE, Motion, the studio |
| Accepted when | The state of the model is always said. Examples are never sent by themselves |

### S08 Progress, `/insights`

![S08-insights](evidence/v2/before/S08-insights.webp)

| | |
|---|---|
| Reference | I4; V2, I8 |
| Layout | Two columns of bars. Empty: a sentence |
| Type | One size of heading (28 px) on every page |
| Colour | One green tile, red bars |
| Spacing | Good |
| Order | The range leads, which is right |
| 2D motion missing | Bars grow, once |
| 3D missing | None |
| Function missing | Calendar of study, forgetting over time, strengths, time of day, what to do next |
| Correction | A bento of decisions: range, map of mastery, calendar of study days, forgetting, kinds of mistakes, next actions. Empty: the same frame with "after N answers" |
| Tools | Recharts, SVG, the studio |
| Accepted when | Every figure opens what it was made of, and has a table |

### S09 Classes, `/classes`

![S09-classes](evidence/v2/before/S09-classes.webp)

| | |
|---|---|
| Reference | I4; I5, V4 |
| Layout | Title, button, a sentence |
| Type | One size of heading (28 px) on every page |
| Colour | Beige |
| Spacing | Blank |
| Order | Nothing leads |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | What a class gives, before joining |
| Correction | A page that explains the code, the object, and class tiles with work due |
| Tools | ADE, the studio |
| Accepted when | Roles stay as they are |

### S10 Appearance, `/settings`

![S10-settings](evidence/v2/before/S10-settings.webp)

| | |
|---|---|
| Reference | V1; I1 to I8 |
| Layout | Six cards, then rows of switches |
| Type | Small headings |
| Colour | The best page of the current app |
| Spacing | Good |
| Order | Rooms lead |
| 2D motion missing | The room fades |
| 3D missing | A plant that says "when the device can" and not why it does not |
| Function missing | Style, quiet mode, performance mode, a preview |
| Correction | Theme and Style Studio: a live preview of one page, then room, style, light, motion, 3D, each on its own, and the reason when 3D is off |
| Tools | ADE, Storybook |
| Accepted when | Nine styles in six rooms by day and night, chosen apart. The reason for no 3D is written |

### S11 Memory palace, `/review/palace`

![S11-palace](evidence/v2/before/S11-palace.webp)

| | |
|---|---|
| Reference | V4; I8 |
| Layout | Two form fields. No place to be seen |
| Type | One size of heading (28 px) on every page |
| Colour | White boxes |
| Spacing | A list 900 px long |
| Order | The text box leads |
| 2D motion missing | None |
| 3D missing | The room itself |
| Function missing | Walking through, and a try before the answer |
| Correction | An isometric home with five stations. A point on the room or a row in the list opens a station; walking asks before it shows |
| Tools | The studio, R3F, drei, Motion |
| Accepted when | Works by keyboard and without 3D. An image is stored only on Save |

### S12 Study settings

![S12-settings-study](evidence/v2/before/S12-settings-study.webp)

| | |
|---|---|
| Reference | I4; V5 |
| Layout | A form |
| Type | Small |
| Colour | White fields |
| Spacing | Good |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | Seeing what a change does |
| Correction | Groups, and a line of dates that follows the numbers before they are saved |
| Tools | ADE, Motion |
| Accepted when | Unsaved changes are said |

### S13 Account

![S13-settings-account](evidence/v2/before/S13-settings-account.webp)

| | |
|---|---|
| Reference | I3, I4 |
| Layout | Forms under each other |
| Type | Small |
| Colour | White fields |
| Spacing | Long |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | Groups with the state of each: name, password, codes, devices |
| Tools | ADE |
| Accepted when | No decoration around secrets |

### S14 Data

![S14-settings-data](evidence/v2/before/S14-settings-data.webp)

| | |
|---|---|
| Reference | I4; V5 |
| Layout | Rows |
| Type | Small |
| Colour | White |
| Spacing | Good |
| Order | Danger looks like the rest |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | Tiles for export, models, automation, and a separate place for what cannot be undone |
| Tools | ADE |
| Accepted when | What deletes looks different and asks |

### R01 A subject, `/library/:id`

![R01-subject-files](evidence/v2/before/R01-subject-files.webp)

| | |
|---|---|
| Reference | V7; I4, I8, V5 |
| Layout | Title, tabs, rows |
| Type | One size of heading (28 px) on every page |
| Colour | Beige and white |
| Spacing | Good |
| Order | Title leads |
| 2D motion missing | The title moves from the card |
| 3D missing | None |
| Function missing | Files sorted as guide, exams, solutions. Stages of reading a file |
| Correction | The subject's object and light on top, next step beside it, files in their three groups, reading in true stages |
| Tools | The studio, Motion |
| Accepted when | Stages come from the server |

### R02 Lessons

![R02-subject-lessons](evidence/v2/before/R02-subject-lessons.webp)

| | |
|---|---|
| Reference | I4 |
| Layout | Rows |
| Type | Small |
| Colour | White |
| Spacing | Good |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | What a lesson needs before it |
| Correction | A path of lessons with mastery and what comes first |
| Tools | ADE, Motion |
| Accepted when | Keyboard order is the learning order |

### R03 Past exams

![R03-subject-exams](evidence/v2/before/R03-subject-exams.webp)

| | |
|---|---|
| Reference | I4; V2 |
| Layout | Bars |
| Type | Small |
| Colour | Green bars |
| Spacing | Good |
| Order | Good |
| 2D motion missing | Bars do not grow |
| 3D missing | None |
| Function missing | Weight against mastery |
| Correction | Topics by weight, coloured by mastery, with a table |
| Tools | SVG |
| Accepted when | No chance of a question is claimed |

### R04 Map, `/map`

![R04-subject-map](evidence/v2/before/R04-subject-map.webp)

| | |
|---|---|
| Reference | I2; V4 |
| Layout | A small map in a large box |
| Type | Tiny text in nodes |
| Colour | Three colours of node |
| Spacing | The map fills a fifth of its box |
| Order | Hard to read |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | Open and close branches, show only weak ones, open content from a node |
| Correction | A map that fits its box, branches that open, the path to a concept lit, a panel with explanation, question and source |
| Tools | React Flow, Motion |
| Accepted when | Every node opens something true. A list says the same |

### R05 Question bank

![R05-subject-questions](evidence/v2/before/R05-subject-questions.webp)

| | |
|---|---|
| Reference | I5 |
| Layout | Rows |
| Type | Small |
| Colour | White |
| Spacing | Good |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | Cards with filters and the source |
| Tools | ADE |
| Accepted when | Answers follow the role |

### R06 Reading a file, `/read/:id`

![R06-reader](evidence/v2/before/R06-reader.webp)

| | |
|---|---|
| Reference | I2; I3 |
| Layout | A page in the middle and a bar below |
| Type | Good |
| Colour | Good |
| Spacing | Good |
| Order | The page leads, which is right |
| 2D motion missing | None |
| 3D missing | None. None is wanted |
| Function missing | Notes beside the page, ask about this page |
| Correction | Page in front, notes and questions in a side panel, a round bar of tools |
| Tools | TipTap, Motion |
| Accepted when | The page stays the largest thing |

### R07 A lesson, `/study/session/:id`

![R07-session](evidence/v2/before/R07-session.webp)

| | |
|---|---|
| Reference | I2; I5, V5 |
| Layout | Text at the start side, 40 per cent of a desktop is empty |
| Type | Comfortable |
| Colour | Beige |
| Spacing | Good |
| Order | The part leads, which is right |
| 2D motion missing | Steps change at once |
| 3D missing | Only one lesson of seven subjects has a 3D view |
| Function missing | Notes with structure, more visual explanations, a visual-first mode |
| Correction | Text and picture side by side on a wide screen, soft answers, steps that hand over, notes and ask in a panel |
| Tools | Motion, the player, R3F, TipTap |
| Accepted when | The answer is not in the page before the attempt |

### R08 Mixed questions, `/practice`

![R08-practice](evidence/v2/before/R08-practice.webp)

| | |
|---|---|
| Reference | I5; V5 |
| Layout | As the lesson |
| Type | Good |
| Colour | White |
| Spacing | Good |
| Order | Good |
| 2D motion missing | Choices do not answer the finger |
| 3D missing | None |
| Function missing | Sessions made of one's own mistakes or weak points |
| Correction | Soft choices, a session for mistakes and one for a weak concept |
| Tools | Motion |
| Accepted when | No mark before an answer |

### R09 An exam paper

![R09-paper](evidence/v2/before/R09-paper.webp)

| | |
|---|---|
| Reference | I4 |
| Layout | As the lesson |
| Type | Good |
| Colour | White |
| Spacing | Good |
| Order | The clock is small |
| 2D motion missing | None, on purpose |
| 3D missing | None, on purpose |
| Function missing | None |
| Correction | Quieter frame, larger clock that can be hidden, map of questions |
| Tools | ADE |
| Accepted when | Nothing moves but the clock. No key in the page |

### R10 Welcome

![R10-welcome](evidence/v2/before/R10-welcome.webp)

| | |
|---|---|
| Reference | V1; V7 |
| Layout | Six cards |
| Type | Small |
| Colour | Good |
| Spacing | Good |
| Order | Good |
| 2D motion missing | Steps change at once |
| 3D missing | None |
| Function missing | Style beside the room |
| Correction | Three steps with an object each; the room floods the page |
| Tools | Motion, the studio |
| Accepted when | Can be skipped |

### R11 Sign in, `/signin` (published app)

![R11-signin](evidence/v2/before/R11-signin.webp)

| | |
|---|---|
| Reference | I8; V1 |
| Layout | Form and a drawing in a block |
| Type | 28 px |
| Colour | Flat green |
| Spacing | Good |
| Order | Good |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | The seed under glass in daylight, a display line, the form on paper |
| Tools | The studio |
| Accepted when | Form works before the picture comes |

### R12 Register (published app)

![R12-register](evidence/v2/before/R12-register.webp)

| | |
|---|---|
| Reference | I8; V5 |
| Layout | Form and a drawing |
| Type | 28 px |
| Colour | Flat green |
| Spacing | Long form |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | The same frame, fields in two groups |
| Tools | The studio, Motion |
| Accepted when | Every error says what to do |

### R13 Recover (published app)

![R13-recover](evidence/v2/before/R13-recover.webp)

| | |
|---|---|
| Reference | I3 |
| Layout | Form and a drawing |
| Type | 28 px |
| Colour | Flat green |
| Spacing | Good |
| Order | Good |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | The same frame, calm |
| Tools | ADE |
| Accepted when | Nothing distracts |

### R14 A class, `/classes/:id` (teacher)

![R14-class](evidence/v2/before/R14-class.webp)

| | |
|---|---|
| Reference | I4 |
| Layout | Rows and a table |
| Type | Small |
| Colour | White |
| Spacing | Good |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | Tiles: who needs help, work due, then the table |
| Tools | ADE, SVG |
| Accepted when | Only what the role may see |

### R15 A student in a class

![R15-student](evidence/v2/before/R15-student.webp)

| | |
|---|---|
| Reference | I4 |
| Layout | Bars |
| Type | Small |
| Colour | White |
| Spacing | Good |
| Order | Good |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | The same tiles as Progress, in the teacher's words |
| Tools | ADE, SVG |
| Accepted when | Neutral words |

### R16 Institute, `/institute`

![R16-institute](evidence/v2/before/R16-institute.webp)

| | |
|---|---|
| Reference | I4 |
| Layout | Rows |
| Type | Small |
| Colour | White |
| Spacing | Good |
| Order | Even |
| 2D motion missing | None |
| 3D missing | None |
| Function missing | None |
| Correction | Counts, people, codes and the record as tiles |
| Tools | ADE |
| Accepted when | Roles are checked by the server |
