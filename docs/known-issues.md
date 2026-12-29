# Known issues and blockers

What is not finished, not proven, or needs the owner. Updated 2026-12-28, for 0.4.0.

## Needs the owner

| | What is missing | What works without it |
|---|---|---|
| 1 | **The approved library in Google Drive.** The seven subjects with their `StudyGuide`, `Exams` and `ExamsSolutions` folders were searched for in the connected Drive and not found. Nothing was downloaded, and no other file was used in their place. | Uploading PDFs by hand. Seven introductory subjects written for ASCEND, marked as such. |
| 2 | **A Google OAuth client** (`ASCEND_GOOGLE_CLIENT_ID`, `ASCEND_GOOGLE_CLIENT_SECRET`) for the app's own Drive connection. The connector is tested against a stand-in server, not against Google. | Uploading by hand. |
| 3 | **A key for a free AI service**, or a computer with about 4 GB of memory to spare for Ollama. One live local model has been tried ([what it did](reports/live-model.md)). Groq and OpenRouter have not: there was no key. | Everything: explanations, questions, marking and planning come from rules, and the tutor quotes. |
| 4 | **Telegram, WhatsApp or mail credentials** for the last step of the n8n workflows. | The workflows run to the end and stop at a named empty step. |
| 5 | **A try on a real phone, a real graphics card and a real Windows computer.** Installation was proven in an empty Ubuntu 24.04, which is what WSL runs. The two `.cmd` launchers and HTTPS through Tailscale were not run. | `scripts/ascend` inside Ubuntu. Every live scene has its photograph. |
| 6 | **The seventh reference video.** The owner's notes speak of V5, and six videos arrived. | The other fifteen references ([matrix](VISUAL_REFERENCE_MATRIX.md)). |
| 7 | **GitHub linked to the Vercel project** (Settings, Git), so that `main` publishes itself. | A sign-in to Vercel that the owner approves, once for every new version. The link for it lives ten minutes. |

