# 12. It can live on a host that sleeps between requests

**Status:** accepted for a trial, 2026-12-24

**Context.** ASCEND was made for one computer that stays on. The owner asked to try it on Supabase and Vercel instead: a link that opens on a phone, with nothing to install, on free plans. Such a host differs in five ways. It freezes the server when no request is open. It ends a request after five minutes. It refuses a request over 4.5 MB. Its disk is lost. And it lends database connections for one transaction at a time.

**Decision.** The same program runs in both places. Nothing in the stack changes: the container holds the same FastAPI app and the same pages, and Supabase is PostgreSQL 17.

- **Work is done inside requests.** When a job is due, the database itself knocks on `POST /system/work`, and the job runs while that request is open. A turn ends in time; a long file is read over several. A job is lent for six minutes, so one whose server was stopped is taken over, and one that never ends is given up and says so.
- **Nothing keeps the server awake.** It is woken for jobs, and four times a day for reminders. The device keeps the app's files and remembers its owner and today, so the app opens while the server is still waking. Vercel is asked to keep a copy of the page for new devices, and does not always have one.
- **Anyone may knock.** The address takes nothing, tells nothing, and brings nothing forward. A secret would have to be kept in the database and would protect nothing.
- **Files are kept in blocks of 4 MB in a private bucket.** They arrive in the same blocks, so a cut on a weak network costs one block. The disk holds copies.
- **The bucket opens for a key of its own.** A rule in the database compares it. Supabase's secret key passes every rule for every table, so the app does not have it.
- **Supabase's public API reaches no table.** Its keys are taken off every table, also those made later.
- **Statements are not prepared behind the pooler.** On a computer they stay prepared: without them the home page took a third longer.
- **Signing up needs a code**, and a server that is on the internet does not start without one.
- **The set-up is one SQL file without a secret in it.** The password and the key are in it as one-way values. The settings for Vercel are a second file, for the owner alone.

**Consequences.** A computer keeps its worker, its disk and its prepared statements. The parts that both share are tested in both ways. Search by meaning, n8n and the backup command stay on the computer.

**What the lab found.** `infra/supabase/lab` runs Supabase's own database, pooler and file store, and freezes the container as Vercel does. Before any change, 56 of 210 server tests failed or stopped there. It also showed what no document said: the file store answers a deletion with a wrong key as if it had been done. So the server does not start with a wrong key, and counts what was deleted.

**What the real services showed.** The first trial on them, the same day, found two faults that the lab could not. A job made at the end of a long request looked like one for later, because the database's `now()` is the start of the transaction: a large file waited for the minute's round. And the server was woken every four minutes to keep it ready, which the lab has no price for. Vercel's own usage page counted all the time it was awake, not only its requests, and the free month would have ended in eight days.

**Not chosen.**

- *Rewriting for Supabase's own sign-in and API.* It would be another app, with its rules in another place.
- *Files as rows in the database.* One service less, but the free database holds 500 MB and the library is larger.
- *Uploading straight from the page to Supabase.* The page would have to be allowed to talk to another address, and the server would learn too late what a file is.
- *A permanent worker on Vercel (daemon), or a server that is kept awake.* Either uses up the free month in about a week.
