"""What stands behind a number: the answers it was worked out from, and where the idea is taught."""

from datetime import datetime

import pytest
from helpers import Study, study_material
from sqlalchemy import text

from ascend.analytics.mastery import Belief, observe


@pytest.fixture
def subject(student):
    return study_material(student)


def bank(owner, api):
    with owner.connect() as db:
        return db.execute(
            text(
                "select id, kind, answer, concept_id, stem from questions where tenant_id = :t order by concept_id, id"
            ),
            {"t": api.tenant_id},
        ).all()


def crowded(rows):
    by = {}
    for q in rows:
        by.setdefault(q.concept_id, []).append(q)
    return next(x for x in by.values() if len(x) >= 3)


def right(q):
    a = q.answer
    return {
        "choice": lambda: {"option": a["option"]}, "boolean": lambda: {"value": a["value"]}, "numeric": lambda: {"text": str(a["value"])},
        "cloze": lambda: {"text": a["accept"][0]}, "short": lambda: {"text": ". ".join((p.get("any") or [p["text"]])[0] for p in a["points"])},
        "order": lambda: {"order": a["order"]},
    }[q.kind]()  # fmt: skip


def reply(api, q, given, n, confidence=2):
    body = {"question_id": str(q.id), "client_id": f"evidence-{n:04d}", "answer": given, "confidence": confidence}
    response = api.post("/practice/answers", body)
    assert response.status_code == 200, response.text


def test_nothing_known_is_not_a_nought(student, subject):
    concept = student.get(f"/subjects/{subject['id']}/plant").json()["leaves"][0]["concept_id"]
    found = student.get(f"/concepts/{concept}/evidence").json()
    assert found["leaf"]["level"] == "new" and found["leaf"]["answers"] == 0
    assert found["answers"] == [] and found["correct"] == 0


def test_the_number_can_be_worked_out_again_from_what_is_shown(student, subject, owner):
    """Practice, an exam that weighs more, and a review of a card: every one of them is there, with its weight."""
    own = crowded(bank(owner, student))
    concept = str(own[0].concept_id)
    reply(student, own[0], {"text": "كلام"} if own[0].kind != "choice" else {"option": "none"}, 1)
    reply(student, own[1], right(own[1]), 2)
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": None, "count": 60}).json()
    paper = student.post(f"/exams/{exam['id']}/attempts").json()
    rows = {str(q.id): q for q in bank(owner, student)}
    answers = {q["id"]: right(rows[q["id"]]) for q in paper["questions"] if str(rows[q["id"]].concept_id) == concept}
    student.put(f"/exam-attempts/{paper['id']}/answers", {"answers": answers, "flags": []})
    student.post(f"/exam-attempts/{paper['id']}/submit")
    card = next((c for c in student.get("/reviews/queue", params={"horizon_days": 7}).json()["cards"] if c["concept_id"] == concept), None)  # fmt: skip
    if card:
        now = datetime.now().astimezone().isoformat()
        student.post("/reviews", {"reviews": [{"card_id": card["id"], "client_id": "one-look", "grade": 2, "reviewed_at": now}]})  # fmt: skip
    found = student.get(f"/concepts/{concept}/evidence").json()
    assert {"practice", "exam"} <= {a["context"] for a in found["answers"]}
    assert found["answers"] == sorted(found["answers"], key=lambda a: a["at"], reverse=True)
    belief = Belief()
    for a in reversed(found["answers"]):
        belief = observe(belief, a["score"], datetime.fromisoformat(a["at"]), a["context"], a["guessed"])
    assert belief.answers == found["leaf"]["answers"] == len(found["answers"])
    assert round(belief.mean, 3) == pytest.approx(found["leaf"]["mastery"], abs=0.002)
    assert found["correct"] == sum(a["verdict"] == "correct" for a in found["answers"])


def test_evidence_says_where_the_idea_is_taught_and_what_it_stands_on(student, subject, owner):
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    graph = student.get(f"/subjects/{subject['id']}/graph").json()
    link = next(x for x in graph["links"] if x["relation"] == "prerequisite")
    found = student.get(f"/concepts/{link['to_id']}/evidence").json()
    needs = [x for x in found["links"] if x["role"] == "needs"]
    assert link["from_id"] in [x["concept"]["id"] for x in needs] and all(x["level"] == "new" for x in needs)
    back = student.get(f"/concepts/{link['from_id']}/evidence").json()
    assert link["to_id"] in [x["concept"]["id"] for x in back["links"] if x["role"] == "opens"]
    assert found["subject"]["id"] == subject["id"] and {x["id"] for x in found["lessons"]} <= {x["id"] for x in lessons}
    assert found["lessons"] and all(x["part"] >= 1 for x in found["lessons"])
    assert found["sources"] and found["questions"] >= 1


