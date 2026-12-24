# 16. A simulation is a small model, and one player shows them all

**Status:** accepted, 2026-12-24

**Context.** Seven subjects need things to try by hand, and each could become an animation of its own that cannot be paused, repeated or tested.

**Decision.** A simulation is a pure function: what was chosen goes in, a list of states comes out, each with a sentence that says what happened. Tests read those lists without a browser. One player walks through any of them: play, pause, one step, back, again, three speeds, "guess first" before a step is shown, all steps as a list, and a remark that opens as a note.

- 22 simulations in seven fields. Each says that it shows a generally known rule by ASCEND and not the learner's file. None is marked.
- A small interpreter runs a subset of Visual Basic, and another a subset of SQL, inside the page. Nothing is sent anywhere, and nothing is run by `eval`: the content policy would refuse it.
- A lesson, the concept map and the studio reach the same simulation through one list that knows which ideas it shows.
- With movement off, the player shows each state at once. Nothing plays by itself, and a player outside the window stops.

**Consequences.** A new simulation is a function, its tests, and a drawing. What a simulation says can be checked by a teacher in the list of steps.
