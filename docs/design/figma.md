# The design file

[ASCEND STUDY - ADE Design System and Screens](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw)

It owns layout and flows. Colours, shapes, type and motion come from `packages/ade`; when the two disagree, the file is corrected ([decision 5](../adr/0005-ade-owns-tokens-figma-owns-layout.md)).

| Page | What is on it |
|---|---|
| Foundations | Colour, letters, shape and space, from ADE's variables |
| Components | The components below, with their states |
| Mobile screens | Sign-in, rooms, today, the lesson in three steps, a subject, review, plan, exam, your level, settings |
| Desktop screens | Today, study session, a teacher's class, library, your level |
| Six identities | A phone and a desktop screen in the six rooms, light and dark |
| User flows | First visit, the learning cycle, an exam, a teacher's assignment, reviewing offline |
| Motion and accessibility | Durations, what may move, contrast, keyboard and still versions |
| **V3 Phone screens** | 22 screens at 390 px: the fourteen of the directive (S01 to S12, a class, sign-in), the concept map, a subject, a lesson, the notebook of mistakes, the Learning Studio, a simulation, the break after a sitting and the page that does not exist |
| **V3 Desktop screens** | The same 22 at 1280 px |
| **V3 Nine styles** | Today in the nine styles, in one room |

Foundations and Components belong to every version. The five pages between them and the V3 pages are version 1 and stay as a record; where they differ, the V3 pages hold. How the screens looked in version 2 is in the file's history.
Switch a room with the variable modes: `ADE Identity` has six, `ADE Appearance` has light and dark, and `ADE Style` has nine, with radius, line, gap, blur and weight. On the V3 phone and desktop screens 91% of the solid colours, and the gradients of tiles, walls and buttons, are these variables, so choosing a mode on a screen changes its room, by day and by night. This was tried with Ocean Granite and with Kitten Caramel at night. The objects are pictures in the light of Sage Whiskers; the thin lines of the drawings and a few soft glows keep their colour. The nine styles are drawn in one room and do not follow the modes.

The text styles follow [decision 18](../adr/0018-letters-for-reading-and-letters-for-use.md): `Display` and `Reading` in Alyamama, `Body` in Vazirmatn for Arabic, `Latin` in Atkinson Hyperlegible Next for everything Latin beside it. `Version 1` holds the three styles of El Messiri for the pages that are a record.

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

## How the screens were made

From the running app, version 0.3.0, on 2026-12-24 and 25, as layers that can be edited: text is text, boxes are frames. So the file shows what is there, not a wish. The app was changed first where a layout was wrong, and the screen made again. A layout decided in the file goes the other way: the app follows it.

The tool that makes layers of a page does not know that a line begins at the right in Arabic, measures with other letters, draws no dashes and no slider, and gives a shadow another size when its box does not clip. So each screen is finished in the file. The app says where every text stands, on which side, in what size and weight and on how many lines, and each text is put there. When it was measured, all but 2 of 2,290 were within two and a half pixels; those two were put right afterwards. Some 120 texts have no partner to be compared with, such as the value in a list or a hint, and were looked at. A ring that is a third full is drawn as an arc, a colour that lets something through is a layer of its own, and the timeline of a simulation was drawn by hand. Look at each page after such an import: the first time, words stood on the wrong side of their columns and nobody had noticed.

## Not drawn

The institute's page, the report on one learner, the reader, an exam in progress, notes, the focus clock, the first steps and the Style Lab exist in the app only. The nine styles are drawn for Today alone. Pictures of all of them are in the [evidence](../evidence/v2/README.md).
