# Security

What protects the people who use ASCEND, how each part is proven, and what was scanned. Checked on 2026-12-24, on version 2. Findings that were accepted are at the end.

## Who could want what

| Threat | What stands in the way | Proof |
|---|---|---|
| Someone in another institute reads a row | The app filters by institute, and PostgreSQL's row-level policies refuse it again for the app's own role, which owns nothing | `test_isolation.py`: raw SQL as that role, writes into another institute, a pooled connection that changes hands |
| Someone who is not signed in, or a pupil, uses an address meant for others | Each address names the permission it needs, and the role comes from the membership in the database, never from the request. A guest reaches signing in, the signed hooks and the knock for background work only; a pupil is refused 45 addresses, a teacher the six that run the institute | `test_access.py` asks all 138 addresses as each of them, against lists that are written out |
| A classmate or a teacher reads private notes, chats or the memory palace | A second policy ties such tables to one person. A teacher's report has no field for them | `test_notes_are_hidden_from_everyone_but_their_author`, `test_institute.py` |
| A stolen password file | Argon2id, 46 MB for each guess; recovery codes are stored as keyed digests | `test_passwords_are_stored_as_argon2id` |
| Guessing a password | Five failures close the account for a while, 30 tries in five minutes close the address; a wrong password and an unknown address answer alike | `test_five_failures_block_the_account_even_with_the_right_password`, `test_wrong_password_and_unknown_account_look_identical` |
| A stolen or forgotten session | The cookie is unreadable to scripts, ends after 7 idle days and 30 in all, and is ended on the server; other devices can be signed out | `test_an_idle_session_is_refused`, `test_a_device_can_be_signed_out_from_another` |
| Another site acts in the person's name | `SameSite`, a CSRF token tied to the session, and a check of the origin | `test_a_change_without_the_csrf_value_is_refused`, `test_a_change_from_another_site_is_refused` |
| A script injected into a page | React escapes text; the content policy allows only the app's own files and one inline script by its hash; no `eval`, no other origin | `test_the_page_may_run_its_own_inline_script_and_no_other` |
| SQL written into a form | Every query is built by SQLAlchemy with bound values. Only the backup tool names tables, from the catalogue and quoted | Semgrep, and reading those two places |
| A hostile PDF | The type is read from the content; size and pages are limited; the file is parsed as data, never run; its text is never followed as an instruction | `test_library.py`, `test_extract.py` |
| A secret read from a file name or path | Files are stored under random names, outside the web folder, and sent only after the same check as their row | `test_library.py` |
| Making the server call an address of someone's choice | No request carries an address. The model, Google and n8n come from the owner's settings only | The [API description](../api/openapi.json) has no such field in any request |
| A forged call to an automation hook | HMAC over time and body, five minutes of life, one use for each key | `test_a_bad_or_stale_signature_is_refused`, `test_the_same_key_with_another_body_is_refused` |
| A leaked Google token | Encrypted in the database, read-only scope, revoked at Google when it is let go | `test_the_refresh_token_is_stored_encrypted` |
| Guessing a compressed secret from its size | Answers that carry a token are never compressed | `test_long_answers_are_compressed_except_those_with_a_token` |
| The answer key in the browser's tools | It leaves the server only after an attempt | `keys_in` checks in the study, practice and exam tests, and in the browser tests |
| Someone hides what they did | Invitations, roles, grades, uploads, consents, exports, opened reports and deleted files leave a line in an audit trail. The app's own database role can add to it and cannot change it | `test_the_audit_trail_cannot_be_rewritten_by_the_application` |
| A request with something else inside it | Every request is checked against a typed description. A wrong type or a text longer than its column is refused, a field nobody asked for is dropped, and what was typed is not repeated in the refusal | `test_nothing_in_a_request_is_without_a_limit`, `test_a_field_nobody_asked_for_changes_nothing`, `test_validation_errors_never_echo_the_password` |
| An answer meant to break the marking | One odd answer cannot stop an exam from being marked | `test_nothing_a_learner_can_send_breaks_the_marking` |
| A person wants their data, or wants it gone | A full export behind the password, and a deletion that leaves no row and no file | `test_privacy.py` |
| A lost or damaged backup | A drill restores and compares every row and file; a changed file is refused before anything is written | `test_backup.py` |

### New with version 2

