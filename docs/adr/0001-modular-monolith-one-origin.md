# 1. One process, one origin

**Status:** accepted, 2026-12-23

**Context.** The target is an ordinary Windows computer with about 7 GB of memory, used by a learner who is not an administrator. The product still needs an API, a web app that installs like an app, background reading of files, and data kept apart between institutes.

**Decision.** FastAPI serves the API and the built React app from the same address. Reading files, reminders and deliveries run in one worker thread inside that process and take their work from a table (`jobs`). Modules talk through typed domain events in the same transaction (`core/events.py`), never by importing each other's internals.

**Consequences.** No CORS, no cookie shared between sites, one thing to start and one log. A crash cannot lose an event, because the event and its effect are written together. Moving a module to its own service later means replacing in-process events with an outbox, which already exists for n8n.

An institute may start the API in several processes (`ASCEND_WORKERS`). Only one of them does background work: the one that holds a lock in PostgreSQL. When that process ends, the database frees the lock and another takes over, so nothing is done twice and nothing stops.

**Not chosen.** Redis or a message broker: another program in memory for a load of one learner to a few classes. Server-side rendering: the app is private and must open offline.
