# n8n workflows

Optional. ASCEND is complete without them. Arabic setup guide: [`docs/guides/automation.ar.md`](../../docs/guides/automation.ar.md).

| File | Starts from | Asks ASCEND for | Ends with |
|---|---|---|---|
| `01-intake.json` | an n8n form, or a Google Drive folder (disabled until an account is connected) | `POST /automation/hooks/intake` | the document's id |
| `02-plan.json` | every morning at 7, and `document-ready` from ASCEND | `POST /automation/hooks/plan` | the day's plan in Arabic words |
| `03-diagnosis.json` | `lesson-completed` and `exam-submitted` from ASCEND | `POST /automation/hooks/diagnosis` | what needs attention, in Arabic words |

**Both directions are signed.** `X-Ascend-Signature: t=<seconds>,v1=<hex HMAC-SHA256 of "<t>.<body>">` with one shared secret, kept in an n8n *Crypto* credential and in ASCEND's `.env`. A message older than five minutes is refused.

**Repeating is safe.** Each run sends one `Idempotency-Key`. A retry repeats the key, and ASCEND answers with the first result.

**When something fails.** The call is tried four times, five seconds apart. Then the error output describes the problem, passes through *Send the problem on* (connect your own channel there) and marks the run as failed, so n8n keeps it. Successful runs are not stored in n8n, because they contain study data.

**When n8n is down.** ASCEND keeps its events in `outbox_events`, written in the same transaction as the change, and tries six times with growing pauses.

Checked with n8n 2.50.19: imported, published (which validates every node), and run against a real ASCEND. The record is in [`docs/reports/testing.md`](../../docs/reports/testing.md).

n8n is distributed under its own Sustainable Use License: free for a person's or a company's own use, not for offering n8n itself as a service.
