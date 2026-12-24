# The second directive, line by line

*ASCEND STUDY, Master Corrective & Enhancement Directive V2.0*, 2026-12-24. Every requirement, where it stands, and what proves it. **Done** means that a test or a measurement can be run again by someone else. **Partly** and **Blocked** say what is missing. **Not needed** gives the reason.

Tests are named by file: `api/` is `apps/api/tests/api`, `unit/` is `apps/api/tests/unit`, `e2e/` is `apps/web/e2e`, `web/` is a Vitest file beside its code.

## 3 The rules

| Rule | How it was kept |
|---|---|
| Not rebuilt, nothing removed, the same stack | The tests of version 1 still run, and pass. New libraries: [four at run time, two for development](dependencies-v2.md) |
| No invented data, no dead button, no empty page | Zero, "not started", "not enough answers yet" and "not available" are four different things on screen. Sample data is in the Style Lab and Storybook only, and is called a sample |
| Nothing paid, no Stitch | [Dependency audit](dependencies-v2.md) |
| No merge, no deployment without the owner's word | The work stayed in a draft pull request, and the published trial was only looked at, until the owner agreed to both on 2026-12-24 |
| No claim without evidence | This page, and what it links to |

## 4 and 5 Audit and references

| Asked for | State | Where |
|---|---|---|
| Audit of the published app, every route, three sizes, both modes, six rooms, code, ADE, Figma | Done | [Gap analysis](../VISUAL_GAP_ANALYSIS.md). Behind the sign-in of the published app nothing was opened; the same commit was looked at here |
| A page for every screen: picture, reference, gaps, correction, acceptance | Done | The same |
| Reference matrix from the pictures and videos | Partly | [Matrix](../VISUAL_REFERENCE_MATRIX.md): nine pictures and six videos. The seventh video, V5, did not arrive |
| Visual Style Lab: eight styles, one screen, one content, the same functions | Done | `/lab`, in the running app. [Pictures](../previews/README.md), and `e2e/looks` compares them on every pull request |
| Style apart from colour, six rooms kept, Botanical Luxury as the base | Done | [Decision 13](../adr/0013-nine-styles-over-six-rooms.md) |

## 6 Design system

| Asked for | State | Where |
|---|---|---|
| Tokens for colour, type, space, radius, material, elevation, shadow, motion, responsive, accessibility, 3D light | Done | `packages/ade`, version 2. `prefers-contrast` and `prefers-reduced-transparency` give solid materials |
| ADE is the source, Figma owns layout, conflicts are corrected in Figma | Done | 13 colours were corrected in Figma and five added. [What is on each page](../design/figma.md) |

## 7 and 8 Libraries

Each of the sixteen names with its version, licence, weight, use and state is in [the audit](dependencies-v2.md). In short: Motion, Three.js, React Three Fiber, Drei, React Flow, Recharts, Playwright, Vitest and axe were there and do more. TipTap, MiniSearch, Dexie and Storybook were added. React Spring, Lottie and ECharts were weighed and left out, with the measurement. Astryx stays a reference.

## 9 Screens

| | State | What is new, and its proof |
|---|---|---|
| 9.1 Home | Done | Greeting, the day as a journey, continue, reviews, advice with its reason, mastery on each subject, the state of the focus clock, the week and its goal, the exam's countdown, the plant that grows from real answers and comes alive in 3D: `api/test_insights`, `e2e/steady`. An empty account has true zeros and a first path |
| 9.2 Study environment | Done | One part at a time, drawings beside the words, notes, the source page, recall before anything is shown, a clock that fills the screen: `e2e/study`, `e2e/notes`, `e2e/plan`. "Ask" knows when a question is open and gives only its first thread: `e2e/ask` |
| 9.3 Library | Done | An object and a mastery ring for each subject, files by kind with their first page, search at once, what comes before what, resuming: `api/test_library`, `e2e/library`, `e2e/search` |
| 9.4 Learning Studio | Done | 22 simulations with play, pause, step, back, again, speed, guess first, all steps as a list, and remarks: `e2e/studio`, and a test of every model without a browser |
| 9.5 Recall and review | Done | Written answers, marking in parts, the kind of mistake, follow-up questions, confidence, adaptive difficulty: `unit/test_engine`, `unit/test_grading`, `e2e/review`. The card turns with CSS; Lottie was not needed |
| 9.6 Maps | Done | For a subject: relations, prerequisites, mastery, zoom, branches that fold, weak ideas pointed out. A concept opens its meaning, its page, practice and its simulation: `e2e/search`, `web/layout`. **Partly:** there is one map for a subject and none for each chapter, because files are not divided into chapters |
| 9.7 Exams | Done | Simulator, past exams, the bank, correction, kinds of mistake, topics that repeat, and "Am I ready?": `api/test_assessment`, `e2e/exam` |
| 9.8 Analytics | Done | Mastery, strengths, what needs work, a calendar of study days, trends, the forgetting curve, times of the day, mistakes, next steps. An estimate is a range and says how many answers it stands on: `api/test_insights`, `unit/test_mastery` |
| 9.9 Planner | Done | The week as glasses that fill, work and study hours, priorities, reviews, focus, goals, exams, and catching up on what was missed: `unit/test_solver`, `api/test_planner`, `e2e/plan` |
| 9.10 Tutor and settings | Done | The tutor and the advice read level, confusions, mistakes, recall, time and allowed sources. Settings for look, movement, performance and privacy: `api/test_tutor`, `e2e/settings` |
| Student, teacher, institute, sign-in, settings | Done | All redrawn in the same system: [before and after](../evidence/v2/README.md) |

