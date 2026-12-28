# Version 0.4.0: before, after, and what moves

Every picture here was taken by a browser from the running app, with made-up people and introductory content. **Before** is 0.3.1, commit `61eb620`, which is what is published. **After** is the working version. Both ran on one computer at the same time, over copies of one database, for the same made-up learner, with the browser’s clock at ten past ten in the morning, so that both stand in the same light. Each picture shows a desktop (1280 x 832) and a phone (390 x 844) as somebody sees them when the page opens. They were taken on 2026-12-26. What was put right after that keeps things from moving and makes some quiet words a little darker; the pages look the same.

What was changed and why: [the critique, line by line](../../reports/critique-v4.md), [بالعربي](../../reports/critique-v4.ar.md). Every point with its test: [acceptance.csv](acceptance.csv). The last run, test by test: [tests](tests/README.md). What was measured, as it came out: [measures](measures/README.md). [Every file that changed](files.txt).

## Every screen

| | Before | After |
|---|---|---|
| **R01** Today | ![Today, before](before/01-today.webp) | ![Today, after](after/01-today.webp) |
| **R02** Study | ![Study, before](before/02-study.webp) | ![Study, after](after/02-study.webp) |
| **R03** Library | ![Library, before](before/03-library.webp) | ![Library, after](after/03-library.webp) |
| **R04** Review | ![Review, before](before/04-review.webp) | ![Review, after](after/04-review.webp) |
| **R05** Exams | ![Exams, before](before/05-exams.webp) | ![Exams, after](after/05-exams.webp) |
| **R06** Plan | ![Plan, before](before/06-plan.webp) | ![Plan, after](after/06-plan.webp) |
| **R07** Ask | ![Ask, before](before/07-ask.webp) | ![Ask, after](after/07-ask.webp) |
| **R08** Your level | ![Your level, before](before/08-level.webp) | ![Your level, after](after/08-level.webp) |
| **R09** Classes | ![Classes, before](before/09-classes.webp) | ![Classes, after](after/09-classes.webp) |
| **R10** Look studio | ![Look studio, before](before/10-look.webp) | ![Look studio, after](after/10-look.webp) |
| **R11** Memory palace | ![Memory palace, before](before/11-palace.webp) | ![Memory palace, after](after/11-palace.webp) |
| **R12** Study settings | ![Study settings, before](before/12-study-settings.webp) | ![Study settings, after](after/12-study-settings.webp) |
| **R13** Concept map | ![Concept map, before](before/13-map.webp) | ![Concept map, after](after/13-map.webp) |
| **R14** Lessons of a subject | ![Lessons of a subject, before](before/14-lessons.webp) | ![Lessons of a subject, after](after/14-lessons.webp) |
| **R15** Lesson | ![Lesson, before](before/15-lesson.webp) | ![Lesson, after](after/15-lesson.webp) |
| **R16** Mistakes | ![Mistakes, before](before/16-mistakes.webp) | ![Mistakes, after](after/16-mistakes.webp) |
| **R17** Learning studio | ![Learning studio, before](before/17-studio.webp) | ![Learning studio, after](after/17-studio.webp) |
| **R18** Simulation | ![Simulation, before](before/18-simulation.webp) | ![Simulation, after](after/18-simulation.webp) |
| **R19** A class | ![A class, before](before/19-class.webp) | ![A class, after](after/19-class.webp) |
| **R20** Sign in | ![Sign in, before](before/20-signin.webp) | ![Sign in, after](after/20-signin.webp) |
| **R21** Break | ![Break, before](before/21-break.webp) | ![Break, after](after/21-break.webp) |
| **R22** A page that is not here | ![A page that is not here, before](before/22-missing.webp) | ![A page that is not here, after](after/22-missing.webp) |
| **R23** Notes | ![Notes, before](before/23-note.webp) | ![Notes, after](after/23-note.webp) |

## In the middle of it

| | Before | After |
|---|---|---|
| **Spanning tree**, after SW2 was given the lower priority and the last step was reached. On the phone the picture and the steps were not in one window | ![Before](before/18-played.webp) | ![After](after/18-played.webp) |
| **A wrong answer**, which was good and stayed as it was | ![Before](before/15-wrong.webp) | ![After](after/15-wrong.webp) |

## Every state

On a phone. What a page says when there is nothing, too little, no network, no permission, or a question that is still open.

