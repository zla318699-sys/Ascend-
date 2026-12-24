# The design file

[ASCEND STUDY - ADE Design System and Screens](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw)

It owns layout and flows. Colours, shapes, type and motion come from `packages/ade`; when the two disagree, the file is corrected ([decision 5](../adr/0005-ade-owns-tokens-figma-owns-layout.md)).

| Page | What is on it |
|---|---|
| Foundations | Colour, type, shape and space, from ADE's variables |
| Components | The components below, with their states |
| Mobile screens | Sign-in, rooms, today, the lesson in three steps, a subject, review, plan, exam, your level, settings |
| Desktop screens | Today, study session, a teacher's class, library, your level |
| Six identities | A phone and a desktop screen in the six rooms, light and dark |
| User flows | First visit, the learning cycle, an exam, a teacher's assignment, reviewing offline |
| Motion and accessibility | Durations, what may move, contrast, keyboard and still versions |
| **V2 Phone screens** | Twenty screens at 390 px: the fourteen of the directive (S01 to S12, a class, sign-in), the concept map, a subject, a lesson, the notebook of mistakes, the Learning Studio and a simulation |
| **V2 Desktop screens** | The same twenty at 1280 px |
| **V2 Nine styles** | Today in the nine styles, in one room |

The first seven pages are version 1 and stay as a record. Where they differ from the V2 pages, the V2 pages hold.
Switch a room with the variable modes: `ADE Identity` has six, `ADE Appearance` has light and dark, and `ADE Style` has nine, with radius, line, gap, blur and weight. On the V2 phone and desktop screens 94% of the solid colours and of the gradients of tiles, walls and buttons are these variables, so choosing a mode on a screen changes its room, by day and by night. This was tried with Ocean Granite at night. The objects are pictures in the light of Sage Whiskers, and a few soft glows keep their colour. The nine styles are drawn in one room and do not follow the modes.

## Components and code

Code Connect keeps its links in a published library, and Figma refused the request because this file is not one. Publishing a library is part of its paid plans. So each component says in its own description what it is for and where its code is:

| Component | Code |
|---|---|
| Plant | `apps/web/src/plant/plant.tsx`, numbers in `plant/geometry.ts` |
| Button | `apps/web/src/ui/button.tsx` |
| Chip, Notice | `apps/web/src/ui/feedback.tsx` |
| Field | `apps/web/src/ui/field.tsx` |
| Answer option | `apps/web/src/features/study/question.tsx` |
| Nav item, Tab item, Tab bar | `apps/web/src/app/shell.tsx` |
| Agenda row | `apps/web/src/features/plan/timeline.tsx` |
| Concept row | `apps/web/src/features/progress/progress.tsx` |
| Grade button | `apps/web/src/features/review/review.tsx` |

## How the V2 screens were made

From the running app, on 2026-12-24, as layers that can be edited: text is text, boxes are frames. So the file shows what is there, not a wish. The app was changed first where a layout was wrong, and the screen made again. A layout decided in the file goes the other way: the app follows it.

The tool that makes layers of a page does not know that a line begins at the right in Arabic, and measures with other letters. So each screen is finished in the file: every line starts at the right, lines break where they break in the app, and the colours are bound to ADE's variables. The outline of the great word and the pattern of Maximalism were drawn there by hand. Look at each page after such an import: the first one was kept with words on the wrong side of their columns, and nobody had noticed.

## Not drawn

The institute's page, the report on one learner, the reader, an exam in progress, notes, the focus clock, the first steps and the Style Lab exist in the app only. The nine styles are drawn for Today alone. Pictures of all of them are in the [evidence](../evidence/v2/README.md).
