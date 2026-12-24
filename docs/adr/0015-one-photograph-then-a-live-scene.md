# 15. Every object is a photograph first, and may come alive

**Status:** accepted, 2026-12-24. Extends [decision 10](0010-three-dimensions-on-top-of-a-drawing.md).

**Context.** The directive asks for real objects with light and depth, and for 3D that is light, stops when nobody looks and has a still for every device. Models from a shop bring licences, and an image generator brings other people's work.

**Decision.**

- 21 objects are modelled by scripts in [`art/`](../../art/README.md) with Blender as a library, in the colours of each room. Nothing in them is anyone else's.
- Each is a photograph with its own shadow, as AVIF: 10 to 29 KB at 720 px. It is on the page before any script for 3D, on every device, and it is what Figma and the previews show.
- Five of them also exist as models (GLB, 19 to 230 KB compressed): the plant under its glass, the computer that comes apart, the processor in layers, a network with a frame on its way, the memory palace. A model takes the photograph's place only where the device carries it: a real graphics card, four cores, 4 GB, no data saving, and the learner's own choice. Otherwise the page says in a sentence why it shows a picture.
- A scene paints when something changes and rests afterwards, sleeps outside the window, is drawn with fewer pixels while it is being turned, and gives everything back when it leaves. A lost graphics context returns to the photograph.
- Names on a scene are buttons of the page that follow their part. A keyboard and a screen reader never meet a canvas.

**Consequences.** Three.js is never on a page without a scene: `npm run budget` fails otherwise. The frame rate on a real graphics card is not known, because the computer this was built on has none.
