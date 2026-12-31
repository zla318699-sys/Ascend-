"""What each role may do in each kind of organisation."""

from __future__ import annotations

from .models import User

LEARN = frozenset({"learn", "library.read"})
AUTHOR = LEARN | {"library.manage", "exams.manage"}
TEACH = AUTHOR | {"classes.manage", "reports.view"}
MANAGE = TEACH | {"members.manage", "institute.view", "audit.read"}

_TABLE: dict[tuple[str, str], frozenset[str]] = {
    ("personal", "owner"): AUTHOR,
    ("teacher", "owner"): TEACH | {"members.manage", "audit.read"},
    ("teacher", "student"): LEARN,
    ("institute", "owner"): MANAGE,
    ("institute", "admin"): MANAGE,
    ("institute", "teacher"): TEACH,
    ("institute", "student"): LEARN,
}


def permissions_for(kind: str, role: str) -> frozenset[str]:
    return _TABLE.get((kind, role), frozenset())


def with_owner(user: User, permissions: frozenset[str]) -> frozenset[str]:
    """Whoever runs the app gives out codes, in whichever space they are."""
    return permissions | {"codes.manage"} if user.app_owner else permissions
