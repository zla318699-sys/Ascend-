---
name: ASCEND STUDY
description: A quiet room in daylight, with one real object on the table and one thing to do.
colors:
  page: "#EFF0E8"
  sunken: "#EBECE4"
  paper: "#FAFBF5"
  ink: "#22362B"
  ink-muted: "#636761"
  sage-deep: "#344E41"
  on-sage-deep: "#FAFBF5"
  amber: "#DDA15E"
  on-amber: "#22362B"
  olive-grey: "#6B705C"
  sage-mist: "#E3E5DF"
  peach-paper: "#EEDBC8"
  on-peach-paper: "#835925"
  hairline: "#D9DBD5"
  error: "#B0483C"
typography:
  display:
    fontFamily: "Alyamama, Vazirmatn, Tahoma, serif"
    fontSize: "clamp(1.75rem, 1.4565rem + 1.3043cqi, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Alyamama, Vazirmatn, Tahoma, serif"
    fontSize: "clamp(1.5rem, 1.2554rem + 1.087cqi, 2.125rem)"
    fontWeight: 700
    lineHeight: 1.35
  heading:
    fontFamily: "Alyamama, Vazirmatn, Tahoma, serif"
    fontSize: "clamp(1.1875rem, 1.0897rem + 0.4348cqi, 1.4375rem)"
    fontWeight: 700
    lineHeight: 1.45
  reading:
    fontFamily: "Alyamama, Vazirmatn, Tahoma, serif"
    fontSize: "clamp(1.1875rem, 1.1386rem + 0.2174cqi, 1.3125rem)"
    fontWeight: 500
    lineHeight: 1.9
  body:
    fontFamily: "Vazirmatn, Atkinson Hyperlegible Next, Tahoma, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.8
  small:
    fontFamily: "Vazirmatn, Atkinson Hyperlegible Next, Tahoma, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.65
  code:
    fontFamily: "Atkinson Hyperlegible Mono, Cascadia Mono, monospace"
    fontSize: "0.92em"
rounded:
  control: "12px"
  tile: "20px"
  panel: "28px"
spacing:
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "40px"
components:
  button-primary:
    backgroundColor: "{colors.sage-deep}"
    textColor: "{colors.on-sage-deep}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
  tile:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
  tile-peach:
    backgroundColor: "{colors.peach-paper}"
    textColor: "{colors.on-peach-paper}"
    rounded: "{rounded.tile}"
  tile-velvet:
    backgroundColor: "{colors.sage-deep}"
    textColor: "{colors.on-sage-deep}"
    rounded: "{rounded.tile}"
---

# Design System: ASCEND STUDY

The values above are the base: the room Sage Whiskers, in the style Botanical, by day. The canonical source of all six rooms, nine styles, two modes and four hours is ADE: `packages/ade/source.mjs` and `styles.mjs` build `tokens.json` and the CSS. Change them there. This file says what the values are for.

## Overview

**Creative North Star: "The room by the window"**

Someone sits down to study, in the light of the time it really is. There is a wall with the shadow of a branch, a table, and one object that belongs to what they are doing: a plant under glass, a switch with its cables, an hourglass. Around it, sheets of quiet paper. The page is a place first, and then a tool that is easy to use.

It is not a dashboard, a game or a marketing page. There are no trophies, no walls of equal cards, no glow, no gradient letters, and no label standing over a heading.

**Key Characteristics:**

- One object, one next step, and much air at the top of Today. A page to work in has a small object beside its name, and begins at once.
- Three layers, in every style: a quiet canvas, solid paper to read on, and what can be pressed.
- Real materials: paper, velvet, clay, one pane of glass. A style changes what things are made of, never what they are.
- An object is what the learner has. A drawing in thin lines is what is not here yet, or how something works.
- Letters with a hand in them for what is read, and letters that cannot be mistaken for what is used.

## Colors

A warm grey-green room with one amber light in it.

