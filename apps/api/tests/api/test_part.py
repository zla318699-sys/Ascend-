"""One part of a lesson on a page of its own: the guess before the explanation, and what the server says and keeps of it."""

import pytest
from helpers import FORBIDDEN, WORDS, Study, from_lectures, keys_in
from sqlalchemy import column, func, select, table, text

from ascend.learning import service, starters
from ascend.library.knowledge import concept_key

TRIAL = next(p.trial for p in starters.files()["switching"].parts if p.trial)
SECRET = (TRIAL.yes, TRIAL.no, TRIAL.point, TRIAL.short, TRIAL.name, *TRIAL.tie.says)


@pytest.fixture
def lesson(student):
    subject = student.post("/starters/switching").json()
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    return next(x for x in lessons if "Root Bridge" in x["concepts"])


def begin(api, lesson, **more):
    """A session that begins with Root Bridge, unless `at` says where else."""
    created = api.post(f"/lessons/{lesson['id']}/sessions", {"at": lesson["concepts"].index("Root Bridge"), **more})
    assert created.status_code == 201, created.text
    return Study(api, created.json())


@pytest.fixture
def study(student, lesson):
    return begin(student, lesson, tries=True)


def journal(owner, api):
    with owner.connect() as db:
        return db.execute(
            text(
                "select e.data, e.concept_id, e.subject_id from learning_events e join users u on u.id = e.user_id "
                "where u.email = :e and e.kind = 'try' order by e.occurred_at, e.key"
            ),
            {"e": api.email},
        ).all()


def test_only_a_device_that_draws_a_guess_is_given_one(student, lesson):
    now = begin(student, lesson).now
    assert (now["step"], now["trial"], now["drawn"]) == ("explain", None, True)
    student.delete(f"/study-sessions/{now['id']}")
    now = begin(student, lesson, tries=True).now
    assert (now["step"], now["explain"], now["scene"], now["drawn"]) == ("try", None, None, True)
    trial = now["trial"]
    assert [(d["name"], d["number"]) for d in trial["devices"]] == [("SW1", 32768), ("SW2", 20480), ("SW3", 28672)]
    assert (trial["best"], trial["wrong"], trial["left"]) == ("SW-B", [], 2)


def test_a_part_without_one_begins_with_its_explanation(student, lesson):
    now = student.post(f"/lessons/{lesson['id']}/sessions", {"tries": True}).json()
    assert (now["part"], now["step"], now["trial"], now["scene"], now["drawn"]) == (0, "explain", None, None, False)


def test_the_guess_travels_without_its_answer(study, student, monkeypatch):
    path = f"/study-sessions/{study.now['id']}"
    other = TRIAL.model_copy(update={"right": "SW3", "yes": "?", "no": "?", "point": "?", "short": "?", "name": "?"})
    for picked in (None, "SW1"):
        if picked:
            assert study.act("try", pick=picked).json()["trial"]["wrong"] == ["SW1"]
        sent = student.get(path)
        assert not any(words in sent.text for words in SECRET)
        assert not keys_in(sent.json()) & FORBIDDEN and "right" not in keys_in(sent.json())
        # Whichever is right, what is sent is the same to the last letter.
        with monkeypatch.context() as changed:
            changed.setattr(service, "trial_of", lambda slug, key: other if key == concept_key("Root Bridge") else None)
            assert student.get(path).text == sent.text


def test_a_wrong_guess_says_where_and_after_the_second_the_explanation_comes(study):
    now = study.act("try", pick="SW1").json()
    assert (now["step"], now["trial"]["wrong"], now["trial"]["left"], now["scene"]) == ("try", ["SW1"], 1, None)
    now = study.act("try", pick="SW3").json()
    assert (now["step"], now["trial"], now["explain"]["title"]) == ("explain", None, "Root Bridge")
    scene = now["scene"]
    assert (scene["right"], scene["wrong"], scene["line"], scene["found"]) == ("SW2", ["SW1", "SW3"], TRIAL.no, False)
    assert (scene["point"], scene["text"], scene["name"]) == (TRIAL.point, TRIAL.short, TRIAL.name)


def test_a_right_guess_says_why(study):
    study.act("try", pick="SW1")
    scene = study.act("try", pick="SW2").json()["scene"]
    assert (scene["line"], scene["wrong"], scene["found"]) == (TRIAL.yes, ["SW1"], True)
    # That a guess was made is said for as long as the part lasts, and which one it was is not said while a question is open.
    asked = study.act("ready").json()
    assert (asked["tried"], asked["scene"]) == (True, None)


def test_whoever_does_not_want_to_guess_goes_on(study):
    now = study.act("skip").json()
    scene = now["scene"]
    assert (now["step"], scene["line"], scene["wrong"], scene["found"], now["tried"]) == (
        "explain",
        "",
        [],
        False,
        False,
    )
    refused = study.act("try", pick="SW2")
    assert (refused.status_code, refused.json()["code"]) == (409, "wrong_step")


