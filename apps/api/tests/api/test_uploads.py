"""Files, wherever they are kept, and large ones that arrive in parts. Every test runs with files on this computer's disk
and with files in a bucket, where each request may find an empty disk."""

import shutil
import uuid
from datetime import timedelta

import pytest
from helpers import FIXTURES, upload
from pydantic import SecretStr
from sqlalchemy import text

from ascend.core import storage
from ascend.core.config import get_settings
from ascend.core.jobs import run_due
from tests.support.bucket import KEY, FakeBucket

GUIDE = (FIXTURES / "guide.pdf").read_bytes()


store: list[FakeBucket] = []


@pytest.fixture
def small(monkeypatch):
    """Small blocks, so that a short file has many, and an empty disk."""
    monkeypatch.setattr(storage, "BLOCK", 8_000)
    monkeypatch.setattr(get_settings(), "bucket_url", "")
    shutil.rmtree(storage.root())
    storage._bucket.cache_clear()
    yield
    storage._bucket.cache_clear()
    store.clear()


@pytest.fixture
def remote(small, monkeypatch):
    """Files are kept in a bucket."""
    fake = FakeBucket()
    store.append(fake)
    monkeypatch.setattr(get_settings(), "bucket_url", "https://bucket.test/storage/v1")
    monkeypatch.setattr(get_settings(), "bucket_key", SecretStr(KEY))
    monkeypatch.setattr(storage, "_client", lambda: fake.client(**{"x-ascend-key": KEY}))
    return fake


@pytest.fixture(params=["disk", "bucket"])
def files(request, small):
    """Returns a way to lose the disk, as a host does between requests. On a computer the disk stays."""
    if request.param == "disk":
        return lambda: None
    request.getfixturevalue("remote")
    return lambda: shutil.rmtree(storage.root())


@pytest.fixture
def subject(student):
    return student.post("/subjects", {"title": "Switching"}).json()


def begin(api, subject, data=GUIDE, **more):
    return api.post(f"/subjects/{subject['id']}/uploads", {"filename": "guide.pdf", "size": len(data), **more})


def parts_of(started, data=GUIDE):
    size = started["part_size"]
    return [data[i : i + size] for i in range(0, len(data), size)]


def send(api, started, number, data):
    return api.call(
        "PUT",
        f"/uploads/{started['id']}/parts/{number}",
        content=data,
        headers={"Content-Type": "application/octet-stream"},
    )


def kept():
    """Every file that is stored now, whole or in part, by its key."""
    if store:
        return sorted({name.rpartition("/")[0] for name in store[0].objects})
    return sorted({str(p.relative_to(storage.root()).with_suffix(".pdf")) for p in storage.root().glob("*/*")})


def test_a_large_file_arrives_in_parts(student, subject, files):
    started = begin(student, subject, title="Switching notes").json()
    assert started["parts"] == len(parts_of(started)) > 3
    for number, part in enumerate(parts_of(started)):
        files()
        assert send(student, started, number, part).status_code == 204
    files()
    done = student.post(f"/uploads/{started['id']}/finish")
    assert done.status_code == 201 and done.json()["status"] == "queued", done.text
    files()
    run_due()
    files()
    document = student.get(f"/documents/{done.json()['id']}").json()
    assert (document["status"], document["title"], document["size"]) == ("ready", "Switching notes", len(GUIDE))
    assert student.get(f"/documents/{document['id']}/file").content == GUIDE


def test_a_part_may_come_twice_and_in_any_order(student, subject, files):
    """An answer that is lost on a weak network makes the page send the same part again."""
    started = begin(student, subject).json()
    numbered = list(enumerate(parts_of(started)))
    for number, part in [*reversed(numbered), numbered[1]]:
        assert send(student, started, number, part).status_code == 204
    done = student.post(f"/uploads/{started['id']}/finish")
    assert student.get(f"/documents/{done.json()['id']}/file").content == GUIDE


def test_asking_twice_to_finish_gives_the_same_document(student, subject, files):
    """The answer to the first request may be lost on the way."""
    started = begin(student, subject).json()
    for number, part in enumerate(parts_of(started)):
        send(student, started, number, part)
    first, second = (student.post(f"/uploads/{started['id']}/finish") for _ in range(2))
    assert (first.status_code, second.status_code) == (201, 200) and first.json()["id"] == second.json()["id"]
    assert student.get(f"/documents/{first.json()['id']}/file").content == GUIDE


def test_a_missing_part_is_said_and_may_still_come(student, subject, files):
    started = begin(student, subject).json()
    parts = parts_of(started)
    for number, part in enumerate(parts):
        if number != 2:
            send(student, started, number, part)
    early = student.post(f"/uploads/{started['id']}/finish")
    assert (early.status_code, early.json()["code"]) == (409, "upload_incomplete")
    send(student, started, 2, parts[2])
    assert student.post(f"/uploads/{started['id']}/finish").status_code == 201


@pytest.mark.parametrize(("number", "size"), [(0, 7_999), (0, 8_001), (99, 8_000)])
def test_a_part_that_does_not_fit_is_refused(student, subject, files, number, size):
    started = begin(student, subject).json()
    answer = send(student, started, number, b"%PDF-" + b"x" * (size - 5))
    assert (answer.status_code, answer.json()["code"]) == (422, "wrong_part")


def test_the_first_part_shows_that_it_is_not_a_pdf(student, subject, files):
    started = begin(student, subject, b"x" * 20_000).json()
    answer = send(student, started, 0, b"x" * 8_000)
    assert (answer.status_code, answer.json()["code"]) == (422, "not_a_pdf")
    assert kept() == [] and send(student, started, 1, b"x" * 8_000).status_code == 404


