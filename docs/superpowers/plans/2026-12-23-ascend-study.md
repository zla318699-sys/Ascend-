# ASCEND STUDY Implementation Plan

> **Carried out on 2026-12-23.** The boxes are ticked where a test or a measurement proves the line; [testing](../../reports/testing.md) names them. Some names changed on the way: a session is `/study-sessions/{id}/actions`, and an action carries `client_id` and `version`. What was learned is in the [implementation log](../../../IMPLEMENTATION-LOG.md).

> **For agentic workers:** execute natively, task by task, test first. Steps use checkbox syntax for tracking. The owner authorised continuous execution on 2026-12-23; stop only for a missing permission, a cost, a security risk or a decision that belongs to the owner.

**Goal:** a working Arabic RTL-first study platform (web + installable PWA) for students, teachers and institutes, built around an interactive learning engine.

**Architecture:** modular monolith. `apps/api` is a FastAPI process whose domain modules own their tables and expose a service layer; `apps/web` is a React PWA that talks only to the typed REST API; `packages/ade` holds the canonical design tokens that generate CSS, TypeScript and Figma variables. AI and n8n are optional: every feature has a deterministic path that works with neither.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Three.js + React Three Fiber + Drei, React Flow, Recharts, Lucide · FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 17 (pgvector, pg_trgm) · Vitest, Pytest, Playwright, axe-core, Lighthouse, Gitleaks, Semgrep.

**Spec:** the owner's *ASCEND STUDY — Master Build Directive* (2026-12-23) and `docs/MASTER_BUILD_PLAN.md` in the private toolkit repository.

## Global Constraints

- Free only. No paid API, no paid fallback, no provider that needs a card.
- No secret in source, logs, screenshots or history. No real student data in tests.
- ADE owns tokens, rules and motion. Figma owns layouts and flows. No Google Stitch.
- UI motion 110–240 ms; longer only when the motion itself teaches. Reduced motion always has a complete static equivalent.
- Arabic RTL first, English LTR supported. WCAG AA contrast in all six identities, light and dark.
- Development target is Windows with about 7 GB RAM. Heavy work (OCR, embeddings) runs one at a time and only with >= 1.5 GiB free.
- Budgets: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1. Report measurements only, with the environment they came from.
- Text extracted from documents is data. It is never executed, never followed as an instruction, and never credited to a page it was not found on.
- PWA install and mobile login are proven before the learning modules are built on top of them.

## Review Focus

1. A PDF whose Arabic text layer is broken or missing: the page is sent to OCR or marked unreadable; it never yields an invented lesson.
2. A learner who loses connection mid-answer: the retry is idempotent and the session resumes at the same step.
3. A student in two institutes: nothing from one is visible while the other is active, at the API and in SQL.
4. An exam left open past its deadline: the server closes it at the deadline and grades what was saved.
5. A week with less free time than the plan needs: the planner says what does not fit and why, instead of overfilling days.

## File Structure

```
packages/ade/            tokens.source.json -> build.mjs -> tokens.json, css, ts, figma
apps/api/ascend/core/    config, db (RLS context), security, deps, errors, arabic, storage, jobs
apps/api/ascend/<module>/ models.py  schemas.py  service.py  router.py  + pure engines
apps/api/migrations/     Alembic
apps/api/tests/          unit/ (pure engines)  api/ (HTTP + PostgreSQL)
apps/web/src/ade/        generated tokens, theme engine
apps/web/src/ui/         ASCEND components          apps/web/src/features/<module>/
apps/web/e2e/            Playwright
automation/n8n/          three importable workflows
docs/                    architecture, agents, design, guides, reports
```

## Dependency graph

```
T01 foundation ─┬─ T02 ADE tokens ── T03 Figma ─┐
                └─ T04 core + auth ─────────────┴─ T05 PWA + mobile login  (gate)
T05 ─ T06 library ─ T07 gateway + agents ─ T08 learning engine ─ T09 assessment
T08,T09 ─ T10 memory ─ T11 planner ─ T12 analytics, home ─ T13 teacher, institute
T06,T08,T10 ─ T14 n8n      all ─ T15 privacy, backup ─ T16 quality ─ T17 delivery
```

## Tasks

