# Memory Agent

`memory_coach` · ascend.agents.roster.MemoryCoach

Chooses when each idea should come back.

## Responsibilities
- Climb the learner's ladder
- Shorten or stretch it to fit measured retention
- Finish reviews before an exam

## Inputs
| Field | Type | Required |
|---|---|---|
| `stage` | integer | yes |
| `interval_days` | number | yes |
| `lapses` | integer | yes |
| `last_reviewed_at` | string or null | yes |
| `grade` | integer | yes |
| `now` | string | yes |
| `ladder` | list of integer | yes |
| `factor` | number | no |
| `exam_on` | string or null | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `stage` | integer | yes |
| `interval_days` | number | yes |
| `lapses` | integer | yes |
| `due_at` | string | yes |

## Authorized tools
spaced repetition schedule

## Model requirements
none

## Failure handling
Keeps the default ladder until there are 20 reviews to learn from.

## Evaluation criteria
tests/unit/test_scheduler.py, tests/api/test_memory.py

## Communication contracts
Exchanges typed data with: study_planner, personaliser. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
