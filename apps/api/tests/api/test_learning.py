import pytest
from helpers import FORBIDDEN, Study, from_lectures, keys_in, study_material, upload
from sqlalchemy import text

from ascend.core.config import get_settings
from ascend.core.jobs import run_due
from ascend.learning import starters


@pytest.fixture
def subject(student):
    return study_material(student)


@pytest.fixture
def lesson(student, subject):
    return student.get(f"/subjects/{subject['id']}/lessons").json()[0]


@pytest.fixture
def study(student, lesson):
    created = student.post(f"/lessons/{lesson['id']}/sessions", {})
    assert created.status_code == 201, created.text
    return Study(student, created.json())


def test_a_file_becomes_short_lessons(student, subject):
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    assert len(lessons) == 2
    assert {x["origin"] for x in lessons} == {"document"}
    assert all(x["status"] == "new" and 2 <= len(x["concepts"]) <= 5 for x in lessons)


def test_a_lesson_names_the_file_and_the_pages_it_comes_from(student, subject):
    guide = student.get(f"/subjects/{subject['id']}/documents").json()[0]
    first, second = (x["source"] for x in student.get(f"/subjects/{subject['id']}/lessons").json())
    for source in (first, second):
        assert (source["document_id"], source["title"], source["kind"]) == (guide["id"], guide["title"], "study_guide")
        assert 1 <= source["first_page"] <= source["last_page"] <= guide["page_count"]
    assert first["first_page"] <= second["first_page"]


def test_a_lesson_says_which_idea_each_of_its_parts_teaches(student, lesson):
    """A card knows its idea by its id. So whoever draws the parts can tell which of them wait for a review."""
    parts = student.get(f"/lessons/{lesson['id']}").json()["parts"]
    assert lesson["concept_ids"] == [p["concept_id"] for p in parts]
    assert len(lesson["concept_ids"]) == len(lesson["concepts"]) == len(lesson["states"]) > 1


def test_an_introduction_has_no_file_to_name(student):
    subject = student.post("/starters/switching").json()
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    assert {x["origin"] for x in lessons} == {"starter"} and all(x["source"] is None for x in lessons)


def test_a_subject_of_ascend_is_known_by_its_short_name_wherever_its_place_is_drawn(student, subject, lesson):
    """The app draws the place that was made for a subject, and a title can be changed."""
    kab = student.post("/starters/kab").json()
    names = {x["id"]: x["starter"] for x in student.get("/home").json()["subjects"]}
    assert names == {kab["id"]: "kab", subject["id"]: None}
    first = student.get(f"/subjects/{kab['id']}/lessons").json()[0]
    for one, name in ((first, "kab"), (lesson, None)):
        assert student.post(f"/lessons/{one['id']}/sessions", {}).json()["starter"] == name


def test_an_introduction_from_lectures_names_them(student, monkeypatch):
    """Someone who studies from the subject everybody has still sees which lecture and which page it came from."""
    starters.trial_of("switching", "x")  # Read once before the list is another one.
    made = starters.SubjectFile.model_validate(from_lectures())
    monkeypatch.setattr(starters, "files", lambda: {"memory": made})
    subject = student.post("/starters/memory").json()
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    assert lesson["origin"] == "starter"
    assert lesson["source"] == {
        "document_id": None, "title": "المحاضرة الأولى", "kind": None, "first_page": 4, "last_page": 4,
    }  # fmt: skip
    source = student.post(f"/lessons/{lesson['id']}/sessions", {}).json()["explain"]["sources"][0]
    assert (source["title"], source["page"], source["origin"]) == ("المحاضرة الأولى", 4, "lecture")
    assert source["document_id"] is None


