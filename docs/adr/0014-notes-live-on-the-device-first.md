# 14. A note is written on the device, then sent

**Status:** accepted, 2026-12-24

**Context.** Learners write while they study, often on a bad connection, and on more than one device. [Decision 9](0009-offline-keeps-only-what-is-safe.md) keeps only what is safe on a device. Notes are the learner's own words, so losing one is worse than keeping one.

**Decision.** TipTap for writing, Dexie for the device, and a plain rule for meeting again.

- Every change is stored on the device within half a second, and the page says so in words: being kept, kept here, sent, or refused. "Sent" is shown only after the server's answer.
- A note has a revision. The device says which one it started from. If another device was faster, neither text is thrown away: the learner's own words become a note of their own, marked as a copy, and the open page moves to it.
- The server accepts a named list of parts and marks (headings, lists, tasks, tables, code, links that can only be opened) and drops nothing silently: what is not on the list is refused with a reason. One file written by the editor is read by the tests of both sides, so they cannot drift apart.
- Signing out asks first when something was not sent, and empties the device.

**Not chosen.** A shared document that merges letter by letter (CRDT): it needs a third store and a protocol, and one learner's notes rarely meet. Plain text: reports need headings and tables.

**Consequences.** `/notes` works the same with and without a connection. The way back from the database's fourth version keeps every note's words and loses its structure, because the plain text is stored beside it.
