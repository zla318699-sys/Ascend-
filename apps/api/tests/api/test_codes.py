"""A learner comes in with a code of their own: no email, no password, one phone at a time."""

import re
import uuid

import pytest
from sqlalchemy import text, update
from sqlalchemy.exc import IntegrityError

from ascend.core.config import get_settings
from ascend.identity import codes
from ascend.identity.models import User
from ascend.ops import owner as mark_owner

SAMSUNG, XIAOMI = "Samsung Galaxy A15", "Redmi Note 13"


@pytest.fixture(autouse=True)
def _fresh(owner):
    """Wrong tries are counted for everybody together, so each test starts from none. So does the number of learners."""
    with owner.begin() as db:
        db.execute(text("delete from login_throttles"))
        db.execute(text("delete from users where id in (select user_id from access_codes)"))


@pytest.fixture
def keeper(browser, owner):
    """Whoever runs the app. The mark is set in the database, by hand."""
    person = browser().register(name="يوسف")
    with owner.begin() as db:
        db.execute(text("update users set app_owner = true where id = :i"), {"i": person.user_id})
    return person.adopt(person.get("/auth/me"))


def made(keeper, name="نور"):
    response = keeper.post("/students", {"name": name})
    assert response.status_code == 201, response.text
    return response.json()


def enter(api, code, phone=SAMSUNG):
    response = api.post("/auth/code", {"code": code, "phone": phone})
    if response.status_code == 200 and response.json()["me"]:
        api.me = response.json()["me"]
        api.csrf = api.me["csrf_token"]
    return response


def row(keeper, student_id):
    return next(s for s in keeper.get("/students").json()["students"] if s["id"] == student_id)


# --- coming in ----------------------------------------------------------------


def test_a_code_is_three_groups_that_nobody_can_misread_and_is_kept_as_a_digest(keeper, owner):
    new = made(keeper)
    assert re.fullmatch(r"[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){2}", new["code"])
    with owner.connect() as db:
        kept = db.execute(text("select * from access_codes where user_id = :i"), {"i": new["id"]}).mappings().one()
    assert new["code"] not in str(dict(kept)) and new["code"].replace("-", "") not in str(dict(kept))


def test_a_learner_comes_in_with_the_code_alone_and_owns_a_space(keeper, browser):
    phone = browser()
    entry = enter(phone, made(keeper)["code"]).json()
    assert entry["status"] == "in"
    assert entry["me"]["user"]["email"] is None
    assert entry["me"]["organization"]["kind"] == "personal"
    assert phone.get("/auth/me").status_code == 200
    assert phone.post("/subjects", {"title": "شبكات"}).status_code == 201


def test_the_name_the_owner_wrote_is_seen_by_the_owner_alone(keeper, browser):
    phone = browser()
    new = made(keeper, "نور بتاعت سكشن ٣")
    entry = enter(phone, new["code"])
    assert "سكشن" not in entry.text and "سكشن" not in phone.get("/auth/me").text
    assert row(keeper, new["id"])["name"] == "نور بتاعت سكشن ٣"


@pytest.mark.parametrize("typed", [str.lower, lambda c: c.replace("-", " "), lambda c: f"  {c.replace('-', '')} "])
def test_a_code_may_be_typed_as_people_type(keeper, browser, typed):
    assert enter(browser(), typed(made(keeper)["code"])).json()["status"] == "in"


def test_the_same_phone_comes_back_without_asking_anyone(keeper, browser):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    assert phone.post("/auth/logout").status_code == 204
    assert phone.get("/auth/me").status_code == 401
    assert enter(phone, new["code"]).json()["status"] == "in"


def test_a_phone_stays_signed_in_through_a_long_holiday(keeper, browser, owner):
    phone = browser()
    enter(phone, made(keeper)["code"])
    with owner.begin() as db:
        db.execute(
            text("update auth_sessions set last_seen_at = now() - interval '60 days' where user_id = :u"),
            {"u": phone.user_id},
        )
    assert phone.get("/auth/me").status_code == 200


def test_the_code_is_never_part_of_an_address(keeper, browser):
    code = made(keeper)["code"]
    assert browser().get(f"/auth/code?code={code}").status_code in (404, 405)


# --- codes that open nothing ---------------------------------------------------