def test_a_lesson_names_what_it_stands_on_until_that_is_known(student, browser, owner):
    subject = student.post("/starters/switching").json()

    def needs(who):
        lessons = who.get(f"/subjects/{subject['id']}/lessons").json()
        return lessons, {x["id"]: x["needs"] for x in lessons}

    lessons, found = needs(student)
    # Nothing stands before the first lesson. A later one names what it is built on, and where that is taught.
    assert found[lessons[0]["id"]] == []
    later = next(x for x in lessons if x["needs"])
    need = later["needs"][0]
    assert need["level"] == "new" and need["title"] and need["lesson_id"] in found and need["lesson_id"] != later["id"]
    # What the lesson teaches itself is not something to know before it.
    assert not {n["title"] for x in lessons for n in x["needs"] if n["title"] in x["concepts"]}

    def believe(alpha, beta, answers):
        with owner.begin() as db:
            db.execute(
                text(
                    "insert into mastery (id, tenant_id, user_id, subject_id, concept_id, alpha, beta, ability, answers, "
                    "correct, stability_days) values (gen_random_uuid(), :t, :u, :s, :c, :a, :b, 0, :n, 0, 1) "
                    "on conflict (user_id, concept_id) do update set alpha = :a, beta = :b, answers = :n"
                ),
                {"t": student.tenant_id, "u": student.me["user"]["id"], "s": subject["id"], "c": need["concept_id"], "a": alpha, "b": beta, "n": answers},
            )  # fmt: skip

    believe(1, 4, 5)
    assert next(n for n in needs(student)[1][later["id"]] if n["concept_id"] == need["concept_id"])["level"] == "weak"
    believe(4, 1, 5)
    assert need["concept_id"] not in {n["concept_id"] for n in needs(student)[1][later["id"]]}


def test_it_opens_with_an_explanation_and_its_source(study):
    now = study.now
    assert now["step"] == "explain" and now["question"] is None
    assert now["explain"]["text"] and now["explain"]["sources"][0]["page"] == 1


def test_an_explanation_names_what_it_is_easily_mixed_up_with(student):
    subject = student.post("/starters/switching").json()
    graph = student.get(f"/subjects/{subject['id']}/graph").json()
    names = {n["id"]: n["title"] for n in graph["nodes"]}
    pairs = [{names[x["from_id"]], names[x["to_id"]]} for x in graph["links"] if x["relation"] == "contrasts"]
    assert pairs
    for lesson in student.get(f"/subjects/{subject['id']}/lessons").json():
        explained = student.post(f"/lessons/{lesson['id']}/sessions", {}).json()["explain"]
        assert {explained["title"], *explained["contrasts"]} == {
            explained["title"], *(t for pair in pairs if explained["title"] in pair for t in pair)
        }  # fmt: skip


def test_the_question_travels_without_its_answer(study):
    now = study.act("ready").json()
    assert now["step"] == "recall" and now["explain"] is None
    assert not keys_in(now) & FORBIDDEN, keys_in(now) & FORBIDDEN


@pytest.mark.parametrize("kind", ["continue", "park", "ready"])
def test_recall_cannot_be_skipped(study, kind):
    study.act("ready")
    refused = study.act(kind)
    assert (refused.status_code, refused.json()["code"]) == (409, "wrong_step")


def test_a_wrong_answer_shows_the_solution_then_explains_again(study, owner):
    study.act("ready")
    asked = study.now["question"]["id"]
    now = study.act("answer", answer={"text": "برنامج لتحرير الصور"}).json()
    assert (now["step"], now["feedback"]["verdict"], now["outcome"]) == ("feedback", "incorrect", "again")
    assert now["feedback"]["solution"] and now["feedback"]["sources"][0]["quote"]
    now = study.act("continue").json()
    assert now["step"] == "repair" and now["repair"]["text"] != ""
    now = study.act("ready").json()
    assert now["step"] == "recall" and now["question"]["id"] != asked


def test_a_mix_up_names_the_other_concept(study, owner):
    study.act("ready")
    for _ in range(8):
        kind, options, answer, _ = study.question(owner)
        if kind == "choice":
            wrong = next(o for o in options if o["id"] != answer["option"])
            now = study.act("answer", answer={"option": wrong["id"]}).json()
            assert now["feedback"]["error_type"] == "confusion"
            assert now["feedback"]["confused_with"]["title"]
            return
        study.act("answer", answer={"text": ""})
        study.act("continue")
        study.act("ready")
    raise AssertionError("no multiple choice question was asked")


