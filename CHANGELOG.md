# Changes

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

On top of 0.4.0. One migration (0008), and one font was added. Before and after: [the lesson and the review](docs/evidence/lab/README.md), [Today and the rail](docs/evidence/today/README.md), [the three of them in use](docs/evidence/use/README.md).

### For learners

- **Today is an open book under a plant at the window**, in the house style. It says what it said before, word for word, and the other eight styles keep their tiles. On a phone the plant takes what the words leave, so the step, its button, the cards, the exam and the time are seen before anyone scrolls, also where the browser takes a part of the window.
- **The rail on a wide page is a picture with its name under it**, always. Seven places stand there with the bell and the search, and the rest is behind "more" in its groups, as on a phone.
- **The lesson on spanning tree happens in its lab.** Three switches on a table are the page. A priority is changed or a cable is cut, one says first what will happen, and the lab answers. The names, the table and the sentences are read from the same state as the picture. It works without the picture, without movement, and with the keyboard alone.
- **A card lies on paper, on a table**, with a stack beneath it as thick as what is left of today. What a card shows, and when, is as in 0.4.0: its other side comes after an attempt.
- **A source says what is known.** A page that is not known is not called page 1.
- **A file with two columns** is read one column after the other, the right one first in Arabic. Nothing is taught from the row of a table.

### Faster

- Today is 19 KB of script lighter, a lesson 26, the review 33, and the way in 23 ([how](docs/adr/0021-a-page-weighs-what-it-is-made-of.md)). The photograph of Today costs a fifth of a second on a slow phone.
- On a slow phone a lesson can be read after 3.8 seconds and not after 4.6 ([measured](docs/reports/performance.md)), and its lines are no longer set twice while it opens.

### Locked, and off for everybody

- **The first page as a road of stations**, for every subject. Each of the six of the second term has a place that was drawn for it: a market, a big tree, a harbour, space, a house of robots and a beehive. Every other subject goes through the night of Switching. The sheet of the lessons leads to the road of another subject, and the one that was studied last is there again. ([how it looks](docs/evidence/worlds/step1/README.md), [why](docs/adr/0023-a-world-for-each-subject.md)). A station is understood, fading, where one stands, or not yet, and says so by its shape and in words. One gold button goes on with the lesson, one line leads to the review that is due, and the plan, the exams, the mistakes, the notes, asking and the labs are on a page "Me". It is opened on one device from the Style Lab and closed again from "Me". Whoever does not open it fetches nothing of it.
- The font Baloo Bhaijaan 2 (SIL Open Font License 1.1) is in the app for it. A lesson says which idea each of its parts teaches, and the home page and a lesson say the short name of a subject that ASCEND wrote: two new fields in the answers of the server. No table changes.

- **A learner can come in with a code**, without an email and without a password ([why, and how](docs/adr/0024-a-learner-comes-in-with-a-code.md)). The code opens on one phone. On another one it waits until whoever runs the app allows it, and then the old phone is signed out. There is a page for the codes and the phones, open to that person alone. Migration 0008 adds two tables and three columns, and takes nothing away. The way in with an email stays for everybody who has one.

### The subjects of the second term

- **Six subjects take the place of the seven before them**: small business (KAB), Linux, advanced databases, wide area networks, applied labs, and office and internet applications. Each opens with six lessons, 172 parts and 699 questions in all, written by the ASCEND team in their own words from the notes of the subject. Each part says which notes and which page, and begins with a guess. They were read again beside the newest notes and the exams at hand. Two books of the ministry are pictures of pages and could not be read, so no teacher and no such book has confirmed them yet.
- **A lab for each of the six**: a workshop that lacks one ability, folders built with commands, a macro row by row, a line between two routers with a fault in it, eight LEDs on port B, and the table of formulas that the exams ask for. The page of the labs shows these six. The labs of an older subject are there for whoever has it. A part leads to its lab, and only to one of its own subject: Frame Relay led to the Ethernet frame, and a VPN to VLANs, because of a word they share.
- **Whoever has one of the seven subjects keeps it**, with its reviews and marks. Nobody else is offered them (`ASCEND_OLD_STARTERS` offers them again, for the tests).