def test_a_wrong_a_stopped_and_a_closed_code_get_the_same_answer(keeper, browser, owner):
    stopped, closed = made(keeper, "زياد"), made(keeper, "عمر")
    assert keeper.post(f"/students/{stopped['id']}/stop").status_code == 200
    with owner.begin() as db:
        db.execute(
            text("update access_codes set closes_at = now() - interval '1 minute' where user_id = :i"),
            {"i": closed["id"]},
        )
    answers = [enter(browser(), code) for code in ("K7QM-3WXP-9TRD", stopped["code"], closed["code"])]
    assert {a.status_code for a in answers} == {401}
    assert answers[0].json() == answers[1].json() == answers[2].json()
    assert answers[0].json()["code"] == "invalid_code"
    assert row(keeper, stopped["id"])["state"] == "stopped" and row(keeper, closed["id"])["state"] == "closed"


def test_a_code_that_was_opened_in_time_does_not_close(keeper, browser, owner):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    with owner.begin() as db:
        db.execute(
            text("update access_codes set closes_at = now() - interval '9 days' where user_id = :i"), {"i": new["id"]}
        )
    phone.post("/auth/logout")
    assert enter(phone, new["code"]).json()["status"] == "in"


def test_guessing_stops_at_one_address_even_for_the_right_code(keeper, browser):
    new = made(keeper)
    for _ in range(codes.TRIES_PER_ADDRESS):
        assert enter(browser(), "AAAA-BBBB-CCCC").status_code == 401
    blocked = enter(browser(), new["code"])
    assert blocked.status_code == 429 and int(blocked.headers["retry-after"]) > 0


def test_guessing_from_everywhere_stops_too_and_the_owner_is_told_once(keeper, browser, monkeypatch):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    monkeypatch.setattr(codes, "TRIES_PER_ADDRESS", 1000)
    monkeypatch.setattr(codes, "TRIES_IN_ALL", 4)
    for _ in range(4):
        assert enter(browser(), "AAAA-BBBB-CCCC").status_code == 401
    assert enter(browser(), made(keeper, "كريم")["code"]).status_code == 429
    told = [n for n in keeper.get("/notifications").json()["items"] if n["kind"] == "codes_guessed"]
    assert len(told) == 1
    # A phone that is known already is not shut out by strangers.
    phone.post("/auth/logout")
    assert enter(phone, new["code"]).json()["status"] == "in"


# --- another phone --------------------------------------------------------------


def test_the_right_code_on_another_phone_waits_and_shows_nothing(keeper, browser):
    old, new_phone, new = browser(), browser(), made(keeper, "سلمى")
    enter(old, new["code"], SAMSUNG)
    entry = enter(new_phone, new["code"], XIAOMI)
    assert entry.json() == {"status": "waiting", "asked_at": entry.json()["asked_at"], "me": None}
    assert new_phone.get("/auth/me").status_code == 401
    assert new_phone.post("/auth/phone").json()["status"] == "waiting"
    assert old.get("/auth/me").status_code == 200
    asking = row(keeper, new["id"])
    assert asking["state"] == "waiting" and asking["phone"] == SAMSUNG and asking["asking"]["phone"] == XIAOMI
    told = [n for n in keeper.get("/notifications").json()["items"] if n["kind"] == "phone_waiting"]
    assert len(told) == 1 and "سلمى" not in str(told)


def test_allowing_a_phone_brings_everything_back_and_signs_the_old_one_out(keeper, browser):
    old, new_phone, new = browser(), browser(), made(keeper)
    enter(old, new["code"], SAMSUNG)
    subject = old.post("/subjects", {"title": "لينكس"}).json()
    enter(new_phone, new["code"], XIAOMI)
    assert keeper.post(f"/phones/{row(keeper, new['id'])['asking']['id']}/allow").status_code == 200
    assert old.get("/auth/me").status_code == 401
    answer = new_phone.post("/auth/phone").json()
    assert answer["status"] == "in"
    assert new_phone.get(f"/subjects/{subject['id']}").status_code == 200
    now = row(keeper, new["id"])
    assert now["state"] == "in" and now["phone"] == XIAOMI and now["asking"] is None
    # The old phone is another phone from now on.
    assert enter(old, new["code"], SAMSUNG).json()["status"] == "waiting"