def test_a_right_answer_grows_the_leaf(study, owner):
    study.act("ready")
    now = study.act("answer", answer=study.right(owner)).json()
    assert now["growth"]["before"] == 0 and now["growth"]["after"] > 0.5


def test_i_do_not_know_is_an_honest_answer(study):
    study.act("ready")
    now = study.act("answer", answer={"text": "مش عارف"}).json()
    assert now["feedback"]["verdict"] == "blank" and now["outcome"] == "again"


def test_a_repeated_request_changes_nothing(study, student, owner):
    study.act("ready")
    body = {
        "client_id": "same-request",
        "version": study.now["version"],
        "kind": "answer",
        "answer": {"text": "لا أعرف"},
    }
    path = f"/study-sessions/{study.now['id']}/actions"
    first, second = student.post(path, body), student.post(path, body)
    assert first.json() == second.json()
    with owner.connect() as db:
        count = db.scalar(text("select count(*) from attempts where context_id = :s"), {"s": study.now["id"]})
    assert count == 1


def test_an_outdated_screen_is_told_so(study):
    old = study.now["version"]
    study.act("ready")
    study.now = {**study.now, "version": old}
    refused = study.act("answer", answer={"text": "x"})
    assert (refused.status_code, refused.json()["code"]) == (409, "out_of_date")


def test_it_resumes_on_another_device_at_the_same_question(study, student, browser, lesson):
    study.act("ready")
    other = browser().login(student.email)
    resumed = other.post(f"/lessons/{lesson['id']}/sessions", {}).json()
    assert (resumed["id"], resumed["step"]) == (study.now["id"], "recall")
    assert resumed["question"] == study.now["question"]


def test_three_failures_allow_leaving_a_part_for_tomorrow(study):
    study.act("ready")
    for attempt in range(3):
        now = study.act("answer", answer={"text": "مش عارف"}).json()
        assert now["can_park"] is (attempt == 2)
        if attempt < 2:
            study.act("continue")
            study.act("ready")
    now = study.act("park").json()
    assert (now["step"], now["part"], now["track"][0]["result"]) == ("explain", 1, "parked")


def states(api, subject):
    lesson = api.get(f"/subjects/{subject['id']}/lessons").json()[0]
    assert (lesson["done"], lesson["parked"]) == (lesson["states"].count("done"), lesson["states"].count("parked"))
    return lesson["status"], lesson["states"]


def test_a_lesson_counts_each_part_by_its_latest_result(study, student, subject, lesson, owner):
    parts = len(lesson["concepts"])
    assert parts > 1
    assert states(student, subject) == ("active", ["now", *["left"] * (parts - 1)])
    for _ in range(3):
        study.act("ready")
        if study.act("answer", answer={"text": "مش عارف"}).json()["can_park"]:
            break
        study.act("continue")
    study.act("park")
    assert states(student, subject) == ("active", ["parked", "now", *["left"] * (parts - 2)])
    study.finish(owner)
    assert states(student, subject) == ("completed", ["parked", *["done"] * (parts - 1)])
    # Coming back for the one that was left does not forget the others.
    again = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {"only_parked": True}).json())
    assert len(again.now["track"]) == 1
    assert states(student, subject) == ("active", ["now", *["done"] * (parts - 1)])
    again.finish(owner)
    assert states(student, subject) == ("completed", ["done"] * parts)


