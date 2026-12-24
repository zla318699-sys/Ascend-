# 18. Letters for reading, and letters for use

**Status:** accepted, 2026-12-24. The owner asked for a search of the font libraries, and for the Arabic and English letters that suit the identity.

**Context.** Titles were set in El Messiri and everything else in Vazirmatn. Seen on the pages themselves: the Latin of El Messiri is far thinner than its Arabic, so a title with a term in it ("منع الحلقات: STP") changed its weight halfway. The Latin inside Vazirmatn is Roboto, the letters of a thousand other apps, in which I, l and 1 look alike. The material here is half made of such signs: `10.0.10.1`, `Dim l`, `1:N`, MAC addresses. And a lesson was set in the letters of its buttons. The worst was seen last, with both versions side by side: El Messiri rounds ٧ and ٨ until they read as a zero, and every number that matters was set in it ([evidence](../evidence/v3/README.md#letters)).

**How it was searched.** Every Arabic family in the Fontsource and Google Fonts libraries that may be shipped with an app: 63, all under the SIL Open Font License 1.1, set in the same words of ASCEND, then the ten nearest in full sheets, then sixteen pairs on the real screens (Today, a lesson, files, settings) in both languages. What was asked of them: one weight in both scripts; Arabic with the pen in it, without the stiffness of a poster; marks and both kinds of digits; signs that cannot be mistaken; and no more bytes than before.

**Decision.**

- **Titles, the great word and everything that is read through: [Alyamama](https://github.com/Mestaratype/AlYamama)**, by Mestaratype. One hand drew both scripts, with a broad pen: the Arabic has the weight of a printed book, the Latin stands beside it as if it had always been there. 700 for titles, 500 for lessons, answers and the back of a card, 900 for the three loud styles.
- **The interface: Vazirmatn for Arabic, as before, and [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/) for Latin.** It was drawn for people with low vision, so that no sign can be taken for another. Its zero is slashed, in prose as well; in this material that is a gain. Code is set in its Mono.
- Vazirmatn brings its Arabic files only. The browser takes each letter from the family that has it.
- A lesson has its own step in the scale, `reading`: 19 to 21 px with a line height of 1.9, because Alyamama is smaller in its box.
- ADE names the families and the weights. `packages/ade/type.test.mjs` fails when a style asks for a weight that the app does not bring, when a file is brought that nobody reads, and when a licence is not the OFL.

**Consequences.** The first visit fetches the same: 100 KB of letters where it was 103. A lesson adds 32 KB once, a loud style 32 KB, a page with code 10 KB. Everything comes from the app's own address. Every letter that the words of the app use has a shape in the new files, except eight signs (arrows, a star, ticks) that were missing before too and are drawn as icons or by the device.

**Not chosen.** IBM Plex Sans Arabic, which is as clear, for its 44 KB in each weight. Thmanyah and other new Arabic families that are free to use but not to ship. Amiri and Noto Naskh for titles: a book again, but without a Latin of their own weight. Variable files: 57 KB where the first page needs 33.