def test_a_guess_is_written_in_the_journal_as_made_before_the_explanation(study, student, lesson, owner):
    study.act("try", pick="SW1", response_ms=4200)
    study.act("try", pick="SW2", response_ms=900)
    rows = journal(owner, student)
    assert [r.data for r in rows] == [
        {"before": "explain", "met": False, "given": "SW1", "verdict": "incorrect", "n": 1, "ms": 4200},
        {"before": "explain", "met": False, "given": "SW2", "verdict": "correct", "n": 2, "ms": 900},
    ]
    assert {str(r.subject_id) for r in rows} == {lesson["subject_id"]}
    assert {str(r.concept_id) for r in rows} == {lesson["concept_ids"][lesson["concepts"].index("Root Bridge")]}


def test_a_guess_at_a_part_that_was_studied_before_says_so(student, lesson, owner):
    study = begin(student, lesson)
    study.act("ready")
    study.act("answer", answer={"text": "مش عارف"})
    student.delete(f"/study-sessions/{study.now['id']}")
    begin(student, lesson, tries=True).act("try", pick="SW2")
    assert [r.data["met"] for r in journal(owner, student)] == [True]


def test_a_guess_changes_nothing_that_is_known(study, student, owner):
    assert [study.act("try", pick=x).status_code for x in ("SW1", "SW3")] == [200, 200]
    with owner.connect() as db:
        users = table("users", column("id"), column("email"))
        for name in ("attempts", "mastery", "cards", "confusions"):
            its = table(name, column("user_id"))
            theirs = its.join(users, users.c.id == its.c.user_id)
            count = select(func.count()).select_from(theirs).where(users.c.email == student.email)
            assert db.scalar(count) == 0, name
    assert student.get("/mistakes").json()["items"] == []


def test_a_guess_sent_twice_counts_once(study, student, owner):
    body = {"client_id": "one-guess", "version": study.now["version"], "kind": "try", "pick": "SW1"}
    path = f"/study-sessions/{study.now['id']}/actions"
    first, second = student.post(path, body), student.post(path, body)
    assert first.status_code == 200 and first.json() == second.json()
    assert first.json()["trial"]["left"] == 1 and len(journal(owner, student)) == 1


@pytest.mark.parametrize("pick", ["SW9", "SW-A", None])
def test_what_is_not_in_the_drawing_is_refused_and_not_written(study, student, owner, pick):
    refused = study.act("try", **({"pick": pick} if pick else {}))
    assert refused.status_code == 422
    assert student.get(f"/study-sessions/{study.now['id']}").json() == study.now and journal(owner, student) == []


def test_it_stands_where_it_stood_on_another_device(study, student, browser, lesson):
    study.act("try", pick="SW1")
    other = browser().login(student.email)
    resumed = other.post(f"/lessons/{lesson['id']}/sessions", {"tries": True}).json()
    assert resumed == study.now and resumed["trial"]["wrong"] == ["SW1"]


def test_a_question_says_only_that_its_part_has_a_page(study):
    study.act("try", pick="SW1")
    study.act("try", pick="SW2")
    now = study.act("ready").json()
    assert (now["step"], now["drawn"], now["trial"], now["scene"]) == ("recall", True, None, None)
    assert now["lesson_title"] == "" and now["track"][now["part"]]["title"] == ""
    assert not keys_in(now) & FORBIDDEN


def test_the_drawing_stays_with_its_part_and_no_longer(study, owner):
    study.act("try", pick="SW1")
    study.act("skip")
    study.act("ready")
    now = study.act("answer", answer=study.right(owner)).json()
    assert (now["step"], now["scene"]["wrong"], now["mistake"]) == ("feedback", ["SW1"], None)
    now = study.act("continue").json()
    assert (now["step"], now["part"], now["drawn"], now["scene"]) == ("explain", 1, False, None)


def test_a_part_that_is_tied_to_the_one_before_keeps_its_drawing_for_that(student, lesson, owner):
    study = begin(student, lesson, at=lesson["concepts"].index("Root Bridge") - 1, tries=True)
    for kind in ("ready", "answer", "continue", "try", "ready", "answer", "continue"):
        more = {"answer": study.right(owner)} if kind == "answer" else {"pick": "SW2"} if kind == "try" else {}
        assert study.act(kind, **more).status_code == 200
    assert (study.now["step"], study.now["part"], study.now["scene"]["right"]) == ("link", 1, "SW2")


