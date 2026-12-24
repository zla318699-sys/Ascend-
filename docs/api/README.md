# The API

144 operations in 14 modules, described in [openapi.json](openapi.json). The file is written by the code (`uv run python export_openapi.py`), and CI fails when the two differ. The web app's types are generated from it.

While ASCEND runs in development, the same description can be tried at `http://localhost:8000/api/docs`.

## Signing in

`POST /api/v1/auth/login` with `email` and `password` sets a session cookie that scripts cannot read. The answer, and `GET /api/v1/auth/me`, carry `csrf_token`. Send it back in the `X-CSRF-Token` header with every request that changes something. A browser must also send an `Origin` that the server knows.

```bash
curl -s -c jar -H 'Origin: http://localhost:8000' -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"..."}' http://localhost:8000/api/v1/auth/login
```

## Refusals

Every refusal is a problem document (RFC 9457, `application/problem+json`). `code` is stable, and the web app has words in Arabic and English for every one in [error-codes.json](error-codes.json); a test checks that none is missing.

```json
{ "code": "wrong_step", "title": "This step is not available now", "status": 409, "extra": { "step": "recall" } }
```

`fields` names what was wrong in a form, without repeating what was typed. `extra` carries a detail the screen needs, such as `retry_after`.

| Status | Meaning |
|---|---|
| 401 | Not signed in, or the session ended |
| 403 | Signed in and not allowed, or the CSRF token or origin is wrong |
| 404 | Not there, or it belongs to someone else. The two are not told apart |
| 409 | The state has moved on, for example a step already answered on another device |
| 422 | Something in the request is missing or impossible |
| 429 | Too many tries. `Retry-After` says how long to wait |

## Rules worth knowing

- **Answers stay on the server.** A question never carries its key before an attempt.
- **A session step can be repeated safely.** `POST /study-sessions/{id}/actions` sends a `client_id` made on the device, so a retry is counted once, and the `version` of the screen it was made on, so an old screen cannot answer a new question.
- **Reviews can arrive twice.** Each has its own `client_id`; sending the offline queue again changes nothing.
- **A note knows what it was written on.** `PUT /notes/{id}` carries `base_rev`, the revision the device started from. If another device was faster the answer is 409 `note_changed` with the newer revision, and nothing is overwritten. The same change sent twice is counted once. `GET /notes/changes?since=` tells what is new and what is gone.
- **The first page of a file** is at `/documents/{id}/cover` once `has_cover` is true: a small WebP, never kept on the device.
- **Exams run on the server's clock.** Answers after the deadline are refused, and an exam left open is closed and marked.

## Hooks

`/api/v1/automation/hooks/*` is for n8n and is closed until it is connected. Each call carries `X-Ascend-Signature: t=<seconds>,v1=<HMAC-SHA256 of "t.body">`, which is refused after five minutes, and an `Idempotency-Key`, so the same call sent twice acts once. See the [guide](../guides/automation.ar.md) and [automation/n8n](../../automation/n8n/README.md).