### For whoever writes a subject

- **A subject for everybody can be written from lectures.** It lists them, and each part names its lecture and page. A file that leaves one out is refused. The lesson, the station, the explanation and the correction say which page it is. The seven subjects of 0.4.0 are general knowledge and say so, as before.
- **A part that no drawing carries is guessed at first as well**, in words: a solved case, then two to four answers. It stands on the same calm page, and like that page it is locked.

### Corrected by using it for ten minutes

- **A press arrives while the keyboard of a phone is open.** The bar at the foot came back under the finger and took the press for itself, in 0.4.0 as well. While somebody writes, the two buttons of a card stand above the keyboard.
- **A card is compared with its own answer.** It was held against the points of another question on the same idea, in 0.4.0 as well: whoever wrote the very words of the card was told that something was missing in 31 of 48 ideas, and "forgotten" or "hard" in 24 of them. Where no word is found, nothing is suggested and nothing is called missing.
- **Reviews given without a network are sent as soon as it is back**, whatever page is open. Signing out sends them first, and names those that it cannot send. They were lost without a word.
- **A card that was reviewed without a network is not asked again** after another page, or when the app is closed and opened, and how many answers wait is said from the start. It was asked twice and counted twice, in 0.4.0 as well.
- **Nor is a card that was reviewed with a network, on a journey later that day.** The two days of cards that lie on the device stayed as they were when the review opened, in 0.4.0 as well.
- What says that there is no network covers nothing of the lab, and beside it a card keeps its buttons in the window.
- On a phone the lab comes back into view when something is pressed below it. No word in it lies on another, and it stays where it is when a cable gets the focus.
- An Arabic answer that opens with an English word runs from the right while it is written, in every field.
- On a phone the last line of what waits today stays above the bar when an exam has a long name, or when no time is left in the evening.
- A note is not said to be in the account before its last words are, in the notebook and beside a lesson. It was said for an instant after every pause in writing, in 0.4.0 as well.
- What is written in a note with short pauses reaches the account while it is written. It waited for a pause of a second and a half, in 0.4.0 as well, and until then it was on the device alone.

### Corrected

- Words on a photograph can be read in all nine styles. In the three of glass some had a contrast of 1.0 to 3 by day, and no tool says so.
- On the three new screens no letter is under 15 px on a phone, nor in the bar at its foot. Quiet words are a quarter nearer to the ink, and coloured ones have a contrast of 5.5 or more.
- Two buttons go on two lines where a window of 320 px with letters twice as large has no room for them side by side. The question scrolled sideways, in 0.4.0 as well.
- What is chosen over the preview of a look is in sight when a keyboard reaches it, in a low window and in letters twice as large too.
- The review and a lesson in its lab were over the limit of 180 KB, and the check did not count them.

## 0.4.0, 2026-12-28

The owner's critique of the whole app, screen by screen, carried out. Nothing that worked was taken away, and no library was added. [Each screen before and after](docs/evidence/v4/README.md), and [the critique, line by line, with what proves each](docs/reports/critique-v4.md).

It adds three steps to the tables (0005 to 0007). They only add or loosen, and [the way back](docs/guides/rollback.ar.md) is tested.

### Finding the way

- Thirteen equal ways in are three groups with names. The rail opens or folds, and a phone keeps its five with an index of the rest.
- The great scene belongs to Today and to the door. Every page to work in begins with a head of one line.
- What was deleted, and what belongs to somebody else, looks the same and has a way on: back, today, search.

### For learners