def test_an_allowed_phone_is_let_in_once_without_the_code_and_not_after_signing_out(keeper, browser):
    old, new_phone, new = browser(), browser(), made(keeper)
    enter(old, new["code"])
    enter(new_phone, new["code"], XIAOMI)
    keeper.post(f"/phones/{row(keeper, new['id'])['asking']['id']}/allow")
    new_phone.csrf = new_phone.post("/auth/phone").json()["me"]["csrf_token"]
    assert new_phone.post("/auth/logout").status_code == 204
    assert new_phone.post("/auth/phone").status_code == 401


def test_a_refused_phone_stays_out_and_the_old_one_stays_in(keeper, browser):
    old, new_phone, new = browser(), browser(), made(keeper)
    enter(old, new["code"])
    enter(new_phone, new["code"], XIAOMI)
    asking = row(keeper, new["id"])["asking"]["id"]
    assert keeper.post(f"/phones/{asking}/refuse").status_code == 200
    assert new_phone.post("/auth/phone").json()["status"] == "refused"
    assert new_phone.get("/auth/me").status_code == 401 and old.get("/auth/me").status_code == 200
    assert row(keeper, new["id"])["state"] == "in"
    assert keeper.post(f"/phones/{asking}/allow").status_code == 409


def test_asking_twice_from_one_phone_is_one_request(keeper, browser):
    old, new_phone, new = browser(), browser(), made(keeper)
    enter(old, new["code"])
    first, second = (enter(new_phone, new["code"], XIAOMI).json() for _ in range(2))
    assert first == second
    assert len([n for n in keeper.get("/notifications").json()["items"] if n["kind"] == "phone_waiting"]) == 1


def test_a_third_phone_takes_the_place_of_the_second_in_the_queue(keeper, browser):
    old, second, third, new = browser(), browser(), browser(), made(keeper)
    enter(old, new["code"])
    enter(second, new["code"], XIAOMI)
    enter(third, new["code"], "OPPO A58")
    assert row(keeper, new["id"])["asking"]["phone"] == "OPPO A58"
    assert second.post("/auth/phone").json()["status"] == "refused"


def test_two_learners_can_share_one_phone(keeper, browser):
    phone, one, two = browser(), made(keeper, "نور"), made(keeper, "كريم")
    for new in (one, two, one):
        assert enter(phone, new["code"]).json()["status"] == "in"
        assert phone.post("/auth/logout").status_code == 204


def test_a_phone_that_never_asked_is_told_nothing(browser):
    assert browser().post("/auth/phone").status_code == 401


# --- the owner's page -------------------------------------------------------------


def test_only_the_owner_sees_the_learners_or_makes_codes(keeper, browser):
    new = made(keeper)
    pupil = browser()
    enter(pupil, new["code"])
    for other in (pupil, browser().register(), browser().register("teacher"), browser().register("institute")):
        refused = [
            other.get("/students"), other.post("/students", {"name": "x"}), other.post(f"/students/{new['id']}/stop"),
            other.post(f"/students/{new['id']}/code"), other.post(f"/phones/{uuid.uuid4()}/allow"),
            other.post(f"/phones/{uuid.uuid4()}/refuse"),
        ]  # fmt: skip
        assert {r.status_code for r in refused} == {403}
    assert browser().get("/students").status_code == 401


def test_nobody_can_make_themselves_the_owner(browser):
    person = browser()
    body = {"email": f"{uuid.uuid4().hex[:8]}@example.com", "password": "olive-branch-27", "display_name": "س"}
    person.adopt(person.post("/auth/register", {**body, "app_owner": True, "account_type": "student"}))
    person.patch("/me", {"app_owner": True})
    assert person.get("/students").status_code == 403
    assert "codes.manage" not in person.get("/auth/me").json()["permissions"]


def test_the_owner_sees_how_many_there_are_and_where_each_one_stands(keeper, browser):
    before = keeper.get("/students").json()
    fresh, inside = made(keeper, "عمر"), made(keeper, "كريم")
    enter(browser(), inside["code"])
    after = keeper.get("/students").json()
    assert after["limit"] == get_settings().student_limit == 50
    assert after["count"] == before["count"] + 2
    assert row(keeper, fresh["id"])["state"] == "new" and row(keeper, fresh["id"])["closes_at"]
    assert row(keeper, inside["id"])["state"] == "in" and row(keeper, inside["id"])["last_seen_at"]


