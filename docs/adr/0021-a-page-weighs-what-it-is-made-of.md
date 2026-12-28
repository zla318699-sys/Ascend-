# 21. A page weighs what it is made of

**Status:** accepted, 2026-12-28. Extends [decision 11](0011-a-small-first-visit.md).

**Context.** The directive allows a page 180 KB of script in gzip. On 0.4.0 Today weighed 177 and a lesson 178, so nothing more could be added to either. Two pages were over it, and the check did not say so because it did not count them: the review with 191, and a lesson in its lab with 192. The owner asked for Today and a lesson under 165, without anything that a page needs at once coming late.

**Decision.**

- **Every file brings the words that it says.** `src/i18n/ar.ts` stays the one list of Arabic words. In a build (`ownWords` in `vite.config.ts`) each file gets its own words out of it, and the list itself is left out. The words come in the same file as the code that says them, so no page waits for them. While developing, and in tests, the list is whole.
- **Files are cut by who needs them.** One file holds what every page needs. What surrounds a page is another, what a page for one piece of work is made of is a third, and the names, moods and previews of the rooms go to the pages where a look is chosen. An address, a drawing or a label that two pages share lies by itself, or it pulls the whole of one page into the other.
- **The motion library comes with the pages where something folds.** The mark behind the chosen one of several things is moved by the browser. What opens by its own height, what takes the place of another, and the simulations bring the library along.
- **What nobody waits for comes after the page:** the notice of a new version.
- **What a page needs at once is asked for by the page itself**, before the app has come: for Today as before, for the way in both of its files, and for a lesson its answer, its files and the letters it is read in. A lab and its first photograph are asked for together. The build looks these files up by their source (`filesOf`), because two files may have one name.
- **`npm run budget` counts five pages:** signing in and the review up to 180, Today, a lesson, and a lesson with its lab up to 165.

**Consequences.**

| Script in gzip | 0.4.0 | Now |
|---|---|---|
| Signing in, with its form | 160 KB | 137 KB |
| Today | 177 KB | 155 KB |
| A lesson | 178 KB | 151 KB |
| A lesson in its lab | 192 KB when it was put on 0.4.0 | 164 KB |
| Review | 191 KB | 157 KB |

Nothing comes later for it: [measured on a slow phone](../reports/performance.md), a lesson can be read after 3.8 seconds and not after 4.6, and its lines are no longer set twice.

The name of a word has to stand in the code whole, or up to the part that comes from the server. TypeScript asks for that already. A test proves that the words of all files together are the whole list, and another one opens every page by itself and looks for the name of a word instead of the word. English stays one file, fetched by whoever reads English.

**Not chosen.** Another router. It is the largest thing after React itself, 30 KB, but the whole navigation would have to be proved again. Fetching words when they are first said: a page would show nothing, or names, for that moment.