- **Today** answers in its first window: one step and its reason, the cards that wait, the exam, the time.
- **A lesson is a desk**: the explanation has its experiment, its source and the tutor beside it, or one press away on a phone. Any part can be the beginning, and a lesson is finished when all of its parts are.
- **A card shows its other side after an attempt** and not before, also to somebody who looks into the page. "I have forgotten" is an answer, and tells the idea again in other words.
- **Simulations** let one guess first, keep the steps under the thumb, can be put back as a whole, and are found by subject, time and aim.
- **The library** keeps one's own apart from what ASCEND wrote. A file opens beside the list, with how each page was read and what was made from it.
- **Exams**: the real one stands apart from the estimate, a number says what it rests on or is not there, and a paper may have no clock.
- **The plan** says what every day has room for. What was missed is offered a place, and moves only after a yes.
- **Your level** begins with what is learned, what is next and why. **Mistakes** have a reason with its facts, two ideas side by side, and two new questions.
- **The map** is a list on a phone and a drawing that fits elsewhere. **The palace** keeps places of one's own, and asks on the walk before it shows.
- **Notes** stand on the side of their own words, come back from a bin, leave as a file, and say what they were written beside.
- A break has a time that is kept, and can be paused, left or breathed along with.

### For teachers and institutes

- A class opens on who needs help, each with the reason and its fact. An average of one or two learners is not called the class.
- Work is a draft first, and is shown as a learner will see it. What somebody has handed in can no longer be deleted.
- An invitation is a link that says how long it works. The report leaves as a table, and that is recorded.

### What it looks like

- Every style keeps a quiet canvas, solid paper to read on, and what can be pressed apart. Glass has two layers, spatial has distance and no turned text, liquid is on what is pressed, bento has three ranks, and the loud style is loud on Today only.
- By night the action is a light tint of the room, and the accent stays what it is by day.
- The look studio shows a page of the app itself in the look that is being tried, tells its lowest contrast, and changes nothing before "use it".

### What moves

- Bars, rings, petals and percentages are whole when a page opens, and move only when their value has changed.
- The plant opens its leaves at the end of a lesson that was just finished. The object of Today is set down once in a visit.

### Safety

- **Two spaces of one person never mix.** A note that waited on the device could be stored in the institute after a move, an answer to a card was thrown away there, and a tab left open in one space went on writing in the other. Every request now says which space its page is in.
- A question on an open paper is asked, marked and explained nowhere else. An exam without a clock did not close the notebook and the tutor, and practice could show the solution of a question on any open paper.
- The tutor gave the answer of an open question when it was asked for it in other words. It gives a hint now.
- The tests of the server refuse any database that was not made for tests before they connect to it.

### Put right

- **The words of the last moment are kept.** What was typed in the last third of a second before a page was closed was lost, and with it a whole note that had just been begun.
- A page that could not fetch something says so and can be asked again, wherever something is fetched. The button to try again did nothing in the palace, the focus page said that the plan was empty when it had not come, and the parts of the settings stayed silent.
- Average, estimate and mastery are not shown as numbers when too little is known. One review is not a hundred per cent, and an empty paper is not a nought.
- The marks of a list stood on the left in Arabic notes. A table that was made on the notes page was lost when the note was changed beside its lesson.
- On a phone the dock no longer covers what is being written, nor the steps of a simulation. An ended session in the middle of work leads to the way in and back.
- "Narrower than" was spelled in a way that makes no style, in nine files.
- Soft buttons on velvet were light on light in the base style.
- A code that is typed while the page still loads is kept.
- The plan no longer jumps when what was missed comes in above it, and the last ways of the rail are inside the window of a small laptop.
- **Study shows the right lesson from its first moment.** When the answer about today came last, another lesson stood there first, changed to the one that was open, and the subjects moved down. The mistakes, the map, the exams, the classes, the plan and the tutor moved as well when one certain answer came last. Each waits for what decides its shape.
- Study no longer keeps a slow phone busy for 0.4 s while it looks for a simulation.
- The library asks for all that it shows at once. On a slow line the introductions came 0.6 s after everything else.
- The light comes over the first page of a visit also when the answer is quicker than the first picture.
- Quiet words are never half see-through. By day a sentence about what was missed, a finished session on the chosen day, a question on its way to the tutor and the addresses in the processor were too pale to read well.
- For whoever listens to a page, the parts of a feedback stand one step under the verdict and not two.
- The notebook of mistakes reads eight answers for each idea it shows, however long the record is.
- With letters twice as large on a phone, the object of a page lay on its words or its buttons on two pages of three. Pictures make room there now, and no word is cut in the middle.
- "What is the answer to this question?" was answered with "not in your files" while the question was open. It gets the hint. And while an exam is open, the tutor says so before anybody asks.
- A passage of a file takes two lines in the search and is no longer cut.
- The names on the floating bar are readable over the tiles of every room. In the look studio those of other rooms pass under it, and there one room fell to 4.25:1.
- A change of look takes words and ground in one step. For somebody who had asked for stillness every word followed its ground in a time of its own, and was dark on dark for a moment.
- In three simulations a field, the name of a table and a path had no room at 320 px with letters twice as large. A path takes a new line after a stroke now, and never inside a name.
- An Arabic nought no longer stands alone after a name, where it looks like dust. A week that has not begun says so in words.

