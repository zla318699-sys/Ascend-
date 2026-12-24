# Libraries of version 2

Directive V2.0, sections 7 and 8, names fifteen libraries and asks that each is used only where it really serves. This page says what became of each, with the reason, measured on 2026-12-24.

**How it was measured.** Each candidate was installed in an empty project with its exact version, without `--force` and without `--legacy-peer-deps`. A small file imported what ASCEND would use of it, and nothing else. That file was built with Vite 8.4.5 and compressed. The figures are KB of script after gzip, and after Brotli. `npm audit` was run before and after: no advisory either time. Licences were read from the packages and from their repositories.

**Statuses**, as the directive names them: Discovered, Available, Installed, Imported, Invoked, Tested, Verified, Blocked, Not Applicable. "Verified" stands only where a test that anyone can run again proves the use.

## What was added

| Library | Version | Licence | gzip / Brotli | Where it is used | Status | Proof |
|---|---|---|---|---|---|---|
| [TipTap](https://github.com/ueberdosis/tiptap) | 3.35.3 | MIT, the open packages only | 144.6 / 123.2, fetched when a note is opened | Notes and technical reports | Verified | `e2e/notes.spec.ts`, `features/notes/contract.test.ts` with `tests/unit/test_documents.py` |
| [Dexie](https://github.com/dexie/Dexie.js) | 4.4.7 | Apache 2.0 | 32.0 / 28.6, with notes and search | The shelf on the device: notes and the catalogue | Verified | `features/notes/sync.test.ts`, `e2e/notes.spec.ts` |
| [MiniSearch](https://github.com/lucaong/minisearch) | 7.3.0 | MIT | 6.0 / 5.4, with search | Search on the device, with Arabic spelling made even first | Verified | `features/search/engine.test.ts`, `e2e/search.spec.ts` |
| [Storybook](https://github.com/storybookjs/storybook) with `react-vite` and `addon-a11y` | 11.1.0 | MIT | None: `apps/storybook` has its own lockfile and is not built into the app | 25 stories in nine styles, six rooms, two languages | Verified | `npm run check` in `apps/storybook`, also on GitHub |
| [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB) | 6.2.9 | Apache 2.0 | None: tests only | A database for the tests of notes | Verified | The tests above |
| [workbox-expiration](https://github.com/GoogleChrome/workbox) | 7.4.1 | MIT | In the service worker only | Keeps pictures and models on the device, and drops the oldest | Tested | It came with Workbox already; now it is named |

## What was there and does more now

| Library | Version | Licence | What it does in version 2 | Status |
|---|---|---|---|---|
| Motion | 15.0.3 | MIT | The main engine of movement: what a choice slides on, parts that open, cards that turn, numbers that count, frames that travel | Verified: `e2e/motion.spec.ts` |
| Three.js, React Three Fiber, Drei | 0.188.0, 9.8.2, 10.7.9 | MIT | Five live scenes on one set. From Drei only `OrbitControls` and `AdaptiveDpr` | Tested with software drawing. On a real graphics card: Blocked, there is none here |
| React Flow | 13.1.0 | MIT | The concept map with branches that fold, and the network to wire in the studio | Verified: `e2e/search.spec.ts`, `e2e/studio.spec.ts` |
| Recharts | 3.11.3 | MIT | Minutes, accuracy and the forgetting curve | Verified: `e2e/access.spec.ts` |
| Playwright, Vitest, axe-core | 1.63.0, 5.1.2, 4.14.1 | Apache 2.0, MIT, MPL 2.0 | Tests only | Verified |

## What was looked at and left out

| Library | Version | Licence | gzip / Brotli | Why not | Status |
|---|---|---|---|---|---|
| Apache ECharts | 6.1.0 | Apache 2.0 | 181.1 / 154.4 | The directive allows it only if Recharts is not enough. Every chart here is a line, bars or a range, which Recharts or plain SVG draws, and each has a table beside it. ECharts draws on a canvas, which a screen reader cannot walk | Available, not used |
| Lottie (`lottie-web`, light) | 5.13.0 | MIT | 47.7 / 41.6 | It plays files that a designer exports. There are none, and the movements here answer to data, which a finished film cannot | Available, not used |
| React Spring | 10.1.2 | MIT | 16.9 / 15.3 | The directive asks for proof of need. Motion already has springs, and Three.js scenes here ease their parts in eight lines. Two engines for one job would drift apart | Available, not used |
| Astryx | `451e6df` | MIT | 159.5 of script | Stays a reference in the toolkit ([decision 4](../adr/0004-astryx-as-a-reference.md)) | Discovered |
| GSAP | | Not a free licence in the sense of the brief | | Ruled out by its licence | Not Applicable |

## What it costs the first visit

Of the added libraries, nothing is part of the first visit. Each is fetched when the page that needs it is opened. The first visit did grow, because the pages themselves do more. "Sent" is everything before the first word, style and page included, as the browser gets it; "script" is JavaScript alone in gzip, which is what the directive limits.

| Page | Sent, on `main` | Sent, now | Script, now | Limit |
|---|---|---|---|---|
| Sign-in | 144 KB | 162 KB | 162 KB | 180 |
| Today | 148 KB | 174 KB | 175 KB | 180 |
| A lesson | 159 KB | 176 KB | 178 KB | 180 |

`main` is commit `55a9ddf`, built on this computer. The limit is the directive's own, in gzip, and `npm run budget` holds it on every pull request. A lesson was at 198 KB when it was first counted that way, so its drawings and its end are fetched after its words. 5 KB are left on Today and 2 in a lesson: the next thing on those pages has to be fetched later, or take something out first.

## Looking after them

- Exact versions and their checksums are in `apps/web/package-lock.json` and `apps/storybook/package-lock.json`.
- `npm audit` runs on GitHub for every pull request.
- No package needed a flag that hides a conflict.
- Blender 5.3.1 (GPL), as a Python library, made the pictures and the models. It is no dependency of the app ([art](../../art/README.md)).
