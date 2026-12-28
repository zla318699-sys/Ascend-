# 20. A lab is photographed in every state it can be in

**Status:** accepted, 2026-12-27, for the lesson on spanning tree, and tried there first. Extends [decision 15](0015-one-photograph-then-a-live-scene.md).

**Context.** The labs were drawn: boxes, lines and labels. They were right, and they looked poor. The owner chose a room with real light in which the lab *is* the page. A live scene of that quality needs a strong graphics card and time to start, and most learners have neither.

**Decision.**

- The model comes first. `net.ts` finds the root, the way to it and the stopped port with the same function as the simulation in the studio, and `state.ts` holds what the learner did. The photograph, the sentence, the question and the table are read from that one state, so they cannot say different things.
- A small network has few states that look different: which switch is the root, or none, and which cable is cut, or none, or not decided yet. That is 16, by day and by night, for a wide window and for a phone: 64 photographs of 15 to 33 KB. One comes with the lesson, the others while it is being read, and on a lean device only when they are needed.
- The scene also writes down where its cables, ports and switches lie in each photograph (`places.ts`). What moves, what is pressed and what is named lies on those lines as SVG and HTML, where a finger, a keyboard and a screen reader reach it.
- A change waits until the learner has said what they expect.
- While a photograph is on its way, or cannot be fetched, the cables and switches are drawn in the same places.

**Consequences.** Every lab needs a scene of its own, an hour of rendering and its files, so a lab with many states has to be cut into parts or stay drawn. After a change of the scene the photographs and `places.ts` are made again together, as [`art/README.md`](../../art/README.md) says, and a test fails when a state has no photograph. The room of the lab keeps its own colours in every theme.
