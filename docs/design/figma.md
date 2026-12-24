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

Switch a room with the variable modes: `identity` has six, `appearance` has light and dark.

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

## Not drawn

The institute's pages, the reader, the memory palace, "Ask" and most desktop pages exist in the app only. They use the same components.
