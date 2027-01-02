"""One tenant must never see another, over HTTP or in SQL."""

import pytest
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError

from ascend.core.db import session_for, uuid7


@pytest.fixture
def two(browser):
    a, b = browser().register(), browser().register()
    subject = a.post("/subjects", {"title": "Switching"}).json()
    return a, b, subject


def test_http_hides_another_tenants_row(two):
    a, b, subject = two
    assert a.get(f"/subjects/{subject['id']}").status_code == 200
    for response in (
        b.get(f"/subjects/{subject['id']}"),
        b.patch(f"/subjects/{subject['id']}", {"title": "mine now"}),
        b.delete(f"/subjects/{subject['id']}"),
    ):
        assert response.status_code == 404
    assert b.get("/subjects").json() == []
    assert a.get(f"/subjects/{subject['id']}").json()["title"] == "Switching"


def test_sql_without_any_filter_still_returns_only_the_callers_rows(two):
    a, b, _ = two
    with session_for(a.tenant_id, a.user_id) as db:
        assert db.scalar(text("select count(*) from subjects")) == 1
    with session_for(b.tenant_id, b.user_id) as db:
        assert db.scalar(text("select count(*) from subjects")) == 0


def test_a_session_without_a_tenant_sees_nothing(two):
    with session_for() as db:
        assert db.scalar(text("select count(*) from subjects")) == 0


def test_writing_into_another_tenant_is_refused_by_the_database(two):
    a, b, _ = two
    with pytest.raises(ProgrammingError, match="row-level security"), session_for(b.tenant_id, b.user_id) as db:
        db.execute(
            text(
                "insert into subjects (id, tenant_id, title, description, origin, created_at, updated_at) "
                "values (:i, :t, 'planted', '', 'user', now(), now())"
            ),
            {"i": uuid7(), "t": a.tenant_id},
        )


def test_the_context_does_not_leak_to_the_next_transaction_on_a_pooled_connection(two):
    a, _, _ = two
    with session_for(a.tenant_id, a.user_id) as db:
        assert db.scalar(text("select count(*) from subjects")) == 1
    for _ in range(12):
        with session_for() as db:
            assert db.scalar(text("select current_setting('app.tenant_id', true)")) in ("", None)


def test_notes_are_hidden_from_everyone_but_their_author(browser, two):
    a, _, _ = two
    with session_for(a.tenant_id, a.user_id) as db:
        db.execute(
            text(
                "insert into notes (id, tenant_id, user_id, body, created_at, updated_at) "
                "values (:i, :t, :u, 'private', now(), now())"
            ),
            {"i": uuid7(), "t": a.tenant_id, "u": a.user_id},
        )
    with session_for(a.tenant_id, uuid7()) as db:
        assert db.scalar(text("select count(*) from notes")) == 0


def test_the_audit_trail_cannot_be_rewritten_by_the_application(two):
    a, _, _ = two
    with pytest.raises(ProgrammingError, match="permission denied"), session_for(a.tenant_id, a.user_id) as db:
        db.execute(text("delete from audit_logs"))


def test_the_application_filters_by_tenant_even_without_row_level_security(two, owner):
    """Second lock: the ORM adds the tenant itself. The owner role bypasses the first one."""
    from sqlalchemy import select
    from sqlalchemy.orm import Session

    from ascend.library.models import Subject

    a, b, subject = two
    for api, expected in ((a, 1), (b, 0)):
        with Session(owner) as db:
            db.info.update(tenant_id=api.tenant_id, user_id=api.user_id)
            assert len(db.scalars(select(Subject)).all()) == expected
            assert (db.get(Subject, subject["id"]) is not None) == bool(expected)


# Read before anyone is known (sign-in, joining) or by the worker for everyone. They hold accounts, hashes and queues.
WITHOUT_POLICY = {
    "access_codes", "ai_quotas", "alembic_version", "auth_sessions", "devices", "jobs", "join_codes", "login_throttles",
    "memberships", "organizations", "outbox_events", "recovery_codes", "users",
}  # fmt: skip


def test_every_table_has_a_policy_or_is_named_here(owner):
    """A table added without a policy fails here, not in front of another institute."""
    query = text(
        "select c.relname, c.relrowsecurity and exists(select from pg_policy p where p.polrelid = c.oid) "
        "from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'"
    )
    with owner.connect() as db:
        rows = db.execute(query).all()
    assert {name for name, protected in rows if not protected} == WITHOUT_POLICY


def test_a_page_opened_in_one_space_cannot_act_in_another(browser):
    """The session is one for all tabs of a browser. A tab that was left behind says where it was, and is refused."""
    boss = browser().register("institute")
    person = browser().register()
    home = person.me["organization"]["id"]
    code = boss.post("/institute/codes", {"role": "student"}).json()["code"]
    place = person.post("/join", {"code": code}).json()["organization"]["id"]
    note = {"title": "من البيت", "doc": {"type": "doc", "content": []}, "kind": "note", "base_rev": 0}

    def at(space):
        return {"X-Ascend-Space": space}

    assert person.call("GET", "/subjects", headers=at(home)).status_code == 200
    person.adopt(person.post("/auth/switch", {"org_id": place}))
    for refused in (
        person.call("GET", "/subjects", headers=at(home)),
        person.call("PUT", f"/notes/{uuid7()}", json=note, headers=at(home)),
        person.call("POST", "/reviews", json={"reviews": []}, headers=at(home)),
    ):
        assert (refused.status_code, refused.json()["code"]) == (409, "space_changed")
    assert person.get("/notes/changes").json()["notes"] == []
    assert person.call("GET", "/subjects", headers=at(place)).status_code == 200
    # A client that says nothing, such as an automation, is where its session is.
    assert person.get("/subjects").status_code == 200
