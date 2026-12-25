# Libraries of version 3

The owner sent a film that names four libraries (affectUI, HorizonX, Libraries.dev, Transitions.dev) and the page of a fifth (hairline), and asked for the skill impeccable and for better letters. This page says what became of each piece, with the reason, read at its source and tried on 2026-12-24. Decisions: [letters](../adr/0018-letters-for-reading-and-letters-for-use.md), [drawings and borrowed pieces](../adr/0019-a-drawing-for-what-is-not-here.md).

**How it was looked at.** The public repositories were read (licence, code, price page), then every candidate was drawn in an empty project in the colours of ASCEND, day and night, before anything entered the app. Nothing that is used calls any address, keeps anything or needs a key. Sizes are gzip of what a page really fetches.

## What was added

| Piece | Version | Licence | Size | Where it is used | Proof |
|---|---|---|---|---|---|
| [hairline](https://github.com/lucasmarkes/hairline) | 0.5.1 | MIT | 43.5 KB, with the first drawing that comes into view | 22 plates of the studio, empty pages, settings, a missing page | `e2e/drawings.spec.ts` |
| [thinking-orbs](https://github.com/Jakubantalik/Libraries.dev) of Libraries.dev | 0.3.2 | MIT | 10.5 KB, with the first wait | A question on its way, a file being read or sent | `e2e/ask.spec.ts` |
| [border-beam](https://github.com/Jakubantalik/Libraries.dev) of Libraries.dev | 1.4.1 | MIT | 12.8 KB, with the first question | The field of a question while its answer is on the way | By eye, day and night |
| [Transitions.dev](https://github.com/Jakubantalik/transitions.dev) | `fbd2aee` | [Its own free licence](https://transitions.dev/terms.html): use, change and ship in a product, not as a library | 2 KB of CSS | Eleven recipes, rewritten with ADE's times: modal, toast, error shake, icon swap, success check, shimmer, file drop, accordion, list row, number change, copy | `e2e/moves.spec.ts` |
| [affectUI](https://github.com/flohoeller/affectui) | `7d3bca6` | MIT | Part of the page | The form of its Tool Call Card, written anew: how an answer was found | `e2e/ask.spec.ts` |
| [Opal Loop](https://horizonx.so/r/opal-loop.json) of HorizonX | Drop, read 2026-12-24 | [HorizonX Drops License 1.0](https://horizonx.so/legal/drops-license): inside a finished product, changed or not, never as a library | 4 KB, and Three.js, which the app has | The break after a sitting | `e2e/moves.spec.ts` |
| [Alyamama](https://github.com/Mestaratype/AlYamama), Atkinson Hyperlegible Next and Mono, by Fontsource | 5.3.1 | OFL 1.1 | 100 KB of letters on a first visit, 103 before | Everywhere | `packages/ade/type.test.mjs`, `e2e/letters.spec.ts` |

Taken out: `@fontsource/el-messiri`, `@fontsource/ibm-plex-mono`, and the Latin files of Vazirmatn.

## What only worked on the app and is not in it

| Tool | Version | Licence | What it did |
|---|---|---|---|
| [impeccable](https://github.com/pbakaus/impeccable) | Skill 4.13.20, engine 0.1.55 | Apache 2.0 | Its detector on 41 pages, on a phone and a desktop, by day and by night, before and after; its audit and its critique. [What it found](impeccable.md). Telemetry and update checks were off |
| The skill `transitions-polish` | `fbd2aee` | As above | Its rules of distance, order and leaving, held against the movements that were there |

## What was looked at and left out

| Piece | Why not |
|---|---|
| metal-fx of Libraries.dev, 36.9 KB | Tried as a seal on the result of an exam. Its three metals look the same on our velvet, it blackens the ground it lies on, and it is heavy for one ring |
| voice-glow, voice-ring | There is no voice in ASCEND |
| bot-avatars | The tutor quotes pages. A face would promise somebody who is not there |
| img-fx, distortion-waves, liquid-gooey | A learner's page that arrives as a mosaic, or a button that melts, says nothing about studying |
| Mood, Magnet and Voice Position of Libraries.dev | Models with a licence for work that is not commercial, and they watch the person |
| Plasma Orb, Ember Sun, Ember Eclipse of HorizonX | Black skies and fire. Another world |
| Elastic Mesh of HorizonX (MIT) | A cloth for pictures, and no picture here wants to be one |
| Thinking Loader of affectUI | It walks through phases. The server answers in one step, so phases by a clock would be invented |
| The other 73 free pieces of affectUI | ASCEND has these parts in its own materials, tested in nine styles and two directions. A second set of buttons and fields would drift apart from them |
| The other transitions, and 15 that are paid | Nothing in the app does what they show, or something does it already |
| affectUI Pro, HorizonX plans, Libraries.dev Pro and its Studio, Transitions.dev Pro | Paid |
