# Changes

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased] 0.1.0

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
