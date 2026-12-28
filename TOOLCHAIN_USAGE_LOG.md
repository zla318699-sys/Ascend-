# Toolchain usage log

Which tools were really called while ASCEND was built, for what, and with what result. Written from the session's own record of calls between 2026-12-23 and 28 (times are UTC). [Version 2](#version-2-2026-12-24), [version 3](#version-3-2026-12-24) and [version 0.4.0](#version-040-2026-12-25-to-28) come after the first. The state of all 72 tools in the owner's toolkit is in that repository, in `docs/TOOLCHAIN_AUDIT.md`.

**Agent.** One Claude Code session did the work and took the roles in the toolkit's `agents/engineering` in turn. The column names the role. No separate worker was started, except one that read web pages in T07.

**Statuses.** DISCOVERED, AVAILABLE, INSTALLED, CONNECTED, INVOKED, VERIFIED, BLOCKED, NOT APPLICABLE. VERIFIED is used only where a test or a measurement can be run again.

## T00 Toolchain audit

| | |
|---|---|
| Agent | Orchestrator, Software Architect |
| Skill | `superpowers:brainstorming` INVOKED 16:54 |
| Plugin | superpowers 7.1.0 |
| MCP server | claude-code-remote: `add_repo`, `list_repos`, `get_environment`. memory: `memory_list` (empty) |
| Repository reference | The toolkit's four registries; `meta/astryx` at `451e6df`, read only |
| Invocation | `add_repo zla318699-sys/Ascend-`; the submodule fetched on its own; a test copy of the app built with five Astryx components |
| In and out | 72 registry entries in; a status, a version, a licence and a reason for each out |
| Evidence | The toolkit's `docs/TOOLCHAIN_AUDIT.md`; [decision 4](docs/adr/0004-astryx-as-a-reference.md) |
| Result | VERIFIED: Astryx adds 159.5 KB of script and 51 KB of styles, compressed, and stays a reference |
| Failure | Composio, DeepWiki, Microsoft Learn, tldraw, Wolfram and Chrome DevTools servers were not in the session: BLOCKED |

## T01 Foundation

| | |
|---|---|
| Agent | Software Architect, Database Engineer |
| Skill | `superpowers:writing-plans`, `superpowers:test-driven-development` INVOKED 17:01 |
| MCP server | Context7: SQLAlchemy, FastAPI, Vite PWA, Tailwind CSS, Motion, React Router, React Flow |
| Repository reference | PostgreSQL 17.12, pgvector 1.0.0, uv 0.11, Node 22 |
| Invocation | `pg_ctlcluster 17 main start`; `query-docs` 7 times |
| In and out | The directive in; [the plan](docs/superpowers/plans/2026-12-23-ascend-study.md), the repository's layout and CI out |
| Evidence | Commit `ee1fbd2`; the CI runs of the pull request |
| Result | VERIFIED |
| Failure | Context7 has no pages for React Router 8.5. Its older pages were used, and the type checker and the browser tests settled the rest |

## T02 Design tokens (ADE)

| | |
|---|---|
| Agent | UI/UX Designer |
| Skill | `frontend-design:frontend-design`, `ascend-design-foundations:ascend-arabic-rtl`, `ascend-design-foundations:ascend-design-system-patterns` INVOKED 17:02 |
| Plugin | frontend-design 1.1.1, ascend-design-foundations 1.0.0 |
| Repository reference | `design-tokens/palettes.json` and the owner's archive of six themes |
| Invocation | `node packages/ade/build.mjs`, `node --test` |
| In and out | Six palettes in; 76 colours for each of 12 looks, shapes, type, motion, CSS, TypeScript and Figma variables out |
| Evidence | `packages/ade/tokens.test.mjs`: text at least 4.5:1, controls at least 3:1, on every surface they are used on |
| Result | VERIFIED |

## T03 Figma

| | |
|---|---|
| Agent | Figma Specialist |
| Skill | `figma:figma-use`, `figma:figma-create-new-file`, `figma:figma-generate-library`, `figma:figma-generate-design` INVOKED 17:08 |
| Plugin | figma 2.2.211 |
| MCP server | Figma: `whoami`, `create_new_file`, `create_session`, `use_figma`, `html_to_figma`, `get_screenshot`, `get_code_connect_suggestions`, `save_file_version` |
| Repository reference | `packages/ade/figma-variables.json` |
| In and out | ADE's variables and the app's screens in; [the file](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw) out |
| Evidence | The file itself, with two saved versions |
| Result | VERIFIED: the file opens, its screens were compared with the running app, and the motion table was corrected to it |
| Failure | Two writes were refused (a font not loaded, a link to a missing frame) and repeated after a fix. BLOCKED: Code Connect needs a published library, which is a paid feature. [The map from components to code](docs/design/figma.md) replaces it |