### Primary
- **Deep sage** (#344E41): the one action of a page, the place that is open in the navigation, and the velvet tile that carries what matters most. Never two of them side by side.

### Secondary
- **Amber** (#DDA15E): light and heat. What waits today, the part a learner is in, the hour marks of a clock. Never a button.

### Neutral
- **Page** (#EFF0E8), **paper** (#FAFBF5) and **sunken** (#EBECE4): the wall, the sheet and the tray.
- **Ink** (#22362B) and **muted ink** (#636761): what is read, and what is said about it.
- **Hairline** (#D9DBD5): a line between rows. A row is preferred to a card.

### Named Rules
**The One Velvet Rule.** A page has one velvet tile, and it holds the answer to why someone opened it.
**The Meaning Rule.** Red, amber and green mean the same in every room and are always said in words as well.
**The Night Rule.** A colour keeps its job in the dark. The action is a light tint of the room's own colour there, and the accent is the accent that it has by day. A test of ADE keeps the two apart in all twelve looks.

## Typography

**Display, titles and reading:** Alyamama (Mestaratype), one hand for both scripts, cut with a broad pen: Arabic with the weight of a printed book, and a Latin that belongs to it. **Interface:** Vazirmatn for Arabic, Atkinson Hyperlegible Next for Latin and its digits, where 0 and O, 1, l and I cannot be taken for one another: subnets, commands and codes are half of the material. **Code:** Atkinson Hyperlegible Mono. All are under the SIL Open Font License 1.1 and served from the app itself. [Why these](docs/adr/0018-letters-for-reading-and-letters-for-use.md).

### Hierarchy
- **Display** (700, 28 to 40 px, 1.25): the line that matters now. At most 20 characters wide, balanced.
- **Title** (700, 24 to 34 px, 1.35) and **heading** (700, 19 to 23 px, 1.45): pages and sheets.
- **Reading** (500, 19 to 21 px, 1.9): lessons, answers, the back of a card. At most 66 ch.
- **Body** (400, 16 px, 1.8) and **small** (400, 14 px, 1.65): the interface. **Micro** (13 px) is for names under icons and nothing smaller exists.
- The loud styles (bento, maximal, brutal) set titles in 900.

### Named Rules
**The Book Rule.** What is read through is set in Alyamama 500. What is used is set in the interface letters. A button is never set in the display hand.
**The No Eyebrow Rule.** Nothing small stands over a title. The greeting on Today is a sentence to a person, not a label.

## Layout

Pages follow the width they are given (container queries), not the window: 2 columns on a phone, 6 from 40 rem, 12 from 60 rem, at most 84 rem. The gutter grows from 16 to 44 px. A phone has a bar of five above the thumb, with everything else in groups behind the fifth; a wide screen has a rail of seven, each a picture with its name under it, always, and everything else in the same groups behind the last. A working page has a head of one line: the object, the name, one action. Below it, sheets of different sizes: the first is the largest. A list is one sheet with rows, not a column of cards. A choice about one thing opens beside it on a wide page and over it on a phone.

**The Large Letters Rule.** Whoever asks for letters of 200% on a phone has half the page. Pictures leave, rows of buttons break, tables of a drawing stand one under the other, and no word is cut in the middle. The variant for it is `tiny` (a page under 15 rem), and every page is tested with it, at 320 px too.

## Elevation & Depth

Light comes from above and in front. A sheet lies on the wall with a clear edge, the short shadow of contact and a rim of light on its upper edge; a tray is pressed in. No shadow is a halo. What floats (the bar, the head of a lesson, the field for a question) is a pane that is nine tenths paper, so its small names stay readable over whatever passes under it.

### Shadow Vocabulary
- **Tile** (`--tile-shadow`): inset rim, 1 px contact, 10 px throw at -16 px spread.
- **Control** (`--control-shadow`): a rim and a short throw. It gives 1 px under the finger.
- **Well** (`--well-shadow`): inset, for trays, tracks and fields.

## Shapes

Three radii per room, from a control to a tile to a panel; the panes of navigation are pills. One corner of a velvet tile may open like a petal. Leaves and drops mark progress: a drop that is full is done.

## Components

### Buttons
Primary: deep sage, 12 px, at least 44 px high. Quiet: clay on paper. Plain: ink with a tint on hover. Busy: a light passes along the words, and the button keeps its size. Disabled: 45% and no shadow of a press.

### Sheets and rows
Paper, 20 px, with one thin line around it. A tray inside a sheet is for a control or a list that is separate; a card in a card does not exist.

### Inputs
Paper, a line that reaches 3:1, 48 px high, the name above. An error shakes the field once, thickens the line and says what to do under it.

### Navigation
The open place has a filled mark that glides to the next. A row of tabs that runs past its edge fades there and keeps the open one in view.

### Signature: the open book
Today in the house style. One photograph carries the light: a plant under glass on a table at the window, with the words on the wall beside it, or above it on a phone. A book lies open in front of it. The first leaf holds what is to be done, the other one what is worth knowing, and parts are kept apart by a line and never by a box. The plant takes what the words leave, so the step and what waits today are in the first window of every device. [Why it is so](docs/adr/0022-today-is-an-open-book.md).

### Signature: the stage
The top of Today in the other styles: a wall in the light of the hour, a table, and one object that leans a little towards the pointer, beside the one thing to do. One large quiet word stands behind the object only where a person arrives: signing in, and the first steps. Behind the words of a page it is a stain.

### Signature: the measure
A bar, a ring, a glass or a petal shows how much of something there is. It is whole when a page opens, and moves only when its value has changed. What is not certain is a band with its reasons, and never one number.

### Signature: the drawing
Thin isometric lines (hairline, MIT) in the inks of the room, with one part in amber. For empty pages, for settings about a thing, and as the plates of the studio, where each of the 22 simulations has its own.

## The nine styles

A style changes what things are made of, and how Today is composed. What a page does, its words and the order of its parts are the same in all nine. ADE holds the materials (`packages/ade/styles.mjs`), and `apps/web/src/styles/compositions.css` moves the parts.

| Style | Canvas | Paper to read on | What is pressed |
|---|---|---|---|
| Botanical, the base | The room's paper, daylight, the shadow of a branch | A sheet with a clear edge | Velvet and clay |
| Glass | Coloured light: two spheres at the edges | Solid | On trays of glass: the stage, the three numbers of the day, the bars |
| Spatial | A photograph of a room, out of focus | Solid, at three distances | What is opened stands in front, and the room steps back |
| Liquid | A photograph of leaves | Solid and still | Thick glass whose light runs to the pointer |
| Bento | Plain | Three ranks: the step, the work, what is good to know | One amber block: what waits |
| Clay | Plain | Flat | Puffed, and really pressed in when it is touched |
| Maximal | Marks and turned cards on Today only. Off in Quiet | A black edge, straight | A hard shadow |
| Brutal | A flat colour | A black edge around a page's own blocks | A black edge around the one button that goes on |
| Realism | An empty studio | Quiet paper | One object holds all the depth |

## Do's and Don'ts

### Do:
- **Do** set lessons and answers in Alyamama 500 at 19 px or more with a line height of 1.9.
- **Do** say a small count in a sentence. Four numbers do not need four boxes.
- **Do** let what comes in go out: 240 ms in, 160 ms out, along the same way.
- **Do** ask ADE for a value, and write a test when a rule is added to it.

### Don't:
- **Don't** put a label, a kicker or the name of the page over a title.
- **Don't** cut a title inside a button. Give it its own line.
- **Don't** put a card in a card, or six equal cards where rows would do.
- **Don't** lay small text on a pane under nine tenths paper, and never blur what is behind something that is read.
- **Don't** let a figure grow, fill or count up because a page was opened.
- **Don't** let words and the ground under them change at different times. A new look arrives in one step, or as the one calm movement that was asked for.
- **Don't** write a nought or a percentage where nothing is known yet. Say so in words.
- **Don't** put a piece of HorizonX into ADE or Storybook: its licence allows it inside the app only.
