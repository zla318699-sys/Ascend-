# Knowledge Extraction Agent

`knowledge_extractor` · ascend.agents.roster.KnowledgeExtractor

Finds the concepts a file defines and how they depend on each other.

## Responsibilities
- Find definitions, other names, prerequisites and contrasts
- Keep the defining sentence word for word with its page

## Inputs
| Field | Type | Required |
|---|---|---|
| `passages` | list of Passage | yes |

## Outputs
| Field | Type | Required |
|---|---|---|
| `concepts` | list of ConceptDraft | yes |
| `links` | list of array | yes |

## Authorized tools
definition patterns, Arabic stemmer, optional model for passages without a clear definition

## Model requirements
optional: json + arabic

## Failure handling
Without a model only defined concepts are found. A concept whose quote is not in the passage is dropped.

## Evaluation criteria
tests/unit/test_knowledge.py, tests/unit/test_agents.py

## Communication contracts
Exchanges typed data with: curriculum_analyzer, source_verifier. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
