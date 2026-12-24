import pytest


@pytest.fixture(scope="session", autouse=True)
def _database(owner):
    """API tests start from an empty, migrated database. Unit tests need none."""
