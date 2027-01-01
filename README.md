# ASCEND STUDY

An Arabic-first study companion for students, teachers and institutes. It teaches a small part, hides it, asks, marks the answer, repairs what is missing, and brings the idea back just before it would be forgotten. It runs on your own computer, or on free plans on the internet, installs like an app, and needs no subscription.

**بالعربي:** [التثبيت على ويندوز](docs/guides/install-windows.ar.md) · [على الإنترنت من غير تثبيت](docs/guides/cloud.ar.md) · [دليل الاستخدام](docs/guides/user-guide.ar.md) · [النسخ الاحتياطي](docs/guides/backup.ar.md) · [الرجوع لنسخة قبلها](docs/guides/rollback.ar.md) · [Google Drive](docs/guides/google-drive.ar.md) · [الذكاء الاصطناعي المجاني](docs/guides/ai-providers.ar.md) · [الأتمتة بـ n8n](docs/guides/automation.ar.md)

## Start

On Ubuntu 24.04, or on Windows inside WSL2 ([step by step](docs/guides/install-windows.ar.md)):

```bash
scripts/install.sh
```

```bash
scripts/ascend start
```

Then open <http://localhost:8000>. `scripts/ascend` also does `stop`, `status`, `logs`, `backup`, `restore`, `update` and `doctor`.

## What it does

| Module | In one sentence |
|---|---|
| Home | What is on today, why, and a plant whose leaves are your concepts |
| Study | Fifteen steps for each part: explain, hide, ask, mark, repair, ask again, move on. The lesson on spanning tree happens in its lab |
| Library | Reads Arabic PDFs and scans, finds the concepts, and cites the page for everything it says |
| Learning Studio | 28 simulations to play, step and guess: one for each subject of the second term, and for the older ones switching, processors, taking a computer apart, Windows, SQL, Visual Basic and reports |
| Practice and exams | Seven kinds of question, timed exams on the server's clock, partial marks, which mistake it was, and how ready you are |
| Notebook of mistakes | What went wrong and why, until two right answers to two questions put it right |
| Notes and reports | Written with or without a connection, on several devices, and never overwritten in silence |
| Memory | Reviews after 1, 4, 7, 14, 30 and 60 days, moved by your memory and your exam date, also offline |
| Planner | Fits reviews, lessons and practice into the hours you really have, and says what will not fit |
| Your level | Mastery, confusion and an exam estimate that is always a range |
| Ask | Answers only from your own files and lessons, with the page; never gives away an open question |
| Search | Concepts, lessons, notes, pages and commands, from anywhere, however it is spelled |
| Classes and institutes | Codes, assignments, reports, roles and an audit trail |
| Automation | Optional signed hooks for n8n; everything works without them |

No model is needed for any of this. Rules teach, mark and plan; a free model may only reword or answer, and what it says is checked against the source first ([decision 3](docs/adr/0003-rules-first-models-optional.md)).

## How it is built

React 19, TypeScript, Vite and Tailwind CSS 4 in front; FastAPI, SQLAlchemy, Alembic and PostgreSQL 17 behind; one process and one address ([decision 1](docs/adr/0001-modular-monolith-one-origin.md)).

```
apps/api        the API and its background worker, one folder for each module
apps/web        the installable web app, and the browser tests in e2e/
apps/storybook  every part in every look, for whoever changes one
packages/ade    the ASCEND Design Engine: six rooms, day and night, nine styles, checked for contrast
art             the objects in the pictures and in 3D, as scripts
automation/n8n  three workflows
docs            guides, decisions, reports, API, agent specifications
scripts         install, run, back up, restore
```

ADE owns colours, shapes, rules and motion. The [Figma file](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw) owns layout and flows. When they disagree, the Figma file is corrected ([decision 5](docs/adr/0005-ade-owns-tokens-figma-owns-layout.md)).

## Work on it

You need Python 3.12 or newer with [uv](https://docs.astral.sh/uv/), Node 22.22.2 or newer, and PostgreSQL 17 with pgvector.

```bash
scripts/dev-db.sh
```

```bash
cd apps/api && uv sync && uv run alembic upgrade head && uv run uvicorn ascend.main:create_app --factory --reload
```

```bash
cd apps/web && npm ci && npm run dev
```

Before a change is offered: `uv run pytest`, `uv run mypy ascend` and `uv run ruff check .` in `apps/api`; `npm run check`, `npm run budget` and `npm run e2e` in `apps/web`. CI runs the same, plus secret, dependency and code scanning. Rules for people and agents are in [AGENTS.md](AGENTS.md).

## Where things stand

- [Known issues and blockers](docs/known-issues.md): read this first
- [The second directive](docs/reports/directive-v2.md) and [the first](docs/reports/directive.md), line by line: what was asked, where it is, what proves it, what is missing
- [What is true about the product](PRODUCT.md) and [what its design is for](DESIGN.md), for whoever designs or writes for it
- [The owner's critique, line by line](docs/reports/critique-v4.md), and [in Arabic, in short](docs/reports/critique-v4.ar.md): what 0.4.0 changes, what proves it, and what could not be tried
- Before and after: [the lab and the paper](docs/evidence/lab/README.md), [version 0.4.0](docs/evidence/v4/README.md), [version 3](docs/evidence/v3/README.md) and [version 2](docs/evidence/v2/README.md), with recordings of what moves
- [What a review of the whole interface found](docs/reports/impeccable.md), and what became of it
- [Testing](docs/reports/testing.md), [performance](docs/reports/performance.md), [accessibility](docs/reports/accessibility.md) and [security](docs/reports/security.md): what was measured, how, and what was not
- [Changes](CHANGELOG.md), [how it was built](IMPLEMENTATION-LOG.md), [which tools were really used](TOOLCHAIN_USAGE_LOG.md)
- [How it teaches](docs/learning.md), [the six rooms and the nine styles](docs/previews/README.md), [the design file](docs/design/figma.md), [the language of movement](docs/design/motion.md), [the API](docs/api/README.md), [the agents](docs/agents/educational/README.md)

## Rules that stay

Free-only dependencies and services. No secret and no student record in this repository. No invented test result: a feature is accepted when its test can be run again by someone else. The repository stays private.

<details>
<summary>The first brief, as the owner wrote it</summary>

Arabic RTL-first learning platform for students, teachers and institutes. Web + PWA.

**Architecture.** React 19, TypeScript, Vite, Tailwind CSS 4; FastAPI, SQLAlchemy, Alembic, PostgreSQL 17. Modular monolith. Vitest and Pytest.

**Design.** Botanical Luxury: #344E41, #6B705C, #DDA15E. Quiet Luxury, Aurora Glass, Liquid Glass, Bento Grid, lightweight 2D/3D motion, reduced-motion support. ADE owns tokens and motion; Figma owns layout and flows. Preserve five optional alternative palettes.

**Implementation sequence**

1. Foundation and design tokens.
2. Authentication, role isolation and installable PWA.
3. Dashboard, study environment, library and learning engine.
4. Active recall, spaced repetition (1, 4, 7, 14, 30, 60 days), planning, exams, analytics, assistant, achievements and settings.
5. Teacher and institute experiences, security and performance validation.

Use free-only dependencies and services. Never expose secrets or student records. No fabricated test results. Each feature requires reproducible tests before acceptance.

The later directive replaced the single palette with six rooms; Sage Whiskers carries the botanical green of this first brief and is the default.

</details>
