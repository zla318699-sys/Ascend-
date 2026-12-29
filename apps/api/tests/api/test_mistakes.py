"""The mistake notebook, the session that puts mistakes right, and how ready someone is for an exam."""

import itertools

import pytest
from helpers import study_material
from sqlalchemy import event, text

from ascend.assessment.models import Attempt


@pytest.fixture
def subject(student):
    return study_material(student)


def bank(owner, api):
    with owner.connect() as db:
        return db.execute(
            text(
                "select id, kind, options, answer, concept_id from questions "
                "where tenant_id = :t and status = 'verified' order by concept_id, id"
            ),
            {"t": api.tenant_id},
        ).all()


def right(q):
    a = q.answer
    return {
        "choice": lambda: {"option": a["option"]}, "boolean": lambda: {"value": a["value"]}, "numeric": lambda: {"text": str(a["value"])},
        "cloze": lambda: {"text": a["accept"][0]}, "short": lambda: {"text": ". ".join((p.get("any") or [p["text"]])[0] for p in a["points"])},
        "order": lambda: {"order": a["order"]},
    }[q.kind]()  # fmt: skip


def reply(api, q, given, n):
    body = {"question_id": str(q.id), "client_id": f"mistake-{n:04d}", "answer": given, "confidence": 2}
    response = api.post("/practice/answers", body)
    assert response.status_code == 200, response.text
    return response.json()


def crowded(rows):
    """A concept with at least three questions, and its questions."""
    by = {}
    for q in rows:
        by.setdefault(q.concept_id, []).append(q)
    return next(x for x in by.values() if len(x) >= 3)


def test_an_empty_notebook_is_empty_and_not_an_error(student):
    found = student.get("/mistakes").json()
    assert found == {"open": 0, "healing": 0, "fixed": 0, "causes": [], "items": [], "locked": False}