## T04 Core and accounts

| | |
|---|---|
| Agent | Backend, Database and Security Engineer |
| MCP server | Context7: SQLAlchemy session events, FastAPI lifespan |
| Repository reference | FastAPI 0.168, SQLAlchemy 2.1, Alembic 1.20 |
| Invocation | `pytest tests/api/test_identity.py tests/api/test_isolation.py` |
| In and out | Accounts, roles, sessions; two layers that keep institutes apart |
| Evidence | Raw SQL as the app's own database role returns no row of another institute; `test_every_table_has_a_policy_or_is_named_here` |
| Result | VERIFIED |

## T05 Installable app and phone sign-in, before any learning module

| | |
|---|---|
| Agent | Frontend and QA Engineer |
| Skill | `vercel:react-best-practices` INVOKED 18:59 |
| MCP server | Context7: Vite PWA, Vite |
| Repository reference | vite-plugin-pwa 2.0.0, Workbox 7.4.1, Playwright 1.63 |
| Invocation | `playwright test e2e/gate.spec.ts` on a Pixel 7 profile |
| Evidence | Register, sign in, sign out, install criteria, the shell offline, and no API answer in the browser's cache |
| Result | VERIFIED with made-up people |
| Failure | No physical phone was available: the owner's check is in [known issues](docs/known-issues.md) |

## T06 Library

| | |
|---|---|
| Agent | Backend Engineer |
| MCP server | Google Drive: `search_files` 3 times. Context7: PDF.js |
| Repository reference | pypdf 7.4, pypdfium2 5.15, Tesseract 5.3.4, pgvector, PDF.js 6.5 |
| Invocation | `pytest tests/unit/test_extract.py tests/api/test_library.py tests/api/test_drive.py` |
| In and out | Arabic PDFs, printed and scanned, in; pages, concepts, lessons, questions and links between them out, each with its page |
| Evidence | A scanned Arabic page read in an empty Ubuntu |
| Result | VERIFIED for uploads. The Drive connector is VERIFIED against a stand-in server only |
| Failure | BLOCKED: the approved folders were not found in the connected Drive. Nothing was downloaded. Context7 has no pages for PDF.js 6, so its installed type file was read |

## T07 AI gateway and educational agents

| | |
|---|---|
| Agent | Backend Engineer, Product Architect |
| Tools | WebSearch 5 times and one web-page reader at 19:57, for the free-tier terms of Groq, Gemini, OpenRouter, Cerebras and Mistral. Ollama 0.40.22 (MIT, from conda-forge) with `qwen3:4b` and `qwen3:1.7b` (Apache 2.0), from 23:50, on this computer |
| MCP server | Context7: Ollama, Groq |
| Repository reference | LiteLLM considered and not used: one small client does the job |
| Invocation | `pytest tests/unit/test_gateway.py tests/unit/test_agents.py` |
| In and out | Terms and limits in; five services with their quotas, routing, fallback, repair, checking and two-model arbitration out |
| Evidence | [ai-providers](docs/guides/ai-providers.ar.md) names each page and its date |
| Result | VERIFIED against a local server that speaks the same protocol, and with one live local model: [what it did](docs/reports/live-model.md) |
| Failure | At first nothing came back from the live model, and it gave full marks to wrong answers. Both are corrected. BLOCKED for the online services: no key was available |

## T08 to T13 Learning, exams, memory, plan, insights, institutes

| | |
|---|---|
| Agent | Product Architect, Backend, Frontend and Animation Engineer |
| Skill | `antigravity-portable-duet:arabic-ux-microcopy`, `antigravity-portable-duet:educational-motion-review` INVOKED 18:33; `dataviz` INVOKED 20:38 |
| MCP server | Context7: Recharts, React Three Fiber, Drei |
| Repository reference | React Flow 13.1, Recharts 3.11, Motion 15, Three.js 0.188, React Three Fiber 9.8, Drei 10.7 |
| Invocation | `pytest tests/api`; `playwright test`; the palette validator of the `dataviz` skill |
| In and out | The fifteen-step cycle, seven kinds of question, exams, reviews, the planner, estimates with a range, classes and institutes |
| Evidence | [testing](docs/reports/testing.md) |
| Result | VERIFIED |
| Failure | The validator refused ADE's chart colours as a way to tell two series apart. So each chart shows one measure, with a table |

