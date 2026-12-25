from datetime import timedelta
from itertools import pairwise

import pytest
from helpers import FORBIDDEN, Study, keys_in, study_material
from sqlalchemy import text

from ascend.core.db import utcnow
from ascend.core.jobs import run_due


@pytest.fixture
def subject(student):
    return study_material(student)


def stored(owner, question_id):
    with owner.connect() as db:
        return db.execute(
            text("select kind, options, answer, concept_id from questions where id = :i"), {"i": question_id}
        ).one()


def right(owner, question):
    kind, _, answer, _ = stored(owner, question["id"])
    if kind == "short":
        return {"text": ". ".join((p.get("any") or [p["text"]])[0] for p in answer["points"])}
    if kind == "cloze":
        return {"text": answer["accept"][0]}
    if kind == "numeric":
        return {"text": str(answer["value"])}
    return {k: v for k, v in answer.items() if k in ("option", "options", "value", "order")}


def practise(api, subject, recent=()):
    return api.post("/practice/next", {"subject_id": subject["id"], "recent": list(recent)}).json()


# --- what a screen may show ------------------------------------------------------


def test_the_recall_screen_never_shows_the_term_it_asks_for(student, subject, owner):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    study.act("ready")
    for _ in range(9):
        now = study.now
        assert now["track"][now["part"]]["title"] == "" and now["lesson_title"] == ""
        study.act("answer", answer={"text": ""})
        study.act("continue")
        study.act("ready")


# --- practice --------------------------------------------------------------------


def test_practice_asks_without_revealing_anything(student, subject):
    question = practise(student, subject)["question"]
    assert not keys_in(question) & FORBIDDEN


def test_practice_moves_between_concepts_and_does_not_repeat(student, subject, owner):
    seen, concepts = [], []
    for n in range(8):
        question = practise(student, subject, seen)["question"]
        assert question["id"] not in seen
        seen.append(question["id"])
        concepts.append(stored(owner, question["id"])[3])
        student.post("/practice/answers", {
            "question_id": question["id"], "client_id": f"practice-{n}", "answer": right(owner, question)})  # fmt: skip
    assert all(a != b for a, b in pairwise(concepts))


def test_an_answer_is_marked_explained_and_changes_mastery(student, subject, owner):
    question = practise(student, subject)["question"]
    body = {
        "question_id": question["id"],
        "client_id": "first-answer",
        "answer": right(owner, question),
        "confidence": 3,
    }
    result = student.post("/practice/answers", body).json()
    assert result["feedback"]["verdict"] == "correct" and result["feedback"]["sources"]
    assert result["mastery"]["after"] > result["mastery"]["before"]
    again = student.post("/practice/answers", body).json()
    assert again["feedback"]["attempt_id"] == result["feedback"]["attempt_id"]
    with owner.connect() as db:
        assert db.scalar(text("select answers from mastery where user_id = :u"), {"u": student.user_id}) == 1


def test_an_empty_bank_says_so(student):
    empty = student.post("/subjects", {"title": "جديدة"}).json()
    response = student.post("/practice/next", {"subject_id": empty["id"]})
    assert response.json()["question"] is None


def test_questions_get_harder_or_easier_with_real_answers(student, subject, owner):
    question = practise(student, subject)["question"]
    with owner.connect() as db:
        before = db.scalar(text("select rating from questions where id = :i"), {"i": question["id"]})
    student.post("/practice/answers", {"question_id": question["id"], "client_id": "miss-it", "answer": {"text": ""}})
    with owner.connect() as db:
        after, seen = db.execute(
            text("select rating, answers_seen from questions where id = :i"), {"i": question["id"]}
        ).one()
    assert after > before and seen == 1


# --- question bank ----------------------------------------------------------------


def test_an_author_writes_checks_and_retires_questions(student, subject):
    graph = student.get(f"/subjects/{subject['id']}/graph").json()
    concept = graph["nodes"][0]["id"]
    body = {
        "concept_id": concept, "kind": "choice", "stem": "أي طبقة يعمل فيها السويتش؟", "explanation": "الطبقة الثانية.",
        "options": [{"id": "a", "text": "الثانية"}, {"id": "b", "text": "الثالثة"}, {"id": "c", "text": "السابعة"}],
        "answer": {"option": "a"}, "difficulty": 2,
    }  # fmt: skip
    made = student.post(f"/subjects/{subject['id']}/questions", body)
    assert made.status_code == 201, made.text
    broken = student.post(
        f"/subjects/{subject['id']}/questions", {**body, "stem": "سؤال آخر", "answer": {"option": "z"}}
    )
    assert (broken.status_code, broken.json()["code"]) == (422, "question_incomplete")
    assert student.post(f"/subjects/{subject['id']}/questions", body).status_code == 409
    listed = student.get(f"/subjects/{subject['id']}/questions", params={"origin": "teacher"}).json()
    assert listed["total"] == 1 and listed["items"][0]["answer"] == {"option": "a"}
    retired = student.post(f"/questions/{made.json()['id']}/report", {"reason": "صياغة غير واضحة"})
    assert retired.json()["status"] == "rejected"


# --- exam simulator ---------------------------------------------------------------


def build(api, subject, **options):
    body = {"subject_id": subject["id"], "minutes": 20, "count": 8, **options}
    response = api.post("/exams", body)
    assert response.status_code == 201, response.text
    return response.json()


def begin(api, exam):
    return api.post(f"/exams/{exam['id']}/attempts").json()


def test_an_exam_runs_on_the_servers_clock(student, subject):
    exam = build(student, subject)
    paper = begin(student, exam)
    assert paper["status"] == "running" and len(paper["questions"]) == exam["questions"] == 8
    assert 1190 <= paper["remaining_seconds"] <= 1200
    assert not keys_in(paper["questions"]) & FORBIDDEN and paper["result"] is None
    assert begin(student, exam)["id"] == paper["id"]


