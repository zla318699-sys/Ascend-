# Six rooms and nine styles

Taken from the running app, version 0.3.0, on 2026-12-25 with a made-up learner: the same page, on a computer and on a phone. A **room** says the colours, a **style** says what things are made of ([decision 13](../adr/0013-nine-styles-over-six-rooms.md)). Any style goes with any room, by day and by night, so there are 108 looks; ADE computes the contrast of all of them.

Both are tried on one's own page in Settings before anything changes, and compared side by side in the Style Lab (`/lab`).

# The nine styles

In Sage Whiskers. The first is the base.

## Botanical · بوتانيكال

Quiet paper, velvet, one pane of glass, and one real object in daylight.

| Day | Night |
|---|---|
| ![Botanical, day, on a computer](style-botanical-light-desktop.webp) | ![Botanical, night, on a computer](style-botanical-dark-desktop.webp) |
| ![Botanical, day, on a phone](style-botanical-light-phone.webp) | ![Botanical, night, on a phone](style-botanical-dark-phone.webp) |

## Glassmorphism · زجاج

Clear panes with a bright rim, and light that passes behind them. Reference I1 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Glassmorphism, day, on a computer](style-glass-light-desktop.webp) | ![Glassmorphism, night, on a computer](style-glass-dark-desktop.webp) |
| ![Glassmorphism, day, on a phone](style-glass-light-phone.webp) | ![Glassmorphism, night, on a phone](style-glass-dark-phone.webp) |

## Spatial UI · مساحات

Panels at different distances in front of a room, with tools around the work. Reference I2 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Spatial UI, day, on a computer](style-spatial-light-desktop.webp) | ![Spatial UI, night, on a computer](style-spatial-dark-desktop.webp) |
| ![Spatial UI, day, on a phone](style-spatial-light-phone.webp) | ![Spatial UI, night, on a phone](style-spatial-dark-phone.webp) |

## Liquid Glass · زجاج سائل

Thick round glass whose edge bends the light. Reference I3 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Liquid Glass, day, on a computer](style-liquid-light-desktop.webp) | ![Liquid Glass, night, on a computer](style-liquid-dark-desktop.webp) |
| ![Liquid Glass, day, on a phone](style-liquid-light-phone.webp) | ![Liquid Glass, night, on a phone](style-liquid-dark-phone.webp) |

## Bento Grid · بنتو

Blocks locked together, each saying one thing in large type. Reference I4 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Bento Grid, day, on a computer](style-bento-light-desktop.webp) | ![Bento Grid, night, on a computer](style-bento-dark-desktop.webp) |
| ![Bento Grid, day, on a phone](style-bento-light-phone.webp) | ![Bento Grid, night, on a phone](style-bento-dark-phone.webp) |

## Claymorphism · صلصال

Soft, puffed things that give when they are touched. Reference I5 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Claymorphism, day, on a computer](style-clay-light-desktop.webp) | ![Claymorphism, night, on a computer](style-clay-dark-desktop.webp) |
| ![Claymorphism, day, on a phone](style-clay-light-phone.webp) | ![Claymorphism, night, on a phone](style-clay-dark-phone.webp) |

## Maximalism · ماكسيماليزم

Energy: turned cards on top of each other, pattern, loud type. Reference I6 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Maximalism, day, on a computer](style-maximal-light-desktop.webp) | ![Maximalism, night, on a computer](style-maximal-dark-desktop.webp) |
| ![Maximalism, day, on a phone](style-maximal-light-phone.webp) | ![Maximalism, night, on a phone](style-maximal-dark-phone.webp) |

## Neo Brutalism · نيو بروتاليزم

Thick black edges and flat colour: it is always clear where a thing ends. Reference I7 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![Neo Brutalism, day, on a computer](style-brutal-light-desktop.webp) | ![Neo Brutalism, night, on a computer](style-brutal-dark-desktop.webp) |
| ![Neo Brutalism, day, on a phone](style-brutal-light-phone.webp) | ![Neo Brutalism, night, on a phone](style-brutal-dark-phone.webp) |

## 3D Soft Realism · واقعية ناعمة

A photo studio: one object before one enormous word, on a fine grid. Reference I8 in the [matrix](../VISUAL_REFERENCE_MATRIX.md).

| Day | Night |
|---|---|
| ![3D Soft Realism, day, on a computer](style-realism-light-desktop.webp) | ![3D Soft Realism, night, on a computer](style-realism-dark-desktop.webp) |
| ![3D Soft Realism, day, on a phone](style-realism-light-phone.webp) | ![3D Soft Realism, night, on a phone](style-realism-dark-phone.webp) |

# The six rooms

In the base style. The colours are the owner's. `packages/ade` derives the soft tones and the night from them, and checks every pair for contrast. The object on the table is painted in the colours of its room.

## Sage Whiskers · أخضر المريمية

A conservatory of deep green and brass. Plant: sage, and the default.

| Day | Night |
|---|---|
| ![Sage Whiskers, day, on a computer](sage-whiskers-light-desktop.webp) | ![Sage Whiskers, night, on a computer](sage-whiskers-dark-desktop.webp) |
| ![Sage Whiskers, day, on a phone](sage-whiskers-light-phone.webp) | ![Sage Whiskers, night, on a phone](sage-whiskers-dark-phone.webp) |

## Snow White · أبيض ثلجي

Quiet morning light on white porcelain. Plant: jasmine.

| Day | Night |
|---|---|
| ![Snow White, day, on a computer](snow-white-light-desktop.webp) | ![Snow White, night, on a computer](snow-white-dark-desktop.webp) |
| ![Snow White, day, on a phone](snow-white-light-phone.webp) | ![Snow White, night, on a phone](snow-white-dark-phone.webp) |

## Cream Fur · كريمي دافي

Linen and leather in a classic atelier. Plant: cotton.

| Day | Night |
|---|---|
| ![Cream Fur, day, on a computer](cream-fur-light-desktop.webp) | ![Cream Fur, night, on a computer](cream-fur-dark-desktop.webp) |
| ![Cream Fur, day, on a phone](cream-fur-light-phone.webp) | ![Cream Fur, night, on a phone](cream-fur-dark-phone.webp) |

## Kitten Caramel · كراميل

Late afternoon sun on soft suede. Plant: wheat.

| Day | Night |
|---|---|
| ![Kitten Caramel, day, on a computer](kitten-caramel-light-desktop.webp) | ![Kitten Caramel, night, on a computer](kitten-caramel-dark-desktop.webp) |
| ![Kitten Caramel, day, on a phone](kitten-caramel-light-phone.webp) | ![Kitten Caramel, night, on a phone](kitten-caramel-dark-phone.webp) |

## Coffee Brown · بن محمّص

A private library that smells of coffee. Plant: coffee.

| Day | Night |
|---|---|
| ![Coffee Brown, day, on a computer](coffee-brown-light-desktop.webp) | ![Coffee Brown, night, on a computer](coffee-brown-dark-desktop.webp) |
| ![Coffee Brown, day, on a phone](coffee-brown-light-phone.webp) | ![Coffee Brown, night, on a phone](coffee-brown-dark-phone.webp) |

## Ocean Granite · جرانيت المحيط

A calm harbour of stone and old rose. Plant: eucalyptus.

| Day | Night |
|---|---|
| ![Ocean Granite, day, on a computer](ocean-granite-light-desktop.webp) | ![Ocean Granite, night, on a computer](ocean-granite-dark-desktop.webp) |
| ![Ocean Granite, day, on a phone](ocean-granite-light-phone.webp) | ![Ocean Granite, night, on a phone](ocean-granite-dark-phone.webp) |
