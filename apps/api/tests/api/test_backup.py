"""A backup nobody restored is a hope. This restores one."""

import json
import os
import shutil

import pytest
from helpers import study_material
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError

from ascend.core.config import get_settings
from ascend.ops import backup
from tests.conftest import OWNER_URL
from tests.support.guard import only_test_databases

TARGET = os.environ.get(
    "ASCEND_TEST_RESTORE_DATABASE_URL",
    "postgresql+psycopg://ascend_owner:ascend_owner_dev@localhost:5433/ascend_restore",
)
# A restore replaces what is there.
only_test_databases(TARGET, TARGET, os.environ, None)


@pytest.fixture(scope="module", autouse=True)
def _ready():
    if not shutil.which("pg_dump"):
        pytest.skip("pg_dump is not installed")
    if get_settings().bucket_url:
        pytest.skip("backups are for a computer with its own files")
    try:
        create_engine(TARGET).connect().close()
    except OperationalError:
        pytest.skip("no database to restore into")


def test_the_drill_restores_every_row_and_file(student):
    study_material(student)
    result = backup.drill(OWNER_URL, TARGET)
    assert result["ok"], result["different"]
    assert result["tables"] >= 45 and result["rows"] > 60 and result["files"] >= 1


def test_no_backup_is_made_that_would_lack_the_files(tmp_path, monkeypatch):
    monkeypatch.setattr(get_settings(), "bucket_url", "https://bucket.test/storage/v1")
    with pytest.raises(backup.Failed, match="bucket"):
        backup.create(tmp_path, url=OWNER_URL)
    assert list(tmp_path.iterdir()) == []


def test_a_damaged_backup_is_refused_before_anything_is_written(student, tmp_path):
    folder = backup.create(tmp_path, url=OWNER_URL)
    with (folder / "database.dump").open("r+b") as file:
        file.seek(500)
        file.write(b"\x00" * 16)
    with pytest.raises(backup.Failed, match="damaged"):
        backup.restore(folder, TARGET, tmp_path / "out")
    assert backup.fingerprint(TARGET) == {}


def test_a_database_in_use_is_never_overwritten(student, tmp_path):
    folder = backup.create(tmp_path, url=OWNER_URL)
    with pytest.raises(backup.Failed, match="not empty"):
        backup.restore(folder, OWNER_URL, tmp_path / "out")


def test_the_manifest_holds_no_password(student, tmp_path):
    folder = backup.create(tmp_path, url=OWNER_URL)
    manifest = (folder / "manifest.json").read_text()
    assert json.loads(manifest)["tables"]["users"]["rows"] >= 1 and "ascend_owner_dev" not in manifest
