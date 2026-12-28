# ASCEND Engineering Toolkit

> Private tooling repository for **ASCEND STUDY** (Botanical Luxury / Quiet Premium UI, Arabic RTL, Web + PWA).

**Owner:** zla318699-sys  ·  **Created:** 2026-12-23  ·  **Status:** bootstrap configuration and design reference — **not an installed toolchain**.

## Contents
- **Start here:** [CURRENT_STATE.md](docs/CURRENT_STATE.md), then [DECISIONS.md](docs/DECISIONS.md).
- [ERROR_LEDGER.md](docs/ERROR_LEDGER.md): 74 known problems, each with its solution and its proof, made from `registries/error-ledger.json`.
- [ACCEPTANCE_PROTOCOL.md](docs/ACCEPTANCE_PROTOCOL.md): what "submitted" and "accepted" mean, and who may write them.
- `registries/asset-licenses.json`: fonts, pictures and movements of the app with their conditions.
- [LIBRARY_DECISIONS.md](docs/LIBRARY_DECISIONS.md): what the app uses, what may be tried, what was refused and why.
- [The prompt for the next step](docs/prompts/ASCEND_NEXT_STEP_PROMPT.md), and [safety of the computer and the data](docs/DEVICE_AND_DATA_SAFETY.md).
- `registries/repositories.json`: 72 curated upstream repository references; **not forks or vendored source**.
- `registries/skills.json`: 15 candidate skills; host-specific installation required.
- `registries/plugins.json`: 9 plugin references, never copied access tokens.
- `registries/mcp-servers.json`: 11 MCP references (disabled until individually configured).
- `design-tokens/palettes.json`: six original user-supplied palette systems (unchanged).
- [Owner Color Reference Library](docs/OWNER_COLOR_REFERENCE_LIBRARY.md): 33 source references (32 additional candidates), HEX values in [JSON](design-tokens/owner-color-references-2026-12-26.json) and [offline swatch preview](design-preview/owner-color-references.html). Reference-only for a future explicitly authorized redesign, not app implementation.
- `design-preview/index.html`: interactive standalone **concept**, not application runtime.
- `docs/VIDEO_DESIGN_NOTES.md`: analysis of six uploaded inspiration videos.
- `docs/MASTER_BUILD_PLAN.md`: sequential phase/task blueprint.
- `skills/`: seven original project-specific skill documents.
- `scripts/`: conservative, opt-in PowerShell utilities.
- `agents/engineering/`: fourteen role definitions, each with its responsibilities, inputs, outputs, tools, model needs, failure handling, evaluation and handoff.
- `docs/TOOLCHAIN_AUDIT.md`: what of all this was really available, called and proven on 2026-12-23. The same facts are in the `audit` part of each registry entry.
- `scripts/verify.py`: checks the registries, the agents and the absence of secrets with Python alone (read-only).

## ASCEND Inspiration Library

The [Inspiration Library](docs/inspiration/README.md) catalogs 54 product references and 10 design sources, with screen-to-reference mappings and proposed acceptance criteria. The machine-readable [registry](registries/inspiration-library.json) preserves original URLs, source checks, rights findings, and documented exceptions. See the [direct HTTP and rights audit](docs/inspiration/DIRECT_HTTP_AND_RIGHTS_AUDIT_2026-12-26.md) for evidence and limitations.

Use the catalog for design research and original ASCEND work; it does not grant rights to copy proprietary interfaces, screenshots, branding, code, audio, or other assets. The owner accepted four unresolved or partial rights reviews as reference-only exceptions. Verify the exact asset and license before any reuse. Technical tools referenced by the library are candidates, not automatically installed or merged.

## Workflow
Run `powershell -File scripts/verify.ps1` to validate registry JSON and file presence (read-only). Where there is no PowerShell, `python3 scripts/verify.py` does the same and also refuses an entry that claims to be used without evidence. `scripts/install.ps1` defaults to dry-run and never installs network dependencies. For actual deployment, review each catalog item, licenses and official instructions separately.

## Astryx
`meta/astryx` is included in the upstream registry as a **MIT-licensed optional React 19 design-system candidate**, not automatically installed. Compare its StyleX styling with our Tailwind v4 and ADE constraints before adoption. Reference: https://github.com/meta/astryx

## Engineering rules
- Keep existing React 19, TS, Vite, Tailwind v4, FastAPI, SQLAlchemy, Alembic, PostgreSQL 17, Vitest and Pytest stack unchanged unless approved.
- No paid subscriptions, paid API use, automatic downloads, tracking secrets, or unauthorized changes.
- Test-first, evidence-first and small scoped commits; default no code execution or network from registry files.
- Preserve Arabic RTL, accessibility and reduced-motion support; 110–240ms UI transitions only when appropriate.
- Keep user-uploaded media private: this repo documents video themes but intentionally does not publish original uploaded recordings or images.

The six-theme interactive preview is an **original reference mockup** with sample data. It is not the completed ASCEND application.

## Optional Astryx submodule
The pinned Git submodule now lives at `external/astryx` (upstream `meta/astryx` commit `451e6df8ff6cb5f3d0a2627bbdf8fb2922cde01b`). It is **not downloaded by default**. This upstream repository is large; check disk space, RAM, upstream license and compatibility before optionally running:

```bash
git submodule update --init external/astryx
```

Do not run `--recursive` or initialize all 72 upstream references automatically. The toolkit is intended to stay lightweight.

## ASCEND Inspiration Analysis Library

- [Original reference analysis, 54 applications + 10 design sources](docs/inspiration-analysis/README.md): public documentary evidence, 22 screen opportunities, evidence limits, rights safeguards, library and skill mapping and proposed acceptance tests. No app change or installed tooling implied.

### متابعة الأدلة والشاشات · 2026-12-26

يغطي السطر السابق الجولة الأولى. راجع [سجل الفحص](docs/inspiration-analysis/ACCESS_LEDGER.md) و[مقارنة 23 شاشة](docs/inspiration-analysis/SCREEN_BY_SCREEN_ANALYSIS.md) التي تحفظ الصفوف الـ22 وتضيف الملاحظات في V4. تضم [المكتبة](docs/inspiration-analysis/README.md) 54 تطبيقًا و10 مصادر تصميم. قورنت 45 صفحة عامة بعرضين وبقي 19 مرجعًا وثائقيًا. [نتائج التحقق](docs/inspiration-analysis/VERIFICATION.md) مستقلة عن [شروط قبول التطبيق المقترحة](docs/inspiration-analysis/ACCEPTANCE_CRITERIA.md).
