# Accessibility

The target is WCAG 2.2 AA, in Arabic first. Checked on 2026-12-28, on version 0.4.0.

## Measured on every page

`e2e/access.spec.ts` opens 42 pages as a learner, a teacher and a guest, on a phone, a tablet and a desktop, and `e2e/widths.spec.ts` opens them in nine windows, from 320 to 1440 pixels and on a phone that is held on its side:

- the full axe-core 4.14 rule set for WCAG 2.0, 2.1 and 2.2 A and AA, plus its best practices, once for each page;
- contrast again in each of the twelve looks, six rooms by day and by night, also of words of one letter, which axe passes over by itself;
- no sideways scrolling, and on the phone none in a window of 320 px (1.4.10), nor with letters twice as large (1.4.4), nor with both at once; no name that is cut, no word that is broken in the middle, no picture and no button in a corner that lies on what is written, and nothing to press or to write in that is off the screen;
- every stop of the Tab key: what has the focus is on the screen, and no bar that stays in its place lies over any part of it (2.4.11), on the desktop also in the window of a small laptop, 1366 by 650, and on seven pages with letters twice as large. At the end of a page no bar lies over its last words;
- seven main pages again in English, left to right;
- what a page shows only sometimes: sessions that were missed or are done, a question on its way to the tutor, what comes after an answer, and every simulation at its last step.

On 2026-12-28 axe also read, once and by hand, in the twelve looks: 27 more states of pages, a lesson after each of its answers, the 22 simulations at their first and last step, and 21 pages of a learner with a fuller record. The other steps of the simulations it read in one room, by day and by night, and ten of the states in the eight other styles as well. What it found is in the table of version 0.4.0 below. One thing was left as it is: beside a lesson, at one place of scrolling, the choice of speed lies half under the bar with the steps. Scrolling frees it.

Result: no violation. The first run found six kinds, all fixed: a plain button on a tinted notice, a skipped heading level, a page without a main heading, and labels that did not match what is seen.

Before any page is drawn, `packages/ade` refuses to build when text has less than 4.5:1, a control less than 3:1, or reading text less than 7:1, on any surface it is used on.

## Checked in a browser, step by step

| What | How |
|---|---|
| A whole lesson from the keyboard alone | `a lesson works from the keyboard alone` |
| Focus goes to the new step, and back to the button that opened a dialog | the same test, and native `<dialog>` |
| The concept map as a list, the plant as a list, each chart as a table | `the concept map can be read as a list`, and axe |
| Without movement | The plant is finished, the simulations show each state with its text, and a room changes at once |
| Touch targets | 44 by 44 pixels at least (`.tap`) |

## What version 0.4.0 found and put right

| Found | Now |
|---|---|
| Words that were made quiet by making them half see-through were too pale by day, 2.7 to 4.5:1: a sentence about what was missed, a finished session on the chosen day, a question on its way to the tutor, the addresses in the processor. And an empty value on an amber cell. The test reads every page, but nobody in it had missed anything. Lighthouse saw it, with another learner | They take ADE’s quiet colour, which is measured in every room. A test forbids the old way, and one reads those states |
| After an answer, the parts of the feedback stood two steps under the verdict, and so did the two sessions of a simulation | One step |
| With letters twice as large on a phone, the object of a page lay on its words or its buttons on 19 of 29 pages of 0.3.1. Nothing tested for it: no rule of axe does, and the pages were not too wide | On none. Pictures make room on such a phone, and the test of large letters looks for whatever lies on words |
| With such letters, words were cut in the middle: on two pages of 0.3.1, and in the new heads and rows on the way to this version | None on any page, also in a window of 320 px |
| Today, Study and the plan had no heading while they waited, or when the server refused them | A page keeps its name in every state, held by `states.spec.ts` |
| Raised buttons on a velvet tile were light on light in the base style | They take the ink of the tile. The measure for words on a gradient tests itself first, so that it cannot be blind |
| The dock lay over the field that was being written in, and over the steps of a simulation | It leaves while the keyboard is there, and the steps stand above it |
| The pieces of a progress were a picture without a name | They say how many are done |
| The steps behind an answer opened behind the field for the next question | A bar says again how high it is whenever the floor under it moves |
| In a window of 1366 by 768 the last way of the rail was below the edge | The rail stands closer in a low window, and all its ways are in it |
| Arabic notes had the marks of a list on the left | Each paragraph and list stands on the side of its own words |

