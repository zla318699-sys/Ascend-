# 9. Offline keeps the shell, not the person

**Status:** accepted, 2026-12-23

**Decision.** The service worker stores the app's own files. It never stores a response of `/api`. What a learner needs without a connection (their name and preferences, today's page and cards, reviews waiting to be sent) is written to IndexedDB under their id and removed when they sign out or another person signs in. No token is stored.

A page that opened offline has no valid CSRF token. The first refused request asks for a new one once and is then repeated, which is safe because a refused token means nothing was done.

**A slow server** is met in the same way since 2026-12-24. On the internet it may have to wake up first. After half a second without an answer the app opens with what the device remembers, and the answer replaces it. Today's page is remembered for its own day only.

**What waits is not lost** since 2026-12-28. Reviews were sent by the page of the review alone, so whoever closed it before the network was back, and signed out, lost them. Any page sends them now. Signing out sends reviews and notes first, and names those that it cannot send before it clears the device. Answers of an exam that is still open are not named yet ([known issues](../known-issues.md)).

**Evidence.** `e2e/gate.spec.ts` lists every cached address and finds no `/api`, and opens the app while every answer takes six seconds; `e2e/review.spec.ts` reviews two cards offline and finds them counted once.
