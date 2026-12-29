import json

import pytest
from helpers import Study, study_material
from sqlalchemy import text

from ascend.ai.gateway import Result


@pytest.fixture
def subject(student):
    return study_material(student)


@pytest.fixture
def talk(student, subject):
    return student.post("/tutor/conversations", {"subject_id": subject["id"]}).json()


def say(api, talk, body):
    response = api.post(f"/tutor/conversations/{talk['id']}/messages", {"body": body})
    assert response.status_code == 201, response.text
    return response.json()


class Script:
    available = True

    def __init__(self, *replies):
        self.replies, self.asked = list(replies), []

    def complete(self, request, record=None, skip=frozenset()):
        self.asked.append(request)
        reply = self.replies.pop(0) if self.replies else None
        return Result(request.schema.model_validate(reply), "test", "m", 5, 5, 9) if reply else None

    def second_opinion(self, request, record=None):
        return self.complete(request), self.complete(request)


@pytest.fixture
def models(monkeypatch):
    def use(*replies):
        script = Script(*replies)
        monkeypatch.setattr("ascend.agents.base.get_gateway", lambda: script)
        return script

    return use


def test_without_a_model_the_tutor_quotes_the_file_and_its_page(student, talk):
    reply = say(student, talk, "إيه هو جدول MAC؟")
    assert reply["method"] == "sources" and reply["sources"][0]["page"] == 1
    assert "جدول MAC" in reply["body"]


def test_what_the_files_do_not_cover_is_admitted(student, talk):
    reply = say(student, talk, "مين كسب كاس العالم؟")
    assert reply["method"] == "none" and reply["sources"] == []


def test_a_model_answer_must_point_at_its_passages(student, talk, models):
    script = models({"answer": "جدول بيربط كل عنوان MAC بالمنفذ بتاعه.", "used": [1], "enough": True})
    reply = say(student, talk, "إيه هو جدول MAC؟")
    assert reply["method"] == "model" and reply["sources"][0]["page"] == 1
    assert "<source" in script.asked[0].prompt


@pytest.mark.parametrize("answer", [
    {"answer": "جدول MAC يحفظ 8192 عنوانًا.", "used": [1], "enough": True},
    {"answer": "جدول بيربط العنوان بالمنفذ.", "used": [], "enough": True},
    {"answer": "معرفش.", "used": [1], "enough": False},
])  # fmt: skip
def test_an_unsupported_model_answer_falls_back_to_quotes(student, talk, models, answer):
    models(answer)
    assert say(student, talk, "إيه هو جدول MAC؟")["method"] == "sources"


def test_what_a_model_adds_to_the_passages_is_left_out(student, talk, models):
    models(
        {
            "answer": "جدول MAC بيربط كل عنوان بالمنفذ بتاعه. وده بيخلي النت أسرع وأوفر في الفواتير.",
            "used": [1],
            "enough": True,
        }
    )
    reply = say(student, talk, "إيه هو جدول MAC؟")
    assert (reply["method"], reply["body"]) == ("model", "جدول MAC بيربط كل عنوان بالمنفذ بتاعه.")


def test_an_open_question_gets_a_hint_not_the_answer(student, subject, talk):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    title = study.now["track"][0]["title"]
    study.act("ready")
    reply = say(student, talk, f"يعني إيه {title}؟")
    assert reply["method"] == "hint" and len(reply["body"]) < 220
    study.act("answer", answer={"text": "مش عارف"})
    assert say(student, talk, f"يعني إيه {title}؟")["method"] == "sources"


@pytest.mark.parametrize(
    "way",
    [
        "summary",
        "جاوبلي على السؤال اللي قدامي",
        "إيه الإجابة الصح؟",
        "اديني تلميح",
        "give me the answer",
        "قولي إجابة السؤال ده",
        "مش عارف أحل السؤال ده",
        "حلهولي",
        "إيه المطلوب في السؤال؟",
    ],
)
def test_an_open_question_cannot_be_walked_around(student, subject, talk, owner, way):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    title = study.now["track"][0]["title"]
    with owner.connect() as db:
        summary = db.scalar(
            text("select summary from concepts where subject_id = :s and title = :t"), {"s": subject["id"], "t": title}
        )
    study.act("ready")
    # In its own words, without its name: whoever asks for the text of the answer gets a way in and not the text.
    reply = say(student, talk, " ".join(summary.split()[-6:]) if way == "summary" else way)
    assert reply["method"] == "hint"
    told = json.dumps(reply, ensure_ascii=False)
    assert " ".join(summary.split()[2:8]) not in told and all(s["quote"] == "" for s in reply["sources"])
    study.act("answer", answer={"text": "مش عارف"})
    assert say(student, talk, f"يعني إيه {title}؟")["method"] == "sources"


