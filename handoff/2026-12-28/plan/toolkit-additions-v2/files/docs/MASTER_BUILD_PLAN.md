# ASCEND STUDY — MASTER BUILD PLAN v1.1

> **2026-12-27: history.** The app exists since. What is true now is in [CURRENT_STATE.md](CURRENT_STATE.md), and [DECISIONS.md](DECISIONS.md) wins over this plan. The boxes below were never ticked and do not say what is built.

> For agentic workers: all tasks require source-grounded evidence, review, and explicit owner approval before proceeding to the next phase.

**Goal:** Build accessible, premium, RTL-first, adaptive educational Web+PWA platform for Student, Teacher, Institute.

**Architecture:** React 19 / TypeScript / Vite / Tailwind CSS v4; FastAPI / SQLAlchemy / Alembic / PostgreSQL 17; Modular Monolith; Vitest, Pytest, Playwright. Existing stack must not change without approval.

**Design:** ADE is authoritative for design tokens/rules/motion; Figma owns layouts and flows; Botanical Luxury is the initial product direction with six selectable palette references. Motion 110–240ms by default with reduced-motion accessibility.

**Constraints:** Free-only services and APIs; no credentials in Git; avoid automatic network installs; memory resource gate; protect the user's actual ASCEND app repositories from unintended modification.

**Task execution pattern:** failing test -> minimal implementation -> passing test -> evidence -> independent review -> scoped commit. Every task requires: exact files, interfaces, test case, expected assertions, tool inventory, provenance, and owner approval in an implementation spec before coding.

**Dependency order:** Do not start educational modules before mobile PWA install+demo login works; backend contracts first; tests and security checks run continuously; automation integrations come only after core educational system functions.

## Phase 00 — Project Foundation

- [ ] **00.01** Inventory hardware, disk and RAM safety gates
- [ ] **00.02** Audit current repositories without modifications
- [ ] **00.03** Audit installed skills and plugin availability
- [ ] **00.04** Review licenses and free-only constraints
- [ ] **00.05** Create governance and CI baseline

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 01 — Product & Architecture

- [ ] **01.01** Confirm ten modules and target personas
- [ ] **01.02** Define Student Teacher Institute journeys
- [ ] **01.03** Approve Modular Monolith boundaries
- [ ] **01.04** Define database and tenant isolation contracts
- [ ] **01.05** Publish OpenAPI and architecture records

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 02 — Design System & Figma

- [ ] **02.01** Create six reference palette tokens
- [ ] **02.02** Create ADE canonical design specifications
- [ ] **02.03** Design responsive typography and Arabic RTL
- [ ] **02.04** Build accessible component inventory
- [ ] **02.05** Design all desktop and mobile flows in Figma
- [ ] **02.06** Prototype microinteractions and 3D focal effects
- [ ] **02.07** Approve Figma to code acceptance checklist

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 03 — Core Platform & PWA

- [ ] **03.01** Create React application shell
- [ ] **03.02** Add backend API skeleton
- [ ] **03.03** Implement account authentication and sessions
- [ ] **03.04** Build onboarding with demo identity
- [ ] **03.05** Build navigation and theme engine
- [ ] **03.06** Enable installable PWA with offline shell
- [ ] **03.07** Verify mobile login and installation before educational modules

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 04 — Knowledge Engine

- [ ] **04.01** Implement authorized Google Drive intake
- [ ] **04.02** Parse PDF text with page numbers
- [ ] **04.03** Enable Arabic OCR fallback
- [ ] **04.04** Build document provenance and metadata
- [ ] **04.05** Chunk curriculum into teachable concepts
- [ ] **04.06** Implement source-grounded semantic retrieval
- [ ] **04.07** Index prior exams and solutions with verification

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 05 — Interactive Learning Engine

- [ ] **05.01** Define session lifecycle and persistence
- [ ] **05.02** Create short-step explanation prompt contract
- [ ] **05.03** Build interactive diagram renderer
- [ ] **05.04** Add Active Recall without showing answers
- [ ] **05.05** Implement learner response capture and rubric
- [ ] **05.06** Add cross-topic linking and mind maps
- [ ] **05.07** Test lesson interruption and recovery

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 06 — Assessment Engine

- [ ] **06.01** Build question bank schema
- [ ] **06.02** Generate questions only from authorized sources
- [ ] **06.03** Create exam simulation UI
- [ ] **06.04** Evaluate exact and partial answers by rubric
- [ ] **06.05** Detect conceptual mistakes and confusion
- [ ] **06.06** Regression-test grading against known exam solutions

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 07 — Adaptive Intelligence

- [ ] **07.01** Record event-based learning telemetry privately
- [ ] **07.02** Implement mastery state per concept
- [ ] **07.03** Schedule spaced reviews 1,4,7,14,30,60 days
- [ ] **07.04** Detect strengths and weak spots
- [ ] **07.05** Adapt subsequent lesson and quiz difficulty
- [ ] **07.06** Verify explanation of each adaptive recommendation

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 08 — Planning & Productivity

- [ ] **08.01** Capture working/study availability
- [ ] **08.02** Build schedule constraint solver
- [ ] **08.03** Replan on missed study sessions
- [ ] **08.04** Build focus timer and task tracker
- [ ] **08.05** Queue reminders with explicit opt-in
- [ ] **08.06** Display study milestones and progress

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 09 — Multi-user Ecosystem

- [ ] **09.01** Implement role-based Student UI
- [ ] **09.02** Implement Teacher courses and assignments
- [ ] **09.03** Implement Institute groups and classes
- [ ] **09.04** Build analytics with access safeguards
- [ ] **09.05** Add audit trails and ownership transfer
- [ ] **09.06** Test cross-tenant and cross-role denial

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 10 — AI Agents & Automation

- [ ] **10.01** Establish free-only provider gateway
- [ ] **10.02** Implement AI agent orchestration contract
- [ ] **10.03** Add independent fact-check and arbitration
- **10.04** Out of scope by the owner’s decision: ~~Build n8n workflow contracts~~
- [ ] **10.05** Reading the study library from Drive with the owner’s permission. The WhatsApp and n8n part is out of scope by the owner’s decision.
- [ ] **10.06** Implement idempotent retries and cost limits

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.

## Phase 11 — Quality & Production

- [ ] **11.01** Run frontend and backend test suites
- [ ] **11.02** Run Playwright end-to-end scenarios
- [ ] **11.03** Audit secrets and authorization boundaries
- [ ] **11.04** Check keyboard RTL and reduced motion
- [ ] **11.05** Measure low-RAM and mobile PWA performance
- [ ] **11.06** Verify backup/restore and rollback
- [ ] **11.07** Review release evidence and approve deployment

**Exit gate:** tests and artifacts independently verified; no security blockers; user explicitly approves transition.


**Totals:** 12 phases; 75 tasks. **State:** plan only; none of these tasks may be reported as implemented by this file.

**Upstream references:** see registries/*.json. No tool is installed just because a reference is catalogued.
