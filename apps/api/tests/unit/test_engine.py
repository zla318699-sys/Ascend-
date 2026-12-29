"""The learning cycle: explain, stop, recall, grade, repair, retry, link, next."""

import pytest

from ascend.learning.engine import (
    Answered,
    Continue,
    Park,
    Part,
    Ready,
    Refused,
    Reread,
    Skip,
    State,
    Tried,
    advance,
)

PARTS = (Part(("q1", "q2", "q3")), Part(("q4", "q5"), links=("c1",)), Part(("q6",)))


def play(*events, state=None, parts=PARTS):
    state = state or State.start(parts)
    for event in events:
        state = advance(state, event, parts)
    return state


RIGHT, WRONG, HALF = Answered(1.0), Answered(0.0), Answered(0.5)


def test_it_starts_with_one_explanation_and_no_question():
    state = play()
    assert (state.step, state.part, state.question) == ("explain", 0, None)


def test_a_question_follows_the_explanation():
    state = play(Ready())
    assert (state.step, state.question) == ("recall", "q1")


@pytest.mark.parametrize("event", [Continue(), Park(), Ready()])
def test_recall_cannot_be_skipped(event):
    with pytest.raises(Refused):
        play(Ready(), event)


def test_an_answer_is_refused_before_the_question():
    with pytest.raises(Refused):
        play(RIGHT)


def test_a_right_answer_opens_the_next_part():
    state = play(Ready(), RIGHT)
    assert (state.step, state.outcome) == ("feedback", "passed")
    state = play(Continue(), state=state)
    assert (state.step, state.part) == ("explain", 1)
    assert state.results == ("passed", "", "")


def test_a_wrong_answer_is_explained_again_then_asked_differently():
    state = play(Ready(), WRONG)
    assert state.outcome == "again"
    state = play(Continue(), state=state)
    assert (state.step, state.part) == ("repair", 0)
    state = play(Ready(), state=state)
    assert (state.step, state.question) == ("recall", "q2")


def test_a_partial_answer_below_the_mark_is_not_a_pass():
    assert play(Ready(), HALF).outcome == "again"
    assert play(Ready(), Answered(0.7, mark=0.7)).outcome == "passed"


def test_a_lucky_guess_is_confirmed_with_another_question():
    state = play(Ready(), Answered(1.0, guessed=True))
    assert (state.outcome, state.failures) == ("confirm", 0)
    state = play(Continue(), state=state)
    assert (state.step, state.question) == ("recall", "q2")
    assert play(Answered(1.0, guessed=True), state=state).outcome == "passed"


def test_moving_on_needs_success_until_three_failures():
    cycle = (Continue(), Ready(), WRONG)
    two = play(Ready(), WRONG, *cycle)
    with pytest.raises(Refused):
        play(Park(), state=two)
    three = play(*cycle, state=two)
    assert three.can_park
    parked = play(Park(), state=three)
    assert (parked.step, parked.part, parked.results[0]) == ("explain", 1, "parked")


def test_questions_repeat_only_after_all_were_asked():
    state = play(Ready())
    seen = [state.question]
    for _ in range(4):
        state = play(WRONG, Continue(), Ready(), state=state)
        seen.append(state.question)
    assert seen[:3] == ["q1", "q2", "q3"]
    assert seen[3] == "q1" and seen[4] == "q2"


def test_reading_again_brings_another_question():
    state = play(Ready(), Reread())
    assert (state.step, state.failures) == ("explain", 0)
    assert play(Ready(), state=state).question == "q2"


def test_a_linked_part_is_tied_to_what_came_before():
    state = play(Ready(), RIGHT, Continue(), Ready(), RIGHT, Continue())
    assert (state.step, state.part) == ("link", 1)
    assert play(Continue(), state=state).part == 2


def test_the_last_part_ends_in_a_summary_and_nothing_follows():
    state = play(Ready(), RIGHT, Continue(), Ready(), RIGHT, Continue(), Continue(), Ready(), RIGHT, Continue())
    assert (state.step, state.results) == ("summary", ("passed",) * 3)
    with pytest.raises(Refused):
        play(Continue(), state=state)


def test_a_part_without_questions_is_refused_at_the_start():
    with pytest.raises(ValueError, match="question"):
        State.start((Part(()),))


def test_the_state_survives_storage():
    state = play(Ready(), WRONG, Continue(), Ready())
    assert State.load(state.dump()) == state


# --- a guess before the explanation -----------------------------------------

GUESSED = (Part(("q1",), trial=True), Part(("q2",)), Part(("q3",), trial=True))
YES, NO = Tried(True), Tried(False)


def test_a_part_with_a_try_begins_with_it():
    state = play(parts=GUESSED)
    assert (state.step, state.part, state.question, state.tries) == ("try", 0, None, ())
    # The next one has none, and the one after it has.
    state = play(YES, Ready(), RIGHT, Continue(), state=state, parts=GUESSED)
    assert (state.step, state.part) == ("explain", 1)
    state = play(Ready(), RIGHT, Continue(), state=state, parts=GUESSED)
    assert (state.step, state.part) == ("try", 2)


def test_a_right_guess_opens_the_explanation():
    state = play(YES, parts=GUESSED)
    assert (state.step, state.tries, state.failures) == ("explain", (True,), 0)


def test_a_wrong_guess_may_be_made_once_more_and_then_the_explanation_comes():
    state = play(NO, parts=GUESSED)
    assert (state.step, state.tries) == ("try", (False,))
    assert play(YES, state=state, parts=GUESSED).step == "explain"
    state = play(NO, state=state, parts=GUESSED)
    assert (state.step, state.tries, state.failures) == ("explain", (False, False), 0)
    with pytest.raises(Refused):
        play(NO, state=state, parts=GUESSED)


@pytest.mark.parametrize("before", [(), (NO,)])
def test_nobody_is_kept_at_a_try(before):
    state = play(*before, Skip(), parts=GUESSED)
    assert (state.step, state.tries) == ("explain", (False,) * len(before))


@pytest.mark.parametrize("event", [Ready(), RIGHT, Continue(), Park(), Reread()])
def test_a_question_is_no_way_round_a_try(event):
    with pytest.raises(Refused):
        play(event, parts=GUESSED)


@pytest.mark.parametrize("event", [YES, Skip()])
def test_a_guess_belongs_before_the_explanation_only(event):
    with pytest.raises(Refused):
        play(event)
    with pytest.raises(Refused):
        play(Ready(), event)


def test_going_back_to_the_explanation_does_not_ask_to_guess_again():
    state = play(NO, NO, Ready(), Reread(), parts=GUESSED)
    assert (state.step, state.tries) == ("explain", (False, False))


def test_a_guess_is_remembered_to_the_end_of_its_part_and_no_further():
    state = play(NO, YES, Ready(), WRONG, Continue(), Ready(), RIGHT, parts=GUESSED)
    assert (state.step, state.tries) == ("feedback", (False, True))
    assert play(Continue(), state=state, parts=GUESSED).tries == ()


def test_a_state_without_guesses_reads_and_is_written_as_before():
    # An older server may still read what a newer one wrote, while one takes the place of the other.
    written = play(Ready(), WRONG).dump()
    assert "tries" not in written
    assert State.load(written) == play(Ready(), WRONG)
    guessed = play(NO, parts=GUESSED)
    assert State.load(guessed.dump()) == guessed
