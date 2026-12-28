# What was measured

On 2026-12-28, on the delivery build of 0.4.0 (commit `8dc08b0`) and on 0.3.1 beside it, over the same made-up data, one after another on a computer that did nothing else: 4 processors, 16 GB, no graphics card, Chrome 159. **It is a laboratory.** No real phone was measured. The tables made of it are in [performance](../../../reports/performance.md).

| File | What it holds | Measured with |
|---|---|---|
| [cold.jsonl](cold.jsonl) | A first visit ever, seven times for each version: first words, largest paint, when the form can be used, when the page is whole, what moved | `how/vitals.mjs <port> cold 7` |
| [warm.jsonl](warm.jsonl), [pages.jsonl](pages.jsonl) | Seventeen pages of somebody who comes back, three times each | `how/vitals.mjs <port> warm 3`, `back 3` |
| [acts.txt](acts.txt) | How long the page takes to answer a hand | `how/acts.mjs` |
| [busy-0.3.1.jsonl](busy-0.3.1.jsonl), [busy-0.4.0.jsonl](busy-0.4.0.jsonl) | How long a slow phone is busy while each page opens. 0.3.1 was read for this earlier the same morning, on the same quiet computer | `how/busy.mjs <port>` |
| [idle.txt](idle.txt), [leak.txt](leak.txt) | Scenes in 3D that nobody touches, and one that is opened and left twelve times | `how/scenes.mjs idle`, `leak 12` |
| [lighthouse-mobile.txt](lighthouse-mobile.txt), [lighthouse-desktop.txt](lighthouse-desktop.txt) | Lighthouse 13.9, the middle of three on a phone, one on a desktop | `how/lighthouse.mjs mobile 3`, `desktop 1` |
| [budget.txt](budget.txt) | Script before the first page | `npm run budget` |
| [year-0.3.1.txt](year-0.3.1.txt), [year-0.4.0.txt](year-0.4.0.txt) | The server with 14,600 answers of one learner in a table of 314,600, and thirty people at once | A database made for it, and thrown away. Taken at commit `617a14f`: the server has not changed since |

`how/late.mjs` opens every page with one answer of the server late at a time and lists what moves. It found what is put right in 0.4.0 at the end, and `e2e/steady.spec.ts` holds it now.

The scripts ask for `ASCEND_EMAIL`, `ASCEND_PASSWORD` and `CHROMIUM`, the path of a browser. The account has to hold what the demo learner held: a subject called Switching with an open lesson.
