"""The way back to the version before, exactly as the guide tells the owner to run it (docs/guides/rollback.ar.md)."""

import io
import uuid
from pathlib import Path

from alembic import command
from alembic.config import Config
from helpers import study_material
from sqlalchemy import text

from ascend.ops import cloud

ROOT = Path(__file__).resolve().parents[2]


def as_sql(step, way) -> list[str]:
    """What alembic would do, as SQL: for a database that is reached only through a web page."""
    written = io.StringIO()
    config = Config(str(ROOT / "alembic.ini"), output_buffer=written)
    way(config, step, sql=True)
    lines = [line for line in written.getvalue().splitlines() if not line.startswith("--")]
    return [part.strip() for part in "\n".join(lines).split(";") if part.strip()]


def test_going_back_a_version_keeps_every_word_of_every_note(student, owner):
    kept, gone = str(uuid.uuid4()), str(uuid.uuid4())
    line = {"type": "paragraph", "content": [{"type": "text", "text": "الجذر هو صاحب أقل Bridge ID"}]}
    heading = {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "شجرة الامتداد"}]}
    for note in (kept, gone):
        sent = student.put(f"/notes/{note}", {"kind": "note", "title": "STP", "doc": {"type": "doc", "content": [heading, line]}, "base_rev": 0})  # fmt: skip
        assert sent.status_code == 200, sent.text
    assert student.delete(f"/notes/{gone}").status_code == 204
    assert student.patch("/me/preferences", {"style": "glass", "quiet": True, "theme": "cream-fur"}).status_code == 200
    me = student.get("/auth/me").json()["user"]["id"]

    # Everything below happens in one transaction that is given up at the end, so no other test notices.
    with owner.connect() as db:
        change = db.begin()
        # A learner who came in with a code has no email. Older versions ask for one, and must not lose the learner.
        db.execute(text("insert into users (id, display_name, preferences) values (:id, '', '{}')"), {"id": gone})
        for step in ("0008:0007", "0007:0006", "0006:0005", "0005:0004", "0004:0003"):
            for statement in as_sql(step, command.downgrade):
                db.execute(text(statement.replace(":", r"\:")))
        rows = db.execute(text("select id\\:\\:text, body from notes where user_id = :me"), {"me": me}).all()
        assert rows == [(kept, "شجرة الامتداد\nالجذر هو صاحب أقل Bridge ID")]
        columns = set(db.scalars(text("select column_name from information_schema.columns where table_name = 'notes'")))
        assert not columns & {"kind", "title", "doc", "about", "rev", "deleted_at"}
        likes = db.scalar(text("select preferences from users where id = :me"), {"me": me})
        email = db.scalar(text("select email from users where id = :id"), {"id": gone})
        assert email.endswith(".invalid")
        # The version before refuses a preference it does not know. What it does know stays.
        assert likes["theme"] == "cream-fur" and not {"style", "quiet"} & set(likes)
        assert db.scalar(text("select version_num from alembic_version")) == "0003"

        # Forward again with what the owner pastes into Supabase, twice: it does only what is missing.
        for _ in range(2):
            db.connection.cursor().execute(cloud.tables())
            assert db.scalar(text("select version_num from alembic_version")) == cloud.steps()[-1].revision
        again = db.execute(text("select kind, rev, body from notes where id = :id"), {"id": kept}).one()
        assert again == ("note", 1, "شجرة الامتداد\nالجذر هو صاحب أقل Bridge ID")
        change.rollback()
    assert student.get(f"/notes/{kept}").json()["title"] == "STP"


def test_going_back_gives_an_exam_without_a_clock_three_hours_and_keeps_its_answers(student, owner):
    subject = study_material(student)
    exam = student.post("/exams", {"subject_id": subject["id"], "minutes": None, "count": 4}).json()
    paper = student.post(f"/exams/{exam['id']}/attempts").json()
    given = {paper["questions"][0]["id"]: {"text": "إجابة"}}
    assert student.put(f"/exam-attempts/{paper['id']}/answers", {"answers": given, "flags": []}).status_code == 200
    with owner.connect() as db:
        change = db.begin()
        for statement in as_sql("0006:0005", command.downgrade):
            db.execute(text(statement.replace(":", r"\:")))
        minutes, hours, answers = db.execute(
            text(
                "select e.minutes, extract(epoch from a.due_at - a.started_at) / 3600, a.answers"
                " from exam_attempts a join exams e on e.id = a.exam_id where a.id = :i"
            ),
            {"i": paper["id"]},
        ).one()
        assert (minutes, hours, answers) == (180, 3, given)
        change.rollback()
