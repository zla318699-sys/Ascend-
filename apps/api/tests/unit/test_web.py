"""The built app is sent small, fresh when it must be, and never from outside its folder."""

import base64
import gzip
import hashlib

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from ascend import web

SCRIPT = b"console.log('ascend');" * 200


@pytest.fixture
def client(tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>ASCEND</title>")
    (dist / "sw.js").write_bytes(SCRIPT)
    (dist / "manifest.webmanifest").write_text("{}")
    (dist / "assets" / "index-abc.js").write_bytes(SCRIPT)
    (dist / "assets" / "index-abc.js.br").write_bytes(b"pretend brotli")
    (dist / "assets" / "index-abc.js.gz").write_bytes(gzip.compress(SCRIPT))
    (tmp_path / "secret.txt").write_text("no")
    app = FastAPI()
    web.mount(app, dist)
    return TestClient(app)


def get(client, path, **headers):
    return client.request("GET", path, headers={k.replace("_", "-"): v for k, v in headers.items()})


def test_the_smallest_copy_the_browser_understands_is_sent(client):
    with client.stream("GET", "/assets/index-abc.js", headers={"accept-encoding": "gzip, deflate, br, zstd"}) as r:
        assert r.headers["content-encoding"] == "br"
        assert b"".join(r.iter_raw()) == b"pretend brotli"
        assert r.headers["content-type"].startswith("text/javascript")
        assert r.headers["vary"] == "Accept-Encoding"
        assert "immutable" in r.headers["cache-control"]
    r = get(client, "/assets/index-abc.js", accept_encoding="gzip")
    assert (r.headers["content-encoding"], r.content) == ("gzip", SCRIPT)
    r = get(client, "/assets/index-abc.js", accept_encoding="identity")
    assert "content-encoding" not in r.headers
    assert (r.content, r.headers["vary"]) == (SCRIPT, "Accept-Encoding")


def test_a_refused_encoding_is_not_sent(client):
    r = get(client, "/assets/index-abc.js", accept_encoding="br;q=0, gzip;q=0.5")
    assert r.headers["content-encoding"] == "gzip"


def test_a_page_that_did_not_change_is_not_sent_again(client):
    first = get(client, "/")
    assert first.headers["cache-control"] == "no-cache"
    again = get(client, "/", if_none_match=first.headers["etag"])
    assert (again.status_code, again.content) == (304, b"")


def test_routes_open_the_app_and_missing_files_do_not(client):
    assert "ASCEND" in get(client, "/library/123").text
    assert get(client, "/assets/gone-xyz.js").status_code == 404
    for path in ("/..%2fsecret.txt", "/%2e%2e/secret.txt", "/assets/..%2f..%2fsecret.txt"):
        assert get(client, path).text != "no"


def test_the_page_may_run_its_own_inline_script_and_no_other(tmp_path):
    """The start-up script is inside the page. Its hash, and nothing broader, is added to the policy."""
    from ascend.core.middleware import CSP, Guard

    dist = tmp_path / "dist"
    dist.mkdir()
    script = "document.documentElement.dataset.mode='dark'"
    (dist / "index.html").write_text(f'<script>{script}</script><script type="module" src="/a.js"></script>')
    app = FastAPI()
    web.mount(app, dist)
    app.add_middleware(Guard)
    policy = TestClient(app).get("/").headers["content-security-policy"]
    expected = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
    assert f"script-src 'self' 'sha256-{expected}'" in policy
    assert "unsafe" not in policy.split("script-src")[1].split(";")[0]
    assert policy.count("sha256-") == 1
    assert "sha256-" not in CSP
    # A new build while the server runs brings another script. Its page must not arrive with the old permission.
    (dist / "index.html").write_text("<script>document.title='new'</script>")
    fresh = base64.b64encode(hashlib.sha256(b"document.title='new'").digest()).decode()
    renewed = TestClient(app).get("/").headers["content-security-policy"]
    assert f"'sha256-{fresh}'" in renewed and expected not in renewed


def test_a_cache_in_front_may_keep_files_that_never_change_and_not_the_page(client):
    """On the internet a host keeps copies near the visitor, when it is told that everybody gets the same file."""
    assert "s-maxage=31536000" in get(client, "/assets/index-abc.js").headers["cache-control"]
    assert get(client, "/").headers["cache-control"] == "no-cache"


def test_vercel_opens_the_page_while_the_server_is_asleep(client):
    """Waking it takes five seconds. Vercel keeps the page until the next version, and no browser is told to keep it."""
    for name in ("/", "/library", "/sw.js", "/manifest.webmanifest"):
        page = get(client, name)
        assert (
            page.headers["vercel-cdn-cache-control"] == "max-age=31536000"
            and page.headers["cache-control"] == "no-cache"
        )
    assert "vercel-cdn-cache-control" not in get(client, "/assets/index-abc.js").headers
    assert "vercel-cdn-cache-control" not in get(client, "/assets/gone.js").headers


def test_whoever_only_asks_for_the_headers_gets_them(client):
    """Link previews and uptime checks do."""
    for path in ("/", "/library/1", "/assets/index-abc.js"):
        answer = client.request("HEAD", path)
        assert answer.status_code == 200 and answer.content == b"" and int(answer.headers["content-length"]) > 0
    assert client.request("HEAD", "/assets/none.js").status_code == 404


@pytest.mark.parametrize("folder", ["objects", "models", "worlds/switching"])
def test_a_picture_with_a_mark_in_its_address_is_kept_for_good(client, tmp_path, folder):
    """The mark says what the file holds, so the same address never means another picture. Without it, it is looked at again."""
    place = tmp_path / "dist" / folder
    place.mkdir(parents=True)
    (place / "moon.webp").write_bytes(b"a moon")
    assert "immutable" in get(client, f"/{folder}/moon.webp?v=1a2b").headers["cache-control"]
    assert "immutable" not in get(client, f"/{folder}/moon.webp").headers["cache-control"]
