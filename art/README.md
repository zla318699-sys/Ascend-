# The object studio

The pictures of ASCEND are made here: 21 objects, one light, one camera, six rooms. They are modelled by these scripts, so they belong to the owner of this project. No picture, model or texture of anyone else is in them, and none came out of an image generator.

| File | What it does |
|---|---|
| `studio.py` | The light, the camera, the stuffs (clay, brass, glass, leaf, wood) in the colours of a room from `packages/ade/tokens.json`, the shapes, and the photographs |
| `objects/seed.py`, `screens.py`, `subjects.py`, `palace.py`, `foliage.py` | The objects: one for each screen, one for each subject, the memory palace, the leaves behind the glass styles |
| `render.py` | Takes the photographs of one room, as PNG |
| `develop.py` | Makes the AVIF that the app serves, 720 and 360 px wide |
| `objects/live.py`, `export.py` | The five objects that also come alive in the browser, and their models as GLB in `apps/web/public/models` |
| `anchors.py` | Where the five stations lie in the picture of the palace |
| `leaves.py` | The shadow of a branch on the wall |

## The scenes

Some pictures are places and not objects: the lab of a lesson, the table of a review, the window of Today. A lab is photographed in every state it can be in, and the app only changes from one photograph to the next. What moves and what is pressed lies on top, on the lines and ports that the scene itself gives.

| File in `scenes/` | What it does |
|---|---|
| `stp.py` | The spanning tree lab: three switches and their cables, day and night, for a wide window and for a phone |
| `paper.py` | The sheet of a review: a stack as thick as the cards that wait, and the light that falls on the table |
| `plant.py` | The plant of Today under its glass, in the colours of each room, day and night. The film is wider than what a window shows of it |
| `shapes.py` | Shapes, stuffs, camera and film |
| `take.py` | Takes the photographs, as PNG. Those already in the folder are left alone |
| `develop.py` | Makes the AVIF that the app serves, in `apps/web/public/objects/{stp,review,today}` |
| `places.py` | Writes `apps/web/src/features/stp/places.ts`: where cables, switches and ports lie in the photographs. Run it after every change of the lab |

These follow the light as it really travels, with Mitsuba 3, which is free software under the BSD licence, instead of Blender:

```bash
python3 -m venv ~/mitsuba && ~/mitsuba/bin/pip install mitsuba trimesh scipy opencv-python-headless 'pillow>=11.3'
```

```bash
~/mitsuba/bin/python art/scenes/take.py /tmp/scenes && ~/mitsuba/bin/python art/scenes/develop.py /tmp/scenes
```

## The worlds

Each subject has a world, and the first page is a road through it. A world is drawn empty, and its stations by themselves, so that the app can put any number of them where they belong. The app draws what changes: the light on the track round a station, the signs, the names and the cable.

| File in `worlds/` | What it does |
|---|---|
| `clay.py` | What the worlds are made of: clay and things that shine, the shapes, the lights, and a camera that is told its places in the points of a screen |
| `switching.py` | The night of Switching: the world for a phone and for a computer, the moon, and a station in each of its looks |
| `market.py`, `canopy.py`, `harbour.py`, `space.py`, `robots.py`, `hive.py` | The places of the six subjects of the second term: the ground with its small things for a phone, for a computer and for the strip over a lesson, a station in each of its looks, and the end of the road |
| `shapes.py`, `term.py` | What these six share, and the way to draw them. `term.py` also says where the light round a stand lies |
| `ready.py` | Makes of them the AVIF that the app serves, with a calm shadow in the colour of its ground, each within the weight that it may have, and prints the lines of light for `features/road/world.ts` |
| `lesson.py` | What lies on the table of a lesson: a switch, the spark of a mistake and the light it becomes, and the notebook |
| `finish.py` | For the night of Switching: softens the shadows, makes the WebP that the app serves, and works out where the light on the track passes behind a station |

```bash
~/blender/bin/python art/worlds/switching.py /tmp/switching && ~/blender/bin/python art/worlds/finish.py /tmp/switching /tmp/switching/ready
~/blender/bin/python art/worlds/term.py /tmp/term --samples 24 && ~/blender/bin/python art/worlds/ready.py /tmp/term apps/web/public/worlds
```

The first draft of this scene came with the owner's pack of 29 December 2026.

## Running it

Blender is used as a Python library. It is needed only to make pictures, never by the app.

```bash
python3.13 -m venv ~/blender && ~/blender/bin/pip install bpy==5.3.1 'pillow>=11.3' numpy
```

```bash
~/blender/bin/python art/render.py sage-whiskers /tmp/objects/sage-whiskers --size 720 --samples 22
```

```bash
~/blender/bin/python art/develop.py /tmp/objects/sage-whiskers
```

A room takes about ten minutes on four cores. Name objects after the folder to render only those.

```bash
~/blender/bin/python art/export.py
```

That writes the models, and `apps/web/src/three/stuffs.ts` with the stuffs they are made of, so that a model and its photograph have the same colours in every room.

## How the photographs work

- **Transparency** is measured, not guessed: each object is taken on white and on black, and where the two differ the backdrop came through. That is why glass is clear on any page.
- **The shadow** is taken on its own, from a table that only catches shadows, and laid under the object.
- **The frame** is found by a rough first shot, so every object fills its picture and stands on the same line.

## Licence

Blender is free software under the GPL. What is made with it belongs to whoever made it. Its foundation holds that scripts which use its Python interface, as these do, must be shared under a compatible licence *when they are shared*. This repository is private, so nothing is asked now. If it is ever published, publish this folder under the GPL or leave it out; the pictures and the app are not affected.
