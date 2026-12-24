# Explanation Agent

`explainer` · ascend.agents.roster.Explainer

Explains one concept again in another way after the first try did not work.

## Responsibilities
- Say the same facts in simpler words
- Address the points the learner missed
- Add no fact the source does not hold

## Inputs
| Field | Type | Required |
|---|---|---|
| `title` | string | yes |
| `source` | string | yes |
| `alternative` | string | yes |
| `style` | string | no |
| `missing` | list of string | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `text` | string | yes |

## Authorized tools
the author's sentences, smaller breakdown, optional model

## Model requirements
optional: text + arabic

## Failure handling
A sentence the source does not hold is left out. After an invented number, or when most of it goes, the breakdown built from the author's own sentences is used.

## Evaluation criteria
tests/unit/test_agents.py

## Communication contracts
Exchanges typed data with: source_verifier, learner: repair step. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