def test_what_was_asked_is_shown_and_what_was_right_is_not(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": ""}, 1)
    raw = student.get(f"/concepts/{own[0].concept_id}/evidence")
    [seen] = raw.json()["answers"]
    assert seen["stem"] == own[0].stem and seen["verdict"] == "blank"
    assert not {"answer", "given", "matched", "missing", "options"} & set(seen)


def test_the_evidence_of_one_learner_is_not_for_another(student, subject, browser):
    concept = student.get(f"/subjects/{subject['id']}/plant").json()["leaves"][0]["concept_id"]
    assert browser().register().get(f"/concepts/{concept}/evidence").status_code == 404


def test_a_level_page_goes_from_subject_to_lesson_to_concept(student, subject, owner):
    lessons = student.get(f"/subjects/{subject['id']}/lessons").json()
    found = student.get("/insights", params={"subject_id": subject["id"]}).json()
    assert [x["id"] for x in found["lessons"]] == [x["id"] for x in lessons]
    leaves = {x["concept_id"] for x in found["leaves"]}
    assert all(set(x["concepts"]) <= leaves and x["concepts"] for x in found["lessons"])


def test_the_next_step_is_of_this_subject_and_says_why(student, subject, owner):
    other = student.post("/starters/databases").json()
    # Nothing studied: the first lesson of each, and not the first lesson of whichever subject is older.
    for one in (subject, other):
        first = student.get(f"/subjects/{one['id']}/lessons").json()[0]
        step = student.get("/insights", params={"subject_id": one["id"]}).json()["next"]
        assert (step["kind"], step["subject_id"], step["lesson_id"]) == ("start_lesson", one["id"], first["id"])
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    # A question that is answered in words. A wrong "true or false" names another idea, and that is the next test.
    own = next(q for q in bank(owner, student) if q.kind in ("short", "cloze"))
    for n in range(6):
        reply(student, own, {"text": "كلام تاني"}, 20 + n)
    step = student.get("/insights", params={"subject_id": subject["id"]}).json()["next"]
    assert step["kind"] in ("weak_concept", "weak_prerequisite") and step["concepts"][0]["id"] == str(own.concept_id)
    assert step["evidence"]["answers"] >= 6 and step["evidence"]["mastery"] < 0.5


def test_two_ideas_that_were_taken_for_each_other_are_the_next_step(student, subject, owner):
    mixed = next(q for q in bank(owner, student) if q.kind == "boolean")
    for n in range(2):
        reply(student, mixed, {"value": not mixed.answer["value"]}, 40 + n)
    step = student.get("/insights", params={"subject_id": subject["id"]}).json()["next"]
    assert (step["kind"], step["evidence"]) == ("fix_confusion", {"times": 2})
    assert len(step["concepts"]) == 2 and step["concepts"][0]["id"] == str(mixed.concept_id)


def test_an_exam_that_was_handed_in_empty_says_so(student, subject):
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": None, "count": 5}).json()
    paper = student.post(f"/exams/{exam['id']}/attempts").json()
    student.post(f"/exam-attempts/{paper['id']}/submit")
    [point] = student.get("/insights", params={"subject_id": subject["id"]}).json()["exams"]
    assert (point["ratio"], point["answered"], point["questions"]) == (0, 0, len(paper["questions"]))


def test_a_source_carries_the_name_of_its_file_wherever_it_is_shown(student, subject, owner):
    """A page number without the name of its file sends nobody anywhere."""
    [guide] = student.get(f"/subjects/{subject['id']}/documents").json()
    nodes = [n for n in student.get(f"/subjects/{subject['id']}/graph").json()["nodes"] if n["sources"]]
    assert nodes and all(x["title"] == guide["title"] and x["page"] for n in nodes for x in n["sources"])
    assert student.get(f"/concepts/{nodes[0]['id']}/evidence").json()["sources"][0]["title"] == guide["title"]
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    card = next(c for c in student.get("/reviews/queue", params={"horizon_days": 7}).json()["cards"] if c["sources"])
    assert (card["sources"][0]["title"], card["sources"][0]["quote"]) == (guide["title"], "")
    back = student.post(f"/cards/{card['id']}/turn", {"how": "said"}).json()
    assert back["sources"][0]["title"] == guide["title"]