## 0.3.1, 2026-12-25

For whoever goes through the app with a keyboard, reads with large letters, or takes a long exam on a phone.

### Put right

- What gets the focus is no longer left under a bar that stays in its place. On a phone, or in a window as narrow, that could happen on 16 of 36 pages. Each bar now says how much room it takes, and the page stops short of it.
- In an exam of thirty questions on a phone, the marks of the progress ran under the time that is left. With letters twice as large the page could even be pushed sideways. However many there are, they share the room there is.
- At the end of a long lesson on a phone, the buttons at the bottom no longer lie on what stands above them.
- What stays beside a text and is higher than the window stays by its lower edge, so that its end can be seen. One button beside a lesson could stop 16 pixels short of it.

## 0.3.0, 2026-12-25

New letters, drawings, and a hand for what was left rough. [Before and after](docs/evidence/v3/README.md), and [what the critique found](docs/reports/impeccable.md).

### What it looks like

- Titles and lessons are set in **Alyamama**, one hand for Arabic and Latin, and a lesson reads like a page of a book. The interface keeps Vazirmatn for Arabic and takes **Atkinson Hyperlegible Next** for Latin, where 0 and O, 1, l and I cannot be taken for one another.
- What is not here yet is **drawn**: empty pages, codes, devices and reminders have a drawing in thin lines, in the inks of the room, that answers a finger. The Learning Studio is an atlas with one drawing for each of its 22 simulations.
- On a phone the library is one look: the subject that was studied last is large, and the others are rows. The notebook of mistakes is one sheet.
- The great word behind a page is whole and stands behind the object. The heads of working pages do without it on a phone.

### What moves

- Sheets and messages go back the way they came. A wrong field says no once. A right answer has its mark drawn. A copied code says so on its own button. Rows close when they are taken away, and tabs fade at the edge that has more.
- A device that asks for less motion keeps its colours and fades, and nothing else moves.

### For learners

- The tutor shows that it is looking, and **how it got to an answer**: where it looked, what it found, and whether it quoted or phrased.
- After a sitting the focus page offers **a break**: five minutes, and a sphere of glass to breathe with.
- The next lesson of a subject has its whole name above its button.

### For everybody

- Devices are listed by the names people give them ("Chrome على أندرويد"), the one in the hand first, five at a time, and one press signs every other one out.
- An institute says its size in a sentence.

### Put right