def test_saved_answers_survive_and_are_marked_on_submission(student, subject, owner, browser):
    paper = begin(student, build(student, subject))
    answers = {q["id"]: right(owner, q) for q in paper["questions"][:6]}
    saved = student.put(
        f"/exam-attempts/{paper['id']}/answers", {"answers": answers, "flags": [paper["questions"][6]["id"]]}
    )
    assert saved.status_code == 200
    elsewhere = browser().login(student.email).get(f"/exam-attempts/{paper['id']}").json()
    assert set(elsewhere["answers"]) == set(answers) and len(elsewhere["flags"]) == 1
    result = student.post(f"/exam-attempts/{paper['id']}/submit").json()["result"]
    assert result["score"] == pytest.approx(6) and result["max_score"] == 8
    assert result["unanswered"] == 2
    assert sum(c["questions"] for c in result["by_concept"]) == 8
    assert len(result["items"]) == 8 and result["items"][0]["feedback"]["solution"]
    again = student.post(f"/exam-attempts/{paper['id']}/submit").json()["result"]
    assert again["score"] == result["score"]
    with owner.connect() as db:
        count = db.scalar(text("select count(*) from attempts where context_id = :i"), {"i": paper["id"]})
    assert count == 6


def test_an_answer_with_an_empty_character_is_saved_and_marked(student, subject):
    paper = begin(student, build(student, subject))
    question = paper["questions"][0]["id"]
    saved = student.put(f"/exam-attempts/{paper['id']}/answers", {"answers": {question: {"text": "802\0.1Q"}}})
    assert saved.status_code == 200
    assert student.get(f"/exam-attempts/{paper['id']}").json()["answers"][question]["text"] == "802.1Q"
    assert student.post(f"/exam-attempts/{paper['id']}/submit").status_code == 200


def make_overdue(owner, attempt_id):
    with owner.begin() as db:
        db.execute(
            text("update exam_attempts set due_at = :t, started_at = :s where id = :i"),
            {"t": utcnow() - timedelta(minutes=2), "s": utcnow() - timedelta(minutes=22), "i": attempt_id},
        )
        db.execute(text("update jobs set run_after = now() where kind = 'close_exam'"))


def test_the_deadline_closes_the_exam_even_if_the_browser_is_shut(student, subject, owner):
    paper = begin(student, build(student, subject))
    first = paper["questions"][0]
    student.put(f"/exam-attempts/{paper['id']}/answers", {"answers": {first["id"]: right(owner, first)}, "flags": []})
    make_overdue(owner, paper["id"])
    run_due()
    with owner.connect() as db:
        status, score = db.execute(
            text("select status, score from exam_attempts where id = :i"), {"i": paper["id"]}
        ).one()
    assert (status, score) == ("expired", 1.0)


def test_nothing_is_accepted_after_the_deadline(student, subject, owner):
    paper = begin(student, build(student, subject))
    make_overdue(owner, paper["id"])
    first = paper["questions"][0]
    late = student.put(f"/exam-attempts/{paper['id']}/answers", {"answers": {first["id"]: {"text": "x"}}, "flags": []})
    assert (late.status_code, late.json()["code"]) == (409, "exam_closed")
    assert student.get(f"/exam-attempts/{paper['id']}").json()["status"] == "expired"


def test_an_exam_without_a_clock_waits_until_it_is_handed_in(student, subject, owner):
    exam = build(student, subject, minutes=None)
    paper = begin(student, exam)
    assert (exam["minutes"], paper["due_at"], paper["remaining_seconds"]) == (None, None, None)
    with owner.begin() as db:
        assert db.scalar(text("select count(*) from jobs where payload->>'attempt_id' = :i"), {"i": paper["id"]}) == 0
        db.execute(
            text("update exam_attempts set started_at = now() - interval '9 days' where id = :i"), {"i": paper["id"]}
        )
    run_due()
    first = paper["questions"][0]
    saved = student.put(
        f"/exam-attempts/{paper['id']}/answers", {"answers": {first["id"]: right(owner, first)}, "flags": []}
    )
    assert (saved.status_code, saved.json()["remaining_seconds"]) == (200, None)
    assert begin(student, exam)["id"] == paper["id"]
    done = student.post(f"/exam-attempts/{paper['id']}/submit").json()
    # How long it lay open says nothing about the learner.
    assert (done["status"], done["result"]["score"], done["result"]["minutes_used"]) == ("submitted", 1.0, None)


def test_an_exam_says_what_its_questions_were_made_from(student, subject):
    assert build(student, subject)["made_of"] == {"extracted": 8, "teacher": 0, "starter": 0}


def test_answers_to_foreign_questions_are_ignored(student, subject):
    paper = begin(student, build(student, subject))
    stranger = "00000000-0000-7000-8000-000000000001"
    student.put(f"/exam-attempts/{paper['id']}/answers", {"answers": {stranger: {"text": "x"}}, "flags": [stranger]})
    now = student.get(f"/exam-attempts/{paper['id']}").json()
    assert now["answers"] == {} and now["flags"] == []


def test_a_small_bank_gives_a_shorter_exam_and_says_so(student, subject):
    exam = build(student, subject, count=60)
    assert exam["requested"] == 60 and 8 <= exam["questions"] < 60


def test_an_exam_attempt_belongs_to_one_learner(student, subject, browser):
    paper = begin(student, build(student, subject))
    stranger = browser().register()
    assert stranger.get(f"/exam-attempts/{paper['id']}").status_code == 404
    assert stranger.post(f"/exam-attempts/{paper['id']}/submit").status_code == 404
