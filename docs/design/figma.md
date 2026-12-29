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
| **V7 Road: the first page (step 1)** | Nine pictures of [the road of Switching](../evidence/worlds/step1/README.md), which the owner chose on 29 December 2026, and the pieces they are made of: the sign of a station in five states, its name in two, the gold button at rest and pressed, and the quiet one. The collection "World: Switching" holds 26 colours by night and by day with ADE's values, each with its name in the code |
| **V4 Phone screens** | 23 screens at 390 px, one for each point of [the critique](../reports/critique-v4.md), R01 to R23, with the notes |
| **V4 Desktop screens** | The same 23 at 1280 px |
| V3 Phone screens | 22 screens at 390 px: the fourteen of the directive (S01 to S12, a class, sign-in), the concept map, a subject, a lesson, the notebook of mistakes, the Learning Studio, a simulation, the break after a sitting and the page that does not exist |
| V3 Desktop screens | The same 22 at 1280 px |
| V3 Nine styles | Today in the nine styles, in one room. Version 0.4.0 has [pictures of them](../evidence/v4/README.md#nine-styles) and no page here |

Foundations and Components belong to every version. The five pages between them and the V3 pages are version 1 and stay as a record, and so do the pages of version 3. Where they differ, the V4 pages hold. How the screens looked in version 2 is in the file's history.

**The lists on the pages of version 3 show their first entry, not the chosen one.** So the simulation there says 32768 in the drawing and 24576 in the fields, which the owner's critique rightly called a contradiction (picture 018). The app never said that. It came from the tool that made layers of the page, and it was not noticed. Those pages were left as they are, because they are a record; on the V4 pages every list says what was chosen.

Switch a room with the variable modes: `ADE Identity` has six, `ADE Appearance` has light and dark, and `ADE Style` has nine, with radius, line, gap, blur and weight. On the V3 phone and desktop screens 91% of the solid colours, on the V4 screens 87 and 90%, and the gradients of tiles, walls and buttons, are these variables, so choosing a mode on a screen changes its room, by day and by night. This was tried with Ocean Granite and with Kitten Caramel at night, in both versions. The objects are pictures in the light of Sage Whiskers; the thin lines of the drawings and a few soft glows keep their colour. The nine styles are drawn in one room and do not follow the modes.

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

## How the screens of version 0.4.0 were made

From the running app on 2026-12-26, with a made-up learner, as layers that can be edited. The app was finished first, and the screens were made from it. The tool that makes layers cannot read everything in a page, so what it cannot read is written down before: the chosen entry of each list, the slider of a simulation, the tick in a box, the turn of a petal, a table and a page of two columns that read from the right, the numbers of a list. What nobody sees when a page opens is taken out.

Then each script got its letters, every colour that has a name in ADE was bound to it, and each text was put where it stands in the app: 940 of the 946 that could be compared on a phone, and 1,078 of 1,082 on a desktop, are within two and a half pixels; the last few were put right by hand or are three pixels off. Some 430 texts have no partner to be compared with, most of them in the small preview of the look studio, and were looked at.

A screen is a picture of a state. What moves, what waits and what fails is in [the evidence](../evidence/v4/README.md) and in the app.

## How the screens of version 3 were made

From the running app, version 0.3.0, on 2026-12-24 and 25, as layers that can be edited: text is text, boxes are frames. So the file shows what is there, not a wish. The app was changed first where a layout was wrong, and the screen made again. A layout decided in the file goes the other way: the app follows it.

The tool that makes layers of a page does not know that a line begins at the right in Arabic, measures with other letters, draws no dashes and no slider, and gives a shadow another size when its box does not clip. So each screen is finished in the file. The app says where every text stands, on which side, in what size and weight and on how many lines, and each text is put there. When it was measured, all but 2 of 2,290 were within two and a half pixels; those two were put right afterwards. Some 120 texts have no partner to be compared with, such as the value in a list or a hint, and were looked at. A ring that is a third full is drawn as an arc, a colour that lets something through is a layer of its own, and the timeline of a simulation was drawn by hand. Look at each page after such an import: the first time, words stood on the wrong side of their columns and nobody had noticed.

## Not drawn

The institute's page, the report on one learner, the reader, an exam in progress, the focus clock before a break, the first steps and the Style Lab exist in the app only. Today as an open book and the rail with a name under each picture came after version 0.4.0 and are not in the file: there Today still stands in tiles ([pictures](../evidence/today/README.md)). The nine styles are drawn for Today alone, as they were in version 3. Pictures are in the evidence of [version 2](../evidence/v2/README.md) and [version 0.4.0](../evidence/v4/README.md).
