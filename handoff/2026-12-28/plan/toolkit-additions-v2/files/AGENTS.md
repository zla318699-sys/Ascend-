# AGENTS.md — ASCEND

1. Read README and docs/MASTER_BUILD_PLAN.md before work.
2. Never change another ASCEND repository without explicit authorization.
3. Keep credentials out of source, logs, screenshots and Git history.
4. Do not claim an external plugin/skill/MCP is installed merely because it appears in a registry.
5. Plan -> red test -> minimal implementation -> green test -> verify and document -> commit.
6. No paid APIs or unattended upgrades; audit licensing first.
7. ADE owns tokens, rules and motion; Figma owns layout and flows; resolve conflicts in Figma.
8. Treat original media from users as private; do not redistribute it.
9. Responsive RTL, keyboard accessible and prefers-reduced-motion modes must be tested.
10. GitHub repo stays private until approved otherwise.
11. For design research, consult docs/inspiration/README.md and registries/inspiration-library.json; treat screen mappings as proposals, not tested app behavior.
12. Preserve original references and rights findings. Inspiration does not grant permission to reproduce proprietary interfaces or assets; verify individual licenses before reuse, including the four documented exceptions.
13. Read [ASCEND Inspiration Analysis Library](docs/inspiration-analysis/README.md) for screen-specific evidence and original proposals. Distinguish public documentary evidence from tested runtime; respect all application/design-source rights, including no AI ingestion of restricted third-party galleries or copied assets. Select only justified, verified, free dependencies; preserve the current app and obtain separate implementation/release approval.
14. Check [the access ledger](docs/inspiration-analysis/ACCESS_LEDGER.md) and `analysis_followup_2026_12_26.records` by reference ID. Keep earlier evidence intact. Record transport, visible content, bounded interactions and rights separately. Label observation, publisher documentation, proposal and unknowns explicitly.
15. Trace each screen decision to [the screen matrix](docs/inspiration-analysis/SCREEN_BY_SCREEN_ANALYSIS.md) and its acceptance case. Treat review intervals as configurable proposals. Recheck the current ADE, Figma, application baseline and package licenses before implementation. Never infer permission to ingest, train on or redistribute third-party work from public access or a platform listing.

16. Before proposing an ASCEND colour redesign, consult [the owner colour reference library](docs/OWNER_COLOR_REFERENCE_LIBRARY.md) and `design-tokens/owner-color-references-2026-12-26.json`. Treat all 32 additions as reference-only candidates, not runtime themes. Ask/select the owner-designated identity within a separate authorized app redesign; never apply or publish these palettes automatically. Preserve existing six reference systems and original HEX values.

17. Read [docs/CURRENT_STATE.md](docs/CURRENT_STATE.md) and [docs/DECISIONS.md](docs/DECISIONS.md) before anything else here, and check their facts yourself. They win over MASTER_BUILD_PLAN.md.
18. Look a problem up in [docs/ERROR_LEDGER.md](docs/ERROR_LEDGER.md) before repairing it. Do not repair on an older version what 0.4.0 already repaired.
19. End work with SUBMITTED and its evidence, as in [docs/ACCEPTANCE_PROTOCOL.md](docs/ACCEPTANCE_PROTOCOL.md). Only the owner writes ACCEPTED.
