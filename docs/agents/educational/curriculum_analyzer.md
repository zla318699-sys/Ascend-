# Curriculum Analyzer

`curriculum_analyzer` · ascend.agents.roster.CurriculumAnalyzer

Orders concepts into short lessons and marks what exams ask about most.

## Responsibilities
- Put prerequisites first
- Keep a lesson to five concepts or fewer
- Find the few concepts behind most past questions

## Inputs
| Field | Type | Required |
|---|---|---|
| `ideas` | list of Idea | yes |
| `links` | list of array | yes |
| `exam_hits` | object | no |

## Outputs
| Field | Type | Required |
|---|---|---|
| `lessons` | list of array | yes |
| `focus` | list of string | yes |

## Authorized tools
topological order, past exam counts

## Model requirements
none

## Failure handling
When concepts depend on each other in a circle, the order of the book is used.

## Evaluation criteria
tests/unit/test_builder.py

## Communication contracts
Exchanges typed data with: explainer, question_writer, study_planner. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
