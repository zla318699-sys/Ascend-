# PDF Processing Agent

`pdf_processor` · ascend.agents.roster.PdfProcessor

Decides whether a file was read well enough to teach from.

## Responsibilities
- Read the text layer, and send pages without one to OCR
- Name pages that could not be read
- Point out weak OCR

## Inputs
| Field | Type | Required |
|---|---|---|
| `pages` | list of PageStat | yes |

## Outputs
| Field | Type | Required |
|---|---|---|
| `status` | string | yes |
| `problem` | string or null | yes |
| `unreadable` | list of integer | yes |
| `ocr_pages` | integer | yes |
| `doubtful` | list of integer | yes |

## Authorized tools
pypdfium2 text geometry, Tesseract OCR (ara+eng), local

## Model requirements
none

## Failure handling
A page that cannot be read is listed and teaches nothing. The rest of the file stays usable.

## Evaluation criteria
tests/unit/test_extract.py, tests/api/test_library.py

## Communication contracts
Exchanges typed data with: knowledge_extractor, learner: document status. Every run adds one row to `agent_runs` with its method, status and checks. The learner's words are not stored there.
