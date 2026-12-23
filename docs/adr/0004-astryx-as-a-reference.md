# 4. Astryx is a reference, not a dependency

**Status:** accepted, 2026-12-23

**Context.** The toolkit repository carries Astryx, a React design system, as a pinned submodule (`external/astryx`, commit `451e6df`, MIT). The brief: use it where it helps, do not replace ASCEND's own design system, do not change the stack for it.

**What was measured.** Five components (button, dialog, tabs, select, tooltip) in a production build of this app:

| | JavaScript, gzip | CSS, gzip |
|---|---|---|
| Added by Astryx | +159.5 KB | +51 KB |

For comparison, all of ASCEND's styles together are 16.5 KB.

**Decision.** Do not ship it. Its styling system would sit beside Tailwind 4 and ADE's tokens, two sources for the same colours, and three times ASCEND's whole stylesheet. Its written rules for right-to-left layouts are good and were used as a checklist: logical properties only, arrows mirrored and media controls not, numbers and Latin names isolated.

**Consequence.** Native `<dialog>`, radio groups, `<details>` and `<select>` carry the behaviour, and each page is checked with axe instead of relying on a library's promise.
