"""Notes that are written on several devices, offline too, and the catalogue that search works from."""

import uuid

import pytest
from helpers import study_material
from sqlalchemy import text


def doc(*lines, kind="paragraph"):
    return {"type": "doc", "content": [{"type": kind, "content": [{"type": "text", "text": x}]} for x in lines]}


def write(api, note_id=None, base=0, **data):
    body = {"kind": "note", "title": "STP", "doc": doc("أول سطر", "تاني سطر"), "base_rev": base, **data}
    return api.put(f"/notes/{note_id or uuid.uuid4()}", body)


def test_a_note_written_offline_keeps_the_id_it_was_given(student):
    note_id = str(uuid.uuid4())
    made = write(student, note_id)
    assert made.status_code == 200, made.text
    now = made.json()
    assert now["id"] == note_id and now["rev"] == 1 and now["title"] == "STP"
    # The plain text is read from the document, so search and export never depend on what a client claims.
    assert now["body"] == "أول سطر\nتاني سطر"
    assert student.get(f"/notes/{note_id}").json()["doc"] == doc("أول سطر", "تاني سطر")
    assert [n["id"] for n in student.get("/notes").json()] == [note_id]


def test_sending_the_same_change_twice_changes_nothing(student):
    note_id = str(uuid.uuid4())
    write(student, note_id)
    again = write(student, note_id)
    assert (again.status_code, again.json()["rev"]) == (200, 1)


def test_two_devices_never_overwrite_each_other_in_silence(student):
    note_id = str(uuid.uuid4())
    write(student, note_id)
    assert write(student, note_id, base=1, doc=doc("من الموبايل")).json()["rev"] == 2
    clash = write(student, note_id, base=1, doc=doc("من اللابتوب"))
    assert (clash.status_code, clash.json()["code"]) == (409, "note_changed")
    assert clash.json()["extra"]["rev"] == 2
    assert student.get(f"/notes/{note_id}").json()["body"] == "من الموبايل"


def test_changes_since_a_moment_include_what_was_deleted(student):
    first, second = str(uuid.uuid4()), str(uuid.uuid4())
    write(student, first)
    at = student.get("/notes/changes").json()["at"]
    write(student, second, title="VLAN")
    assert student.delete(f"/notes/{first}").status_code == 204
    news = student.get("/notes/changes", params={"since": at}).json()
    assert [n["id"] for n in news["notes"]] == [second] and news["gone"] == [first]
    assert student.get(f"/notes/{first}").status_code == 404
    assert [n["id"] for n in student.get("/notes").json()] == [second]


def test_a_deleted_note_leaves_no_words_behind(student, owner):
    note_id = str(uuid.uuid4())
    write(student, note_id, title="سر")
    student.delete(f"/notes/{note_id}")
    with owner.connect() as db:
        row = db.execute(text("select title, body, doc, about from notes where id = :i"), {"i": note_id}).one()
    assert tuple(row) == ("", "", None, None)
    # A device that did not hear about it must not bring it back.
    late = write(student, note_id, base=1)
    assert (late.status_code, late.json()["code"]) == (410, "note_gone")


@pytest.mark.parametrize(
    "bad",
    [
        {"type": "doc", "content": [{"type": "script", "content": []}]},
        {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "x", "marks": [{"type": "link", "attrs": {"href": "javascript:alert(1)"}}]}]}]},
        {"type": "doc", "content": [{"type": "paragraph", "attrs": {"onclick": "x()"}, "content": []}]},
        {"type": "paragraph"},
        "text",
    ],
)  # fmt: skip
def test_a_document_holds_only_what_the_editor_knows(student, bad):
    answer = write(student, doc=bad)
    assert answer.status_code == 422


def test_a_note_can_be_tied_to_a_lesson_or_a_step_of_a_simulation(student):
    subject = study_material(student)
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    tied = write(student, lesson_id=lesson["id"], about={"kind": "sim", "id": "stp", "step": 2}).json()
    assert tied["subject_id"] == subject["id"] and tied["about"] == {
        "kind": "sim",
        "id": "stp",
        "step": 2,
        "page": None,
    }
    assert write(student, lesson_id=str(uuid.uuid4())).status_code == 404


def test_notes_stay_with_their_owner(student, browser):
    note_id = str(uuid.uuid4())
    write(student, note_id)
    other = browser().register()
    assert other.get(f"/notes/{note_id}").status_code == 404
    assert other.get("/notes/changes").json()["notes"] == []
    # The id is taken, but saying so would tell a stranger that the note exists.
    assert write(other, note_id).status_code == 404
    assert student.get(f"/notes/{note_id}").json()["title"] == "STP"


def test_a_plain_note_still_works_and_counts_its_changes(student):
    subject = study_material(student)
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    note = student.post("/notes", {"lesson_id": lesson["id"], "body": "فكرة"}).json()
    assert note["rev"] == 1 and student.patch(f"/notes/{note['id']}", {"body": "أوضح"}).json()["rev"] == 2
    assert student.get(f"/notes/{note['id']}").json()["doc"] is None


def test_the_catalogue_names_everything_once_and_says_when_nothing_changed(student):
    subject = study_material(student)
    first = student.get("/catalogue")
    found = first.json()["items"]
    kinds = {i["kind"] for i in found}
    assert kinds == {"subject", "lesson", "concept", "document"}
    assert len({(i["kind"], i["id"]) for i in found}) == len(found)
    assert all(i["subject_id"] == subject["id"] for i in found)
    stamp = first.headers["etag"]
    assert student.get("/catalogue", headers={"If-None-Match": stamp}).status_code == 304
    student.patch(f"/subjects/{subject['id']}", {"title": "شبكات"})
    changed = student.get("/catalogue", headers={"If-None-Match": stamp})
    assert changed.status_code == 200 and changed.headers["etag"] != stamp


def test_the_catalogue_of_one_person_is_not_the_other_ones(student, browser):
    study_material(student)
    assert browser().register().get("/catalogue").json()["items"] == []
