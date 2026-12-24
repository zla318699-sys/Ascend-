# How ASCEND teaches

For a teacher, or anyone who wants to know why a lesson behaves as it does. Everything here is done by rules that can be read and tested. A model works only when the owner switches one on. It may then reword an explanation, without the sentences that the source does not hold, and two that agree may complete a mark, never create one.

## The fifteen steps

| | Step | What happens | Where |
|---|---|---|---|
| 1 | Read the material and its source | Each page is read with its number. A page that cannot be read is named, never guessed | `library/extract.py`, `ocr.py` |
| 2 | Find the concepts and what they need first | Sentences that define, compare or list; links between concepts | `library/knowledge.py` |
| 3 | Cut the lesson into small parts | At most five concepts, in the order they depend on each other | `learning/builder.py` |
| 4 | Explain one part | The author's own words, or a teacher's edit, in simple Arabic | the study page |
| 5 | Draw or simulate | Steps, comparisons, layers, a map, one of 22 simulations, or the computer in 3D. Seeing first or reading first is the learner's choice | `features/study/visual`, `features/studio` |
| 6 | Stop | The explanation leaves the screen | `learning/engine.py` |
| 7 | Ask, without showing the answer | The key stays on the server | `learning/service.py` |
| 8 | Wait | There is no way around the question | `learning/engine.py` |
| 9 | Mark the answer | In parts: what was right, what is missing. Spelling and dialect are forgiven, meaning is not | `assessment/grading.py` |
| 10 | Find the weak point | Two ideas mixed up, a wrong idea, a missing point, or simply forgotten; and whether a right answer was a guess | `assessment/grading.py`, `agents/roster.py` |
| 11 | Explain what is missing | From another side, never the same words again | the repair step |
| 12 | Connect it | A question that joins this part to an earlier one | the link step |
| 13 | Update the map | Mastery changes at once, and the plant with it | `analytics/mastery.py` |
| 14 | Move on when it holds | At 80%. After three failures the part may be left for tomorrow | `learning/engine.py` |
| 15 | Plan the reviews | Tomorrow first, then further apart | `memory/scheduler.py` |

## The techniques

| Technique | In ASCEND |
|---|---|
| Active recall | Every part ends with an answer from memory, before anything is shown |
| Spaced repetition | After 1, 4, 7, 14, 30 and 60 days. The learner can change the ladder; memory and the exam date move it |
| Interleaving | Practice and the plan alternate concepts and subjects |
| Chunking | Parts of one idea, lessons of at most five |
| Semantic encoding | Each new part is tied to one already known |
| Dual coding | A drawing beside the words wherever the idea has a shape |
| Elaborative interrogation | "Why?", asked from a sentence of the file that gives its reason |
| Self-explanation | "Explain it in your words", marked point by point |
| Feynman technique | A review card asks for the idea as if to someone else, then shows what was left out |
| Mnemonics | A short line to hold on to, written by the teacher or the starter content |
| Memory palace | A place the learner knows, with an idea in each corner, walked while recalling |
| Mind mapping | The concept map, drawn in the order things are learned |
| Pareto, 80/20 | The few concepts that most past exam questions are about, with the count behind each |
| Managing the load | One part at a time, nothing else on the screen, a break after a long stretch, a daily limit |
| Mastery learning | The next part waits for this one. Mastery needs repeated success, not one lucky answer |

## Between lessons

| | |
|---|---|
| The notebook of mistakes | What was answered wrongly in the last 120 days, which kind of mistake it was, and practice made of exactly those ideas. An idea counts as put right after two right answers, each to another question. While an exam runs, the solutions stay closed |
| Catching up | What the last seven days asked for and nobody did is listed, oldest first. One press rebuilds the plan with it, into the free time that is left |
| Am I ready? | The course as a wall: the height of a row is the weight of its topic, the filled part is what is known. The range beside it says how many answers it stands on, and says "too early" when there are too few |
| The Learning Studio | Things to try by hand. Each simulation says that it shows a generally known rule and not the learner's file. Nothing in it is marked |
| Notes and reports | The learner's own words. A sentence can become a review card, or a question to the tutor |

## What the numbers mean

- **Mastery** counts recent answers more than old ones and an exam more than a guess, and fades with time.
- **The estimate** is a range from the learner's own answers. It narrows with evidence and says how many answers it stands on. It has never been compared with a real exam.
- **A suggestion** always shows its reason. It can be closed, and suggestions from answers can be switched off.

## Honest limits

These techniques are well supported by research. Whether *this* app makes *these* students learn more has not been measured, and nothing here claims it. The limits of reading and marking are in [known issues](known-issues.md).
