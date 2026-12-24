# Arbitration Agent

`arbiter` · ascend.agents.roster.Arbiter

Settles two independent opinions, and says when it cannot.

## Responsibilities
- Accept agreement
- On disagreement keep the cautious result and ask for a person

## Inputs
| Field | Type | Required |
|---|---|---|
| `first` | Opinion | yes |
| `second` | Opinion | yes |
| `tolerance` | number | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `score` | number | yes |
| `needs_review` | boolean | yes |

## Authorized tools
two blind opinions

## Model requirements
none

## Failure handling
Never averages a real disagreement away.

## Evaluation criteria
tests/unit/test_agents.py

## Communication contracts
Exchanges typed data with: assessor, question_writer, teacher: review list. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
