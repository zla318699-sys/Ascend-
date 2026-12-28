import uuid
from datetime import timedelta

import pytest
from helpers import joined
from pydantic import SecretStr
from sqlalchemy import text

from ascend.core.config import Settings, get_settings
from tests.conftest import PASSWORD


def test_registration_opens_a_private_space_and_a_locked_down_cookie(browser):
    api = browser()
    response = api.post(
        "/auth/register",
        {"email": "Zain@Example.com", "password": PASSWORD, "display_name": "زين", "account_type": "student"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["organization"]["kind"] == "personal"
    assert body["role"] == "owner"
    assert "library.manage" in body["permissions"]
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    assert body["csrf_token"] and body["csrf_token"] not in cookie


def test_passwords_are_stored_as_argon2id(student, owner):
    with owner.connect() as db:
        stored = db.scalar(text("select password_hash from users where id = :i"), {"i": student.user_id})
    assert stored.startswith("$argon2id$")


@pytest.mark.parametrize("password", ["short", "password123", "1234567890"])
def test_weak_passwords_are_refused(browser, password):
    response = browser().post(
        "/auth/register",
        {"email": "weak@example.com", "password": password, "display_name": "زين", "account_type": "student"},
    )
    assert response.status_code == 422


def test_the_same_email_cannot_register_twice_even_in_another_case(browser, student):
    response = browser().post(
        "/auth/register",
        {"email": student.email.upper(), "password": PASSWORD, "display_name": "x", "account_type": "student"},
    )
    assert response.status_code == 409
    assert response.json()["code"] == "email_taken"


def test_wrong_password_and_unknown_account_look_identical(browser, student):
    wrong = browser().post("/auth/login", {"email": student.email, "password": "not-the-password"})
    unknown = browser().post("/auth/login", {"email": "nobody@example.com", "password": "not-the-password"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_five_failures_block_the_account_even_with_the_right_password(browser, student):
    api = browser()
    for _ in range(5):
        assert api.post("/auth/login", {"email": student.email, "password": "wrong-guess-1"}).status_code == 401
    blocked = api.post("/auth/login", {"email": student.email, "password": PASSWORD})
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0


def test_requests_without_a_session_are_refused(browser):
    assert browser().get("/auth/me").status_code == 401


def test_an_expired_session_is_refused(student, owner):
    with owner.begin() as db:
        db.execute(
            text("update auth_sessions set expires_at = now() - interval '1 second' where user_id = :u"),
            {"u": student.user_id},
        )
    assert student.get("/auth/me").status_code == 401


def test_an_idle_session_is_refused(student, owner):
    with owner.begin() as db:
        db.execute(
            text("update auth_sessions set last_seen_at = now() - :d where user_id = :u"),
            {"u": student.user_id, "d": timedelta(days=8)},
        )
    assert student.get("/auth/me").status_code == 401


def test_signing_out_ends_the_session_on_the_server(browser, student):
    token = student.http.cookies.get("ascend_session")
    assert student.post("/auth/logout").status_code == 204
    thief = browser()
    thief.http.cookies.set("ascend_session", token)
    assert thief.get("/auth/me").status_code == 401


def test_a_change_without_the_csrf_value_is_refused(student):
    response = student.patch("/me/preferences", {"theme": "ocean-granite"}, headers={"X-CSRF-Token": ""})
    assert response.status_code == 403
    assert response.json()["code"] == "csrf"


def test_a_change_from_another_site_is_refused(student):
    response = student.patch("/me/preferences", {"theme": "ocean-granite"}, headers={"Origin": "https://evil.example"})
    assert response.status_code == 403
    assert response.json()["code"] == "origin"


def test_style_and_room_are_chosen_apart_and_kept(browser, student):
    fresh = student.me["user"]["preferences"]
    assert (fresh["style"], fresh["power"], fresh["daylight"], fresh["quiet"], fresh["visual_first"]) == (
        "botanical", "auto", "follow", False, False
    )  # fmt: skip
    chosen = {"style": "clay", "power": "light", "daylight": "steady", "quiet": True, "visual_first": True}
    assert student.patch("/me/preferences", chosen).status_code == 200
    kept = browser().login(student.email).me["user"]["preferences"]
    assert {k: kept[k] for k in chosen} == chosen and kept["theme"] == fresh["theme"]
    for wrong in ({"style": "neon"}, {"power": "turbo"}, {"daylight": "noon"}, {"quiet": "very"}):
        assert student.patch("/me/preferences", wrong).status_code == 422


def test_a_ladder_that_begins_after_a_week_is_refused_and_an_old_one_still_opens(student, owner):
    for late in ([8, 20], [30, 60]):
        refused = student.patch("/me/preferences", {"ladder": late})
        assert (refused.status_code, refused.json()["code"]) == (422, "ladder_too_late")
    assert student.patch("/me/preferences", {"ladder": [7, 30]}).json()["ladder"] == [7, 30]
    # Kept before there was such a rule. Its owner is not locked out, and can change anything else.
    with owner.begin() as db:
        db.execute(
            text("update users set preferences = jsonb_set(preferences, '{ladder}', '[20, 40]') where id = :u"),
            {"u": student.user_id},
        )
    assert student.get("/auth/me").json()["user"]["preferences"]["ladder"] == [20, 40]
    assert student.patch("/me/preferences", {"block_minutes": 25}).json()["ladder"] == [20, 40]


def test_a_time_zone_is_a_persons_and_not_an_institutes(browser):
    boss = browser().register("institute")
    code = boss.post("/institute/codes", {"role": "student"}).json()["code"]
    one, two = joined(browser, code), joined(browser, code, "ثاني")
    one.patch("/me/preferences", {"timezone": "Asia/Tokyo", "locale": "en"})
    kept = [p.get("/auth/me").json()["user"]["preferences"] for p in (one, two, boss)]
    assert [(k["timezone"], k["locale"]) for k in kept] == [
        ("Asia/Tokyo", "en"),
        ("Africa/Cairo", "ar"),
        ("Africa/Cairo", "ar"),
    ]
    # It goes with the person into their own space as well.
    home = next(m["id"] for m in one.get("/auth/me").json()["memberships"] if m["kind"] == "personal")
    one.adopt(one.post("/auth/switch", {"org_id": home}))
    assert one.get("/auth/me").json()["user"]["preferences"]["timezone"] == "Asia/Tokyo"


def test_preferences_persist_and_reject_unknown_values(browser, student):
    assert student.patch("/me/preferences", {"theme": "coffee-brown", "mode": "dark"}).status_code == 200
    again = browser().login(student.email)
    assert again.me["user"]["preferences"]["theme"] == "coffee-brown"
    assert again.me["user"]["preferences"]["mode"] == "dark"
    assert student.patch("/me/preferences", {"theme": "neon"}).status_code == 422


def test_changing_the_password_signs_out_other_devices(browser, student):
    phone = browser().login(student.email)
    changed = student.post("/auth/password", {"current": PASSWORD, "new": "quiet-garden-91"})
    assert changed.status_code == 204
    assert phone.get("/auth/me").status_code == 401
    assert student.get("/auth/me").status_code == 200
    assert browser().post("/auth/login", {"email": student.email, "password": PASSWORD}).status_code == 401


def test_a_device_can_be_signed_out_from_another(browser, student):
    phone = browser().login(student.email)
    others = [s for s in student.get("/auth/sessions").json() if not s["current"]]
    assert len(others) == 1
    assert student.delete(f"/auth/sessions/{others[0]['id']}").status_code == 204
    assert phone.get("/auth/me").status_code == 401


def test_every_other_device_can_be_signed_out_at_once(browser, student):
    phone, lab, stranger = browser().login(student.email), browser().login(student.email), browser().register()
    assert student.delete("/auth/sessions").status_code == 204
    assert [phone.get("/auth/me").status_code, lab.get("/auth/me").status_code] == [401, 401]
    assert [s["current"] for s in student.get("/auth/sessions").json()] == [True]
    assert stranger.get("/auth/me").status_code == 200, "somebody else was signed out"


def test_a_recovery_code_resets_the_password_once(browser, student):
    codes = student.post("/auth/recovery-codes", {"password": PASSWORD}).json()["codes"]
    assert len(set(codes)) == 8
    body = {"email": student.email, "code": codes[0], "new_password": "quiet-garden-91"}
    assert browser().post("/auth/recover", body).status_code == 204
    assert browser().login(student.email, "quiet-garden-91").me["user"]["email"] == student.email
    assert browser().post("/auth/recover", {**body, "new_password": "another-one-55"}).status_code == 401


def test_responses_carry_security_headers(student):
    headers = student.get("/auth/me").headers
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
    assert "no-store" in headers["cache-control"]


def test_validation_errors_never_echo_the_password(browser):
    response = browser().post("/auth/register", {"email": "bad", "password": "super-secret-value"})
    assert response.status_code == 422
    assert "super-secret-value" not in response.text


def test_a_field_nobody_asked_for_changes_nothing(student, browser):
    before = student.get("/auth/me").json()
    extra = {"id": str(uuid.uuid4()), "email": "other@example.com", "role": "owner", "tenant_id": str(uuid.uuid4())}
    changed = student.patch("/me", {"display_name": "اسم جديد", **extra})
    assert changed.status_code == 200
    after = student.get("/auth/me").json()
    assert after["user"]["display_name"] == "اسم جديد"
    assert {k: after["user"][k] for k in ("id", "email")} == {k: before["user"][k] for k in ("id", "email")}
    assert (after["organization"], after["role"]) == (before["organization"], before["role"])


def test_long_answers_are_compressed_except_those_with_a_token(student):
    student.post("/starters/switching")
    subject = student.get("/subjects").json()[0]["id"]
    graph = student.get(f"/subjects/{subject}/graph")
    assert graph.headers["content-encoding"] == "gzip" and len(graph.json()["nodes"]) == 12
    assert "Accept-Encoding" in graph.headers["vary"]
    for path in ("/auth/me", "/me/export"):
        assert "content-encoding" not in student.get(path).headers


# --- a public address ---------------------------------------------------------


@pytest.fixture
def closed(monkeypatch):
    monkeypatch.setattr(get_settings(), "signup_code", SecretStr("K7QM-2XRT-9PWA"))


def _newcomer(**more):
    return {"email": f"{uuid.uuid4().hex[:12]}@example.com", "password": PASSWORD, "display_name": "زين", **more}


def test_whoever_has_the_address_alone_cannot_sign_up(browser, closed):
    visitor = browser()
    assert visitor.get("/auth/options").json() == {"signup": "code"}
    for body in (_newcomer(), _newcomer(code=""), _newcomer(code="K7QM-2XRT-9PWB")):
        refused = visitor.post("/auth/register", body)
        assert (refused.status_code, refused.json()["code"]) == (403, "signup_code")
        assert browser().post("/auth/login", {"email": body["email"], "password": PASSWORD}).status_code == 401


@pytest.mark.parametrize("typed", ["K7QM-2XRT-9PWA", " k7qm 2xrt 9pwa ", "k7qm2xrt9pwa"])
def test_the_code_may_be_typed_as_people_type(browser, closed, typed):
    assert browser().post("/auth/register", _newcomer(code=typed)).status_code == 201


def test_a_computer_of_ones_own_asks_for_no_code(browser):
    assert browser().get("/auth/options").json() == {"signup": "open"}


def _public(**more):
    return Settings(
        _env_file=None, env="prod", database_url="postgresql+psycopg://a:b@db/x", public_url="https://ascend.example",
        secret_key="x" * 40, run_worker=False, **more,
    )  # fmt: skip


def test_a_public_server_is_never_open_by_an_oversight():
    with pytest.raises(ValueError, match="signup_code"):
        _public()
    assert _public(signup_code="K7QM-2XRT-9PWA").signup_code
    assert _public(open_signup=True).open_signup