## T14 n8n

| | |
|---|---|
| Agent | Backend Engineer |
| MCP server | Context7: n8n, twice |
| Repository reference | n8n 2.50.19, under its Sustainable Use License |
| Invocation | `n8n import:workflow`, `n8n publish:workflow`, then real files and real calls |
| Evidence | [automation/n8n](automation/n8n/README.md): times, a file sent twice kept once, forged calls refused, four tries when ASCEND is off |
| Result | VERIFIED |
| Failure | The last step, sending a message, needs the owner's Telegram, WhatsApp or mail account |

## T15 Export, deletion, backup

| | |
|---|---|
| Agent | Security and Database Engineer |
| Invocation | `pytest tests/api/test_backup.py tests/api/test_privacy.py`; `scripts/ascend backup` and `restore` in an empty Ubuntu container |
| Evidence | Every table and file compared after the restore; a damaged backup refused before anything was touched |
| Result | VERIFIED |

## T16 Quality

| | |
|---|---|
| Agent | QA, Performance and Security Engineer, Code Reviewer |
| MCP server | Context7: Rolldown, Schemathesis, Psycopg |
| Repository reference | Schemathesis 4.36.5 (MIT, run with `uvx`, not a dependency), Playwright, axe-core 4.14.1, Lighthouse 13.9.1, Gitleaks 8.30, Semgrep, Bandit 1.9.4, pip-audit 2.10.1, npm audit, Docker |
| Invocation | The commands in [testing](docs/reports/testing.md), [security](docs/reports/security.md) and [performance](docs/reports/performance.md) |
| In and out | The whole app in; the defects those reports list, each fixed or written down, out |
| Result | VERIFIED |
| Failure | Chrome DevTools had no server here. Playwright's own protocol session slowed the processor and the network instead |

## T17 Delivery