- **٧ and ٨ no longer look like a zero** in the days before an exam, the cards that wait and the expected mark.
- An English name in an Arabic page stands on the page's side. 1:N is no longer read as N:1. The menu of a planned session stays at the end of its row, and the network that a learner wires stays inside its frame.
- Whoever asks for letters twice as large gets pages that still fit: 15 of 36 could be pushed sideways on a phone. Every page is tested that way now, and at 320 px. So are the bar at the bottom, whose last way was off the screen, and all 22 simulations.
- The names on the bar at the bottom faded where a dark tile passed under it. The pane is now nine tenths paper, and a test holds it to 4.5:1 over every colour of every room.
- The name of a page no longer stands over the line that matters. A file's name no longer breaks because of the badge beside it. The skip link no longer changes its size. An empty page's button stands in the middle.
- Opening a note that ends in a table or in code no longer saves it again. It keeps its date and its place in the list, and no other device is told of a change that nobody made.
- On a phone the words of a note stay where they are while they are being kept. The line that says so could take a second row, and pushed the page at every pause.
- The hint in the search field of the notes was half as strong as its words. All hints follow one rule now, and are measured in every room.
- The way in has a file of its own, so every other page is lighter than it was.

## 0.2.0, 2026-12-24

The same app with another face and more to do in it. Nothing that worked was taken away. [Before and after](docs/evidence/v2/README.md), and [the directive, line by line](docs/reports/directive-v2.md).

### What it looks like

- Every page stands on a wall in daylight, with one real object on a table: 21 objects, modelled for ASCEND, in the colours of each room.
- Nine styles over the six rooms: Botanical Luxury, and glass, spatial, liquid glass, bento, clay, maximal, brutal and realism. They are compared side by side in the Style Lab, and tried on the learner's own page before one is used ([decision 13](docs/adr/0013-nine-styles-over-six-rooms.md)).
- Light follows the hour of the day, or stays, as the learner likes. A quiet mode takes the decoration away, and a light mode is for slow devices.
- Home is a journey: what comes next, what is about to be forgotten, the exam, the week, and a first path for a new account with true zeros.

### What moves

- One language of movement: an object travels from its card to its page, a card turns over, a map unfolds, a room changes its light. Everything has a still equivalent, and nothing loops while nobody looks.
- Live 3D on devices that carry it: the plant under its glass, a computer that comes apart, a processor in layers, a network, and a walk through the memory palace. The same object is a photograph everywhere else, with a sentence that says why ([decision 15](docs/adr/0015-one-photograph-then-a-live-scene.md)).

### For learners

- **The Learning Studio:** 22 simulations in seven fields that can be played, stepped, repeated and guessed first: switching and spanning tree, processors, taking a computer apart, Windows permissions and policies, SQL and relations, Visual Basic, and the design of reports. A lesson and the concept map open the one that shows their idea ([decision 16](docs/adr/0016-a-simulation-is-a-model-with-a-player.md)).
- **Notes and technical reports** with headings, lists, tables and code, written with or without a connection. A report is checked for its parts and prints well. A sentence can become a review card or a question ([decision 14](docs/adr/0014-notes-live-on-the-device-first.md)).
- **The notebook of mistakes:** what was answered wrongly, why, and practice that heals it.
- **Search and commands** from every page (Ctrl+K, or the magnifier), also offline, that forgives Arabic spelling.
- **Am I ready?** The course by weight, what is covered, and a range that says how many answers it stands on.
- **Catching up:** what the week asked for and did not get is listed, and one press rebuilds the plan with it.
- Today says whether the focus clock runs, and starts it. Files in the library show their first page before they are opened.
- A clock that fills the screen, the week as glasses that fill, the review ladder with its real dates before it is changed, and a choice between seeing first and reading first.
- The concept map folds and unfolds its branches, and points out the weak ones.

### Speed

- The greeting of a first visit is in the page itself: the largest paint is at 2.0 seconds on the slow phone of the report ([decision 17](docs/adr/0017-the-welcome-is-in-the-page.md)).
- Nothing jumps while a page fills, on 38 pages and three sizes. A test holds it.
- Pictures are AVIF, a quarter to a third of what they weighed.

### Put right

