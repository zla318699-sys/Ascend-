# 7. The learning cycle is a state machine on the server

**Status:** accepted, 2026-12-23

**Context.** The cycle is the product: explain one part, stop, ask without showing the answer, wait, mark, find the reason for a mistake, explain it another way, link it to what came before, and go on only after enough mastery.

**Decision.** `learning/engine.py` is a pure function from a state and an action to the next state, with no database and no clock. The API stores the state. A step that is not allowed is refused with `wrong_step`; there is no address, button or request that skips recall.

- During recall the response has no explanation, no key and no title, because the title is often the answer. A browser test reads the raw response to prove it.
- A right answer marked "I am guessing" asks for one more question before moving on.
- After three failures the part is parked and comes back tomorrow, instead of trapping the learner.
- Mastery per concept is a Beta estimate. An exam answer weighs more than a lesson answer, a guess weighs half, and old answers fade with later ones and with time (half-life 90 days). It is shown with how many answers it rests on.

**Consequence.** The same session continues on another device from the same step. Two devices at once are detected by a version number, and the late one is told.
