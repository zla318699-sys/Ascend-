import pytest
from helpers import joined, study_material


@pytest.fixture(scope="session", autouse=True)
def _database(owner):
    """API tests start from an empty, migrated database. Unit tests need none."""


# An institute, its material, a teacher, a class, its code and a learner who came in with it.


@pytest.fixture
def boss(browser):
    return browser().register("institute", name="مدير المعهد")


@pytest.fixture
def material(boss):
    return study_material(boss)


@pytest.fixture
def teacher(boss, browser):
    return joined(browser, boss.post("/institute/codes", {"role": "teacher"}).json()["code"], "مدرسة")


@pytest.fixture
def classroom(teacher, material):
    return teacher.post("/classes", {"name": "شبكات أ", "subject_id": material["id"]}).json()


@pytest.fixture
def code(teacher, classroom):
    return teacher.post(f"/classes/{classroom['id']}/codes", {}).json()["code"]


@pytest.fixture
def pupil(browser, code):
    return joined(browser, code)
