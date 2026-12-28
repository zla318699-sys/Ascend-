# 6. Arabic text is rebuilt from geometry

**Status:** accepted, 2026-12-23

**Context.** Common PDF libraries return Arabic words in the wrong order or letters in their drawn shapes. A study app that quotes a page must quote it correctly.

**Decision.** Characters are read with their positions (pypdfium2, Apache-2.0/BSD), joined into words by gaps, words into lines by height, and each line is ordered right to left with Latin runs and numbers kept in their own direction. Presentation forms are folded back to plain letters. A page with no text is read by Tesseract 5 with the Arabic and English models, on this computer, one page at a time, and only while enough memory is free.

Every page keeps how it was read: `text`, `ocr`, or `unreadable`. The learner sees that note next to anything taken from a recognised page.

**Search** joins three signals: words after Arabic normalisation, similar spelling (`pg_trgm`), and optionally meaning, with a multilingual e5-small model that runs on the CPU (about 130 MB, off by default).

**Columns and tables** (added 2026-12-27). A page is first cut into regions from top to bottom, and inside a region into columns, by the free space between the letters. Where the file mixes two columns of sentences, or has the wrong one first, they are read one after the other, the right one first on an Arabic page. Short cells side by side are a table: a row that the file draws as one line gets a drawn rule between its cells, and nothing is taught from it. Everything else stays in the order of the file, but for lines that the file draws from the bottom up: those are read from the top down.

**Ends of lines** (added 2026-12-27). PDFium does not mark the end of a line when the next one stands higher, and gives lam-alef, one drawing for two letters, the wrong way round. A letter that stands at another height, and not beside the last one, begins a new line, and the two letters are turned back.

**Consequence.** Columns that nearly touch, and tables inside a column, can still come out in the wrong order; see [known issues](../known-issues.md).
