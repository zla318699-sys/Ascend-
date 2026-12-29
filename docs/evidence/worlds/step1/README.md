# The first page as a road

Step 1 of the worlds ([the direction](../../../adr/0023-a-world-for-each-subject.md), [the plan of the page](../../../superpowers/specs/2026-12-29-the-road.md)). On 29 December 2026 the pictures were drawn, the owner chose the look and the heading font from them, and the page was built. **It is locked: nobody sees it who has not opened it on their own device.** Nothing is merged and nothing is published.

## Before and after

The same made-up learner in the same minute, on real answers of the server. Two parts of the lesson are done, one card is due, and the exam is in a week.

| Before | Now |
|---|---|
| ![Today as it was, by night](built-before.webp) | ![The road by night](built-night.webp) |
| ![Today as it was, by day](built-before-day.webp) | ![The road by day](built-day.webp) |

![A computer before](built-computer-before.webp)

![A computer now](built-computer.webp)

| | |
|---|---|
| ![A station that fades is touched](built-station.webp) **A station is touched.** What is known of it, one gold button, its lab and a question about it | ![The lessons of the subject](built-lessons.webp) **The name of the subject is touched** |
| ![Me](built-me.webp) **Me.** Everything that has no place in the bar | ![The first day](built-first.webp) **The first day** * |
| ![A part has just been finished](built-lit.webp) **A part has just been finished** * | ![The last part has just been finished](built-over.webp) **The lesson is over** * |
| ![A lesson of seven parts](built-seven.webp) **Seven parts with long names** * The page is longer than the window and opens where the learner stands | ![In English](built-english.webp) **In English** all of it is turned round |
| ![On a tablet](built-tablet.webp) **A tablet** | ![Letters twice as large in a window of 320 px](built-large.webp) **Letters twice as large, at 320 px.** The names stand under each other. (The bar is in the middle because the whole page is one picture) |

\* Other states were put into the answers of the server on their way to the page. Everything else is as the server said it.

## The old pages did not change

39 pages were opened in the build before the road (`5f526a0`) and in this one with the lock closed, by the same people in the same minute, on a computer (1440 px) and on a phone (390 px), and compared point by point without any tolerance. **38 of them are the same to the last point.** The other one is the Style Lab, where the tile stands that opens the lock.

## Measured on the page as it is built

| | Measured | The owner's line |
|---|---|---|
| Words against what is drawn behind them, 748 of them, night and day, on a phone, a tablet and a computer | 5.6 at least; the explanations 10.3 | 5.5, and 7 for explanations |
| Script before the first word | 159 KB | 165 |
| Pictures for a screen, four parts | 94 KB at most, and 117 with those that are held ready | 120 |
| Smallest letter on a phone | 15 px | 15 |
| Second visit on a slow phone (processor four times slower, 1.6 Mbit, 150 ms) | first word after 0.93 s; the page before it 0.90 | |
| First visit there, with nothing on the device | 2.81 s; the page before it 2.52 | |

A road of eight parts can come to 141 KB of pictures. It is longer than a window, and no lesson of Switching has more than four parts.

## Checked

Every check of CI was run outside GitHub, because December's free minutes are used up. The whole run was on `f1f7737`, and the last three lines on `b46749c`, which corrects one test and changes nothing else.