## 10 to 12 The engine

| Asked for | State | Where |
|---|---|---|
| The ten steps from diagnosis to adapting, and the thirteen methods | Done | [How it teaches](../learning.md), with the place in the code. Reviews after 1, 4, 7, 14, 30 and 60 days are the default, can be changed with a preview of the real dates, and are nowhere called ideal |
| Seven subjects | Done as mechanisms | Below. "No invented study content" was kept: a simulation shows a generally known rule and says that it is not from the learner's file. **The owner's own guides, exams and solutions were not found in the connected Drive**, so nothing is claimed about them |
| Knowledge, diagnosis, adaptive and verification engines | Done | Version 1, and new: the notebook of mistakes with practice that mends them, readiness by weight, catching up. `api/test_mistakes`, `unit/test_diagnosis`, `unit/test_agents` |
| Independent review by a second model | Partly | Built and tested with a stand-in and one live local model. No key of a free online service was there: [what it did](live-model.md) |

| Subject | What can be done in it |
|---|---|
| Switching | Frames and tags, a table that learns, a broadcast in a VLAN, spanning tree with priorities and a cut cable, port states, a network to wire oneself |
| Processors | The instruction cycle; a processor to program with registers, ALU, control unit, memory and the three buses; the chip in layers, in 3D |
| Computer Services | The six parts, putting a computer together in 3D and starting it, four faults to find |
| Visual Basic | Programs that run line by line with their variables: conditions, loops, a form with events, breakpoints |
| Windows | Paths, several programs on one processor, permissions with inheritance and a share, and in the faults what to check first |
| Databases | An ERD that becomes tables with keys, a query step by step, joins row by row, normal forms, two transactions at once |
| Technical Reports | Sentences to put in their part, and the editor with a template, a review of what is missing and a good print |

## 13 and 14 Movement and additions

| Asked for | State | Where |
|---|---|---|
| One motion language for small, large, teaching and 3D movement | Done | [The language](../design/motion.md), and [recordings with frames](../evidence/v2/README.md#what-moves) |
| Reduced motion, pause, replay, still fallback, rest outside the window | Done | `e2e/motion`, `e2e/studio`, [decision 15](../adr/0015-one-photograph-then-a-live-scene.md) |
| Command palette, smart search, contextual actions, workspace, notes, offline, recovery of a session, map, readiness, notebook of mistakes, recovery sessions, palace, focus, daily journey, advice, visual mode, quiet mode, performance mode, look studio | Done | `e2e/search`, `e2e/notes`, `e2e/review`, `e2e/study`, `e2e/settings`. **Offline** holds the app, today, reviews, notes and names; a lesson needs the server, because its answers are never sent ahead ([decision 9](../adr/0009-offline-keeps-only-what-is-safe.md)) |

## 15 Agents, skills and servers

One session took the fourteen roles in turn, and no separate agent is claimed. What was really called, and when, is in the [usage log](../../TOOLCHAIN_USAGE_LOG.md#version-2-2026-12-24). Chrome DevTools and DeepWiki had no server in this session; Playwright's own connection to the browser was used in place of the first.

## 16 Performance

| Target | Measured | |
|---|---|---|
| Largest paint within 2.5 s | 2.0 s on a first visit, about 0.8 to 1.1 s afterwards | [Report](performance.md): a slow phone and a slow line, imitated |
| Response within 200 ms | 184 ms at most | The same |
| Layout shift at most 0.1 | 0.08 at most, over 38 pages in three sizes | `e2e/steady` |
| 180 KB of script in gzip | 162 at sign-in, 175 on Today, 178 for a lesson | `npm run budget`, on every pull request |
| Splitting, lazy loading, compressed pictures, caching, IndexedDB, offline | Done | [Decisions 11](../adr/0011-a-small-first-visit.md) and [17](../adr/0017-the-welcome-is-in-the-page.md) |
| Demand rendering, fewer pixels while turning, disposal, rest outside the window | Done | [Report](performance.md#3d) |
| Virtual lists, web workers | Not needed yet | The longest list shows forty rows. PDF.js brings its own worker; nothing else keeps the page busy |
| Smooth on a real graphics card and a real phone | Blocked | There is none here. The field numbers of real visitors do not exist yet |

## 17 to 20 Quality and delivery

| Asked for | State | Where |
|---|---|---|
| Playwright, Vitest, Pytest, axe, Storybook, Lighthouse, visual comparison | Done | [Testing](testing.md) |
| Phone, tablet, desktop; two directions; six rooms; the styles; night; reduced motion; no WebGL; offline; installing; sign-in; tenants; AI failures; recovery | Done | [Testing](testing.md), [accessibility](accessibility.md), [security](security.md) |
| Proof of every movement and scene, not one still picture | Done | [Recordings and frames](../evidence/v2/README.md#what-moves) |
| Usage log | Done | [Log](../../TOOLCHAIN_USAGE_LOG.md#version-2-2026-12-24) |
| Blockers, and the way back | Done | [Known issues](../known-issues.md), [going back](../guides/rollback.ar.md), walked by `api/test_way_back` |
| A pull request that waits for the owner | Done | [Pull request 3](https://github.com/zla318699-sys/Ascend-/pull/3), a draft until the owner agreed |
