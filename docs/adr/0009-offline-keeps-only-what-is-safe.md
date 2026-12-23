# 9. Offline keeps the shell, not the person

**Status:** accepted, 2026-12-23

**Decision.** The service worker stores the app's own files. It never stores a response of `/api`. What a learner needs without a connection (their name and preferences, today's cards, reviews waiting to be sent) is written to IndexedDB under their id and removed when they sign out or another person signs in. No token is stored.

A page that opened offline has no valid CSRF token. The first refused request asks for a new one once and is then repeated, which is safe because a refused token means nothing was done.

**Evidence.** `e2e/gate.spec.ts` lists every cached address and finds no `/api`; `e2e/review.spec.ts` reviews two cards offline and finds them counted once.
