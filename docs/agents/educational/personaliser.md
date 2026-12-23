# Personalization Agent

`personaliser` · ascend.agents.roster.Personaliser

Suggests what to do next and shows the facts behind it.

## Responsibilities
- Rank what needs attention
- Attach evidence to every suggestion
- Respect dismissals and the off switch

## Inputs
| Field | Type | Required |
|---|---|---|
| `me` | any | yes |
| `limit` | integer | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `recommendations` | list of object | yes |

## Authorized tools
mastery, mix-ups, confidence record, exam dates

## Model requirements
none

## Failure handling
With no evidence it suggests only the next lesson.

## Evaluation criteria
tests/api/test_insights.py

## Communication contracts
Exchanges typed data with: diagnostician, study_planner, learner: home. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
