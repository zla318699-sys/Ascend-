# The component laboratory

Every shared part of ASCEND by itself: in nine styles, six rooms, day and night, Arabic and English, with and without movement. It draws the app's own components with the app's own styles, so what is seen here is what a page gets.

It is a tool for whoever changes a component. It has its own lockfile, and nothing in it is built into the app.

```bash
cd apps/web && npm ci
```

```bash
cd apps/storybook && npm ci && npm run dev
```

It opens on http://localhost:6100. Room, style, mode, language, movement and quiet mode are in the bar at the top. The Accessibility tab runs axe on the story that is open.

## The check

```bash
npm run build && npm run check
```

It opens each story on a computer and on a phone, in both languages, and the parts in the eight other styles by day and by night: 219 looks. It fails on a script error, on a page that scrolls sideways, and on anything axe reports. It runs on GitHub for every pull request, and takes a little over a minute here.

## What is in it

| Group | Stories |
|---|---|
| Parts | Buttons, choices, fields, messages, waiting, empty, problems, tiles, text, dialogs |
| Objects | All 21 objects, the top of a page, the plant of each room, the movements |
| Learning | Charts and ranges, a question, seven simulations, the Today page |

The pictures of whole pages in every style are in the app itself: Settings, then "معمل الأشكال" (`/lab`).
