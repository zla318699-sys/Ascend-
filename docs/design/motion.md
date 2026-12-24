# The language of movement

ADE owns every duration, curve and spring (`packages/ade/source.mjs`), and the pages use them by name. A movement is allowed when it answers a hand, shows where something went, or explains. Anything else was left out.

## The values

| For | Time | Name |
|---|---|---|
| The interface: a colour, a focus ring, a part that opens | 110, 160, 200, 240 ms | `quick`, `base`, `gentle`, `calm` |
| What answers a hand: a press, a mark that glides, a panel that settles | 181 to 233 ms, as springs | `press`, `glide`, `settle` |
| An object that is moved | 616 ms, as a spring | `object` |
| What teaches or was asked for: a line drawn, a leaf that grows | 480, 900, 1200 ms | `reveal`, `trace`, `unfurl` |

ADE's tests keep the interface between 110 and 240 ms, and mark the one spring that may take longer.

## What moves, and what it says

| Movement | What it says | Without movement |
|---|---|---|
| A button gives under the finger | It was felt | The colour changes |
| The mark behind a choice glides to the next one | The same choice, elsewhere | It is there |
| A card's name and object travel into the page they open | This page belongs to that card | The page opens |
| A new page is handed over from the old one | You went somewhere, and this way | The page changes |
| The object is set down on its table; the light comes up | The page has begun | Both are there |
| A review card turns over | The answer was behind the question | The other side shows |
| The next question comes from where "next" is | Forward, or back | The next question shows |
| A leaf grows from what was to what is | This answer did that | The new size, and the number beside it |
| The glass of a day fills | How much of the free time is taken | It is full |
| Branches of a map unfold in the order of learning | This comes before that | They are there |
| A frame runs along a cable, a row enters a result, a value moves over a bus | The step of the simulation | Each state at once, with its sentence |
| Parts of a computer come apart and go together | Where each one sits | A picture, with the parts named |
| The camera walks to a place in the palace | One idea in each place | The pin is lit |

## Rules

- **Nothing loops while nobody looks.** A simulation plays when it is started, and stops at its last step, when it is paused, and when it leaves the window. A scene in 3D paints when something changes and then rests.
- **Stillness is complete.** With the system's reduced motion, or "no movement" in Settings, every duration is zero, springs jump to their end, players show whole states and 3D gives way to its photograph. Nothing is said by movement alone: each step has a sentence.
- **Reading never waits.** What is there when a page opens is there at once; only what takes its place comes in. The code that moves things is fetched after the page is whole.
- **A hand decides.** Play, pause, one step, back and again are buttons with names, there are three speeds, and the time line answers the arrow keys.
- **Directions follow the language; machines do not.** "Next" comes from the left in Arabic and from the right in English. A cable, a bus and a table of a database keep their own direction.

## Looked at again, 2026-12-24

Each movement above was compared with these rules, in the running app and frame by frame in the [recordings](../evidence/v2/README.md#what-moves).

| Found | Done |
|---|---|
| The shadow of the leaves faded in after the first words, over what was being read | It is there with the first word |
| The first question of a page slid in although nothing had been there before it | It is simply there |
| A page that filled late pushed what was being read | Every late part has its place from the start: `e2e/steady.spec.ts` |
| The button "see it at work" came after the others and pushed them | It comes with them |
| The great word behind a page changed its letters after it was drawn | It waits for its letters |
