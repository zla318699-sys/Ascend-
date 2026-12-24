# 13. A style says what things are made of, a room says their colours

**Status:** accepted, 2026-12-24

**Context.** The second directive asks for eight visual directions (glass, spatial, liquid glass, bento, clay, maximal, brutal, realism) beside the base, Botanical Luxury, shown on the same screen with the same functions. There were already six rooms, each by day and by night. Eight sets of screens would be eight apps to keep, and a style mixed with a palette would give 48 themes.

**Decision.** Four things are chosen apart, each an attribute on any element: `data-theme` (the room's colours), `data-mode` (day or night), `data-hour` (where the sun stands) and `data-style` (material, edges, shadow, spacing, type weight, and how a page is composed).

- ADE owns all four. `packages/ade/styles.mjs` holds the materials, `apps/web/src/styles/compositions.css` moves and joins the shared parts. No page knows which style it is in.
- The base is part of the first visit. The other eight are two files, 9 KB together, fetched when one of them is chosen or shown.
- ADE computes text contrast for nine styles, six rooms, day and night, on each material as it is really composited, and refuses to build below the limit.
- The Style Lab (`/lab`) shows nine real home pages in nine styles with sample data that is called a sample. Settings shows the learner's own page in a look before it is used.

**Consequences.** One set of pages, one set of tests. A style cannot do what its material alone does not allow: it may not hide a part or add one.

**What went wrong on the way.** A value made from another variable is worked out where it is written, not where it is used. So a raised button on a coloured tile kept the fill of the room and took the ink of the tile: white on white in three styles. axe leaves words on gradients to a person, so no test had seen it. `access.spec.ts` now measures them itself, in every style by day and by night.

**What went wrong later.** Three things showed only when the nine pictures lay side by side, and each has a test now:

- In maximal, brutal and realism the great word is drawn strongly, and it ran through the title. It keeps to the object's half, or the words start below it.
- In the Style Lab the reader's own style reached into the looks that were compared, because a rule for `[data-style]` also meets what stands deeper inside it. Each style now ends where another begins (`@scope`), and the strength of light and shadow is said by the element that says day or night. Firefox before 146 does not know `@scope`: it shows the materials without the compositions.
- In maximal, words stood on the pattern of the page. They have a plain ground now, and the pattern keeps to the object's side.