def test_a_file_over_the_limit_is_refused_before_it_is_sent(student, subject, files):
    size = get_settings().max_upload_mb * 1024 * 1024 + 1
    answer = student.post(f"/subjects/{subject['id']}/uploads", {"filename": "book.pdf", "size": size})
    assert (answer.status_code, answer.json()["code"]) == (413, "too_large")


def test_the_same_file_is_stored_once_however_it_comes(student, subject, files):
    first = upload(student, subject["id"], "guide.pdf").json()
    before = kept()
    started = begin(student, subject).json()
    for number, part in enumerate(parts_of(started)):
        send(student, started, number, part)
    again = student.post(f"/uploads/{started['id']}/finish")
    assert (again.status_code, again.json()["id"]) == (200, first["id"])
    assert kept() == before and len(before) == 1


def test_an_upload_belongs_to_whoever_began_it(student, browser, subject, files):
    started = begin(student, subject).json()
    stranger = browser().register()
    assert send(stranger, started, 0, parts_of(started)[0]).status_code == 404
    assert stranger.post(f"/uploads/{started['id']}/finish").status_code == 404


def test_an_upload_nobody_finished_is_cleared_after_a_day(student, subject, files, owner):
    old, fresh = begin(student, subject).json(), begin(student, subject).json()
    for started in (old, fresh):
        send(student, started, 0, parts_of(started)[0])
    with owner.begin() as db:
        waits = "select run_after - now() from jobs where key = :k"
        assert db.scalar(text(waits), {"k": f"upload:{old['id']}"}) > timedelta(hours=23)
        db.execute(text("update jobs set run_after = now() where key = :k"), {"k": f"upload:{old['id']}"})
    assert len(kept()) == 2
    run_due()
    assert len(kept()) == 1
    assert send(student, old, 1, parts_of(old)[1]).status_code == 404
    assert send(student, fresh, 1, parts_of(fresh)[1]).status_code == 204


def test_deleting_removes_the_file_wherever_it_is(student, browser, subject, files):
    neighbour = browser().register()
    theirs = neighbour.post("/subjects", {"title": "Databases"}).json()
    upload(neighbour, theirs["id"], "exam.pdf")
    mine = upload(student, subject["id"], "guide.pdf").json()
    upload(student, subject["id"], "solution.pdf")
    files()
    assert len(kept()) == 3
    student.delete(f"/documents/{mine['id']}")
    assert len(kept()) == 2
    student.post("/me/delete", {"password": "olive-branch-27"})
    assert len(kept()) == 1 and kept()[0].startswith(str(neighbour.tenant_id))


def test_the_export_waits_wherever_files_are_kept(student, subject, files):
    upload(student, subject["id"], "guide.pdf")
    student.post("/me/export", {"password": "olive-branch-27"})
    files()
    run_due()
    files()
    state = student.get("/me/export").json()
    pack = student.get("/me/export/file")
    assert state["status"] == "ready" and state["size"] == len(pack.content) and pack.content[:2] == b"PK"


# --- the bucket alone --------------------------------------------------------


def _key():
    return f"{uuid.uuid4()}/{uuid.uuid4()}.pdf"


def test_a_short_outage_is_tried_again(remote, monkeypatch):
    monkeypatch.setattr(storage, "PAUSES", (0, 0))
    key = _key()
    remote.failures = [503, 429]
    storage.put_block(key, 0, b"%PDF-1.4")
    remote.failures = [502]
    assert storage.path_for(key).read_bytes() == b"%PDF-1.4"


def test_a_long_outage_is_an_error_and_not_an_empty_file(remote, monkeypatch):
    monkeypatch.setattr(storage, "PAUSES", (0, 0))
    key = _key()
    storage.put_block(key, 0, b"%PDF-1.4")
    remote.failures = [503] * 10
    with pytest.raises(storage.Unavailable):
        storage.path_for(key)
    remote.failures = []
    assert storage.path_for(key).read_bytes() == b"%PDF-1.4"


def test_a_file_that_is_not_there_is_not_there(remote):
    assert not storage.path_for(_key()).exists()


def test_a_wrong_key_opens_nothing_and_the_app_does_not_start_with_it(remote, monkeypatch):
    """The bucket answers a deletion with a wrong key as if all were well, so files would stay behind in silence."""
    key = _key()
    storage.put_block(key, 0, b"%PDF-1.4")
    storage.check()
    monkeypatch.setattr(storage, "_client", lambda: remote.client(**{"x-ascend-key": "guess"}))
    storage._bucket.cache_clear()
    assert not storage.path_for(key).exists()
    with pytest.raises(RuntimeError, match="ASCEND_BUCKET_KEY"):
        storage.check()


def test_the_app_starts_while_the_bucket_is_away_for_a_moment(remote, monkeypatch):
    monkeypatch.setattr(storage, "PAUSES", ())
    storage._bucket.cache_clear()
    remote.failures = [503]
    storage.check()


def test_a_deletion_that_removed_nothing_is_not_taken_for_done(remote):
    key = _key()
    storage.put_block(key, 0, b"%PDF-1.4")
    remote.objects = type("Held", (dict,), {"pop": lambda *_: None})(remote.objects)
    with pytest.raises(storage.Unavailable):
        storage.remove(key)


def test_the_copies_on_the_small_disk_do_not_grow_without_end(remote, monkeypatch):
    monkeypatch.setattr(storage, "COPIES", 20_000)
    keys = [_key(), f"exports/{uuid.uuid4()}.zip", _key(), _key()]
    for key in keys:
        storage.put_block(key, 0, b"x" * 8_000)
        storage.path_for(key)
    on_disk = [p for p in get_settings().data_dir.rglob("*") if p.is_file()]
    assert len(on_disk) == 2 and storage.path_for(keys[0]).stat().st_size == 8_000
