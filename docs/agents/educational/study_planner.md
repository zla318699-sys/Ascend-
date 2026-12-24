# Study Planning Agent

`study_planner` · ascend.agents.roster.StudyPlanner

Fits lessons, reviews and practice into the hours the learner really has.

## Responsibilities
- Put due reviews first
- Work back from exam dates
- Mix subjects
- List what does not fit, with the reason

## Inputs
| Field | Type | Required |
|---|---|---|
| `problem` | Problem | yes |

## Outputs
| Field | Type | Required |
|---|---|---|
| `plan` | Plan | yes |

## Authorized tools
constraint solver

## Model requirements
none

## Failure handling
Leaves a task out and says why instead of overfilling a day.

## Evaluation criteria
tests/unit/test_solver.py, tests/api/test_planner.py

## Communication contracts
Exchanges typed data with: memory_coach, curriculum_analyzer, learner: plan. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