| Threat | What stands in the way | Proof |
|---|---|---|
| A note carries something that acts by itself | The server takes a named list of parts and marks, each with its own limits, and refuses the rest with a reason. A link can only be `https`, `http`, `mailto` or a page of the app. The plain text is read from the structure by the server, never taken from the browser | `unit/test_documents`, and one file that both sides read: `written-note.json` |
| Someone else reads notes on a shared device | The device's shelf has one database for each person. Signing out empties it, and asks first when something was not sent | `gate.spec.ts`, `notes.spec.ts` |
| A program or a query typed into a simulation does harm | Both languages are read by small interpreters inside the page. A program without an end is stopped after 400 steps, and a query sees three small tables and nothing else. Nothing is run by `eval`, which the content policy forbids, and nothing is sent | `vb.test.ts`, `sql.test.ts` |
| The solution of an exam's question is one page away, in the notebook of mistakes | While an exam runs, the notebook says what was wrong and keeps the solutions closed | `test_mistakes.py` |
| The first page of someone's file stays on the device as a picture | It passes the same check as the file, is sent with `no-store`, and another institute gets a 404 | `test_a_file_shows_its_first_page_as_a_small_picture` |
| The page itself now holds words before the app runs | It is plain HTML without a script, a style attribute or anything typed by a person. The one script is still allowed by its hash alone | `first.spec.ts` fails on any message of the content policy |

### When it is on the internet

| Threat | What stands in the way | Proof |
|---|---|---|
| Whoever finds the address makes an account | A code of twelve characters, compared in constant time. A server for the internet does not start without one | `test_whoever_has_the_address_alone_cannot_sign_up`, `test_a_public_server_is_never_open_by_an_oversight` |
| Supabase's public or secret key reads the tables behind the app's back | Every table is taken back from both, also those made later | `test_supabase_s_own_keys_reach_no_table`, on Supabase's own database |
| Someone opens the file store | The bucket is private, and opens for a key of its own that only the server has. The database keeps its hash | `test_the_bucket_opens_for_its_own_key_only`, on Supabase's own store |
| A secret in the set-up that is pasted into a web page | The SQL holds the password and the key as one-way values only. The other file is readable by its owner alone and is outside Git | `test_the_sql_holds_no_secret_and_the_settings_are_for_the_owner_alone` |
| Someone calls the address that starts background work | It takes nothing, tells nothing and does only what is due, one turn at a time | `test_a_second_knock_does_not_wait_for_the_first` |
| A visitor claims another address to escape the limits | The host writes the address itself. The limits on requests are kept in the memory of each server; the lock after five wrong passwords is in the database | Two addresses were counted apart in the lab |

## Scans

| Tool | What it looked at | Result |
|---|---|---|
| Gitleaks 8.30 | Every commit | No leak. One made-up password in a test is listed in `.gitleaksignore` by its fingerprint |
| Semgrep, six rule sets | Python, TypeScript, React, OWASP top ten, secrets, GitHub Actions | No finding left. Four lines, two in the backup tool and two in tests, are marked `nosemgrep`: they name tables from the catalogue |
| Bandit 1.9 | The API | Nothing at medium or above |
| pip-audit | 94 Python packages, with the 16 that search by meaning brings | One, accepted below |
| npm audit | The web app's packages | None. `glob` was raised to 15.0.10 to get there |
| Schemathesis 4.36, by hand | 105 addresses, as an institute's owner and as a learner, with their real identifiers: 11,988 odd requests | A run before it found two causes of a server error, an enormous number and an empty character in a text. Both are fixed, and this run found none. 92 addresses accepted at least one request; the other 13 need Google's or n8n's key, the password, or a question whose key is right |

The first five run in CI on every push (job `security`).

## Supply chain

Versions and hashes are locked. A Python release is taken only after a week in public (`exclude-newer`), because most poisoned packages are found within days. GitHub Actions are pinned to a commit, not to a tag.

## Accepted

**CVE-2026-137940, Pillow 13.0.0.** A crash in `ImageMath` with a crafted 32-bit image. ASCEND does not use `ImageMath`, and no fixed release exists. CI names this one and fails on any other.

**`style-src 'unsafe-inline'`.** The charts and the concept map place things with inline styles. A style cannot run code; the script policy has no such exception.

## Not covered

- No outside penetration test was made.
- On this computer ASCEND listens on `127.0.0.1` only. Opening it to a network needs HTTPS in front of it: `ASCEND_ENV=prod` refuses to start without it.
- Files and backups are not encrypted on the disk. Use the encryption of Windows or of the drive.
