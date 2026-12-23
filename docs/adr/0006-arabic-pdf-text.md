# 6. Arabic text is rebuilt from geometry

**Status:** accepted, 2026-12-23

**Context.** Common PDF libraries return Arabic words in the wrong order or letters in their drawn shapes. A study app that quotes a page must quote it correctly.

**Decision.** Characters are read with their positions (pypdfium2, Apache-2.0/BSD), joined into words by gaps, words into lines by height, and each line is ordered right to left with Latin runs and numbers kept in their own direction. Presentation forms are folded back to plain letters. A page with no text is read by Tesseract 5 with the Arabic and English models, on this computer, one page at a time, and only while enough memory is free.

Every page keeps how it was read: `text`, `ocr`, or `unreadable`. The learner sees that note next to anything taken from a recognised page.

**Search** joins three signals: words after Arabic normalisation, similar spelling (`pg_trgm`), and optionally meaning, with a multilingual e5-small model that runs on the CPU (about 130 MB, off by default).

**Consequence.** Columns and complex tables can still come out in the wrong order; see [known issues](../known-issues.md).
