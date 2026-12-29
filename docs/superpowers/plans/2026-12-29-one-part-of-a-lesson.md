# One part of a lesson: implementation plan

**Not begun.** It starts when the owner has chosen from the pictures. Each task is done in order, by one pair of hands, test first.

**Goal:** the part Root Bridge of Switching, whole, on its calm page, behind the lock of the road.

**Architecture:** the engine gets one step before the explanation. The server reads what a part needs for its page from the starter file, sends no key before the guess, and writes each guess in the journal. A new folder draws the page from the same session and the same actions as the page of today, which stays as it is.

**Stack:** what is there. No new library, no new font, no change of a table.

**Spec:** [one part of a lesson](../specs/2026-12-29-one-part-of-a-lesson.md)

## Constraints for every task

- No key before the guess, neither on the page nor in an answer of the server.
- A guess changes neither what is known, nor the notebook, nor a review date.
- With the lock closed: the same page to the last point, and none of the new files fetched.
- Script before the first word 165 KB at most in gzip. Pictures of a screen 120 KB at most.
- Letters 15 px at least on a phone, an explanation 17. Words against what is behind them 5.5, from 24 px 4.5. A finger gets 44 px, also where the picture is lower: how sure, the lab's button, back to the explanation.
- Motion 110 to 240 ms, and everything also works still.
- Every word in Arabic and in English. No test is weakened or left out.
- Each commit is pushed to `claude/worlds-look` with `[skip ci]` until 1 January, when the free minutes come back.

## What is most likely to bite, and the test that holds it

1. The same guess arrives twice, because the network fell: `test_a_guess_sent_twice_counts_once`.
2. The page is loaded again after the first wrong guess: `a page that is loaded again stands where it stood, with its spark`.
3. The session stands at a guess, and is opened on a device with the lock closed: `with the lock closed it goes on to the explanation`.
4. Someone changed the words of the part by hand, or renamed it: `test_words_changed_by_hand_win`, `test_a_renamed_part_keeps_its_try`.
5. An older server still answers while a new one is being put in place: `test_a_state_without_guesses_reads_as_before`.

---

### Task 1: the file holds a try

**Files:** `apps/api/ascend/learning/starters.py`, `starter/switching.toml`, `tests/unit/test_starters.py`

**Produces:** `PartFile.trial: TryFile | None` (in the file: `[lesson.part.try]`); `TryFile` with `scene: Literal["root"]`, `ask`, `about`, `hint`, `why`, `name`, `point`, `short: str`, `example`, `devices: dict[str, int]`, `right: str`, `tie: TieFile` (`devices: dict[str, str]`, `number: int`, `right: str`, `says: list[str]`); `trial_of(slug: str | None, key: str) -> TryFile | None`.

- [ ] Test: `test_what_a_try_calls_right_is_right`: for every try, `right == min(devices, key=devices.get)`, the same for the tie by its MAC, and `right in devices`.
- [ ] Test: `test_a_try_shows_its_example_solved_and_asks_for_another_network`: no number of `devices` but 32768 stands in `example`.
- [ ] See both fail: `uv run pytest tests/unit/test_starters.py`. Then the model, the lookup by `concept_key(title)`, and the lines for Root Bridge with the words of the pictures.
- [ ] Commit.

### Task 2: a step before the explanation

**Files:** `apps/api/ascend/learning/engine.py`, `tests/unit/test_engine.py`

**Produces:** `Part.trial: bool = False`; events `Tried(right: bool)` and `Skip()`; `State.tries: tuple[bool, ...] = ()`; `TRIES = 2`; step `"try"`.

- [ ] Tests, each seen to fail:
  - `test_a_part_with_a_try_begins_with_it`: step `"try"`, no question; a part without one begins with `"explain"`, also when it follows.
  - `test_a_right_guess_opens_the_explanation`: `("explain", (True,))`.
  - `test_a_wrong_guess_may_be_made_once_more`: `("try", (False,))`, then `("explain", (False, False))`.
  - `test_nobody_is_kept_at_a_try`: `Skip()` from either gives `"explain"`.
  - `test_a_question_is_not_a_way_round_a_try`: `Ready()`, `Answered(1.0)`, `Park()` are refused.
  - `test_going_back_to_the_explanation_does_not_ask_to_guess_again`.
  - `test_guesses_belong_to_their_part`: the next part begins with `tries == ()`.
  - `test_a_state_without_guesses_reads_as_before`: `"tries" not in State.start(PARTS).dump()`, and what a state wrote until now loads.
- [ ] The smallest change to `advance`, `State.start` and `_close`. Commit.

### Task 3: the session

**Files:** `learning/schemas.py`, `learning/service.py`, `assessment/mistakes.py`, `tests/api/test_learning.py`, `docs/api/openapi.json`, `apps/web/src/api/schema.d.ts`

**Produces:**
- `SessionIn.tries: bool = False`: "This device can draw a guess before a part." Kept in `state["tries"]` when a session is made.
- `ActionIn.kind` also `"try"`, `"skip"`; `ActionIn.pick: str | None` (20 letters at most), asked for by `"try"`.
- `SessionOut.drawn: bool`, `trial: TryOut | None`, `scene: SceneOut | None`, `mistake: MistakeState | None`.
- `TryOut(scene, ask, about, hint, example: list[Device], best: str, devices: list[Device], wrong: list[str], left: int)`: `best` is the winner of the example.
- `SceneOut(scene, devices, right, why, picked: list[str], name, point, text, tie: TieOut)`: in `explain`, `feedback`, `repair` and `link` only.
- `mistakes.state_of(db, user_id, concept_id) -> MistakeState | None`.

