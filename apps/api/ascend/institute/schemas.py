from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import AwareDatetime, BaseModel, Field, StringConstraints, model_validator

from ..analytics.schemas import InsightsOut
from ..identity.schemas import OrganizationOut

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Role = Literal["owner", "admin", "teacher", "student"]


class ClassIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    subject_id: uuid.UUID | None = None


class ClassPatch(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)] | None = None
    archived: bool | None = None


class ClassOut(BaseModel):
    id: uuid.UUID
    name: str
    subject_id: uuid.UUID | None
    subject: str
    teacher: str
    students: int
    mine: bool
    archived_at: datetime | None


class PersonOut(BaseModel):
    id: uuid.UUID
    name: str


class StudentOut(PersonOut):
    joined_at: datetime


class CodeIn(BaseModel):
    days: int = Field(14, ge=1, le=120)
    uses: int = Field(60, ge=1, le=1000)


class InstituteCodeIn(CodeIn):
    role: Literal["student", "teacher"] = "student"


class CodeOut(BaseModel):
    """Shown once. Only a fingerprint of it is stored."""

    code: str
    expires_at: datetime
    uses: int


class JoinIn(BaseModel):
    code: Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=20)]


class JoinOut(BaseModel):
    organization: OrganizationOut
    class_name: str | None


class AssignmentIn(BaseModel):
    title: Title
    instructions: Annotated[str, StringConstraints(max_length=4000)] = ""
    kind: Literal["lesson", "exam"]
    lesson_id: uuid.UUID | None = None
    exam_id: uuid.UUID | None = None
    due_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def _target(self) -> AssignmentIn:
        if (self.kind == "lesson") != (self.lesson_id is not None) or (self.kind == "exam") != (
            self.exam_id is not None
        ):
            raise ValueError("choose one lesson or one exam")
        return self


class AssignmentPatch(BaseModel):
    title: Title | None = None
    instructions: Annotated[str, StringConstraints(max_length=4000)] | None = None
    due_at: AwareDatetime | None = None


class SubmissionBrief(BaseModel):
    id: uuid.UUID
    status: Literal["submitted", "graded"]
    # The teacher's mark when there is one, otherwise the automatic one. 0 to 1.
    score: float | None
    comment: str
    late: bool
    submitted_at: datetime


class SubmissionOut(SubmissionBrief):
    student: PersonOut


class AssignmentOut(BaseModel):
    id: uuid.UUID
    class_id: uuid.UUID
    class_name: str
    title: str
    instructions: str
    kind: Literal["lesson", "exam"]
    lesson_id: uuid.UUID | None
    exam_id: uuid.UUID | None
    due_at: datetime | None
    status: Literal["draft", "published"]
    submitted: int
    mine: SubmissionBrief | None


class GradeIn(BaseModel):
    score: float | None = Field(None, ge=0, le=1)
    comment: Annotated[str, StringConstraints(max_length=2000)] = ""


class ClassDetail(ClassOut):
    # Students see their class and work, not the list of classmates.
    student_list: list[StudentOut] = Field(serialization_alias="students")
    assignments: list[AssignmentOut]


class StudentRow(BaseModel):
    student: PersonOut
    studied: int
    concepts: int
    mastery: float | None
    answers: int
    minutes_week: int
    last_active_at: datetime | None
    submitted: int
    late: int
    missing: int


class ConceptRow(BaseModel):
    concept_id: uuid.UUID
    title: str
    mastery: float
    students: int


class ClassReport(BaseModel):
    class_id: uuid.UUID
    name: str
    subject: str
    assignments: int
    students: list[StudentRow]
    # Weakest first.
    concepts: list[ConceptRow]


class StudentReport(BaseModel):
    student: PersonOut
    insights: InsightsOut | None
    assignments: list[AssignmentOut]


class InstituteOut(BaseModel):
    name: str
    teachers: int
    students: int
    classes: int
    active_week: int


class MemberOut(BaseModel):
    user_id: uuid.UUID
    name: str
    email: str
    role: Role
    joined_at: datetime


class RoleIn(BaseModel):
    role: Literal["admin", "teacher", "student"]


class AuditOut(BaseModel):
    action: str
    actor: str
    target: str
    details: dict[str, Any]
    created_at: datetime