| | |
|---|---|
| Server | 738 tests passed |
| Pages without a browser, and ADE | 467 and 38 passed |
| In a browser, on a phone, a computer and a tablet | 748 passed. 37 were left out, because they have no meaning on that size |
| Types, lint, the server's published description, the migrations, the size of every page, Storybook | Clean |
| With Supabase's own database, pooler and store | 401 tests of the server passed |
| Two containers that are frozen between requests, as Vercel does it | 30 journeys passed, 6,579 requests, none failed |
| Leaked keys, and known holes in libraries | None but the one that is [accepted](../../../known-issues.md#accepted-with-a-date-to-look-again) |

One test of the library failed in the whole run, by a race of its own. It was corrected in `b46749c`, and its part of the run passed again on a phone and on a computer. The [records](tests) are kept, with the one of the test that failed.

The road has 84 checks of its own without a browser (its states, 2,160 arrangements of stations and names, what a device remembers, every word that is said) and 17 journeys in one, on three sizes: what each station says, that a review lights it again, the keyboard, axe, every word against its ground, names and stations in 18 windows, letters twice as large, English, a lesson of seven parts, every other page inside the new frame, a day without a network, stillness for whoever asked for it, and that whoever has not opened the lock fetches nothing of it.

## Found while it was built, and corrected

- **A card that was reviewed at home was asked again in the train.** The cards that lie on the device for a day without a network stayed as they were when the review began. In 0.4.0 as well.
- Without a network a station whose light fades said "understood". It says what the device knew last.
- After a review the station stayed dark for up to half a minute.
- Right after the last part of a lesson the card could say that all lessons are done.
- A lesson whose ideas had all been deleted stood on the road without a station.
- When the first answer was quick, the bar and the road asked for the same cards one after the other.
- A picture of the world was kept for an hour and not for good.
- In a lesson of seven parts the line of parts ran behind the moon. With large letters the arrow beside the subject lay under the bell. Rows, tiles and the bar did not answer a press.
- Two old tests depended on luck. One of Today passed at night and failed at noon; its hours do not depend on the clock now. One of the library passed only when it pressed a button before the server had answered; it waits for the whole page now.

## What each skill changed

| | |
|---|---|
| ui-ux-pro-max | Everything that is pressed answers at once; the bell keeps 44 px and does not grow over its neighbour |
| figma-use, figma-generate-design | The nine pictures, in layers |
| figma-generate-library | The signs, the names and the buttons are components with states, and all 26 colours carry their name in the code |
| figma-design-to-code | The page was built from the measures of the pictures, and its signs from the same paths |
| ascend-arabic-rtl | The way turns round in English; Arabic and English names stand apart in one line |
| arabic-ux-microcopy | No word blames; a later station says from where it goes on |
| educational-motion-review | Three movements are left: the light runs round a ring that was just lit, a sheet rises, a press answers. Without movement nothing is missing |
| ascend-responsive-design | One rule places the stations in every window, and a third arrangement serves very large letters |

## Not tried

- A real phone in a hand, and Safari or Firefox.
- A real screen reader. Names, states and the order were checked, and nobody has listened to them.
- Sound and the Android application: there are none yet.
- The pages behind the road keep their old look. The end of a review still says "back to Today".

## How to see it

On this branch: open the Style Lab (`/lab`) and press "open it on this device". The page "Me" has the way back.

# The pictures the owner chose from

Drawn on 29 December 2026 in Figma, on the page "V7 Road: the first page (step 1)", in layers that can be edited. They are drawings, made before the code. The words are those of the app: the names of the lessons and parts come from `apps/api/ascend/learning/starter/switching.toml`. The learner in them is made up.

| | |
|---|---|
| ![The first day](first-day.webp) **The first day.** One station is lit. The moon is small, because two more lessons come before the exam | ![In the middle of a lesson](mid-lesson.webp) **In the middle of a lesson.** All four states, each with its shape and its word |
| ![A station has just been lit](just-lit.webp) **A station has just been lit.** The light has reached the next one | ![A station is touched](station-touched.webp) **A station is touched.** What is known of it, and one gold button |
| ![The lessons of the subject](lessons.webp) **The name of the subject is touched.** Its lessons, and the way to the other subjects | ![By day](by-day.webp) **A phone in its light appearance.** The world stays a night |
| ![Me](me.webp) **Me.** The plan, the exams, the mistakes, the notes, asking, the labs, the clock and the settings | ![The present heading font](present-heading-font.webp) **The same words in Alyamama**, the heading font that the app has now. The others are set in Baloo Bhaijaan 2, which the owner chose |

![On a computer](computer.webp)

**On a computer.** One picture, as the owner asked, until it is decided whether computers stay on a site.

![Where every place went](where-it-went.webp)

**Where each of the 18 places of the app went.**

## Measured on the drawings

- Contrast against the pixels that stand behind each word, taken from the same screens without their words: 183 words on eight screens, night and day. The lowest is 5.7, where the owner's line is 5.5.
- The smallest letter on a phone is 15 px.
- The world and its pieces weigh 85 KB for one screen, where the owner's line is 120.