def test_a_mistake_is_kept_by_concept_with_its_cause_and_its_source(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": "مش عارف"} if own[0].kind != "choice" else {"option": "nothing"}, 1)
    found = student.get("/mistakes", params={"subject_id": subject["id"]}).json()
    assert (found["open"], found["healing"], found["fixed"]) == (1, 0, 0)
    item = found["items"][0]
    assert item["concept"]["id"] == str(own[0].concept_id) and item["state"] == "open" and item["times"] == 1
    assert item["subject"]["id"] == subject["id"]
    # The list says what went wrong. The question and what would have been right come only when they are asked for.
    assert not {"question", "feedback"} & set(item)
    seen = student.get(f"/mistakes/{item['concept']['id']}").json()
    assert seen["question"]["id"] == str(own[0].id) and seen["feedback"]["verdict"] in ("incorrect", "blank")
    assert seen["feedback"]["sources"] and seen["others"] == len(own) - 1
    assert sum(c["count"] for c in found["causes"]) == 1


def test_two_right_answers_on_other_questions_mend_a_mistake(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": ""}, 1)
    reply(student, own[1], right(own[1]), 2)
    assert student.get("/mistakes").json()["items"][0]["state"] == "healing"
    reply(student, own[1], right(own[1]), 3)
    # The same question twice proves that the answer was remembered, not that the idea was understood.
    assert student.get("/mistakes").json()["items"][0]["state"] == "healing"
    reply(student, own[2], right(own[2]), 4)
    found = student.get("/mistakes").json()
    assert found["fixed"] == 1 and found["open"] == found["healing"] == 0
    assert student.get("/mistakes", params={"state": "open"}).json()["items"] == []


def test_a_recovery_session_asks_something_else_on_the_concept_first(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": ""}, 1)
    ask = {"subject_id": subject["id"], "focus": "mistakes", "recent": []}
    first = student.post("/practice/next", ask).json()
    siblings = {str(q.id) for q in own}
    assert first["question"]["id"] in siblings - {str(own[0].id)}
    # Everything it asks is about what went wrong, and the missed question itself does come back.
    asked = []
    while (now := student.post("/practice/next", {**ask, "recent": asked}).json()["question"]) is not None:
        asked.append(now["id"])
    assert set(asked) == siblings and asked.index(str(own[0].id)) > 0


def test_the_missed_question_waits_until_every_other_was_asked(student, subject, owner):
    """Its solution may just have been read, so a right answer to it proves the least."""
    own = crowded(bank(owner, student))
    reply(student, own[1], {"text": ""}, 1)
    ask = {"subject_id": subject["id"], "concept_ids": [str(own[1].concept_id)], "focus": "mistakes"}
    asked = []
    while (now := student.post("/practice/next", {**ask, "recent": asked}).json()["question"]) is not None:
        asked.append(now["id"])
    assert asked[-1] == str(own[1].id) and len(asked) == len(own)


def test_a_reason_comes_with_what_it_rests_on(student, subject, owner):
    """A mix-up names the other idea and how often, and both are put side by side with their sources."""
    choice = next(q for q in bank(owner, student) if q.kind == "choice")
    wrong = next(o for o in choice.options if o["id"] != choice.answer["option"])
    for n in range(2):
        reply(student, choice, {"option": wrong["id"]}, n)
    [item] = student.get("/mistakes").json()["items"]
    assert item["why"]["kind"] == "mix_up" and item["why"]["evidence"]["times"] == 2
    seen = student.get(f"/mistakes/{item['concept']['id']}").json()
    assert [x["concept"]["id"] for x in seen["sides"]] == [item["concept"]["id"], item["why"]["concept"]["id"]]
    assert all(x["concept"]["summary"] and x["source"] for x in seen["sides"])
    assert seen["repair"]["text"]


def test_one_answer_is_not_a_reason(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": ""}, 1)
    [item] = student.get("/mistakes").json()["items"]
    assert item["cause"] == "blank" and item["why"] == {"kind": "new_idea", "concept": None, "evidence": {"answers": 1}}


def test_a_long_record_is_not_read_whole_to_show_a_page(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": ""}, 1)
    with owner.begin() as db:
        # The same answer on each of sixty days before: somebody who has been here all summer.
        db.execute(
            text(
                "insert into attempts select (jsonb_populate_record(null::attempts, to_jsonb(a) || jsonb_build_object("
                "'id', gen_random_uuid(), 'client_id', 'old-' || g, 'created_at', a.created_at - make_interval(days => g)))).* "
                "from attempts a, generate_series(1, 60) g where a.tenant_id = :t"
            ),
            {"t": student.tenant_id},
        )
    read = []

    def note(*_):
        read.append(1)

    event.listen(Attempt, "load", note)
    try:
        [item] = student.get("/mistakes").json()["items"]
    finally:
        event.remove(Attempt, "load", note)
    # The reason looks at the last eight answers, so eight are read, and not sixty-one.
    assert item["times"] == 61 and item["why"]["evidence"] and len(read) <= 8


def test_what_exams_ask_most_comes_first_and_says_so(student, subject, owner):
    rows = bank(owner, student)
    often, seldom = rows[0], next(q for q in rows if q.concept_id != rows[0].concept_id)
    with owner.begin() as db:
        db.execute(text("update concepts set exam_hits = 0"))
        db.execute(text("update concepts set exam_hits = 4 where id = :c"), {"c": often.concept_id})
    for n in range(3):
        reply(student, seldom, {"text": ""}, n)
    reply(student, often, {"text": ""}, 9)
    found = student.get("/mistakes").json()["items"]
    assert [x["concept"]["id"] for x in found] == [str(often.concept_id), str(seldom.concept_id)]
    assert [x["asked"] for x in found] == [4, 0]


def test_the_way_from_wrong_to_right_is_kept(student, subject, owner):
    own = crowded(bank(owner, student))
    reply(student, own[0], right(own[0]), 0)
    reply(student, own[0], {"text": ""}, 1)
    reply(student, own[1], right(own[1]), 2)
    reply(student, own[1], right(own[1]), 3)
    reply(student, own[2], right(own[2]), 4)
    seen = student.get(f"/mistakes/{own[0].concept_id}").json()
    # From the first mistake on, oldest first, each with which of the questions it was.
    assert [(x["verdict"], x["question"]) for x in seen["history"]] == [
        ("blank", 1), ("correct", 2), ("correct", 2), ("correct", 3)
    ]  # fmt: skip
    assert seen["state"] == "fixed"


def test_an_idea_without_a_mistake_has_no_page_in_the_notebook(student, subject, owner, browser):
    own = crowded(bank(owner, student))
    assert student.get(f"/mistakes/{own[0].concept_id}").status_code == 404
    reply(student, own[0], {"text": ""}, 1)
    assert student.get(f"/mistakes/{own[0].concept_id}").status_code == 200
    assert browser().register().get(f"/mistakes/{own[0].concept_id}").status_code == 404


def test_a_recovery_session_without_mistakes_has_nothing_to_ask(student, subject):
    found = student.post("/practice/next", {"focus": "mistakes"}).json()
    assert found == {"question": None, "left": 0, "held": 0, "level": "steady"}


def test_the_level_follows_the_last_answers_of_the_sitting(student, subject, owner):
    rows = bank(owner, student)
    ids = []
    for n, q in enumerate(rows[:3]):
        reply(student, q, right(q), n)
        ids.append(str(q.id))
    assert student.post("/practice/next", {"recent": ids}).json()["level"] == "harder"
    for n, q in enumerate(rows[3:5], 10):
        reply(student, q, {"text": ""}, n)
        ids.append(str(q.id))
    assert student.post("/practice/next", {"recent": ids}).json()["level"] == "easier"


@pytest.mark.parametrize("minutes", [10, None])
def test_the_notebook_keeps_its_answers_closed_while_an_exam_runs(student, subject, owner, minutes):
    own = crowded(bank(owner, student))
    reply(student, own[0], {"text": ""}, 1)
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": minutes, "count": 5, "focus": "balanced"}).json()  # fmt: skip
    assert student.post(f"/exams/{exam['id']}/attempts").status_code == 201
    found = student.get("/mistakes").json()
    assert found["locked"] is True and found["open"] == 1
    shut = student.get(f"/mistakes/{found['items'][0]['concept']['id']}").json()
    assert shut["locked"] is True and shut["question"] is None and shut["feedback"] is None
    assert shut["sides"] == [] and shut["repair"] is None and shut["concept"]["summary"] == ""


def test_nobody_reads_the_notebook_of_someone_else(student, subject, owner, browser):
    reply(student, crowded(bank(owner, student))[0], {"text": ""}, 1)
    other = browser().register()
    assert other.get("/mistakes").json()["items"] == []
    assert other.get("/mistakes", params={"subject_id": subject["id"]}).status_code == 404


def test_readiness_is_a_range_with_its_evidence_or_it_says_what_is_missing(student, subject, owner):
    first = student.get("/readiness").json()
    assert len(first) == 1 and first[0]["subject"]["id"] == subject["id"]
    assert first[0]["estimate"] is None and first[0]["answers_needed"] == 8 and first[0]["covered"] == 0
    assert first[0]["answers"] == 0 and {(t["answers"], t["seen"]) for t in first[0]["topics"]} == {(0, False)}
    # The weights of the topics are shares of one whole, the heaviest first.
    weights = [t["weight"] for t in first[0]["topics"]]
    assert weights == sorted(weights, reverse=True) and sum(weights) <= 1.001
    for n, q in enumerate(bank(owner, student)[:9]):
        reply(student, q, right(q), n)
    now = student.get("/readiness").json()[0]
    assert now["answers_needed"] == 0 and now["estimate"]["low"] < now["estimate"]["high"]
    assert 0 < now["covered"] <= 1 and any(t["seen"] for t in now["topics"])
    # Each topic says how many answers its mastery rests on, and all of them are counted.
    assert now["answers"] == 9 and all(t["seen"] == (t["answers"] > 0) for t in now["topics"])


def test_readiness_counts_the_days_to_the_exam_and_puts_it_first(student, subject):
    other = student.post("/starters/databases").json()
    today = student.get("/plan").json()["today"]
    day = f"{int(today[:4]) + 1}{today[4:]}" if not today.endswith("02-29") else f"{int(today[:4]) + 1}-02-28"
    student.post("/milestones", {"subject_id": other["id"], "title": "نهائي", "day": day})
    found = student.get("/readiness").json()
    assert found[0]["subject"]["id"] == other["id"] and found[0]["exam"]["title"] == "نهائي"
    assert found[1]["exam"] is None


def test_insights_look_back_and_ahead(student, subject, owner):
    for n, q in enumerate(bank(owner, student)[:4]):
        reply(student, q, right(q), n)
    found = student.get("/insights", params={"subject_id": subject["id"]}).json()
    assert len(found["calendar"]) == 84 and found["calendar"][-1]["day"] == found["days"][-1]["day"]
    ahead = found["forgetting"]
    assert len(ahead) == 15 and ahead[0]["in_days"] == 0
    assert all(a["recall"] >= b["recall"] for a, b in itertools.pairwise(ahead))
    assert sum(h["answers"] for h in found["hours"]) == 4 and [h["part"] for h in found["hours"]] == [
        "morning", "noon", "evening", "night"
    ]  # fmt: skip


@pytest.mark.parametrize("minutes", [10, None])
def test_a_question_on_an_open_paper_is_not_asked_or_marked_anywhere_else(student, subject, owner, minutes):
    """Otherwise its solution is one page away from the paper."""
    rows = {str(q.id): q for q in bank(owner, student)}
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": minutes, "count": 5}).json()
    paper = student.post(f"/exams/{exam['id']}/attempts").json()
    held = {q["id"] for q in paper["questions"]}
    asked = []
    while (now := student.post("/practice/next", {"subject_id": subject["id"], "recent": asked}).json())["question"]:
        asked.append(now["question"]["id"])
    assert set(asked) == set(rows) - held and now["held"] == len(held)
    one = rows[next(iter(held))]
    body = {"question_id": str(one.id), "client_id": "peek-0001", "answer": right(one)}
    refused = student.post("/practice/answers", body)
    assert (refused.status_code, refused.json()["code"]) == (409, "exam_open")
    # The same in a lesson: another question on the idea where there is one, and none of the paper is marked.
    for lesson in student.get(f"/subjects/{subject['id']}/lessons").json():
        now = student.post(f"/lessons/{lesson['id']}/sessions", {}).json()
        for n in range(20):
            if now["step"] in ("recall", "summary"):
                break
            kind = "ready" if now["step"] in ("explain", "repair") else "continue"
            now = student.post(f"/study-sessions/{now['id']}/actions", {"client_id": f"walk-{lesson['id'][:20]}-{n:02d}", "version": now["version"], "kind": kind}).json()  # fmt: skip
        if now["step"] != "recall":
            continue
        same = {str(q.id) for q in rows.values() if q.concept_id == rows[now["question"]["id"]].concept_id}
        if now["question"]["id"] in held:
            assert same <= held
            answer = {
                "client_id": f"peek-{lesson['id'][:20]}",
                "version": now["version"],
                "kind": "answer",
                "answer": {"text": "x"},
            }
            assert student.post(f"/study-sessions/{now['id']}/actions", answer).json()["code"] == "exam_open"
    # Handing it in opens them again.
    student.post(f"/exam-attempts/{paper['id']}/submit")
    assert student.post("/practice/answers", body).status_code == 200


@pytest.mark.parametrize("questions", [1, 2])
def test_writing_from_memory_is_not_compared_with_the_key_of_an_open_paper(student, subject, owner, questions):
    """Also where an idea has two questions of that kind: either key may count, until both are on the paper."""
    of = itertools.groupby((q for q in bank(owner, student) if q.kind == "short"), key=lambda q: q.concept_id)
    ideas = [group for _, found in of if len(group := list(found)) == questions]
    assert ideas
    with owner.begin() as db:
        for shorts in ideas:
            db.execute(
                text(
                    "insert into cards (id, tenant_id, user_id, subject_id, concept_id, front, back, hint, stage, interval_days, "
                    "lapses, reviews, due_at, suspended, created_at, updated_at) select gen_random_uuid(), tenant_id, :u, subject_id, "
                    "concept_id, '', '', '', 0, 1, 0, 0, now(), false, now(), now() from questions where id = :q"
                ),
                {"u": student.user_id, "q": shorts[0].id},
            )
    cards = {c["concept_id"]: c["id"] for c in student.get("/reviews/queue").json()["cards"]}

    def missing(shorts):
        wrote = {"how": "wrote", "text": "كلام مالوش علاقة"}
        return {
            p["text"]
            for p in student.post(f"/cards/{cards[str(shorts[0].concept_id)]}/turn", wrote).json()["check"]["missing"]
        }

    keys = {shorts[0].concept_id: [{p["text"] for p in q.answer["points"]} for q in shorts] for shorts in ideas}
    for shorts in ideas:
        assert missing(shorts) in keys[shorts[0].concept_id]
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": None, "count": 60}).json()
    paper = student.post(f"/exams/{exam['id']}/attempts").json()
    for shorts in ideas:
        assert {str(q.id) for q in shorts} <= {q["id"] for q in paper["questions"]}
        assert not missing(shorts) & set().union(*keys[shorts[0].concept_id])