def test_no_code_is_made_past_the_limit(keeper, monkeypatch):
    first = made(keeper)
    monkeypatch.setattr(get_settings(), "student_limit", 1)
    full = keeper.post("/students", {"name": "واحد زيادة"})
    assert full.status_code == 409 and full.json()["code"] == "students_full"
    # Whoever was stopped leaves room for another.
    keeper.post(f"/students/{first['id']}/stop")
    made(keeper, "بداله")
    assert keeper.post(f"/students/{first['id']}/code").status_code == 409


def test_stopping_a_code_signs_the_learner_out_and_a_new_one_brings_them_back(keeper, browser):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    subject = phone.post("/subjects", {"title": "قواعد بيانات"}).json()
    keeper.post(f"/students/{new['id']}/stop")
    assert phone.get("/auth/me").status_code == 401
    again = keeper.post(f"/students/{new['id']}/code").json()
    assert again["id"] == new["id"] and again["name"] == new["name"] and again["code"] != new["code"]
    assert enter(phone, new["code"]).status_code == 401
    assert enter(phone, again["code"]).json()["status"] == "in"
    assert phone.get(f"/subjects/{subject['id']}").status_code == 200


def test_a_lost_code_is_replaced_without_disturbing_whoever_is_in(keeper, browser):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    keeper.post(f"/students/{new['id']}/code")
    assert phone.get("/auth/me").status_code == 200
    assert enter(browser(), new["code"]).status_code == 401


def test_a_code_is_made_only_for_a_learner_who_came_by_one(keeper, student):
    assert keeper.post(f"/students/{student.user_id}/code").status_code == 404
    assert keeper.post(f"/students/{student.user_id}/stop").status_code == 404


def test_the_trail_says_what_was_done_and_never_the_code(keeper, browser, owner):
    new = made(keeper)
    enter(browser(), new["code"])
    with owner.connect() as db:
        trail = str(db.execute(text("select action, target, details from audit_logs")).all())
    assert "student.code_made" in trail
    assert new["code"] not in trail and new["code"].replace("-", "") not in trail


# --- steps that ask for a password -------------------------------------------------


def test_where_others_type_a_password_a_learner_types_the_code(keeper, browser):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    wrong = phone.post("/me/export", {"password": "AAAA-BBBB-CCCC"})
    assert (wrong.status_code, wrong.json()["code"]) == (401, "invalid_code")
    assert phone.post("/me/export", {"password": new["code"].lower()}).status_code == 202
    assert phone.post("/me/delete", {"password": new["code"]}).status_code == 204
    assert new["id"] not in [s["id"] for s in keeper.get("/students").json()["students"]]


def test_there_is_no_password_to_change_or_to_recover(keeper, browser):
    phone, new = browser(), made(keeper)
    enter(phone, new["code"])
    change = phone.post("/auth/password", {"current": new["code"], "new": "a-long-new-password-9"})
    recovery = phone.post("/auth/recovery-codes", {"password": new["code"]})
    assert {change.status_code, recovery.status_code} == {409}
    assert change.json()["code"] == recovery.json()["code"] == "no_password"


# --- the tables ---------------------------------------------------------------------


@pytest.mark.parametrize("half", ["email", "password_hash"])
def test_an_account_has_both_an_email_and_a_password_or_neither(student, owner, half):
    with pytest.raises(IntegrityError, match="ck_users_email_and_password"), owner.begin() as db:
        db.execute(update(User).where(User.id == student.user_id).values({half: None}))


def test_the_database_itself_allows_one_phone(keeper, browser, owner):
    new = made(keeper)
    enter(browser(), new["code"])
    with pytest.raises(IntegrityError, match="uq_devices_allowed"), owner.begin() as db:
        db.execute(
            text(
                "insert into devices (id, user_id, name, token_hash, state) "
                "values (gen_random_uuid(), :u, 'x', 'y', 'allowed')"
            ),
            {"u": new["id"]},
        )


# --- the mark -----------------------------------------------------------------------


def test_the_mark_is_set_and_taken_back_on_the_server(browser):
    person = browser().register()
    assert mark_owner.set_owner(person.email.upper(), True)
    assert person.get("/students").status_code == 200
    assert mark_owner.set_owner(person.email, False)
    assert person.get("/students").status_code == 403


def test_the_mark_goes_to_nobody_when_the_email_is_wrong(owner):
    assert not mark_owner.set_owner("nobody@example.com", True)
