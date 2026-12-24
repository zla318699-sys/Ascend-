# Known issues and blockers

What is not finished, not proven, or needs the owner. Updated 2026-12-24.

## Needs the owner

| | What is missing | What works without it |
|---|---|---|
| 1 | **The approved library in Google Drive.** The seven subjects with their `StudyGuide`, `Exams` and `ExamsSolutions` folders were searched for in the connected Drive and not found. Nothing was downloaded, and no other file was used in their place. | Uploading PDFs by hand. Seven introductory subjects written for ASCEND, marked as such. |
| 2 | **A Google OAuth client** (`ASCEND_GOOGLE_CLIENT_ID`, `ASCEND_GOOGLE_CLIENT_SECRET`) for the app's own Drive connection. The connector is tested against a stand-in server, not against Google. | Uploading by hand. |
| 3 | **A key for a free AI service**, or a computer with about 4 GB of memory to spare for Ollama. One live local model has been tried ([what it did](reports/live-model.md)). Groq and OpenRouter have not: there was no key. | Everything: explanations, questions, marking and planning come from rules, and the tutor quotes. |
| 4 | **Telegram, WhatsApp or mail credentials** for the last step of the n8n workflows. | The workflows run to the end and stop at a named empty step. |
| 5 | **A try on a real phone and a real Windows computer.** Installation was proven in an empty Ubuntu 24.04, which is what WSL runs. The two `.cmd` launchers and HTTPS through Tailscale were not run. | `scripts/ascend` inside Ubuntu. |

## Limits of what exists

**Reading files**
- Pages with several columns or complex tables can come out in the wrong order. The page itself is always one tap away.
- Handwriting is not read.
- Concepts and questions are taken from sentences that define, compare, list or give a reason. A text that never defines its terms gives few of them, and says so.

**Marking written answers**
- On 28 answers used while tuning, the marks agreed with a person's on 28. On 15 of 18 answers never seen before (83%), and no wrong answer passed as fully right. The sample is small. The learner can claim a missed point, and a teacher's grade always wins.

**Search by meaning** is off until `scripts/ascend meaning on`, because it keeps about 500 MB of memory. Its first hit was right for 15 of 18 questions. Egyptian Arabic is its weakest side, with 4 of 6.

**The exam estimate** is a range from a model of the learner's own answers. It has not been compared with real exam results, because there are none yet.

**Speed.** The very first visit, on a line held to slow 4G and a processor four times slower, paints its largest element at 2.38 to 2.55 s, 2.41 s in the middle of the last round. The limit in the brief is 2.5 s: met on most visits, without room to spare. Later visits, and any visit from a computer, are well under it. No physical phone was measured. Numbers in [performance](reports/performance.md).

**3D.** Seen and photographed with software drawing only, because this computer has no graphics card. Its frame rate on a real one is unknown. The drawing underneath always works.

**One process** serves an institute's class of thirty opening the app in the same second with a 95th percentile of 1.5 s. Two processes bring it to 1.0 s (`ASCEND_WORKERS=2`, about 160 MB more).

**Email.** ASCEND sends none. A forgotten password is recovered only with a recovery code.

**Reminders** appear inside the app, or leave it through n8n. ASCEND does not send notifications to a closed phone.

**On Supabase and Vercel** ([guide](guides/cloud.ar.md)). Vercel's free plan is for personal, non-commercial use: an institute needs a paid one. The free month holds 180 hours of a server that is awake, at most six hours a day, and Vercel stops the site when they are used up. After five minutes without a request the server sleeps, and the next visit waits about six seconds for it. Until then the app shows what the device remembers of that day; other pages wait. A device that never opened the app waits for the page itself too, whenever Vercel has no copy of it. The free database is not backed up by itself, and is paused after a week without use. Search by meaning, n8n and `scripts/ascend backup` work on a computer only. A full export of a library over about 250 MB may not finish within the five minutes that a request may last.

## Accepted, with a date to look again

- **Pillow 13.0.0, CVE-2026-137940.** A crash in `ImageMath` with a crafted 32-bit image. ASCEND does not call `ImageMath`, and there is no fixed release. CI names this one advisory and fails on any other. Look again when Pillow 13.0.1 appears.

## Design file

The Figma file has the variables, the components, twelve phone screens, five desktop screens and the flows. Other pages exist in the app only ([list](design/figma.md)). Code Connect is not set up: it needs a published library, which is part of Figma's paid plans.
