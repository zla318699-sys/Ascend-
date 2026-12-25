"""The memory palace: places in an order of one's own, each with one idea, kept whole."""

import pytest
from helpers import Study, study_material
from sqlalchemy import text


@pytest.fixture
def subject(student, owner):
    subject = study_material(student)
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    return subject


def cards(api, subject):
    return api.get("/cards", params={"subject_id": subject["id"]}).json()


def put(api, subject, *places):
    return api.put(f"/palaces/{subject['id']}", {"places": [dict(zip(("name", "card_id", "picture"), p, strict=False)) for p in places]})  # fmt: skip


def test_a_palace_that_was_never_made_is_empty_and_says_so(student, subject):
    assert student.get(f"/palaces/{subject['id']}").json() == {"places": [], "saved_at": None}


def test_a_palace_comes_back_as_it_was_left(student, subject):
    a, b, c = (x["id"] for x in cards(student, subject)[:3])
    # Names of one's own, in one's own order, and one place that is still empty.
    asked = put(
        student, subject, ("بلكونة جدتي", b, "سلك متشابك"), ("السلم", a, ""), ("المنور", None, ""), ("الجنينة", c, "")
    )
    assert asked.status_code == 200, asked.text
    found = student.get(f"/palaces/{subject['id']}").json()
    assert [(p["name"], p["card_id"], p["picture"]) for p in found["places"]] == [
        ("بلكونة جدتي", b, "سلك متشابك"), ("السلم", a, ""), ("المنور", None, ""), ("الجنينة", c, "")
    ]  # fmt: skip
    assert found["saved_at"]
    # The corner is what the review reminds of.
    hints = {x["id"]: x["hint"] for x in cards(student, subject)}
    assert (hints[b], hints[a], hints[c]) == ("بلكونة جدتي: سلك متشابك", "السلم", "الجنينة")


def test_an_idea_that_leaves_takes_its_hint_with_it_and_no_other(student, subject):
    a, b = (x["id"] for x in cards(student, subject)[:2])
    own = student.post("/cards", {"subject_id": subject["id"], "front": "VLAN 1", "back": "الافتراضية", "hint": "رقم واحد"}).json()  # fmt: skip
    put(student, subject, ("الباب", a, "مفتاح"), ("الصالة", b, ""))
    put(student, subject, ("الباب", b, ""))
    hints = {x["id"]: x["hint"] for x in cards(student, subject)}
    assert (hints[a], hints[b], hints[own["id"]]) == ("", "الباب", "رقم واحد")


@pytest.mark.parametrize(
    "places",
    [
        [("", None)],
        [("الباب", None), ("الباب ", None)],
        [(f"مكان {i}", None) for i in range(11)],
        [("مكان", None, "ص" * 201)],
    ],
)
def test_places_that_cannot_be_are_refused_and_change_nothing(student, subject, places):
    a = cards(student, subject)[0]["id"]
    put(student, subject, ("الباب", a, ""))
    before = student.get(f"/palaces/{subject['id']}").json()
    assert put(student, subject, *places).status_code == 422
    assert student.get(f"/palaces/{subject['id']}").json() == before


def test_an_idea_stands_in_one_place_and_in_its_own_subject(student, subject, browser, owner):
    a = cards(student, subject)[0]["id"]
    twice = put(student, subject, ("الباب", a), ("السلم", a))
    assert (twice.status_code, twice.json()["code"]) == (422, "card_twice")
    other = student.post("/subjects", {"title": "Databases"}).json()
    foreign = student.post("/cards", {"subject_id": other["id"], "front": "SQL", "back": "لغة"}).json()["id"]
    assert put(student, subject, ("الباب", foreign)).status_code == 404
    stranger = browser().register()
    assert stranger.get(f"/palaces/{subject['id']}").status_code == 404
    assert put(stranger, subject, ("الباب", None)).status_code == 404
    with owner.connect() as db:
        kept = text("select count(*) from palaces where user_id in (:a, :b)")
        assert db.scalar(kept, {"a": student.user_id, "b": stranger.user_id}) == 0


def test_a_card_that_is_deleted_leaves_its_place_empty(student, subject):
    own = student.post("/cards", {"subject_id": subject["id"], "front": "VLAN 1", "back": "الافتراضية"}).json()["id"]
    put(student, subject, ("الباب", own, "رقم واحد كبير"))
    student.delete(f"/cards/{own}")
    [place] = student.get(f"/palaces/{subject['id']}").json()["places"]
    assert (place["name"], place["card_id"]) == ("الباب", None)