| | |
|---|---|
| Agent | Orchestrator |
| Skill | `superpowers:verification-before-completion` INVOKED 23:13. Output: [the directive, line by line](docs/reports/directive.md) |
| Tools | `git`, `gh api`; claude-code-remote: `subscribe_pr_activity` |
| Evidence | [Pull request 1](https://github.com/zla318699-sys/Ascend-/pull/1), a draft, and its CI |
| Result | VERIFIED: the documents the directive lists are in the repository, and every link in them was checked to lead somewhere |

## T18 On the internet, for a trial (2026-12-24)

| | |
|---|---|
| Agent | Software Architect, Backend, Security and DevOps Engineer |
| Skill | `supabase:supabase`, `vercel:vercel-functions` INVOKED 00:45 |
| MCP server | First Supabase, reading only: `list_organizations`, `list_projects`, `get_organization`, `get_project`, `list_tables`, `list_migrations`, `list_edge_functions`, `list_extensions`, `execute_sql` with four queries that count and one that lists the names of files in an older version, `search_docs`. Google Drive: two searches for those files, which are not there. Vercel, reading only: `get_auth_user`, `list_teams`, `list_projects`, `get_project`, `list_deployments`, `git_namespaces`, `search_vercel_documentation`. After the owner's go-ahead: Supabase `create_project`, `get_publishable_keys`, `execute_sql` for the set-up, `get_advisors`; Vercel `create_project`, `update_project`, `add_project_domain` for a project that stayed empty, because the owner then chose another account |
| Repository reference | supabase/postgres 17.12.0.013, supabase/supavisor 2.10.6, supabase/storage-api 1.112.43 (Apache 2.0, in containers for tests only), Docker 29.10 |
| Command | Vercel CLI 69.10.0 (Apache 2.0), signed in by the owner from the browser: `project`, `api`, `link`, `env add`, `deploy`, `logs`, `billing usage` |
| Tools | Both companies' own pages on prices, limits, terms, containers, pooling and storage, read on that day |
| Evidence | [Decision 12](docs/adr/0012-asleep-between-requests.md), [testing](docs/reports/testing.md), `infra/supabase/lab` |
| Result | VERIFIED in the lab and on the real services |
| Failure | The first trial on the real services showed a late job, a free month that would have lasted eight days, and Arabic letters drawn apart. All three are corrected |

# Version 2, 2026-12-24

The second directive arrived at 10:33. One session did the work again and took the roles in turn; no separate agent was started. The owner's four skills `ascend-motion-review`, `ascend-learning-engine`, `ascend-design-system` and `ascend-toolkit-governance` are in the toolkit's pull request 3, which is a draft. They were read there as files and followed as text. They are **not installed**, and that pull request was only read.

Every library that the directive names has its own line, with its state and the reason, in [the dependency audit](docs/reports/dependencies-v2.md).

## V2-01 Audit

| | |
|---|---|
| Agent | Product Architect, UI/UX Designer |
| Tools | Playwright 1.63 for the published app's public pages and for every page of the same commit here; ffmpeg 6.1 and Pillow for still frames of the owner's six videos, kept outside every repository; `gh api` for the toolkit's pull request 3 |
| In and out | Nine pictures, six videos and two texts of the owner in; [the gaps](docs/VISUAL_GAP_ANALYSIS.md), [the references](docs/VISUAL_REFERENCE_MATRIX.md) and 30 pictures of the state before out |
| Result | VERIFIED: the causes named in the audit were found in the code by line |
| Limit | A seventh video that the owner's notes mention, V5, was not received. Nothing here claims to have seen it |

## V2-02 Plan and libraries

| | |
|---|---|
| Agent | Software Architect |
| Skill | `superpowers:writing-plans`, `frontend-design:frontend-design` INVOKED 10:37 |
| MCP server | Context7: Motion 11:10; TipTap, Dexie, MiniSearch 11:55; Storybook 12:55 and 13:02 |
| Command | `npm view`, `npm audit`, and a test build of each candidate to weigh it before it was taken |
| In and out | The fifteen libraries that the directive names in; [the plan](docs/superpowers/plans/2026-12-24-ascend-v2.md) and [a state for each name](docs/reports/dependencies-v2.md) out |
| Result | VERIFIED: four libraries added at run time, two for development, each at an exact version. No `--force`, no `--legacy-peer-deps`, no known vulnerability |

## V2-03 The object studio

| | |
|---|---|
| Agent | 3D and Animation Engineer |
| Tools | Blender 5.3.1 as the Python module `bpy` (GPL), Pillow 13.0.0, NumPy, on this computer. Not part of the app |
| Invocation | `python art/render.py <room> <folder>`, `art/develop.py`, `art/export.py`, `art/leaves.py`, `art/anchors.py` |
| In and out | ADE's colours in; 21 objects in six rooms at two sizes, and five models for live 3D, out |
| Evidence | [How it works](art/README.md); `ui/things.test.ts` finds every file and fails on a heavy one |
| Result | VERIFIED: every picture looked at, in every room |

## V2-04 to V2-06 ADE 2, shell, home, styles, the component laboratory

| | |
|---|---|
| Agent | UI/UX Designer, Frontend and Animation Engineer |
| Repository reference | Motion 15.0.3 (`LazyMotion`, `layoutId`), Tailwind CSS 4, Storybook 11.1.0 with its accessibility addon, in a folder and a lock file of its own |
| Invocation | `node packages/ade/build.mjs`, `node --test`, `npm run build` and `node check.mjs` in `apps/storybook` |
| In and out | Six palettes in; nine styles, four hours, materials, springs, 160 and 78 Figma variables, 25 stories out |
| Evidence | `packages/ade/tokens.test.mjs`; `e2e/access.spec.ts`; the Storybook job in CI: 219 looks at the stories, no error |
| Result | VERIFIED |
| Failure | Words on raised buttons were white on white on some tiles of three styles, and the test of the styles had never loaded their file. Both are corrected, and the test now measures such words itself |

## V2-07 and V2-10 Screens and new functions

| | |
|---|---|
| Agent | Frontend, Backend and Security Engineer |
| Repository reference | TipTap 3.35.3, Dexie 4.4.7, MiniSearch 7.3.0, workbox-expiration 7.4.1, TanStack Query 5, FastAPI, Alembic |
| Invocation | `pytest`, `vitest run`, `playwright test`, `alembic upgrade head` and back |
| In and out | Fourteen screens and sixteen other pages redrawn; notes and reports, search and commands, the notebook of mistakes, catching up in the plan, readiness, one clock, quiet and light modes |
| Evidence | [Testing](docs/reports/testing.md); [before and after](docs/evidence/v2/README.md) |
| Result | VERIFIED |
| Failure | Notes with lists would have been refused by the server, and an open note vanished when another device was faster. Found by the tests written for them, before anyone met them |

## V2-08 Live 3D

| | |
|---|---|
| Agent | 3D Engineer, Performance Engineer |
| Repository reference | three 0.188, React Three Fiber 9.8.2, Drei 10.7.9 |
| Invocation | Chromium with software drawing, forced for the pictures only |
| In and out | The plant under its glass, the computer that comes apart, the processor in layers, the network, the memory palace |
| Evidence | [Recordings](docs/evidence/v2/README.md#what-moves); `npm run budget` keeps Three.js off every page without a scene |
| Result | VERIFIED as pictures and as behaviour. BLOCKED: the frame rate on a real graphics card, because this computer has none |

## V2-09 The learning studio

| | |
|---|---|
| Agent | Product Architect, Frontend and Animation Engineer |
| Repository reference | React Flow 13.1 for the network that is built by hand; everything else is SVG and HTML |
| Invocation | `vitest run src/features/studio`, `playwright test studio` |
| In and out | 22 simulations in seven fields, with an interpreter for a part of Visual Basic and one for a part of SQL |
| Evidence | Tests of every model without a browser; `e2e/studio.spec.ts` opens each one and walks to its last step |
| Result | VERIFIED |

## V2-11 Figma

| | |
|---|---|
| Agent | Figma Specialist |
| Skill | `figma:figma-generate-design` INVOKED 14:42, with `figma:figma-use` |
| MCP server | Figma: `create_session`, `use_figma` 13 times, `html_to_figma` 5 times, `get_screenshot` 4 times, `save_file_version` |
| In and out | ADE's variables and the running app in; a collection with nine styles, twenty phone and twenty desktop screens and nine style screens out |
| Evidence | [The file](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw), version "Version 2: nine styles, new screens, ADE 2 colours"; [what is on each page](docs/design/figma.md) |
| Result | VERIFIED: compared by eye with the running app. 94% of the solid colours on the new screens are ADE's variables |
| Failure | The first concept map came out empty, because a rule about window heights had also changed class names. Made again |

## V2-12 Quality

| | |
|---|---|
| Agent | QA, Performance, Accessibility and Security Engineer |
| Repository reference | Playwright 1.63, axe-core 4.14, Lighthouse 13.9.1, Chromium's own protocol for a slow processor and line, Gitleaks, Semgrep, Bandit, pip-audit, npm audit |
| Invocation | The commands in [testing](docs/reports/testing.md), [performance](docs/reports/performance.md) and [security](docs/reports/security.md) |
| In and out | The whole app in; two new suites out: `e2e/steady.spec.ts` (nothing jumps while a page fills) and `e2e/first.spec.ts` (the first visit) |
| Result | VERIFIED |
| Failure | The first measurement of this version found the largest paint of a first visit at 3.6 s, fourteen pages that jumped while filling, and two answers over 200 ms. All are corrected: [what was done](docs/reports/performance.md) |

## Each tool of version 2 on its own

The tables above say for which task each was called, with what, and what proves it. This one adds where it comes from, why it was chosen, which files it changed and where it ends. Libraries of the app are in [the dependency audit](docs/reports/dependencies-v2.md) with the same facts.

| Name and version | Source | Why this one | Files it changed | Limits | Status |
|---|---|---|---|---|---|
| `superpowers:writing-plans` 7.1.0 | Plugin superpowers | The directive names it | `docs/superpowers/plans/2026-12-24-ascend-v2.md` | Its two-agent review was not used: one session worked | VERIFIED |
| `frontend-design:frontend-design` 1.1.1 | Plugin frontend-design | A look of its own, not a template | `packages/ade/*`, `apps/web/src/styles/*` | Advice; the numbers come from ADE's tests | VERIFIED |
| `figma:figma-use`, `figma:figma-generate-design` 2.2.211 | Plugin figma | Required before writing to the file | The Figma file, `docs/design/figma.md` | Gradients and pictures do not follow a variable mode | VERIFIED |
| `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `react-best-practices`, `arabic-ux-microcopy`, `educational-motion-review` | Plugins superpowers, vercel, antigravity-portable-duet | The directive names them | The tests, `docs/design/motion.md`, the words in `i18n` | Loaded for version 1 and followed again; `systematic-debugging` was followed by its idea, not loaded | AVAILABLE, not called again |
| `ascend-design-system`, `ascend-learning-engine`, `ascend-motion-review`, `ascend-toolkit-governance` | The toolkit's draft pull request 3 | The owner's own rules | None of theirs | Read as files. Not installed | DISCOVERED |
| Context7 | MCP server | Current pages of a library before its interface is used | Editor, shelf, search, `apps/storybook` | Its pages do not always name the version that is installed; types and tests settled the rest | VERIFIED |
| Figma | MCP server | The owner's design file | As above | Code Connect needs a paid library | VERIFIED |
| GitHub through `gh api` | GitHub's own interface | The pull request and its checks | Pull request 3 | GraphQL is closed here | VERIFIED |
| claude-code-remote | MCP server | News of the pull request | None | | VERIFIED |
| Playwright 1.63 with Chrome 159, and 153 on GitHub | Microsoft, Apache 2.0 | Journeys, pictures, recordings, measurements | `apps/web/e2e`, `docs/evidence`, `docs/previews` | No Safari and no Firefox | VERIFIED |
| Blender 5.3.1 as `bpy` | Blender Foundation, GPL | Original objects without a licence of someone else | `art/`, `apps/web/public/objects`, `public/models` | Not part of the app | VERIFIED |
| ffmpeg 6.1 | Ubuntu, LGPL and GPL | Frames of the owner's videos, and the recordings | `docs/evidence/v2/motion` | The owner's frames were never written into a repository | VERIFIED |
| Lighthouse 13.9.1 | Google, Apache 2.0 | A second opinion on speed | `docs/reports/performance.md` | Calculates a slow line instead of using one | VERIFIED |
| Gitleaks, Semgrep, Bandit, pip-audit, npm audit | In CI, all free | Secrets, code and dependencies | None | One advisory for Pillow without a fixed release | VERIFIED |
| Chrome DevTools, DeepWiki | No server in this session | | None | Playwright's own connection to the browser did the first one's work | BLOCKED |
| Google Drive | MCP server | Not needed again: the approved folders were not there on 23 and 24 December | None | | AVAILABLE |

# Version 3, 2026-12-24

What the owner asked for: the libraries of a film and of a page, the skill impeccable on the whole app, and letters that suit the identity. One Claude Code session again, in turn, with no separate worker.

## V3-01 Libraries and skill

| | |
|---|---|
| Agent | Open-source reviewer, front-end engineer |
| Invocation | The film was read frame by frame on this computer and is not in the repository. Five public repositories were cloned to read them: hairline `034f4bf`, affectUI `7d3bca6`, Transitions.dev `fbd2aee`, Libraries.dev `3ea7a87`, impeccable `58fa66e`. The free Drops of HorizonX were read from its public registry, with their licence |
| In and out | Every free piece in; 6 used, the rest with a reason. [The register](docs/reports/dependencies-v3.md) |
| Evidence | An empty project in which each candidate was drawn in the colours of ASCEND |
| Result | VERIFIED: `e2e/drawings.spec.ts`, `e2e/moves.spec.ts`, `e2e/ask.spec.ts` |
| Failure | Liquid metal, tried as a seal, looked wrong on velvet and was left out |

## V3-02 impeccable

| | |
|---|---|
| Agent | Design reviewer, accessibility reviewer |
| Skill | impeccable 4.13.20, from its clone: `context`, `audit`, `critique`, `typeset`, `document`, the rules for interfaces and for reading, and its floor of craft. INVOKED |
| Invocation | `impeccable detect --cdp` on 41 rendered pages, two sizes, by day and by night, before and after. Telemetry and update check off |
| Evidence | [The report](docs/reports/impeccable.md), `PRODUCT.md`, `DESIGN.md` |
| Result | 15 to 18 of 20 in the audit, 28 to 31 of 40 in the critique. One reader did both parts, and the report says so |

## V3-03 Letters

| | |
|---|---|
| Agent | Designer |
| Invocation | The public catalogue of Fontsource: 63 Arabic families, their licences and files; `fonttools` for what each has a shape for |
| Evidence | [Decision 18](docs/adr/0018-letters-for-reading-and-letters-for-use.md); sixteen pairs on real screens |
| Result | VERIFIED: `packages/ade/type.test.mjs`, `e2e/letters.spec.ts` |

# Version 0.4.0, 2026-12-25 to 28

What the owner asked for: [a critique of every screen](docs/reports/critique-v4.md), carried out on a branch without pushing, merging or publishing. One Claude Code session, in turn. No separate worker and no other model was asked.

The numbers are from the session's own record: some 1,370 commands in the shell, 130 files and pictures opened, 45 calls to Figma. On GitHub the state of the pull requests was read ten times with `gh`, and nothing was written. There was **no call** to Context7, Supabase, Vercel, Google Drive or any other server for this version.

## V4-01 and V4-02 Baseline, and tests that cannot reach real data

| | |
|---|---|
| Agent | Architect, QA engineer |
| Skill | `superpowers:test-driven-development`, opened again on 2026-12-25 and followed from here on. `superpowers:writing-plans` as opened before |
| Invocation | The baseline was tagged and run beside the new version for two days, on its own port and its own database, over a copy of the same made-up data |
| Evidence | Tag `baseline-0.3.1`, [the plan](docs/superpowers/plans/2026-12-25-ascend-v4-critique.md), `tests/unit/test_guard.py` |
| Result | VERIFIED |

## V4-03 to V4-08 The screens

| | |
|---|---|
| Agent | Front-end engineer, back-end engineer, learning-science reviewer |
| Skill | The rules of the four ASCEND skills in the toolkit's pull request 3 (`aad82d6e`), read as files and used as lists. `arabic-ux-microcopy` as opened before |
| Invocation | Test first, on a phone and on a desktop, one screen after another |
| Evidence | [Every point with its test](docs/evidence/v4/acceptance.csv) |
| Result | VERIFIED |
| Failure | Two tests of the words were changed after the words had been, and were found by the whole run |

## V4-09 Styles, rooms and movement

| | |
|---|---|
| Agent | Designer, motion reviewer |
| Skill | `educational-motion-review` as opened before. `impeccable` 4.13.20 with its engine 0.1.55: `detect --cdp` on 41 pages, two sizes, by day and by night. Telemetry and update check off |
| Evidence | [Nine styles before and after](docs/evidence/v4/README.md#nine-styles), [impeccable](docs/reports/impeccable.md), [movement](docs/design/motion.md) |
| Result | VERIFIED: `packages/ade`, `e2e/motion.spec.ts`, `e2e/looks.spec.ts`. 546 findings became 348; two were real and are put right, the rest is explained |

## V4-10 Quality and the design file

| | |
|---|---|
| Agent | QA, performance, accessibility and security engineer, designer |
| Repository reference | Playwright 1.63 with Chrome 159, axe-core 4.14, Lighthouse 13.9.1, Vitest, Pytest with PostgreSQL 17, Storybook 11.1, Gitleaks, Semgrep, Bandit, pip-audit, npm audit. Docker 29.10 with supabase/postgres 17.12, supavisor 2.10.6 and storage-api 1.112.43 |
| MCP server | Figma: `html_to_figma` 12 times, `use_figma` some 30 times, `get_screenshot`, `save_file_version`. Skills `figma-use` and `figma-generate-design` as opened before |
| Invocation | The commands in [testing](docs/reports/testing.md), [performance](docs/reports/performance.md) and [security](docs/reports/security.md) |
| Evidence | [The pictures, the raw records of the tests and the measurements](docs/evidence/v4/README.md), [the design file](docs/design/figma.md) |
| Result | VERIFIED |
| Failure | The first copy of the screens into Figma had lost the turn of each petal and a note of the made-up learner had been changed by the script that prepared the page. The note was put back, and the copy was made again from a page that nobody else reads |

## Not used, on purpose

In every version. The libraries that were weighed and left out of version 2 are in [their own list](docs/reports/dependencies-v2.md#what-was-looked-at-and-left-out).

| Tool | Status | Why |
|---|---|---|
| Google Stitch | NOT APPLICABLE | The owner ruled it out |
| Firecrawl | AVAILABLE | Billed per request |
| Mobbin | NOT APPLICABLE | The visual direction is the owner's own |
| Figma to code | AVAILABLE | Both sides were made from the same ADE tokens |