## What was found after version 0.3.0

It was seen on a picture of the rehearsal for publishing, and not by a rule of axe, which does not press the Tab key.

| Found | Now |
|---|---|
| On 16 of 36 pages on a phone, something that had the focus lay under the bar at the bottom, or part of it did (2.4.11) | Each bar says how much of the window it takes, whatever the size of its letters, and the browser stops short of it: `ui/stays.ts` |
| With thirty questions on a phone, the marks of the progress ran under the time that is left, and with letters twice as large the page could be pushed sideways | They share the room there is |
| The buttons under a lesson on a phone lay on the last 12 pixels of it | They follow it |
| On a desktop, one button of the picture beside a lesson could have the focus with 16 pixels of it below the window | What stays beside a text and is higher than the window stays by its lower edge |

## What version 3 found and put right

| Found | Now |
|---|---|
| ٧ and ٨ in titles could be read as a zero | Letters in which they are strokes: [side by side](../evidence/v3/README.md#letters) |
| The names on the floating bar fell to 3.3:1 over a dark tile | 4.5:1 or more over every colour of every room, held by a test |
| With letters twice as large, 15 of 36 pages could be pushed sideways on a phone | None, in either language |
| With letters twice as large, the last of the five ways in the bar, "More", was off the screen, and with it the way to six pages | All five share the width of the window. Their names grow to about 1.3 times on a phone, which is what a fifth of the window holds |
| The hint in the search field of the notes: 2.8:1 by day | 4.5:1 or more in every field, room and style |
| The number of the running line in the Visual Basic laboratory had 3.8 to 4.3:1 in six of twelve looks | The ink of its line |
| Whoever asked for less motion also lost the fades that show what a press did | What moves stops, colours and fades stay |
| A sheet on its way out could still be pressed | It is inert |

## What version 2 brought, and how it was kept readable

| What | How |
|---|---|
| Nine styles | ADE computes the contrast of text on every material as it is really composited, in each room by day and by night. `e2e/access.spec.ts` then checks six pages in the eight other styles, day and night, and measures the words on raised buttons and fields by itself, because axe leaves words on a gradient to a person. That found words that were white on white in three styles |
| Words, and what is drawn behind them | In three styles a great word or a pattern is part of the look. Two tests measure on every page that it does not touch anything written, and that a button on it has a ground of its own |
| `prefers-contrast`, `prefers-reduced-transparency` | Panes become solid, rims darker |
| Live 3D | To a screen reader the canvas is one picture with a name. The names on a scene are buttons of the page that follow their part, and beside it stands a list that does the same |
| Simulations | Buttons with names, a time line that answers the arrow keys, a sentence for each step that is read out while it is stepped by hand, and all steps as a list |
| The object of a page | A picture without a name: it says nothing that the text beside it does not |
| Quiet mode | No counts, no percentages, no decoration |
| Search | A combobox with its list, and its count is said. It also opens with a button |
| Nothing jumps | What is being read, or about to be pressed, stays where it is: `e2e/steady.spec.ts` |

## Built in

- `dir` is on the page, every layout uses logical properties, and Latin terms inside Arabic are isolated so punctuation stays in place. Diagrams of machines keep their own direction.
- Numbers can be shown as ٣ or 3.
- A mark is never only a colour: right and wrong have a word and an icon.
- An error stands beside its field and says what to do.
- The exam clock is silent for a screen reader, except at ten minutes and at one.
- Windows' high-contrast mode has its own rule for the plant and its window. It was not tried on Windows.

## Not done

- **No session with a real screen reader** (NVDA, TalkBack or VoiceOver), and none with a person who relies on one. Automatic rules find a part of the problems only. This is the most useful next check.
- Voice control was not tried.
- Text inside a scanned page is only as good as its recognition. The page itself is an image with its recognised text beside it.
