"""Says who runs the app. That person sees the page of learners, and gives out the codes.

    uv run python -m ascend.ops.owner name@example.com
    uv run python -m ascend.ops.owner name@example.com --remove

There is no button for this in the app, and no request that does it.
"""

from __future__ import annotations

import argparse
import sys

from sqlalchemy import create_engine, update

from ..core.config import get_settings
from ..identity.models import User


def set_owner(email: str, on: bool) -> bool:
    """False when there is no account with this email."""
    settings = get_settings()
    engine = create_engine(settings.owner_database_url or settings.database_url)
    try:
        with engine.begin() as db:
            done = db.execute(update(User).where(User.email == email.strip()).values(app_owner=on).returning(User.id))
            return done.first() is not None
    finally:
        engine.dispose()


def main() -> int:
    parser = argparse.ArgumentParser(description="Says who runs the app.")
    parser.add_argument("email")
    parser.add_argument("--remove", action="store_true", help="take the mark back")
    given = parser.parse_args()
    if not set_owner(given.email, not given.remove):
        print("No account has this email. Make the account in the app first.", file=sys.stderr)
        return 1
    print("Done. The page of learners is " + ("closed" if given.remove else "open") + " for this account.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