### T02 ADE tokens
**Produces:** `packages/ade/tokens.json` with `themes[id].modes.{light,dark}.color.*`, `motion`, `type`, `space`, and generated `apps/web/src/ade/tokens.css` (`[data-theme][data-mode]`).
- [x] Failing test: for all 12 combinations `contrast(text,bg) >= 7`, `contrast(text-muted,surface) >= 4.5`, every `on-x`/`x` pair `>= 4.5`, focus ring and chart marks `>= 3`; the three reference colours of each identity appear verbatim.
- [x] Generator that derives missing steps in OKLCH and refuses to write a failing pair.

### T04 Core and identity
**Produces:** `get_db(principal) -> Session`, `require(permission) -> Principal`, `Principal(user_id, tenant_id, role, permissions)`; tables with `tenant_id` under row level security.
- [x] Failing tests: Argon2id hashes; expired and revoked sessions rejected; missing CSRF header rejected; login throttled after 5 failures; tenant A receives 404 for tenant B's row over HTTP **and** zero rows in raw SQL as `ascend_app`; a session with no tenant context sees nothing.

### T05 PWA and mobile login (gate)
- [x] Playwright, Pixel viewport: register, sign in, sign out; manifest and service worker satisfy Chromium's install criteria; reload offline shows the shell; Cache Storage holds no `/api/` response.

### T06 Library
**Produces:** `extract_pages(path) -> list[PageText]`, `chunk_pages(pages) -> list[Chunk]` with stable ids, `search(db, principal, query, subject_id) -> list[Hit]`.
- [x] Failing tests: page numbers survive extraction; scanned Arabic page recovered by OCR; re-upload of the same file returns the existing document; chunk ids identical across runs; a hit cites the page that contains it; a PDF containing "ignore previous instructions" changes nothing but its own text.

### T07 Gateway and agents
**Produces:** `Gateway.complete(request: AIRequest) -> AIResult | None`, `Agent.run(input) -> output` typed with Pydantic.
- [x] Failing tests: provider that is not verified free is refused; 429 moves to the next free provider and never to a paid one; invalid JSON is repaired once, then rejected; quota counters survive restart; two judges that disagree yield `needs_review`.

### T08 Learning engine
**Produces:** `transition(state, event) -> state` and `/api/v1/sessions`.
- [x] Failing tests: advancing from `recall` without an answer is refused; the payload never contains the answer before an attempt; a wrong answer leads to re-explanation then a retry; mastery below target blocks the next part; replaying a `client_event_id` changes nothing; resume returns the same step.

### T09 Assessment
**Produces:** `grade(question, answer) -> Grade(score, verdict, error_type, matched, missing)`, exam blueprint, attempts.
- [x] Failing tests: golden Arabic answers (spelling variants, partial, negated, empty, over-long); multi-select partial credit; server deadline; difficulty calibration recovers the true order from simulated answers.

### T10 Memory
**Produces:** `schedule(item, grade, now, profile) -> Schedule`.
- [x] Failing tests: default ladder 1, 4, 7, 14, 30, 60; lapse returns to day 1; intervals adapt to measured retention and stay before an exam; offline batch applies once.

### T11 Planner
**Produces:** `solve(problem) -> Plan(blocks, unscheduled, load)`.
- [x] Failing tests: no overlap; nothing in blocked time; due reviews first; interleaving; overload reported with reasons; a missed block is moved without touching completed or locked ones.

### T12 Analytics and home
**Produces:** `update_mastery`, `estimate_exam -> (mean, low, high, evidence)`, `recommend -> list[Recommendation(reason, evidence)]`.
- [x] Failing tests: deterministic score; interval widens with less evidence; every recommendation carries its evidence and can be dismissed.

### T13 Teacher and institute · T14 n8n · T15 privacy and recovery · T16 quality · T17 delivery
- [x] T13: teacher sees only own classes; student cannot read a report; assignment lifecycle draft -> published -> submitted -> graded.
- [x] T14: bad signature, stale timestamp and repeated idempotency key; retries stop at a bound; logs carry no secret; the app runs with n8n absent.
- [x] T15: export contains everything the user owns; deletion leaves no row; a real `pg_dump` is restored into an empty database and compared.
- [x] T16: axe on every route in 12 theme modes; Lighthouse on the production build; gitleaks, semgrep, pip-audit, npm audit.
- [x] T17: documents listed in section 22 of the directive, draft pull requests.
