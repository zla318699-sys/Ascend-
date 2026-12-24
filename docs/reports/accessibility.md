# Accessibility

The target is WCAG 2.2 AA, in Arabic first. Checked on 2026-12-23.

## Measured on every page

`e2e/access.spec.ts` opens 31 pages as a learner, a teacher and a guest, on a phone and on a desktop:

- the full axe-core 4.14 rule set for WCAG 2.0, 2.1 and 2.2 A and AA, plus its best practices, once for each page;
- contrast again in each of the twelve looks, six rooms by day and by night;
- no sideways scrolling;
- seven main pages again in English, left to right.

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
