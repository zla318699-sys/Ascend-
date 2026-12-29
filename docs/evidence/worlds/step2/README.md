# One part of a lesson, before it is built

Step 2 of the worlds ([the direction](../../../adr/0023-a-world-for-each-subject.md), [what the page does](../../../superpowers/specs/2026-12-29-one-part-of-a-lesson.md), [how it will be built](../../../superpowers/plans/2026-12-29-one-part-of-a-lesson.md)): the part Root Bridge of Switching. **These are pictures. Nothing of them is in the app, and no code of it is written before the owner has chosen.** The same pages stand in Figma as layers that can be changed, on the page "V8 Lesson: one part (step 2, proposal)", with their colours as variables for night and day.

## The lesson

| | | |
|---|---|---|
| ![Try](try.webp) **Try.** An example that is solved, and then the learner's own | ![A switch is chosen](chosen.webp) **Chosen** | ![Wrong](wrong.webp) **Wrong.** The light of the switch goes down, and a spark stands where the mistake is |
| ![The hint is open](hint.webp) **The hint** leads back to the example and does not say the answer | ![The explanation](explain.webp) **Understand** | ![After two wrong guesses](told.webp) **Wrong twice.** The lesson goes on |
| ![The question](ask.webp) **The question.** The lesson's name and the explanation are covered | ![A question with choices](pick.webp) **A question with choices** | ![Right](right.webp) **Right** |
| ![The spark of the guess is a light](healed.webp) **Right after a wrong guess.** The spark in the drawing is a light | ![Something is missing](partial.webp) **Something is missing.** It stands in the notebook | ![Explained again](again.webp) **From another side** |
| ![Right after a mistake](mended.webp) **Right after a mistake.** One answer is left | ![Tied to what came before](link.webp) **Tied to what came before.** Then the station is lit on the road | |

## The spark, the light and the notebook

![The four moments of a mistake](story.webp)

## By night, and on a computer

| | | |
|---|---|---|
| ![Try, by night](try-dark.webp) | ![Wrong, by night](wrong-dark.webp) | ![The explanation, by night](explain-dark.webp) |
| ![The question, by night](ask-dark.webp) | ![Something is missing, by night](partial-dark.webp) | ![Right after a mistake, by night](mended-dark.webp) |
| ![Wrong twice, by night](told-dark.webp) | ![A question with choices, by night](pick-dark.webp) | |

![Try, on a computer](desk-try.webp)
![Wrong, on a computer](desk-wrong.webp)
![The explanation, on a computer](desk-explain.webp)
![The question, on a computer](desk-ask.webp)

## What is not as in the pictures that the owner had approved

| Changed | Why |
|---|---|
| The lids of the switches are a step darker, by day and by night | White names on them came to 4.4 to 1. The line is 5.5 |
| "Then a short explanation, and a question", not "two questions" | The engine asks one question when the first answer is right |
| The explanation says that the default priority is 32768, in multiples of 4096 | A later question of this part asks for it, and it stands in the lesson's own text |
| "Right, SW2 is the root: its number is the lowest" | The line has to say why it is right |
| "The spark on SW1: this one still wants mending" stands where "this point comes back tomorrow" stood | The spark needs its words. A guess before the explanation is not written in the notebook |
| Three buttons under the explanation: in other words, ask, notes | They are in the lesson today and must not be lost |
| The dashed frame where the character will stand is left out | The learner never sees it |

## Measured on the pictures

| | Measured | The owner's line |
|---|---|---|
| Words against what is drawn behind them: 2,554, by day and by night, on a phone and on a computer | 5.6 at least | 5.5 |
| Explanations | 7.3 at least; the small label "a sentence to remember" 6.9 | 7 |
| Smallest letter on a phone | 15 px | 15 |
| What a finger presses | 44 px and more, but for three that are drawn lower: how sure (42), the lab's button (38), back to the explanation (24). In the building each gets room around it | 44 |
| The drawn pieces of the page | 31 KB | 120 KB for a screen |

## What each skill changed in the pictures

| | |
|---|---|
| `ui-ux-pro-max` | A wrong guess says where, why, and what to do now, beside the drawing and not at the top. Its list before delivery found the three things that are drawn lower than a finger needs |
| `figma-use`, `figma-generate-design`, `figma-generate-library` | 25 frames and one sheet of layers that can be changed, the switch and the choice as components, 35 colours as variables for night and day |
| `ascend-arabic-rtl` | The sign between the numbers points at the smaller one when the row is read from the right. Every English word stands in an isolation of its own |
| `arabic-ux-microcopy` | "The default priority", not "it begins with". The hint asks, and does not tell |
| `educational-motion-review` | Each state is whole as a still picture and says itself in words. Nothing moves to decorate, and nothing keeps the learner waiting |
| `ascend-responsive-design` | On a computer the drawing grows and its words do not, and the button stands under what it answers |

Where they said something else than ADE or the owner's text, ADE and the owner's text were followed.

## Not tried yet

Nothing here moves or answers. The keyboard, a screen reader, a small phone, letters twice as large, English, and a network that falls belong to the building, and are tests in the plan.

## How they were made

The pieces are drawn with Blender by [art/worlds/lesson.py](../../../../art/worlds/lesson.py). The pages are made from [source](source) with `node docs/evidence/worlds/step2/source/shoot.mjs OUT`, with the words of the app and of the lesson. `source/figma.js` made Figma's layers from the same pages.
