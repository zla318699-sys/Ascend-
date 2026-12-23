# Question Generation Agent

`question_writer` · ascend.agents.roster.QuestionWriter

Writes recall questions whose answer is in the learner's own file.

## Responsibilities
- Turn definitions into recall, completion, number and choice questions
- Use neighbouring concepts as wrong options

## Inputs
| Field | Type | Required |
|---|---|---|
| `idea` | Idea | yes |
| `others` | list of Idea | yes |
| `passages` | list of Passage | yes |
| `links` | list of array | yes |
| `document_id` | string | yes |
| `title` | string | yes |
| `extra` | integer | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `questions` | list of Written | yes |

## Authorized tools
sentence templates, source check, optional model, answered blind by a second model

## Model requirements
optional: json + arabic

## Failure handling
A question that fails the source check is never stored. One the second model answers differently waits for a person.

## Evaluation criteria
tests/unit/test_builder.py, tests/unit/test_agents.py

## Communication contracts
Exchanges typed data with: source_verifier, arbiter, assessor. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