def test_the_correction_says_how_the_notebook_stands(study, student, lesson, owner):
    """Two right answers to two questions after the mistake, as in the notebook itself."""
    study.act("skip")
    study.act("ready")
    now = study.act("answer", answer={"text": "مش عارف"}).json()
    idea = lesson["concept_ids"][lesson["concepts"].index("Root Bridge")]
    missed = now["feedback"]["missing"][0]["text"]
    assert now["mistake"] == {"concept_id": idea, "state": "open", "missed": missed}
    assert [x["concept"]["id"] for x in student.get("/mistakes").json()["items"]] == [idea]
    now = study.act("continue").json()
    assert (now["step"], now["mistake"], now["scene"]["tie"]["right"]) == ("repair", None, "SW1")
    study.act("ready")
    # What was missing then is said again when it is mended, whatever the question was this time.
    assert study.act("answer", answer=study.right(owner)).json()["mistake"] == {
        "concept_id": idea,
        "state": "healing",
        "missed": missed,
    }
    student.delete(f"/study-sessions/{study.now['id']}")
    again = begin(student, lesson)
    again.act("ready")
    assert again.act("answer", answer=again.right(owner)).json()["mistake"]["state"] == "fixed"


def test_the_correction_says_when_an_idea_comes_back_that_has_a_card_already(study, student, lesson, owner):
    """Before the first time there is none, and then it is the learner's own first step. Studying again postpones nothing."""
    study.act("skip")
    study.act("ready")
    assert study.act("answer", answer=study.right(owner)).json()["due_at"] is None
    study.act("continue")
    student.delete(f"/study-sessions/{study.now['id']}")
    again = begin(student, lesson)
    again.act("ready")
    due = again.act("answer", answer=again.right(owner)).json()["due_at"]
    assert due and due == student.get("/reviews/queue").json()["next_due_at"]


def test_words_changed_by_hand_win(study, student, lesson):
    part = student.get(f"/lessons/{lesson['id']}").json()["parts"][lesson["concepts"].index("Root Bridge")]
    student.patch(f"/segments/{part['id']}", {"explanation": "بكلامي أنا."})
    now = study.act("skip").json()
    assert now["explain"]["text"] == "بكلامي أنا."
    assert (now["scene"]["point"], now["scene"]["text"], now["scene"]["right"]) == ("", "", "SW2")


def test_a_renamed_idea_keeps_its_guess(student, lesson):
    idea = lesson["concept_ids"][lesson["concepts"].index("Root Bridge")]
    assert student.patch(f"/concepts/{idea}", {"title": "الجسر الجذري"}).status_code == 200
    assert begin(student, lesson, tries=True).now["step"] == "try"


def test_another_wording_is_closed_while_a_guess_is_open(study, student):
    refused = student.post(f"/study-sessions/{study.now['id']}/rephrase", {"style": "simple"})
    assert (refused.status_code, refused.json()["code"]) == (409, "wrong_step")


@pytest.fixture
def worded(student, monkeypatch):
    """A lesson of a subject from lectures whose part is guessed at in words."""
    made = starters.SubjectFile.model_validate(from_lectures(**{"try": WORDS}))
    starters.trial_of("switching", "x")  # Read once before the list is another one.
    monkeypatch.setattr(starters, "files", lambda: {"memory": made})
    monkeypatch.setattr(starters, "_trials", lambda: {("memory", concept_key("RAM")): made.parts[0].trial})
    subject = student.post("/starters/memory").json()
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    created = student.post(f"/lessons/{lesson['id']}/sessions", {"tries": True})
    assert created.status_code == 201, created.text
    return Study(student, created.json())


def test_a_part_without_a_drawing_is_guessed_at_in_words(worded):
    now = worded.now
    assert (now["step"], now["drawn"], now["pictured"]) == ("try", True, False)
    trial = now["trial"]
    assert (trial["scene"], trial["options"], trial["shown"]) == ("words", WORDS["options"], WORDS["example"])
    assert (trial["devices"], trial["example"], trial["best"], trial["tag"]) == ([], [], "", "")
    said = str(now)
    assert not any(WORDS[k] in said for k in ("yes", "no", "point", "short", "name"))


def test_a_guess_in_words_is_told_like_any_other(worded):
    now = worded.act("try", pick=WORDS["options"][0]).json()
    assert (now["step"], now["trial"]["wrong"], now["trial"]["left"]) == ("try", [WORDS["options"][0]], 1)
    now = worded.act("try", pick=WORDS["right"]).json()
    scene = now["scene"]
    assert now["step"] == "explain" and scene["found"] is True and scene["line"] == WORDS["yes"]
    assert (scene["scene"], scene["devices"], scene["tie"], scene["right"]) == ("words", [], None, WORDS["right"])
    assert (scene["point"], scene["text"], scene["name"]) == (WORDS["point"], WORDS["short"], WORDS["name"])
    now = worded.act("ready").json()
    # An open question says that its part has a page and that there is no drawing to cover, and nothing more.
    assert (now["step"], now["scene"], now["drawn"], now["pictured"]) == ("recall", None, True, False)


def test_a_guess_in_words_takes_only_what_was_offered(worded):
    assert worded.act("try", pick="حاجة تانية").status_code == 422