- English pages use an English comma. Ninety places had an Arabic one.
- After a newer version was published, a page that this device had never opened fell, and fell again at every try. Trying again now takes the newer version, and a page that falls leaves the bars around it.
- "Update now" works on the first visit as well.
- A page opened by its address begins at its top. It began where the page before it was left.
- The search window opens again the moment after it was closed.
- Bringing a trial on Supabase to a new version has a command of its own, which touches no password. The guide told to repeat the first set-up, and on another computer that would have made new passwords and shut the running server out ([guide](docs/guides/cloud.ar.md#بعد-أي-تحديث)).

### For who runs it

- Database version 4: notes have a title, a structure and a revision. [How to go back](docs/guides/rollback.ar.md).
- A component laboratory (Storybook) in `apps/storybook`, apart from the app.
- Pull requests compare pictures of the nine styles and the six rooms, and run the pages on a tablet as well.

## 0.1.0

The first working version. Before it, the repository held a brief and no code.

### On the internet, for a trial

- ASCEND can run on Supabase and Vercel's free plans, so a phone opens it with nothing to install ([guide](docs/guides/cloud.ar.md), [decision 12](docs/adr/0012-asleep-between-requests.md)). The computer at home stays the main way.
- Signing up there needs a code.
- Tried on the real services on 24 December 2026 ([results](docs/reports/testing.md)). The server sleeps when nobody uses it, so that the free month is enough. The app opens without waiting for it, with what the device remembers of today.
- A file over 4 MB is sent in parts, with how much has arrived, and goes on after the network cut. At home too.

### For learners

- Accounts with recovery codes, a list of signed-in devices, and an app that installs on a phone or a computer.
- Six rooms, each in light and dark, changed without reloading and kept with the account.
- Movement that follows what moved: a subject's name travels from its card to its page, a new section arrives, rows slide when they change places, and the map draws itself in the order things are learned. All of it can be turned off.
- A home page that says what is on today and why, with a plant whose leaves are the learner's concepts. The plant is a drawing first, and 3D when the device can carry it.
- Study in fifteen steps: the explanation is hidden before the question, the answer is marked in parts, what is missing is explained another way, and the next part waits until this one holds.
- Five simulations to step through: how a switch learns, VLANs, spanning tree, the processor's cycle and SQL joins. Each also works without movement. Other lessons use step lists, comparisons, layers and concept maps.
- The inside of a computer as a drawing, and in 3D on devices that can carry it: six parts, what each does and the sign it leaves when it fails. The learner is then given a sign and finds the part.
- Questions that ask "why?", from sentences of the file that give a reason.
- Practice that mixes concepts, exams on the server's clock, partial marks, and a review of which kind of mistake it was.
- Reviews after 1, 4, 7, 14, 30 and 60 days, moved by memory and by the exam date, open from the morning of their day, that also work offline and are counted once.
- A plan that fits real hours, says what will not fit, and is rebuilt when a day is missed.
- "Your level" with ranges instead of single numbers, and advice that says why and can be closed.
- "Ask", which quotes the learner's own files with the page, and gives only a first hint while a question is open.

### For teachers and institutes

- Files read in Arabic, printed or scanned, into concepts, lessons and questions that each point to a page.
- Teachers can edit an explanation, write their own questions, and retire a question.
- A chosen Google Drive folder can feed a subject, and brings only what is new later.
- Classes with join codes, assignments that hand themselves in, reports for the class and for each learner, roles, and an audit trail.

### Running it

- `scripts/install.sh` and `scripts/ascend` for Ubuntu and WSL2: start, stop, status, logs, backup, restore, update, doctor.
- `scripts/ascend meaning on` for search by meaning, with a free model on the same computer. Off by default, because of its memory.
- A backup that is proven by restoring it, and a restore that keeps the previous database.
- Three n8n workflows with signed, repeatable hooks. Optional.
- An AI gateway that uses only free services the owner has named, with limits, checking and fallback. Optional. Tried with one live local model; the online services have not been, for want of a key.

### Security

- Each institute's rows are kept apart twice: in the application and by PostgreSQL's row-level policies.
- Sessions in cookies that scripts cannot read, CSRF tokens, origin checks, rate limits, Argon2id, encrypted outside tokens, a strict content policy.
- Dependencies are pinned, and a release is taken only after a week in public.

### Known gaps

See [known issues](docs/known-issues.md).
