# 23. A world for each subject, and a road of stations for a first page

**Status:** the direction is accepted, 2026-12-29, by the owner, and on the same day the look of the first page and its heading font, from pictures. The page is built and locked: it opens on one device at a time, until the owner opens it for everybody.

**Context.** Version 0.4.0 and the open book of [ADR 22](0022-today-is-an-open-book.md) were not what the owner wanted: "I want the app to be gentle." ASCEND should feel light to open and easy to come back to, and still be a place to study: whoever looks over a learner's shoulder should say "studying", not "playing". From Duolingo comes the idea only: one road, one thing on a screen, an answer to every touch, joy after something was understood. No owl, name, drawing, letter or screen of theirs.

**Decision.**

- **Outside is a world, inside is a calm page.** Each subject has a world that is drawn for it. The first page is a road through it with a station for each part of a lesson, from the bottom to the exam at the horizon. A lesson is a quiet page in the colour of its subject.
- **Progress is light.** A station is understood (a whole ring and a tick in a circle), fading because its review is due (a third of the ring and a lamp in a triangle), the one the learner stands at (two rings and the words "you are here"), or not yet (no light and a lock in a square). The shape and a word say it, never the colour alone. It is counted from the engine and the review dates that are already there.
- **The picture holds the place, the app draws the state.** Rings, signs, names and the cable lie on top of the picture, because they change. So a world is one picture and a few pieces, for any number of parts.
- **What lies under the look stays**: lessons, labs, sources, reviews and their dates, exams, work without a network, accounts kept apart, and the tests. The nine styles and the six rooms stay until the owner says otherwise. The pages of teachers and institutes stay as they are.

**Who decided what.** The owner, on 28 and 29 December: the road and its stations, the seven worlds and which subject has which, trying before the explanation, the four states, no hearts that run out but a spark, a notebook and a blanket, a run of days with a day of rest, a weekly contest among friends, coins and their names, something of the learner's own that is built station by station, gates between the worlds, what happens in nature when the learner's network falls, natural sounds and no music at all, an Android application and not a site that is installed from a browser, entering with an invitation code only, the character and its feelings, which come last, and that everything is free of charge.

On 29 December the owner also chose Baloo Bhaijaan 2 for headings and buttons (SIL Open Font License 1.1, in the app and not fetched from elsewhere).

Proposed by Claude and not decided: where the plan, asking, the labs, the mistakes, the notes and the level go, that the next station is open at once, how the run of days is shown.

On 1 January 2027 the owner asked for the six subjects of the second term wherever the older ones stood. So the road is there for every subject, and one goes from one subject's road to another's in the sheet of its lessons. A subject without a place of its own goes through the night that was drawn for Switching.

On 2 January 2027 the owner turned down the seven worlds of December for these six, asked for new ones, and chose them from pictures: small business is a market, Linux a big tree, advanced databases a harbour, wide area networks space, applied labs a house of robots, and office applications a beehive. These places have no horizon. The ground goes up to the top of the page, the words there have a veil of its colour behind them, and the exam is a thing at the end of the road and not a moon: a shop, a house, a ship, a station in space, a great robot, a palace. What the road is made of belongs to the place as well, and is still a line that the app lays: stones, a branch with lamps, planks, a signal, a cable of four wires, cells of wax. The same everywhere are the states and their signs, the gold light round what is understood, the pale one round where one stands, no colour for what is locked, the card, the one gold button and the bar. The colours around a page, on the bar and on the learner's own page are those of the subject that was studied last. The pages of whoever runs the app keep the first night.

Open: which free service may answer questions, the voice of the character, what follows the first fifty phones, iPhones, and whether computers and teachers stay on a site.

**Consequences.** The sentence of [PRODUCT.md](../../PRODUCT.md) that nothing is a streak or a coin is changed by the owner's decision. [ADR 1](0001-modular-monolith-one-origin.md) (everything from one address) and the README ("installable web app") will have to change with the Android application, not before. ADR 22 describes the first page that is in use until the road is opened.

A world costs its own files and nobody else's: 159 KB of script before the first word, of 165, and at most 94 KB of pictures for a lesson of four parts in the night of Switching, of 120, and 107 in the other places. Every lesson of Switching has four; a road of eight, which is longer than a window, can come to 141. A device that has not opened the lock fetches neither. ADE makes the colours of a world like those of a room, and measures them; five values of the pictures were moved by a step for it, and Figma took them over.
