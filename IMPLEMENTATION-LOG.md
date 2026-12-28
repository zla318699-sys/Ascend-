# Implementation log

What was built, in order, what went wrong and what was learned. Times are UTC on 2026-12-23. Tools are in [the tool log](TOOLCHAIN_USAGE_LOG.md), numbers in [the reports](docs/reports/).

| Time | Commit | What it brought |
|---|---|---|
| 18:03 | `6e2eca3` | ADE: six rooms, light and dark, checked for contrast; the plant's geometry |
| 18:59 | `ee1fbd2` | The API's core, accounts, two layers of separation between institutes |
| 19:10 | `7b0f5bf` | The installable app, accounts and the six rooms. **The gate:** install, sign in and offline proven on a phone profile before any learning module |
| 19:21 | `e823ed0` | Arabic PDFs, printed and scanned, into pages, concepts and search with page numbers |
| 19:45 | `14c79cd` | The fifteen-step cycle, marking, question writing, seven introductory subjects |
| 19:57 | `73c4ea7` | Practice, exams, spaced reviews, the planner, insights and home |
| 20:08 | `3760fdf` | The free-only AI gateway, twelve educational agents, the tutor, classes and institutes |
| 20:13 | `63e7738` | Signed hooks, data export and deletion, a proven backup |
| 20:39 | `80e7326` | The pages: today, study, practice, reviews, library, exams, plan |
| 20:52 | `4ea7608` | Insights, ask, classes, institute, settings, the 3D plant |
| 21:08 | `8a12bef` | Every journey in a real browser, and what that found |
| 21:53 | `d3f256b` | n8n workflows run for real, guides, decisions, security gates in CI |
| 22:35 | `f639fea` to `8aac02d` | Questions by hand, Drive folders, lost taps, the first visit thirteen times smaller, documents |
| 23:10 | `bb6b369` to `312c612` | The computer in 3D, questions that ask why, movement between pages, one drawing of the first page; the reports and previews after it |

## What was found by running it

The defects below passed the type checker and the unit tests. A browser, a slow processor, a clean computer or a second person found them.

