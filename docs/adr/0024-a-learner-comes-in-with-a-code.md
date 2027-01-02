# 24. A learner comes in with a code, on one phone

**Status:** accepted by the owner. The code itself on 29 December 2026, and on 31 December the four screens and the five changes to the tables, from pictures. It is built here and nowhere else: no live database has it.

**Context.** ASCEND will be an Android application for the learners of one institute, given out by one person. An email and a password are one more thing to forget, and a shared code for everybody (`signup_code`) says nothing about who came in. The owner decided: a learner comes in with a code alone; the code belongs to one learner and brings everything back on another phone; it works on one phone, and the owner allows another one.

**Decision.**

- **The code is twelve letters and digits in three groups**, without those that look alike, made by the server. It is shown once. The database holds an HMAC of it with the server's secret, so neither a copy of the database nor a look into it gives a code away. A new `ASCEND_SECRET_KEY` therefore makes every code useless; phones that are in stay in.
- **An account may have no email and no password**: both, or neither. Teachers, institutes and every account that is there keep theirs.
- **A phone is known by a token in a cookie of its own.** The first phone that types a code is the allowed one. Another phone with the right code waits, and is shown nothing of the account. When the owner allows it, the old phone is signed out and becomes another phone. The database itself holds the rule of one allowed phone and one that waits.
- **Somebody who is in stays in** on that phone, for as long as a browser keeps a cookie (400 days). Signing out keeps the phone allowed, and the code opens it again without asking anyone.
- **One answer for a code that is wrong, stopped or closed.** Thirty wrong tries from one address in a quarter of an hour stop that address, and three hundred from everywhere stop every phone that is not known yet, and the owner is told. Thirty, because a whole class may stand behind one address on the first day.
- **A code that nobody opened closes after seven days.** Stopping one signs the learner out. A new code goes to the same learner, and what they did stays.
- **The page of learners belongs to whoever runs the app.** That is a mark on the account (`users.app_owner`), set by `python -m ascend.ops.owner` on the server. No request sets it and no page offers it. The name that the owner writes for a learner is on that page alone: the learner does not see it, and a notice never says it.
- **Where others type a password** (taking their data, deleting the account), a learner types the code. There is no password to change and nothing to recover.

**Not decided.** What happens past fifty learners (`ASCEND_STUDENT_LIMIT`), and whether the application asks the server with this cookie or in another way: that comes with the Android step, where the pages do not come from the server's address.

**Consequences.** Removing the app and putting it back makes the phone a new one, because the token goes with it. The owner's page says so when the new phone calls itself what the old one did. Two learners can share a phone: the phone keeps one token, and each learner has a row. Migration 0008 only adds. On the way back an account without an email gets an address that nobody can write to, so that no learner is lost.
