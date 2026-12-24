# The directive, line by line

Every requirement of the Master Build Directive of 2026-12-23, where it is, and what proves it. **Done** means that a test or a measurement can be run again. **Partly** and **Blocked** say what is missing.

Tests are named by file: `api/` is `apps/api/tests/api`, `unit/` is `apps/api/tests/unit`, `e2e/` is `apps/web/e2e`.

## The ten modules

| Module | Asked for | State | Proof |
|---|---|---|---|
| 1 Home | Dashboard, plan of the day, continue, reviews, mastery, suggestions, weekly goal | Done | `api/test_insights`: home brings the day together, an open lesson is offered first |
| | Smart notifications | Partly | Inside the app, and through n8n. Not to a closed phone |
| 2 Study environment | Quiet workspace, focus mode, timer, notes, interactive explanations and diagrams, recall | Done | `e2e/study`, `e2e/plan` (the timer survives closing the page), `api/test_learning` (notes belong to their writer) |
| | 2D and 3D learning objects | Done | Five simulations, the computer as a drawing and in 3D: `e2e/study` (a fault is traced to its part). 3D was seen with software drawing only |
| 3 Knowledge library | Subjects, PDF reader, guides, exams, solutions, OCR, sources, knowledge graph | Done | `api/test_library`, `unit/test_extract`, `e2e/library` |
| | Semantic search | Done, off by default | Words and spelling always. `scripts/ascend meaning on` adds meaning, with a free model on the same computer: `api/test_library` for the way there, `unit/test_semantic` for the model |
| | Google Drive | Partly | Built and tested against a stand-in. Needs the owner's Google key and the folders |
| 4 Learning engine | Decomposition, adaptive explanation, visualisation, simulations, linking, mind maps, practice, feedback | Done | `unit/test_engine`, `unit/test_builder`, `api/test_learning` |
| 5 Assessment | Bank, simulator, interleaving, adaptive difficulty, marking, partial credit, error analysis, readiness | Done | `api/test_assessment`, `unit/test_adaptive`, `unit/test_grading`, `e2e/exam` |
| 6 Memory | Spaced repetition, flashcards, queue, risk of forgetting, mastery, weak points | Done | `api/test_memory`, `unit/test_scheduler`, `e2e/review` |
| 7 Planner | Days and weeks, work hours, priorities, rescheduling, countdown, time for each subject | Done | `api/test_planner`, `unit/test_solver`, `e2e/plan` |
| | Smart reminders | Partly | As above: inside the app |
| 8 Tutor and agents | Tutor, orchestration, twelve agents, verification, arbitration | Done | `unit/test_agents`, `api/test_tutor`. Tried with [one live local model](live-model.md), not with Groq or OpenRouter |
| 9 Analytics | Mastery, strengths, mistakes, confusion, progress, suggestions, estimate with uncertainty | Done | `api/test_insights`, `unit/test_mastery`, `unit/test_activity` |
| 10 Teacher and institute | Dashboards, students, classes, curriculum, assignments, reports, roles, isolation | Done | `api/test_institute`, `api/test_isolation`, `e2e/institute` |

## The learning engine

The fifteen steps and the fifteen techniques are in [how ASCEND teaches](../learning.md), each with its place in the code. The intervals 1, 4, 7, 14, 30 and 60 are the default, can be changed, and move with memory and the exam: `unit/test_scheduler`.

## Design

| Asked for | State | Proof |
|---|---|---|
| Six identities, light and dark, changed without reloading, kept, Sage Whiskers first | Done | [Previews](../previews/README.md), `e2e/settings`, contrast in `packages/ade` |
| ADE owns tokens and motion, Figma owns layout and flows | Done | [Decision 5](../adr/0005-ade-owns-tokens-figma-owns-layout.md) |
| Figma: system, components, variables, phone and desktop screens, prototype, flows, motion and accessibility rules | Done | [The file](../design/figma.md) |
| Figma: every screen in the six identities | Partly | Two screens in all twelve looks. The others change with the file's variable modes |
| Shared elements, page changes, moving rows, micro-interactions, progress, theme change, skeletons, animated onboarding, mind maps and charts | Done | `e2e/motion`, `e2e/settings` |
| Reduced motion, static fallbacks, lazy loading, adaptive rendering | Done | `e2e/motion`, [decision 10](../adr/0010-three-dimensions-on-top-of-a-drawing.md) |

## AI, sources and automation

| Asked for | State | Proof |
|---|---|---|
| Gateway: free services, local models, routing, fallback, limits, retry, structured output, checking, two-model arbitration, usage, cost protection | Done | `unit/test_gateway`, and [one live local model](live-model.md). No key was available, so no online service has answered |
| Twelve educational agents with their eight parts | Done | [Specifications](../agents/educational/README.md), written by the code |
| Engineering agents with their eight parts | Done as roles | In the toolkit repository. One session followed them in turn |
| Seven first subjects | Partly | Introductory content written for ASCEND and marked so. The owner's own files were not found in Drive |
| StudyGuide, Exams, ExamsSolutions; provenance, chunking, duplicates, exam patterns | Done | `api/test_library`, `api/test_drive` |
| n8n: three workflows, idempotency, retries, errors, audit | Done | [Run in a real n8n](../../automation/n8n/README.md), `api/test_automation` |
| WhatsApp and other messages | Partly | The workflows end at a named empty step: it needs the owner's account |

## Personalisation, performance, security

| Asked for | State | Proof |
|---|---|---|
| Adapts to level, speed, time, work, exams, hard subjects, weak points, forgetting, repeated mistakes, earlier results | Done | `api/test_insights`, `api/test_planner`, `unit/test_diagnosis` |
| Style of learning | Done as a choice | The learner picks how a thing is explained again. It is not guessed: the research does not support fixed learning styles |
| Explained, editable, dismissible | Done | A recommendation shows its evidence and can be dismissed; personalisation can be switched off |
| LCP, INP, CLS measured | Done on Linux, as a slow phone | [Performance](performance.md). Not on the target Windows computer |
| Windows with about 7 GB | Partly | 130 MB of memory measured in a clean Ubuntu, which is what WSL2 runs. Not tried on Windows |
| The fifteen security items | Done | [Security](security.md) |

## Delivered

Source, two repositories with draft pull requests, the Figma file, [six previews](../previews/README.md), migrations, [API](../api/README.md), agent specifications, workflows, reports for [tests](testing.md), [security](security.md), [performance](performance.md) and [accessibility](accessibility.md), guides for [installing](../guides/install-windows.ar.md) and [using](../guides/user-guide.ar.md), AGENTS, README, CHANGELOG, IMPLEMENTATION-LOG, TOOLCHAIN_USAGE_LOG, and [known issues](../known-issues.md).
