from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator, model_validator

from ..core.clock import DEFAULT_ZONE, zone
from .passwords import check_strength

ThemeId = Literal["snow-white", "sage-whiskers", "cream-fur", "kitten-caramel", "coffee-brown", "ocean-granite"]
StyleId = Literal["botanical", "glass", "spatial", "liquid", "bento", "clay", "maximal", "brutal", "realism"]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Password = Annotated[str, StringConstraints(min_length=10, max_length=200)]


class Reminders(BaseModel):
    model_config = ConfigDict(extra="forbid")
    enabled: bool = False
    reviews: bool = True
    exams: bool = True
    missed: bool = True


class Preferences(BaseModel):
    """Every personal setting, with calm defaults. The learner can change all of them."""

    model_config = ConfigDict(extra="forbid")
    theme: ThemeId = "sage-whiskers"
    # Shape and material. Chosen apart from the room, which is colour and light.
    style: StyleId = "botanical"
    mode: Literal["light", "dark", "system"] = "system"
    motion: Literal["system", "full", "none"] = "system"
    scene: Literal["auto", "flat"] = "auto"
    # "light" leaves out glass, large pictures and live scenes.
    power: Literal["auto", "light", "full"] = "auto"
    daylight: Literal["follow", "steady"] = "follow"
    # Only what is next: no counts, badges or suggestions on the way.
    quiet: bool = False
    locale: Literal["ar", "en"] = "ar"
    digits: Literal["arab", "latn"] = "arab"
    timezone: str = DEFAULT_ZONE
    weekly_goal_minutes: int = Field(360, ge=30, le=3000)
    block_minutes: int = Field(40, ge=15, le=90)
    explain: Literal["simple", "detailed", "example_first"] = "simple"
    # Where a part has a picture or a simulation, it comes before the words.
    visual_first: bool = False
    target_mastery: float = Field(0.8, ge=0.6, le=0.95)
    ladder: list[int] = Field(default_factory=lambda: [1, 4, 7, 14, 30, 60], min_length=2, max_length=10)
    personalise: bool = True
    reminders: Reminders = Field(default_factory=Reminders)

    @field_validator("timezone")
    @classmethod
    def _known_zone(cls, value: str) -> str:
        zone(value)
        return value

    @field_validator("ladder")
    @classmethod
    def _rising(cls, value: list[int]) -> list[int]:
        if any(d < 1 or d > 365 for d in value) or sorted(set(value)) != value:
            raise ValueError("intervals must rise from 1 to at most 365 days")
        return value


class PreferencesPatch(BaseModel):
    """Any subset of preferences. Merged, then validated as a whole."""

    model_config = ConfigDict(extra="allow")


class AuthOptions(BaseModel):
    signup: Literal["open", "code"]


class Register(BaseModel):
    email: EmailStr
    password: Password
    display_name: Name
    account_type: Literal["student", "teacher", "institute"] = "student"
    organization_name: Name | None = None
    # Only where the server asks for one: GET /auth/options.
    code: Annotated[str, StringConstraints(max_length=60)] = ""

    @model_validator(mode="after")
    def _strength(self) -> Register:
        check_strength(self.password, self.email, self.display_name)
        if self.account_type != "student" and not self.organization_name:
            raise ValueError("organization_name is required")
        return self


class Login(BaseModel):
    email: EmailStr
    password: Annotated[str, StringConstraints(max_length=200)]


class PasswordChange(BaseModel):
    current: Annotated[str, StringConstraints(max_length=200)]
    new: Password


class Confirm(BaseModel):
    # A learner who came in with a code has no password, and types the code here.
    password: Annotated[str, StringConstraints(max_length=200)]


class Recover(BaseModel):
    email: EmailStr
    code: Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)]
    new_password: Password


class RecoveryCodes(BaseModel):
    codes: list[str]


class UserOut(BaseModel):
    id: uuid.UUID
    # None for a learner who came in with a code. Then there is no password either.
    email: str | None
    display_name: str
    preferences: Preferences
    onboarded: bool


class OrganizationOut(BaseModel):
    id: uuid.UUID
    name: str
    kind: Literal["personal", "teacher", "institute"]
    role: Literal["owner", "admin", "teacher", "student"]


class MeOut(BaseModel):
    user: UserOut
    organization: OrganizationOut
    role: Literal["owner", "admin", "teacher", "student"]
    permissions: list[str]
    csrf_token: str
    memberships: list[OrganizationOut]


class DeviceOut(BaseModel):
    id: uuid.UUID
    device: str
    created_at: datetime
    last_seen_at: datetime
    current: bool


class SwitchOrg(BaseModel):
    org_id: uuid.UUID


class ProfilePatch(BaseModel):
    display_name: Name | None = None
    onboarded: bool | None = None


# --- codes --------------------------------------------------------------------


class CodeEntry(BaseModel):
    code: Annotated[str, StringConstraints(max_length=40)]
    # What the phone calls itself. The owner sees it when another phone asks to be let in.
    phone: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ""


class EntryOut(BaseModel):
    """Where somebody at the door stands. `me` is there only for whoever is in."""

    status: Literal["in", "waiting", "refused"]
    asked_at: datetime | None = None
    me: MeOut | None = None


class NewStudent(BaseModel):
    name: Name


class NewCodeOut(BaseModel):
    """The code is in this answer and nowhere else. After it only a digest is left."""

    id: uuid.UUID
    name: str
    code: str
    closes_at: datetime


class AskingOut(BaseModel):
    id: uuid.UUID
    phone: str
    asked_at: datetime
    # It calls itself what the old one did. Most often the app was removed and put back.
    same_phone: bool


class LearnerOut(BaseModel):
    id: uuid.UUID
    name: str
    state: Literal["new", "in", "waiting", "closed", "stopped"]
    phone: str | None
    last_seen_at: datetime | None
    closes_at: datetime | None
    stopped_at: datetime | None
    asking: AskingOut | None


class LearnersOut(BaseModel):
    # Whoever was stopped, or never came in time, is not counted.
    count: int
    limit: int
    students: list[LearnerOut]