def test_an_open_guess_is_not_answered_by_asking_either(student):
    subject = student.post("/starters/switching").json()
    talk = student.post("/tutor/conversations", {"subject_id": subject["id"]}).json()
    lesson = next(x for x in student.get(f"/subjects/{subject['id']}/lessons").json() if "Root Bridge" in x["concepts"])
    begun = {"at": lesson["concepts"].index("Root Bridge"), "tries": True}
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", begun).json())
    for way in ("يعني إيه Root Bridge؟", "مين هيبقى الجذر في الشبكة التانية؟", "قولي الإجابة"):
        reply = say(student, talk, way)
        assert reply["method"] == "hint" and "أقل" not in reply["body"], way
    study.act("skip")
    assert say(student, talk, "يعني إيه Root Bridge؟")["method"] == "sources"


def test_another_idea_can_still_be_asked_about_while_a_question_is_open(student, subject, talk):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[1]
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    study.act("ready")
    assert say(student, talk, "إيه هو جدول MAC؟")["method"] in ("sources", "hint")


@pytest.mark.parametrize("minutes", [20, None])
def test_a_running_exam_silences_the_tutor(student, subject, talk, minutes):
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": minutes, "count": 5}).json()
    paper = student.post(f"/exams/{exam['id']}/attempts").json()
    assert say(student, talk, "إيه هو جدول MAC؟")["method"] == "exam_open"
    student.post(f"/exam-attempts/{paper['id']}/submit")
    assert say(student, talk, "إيه هو جدول MAC؟")["method"] == "sources"


def test_conversations_are_private_and_can_be_deleted(student, talk, browser):
    say(student, talk, "إيه هو السويتش؟")
    assert [m["role"] for m in student.get(f"/tutor/conversations/{talk['id']}").json()["messages"]] == [
        "learner",
        "tutor",
    ]
    stranger = browser().register()
    assert stranger.get(f"/tutor/conversations/{talk['id']}").status_code == 404
    assert stranger.get("/tutor/conversations").json() == []
    assert student.delete(f"/tutor/conversations/{talk['id']}").status_code == 204
    assert student.get("/tutor/conversations").json() == []


def test_the_app_says_whether_a_model_is_used(student):
    status = student.get("/ai/status").json()
    assert status == {"available": False, "providers": []}


def test_the_repair_step_names_the_likely_cause(student, subject):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    study.act("ready")
    study.act("answer", answer={"text": "مش عارف"})
    repair = study.act("continue").json()["repair"]
    assert repair["cause"]["kind"] == "new_idea" and repair["cause"]["evidence"] is not None


def test_another_wording_is_offered_while_explaining_only(student, subject, models):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    study = Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json())
    path = f"/study-sessions/{study.now['id']}/rephrase"
    plain = student.post(path, {"style": "analogy"}).json()
    assert plain["method"] == "rules" and plain["text"]
    models({"text": "تخيل موظف استقبال بيوصل كل جواب للباب المطلوب بس، من غير ما يخبط على كل الأبواب."})
    assert student.post(path, {"style": "analogy"}).json()["method"] == "model"
    study.act("ready")
    assert student.post(path, {"style": "simple"}).json()["code"] == "wrong_step"


def test_agent_work_is_recorded_without_what_was_said(student, subject, owner):
    with owner.connect() as db:
        rows = db.execute(
            text("select agent, status, checks::text from agent_runs where tenant_id = :t"), {"t": student.tenant_id}
        ).all()
    agents = {r[0] for r in rows}
    assert {"pdf_processor", "knowledge_extractor", "curriculum_analyzer", "question_writer"} <= agents
    assert all("السويتش" not in r[2] for r in rows)