| Found by | What was wrong | What changed |
|---|---|---|
| Opening the home page with a planned day | The page failed: planned blocks were converted twice | Blocks are used as they are; the test plans a block first |
| Turning the network off and on | Reviews done offline stayed on the phone, because the token was empty after a restart | A refused token is renewed once and the request repeated; the queue tries again every 15 seconds |
| A test over the error codes | Twenty of forty codes had no words | Words for all, and a test that fails when one is missing |
| axe on every page | A plain button on a tinted notice, a skipped heading, a missing title, labels that did not match | Fixed in the shared components |
| A second device | A room chosen on the phone did not reach a laptop that was already signed in | The account's look is applied whenever it changes |
| Lighthouse | The first visit was 1.9 MB, with Three.js and Recharts in it | [Decision 11](docs/adr/0011-a-small-first-visit.md) |
| 300,000 stored answers | The home page asked the database 86 times | 35 times, and a test that the number does not grow with the subjects |
| Starting two server processes | Both did the background work | One holds a lock; the other waits to take over |
| n8n against the real hooks | A failed run ended as a success | It ends as failed, after four tries |
| Reading the table list | One table had no row-level policy | Migration 2, and a test over every table |
| A processor six times slower | A second choice of room was lost while the first was changing | The colours move; the page is never covered |
| The browser tests, before a commit | The concept map crashed: two built files imported each other | Splitting is left to the bundler, and `npm run budget` refuses circles |
| A slow answer in a test | An old answer replaced a newer one and brought back the step before | The older question is dropped |
| Twenty-four taps on the focus timer | Three were lost: the button was shown before it could work | It appears when it can be pressed |
| A phone-sized screen | Closing a question also closed the dialog around it | Each dialog answers only for itself |
| Comparing the design file with the app | The exam clock was meant to speak at ten minutes and one, and did not | It does |
| Running the start command after changing it | It stopped at once: it looked for the settings in the wrong folder | Fixed, and CI now starts and stops the app with one process and with two |
| Asking a live model for the first time | With the model the guide recommends nothing ever came back: it thought aloud until the time was up | It is asked not to think aloud, and answers in 8 to 30 seconds on four processor cores |
| The same model marking 46 answers that a person had marked | The rules alone agreed on 43. With the model's opinion it was 41, and three answers that were plainly wrong got full marks | Two different models must agree. Then two live ones agreed on the same kind of mistake, so they are asked only when the rules have found something right |
| Reading what it wrote, sentence by sentence | Sentences that sound right and are not in the source went through, and explanations in steps were always refused, because 1, 2, 3 were taken for invented numbers | A sentence most of whose words are not the source's is left out. Counting is not a claim. The page says when an example is the model's own |
| Running the one test that is always skipped | Search by meaning worked and nobody could switch it on: no guide named it, its setting did not install its package, and files read earlier were never covered | One command, older files catch up at the next start, and a test over the whole way |
| The same search with the real server and the real model | It failed where its test had passed: a question asked while the model was being loaded, or a download that failed once, switched it off until the next start | The model is loaded once behind a lock, a question never waits for it, and three tests of just that |
| Reading the directive's security list against the tests | Nothing asked every address whether it was closed. They all were, but a new one could have been left open | `test_access.py` asks all of them as a guest, a pupil and a teacher |
| Sending thousands of odd requests to every address | An enormous page number, and a character that text copied from a PDF may carry and nobody can see, ended in a server error; a note or an exam answer with it was not saved | Everything a request carries has a limit, with a test over the whole API description. The character is left out where text enters the database |
| Sending odd answers to the marking on purpose | A number of more than 308 digits, a key held down, stopped the marking with an error, and with it a whole exam | It is a wrong answer. A test sends odd answers to every kind of question |
| Looking closely at a picture of Home | The plan said seven cards and the list below it six. Behind it was something worse: a card learned at eight in the evening opened at eight the next evening, while the plan asked for it at half past five, and the daily reminder did not count it | A review belongs to a day where the learner lives, the plan counts down as cards are done, and tests at five hours of the day and across a clock change |
| Running the server's tests through Supabase's own pooler, before changing anything | 56 of 210 failed or stopped: prepared statements vanish between transactions, and the search functions were out of the role's sight | Fixed, and a workflow runs the suite there |
| Asking who can read the tables after creating them at Supabase | Its public key read 48 tables, password hashes among them, because Supabase gives new tables away by itself | The set-up takes every table back, and a test asks for each of the three keys |
| Deleting a file from Supabase's store with a wrong key | It answered that all was well and deleted nothing | The server does not start with a wrong key, and counts what was deleted |
| Making the reading of a file fail three times | The file stayed "being read" for ever, and "read it again" was refused. This was so on a computer too | It says that reading stopped, and can be tried again |
| Running the set-up twice | The pooler remembers the old password and refuses the first connection | The same password gives the same stored value, and a refused connection is tried once more |
| Looking at the pictures of the first visit to the real address | The letters of an Arabic PDF stood apart in the reader. It was so on a computer too: a canvas inside a right-to-left page draws each letter on the wrong side of its place, and the test only asked whether anything was drawn | The page is drawn from left to right, and a test compares it with another program's drawing: 0.54 alike before, over 0.9 now |
| Sending a 24 MB file to the real service | It arrived in ten seconds and was read forty seconds later. The database compared the job's time with the start of a long transaction, and took it for a later one | It is read a second after it arrives, and a test in the lab makes such a transaction |
| Reading Vercel's own usage page after the first trial | A server that is awake is counted also when it does nothing, and ours was woken every four minutes to stay ready. The free month would have ended in eight days | It sleeps, and is woken for work and for reminders |
| Coming back to the real address after a pause | Six seconds of a waiting screen while the server woke. And someone who had just finished the welcome and lost the network was asked to choose a room again, because the device remembered an older state | After half a second the app opens with what the device remembers of its owner and of today, and the answer replaces it. The memory follows every change |
| Reading the directive again, line by line | Moving between pages, shared elements and moving rows were asked for and missing | Built, with a still version |
| Writing the guide for Google Drive | Folders inside folders could not be opened, and there was no way to disconnect | Both work, and an ended consent is said |
| Looking at the 3D computer's console | A ready-made label removed itself twice and threw an error | One label, placed by hand |

