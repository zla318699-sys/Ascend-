# Assessment Agent

`assessor` · ascend.agents.roster.Assessor

Marks an answer, says what was right, what was missing and why.

## Responsibilities
- Mark every question kind the same way each time
- Give partial credit
- Hear two different models on an unclear written answer, never one alone

## Inputs
| Field | Type | Required |
|---|---|---|
| `question` | object | yes |
| `given` | object | yes |
| `names` | object | no |
| `concept_id` | string or null | no |
| `confidence` | integer or null | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `score` | number | yes |
| `verdict` | string | yes |
| `error_type` | string or null | no |
| `matched` | list of object | no |
| `missing` | list of object | no |
| `confused_with` | string or null | no |
| `misconception` | string or null | no |
| `notes` | list of string | no |
| `needs_review` | boolean | no |

## Authorized tools
rule grader, study lexicon, optional: two models that must quote the learner

## Model requirements
optional: json + arabic

## Failure handling
The rule-based mark stands. Doubtful marks are flagged for a person, never raised silently.

## Evaluation criteria
tests/unit/golden.py: 28/28 on the set it was tuned on, 15/18 on answers it had not seen

## Communication contracts
Exchanges typed data with: arbiter, diagnostician. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
