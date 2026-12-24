# AGENTS.md — ASCEND STUDY

For people and coding agents who change this repository. Read [README](README.md) and [known issues](docs/known-issues.md) first.

## Before you change anything

1. Look at what is there. Do not delete or replace earlier work without the owner's consent.
2. Write the test first and see it fail for the reason you expect. Then the smallest change that makes it pass.
3. Do not change the stack. A new dependency needs a free licence, a reason, and a line in the changelog.
4. Nothing paid, nothing that asks for a card, no unattended upgrade.

## Rules that a test or a scanner enforces

| Rule | Where it is checked |
|---|---|
| Every table has a row-level policy or is named as an exception | `test_every_table_has_a_policy_or_is_named_here` |
| No answer key leaves the server before the learner has tried | `keys_in(...)` in `tests/api` |
| Every error code has words in Arabic and English | `src/i18n/*.test.ts` against `docs/api/error-codes.json` |
| Everything a request can carry has a limit | `test_nothing_in_a_request_is_without_a_limit` |
| The published API matches the code | CI: `export_openapi.py` and `git diff` |
| Migrations match the models | CI: `alembic check` |
| Tokens are generated, and every pair is readable in all twelve looks | `packages/ade` tests |
| Every page passes axe, and contrast passes in twelve looks | `e2e/access.spec.ts` |
| The first visit stays small | `npm run budget` |
| No secret, no known vulnerable dependency, no risky pattern | CI job `security` |
| It also runs behind Supabase's pooler, with files in a bucket and a server that is frozen between requests | Workflow `cloud`: `infra/supabase/lab/test.sh` and `serve.sh` |
| Supabase's own keys reach no table, and the bucket opens for one key | `tests/api/test_supabase.py` |

## Rules that need judgement

- **Words.** Arabic first, in the light Egyptian tone of `src/i18n/ar.ts`. Say what happened and what to do next. Never blame the learner. English terms stay in `<bdi>`.
- **Direction.** Use logical properties (`ms-`, `pe-`, `start`, `end`). Diagrams of machines keep their own direction.
- **Colour.** Only ADE tokens. A colour never carries meaning alone.
- **Motion.** 110 to 240 ms for the interface, longer only to teach. Everything must also work when it is still.
- **Honesty.** Show a range, not a false exact number. Say when something is a guess, when a page was read badly, and when the answer is not in the files.
- **Models.** Rules first. A model's text is used only after the source verifier has accepted it (`ascend/agents/roster.py`), and only from a free service the owner has named. Models may complete a mark when two agree, and never create one. A page is named only when it holds the answer.
- **Private data.** No real learner in a test. No uploaded file, key or backup in Git.

## Modules

One folder for each module in `apps/api/ascend`. A module may read another's models, and reacts to it through events in `core/events.py`. The interface mirrors it: one folder in `apps/web/src/features`.

Long or heavy work is a job in `core/jobs.py`: it must be safe to run twice.

"Today" is the learner's day. Use `local_now` and `day_bounds` in `core/clock.py`, not the date of the server. A review, a plan and a reminder belong to a day, not to an hour.

## Checks

```bash
cd apps/api && uv run ruff check . && uv run mypy ascend && uv run pytest
```

```bash
cd apps/web && npm run check && npm run build && npm run budget && npm run e2e
```

After changing the API: `uv run python export_openapi.py`, then `npm run api:types`. After changing a colour, shape or motion: `node packages/ade/build.mjs`.

## Agents

The agents that teach are described in [docs/agents/educational](docs/agents/educational/README.md); that text is generated from `ascend/agents/roster.py`, so change the code. The agents that help build are in the separate toolkit repository, and stay out of this one.
