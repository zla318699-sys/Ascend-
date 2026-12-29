# One part of a lesson: try, understand, answer

Step 2 of the worlds ([ADR 23](../../adr/0023-a-world-for-each-subject.md)): the part "Root Bridge" of Switching, whole, on its calm page. The pictures are in [evidence](../../evidence/worlds/step2/README.md) and in Figma, page "V8 Lesson: one part". **They wait for the owner's choice. Nothing of this is built.** How it is built is in [the plan](../plans/2026-12-29-one-part-of-a-lesson.md).

## The steps

| Step | On the page | Goes on to |
|---|---|---|
| **Try** (new, before the explanation) | A solved example, then the learner's own network. One is picked in the drawing or in the row under it. A hint is there for whoever asks | Right: the explanation. Wrong: the light of that switch goes down, a spark stands where the mistake is, the example is framed, one more guess. After the second guess the explanation comes whatever it was. Nobody is kept |
| **Understand** | One line that says how the guess went and why, the network solved, the point in one line, a few words, the order drawn, a sentence to remember, the source. The lab, other words, a question, notes | "Understood, ask me" |
| **Answer** | The question from memory. The name of the lesson, the drawing and the source are covered | The correction |
| Correction, explaining again, tying to what came before | As the engine does it today | The road, where the station has just been lit. The first review is tomorrow |

The part stays one of the lesson's four. The other three keep the page they have until step 4, and so does every other subject.

## The spark and the notebook

- A wrong guess makes a spark **in the drawing only**. It is a guess before the explanation, so it does not enter the notebook and does not touch what the app believes the learner knows.
- A wrong or incomplete answer after the explanation puts a spark beside the point that is missing, and says that it stands in the notebook. The notebook is the page of mistakes that is already there, opened at this idea. It is not a second list.
- The first right answer to another question turns the spark into a light. The second one crosses it out. That is `MENDED_BY = 2`, as it is.
- Each has its words, so it is never told by light or colour alone: "This one still wants mending", "One right answer is left", "Mended".
- There is no character yet, and no frame where it will stand. There is no coin for any of it.
- Without motion each state is a still picture.

## From where

| On the page | Comes from |
|---|---|
| The try, its hint, its reason, the point, the few words, the tie | New lines beside the part in `starter/switching.toml`. They are read from the file by the server, by the subject's `starter` and the idea's `key`, so a learner who added Switching long ago has them too, and no table is changed |
| Whether a part has a page of its own | `SessionOut.drawn`. Only this, while a question is open: the name of the drawing would tell the answer |
| Everything else | The answers of the server as they are |

Someone who changed the words of a part by hand sees their own words in "Understand", not the few of the file.

**The key stays on the server.** Before the guess, the answer holds the question, the devices and their numbers, and not which of them is right. A test swaps the key and asks for the same bytes.

## What is recorded

`study_sessions.step` holds "try" and `state` holds the guesses; both have room for it. Every guess is written once in `learning_events`, the journal in which each graded answer already stands: what was picked, whether it was right, which guess it was, how long it took, and **that it came before the explanation**. The character will read it there in step 9.

It is not a row of `attempts`. About ten places count those rows (what is known, the notebook, insights, reports to a teacher), and the table allows four kinds of them. A fifth kind would be a change of a table, and each of the ten would have to be told to leave it out.

## Locked

The same lock as the road (`app/lock.ts`). A device that has it open says so when it begins a lesson, and only then does the engine begin a part with a guess. Whoever has not opened it has the lesson exactly as it is, and fetches nothing of the new page. A lesson that stands at a guess and is opened on a device with the lock closed goes on to the explanation.

## What must still be there

| Today | On the calm page |
|---|---|
| Parts of the lesson, the time spent, the full window | A press on "Part 3 of 4" |
| The whole explanation of the author, the example, four ways to say it again | "In other words" |
| Ask, notes | "Ask about it", "My notes"; while a question is open they are behind the same press as the parts, and ask gives hints only |
| The lab that is photographed in every state (ADR 20) | "Try it in the lab": it opens over the page and comes back to it |
| "I don't remember", back to the explanation, how sure | As they are |
| "I said it in other words", what was mixed up, the misconception, a guess, too sure, leave it for tomorrow, report a question | On the correction, in the words they have |
| Every kind of question | The same controls, in the colours of the world |

## On the screen

- A phone of 390 by 844 shows a step without scrolling, but for "Understand". On a low window the strip gives way first, then the drawing; the gold button is always in the window.
- A computer has the words at the right and the drawing at the left, 1.8 times larger. The button stands under what it answers, not at the bottom of the window.
- By night the page is dark like the world. The strip is the same picture by day and by night.
- Words against what is drawn behind them: 5.5 at least, 7 for explanations but for their small label (6.9). The lids of the switches were darkened by a step for it.
- The whole part can be done with the keyboard. The drawing can be touched, and is not a second stop for the keyboard.

## Not here, and why

A part without a try of its own, which will begin with a question from its own bank, comes with the parts that need it (step 4). The review, the exam and "My subjects" get this look in step 5. Sounds, coins and the character have their own steps.