- [ ] Tests, each seen to fail:
  - `test_the_guess_travels_without_its_answer`: the answer of the server is the same byte for byte after `right` in the file is changed to another device; no explanation, drawing or name of the part in it.
  - `test_a_lesson_begins_with_a_guess_only_for_a_device_that_draws_it`: without `tries` the step is `"explain"`.
  - `test_a_guess_is_written_in_the_journal_as_made_before_the_explanation`: one row of `learning_events`, kind `"try"`, `{"before": "explain", "given": "SW1", "verdict": "incorrect", "n": 1, "ms": …}`.
  - `test_a_guess_changes_nothing_that_is_known`: no row in `attempts`, none in `mastery` with answers, an empty `/mistakes`, no card.
  - `test_a_guess_sent_twice_counts_once`.
  - `test_a_device_that_is_not_in_the_drawing_is_refused` (422), and nothing is written.
  - `test_a_question_says_only_that_its_part_has_a_page`: in `recall`, `drawn` is true, `scene` and `trial` are null, `lesson_title` is empty.
  - `test_the_correction_says_how_the_notebook_stands`: open, healing, fixed, over three answers to three questions.
  - `test_words_changed_by_hand_win`, `test_a_renamed_part_keeps_its_try`.
- [ ] `uv run python export_openapi.py`, `npm run api:types`. Commit.

### Task 4: from a session to what is drawn

**Files:** create `apps/web/src/features/part/state.ts`, `state.test.ts`, `part-words.ts`

**Produces:** `phaseOf(session): 0 | 1 | 2 | 3`; `sparksOf(session): { at: string; is: 'spark' | 'light' }[]`; `noteOf(session): 'open' | 'healing' | 'fixed' | null`; `leaves(before, after): boolean`, true when the part has just ended, which is when the road is shown.

- [ ] Tests: a spark on every wrong guess until the first right answer, then a light; no light for "confirm" (a guess that was right); `leaves` for passed, parked and the last part.
- [ ] Commit.

### Task 5: the colours of the page

**Files:** `packages/ade/worlds.mjs`, `worlds.test.mjs`, then `node packages/ade/build.mjs`

- [ ] Test first: every pair of the page, by night and by day, against 5.5 and 7; the names on both lids.
- [ ] Take the values of the pictures over: tray, floor, cables, right, wrong, mark, off, chosen. Figma's variables carry the same names. Commit.

### Task 6: the drawing

**Files:** create `features/part/net.tsx`, `spark.tsx`, `part.css`, `net.test.tsx`; `art/worlds/lesson.py`; `apps/web/public/worlds/switching/{switch,switch-out,spark,light,notebook,strip}.webp` (31 KB in all)

**Produces:** `<Net devices right? wires? out? sparks? tag? onPick? />`, `<NotebookRow is idea subject />`.

- [ ] Tests: the drawing has one text for a screen reader that names each device with its number, and which one is the root when it is solved; `onPick` gives the name that was touched.
- [ ] Commit.

### Task 7: the page

**Files:** create `features/part/page.tsx`, `try.tsx`, `explain.tsx`, `ask.tsx`, `told.tsx`, `tie.tsx`, `more.tsx`, `page.test.tsx`; change `features/study/session.tsx` (one branch), `api/queries.ts` (`tries: roadIsOpen()`), `scripts/budget.mjs` (`'a part': [165, 'session', 'part']`)

- [ ] Tests on the page: the first guess wrong, the second right; two wrong; the hint; a picture for each of `short`, `numeric`, `choice`; "I said it in other words"; leave it for tomorrow; the lab opens over the page and comes back; everything of the table "What must still be there" is reachable.
- [ ] `figma-design-to-code` on the frames 01 to 25, then the page. The words go through `arabic-ux-microcopy`, each movement through `educational-motion-review`, the computer through `ascend-responsive-design`.
- [ ] Commit after each step of the lesson.

### Task 8: the notebook opens at one idea

**Files:** `features/mistakes/mistakes.tsx`, its test

- [ ] Test: `/mistakes?idea=<id>` opens that row and brings it into the window. Commit.

### Task 9: in a browser

**Files:** create `apps/web/e2e/part.spec.ts`

- [ ] On a phone, a tablet and a computer: the whole part with the keyboard alone, from the road and back to a station that has just been lit; no key in any answer of the server while the guess is open; locked, and nothing fetched; loaded again after a wrong guess; the lock closed in the middle; axe and contrast by night and by day; letters twice as large, a window of 320 px and one of 360 by 640; Arabic and English in one line, and the page in English; stillness; the pictures are really there and light; the network falls and comes back in the middle of a guess.
- [ ] Commit.

### Task 10: everything, and the evidence

- [ ] Every check of CI outside GitHub, the lab with Supabase's own parts and the frozen containers, because the server changed.
- [ ] The 39 old pages and the old lesson, before and after, point by point.
- [ ] A picture of every state, before and after, a film of the part, and what was not tried. ADR 23, `docs/learning.md`, the change log.
- [ ] The report, and then nothing more until the owner's word.
