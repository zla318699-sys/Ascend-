import io
import json
import zipfile

import pytest
from helpers import Study, study_material
from sqlalchemy import text

from ascend.core import storage
from ascend.core.jobs import run_due
from tests.conftest import PASSWORD


@pytest.fixture
def busy(student, owner):
    """A learner who used every part of the app."""
    subject = study_material(student)
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    student.post("/notes", {"lesson_id": lesson["id"], "body": "ملاحظة تخصني"})
    student.post("/cards", {"subject_id": subject["id"], "front": "وجه", "back": "ظهر"})
    student.post("/plan/rebuild")
    talk = student.post("/tutor/conversations", {"subject_id": subject["id"]}).json()
    student.post(f"/tutor/conversations/{talk['id']}/messages", {"body": "إيه هو السويتش؟"})
    return student


def exported(api):
    assert api.post("/me/export", {"password": PASSWORD}).status_code == 202
    run_due()
    state = api.get("/me/export").json()
    assert state["status"] == "ready"
    response = api.get("/me/export/file")
    assert response.status_code == 200 and response.headers["cache-control"] == "private, no-store"
    return zipfile.ZipFile(io.BytesIO(response.content))


def test_the_export_holds_everything_the_learner_owns(busy):
    pack = exported(busy)
    data = json.loads(pack.read("ascend.json"))
    assert data["account"]["email"] == busy.email and "password" not in json.dumps(data["account"])
    for table in (
        "notes",
        "messages",
        "cards",
        "attempts",
        "mastery",
        "plan_blocks",
        "study_sessions",
        "learning_events",
    ):
        assert data["records"][table], table
    assert data["records"]["notes"][0]["body"] == "ملاحظة تخصني"
    assert any(n.startswith("files/") and n.endswith(".pdf") for n in pack.namelist())
    assert "README.txt" in pack.namelist()


def test_the_export_needs_the_password_and_stays_private(busy, browser):
    assert busy.post("/me/export", {"password": "wrong-password-1"}).status_code == 401
    exported(busy)
    assert browser().register().get("/me/export/file").status_code == 404


def test_secrets_never_leave_in_an_export(busy, owner):
    raw = exported(busy).read("ascend.json").decode()
    with owner.connect() as db:
        hashes = db.execute(
            text(
                "select password_hash from users where id = :u union all select token_hash from auth_sessions where user_id = :u"
            ),
            {"u": busy.user_id},
        ).scalars()
        assert not [h for h in hashes if h in raw]
    assert "sealed_token" not in raw and "token_hash" not in raw


def rows_left(owner, user_id, tenant_id):
    with owner.connect() as db:
        columns = db.execute(
            text(
                "select table_name, column_name from information_schema.columns where table_schema = 'public' and column_name in ('user_id','tenant_id','org_id')"
            )
        ).all()
        left = {}
        for table, column in columns:
            value = user_id if column == "user_id" else tenant_id
            # Table and column names come from the catalogue; the value is bound.
            count = db.scalar(text(f'select count(*) from "{table}" where {column} = :v'), {"v": value})  # noqa: S608  # nosemgrep
            if count:
                left[f"{table}.{column}"] = count
        return left


def test_deleting_the_account_leaves_no_row_and_no_file(busy, owner, browser):
    folder = storage.root() / str(busy.tenant_id)
    assert any(folder.rglob("*"))
    assert busy.post("/me/delete", {"password": "wrong-password-1"}).status_code == 401
    assert busy.post("/me/delete", {"password": PASSWORD}).status_code == 204
    assert busy.get("/auth/me").status_code == 401
    run_due()
    assert rows_left(owner, busy.user_id, busy.tenant_id) == {}
    assert not folder.exists() or not any(p.is_file() for p in folder.rglob("*"))
    refused = browser().post("/auth/login", {"email": busy.email, "password": PASSWORD})
    assert refused.status_code == 401


def test_leaving_an_institute_account_keeps_the_institute(browser, owner):
    boss = browser().register("institute")
    code = boss.post("/institute/codes", {"role": "student"}).json()["code"]
    pupil = browser().register()
    pupil.post("/join", {"code": code})
    assert pupil.post("/me/delete", {"password": PASSWORD}).status_code == 204
    run_due()
    assert boss.get("/institute").json()["students"] == 0
    with owner.connect() as db:
        assert db.scalar(text("select count(*) from users where id = :u"), {"u": pupil.user_id}) == 0


def test_the_only_owner_of_a_shared_space_must_hand_it_over_first(browser):
    boss = browser().register("institute")
    code = boss.post("/institute/codes", {"role": "teacher"}).json()["code"]
    browser().register().post("/join", {"code": code})
    refused = boss.post("/me/delete", {"password": PASSWORD})
    assert (refused.status_code, refused.json()["code"]) == (409, "last_owner")
