# Version 3: before, after, and what moves

Every picture here was taken by a browser from the running app, with made-up people and introductory content. **Before** is version 0.2.0, commit `083bc07`; **after** is version 0.3.0. Both ran on one computer at the same time, over one database, with one learner, so what differs between two pictures is the app. The owner's own film is private and is not in the repository.

What was changed and why: [the review of the whole interface](../../reports/impeccable.md), [the letters](../../adr/0018-letters-for-reading-and-letters-for-use.md), [the drawings](../../adr/0019-a-drawing-for-what-is-not-here.md), [the libraries](../../reports/dependencies-v3.md).

## Letters

| | Before | After |
|---|---|---|
| **A lesson**, where people read for a quarter of an hour | ![A lesson, before](before/session.webp) | ![A lesson, after](after/session.webp) |
| **Mixed terms**: addresses, commands, port names | ![Terms, before](before/terms.webp) | ![Terms, after](after/terms.webp) |

Look at the number over "أيام فاضلة": eight days were left, and it read as none. El Messiri rounds ٧ and ٨ until they look like a zero, and it set every number that matters. It was found only here, with the two versions side by side.

Before, Latin words came from Vazirmatn, which draws them as Roboto, and El Messiri's own Latin is half as heavy as its Arabic. Now titles and lessons are set in Alyamama, and everything small in Vazirmatn with Atkinson Hyperlegible Next, in which I, l and 1 cannot be taken for each other.

## Pages

| | Before | After |
|---|---|---|
| **Today** | ![Today, before](before/home.webp) | ![Today, after](after/home.webp) |
| **The Learning Studio** | ![Studio, before](before/studio.webp) | ![Studio, after](after/studio.webp) |
| **Ask** | ![Ask, before](before/ask.webp) | ![Ask, after](after/ask.webp) |
| **Library** | ![Library, before](before/library.webp) | ![Library, after](after/library.webp) |
| **Files of a subject** | ![Files, before](before/files.webp) | ![Files, after](after/files.webp) |
| **Notebook of mistakes** | ![Mistakes, before](before/mistakes.webp) | ![Mistakes, after](after/mistakes.webp) |
| **Week plan** | ![Plan, before](before/plan.webp) | ![Plan, after](after/plan.webp) |
| **Exams** | ![Exams, before](before/exams.webp) | ![Exams, after](after/exams.webp) |
| **Account** | ![Account, before](before/account.webp) | ![Account, after](after/account.webp) |
| **A page that does not exist** | ![Missing, before](before/missing.webp) | ![Missing, after](after/missing.webp) |
| **In English** | ![English, before](before/english.webp) | ![English, after](after/english.webp) |

## Letters twice as large

A phone whose owner asked for letters of 200%. Before, 15 of 36 pages could be pushed sideways, and this is how the plan looked.

| Before | After |
|---|---|
| ![Plan with large letters, before](before/large.webp) | ![Plan with large letters, after](after/large.webp) |

## Moments between pages

A question on its way, its answer with the steps that led to it, a file held over its place, a file being read, a right answer, and a form that was refused.

![Six moments](after/moments.webp)

## What moves

Recordings of the running app on a phone. Under each, the same movement as still frames.

| Movement | What it tells | Recording | Frames |
|---|---|---|---|
| A question on its way | It is being looked for; then what was found, and how. The server answers in a tenth of a second here and was held for two, so that the waiting can be seen | ![](motion/question-on-its-way.webp) | ![A question on its way](motion/question-on-its-way-frames.webp) |
| The drawings of the studio | What each simulation does | ![](motion/drawings-answer.webp) | ![Drawings answer when they come into view](motion/drawings-answer-frames.webp) |
| A sheet goes back | It came from below, and returns there | ![](motion/sheet-goes-back.webp) | ![A sheet comes and goes](motion/sheet-goes-back-frames.webp) |
| A right answer | Right, and the idea grew | ![](motion/right-answer.webp) | ![A right answer is marked](motion/right-answer-frames.webp) |
| The break | Four seconds in, six out | ![](motion/break.webp) | ![A glass loop grows and shrinks](motion/break-frames.webp) |

The break is drawn by the graphics card. The computer that recorded it has none, so its processor drew it: the recording proves what it does, not how smoothly.

## The design file

Pictures taken from [Figma](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw) and not from the app: fourteen of the 22 phone screens, and Today in the nine styles. The words are text, the boxes are frames and the colours are ADE's variables ([how they were made](../../design/figma.md)).

| Phone screens | Nine styles |
|---|---|
| ![Phone screens in Figma](figma/phone.webp) | ![Nine styles in Figma](figma/styles.webp) |

## What is not shown

- No real phone took a picture: sizes were set in the browser.
- Reduced movement has no recording. `e2e/moves.spec.ts` checks what stops and what stays.
