# 2. Tenants are kept apart twice

**Status:** accepted, 2026-12-23

**Context.** A teacher, an institute and a person's own space can live in the same database. One forgotten `where` must not show one institute's students to another.

**Decision.**
1. The ORM adds the tenant to every query (`with_loader_criteria`).
2. PostgreSQL adds it again with row level security, from `app.tenant_id` and `app.user_id` set at the start of each transaction.
3. The API connects as `ascend_app`, which owns nothing and cannot bypass the policies. Migrations and backups use `ascend_owner`. In production the API refuses to start with a powerful role.
4. Notes, tutor conversations, notifications and connections are private to the person: the database hides them even from the owner of the same institute.

A missing row and a row that belongs to someone else give the same answer, `404 not_found`.

**Evidence.** `tests/api/test_isolation.py` runs raw SQL as the runtime role with the wrong tenant and gets nothing; `e2e/library.spec.ts` opens another person's address in a browser.

**Consequence.** Every table needs a policy. A test reads the database's own catalogue and fails when a table has none and is not on the short list of exceptions: accounts, sessions, codes and queues, which are read before anyone is known or by the worker for everyone. The test found one table that should have been protected (`webhook_receipts`, whose stored answers can hold a plan), and migration 0002 fixed it.
