# 11. The first visit is small and asks early

**Status:** accepted, 2026-12-23

**Context.** The brief asks for a largest paint within 2.5 seconds on a phone. The app is drawn in the browser, so everything the first screen needs has to arrive and run first. The first build sent 1.9 MB, uncompressed, with Three.js and Recharts in it.

**Decision.**

- Only what every screen needs is grouped by hand: React, and one `core` file. Heavy libraries are left to the bundler, which gives each page exactly what it uses. Charts are fetched when they are about to be seen.
- Text files are compressed once, when the app is built, and the server sends the small copy.
- A short script inside the page paints the saved room and asks who is signed in, and what is on today, while the code is still on its way. The page is then drawn once, complete, instead of a waiting screen first. The content policy allows that script by its hash, and no other.
- The Arabic words come with the app. English is a separate file for those who choose it.
- `npm run budget` counts what the first visit downloads. It fails when the count grows past its limit, when a heavy library slips in, and when two files import each other.

**Consequences.** The first visit is 143 KB. Later visits open from the device.

**What went wrong on the way.** Naming the heavy libraries as groups once put React inside the 3D file. Telling the bundler not to follow imports fixed that, and made two files import each other: the concept map then failed to open. The browser tests found it before it was committed, and the last check above exists because of it.

**Not chosen.** Drawing pages on the server: the app is private, must open offline, and would need a second program in memory.
