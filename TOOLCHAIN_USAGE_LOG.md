# Toolchain usage log

Which tools were really called while ASCEND was built, for what, and with what result. Written from the session's own record of calls on 2026-12-23 (times are UTC). The state of all 72 tools in the owner's toolkit is in that repository, in `docs/TOOLCHAIN_AUDIT.md`.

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

## Not used, on purpose

| Tool | Status | Why |
|---|---|---|
| Google Stitch | NOT APPLICABLE | The owner ruled it out |
| Firecrawl | AVAILABLE | Billed per request |
| Mobbin | NOT APPLICABLE | The visual direction is the owner's own |
| Figma to code | AVAILABLE | Both sides were made from the same ADE tokens |
