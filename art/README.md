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