| **The first day** | **Level, first day** | **Too few answers** | **On its way** | **Refused** |
|---|---|---|---|---|
| ![The first day](states/new-today.webp) | ![Level, first day](states/new-level.webp) | ![Too few answers](states/little-known.webp) | ![On its way](states/wait.webp) | ![Refused](states/refused.webp) |
| Three ways to begin, and no number | Nothing known is not nought | "Not enough yet", and how many are missing | The name of the page is there at once | What went wrong, and a way to ask again |
| **No network: Today** | **No network: Review** | **No network: a note** | **A session that ended** | **Somebody else’s** |
| ![No network: Today](states/offline-today.webp) | ![No network: Review](states/offline-review.webp) | ![No network: a note](states/offline-note.webp) | ![A session that ended](states/ended.webp) | ![Somebody else’s](states/not-yours.webp) |
| As it was last seen | Kept, and sent later | Where its words are | Why, and back to the same page | The same as deleted, without a name |
| **"I have forgotten"** | **A card that was tried** | **The answer, please** | **An exam is open** | **Not in the files** |
| !["I have forgotten"](states/forgot.webp) | ![A card that was tried](states/turned.webp) | ![The answer, please](states/hint.webp) | ![An exam is open](states/locked.webp) | ![Not in the files](states/no-source.webp) |
| The answer, and the idea in other words | What was written beside what is right | A hint and no answer | Said before anybody asks | An honest no |
| **In the files** | **A file** | **Two ideas** | **Guess first** | **The palace asks** |
| ![In the files](states/answered.webp) | ![A file](states/source.webp) | ![Two ideas](states/mended.webp) | ![Guess first](states/guess.webp) | ![The palace asks](states/walk.webp) |
| Quoted, with its source | How each page was read | Side by side, with where they are from | The answer waits | Before it shows |
| **The rest of the ways** | **Search** | **A paper** | **With a keyboard** | **320 px, letters of 200%** |
| ![The rest of the ways](states/more.webp) | ![Search](states/search.webp) | ![A paper](states/paper.webp) | ![With a keyboard](states/keyboard.webp) | ![320 px, letters of 200%](states/narrow.webp) |
| In groups, with a search | Ideas, lessons and passages | Its clock, its marks, its flags | The field and its button stay | Nothing lies on words |

### Letters twice as large

Today, the plan, the lessons, the mistakes and a class, on a phone whose owner asked for letters of 200%.

| Before | After |
|---|---|
| ![Before](states/large-before.webp) | ![After](states/large-after.webp) |

## Nine styles

The same page and the same functions. What changes is what things are made of and how they are put together.

| Before | After |
|---|---|
| ![Nine styles, before](looks/nine-before.webp) | ![Nine styles, after](looks/nine-after.webp) |
| ![Nine styles on a phone, before](looks/nine-phone-before.webp) | ![Nine styles on a phone, after](looks/nine-phone-after.webp) |

A lesson in the same nine: the loud ones are quiet here.

![A lesson in nine styles](looks/nine-lesson.webp)

## Six rooms, by day and by night

![Six rooms](looks/rooms.webp)

## What moves

Recordings of the running app. Under each, the same movement as still frames. Nothing here moves for somebody who asked for stillness, and nothing is said by movement alone.

| Movement | What it tells | Recording | Frames |
|---|---|---|---|
| A choice changes the network | One state for the fields, the numbers in the nodes, the marks and the words | ![](motion/spanning-tree.webp) | ![A choice changes the network](motion/spanning-tree-frames.webp) |
| A card after an attempt | What was written is held against what is right | ![](motion/card-turned.webp) | ![A card after an attempt](motion/card-turned-frames.webp) |
| What was missed | Moves after a yes, and goes back | ![](motion/missed-moved.webp) | ![What was missed](motion/missed-moved-frames.webp) |
| A walk through the palace | It asks who stands there first | ![](motion/palace-walk.webp) | ![A walk through the palace](motion/palace-walk-frames.webp) |
| A look that is tried | The page of the app itself, before anything is kept | ![](motion/look-tried.webp) | ![A look that is tried](motion/look-tried-frames.webp) |
| The rest of the ways | A sheet comes and goes | ![](motion/the-rest-of-the-ways.webp) | ![The rest of the ways](motion/the-rest-of-the-ways-frames.webp) |
| A lesson beside its experiment | Steps on one side, words on the other | ![](motion/desk.webp) | ![A lesson beside its experiment](motion/desk-frames.webp) |

The movements of version 3 (a question on its way, a right answer, the drawings, the break) are the same and [are shown there](../v3/README.md#what-moves).
