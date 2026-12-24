"""How the optional model is loaded, with a stand-in for the library. The real model is measured in test_semantic.py."""

import sys
from array import array
from threading import Event, Thread
from types import SimpleNamespace

import pytest

from ascend.library import embed


class Library:
    """Refuses to learn a model twice, like the real one, and does with a download what the test says."""

    known: list[str]
    fetched: bool
    offline: bool
    slow: Event | None

    @classmethod
    def list_supported_models(cls):
        return [{"model": m} for m in cls.known]

    @classmethod
    def add_custom_model(cls, model, **_details):
        if model in cls.known:
            raise ValueError("already registered")
        cls.known.append(model)

    def __init__(self, _model, local_files_only=False, **_details):
        if not Library.fetched:
            if local_files_only:
                raise ValueError("not on this computer")
            if Library.slow:
                Library.slow.wait(5)
            if Library.offline:
                raise ConnectionError("no internet")
            Library.fetched = True

    def embed(self, texts, batch_size=16):
        return iter([array("f", [1.0]) for _ in texts])


@pytest.fixture(autouse=True)
def library(monkeypatch):
    Library.known, Library.fetched, Library.offline, Library.slow = [], False, False, None
    details = SimpleNamespace(ModelSource=dict, PoolingType=SimpleNamespace(MEAN="mean"))
    monkeypatch.setitem(sys.modules, "fastembed", SimpleNamespace(TextEmbedding=Library))
    monkeypatch.setitem(sys.modules, "fastembed.common", SimpleNamespace(model_description=details))
    monkeypatch.setitem(sys.modules, "fastembed.common.model_description", details)
    monkeypatch.setattr(embed, "_ready", None)
    monkeypatch.setattr(embed, "enough_memory", lambda: True)


def test_a_first_download_that_fails_is_tried_again():
    Library.offline = True
    with pytest.raises(ConnectionError):
        embed.embed_texts(["نص"])
    Library.offline = False
    assert embed.embed_texts(["نص"]) == [[1.0]]


def test_a_question_does_not_fetch_the_model():
    assert embed.embed_query("سؤال") is None
    embed.embed_texts(["نص"])
    assert embed.embed_query("سؤال") == [1.0]


def test_a_question_does_not_wait_for_the_download():
    Library.slow = Event()
    fetching = Thread(target=embed.embed_texts, args=(["نص"],))
    fetching.start()
    try:
        assert embed.embed_query("سؤال") is None
        assert fetching.is_alive()
    finally:
        Library.slow.set()
        fetching.join()
    assert embed.embed_query("سؤال") == [1.0]
