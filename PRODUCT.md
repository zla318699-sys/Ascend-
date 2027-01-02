# ASCEND STUDY

<!-- impeccable:product-schema 1 -->

What is true about the product, for whoever designs or writes for it. Sources: the owner's two directives ([line by line](docs/reports/directive-v2.md)), the decision records in `docs/adr`, and the code. A line that was worked out rather than stated is marked *(inferred)*.

## Platform

web

## Users

- **A learner in a technical school in Egypt**, on a phone first and often on a slow connection, who studies networking, processors, computer services, Visual Basic, Windows, databases and technical reports. Arabic is the language of thought, and the terms are English.
- **A teacher** who runs classes, gives assignments and reads progress, never a learner's notes or talks.
- **An institute** that has teachers and learners and sees only what its role allows.

## Product Purpose

To take a learner from their own file to an answer they can give without it: explained in parts, asked after every part, asked again before it is forgotten, and tried under the conditions of the exam. It has worked when someone remembers after thirty days, not when they have scrolled to the end.

## Positioning

Every sentence that ASCEND shows as knowledge has a page behind it, and says which. It works by clear rules without any language model; a model may only phrase what was found. An estimate says how many answers it stands on.

## Operating Context

- Short sittings: one part of a lesson, seven cards, a mixed set of questions, in the evening *(inferred from the plan and the review ladder)*.
- School files: scanned or typed PDF, past exams, worked answers.
- Offline for a while is normal. Reviews and notes are kept on the device and sent later.
- One person may be a learner in one space and a teacher in another.

## Capabilities and Constraints

- React, Vite, Tailwind, FastAPI, PostgreSQL. The stack is fixed by the owner.
- The first load of a page stays within 180 KB of script in gzip. Anything else arrives when it is needed.
- No paid service, library or API. No Google Stitch. Licences are read before anything is added.
- ADE owns tokens, rules and motion; Figma owns layout. Six rooms, nine styles, day and night, four hours of light.
- Terms: subject, file, lesson, part, idea, card, sitting, plan. In Arabic: مادة، ملف، درس، جزء، مفهوم، بطاقة، جلسة، خطة.

## Brand Commitments

- The name is ASCEND, in Latin letters, in every language. The mark is two leaves.
- The owner's colours of each room are used as they were given ([ADE](packages/ade/source.mjs)).
- The voice is light Egyptian Arabic, from one person to another: short, concrete, no blame, no exclamation marks. English is as plain.
- In the nine styles growing is the image of progress: seed, leaf, plant. In the worlds it is light: a station lights up when it is understood, and fades when its review is due.
- A run of days with a day of rest, coins and a weekly contest among friends will come, by the owner's decision of 29 December 2026 ([ADR 23](docs/adr/0023-a-world-for-each-subject.md)). None of them takes something away, and none blames whoever stayed away or was wrong.

## Evidence on Hand

- 22 simulations, and the first lessons of six subjects of the second term, written by ASCEND from the notes of each and marked with their page. Introductions to seven older subjects stay with whoever has them.
- Pictures of every page with fictional people: `docs/evidence`. The people, the institute and the results in them are made up.
- There are no testimonials, user counts or results of schools. None may be written.

## Product Principles

1. The source before the answer, and the question before the solution.
2. One thing to do next, and it is the one that matters now.
3. Say what is known, and how well. Zero is shown as zero.
4. Nothing waits for decoration: words and controls are there first, on every device.
5. What a learner writes belongs to the learner, and can be taken away or erased.

## Accessibility & Inclusion

WCAG 2.2 AA in Arabic (right to left) and English. Body text reaches 7:1 on paper, everything else 4.5:1, on every material of every style. Everything works by keyboard and with a screen reader, targets are 44 px, and stillness, quiet and light modes are choices in the settings.
