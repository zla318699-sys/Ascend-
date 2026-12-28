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
| The object is set down on its table; the light comes up, once in a visit | The day has begun | Both are there |
| A review card turns over | The answer was behind the question | The other side shows |
| The next question comes from where "next" is | Forward, or back | The next question shows |
| A leaf grows from what was to what is | This answer did that | The new size, and the number beside it |
| The plant opens its leaves at the end of a lesson | You have just finished it | It is open |
| A petal, a ring, a glass or a bar goes from its last value to the new one | This has changed while you were here | The new value |
| Branches of a map unfold in the order of learning | This comes before that | They are there |
| A sheet or a message goes back the way it came, faster than it came in | It was closed, and nothing was lost | It is gone |
| A field shakes once | Not like this. The words under it say why | The line is thick and red, with the words |
| The mark of a right answer turns in and is drawn | Yes | The mark is there |
| One sign becomes another in its place: an eye, a copy that was made | The press did something here | The other sign is there |
| A light passes along the words of a button; dots search or weave | It is being done | The words, and the dots at rest |
| A row that was taken away closes | What comes up was under it | The row is gone |
| A number leaves upwards and the next one follows | One less to go | The new number |
| A file held over its place lifts the arrow | Let go here | The colour changes |
| A sphere of glass fills for four seconds and empties for six | Breathe with it | A disc, and the words |
| A frame runs along a cable, a row enters a result, a value moves over a bus | The step of the simulation | Each state at once, with its sentence |
| Parts of a computer come apart and go together | Where each one sits | A picture, with the parts named |
| The camera walks to a place in the palace | One idea in each place | The pin is lit |

## Rules

- **A figure is whole from its first moment.** Nothing grows, fills or counts up because a page was opened: `e2e/motion.spec.ts` watches every bar, ring, petal and number of ten pages from the first frame. A figure moves when its value has changed.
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

## Looked at again, 2026-12-25

| Found | Done |
|---|---|
| The petals of the week, the rings, the bars and the glasses grew from nothing at every visit, and percentages counted up from zero | They are there at once, and move only when their value has changed |
| The plant opened its leaves wherever it was seen first in a visit | It opens at the end of a lesson that was finished on this page |
| The object of Today was set down again at every return | Once in a visit |
| Text on the panels of the spatial style was turned in perspective | Distance is a shadow and a place. What is opened comes in front, and the room steps back |
| Light behind text that is read, in the styles of glass | It passes behind trays only |

## Looked at again, 2026-12-26

Version 0.4.0 brought few movements and no loop. [They are recorded](../evidence/v4/README.md#what-moves), each with its still frames.

| Found | Done |
|---|---|
| Whoever asked for stillness and changed the look saw words change before their ground did, dark on dark for up to 0.42 s on a slow phone | For them, and wherever the room is changed without the calm movement, everything arrives in one step: `e2e/settings.spec.ts` |
| A plan that filled late pushed the days down when the offer for what was missed came | The page waits for the offer |
| When one certain answer came last, seven pages moved by up to 167 px, and Study changed the lesson that stands first | Each waits for what decides its shape. A test holds back every answer of eight pages, one at a time: `e2e/steady.spec.ts` |
| The new parts: a card that is turned after an attempt, a block of the plan that goes to its new day, the next place of the palace | Each says what the hand did, is under 240 ms or is the card itself, and shows its end at once for whoever asked for stillness |
