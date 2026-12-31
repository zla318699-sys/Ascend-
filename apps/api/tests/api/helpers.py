from pathlib import Path

from ascend.core.jobs import run_due

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
FORBIDDEN = {
    "answer",
    "accept",
    "points",
    "tolerance",
    "misconception",
    "concept_id",
    "explanation",
    "rating",
    "verdict",
}


def upload(api, subject_id, name, kind="study_guide", filename=None, data=None):
    content = data if data is not None else (FIXTURES / name).read_bytes()
    return api.call(
        "POST",
        f"/subjects/{subject_id}/documents",
        data={"kind": kind},
        files={"file": (filename or name, content, "application/pdf")},
    )


def study_material(api, title="Switching", name="guide.pdf"):
    subject = api.post("/subjects", {"title": title}).json()
    assert upload(api, subject["id"], name).status_code == 201
    run_due()
    return subject


def keys_in(value):
    """Every key anywhere in a JSON value."""
    if isinstance(value, dict):
        return set(value) | {k for v in value.values() for k in keys_in(v)}
    if isinstance(value, list):
        return {k for v in value for k in keys_in(v)}
    return set()


def joined(browser, code, name="طالبة"):
    """Someone who enters an institute or a class with its code."""
    person = browser().register(name=name)
    answer = person.post("/join", {"code": code})
    assert answer.status_code == 200, answer.text
    person.adopt(person.post("/auth/switch", {"org_id": answer.json()["organization"]["id"]}))
    return person


def midday_zone():
    """A time zone where it is about noon now, so a test about "today" has room on both sides."""
    from ascend.core.db import utcnow

    ahead = 12 - utcnow().hour
    return "Etc/GMT" if ahead == 0 else f"Etc/GMT{'-' if ahead > 0 else '+'}{abs(ahead)}"


class Study:
    """Plays a session through the API the way the app does."""

    def __init__(self, api, session):
        self.api, self.now, self.count = api, session, 0

    def act(self, kind, **data):
        self.count += 1
        body = {"client_id": f"{self.now['id']}-{self.count}-{kind}", "version": self.now["version"], "kind": kind}
        response = self.api.post(f"/study-sessions/{self.now['id']}/actions", {**body, **data})
        if response.status_code == 200:
            self.now = response.json()
        return response

    def question(self, owner):
        """The stored question, read behind the API, so a test can answer it."""
        from sqlalchemy import text

        with owner.connect() as db:
            return db.execute(
                text("select kind, options, answer, concept_id from questions where id = :i"),
                {"i": self.now["question"]["id"]},
            ).one()

    def right(self, owner):
        kind, _, answer, _ = self.question(owner)
        return {
            "choice": lambda: {"option": answer["option"]},
            "boolean": lambda: {"value": answer["value"]},
            "numeric": lambda: {"text": str(answer["value"])},
            "cloze": lambda: {"text": answer["accept"][0]},
            "short": lambda: {"text": ". ".join((p.get("any") or [p["text"]])[0] for p in answer["points"])},
            "order": lambda: {"order": answer["order"]},
        }[kind]()

    def finish(self, owner):
        for _ in range(80):
            step = self.now["step"]
            if step == "summary":
                return self.now
            response = (
                self.act("answer", answer=self.right(owner))
                if step == "recall"
                else self.act("ready" if step in ("explain", "repair") else "continue")
            )
            assert response.status_code == 200, response.text
        raise AssertionError("the lesson never ended")


WORDS = {
    "scene": "words",
    "ask": "كنت بتكتب والنور قطع. اللي ما اتحفظش راح فين؟",
    "about": "فكّر في المكان اللي كان واقف فيه وإنت بتكتب.",
    "example": "ملف محفوظ من إمبارح بيفتح تاني بعد ما النور يرجع: كان على الهارد.",
    "hint": "اللي كان على الهارد فضل. اللي راح كان فين؟",
    "options": ["كان على الهارد واتمسح", "كان في الـRAM وبس", "كان في الشاشة"],
    "right": "كان في الـRAM وبس",
    "yes": "صح، كان في الـRAM وبس.",
    "no": "كان في الـRAM وبس، ودي بتفضى مع قطع النور.",
    "name": "ذاكرة مؤقتة",
    "point": "الـRAM بتشيل اللي شغال دلوقتي، وبتفضى لما الكهربا تقطع.",
    "short": "عشان كده بتحفظ: الحفظ بينقله للهارد.",
}


def from_lectures(**over):
    """A subject written from a teacher's lectures: two files, one part, and a question from another page of the same file."""
    q = [
        {"short": "إيه وظيفة الـRAM؟", "points": ["تخزّن مؤقتًا"]},
        {"cloze": "الـ____ بتتمسح لما الجهاز يقفل.", "accept": ["RAM"], "page": 5},
        {"boolean": "الـRAM بتفضل محتفظة بالبيانات من غير كهربا.", "value": False},
    ]
    part = {
        "key": "ram", "title": "RAM", "summary": "ذاكرة مؤقتة.", "explanation": "بتشيل اللي شغال دلوقتي.",
        "alternative": "زي سطح المكتب.", "from": {"file": "l1", "page": 4}, "q": q,
    } | over  # fmt: skip
    files = {"l1": "المحاضرة الأولى", "l2": "المحاضرة التانية"}
    lesson = [{"title": "الذاكرة", "minutes": 5, "part": [part]}]
    return {"title": "مادة", "description": "وصف", "files": files, "lesson": lesson}
