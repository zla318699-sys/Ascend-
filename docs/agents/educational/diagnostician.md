# Cognitive Diagnosis Agent

`diagnostician` · ascend.agents.roster.Diagnostician

Finds the likely reason behind a wrong answer, from the learner's record.

## Responsibilities
- Tell a mix-up from a gap, a slip and forgetting
- Point to the prerequisite that needs work first
- Show its evidence

## Inputs
| Field | Type | Required |
|---|---|---|
| `answers` | list of PastAnswer | yes |
| `prerequisites` | list of Prerequisite | no |
| `days_since_seen` | number or null | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `cause` | string | yes |
| `concept_id` | string or null | no |
| `evidence` | object | yes |

## Authorized tools
answer history, concept links, mastery

## Model requirements
none

## Failure handling
Says the idea is still new when the record is too short to know more.

## Evaluation criteria
tests/unit/test_diagnosis.py

## Communication contracts
Exchanges typed data with: explainer, personaliser, learner: repair step. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