The first run of odd requests found nothing, and that was wrong: the tool had deleted the data it was given. Counting how many requests had succeeded showed it. The second run found the two causes above.

## Choices that were turned down

- **Astryx** as the component library: twice the weight of the app's own script and three times its styles ([decision 4](docs/adr/0004-astryx-as-a-reference.md)).
- **A model for everything.** Rules teach, mark and plan. A model may help and is never needed ([decision 3](docs/adr/0003-rules-first-models-optional.md)).
- **A proxy for models** (LiteLLM) and **a queue** (Redis): more memory for nothing that was missing.
- **A hosted database** (Supabase) was turned down at first, because it puts student data on someone else's computer. The owner then asked to try it, for a trial that opens on a phone ([decision 12](docs/adr/0012-asleep-between-requests.md)).
- **A splash screen drawn in HTML** to make the first paint look faster: it would improve the number and not the wait. Version 2 took a step that is close to it, and says why [below](#what-was-found-by-running-version-2).

# Version 2, 2026-12-24

Times are UTC. The whole of it is on the branch `claude/pensive-turing-r6ascv`.

| Time | Commit | What it brought |
|---|---|---|
| 11:31 | `f5c70f5` to `b986d75` | The audit and the plan; 21 original objects; ADE 2 with nine styles; Home, study, library, review and the palace on a stage |
| 11:47 | `88b1c41` | Readiness, the notebook of mistakes, catching up, the week as glasses, the clock, the Look studio and the Style Lab |
| 12:06 | `dd3b08e` | Notes on every device, reports, search and commands |
| 12:26 | `c448154` | The Learning Studio: one player and its simulations |
| 12:40 | `d875e35` | Two devices that disagree about a note, and tests for every new page |
| 13:02 | `02ccb21` | Five live scenes in 3D |
| 14:38 | `41db264` | The component laboratory and the audit of libraries |
| 14:55 | `2a7ce02` | Words that can be read on every control in every style; recordings |
| 15:55 | `93d98a2` | A faster first visit, and pages that do not jump |
| 16:08 | `112316e` | The clock on Today, the first page of every file, looks compared with pictures, the tablet |

## What was found by running version 2

| How | What | Now |
|---|---|---|
| Measuring the first visit on the slow phone, as for version 1 | The new look had brought the largest paint from 2.41 to 3.6 seconds. Nobody could have seen it on this computer | The greeting is in the page itself, in its final place, and pictures weigh a third. It is there after 1.8 s. The form is not faster for it: it can be used after 2.7 s, where version 1 needed 2.4, because the app does more ([decision 17](docs/adr/0017-the-welcome-is-in-the-page.md)) |
| Letting every answer of the server come late and in another order | Fourteen pages pushed what was being read, the worst by two fifths of the window. The palace told everyone for a moment that they had no subject | Every late part has its place from the start, and a test opens 38 pages that way |
| Taking the time of each tap apart | Every number and date on a page made a formatter of its own | Each kind is made once |
| Setting nine styles side by side | "Review" was white on white in three of them. The test of the styles had passed because their file was never loaded | The words are measured, and the test makes sure that sixteen looks are sixteen |
| Writing one file with the editor and reading it with the server | Every note with a list or a table would have been refused | One file is read by the tests of both sides |
| Counting the budget as the directive writes it, in gzip | A lesson was 18 KB over. The script had counted Brotli since version 1 | Its drawings and its end come after its words |
| Reading the directive again, line by line | Two things were missing: the state of the clock on Today, and a look at a file before it is opened | Both are there |
| Opening and leaving a scene twelve times | The memory grew by a quarter of a megabyte each time | Nothing of a scene stays; what grew is code that the browser compiled. But a turned object went on settling for 4.7 seconds: now 1.7 |
| Laying the nine styles side by side at the end | In three of them the great word ran through the title, a hard line struck through a sentence, and in one of them words stood on a pattern | The word, the line and the pattern keep clear of what is written, on every page, and two tests measure it |
| Opening the Style Lab as a reader who has another style | The reader's own style reached into the looks that were being compared: a tenth of the picture was wrong | Each style ends where another begins, and a test compares all nine from inside three other styles |
| Comparing pictures on another computer | GitHub's has two processors, so the app drew less there on its own, and its letters have coloured edges | The test asks for everything to be drawn, and for letters as they are drawn here |
| Looking at the design file again | Words stood at the left of their columns in every new screen: the tool that makes layers of a page does not know where a line begins in Arabic | All 49 screens were made again, with the app's own letters and from the right |
| Version 0.1.0 open in a browser, 0.2.0 published behind the same address | The notice came and the update kept everything. But a page whose code had never been fetched fell, and "try again" opened the same old version: it fell at every try, without bars to leave by | Trying again takes the newer version first. A page that falls leaves the bars and the notice in their places. `update.spec.ts` publishes for real, behind a small server of its own |
| "Update now" on a first visit that was still open | The library behind it takes that for a first installation and does nothing | Both buttons use one way of our own |
| Today, opened by its address after Settings | It began 700 points down, where Settings was left: the router gives the first page of every visit the same name | The first page goes by its address |
| One journey failed on GitHub and never here | Escape, then a slash at once: Chrome 153 sends the slash to the field that has just closed, so the app took it for typing. Newer versions of Chrome do not. It was found by running GitHub's own version of the browser | A field in a closed window is nobody's typing |
| Following the guide for an update on Supabase, before the owner has to | It said to repeat the first set-up. The folder with its passwords was on another computer, so that would have made new ones and shut the running server out | `ascend.ops.cloud update` writes the tables alone, and the lab runs it on Supabase's own database, from the version before |
| Reading the pages in English, from the left | Ninety Arabic commas stood between English words, most of them since version 1 | The comma belongs to the language, and a test looks through the source for one written by hand |
| Signing in without the form, as a test does | A signed-in person could have seen the visitor's welcome for a moment | The browser remembers every signed-in visit, however it began |

## Choices that were turned down in version 2

- **Lottie, React Spring and ECharts**, each with its measurement ([audit](docs/reports/dependencies-v2.md)).
- **Models and pictures from a shop or a generator**: the objects are ASCEND's own ([decision 15](docs/adr/0015-one-photograph-then-a-live-scene.md)).
- **A shared document that merges letter by letter** for notes ([decision 14](docs/adr/0014-notes-live-on-the-device-first.md)).
- **Drawing the first page of a file when the list is opened**: the library that does it must never run twice at once, so it is drawn while the file is read.

## What was found by running version 3

| How | What | Now |
|---|---|---|
| Scrolling a dark sheet under the bar of the phone | Its names faded: 3.3:1 where 4.5 is asked. No test had looked, because every test measured the pane over the page | A pane is measured over every colour of every room |
| Counting the files after the drawings came in | The first load had grown by 44 KB: a rule that gathers `src/ui` had taken the new libraries into the first file | They wait for the first drawing, and the way in has its own file, so every page is lighter than before |
| Submitting an exam | A sheet on its way out could still be pressed while the next one was open | What leaves is inert |
| Asking for stillness and closing a sheet | The browser kept it two frames longer, because something about it was still changing, for a hundredth of a millisecond | No change, no wait |
| Opening every page at 320 px, and with letters twice as large | Two dates of the review ladder were cut | Day over month, and both sizes are tested on every page |
| Setting the same title in sixteen pairs of letters | The Latin of El Messiri was half as heavy as its Arabic, and nobody had said so for two versions | One hand for both |
| Looking at a picture of the rehearsal for publishing 0.3.0 | The ring around a time line went in under the bar of the phone. The Tab key was then pressed on every page: something that had the focus was covered on 16 of 36, and had been since version 2 | Every bar that stays says how much room it takes, and CI presses the Tab key on every page |
| Doing the same with letters twice as large, and with an exam of thirty questions | The marks of the progress ran under the time, and the page could be pushed 206 px sideways. The longest exam in a test had five questions | They share the room there is, and thirty are tested |

## Choices that were turned down in version 3

- **Phases that walk by themselves** while a question is on its way. The server answers in one step, so they would be invented.
- **A face for the tutor.** It quotes pages.
- **Liquid metal, plasma, embers, melting buttons** ([register](docs/reports/dependencies-v3.md)).
- **A variable font file.** It is one file and 24 KB more for whoever comes first.

## What was found by running version 0.4.0

The owner's critique was written from pictures. Each of its points was looked for in the running app first, and what it asked for is in [the report](docs/reports/critique-v4.md). These are the things that nobody had asked about.

| How | What | Now |
|---|---|---|
| Reading where the tests of the server connect to, before the first of them was run | Without a setting of their own they took the app's own database, and emptied it | They refuse any database that was not made for tests, before they connect |
| Reading what the server sends with a card of the day | The other side was in it, for whoever opens the browser's tools | It comes after an attempt. For a day without a network it is kept closed on the device |
| Asking the tutor for an open answer in other words | It gave it | A hint, however it is asked |
| Starting an exam without a clock, then opening practice and the notebook | Both explained its questions: only an exam with a clock had closed them | Any open paper closes them, and says so |
| Writing a note and moving to the institute before it was sent | It was stored in the institute. An answer to a card was thrown away there, and a tab that stayed open went on writing in the other space | Every request says which space its page is in, and the server refuses the others |
| Typing, and closing the page at once | What was typed in the last third of a second was lost, and with it a whole note that had just been begun | It is written down when the page goes away |
| Breaking every request of every page, one after another | The button to try again did nothing in the palace. The focus page said that the plan was empty. The settings said nothing at all | Each part says what failed and can be asked again |
| Setting letters twice as large and measuring what lies on what | On 19 of 29 pages of 0.3.1 a picture lay on words or on a button. No tool reports that | None does, also at 320 px, and a test looks for it |
| Choosing every kind of priority and cutting every cable of the spanning tree | The numbers never contradicted each other in the app. They do in the design file, where the owner had seen it: every list there shows its first entry | The new pages show the chosen one, and a test holds the app |
| Showing every room inside every other one, as the look studio does | The names on the bar at the bottom fell to 4.25:1 over a tile of another room | 93% paper, and a test over the tiles of every other room |
| Reading the colours of each frame while the look was changed, four times slower and without movement | Words had their new colour before their ground had: dark on dark for up to 0.42 s | One step for both |
| Taking the pictures for this version on a Saturday morning | "0%, 0 minutes" for a week that had not begun, and an Arabic nought alone after a name, where it looks like dust | Words |
| A year of answers | The notebook of mistakes had become slower with its reasons | It reads the answers a reason looks at, and no more |
| The whole run at the end | In three simulations a word was cut at 320 px with letters twice as large | None is |
| One number of that same Lighthouse run that was a little too high, for something that moved on a desktop | When the answer about today came last, Study showed another lesson first, changed it under the hand, and pushed the subjects down. The test that opens pages with late answers had always made the same ones late | Each answer is held back once, and seven pages wait for what decides their shape |
| Lighthouse at the end, on every page and not only on the first visit | Study kept a slow phone busy for 0.43 s, where 0.3.1 took 0.05: to find the simulation of an idea it built 140 search expressions | One, and 0.08 s |
| Every browser test on the delivery build, from the beginning | When the answer about today was quicker than the first picture, the light did not come over the first page of a visit: its welcome had been used up by the place that was kept for it | A welcome counts when it was drawn |
| Asking Lighthouse why the plan had 96 for accessibility and every other page 100 | Words that were made quiet by making them half see-through were too pale by day, 2.7 to 4.5:1: a sentence about what was missed, a finished session on the chosen day, a question on its way to the tutor, the addresses in the processor. The test reads every page, but nobody in it had missed anything | They take ADE's quiet colour. A test forbids the old way, and one reads those states in all twelve looks |
| Reading every simulation at every step with axe, and a lesson after every answer | An empty value on an amber cell was pale, and headings went down two steps at once after an answer and in one simulation | Both are right, and every simulation is read at its last step now |
| Working out how long GitHub needs for twice as many tests | The phone and the desktop would each have come to their limit of twenty minutes, and a check would have fallen with nothing wrong | Each runs in three parts |

Six tests had been true by chance, and that is worth remembering. One asked whether something is hidden before the page was there: nothing at all is hidden too. One measured a list that was as long as the data of the day. One measured a page before it had its width. One counted the rows behind a filter, and two filters may hold as many. Two took the first idea of a list whose order is chance. For one of them two of the 22 questions it could have taken made it fall, for the other an idea with two questions of one kind. The first showed itself when the server's tests ran on Supabase's own database, the second when they were run again and again. Each now makes sure first that the thing it speaks of exists.

## What was found by putting the lab and the paper on 0.4.0

Pull request 8 was made on 0.3.1, as pictures first and then as pages. These are the things that its pictures and its own tests did not show, on 28 December 2026.

| How | What | Now |
|---|---|---|
| Putting the paper on the server of 0.4.0 | It read the answer of a card from the queue, which has held none since 0.4.0. It turned to an empty answer, without an error and without a type that was wrong | It asks for the answer where 0.4.0 has it, after an attempt, and without a network it opens the sealed pack |
| Reading what the server sends, at every question of a whole lesson in the lab | Nothing: no answer is in it before an attempt | A test reads it |
| Looking at the tests of the night, of another room and of English | They had photographed none of the three: the look belongs to the account, and what was written on the device was gone a moment later | They set it on the account, and prove it |
| Opening the lab at ten sizes | The cross of a stopped port lay beside its circle and over its word. "Blocked" ended outside a phone. The table lay on SW1. The questions beside the lesson opened below a tablet. Boxes showed around the switches while a question was open | Each is right, and each has its test |
| Going through the lesson with the keyboard alone | A switch took the focus under the page that had slid over it | The scene comes back |
| Measuring words against the picture that is really behind them, in 28 looks | In three looks of glass by day the names of the switches had a contrast of 1.0 to 1.1, the bar beside a card 1.4 to 3.1. axe says nothing about words on a picture | At least 4.5, and a test measures |
| Holding the pictures of before and of now side by side | On a phone the paper pushed the four grades of a card half under the bar | They stand above it |
| Recording every frame that is shown while cards are graded on a slow line | When the stack got thinner the paper was gone until the next photograph had come, for half a second. Without a network, on a device that never had it, it never came | The next one is fetched while the card before it is being read, and is laid over the old one. A plain sheet lies under both |
| Letting the size check count what a page really asks for | A lesson in its lab weighed 192 KB of the 180 that the check said it kept to, and the review 191, in 0.4.0 as well | Today, a lesson and its lab are under 165, the review is at 157 ([decision 21](docs/adr/0021-a-page-weighs-what-it-is-made-of.md)) |
| Measuring what became later when the files became smaller | The words of a lesson were there before it was known that it has an experiment, and the row of tabs pushed them down. The lab waited for drawings that it does not use. And 0.4.0 had set the lines of a lesson twice | What a lesson needs at once is asked for by the page itself. Nothing moves, and nothing is later than in 0.4.0 |
| Looking at the list of what is asked for early | One file of two with the same name was the wrong one | A file is found by its source |
| Running every browser test on a busy computer | One test counted ideas of the map while they were still out of sight | It counts what can be seen, and still finds a page that is pushed on purpose |

## What was found by opening Today as a book

| How it was found | What was wrong | Now |
|---|---|---|
| Opening the page in windows of twenty-three shapes, in both languages | The photograph had been taken for one shape. On a low phone and on a wide laptop it ended before the window did | The film is wider, and the scene, the camera and the light are the same. All 24 were taken again |
| The same, with the words of what waits measured against the bar | The plant kept its size on a low phone and pushed the third line under the bar, which is what 0.4.0 had corrected | The words have their room first and the plant has the rest |
| Changing the language while the page is open | The page changes sides and is as wide as before, so nothing measured it again: the window ended 120 px beside it | It is measured when the page turns |
| Looking at the pictures at their full size | Single specks of light: a white dot in the glass by day, some three hundred like stars by night | `take.py` takes them out, and nothing else of the picture changes |
| Counting how often the light comes on | The tiles of the other eight styles had become a file of their own. React shows a late part a third of a second later, and the light came on twice | The file is asked for by the page and kept, and the light comes on once |
| Letting the size check count the other pages | Cutting Today in two had put 9 KB on the review | What two pages share lies by itself |
| Holding a drop of the week against its number | The water stood beside its glass when the day was half full | It fills it from side to side, and a test measures the drop |
| Scrolling through the whole page while the contrast is measured, not only the first window | On a phone quiet words were 13 and 14 px, and had a contrast of 4.5 to 5.2. In four rooms links, the time of what comes next or the button were under 5.5 | The page follows the rule of ADE for pages that are drawn anew, and the rule holds coloured words too. Every word has 5.5 or more, in six rooms, by day and by night |
| Setting the letters to 200% for somebody with a full day | A session was one letter wide on a phone, and the search lay on the names in the rail. The check of every page had passed: its learner has nothing planned for today | One column, without the picture. The rail can be moved. The check has a learner with a full day |
| Giving the lessons and the subjects long names | A subject of sixty letters made the page 132 px wider than a small phone. A lesson of sixty pushed the third line under the bar | The first goes on two lines, and for the second the plant gives way |
| Asking every page while the server says no | The bell stands beside every wide page now, and a list that did not come was counted as the page's own silence | The bell says so when it is opened, and has its own test |
| Measuring over HTTP/2, which the published site speaks | Today had become 0.7 seconds slower on a slow phone. The style of the book was asked for when the code had run, and asked for twice when it was asked for early, because one request said "crossorigin" and the other did not | It comes with the code, once. What is left is a fifth of a second, for the photograph |
| Opening Today at every width between a phone and a tablet | From 640 to 695 px, such as a phone that is opened like a book, two photographs were fetched and one was shown | The page that asks early and the app follow one rule |
| Reading the last file once more | In the eight other styles Today would have stayed blank if the file of the tiles came between drawing the page and looking after it. 78 tries in a browser did not meet that moment | The page listens for the file, and a test lets it come in exactly that moment |
| Running the owner's test for the pictures | It failed because the list of rooms had moved to another file, not because pictures were missing | It fails for a missing picture, and saw one |
| Reading the pages of both arrangements word for word | The two could have come apart with the next change, because each had its own sentences | What Today says stands in one file, and a test compares the two for twenty kinds of day |

## What was found by using the three screens for ten minutes

The owner asked to see the lesson, Today and the review at work, and wants to try them on a phone for ten minutes: install, write in Arabic, turn the network off and on, change the account, update. Before that the same was done here, in a browser that is set as a phone, on 28 December 2026. Every test had passed.

| How it was found | What was wrong | Now |
|---|---|---|
| Pressing "send a broadcast" with a finger, on a page that had been read down | The sheet had slid over the lab, so the frames went round where nobody could see them | What is pressed on the sheet brings the lab back. A key keeps its place |
| Writing the answer of a card and pressing the button with the keyboard open, in five sizes | In four of them nothing happened, in 0.4.0 as well. The button takes the focus from the field, the bar at the foot came back in that moment, stood under the finger and took the press | The bar comes back when the press is over |
| The same, in the window that a keyboard leaves | On most phones the button lay below the window, because the new sheet is taller than the old tile | The two ways on stand above the keyboard while somebody writes |
| Writing the very words of the card, for each of the 48 ideas | In 31 something was called missing, and what was suggested was "forgotten" for 8 of them and "hard" for 16, in 0.4.0 as well. They were held against the first written question on the same idea, which often asks something else | They are held against the answer on the card. All 48 are accepted, and a test says so |
| Writing right answers in other words | "Forgotten" was suggested where no word had been found, and the whole answer was called missing | It says that only words were compared, and leaves the grade to the learner |
| Beginning an Arabic answer with "STP" | The field turned to the left with its first letter, and the words stood in the wrong order | It goes by all of its letters, as text that is shown already did |
| Turning the network off in the lab | The strip lay on the name of the first switch, and on a wide window on the button of the table | It has a line of its own above the room |
| Turning it off while a card lies there | Three messages pushed the sheet down until its button was under the bar | One strip. How many wait goes on in the line that counts the cards |
| Reviewing without a network, going to another page, coming back to the network and signing out | The reviews waited for the page of the review to be opened again. Signing out cleared them without a word | They go out from any page, and signing out sends them first or names them |
| Counting once more, before the report, what arrives when the network is back, with the app closed and opened in between | The cards that had been graded were asked again, and nothing said that answers waited. Whoever answered again had two reviews of one card, in 0.4.0 as well. Every test had passed a second time by then | They are left out, and their number is said from the start |
| Running every check once more, late in the evening | An evening on which no time is left needs a second line in Today, and so does an exam of a long name. Either pushed the last of the three lines under the bar, on every phone. All runs before had been in the afternoon, with exams of short names | The plant gives that line its room |
| The same run, when a test read the account the moment the page said "kept in your account" | The page said it of new words before they had left the device, for an instant after every pause in writing, in 0.4.0 as well | It says that they are being kept until it sees them on the device |
| The same run | A word that passed through the gap under the floating bar was measured there, in its shadow. Whether one did depended on the hour | It is measured above the bar, and the test proves that every line stood there once |
| Running every check once more after that, when a note came to the account too late for its test | Every change began the wait for a pause anew. Whoever paused for less than a second and a half at a time had nothing in the account until they stopped, in 0.4.0 as well | It waits three seconds at most |
| The same run, for one idea of several that a test takes at random | A slip of this step: where a paper with a question on the same idea is open, the answer on a card was taken apart, and a part of it could be a point of the key, word for word | It counts as a whole then, as before, and the test goes through every idea |
| Cutting every cable with every switch as the root, on three sizes | The word on the cut cable lay on the name of a port, or on the word that the question is about | It looks for the free place that is nearest to the middle |
| Coming to the lowest cable with the keyboard | The whole scene moved up by 28 px and stayed there: a box that hides what is too long can still be scrolled | It is clipped |
| Running every test after that | One of them looked for the box of what is missing after an answer that has nothing to do with the card | It measures both: an answer without a word of the card, and one that says a part of it |

What was right: the browser offers to install the app, what a second person signs in to shows nothing of the first, an attempt that was sent twice is counted once, and an app that is open while a new version is published goes on, says so, and changes with one press.

## Choices that were turned down in version 0.4.0

They are [in the report](docs/reports/critique-v4.md#suggestions-that-were-not-followed), each with its reason: seven drawn rooms for the palace, sounds for the break, dragging sentences, a light for mastery in the palace, another icon, and a score of our own.
