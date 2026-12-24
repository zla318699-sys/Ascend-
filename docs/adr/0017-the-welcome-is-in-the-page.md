# 17. The welcome is in the page itself

**Status:** accepted, 2026-12-24. Extends [decision 11](0011-a-small-first-visit.md).

**Context.** The new look brought a picture, a shadow of leaves and more letters. Measured again on the slow phone of the [performance report](../reports/performance.md), the largest paint of a first visit had grown from 2.41 to 3.6 seconds, above the limit of 2.5. The app's code has to arrive and run before it draws anything.

**Decision.**

- The page that every address answers with holds the welcome as plain HTML: the wall, the table, the plant, the greeting. `src/boot.js` shows it to a visitor who is not known, in Arabic and in the base style only. The app's own sign-in page takes its place.
- Both take their classes and words from the same two files (`features/auth/frame.ts`, `i18n/ar.ts`), and a test holds the app back, measures the welcome, lets the app in and measures again: nothing may move by a pixel.
- Pictures became AVIF, a quarter to a third of their weight. On a phone the first one is the small file.
- The library that moves things is fetched after the page is complete. The drawings of a lesson and its end are fetched after its words.
- The size budget is counted in gzip, as the directive writes it. It was counted in Brotli before, which flatters.

**Consequences.** The largest paint is at 2.0 seconds and the greeting at 1.8, where both were at 2.5 and later. The form can be used at 2.7 seconds, as the last thing: the page shows its place until then.

**Not chosen.** Drawing every page on the server, for the reasons in decision 11.