| 8 | **A yes to 0.4.0, one for each step.** The three steps of the tables (0005 to 0007, which only add or loosen) have to be run on the site's database **before** this version is published, after a copy of it was taken. Where Vercel is linked to GitHub, merging into `main` publishes by itself, so they come before the merge. | 0.3.1, as it is published. It runs on the new tables as well ([the way back](guides/rollback.ar.md)). |
| 9 | **The archive of 330 pictures** that the critique was written from. Its link opens for the owner's account only. | What the critique says of each picture was held against the running app ([line by line](reports/critique-v4.md)). |
| 10 | **An address to try the new screens on a phone before they are published.** Apart from the site it needs a project of its own on Vercel and one on Supabase, whose free plan lets two projects run at a time, and two are running. On the site itself it needs the steps of row 8. | The same ten minutes, tried in a browser that is set as a phone ([what came of it](evidence/use/README.md#ten-minutes-on-a-phone-tried-here-first)). |

## Limits of what exists

**Nobody has used 0.4.0 but the agent that wrote it.** The number of presses, the order of a page and the words were judged by rules and by looking, not by watching a learner. The most useful next step is one person with a real phone and one with a screen reader.

**Reading files**
- Two columns of sentences are read one after the other, and no concept or question is made from a row of a table. Diagrams with words in them, and columns that nearly touch, can still come out in the wrong order. The page itself is always one tap away.
- Handwriting is not read.
- Concepts and questions are taken from sentences that define, compare, list or give a reason. A text that never defines its terms gives few of them, and says so.

**What is written for a card** is compared by its words with the answer on the card. Somebody who said the same in other words may get a suggestion that is too low, or none, and the grade is theirs. Of 24 right answers in one's own words, written for this by the author of the rules, one is still called forgotten, 5 get no suggestion, 11 are called hard and 7 known. In 0.4.0 it was 11 forgotten, 9 hard and 4 known. Of 8 wrong answers none is rated higher than it was.

**Marking written answers**
- On 28 answers used while tuning, the marks agreed with a person's on 28. On 15 of 18 answers never seen before (83%), and no wrong answer passed as fully right. The sample is small. The learner can claim a missed point, and a teacher's grade always wins.

**Search by meaning** is off until `scripts/ascend meaning on`, because it keeps about 500 MB of memory. Its first hit was right for 15 of 18 questions. Egyptian Arabic is its weakest side, with 4 of 6.

**The exam estimate** is a range from a model of the learner's own answers. It has not been compared with real exam results, because there are none yet.

**Speed.** The very first visit, on a line held to slow 4G and a processor four times slower, paints its largest element at 1.9 to 2.0 s, under the limit of 2.5 s. The sign-in form can be used at 2.5 s. No physical phone was measured. Numbers in [performance](reports/performance.md).

**The letters, once.** The first time ever that a device loads the letters for reading, the lines of a page can be set twice within 15 ms. It was seen in the notebook of mistakes. A lesson asks for them before its words have come, so it is set once. From the second page on they are there.

**A card on a small phone.** On a window of 390 x 844 or 412 x 839 a short answer and the four ways to grade it are seen together. On 360 x 740 and lower, or with a longer answer, the grades are reached by moving the page up.

**With the keyboard of a phone open** the page was tried in Chromium, where the window gets lower and the page is told. A browser that lays its keyboard over the page, as Safari on an iPhone does ([who knows the setting](https://caniuse.com/mdn-html_elements_meta_name_viewport_interactive-widget_resizes-visual)), does not tell it. There the buttons under a field can lie beneath the keyboard until the page is moved or the keyboard is closed. No iPhone and no other real phone was here to see it.

**Signing out in the middle of an exam without a network.** Reviews and notes that have not been sent are sent first, or named. Answers of an exam that is still open are not named: the exam and what had been sent go on, and an answer given since the network went is lost with the device's memory.

**Today without a network** shows the numbers that it had while there was one. Cards that were reviewed since then are still counted there until it is back. The review itself leaves them out.

**Room for more code.** Today needs 159 KB of its 165 as a book and 162 in tiles, the road 159, a lesson 152, and a lesson in its lab 164.9. The next thing in the lab has to be fetched later, or take something out ([decision 21](adr/0021-a-page-weighs-what-it-is-made-of.md)).

**Today on a very small or a very low window.** In a window of 320 px and more in width and 640 and more in height, what waits today is seen before anyone scrolls. Where the lesson, the exam and the time all need a second line at 320 px, the last line is half under the bar, and so it is in a lower window such as 320 x 568, and on a phone that lies on its side all three are reached by moving the page up.

**The open book belongs to the house style.** The other eight styles show Today in the tiles that they were made with. They say the same.

**The road, while it is locked** ([what it is](evidence/worlds/step1/README.md)). It exists for Switching only. The pages behind it keep their old look, and the end of a review or a lesson still says "back to Today" there. A road of eight parts can load 141 KB of pictures, where the limit for a screen is 120; no lesson of Switching has more than four. A card that was forgotten in a review is due again tomorrow, and until then its station is lit like the others. A first visit with nothing on the device shows its first word 0.3 s later than Today does, on a slow phone.

**3D.** Five live scenes and the glass of the break, seen and recorded with software drawing only, because this computer has no graphics card. Their frame rate on a real one is unknown. The photograph underneath always works, and the app says in a sentence why it shows one.

**Simulations** show generally known rules, written by ASCEND. No teacher has checked them yet. Visual Basic and SQL are small parts of the languages: what is not understood is said, with its line.

**Pictures are AVIF.** Browsers from before 2023 (Safari before 16.4) and Edge before 121 show the pages without them. Nothing is said by a picture alone.

**Styles in an older Firefox.** The way eight of the styles compose a page needs `@scope`: Chrome and Edge 118, Safari 17.4, Firefox 146. Before that, colours and materials are right and the layout is the base's.

**One process** serves an institute's class of thirty opening the app in the same second with a 95th percentile of about 2 s. Two processes bring it to 1.3 s (`ASCEND_WORKERS=2`, about 160 MB more).

**Email.** ASCEND sends none. A forgotten password is recovered only with a recovery code.

**Reminders** appear inside the app, or leave it through n8n. ASCEND does not send notifications to a closed phone.

**On Supabase and Vercel** ([guide](guides/cloud.ar.md)). Vercel's free plan is for personal, non-commercial use: an institute needs a paid one. The free month holds 180 hours of a server that is awake, at most six hours a day, and Vercel stops the site when they are used up. After five minutes without a request the server sleeps, and the next visit waits about six seconds for it. Until then the app shows what the device remembers of that day; other pages wait. A device that never opened the app waits for the page itself too, whenever Vercel has no copy of it. The free database is not backed up by itself, and is paused after a week without use. Search by meaning, n8n and `scripts/ascend backup` work on a computer only. A full export of a library over about 250 MB may not finish within the five minutes that a request may last.

## Accepted, with a date to look again

- **Pillow 13.0.0, CVE-2026-137940.** A crash in `ImageMath` with a crafted 32-bit image. ASCEND does not call `ImageMath`, and there is no fixed release. CI names this one advisory and fails on any other. Look again when Pillow 13.0.1 appears.

## Design file

The Figma file has the variables, the components, the flows, and for version 0.4.0 23 screens on a phone and on a desktop. On the pages of version 3 every list shows its first entry and not the chosen one, so the simulation there contradicts itself; they were left as a record. Other pages exist in the app only ([list](design/figma.md)). Code Connect is not set up: it needs a published library, which is part of Figma's paid plans.