def test_a_lesson_can_begin_at_a_chosen_part_and_is_not_finished_by_it(student, subject, lesson, owner):
    parts = len(lesson["concepts"])
    opened = student.post(f"/lessons/{lesson['id']}/sessions", {"at": 1})
    assert opened.status_code == 201
    study = Study(student, opened.json())
    assert [t["title"] for t in study.now["track"]] == lesson["concepts"][1:]
    # The chosen part asks before it lets anyone pass, as any other.
    assert study.act("continue").status_code == 409
    study.finish(owner)
    assert states(student, subject) == ("active", ["left", *["done"] * (parts - 1)])
    # Going on takes what is left, and nothing twice.
    rest = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    assert [t["title"] for t in rest.now["track"]] == lesson["concepts"][:1]
    rest.finish(owner)
    assert states(student, subject) == ("completed", ["done"] * parts)
    assert student.post(f"/lessons/{lesson['id']}/sessions", {"at": 99}).status_code == 422


def test_finishing_a_lesson_schedules_its_reviews_and_updates_mastery(study, student, subject, owner):
    done = study.finish(owner)
    assert done["status"] == "completed"
    assert {t["result"] for t in done["track"]} == {"passed"}
    assert len(done["summary"]["reviews"]) == len(done["track"])
    with owner.connect() as db:
        cards, seen = db.execute(
            text(
                "select (select count(*) from cards where user_id = :u), (select count(*) from mastery where user_id = :u and answers > 0)"
            ),
            {"u": student.user_id},
        ).one()
    assert cards == seen == len(done["track"])
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    assert lesson["status"] == "completed"


def test_the_learner_can_show_they_said_it_differently(study, owner):
    study.act("ready")
    assert study.question(owner)[0] == "short"
    now = study.act("answer", answer={"text": "حاجة بتخلي الأجهزة تكلم بعضها"}).json()
    assert now["outcome"] == "again" and now["feedback"]["can_claim"]
    points = [p["id"] for p in now["feedback"]["missing"]]
    now = study.act("claim", claimed=points).json()
    assert now["outcome"] == "passed" and now["feedback"]["claimed"] is True


def test_a_session_is_private_even_inside_an_institute(study, browser):
    stranger = browser().register()
    assert stranger.get(f"/study-sessions/{study.now['id']}").status_code == 404
    assert stranger.post(f"/study-sessions/{study.now['id']}/actions", {
        "client_id": "stranger-1", "version": 1, "kind": "ready"}).status_code == 404  # fmt: skip


def test_reading_the_file_again_keeps_lessons_and_progress(study, student, subject, lesson, owner):
    study.act("ready")
    document = student.get(f"/subjects/{subject['id']}/documents").json()[0]
    student.post(f"/documents/{document['id']}/reprocess")
    run_due()
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    assert lesson["id"] in {x["id"] for x in lessons} and len(lessons) == 2
    assert student.get(f"/study-sessions/{study.now['id']}").json()["question"] == study.now["question"]


def test_a_file_without_definitions_makes_no_lesson(student):
    subject = student.post("/subjects", {"title": "فارغ"}).json()
    upload(student, subject["id"], "exam.pdf", kind="exam")
    run_due()
    assert student.get(f"/subjects/{subject['id']}/lessons").json() == []


NEW_SUBJECTS = {"kab", "linux", "advanced-databases", "wan", "applied-labs", "office-apps"}
OLD_SUBJECTS = {
    "switching", "visual-basic", "technical-reports", "processors", "computer-services", "windows", "databases",
}  # fmt: skip


def test_a_learner_is_offered_the_six_subjects_and_none_of_the_old_ones(student, monkeypatch):
    monkeypatch.setattr(get_settings(), "old_starters", False)
    assert {s["slug"] for s in student.get("/starters").json()} == NEW_SUBJECTS
    for slug in OLD_SUBJECTS:
        assert student.post(f"/starters/{slug}", {}).status_code == 404
    assert student.get("/subjects").json() == []


def test_who_already_has_an_old_subject_keeps_it_and_can_bring_it_back(student, monkeypatch):
    had = student.post("/starters/switching", {}).json()
    monkeypatch.setattr(get_settings(), "old_starters", False)
    offered = {s["slug"]: s["subject_id"] for s in student.get("/starters").json()}
    assert set(offered) == NEW_SUBJECTS | {"switching"} and offered["switching"] == had["id"]
    assert student.patch(f"/subjects/{had['id']}", {"archived": True}).status_code == 200
    assert student.post("/starters/switching", {}).json()["id"] == had["id"]


