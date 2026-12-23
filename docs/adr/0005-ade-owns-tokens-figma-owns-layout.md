# 5. ADE owns tokens, Figma owns layout

**Status:** accepted, 2026-12-23

**Decision.** `packages/ade/source.mjs` is the only place a colour, size, radius, shadow or duration is written. `build.mjs` derives the soft tones, the states and the dark mode, and writes three files from it: CSS variables, a TypeScript description, and Figma variables. The Figma file reads those variables and decides where things go. When the two disagree, Figma is corrected.

`node --test` in `packages/ade` fails when text has less than 4.5:1 or a control less than 3:1 on any surface it is used on, in any of the twelve looks.

**Charts.** The six identities are quiet on purpose, and quiet colours are close to each other. A palette validator for colour-blind readers rejected every pair of ADE chart colours as a way to tell two series apart. So **one chart shows one measure**, colour never carries the difference, and every chart has the same numbers in a table under it.

**Consequence.** Tailwind's own palette is switched off (`--color-*: initial`). A class such as `bg-blue-500` compiles to nothing.
