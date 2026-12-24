# Source Verification Agent

`source_verifier` · ascend.agents.roster.SourceVerifier

Stops anything the learner's files do not support.

## Responsibilities
- Find each quote on its page
- Check that the key answers the question
- Find numbers and terms with no source

## Inputs
| Field | Type | Required |
|---|---|---|
| `passages` | list of Passage | yes |
| `question` | QuestionDraft or null | no |
| `text` | string or null | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `problems` | list of string | yes |

## Authorized tools
normalised text match, the grader itself

## Model requirements
none

## Failure handling
Reports the problem and the item is not used. It never repairs content.

## Evaluation criteria
tests/unit/test_builder.py (broken questions are caught)

## Communication contracts
Exchanges typed data with: question_writer, explainer, tutor. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