@pytest.mark.parametrize("slug", sorted(NEW_SUBJECTS))
def test_a_new_subject_can_be_studied_and_names_its_page(student, slug):
    subject = student.post(f"/starters/{slug}", {}).json()
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    assert len(lessons) >= 3
    session = student.post(f"/lessons/{lessons[0]['id']}/sessions", {}).json()
    source = session["explain"]["sources"][0]
    assert source["origin"] == "lecture" and source["page"] >= 1 and source["document_id"] is None


def test_starter_content_is_opt_in_and_says_who_wrote_it(student):
    offered = student.get("/starters").json()
    assert {s["slug"] for s in offered} == NEW_SUBJECTS | OLD_SUBJECTS
    assert student.get("/subjects").json() == []
    added = student.post("/starters/switching", {}).json()
    assert added["origin"] == "starter"
    assert student.post("/starters/switching", {}).json()["id"] == added["id"]
    lessons = student.get(f"/subjects/{added['id']}/lessons").json()
    assert lessons and all(x["origin"] == "starter" for x in lessons)
    session = student.post(f"/lessons/{lessons[0]['id']}/sessions", {}).json()
    source = session["explain"]["sources"][0]
    assert source["document_id"] is None and source["origin"] == "ascend"


def test_only_authors_edit_lessons(student, browser, lesson, owner):
    detail = student.get(f"/lessons/{lesson['id']}").json()
    part = detail["parts"][0]
    changed = student.patch(f"/segments/{part['id']}", {"explanation": "شرح جديد كتبه صاحب المادة."})
    assert changed.status_code == 200 and changed.json()["method"] == "authored"
    assert browser().register().patch(f"/segments/{part['id']}", {"explanation": "x"}).status_code == 404


def test_an_edited_part_keeps_what_the_file_said(student, browser, lesson, subject):
    def part():
        return student.get(f"/lessons/{lesson['id']}").json()["parts"][0]

    before = part()
    assert (before["edited"], before["method"]) == (False, "extracted")
    path = f"/segments/{before['id']}"
    assert student.patch(path, {"explanation": "شرحي أنا"}).json()["edited"] is True
    student.patch(path, {"explanation": "شرحي أنا، مرة تانية", "example": "مثال"})
    assert (part()["explanation"], part()["edited"]) == ("شرحي أنا، مرة تانية", True)
    # A stranger cannot put it back, and whoever may gets the first words again, not the first edit.
    assert browser().register().post(f"{path}/restore").status_code == 404
    assert student.post(f"{path}/restore").json() == before == part()
    # There is nothing more to put back.
    assert student.post(f"{path}/restore").status_code == 409


def test_an_empty_character_copied_from_a_pdf_is_left_out(student, lesson):
    """PostgreSQL cannot hold it, and the writer cannot see it."""
    made = student.post("/notes", {"lesson_id": lesson["id"], "body": "أول\0 سطر"})
    assert made.status_code == 201
    assert [n["body"] for n in student.get("/notes", params={"lesson_id": lesson["id"]}).json()] == ["أول سطر"]


def test_notes_belong_to_their_writer(student, browser, lesson):
    made = student.post("/notes", {"lesson_id": lesson["id"], "body": "فكرة مهمة"})
    assert made.status_code == 201
    note = made.json()
    assert student.patch(f"/notes/{note['id']}", {"body": "فكرة أوضح"}).json()["body"] == "فكرة أوضح"
    assert [n["id"] for n in student.get("/notes", params={"lesson_id": lesson["id"]}).json()] == [note["id"]]
    assert browser().register().patch(f"/notes/{note['id']}", {"body": "x"}).status_code == 404
    assert student.delete(f"/notes/{note['id']}").status_code == 204
