"""Imports every module's tables so that metadata is complete for Alembic and tests."""

from .analytics import models as analytics
from .assessment import models as assessment
from .automation import models as automation
from .core.db import Base
from .identity import models as identity
from .institute import models as institute
from .learning import models as learning
from .library import models as library
from .memory import models as memory
from .notifications import models as notifications
from .planner import models as planner
from .tutor import models as tutor

metadata = Base.metadata

__all__ = [
    "analytics", "assessment", "automation", "identity", "institute", "learning", "library",
    "memory", "metadata", "notifications", "planner", "tutor",
]  # fmt: skip
