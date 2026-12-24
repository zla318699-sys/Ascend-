# 10. The plant is drawn first and modelled second

**Status:** accepted, 2026-12-23

**Context.** The plant is the sign of progress: one leaf for each concept, grown by mastery, drooping when it is about to be forgotten. The brief asks for light 3D, a static fallback, and a computer with 7 GB.

**Decision.** `plant/geometry.ts` turns mastery into numbers. The SVG drawing and the 3D scene read the same numbers. The drawing is always there first. When the browser is idle, and only if the device has hardware WebGL 2, four cores, 4 GB, no data saving and the learner did not choose the drawing, the scene loads (about 214 KB compressed, on pages with a plant only) and fades in. Any failure, or a lost graphics context, returns to the drawing.

Nothing runs in a loop: the scene paints when something changes and then rests.

**The computer in "Computer Services"** follows the same rule: `inside.ts` holds one set of sizes and places, the drawing and the 3D object both read it, and the names of the parts are buttons under either. Here 3D is asked for with a button, because a part is worth turning only when someone wants to turn it. Dragging sideways turns the object; dragging up still scrolls the page.

**Consequence.** A list of concepts with percentages stands beside the plant, so neither picture is the only way to read it.
