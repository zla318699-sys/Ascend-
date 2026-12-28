from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response

from ..core.db import utcnow
from ..core.deps import Db, Learner, Manager, Me, Principal, Teacher, require
from ..core.ratelimit import rate_limit
from ..library.router import subject_or_404
from . import schemas as s
from . import service
from .models import Classroom

router = APIRouter(tags=["institute"])
Overseer = Annotated[Principal, Depends(require("institute.view"))]
Auditor = Annotated[Principal, Depends(require("audit.read"))]
Reporter = Annotated[Principal, Depends(require("reports.view"))]


@router.post("/join", dependencies=[Depends(rate_limit("join", 12, 3600))])
def join_with_code(data: s.JoinIn, me: Me) -> s.JoinOut:
    """Adds the caller to a class or an institute. Their own space stays separate."""
    return service.join(me, data.code)


@router.get("/classes")
def list_classes(me: Learner, db: Db) -> list[s.ClassOut]:
    return service.describe_classes(db, me, service.visible_classes(db, me))


@router.post("/classes", status_code=201)
def create_class(data: s.ClassIn, me: Teacher, db: Db) -> s.ClassOut:
    if data.subject_id:
        subject_or_404(db, data.subject_id)
    room = Classroom(tenant_id=me.tenant_id, name=data.name, subject_id=data.subject_id, teacher_id=me.user_id)
    db.add(room)
    db.flush()
    return service.describe_classes(db, me, [room])[0]


@router.get("/classes/{class_id}")
def read_class(class_id: uuid.UUID, me: Learner, db: Db) -> s.ClassDetail:
    return service.detail(db, me, service.class_or_404(db, me, class_id))


@router.patch("/classes/{class_id}")
def update_class(class_id: uuid.UUID, data: s.ClassPatch, me: Teacher, db: Db) -> s.ClassOut:
    room = service.class_or_404(db, me, class_id, manage=True)
    room.name = data.name or room.name
    if data.archived is not None:
        room.archived_at = utcnow() if data.archived else None
    db.flush()
    return service.describe_classes(db, me, [room])[0]


@router.post("/classes/{class_id}/codes", status_code=201)
def create_class_code(class_id: uuid.UUID, data: s.CodeIn, me: Teacher, db: Db) -> s.CodeOut:
    room = service.class_or_404(db, me, class_id, manage=True)
    return service.issue_code(db, me, "student", data, room.id)


@router.delete("/classes/{class_id}/codes", status_code=204)
def revoke_class_codes(class_id: uuid.UUID, me: Teacher, db: Db) -> None:
    service.revoke_codes(db, me, service.class_or_404(db, me, class_id, manage=True).id)


@router.get("/classes/{class_id}/report")
def read_class_report(class_id: uuid.UUID, me: Reporter, db: Db) -> s.ClassReport:
    return service.report(db, me, service.class_or_404(db, me, class_id, manage=True))


@router.get("/classes/{class_id}/report.csv", dependencies=[Depends(rate_limit("report-table", 20, 3600))])
def export_class_report(class_id: uuid.UUID, me: Reporter, db: Db) -> Response:
    room = service.class_or_404(db, me, class_id, manage=True)
    # The mark at the front tells a spreadsheet that the letters are not Latin ones.
    return Response(
        "\ufeff" + service.report_table(db, me, room), media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="class-{utcnow():%Y-%m-%d}.csv"', "Cache-Control": "no-store"},
    )  # fmt: skip


@router.get("/classes/{class_id}/students/{student_id}")
def read_student_report(class_id: uuid.UUID, student_id: uuid.UUID, me: Reporter, db: Db) -> s.StudentReport:
    return service.student_report(db, me, service.class_or_404(db, me, class_id, manage=True), student_id)


@router.post("/classes/{class_id}/assignments", status_code=201)
def create_assignment(class_id: uuid.UUID, data: s.AssignmentIn, me: Teacher, db: Db) -> s.AssignmentOut:
    room = service.class_or_404(db, me, class_id, manage=True)
    return service.describe_assignments(db, me, [service.assign(db, me, room, data)])[0]


@router.get("/assignments")
def list_assignments(me: Learner, db: Db) -> list[s.AssignmentOut]:
    """Published work of the classes the caller studies in."""
    return service.for_student(db, me)


@router.patch("/assignments/{assignment_id}")
def update_assignment(assignment_id: uuid.UUID, data: s.AssignmentPatch, me: Teacher, db: Db) -> s.AssignmentOut:
    row = service.assignment_or_404(db, me, assignment_id)
    for name, value in data.model_dump(exclude_unset=True).items():
        if value is not None or name == "due_at":
            setattr(row, name, value)
    db.flush()
    return service.describe_assignments(db, me, [row])[0]


@router.post("/assignments/{assignment_id}/publish")
def publish_assignment(assignment_id: uuid.UUID, me: Teacher, db: Db) -> s.AssignmentOut:
    row = service.assignment_or_404(db, me, assignment_id)
    service.publish_assignment(db, me, row)
    return service.describe_assignments(db, me, [row])[0]


@router.delete("/assignments/{assignment_id}", status_code=204)
def delete_assignment(assignment_id: uuid.UUID, me: Teacher, db: Db) -> None:
    service.discard(db, me, service.assignment_or_404(db, me, assignment_id))


@router.get("/assignments/{assignment_id}/submissions")
def list_submissions(assignment_id: uuid.UUID, me: Teacher, db: Db) -> list[s.SubmissionOut]:
    return service.submissions(db, service.assignment_or_404(db, me, assignment_id))


@router.put("/submissions/{submission_id}/grade")
def grade_submission(submission_id: uuid.UUID, data: s.GradeIn, me: Teacher, db: Db) -> s.SubmissionOut:
    return service.grade(db, me, submission_id, data)


@router.get("/institute")
def read_institute(me: Overseer, db: Db) -> s.InstituteOut:
    return service.overview(db, me)


@router.post("/institute/codes", status_code=201)
def create_institute_code(data: s.InstituteCodeIn, me: Manager, db: Db) -> s.CodeOut:
    return service.issue_code(db, me, data.role, data, None)


@router.get("/institute/members")
def list_members(me: Manager, db: Db) -> list[s.MemberOut]:
    return service.members(db, me)


@router.patch("/institute/members/{user_id}")
def update_member(user_id: uuid.UUID, data: s.RoleIn, me: Manager, db: Db) -> s.MemberOut:
    return service.set_role(db, me, user_id, data.role)


@router.delete("/institute/members/{user_id}", status_code=204)
def remove_member(user_id: uuid.UUID, me: Manager, db: Db) -> None:
    service.remove_member(db, me, user_id)


@router.get("/institute/audit")
def read_audit_trail(me: Auditor, db: Db, limit: Annotated[int, Query(ge=1, le=200)] = 60) -> list[s.AuditOut]:
    return service.trail(db, me, limit)
