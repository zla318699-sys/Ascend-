"""Classes, codes, assignments and the reports a teacher is allowed to read."""

from __future__ import annotations

import re
import secrets
import uuid
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from ..analytics import activity
from ..analytics.insights import insights
from ..analytics.mastery import Belief
from ..analytics.models import LearningEvent, Mastery
from ..assessment.models import Attempt, Exam
from ..core.audit import audit
from ..core.db import bind_context, session_for, utcnow
from ..core.deps import Actor
from ..core.errors import AppError, conflict, forbidden, not_found
from ..core.events import ExamSubmitted, LessonCompleted, on
from ..core.jobs import enqueue, handles
from ..core.security import keyed_digest
from ..identity.models import AuditLog, Membership, Organization, User
from ..identity.schemas import OrganizationOut, Preferences
from ..learning.models import Lesson, StudySession
from ..library.models import Concept, Subject
from ..notifications.service import notify
from . import schemas as s
from .models import Assignment, Classroom, Enrollment, JoinCode, Submission

ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # nothing that reads two ways
RANK = {"student": 0, "teacher": 1, "admin": 2, "owner": 3}


# --- classes ------------------------------------------------------------------------


def visible_classes(db: Session, me: Actor) -> list[Classroom]:
    query = select(Classroom).order_by(Classroom.archived_at.is_not(None), Classroom.created_at)
    if me.can("members.manage"):
        pass
    elif me.can("classes.manage"):
        query = query.where(Classroom.teacher_id == me.user_id)
    else:
        query = query.where(
            Classroom.id.in_(select(Enrollment.classroom_id).where(Enrollment.user_id == me.user_id)),
            Classroom.archived_at.is_(None),
        )
    return list(db.scalars(query))


def class_or_404(db: Session, me: Actor, class_id: uuid.UUID, manage: bool = False) -> Classroom:
    """`manage` asks for the teacher of the class or a manager. Everyone else gets the same 404."""
    room = db.scalar(select(Classroom).where(Classroom.id == class_id))
    if room is None:
        raise not_found("class")
    runs = me.can("members.manage") or (me.can("classes.manage") and room.teacher_id == me.user_id)
    if manage and not me.can("classes.manage"):
        raise forbidden()
    enrolled = not manage and db.scalar(
        select(Enrollment.id).where(Enrollment.classroom_id == room.id, Enrollment.user_id == me.user_id)
    )
    if not runs and not enrolled:
        raise not_found("class")
    return room


def describe_classes(db: Session, me: Actor, rooms: list[Classroom]) -> list[s.ClassOut]:
    ids = [r.id for r in rooms]
    counts = {
        row[0]: row[1]
        for row in db.execute(
            select(Enrollment.classroom_id, func.count())
            .where(Enrollment.classroom_id.in_(ids))
            .group_by(Enrollment.classroom_id)
        )
    }
    names = _names(db, {r.teacher_id for r in rooms})
    subjects = {x.id: x.title for x in db.scalars(select(Subject).where(Subject.id.in_({r.subject_id for r in rooms})))}
    return [
        s.ClassOut(
            id=r.id, name=r.name, subject_id=r.subject_id, subject=subjects.get(r.subject_id, "") if r.subject_id else "",
            teacher=names.get(r.teacher_id, ""), students=counts.get(r.id, 0), mine=r.teacher_id == me.user_id,
            archived_at=r.archived_at,
        )
        for r in rooms
    ]  # fmt: skip


def _names(db: Session, ids: set[uuid.UUID]) -> dict[uuid.UUID, str]:
    return {row[0]: row[1] for row in db.execute(select(User.id, User.display_name).where(User.id.in_(ids)))}


def _students(db: Session, class_id: uuid.UUID) -> list[s.StudentOut]:
    rows = db.execute(
        select(User.id, User.display_name, Enrollment.joined_at)
        .join(Enrollment, Enrollment.user_id == User.id)
        .where(Enrollment.classroom_id == class_id)
        .order_by(User.display_name)
    )
    return [s.StudentOut(id=i, name=n, joined_at=at) for i, n, at in rows]


def detail(db: Session, me: Actor, room: Classroom) -> s.ClassDetail:
    runs = me.can("classes.manage")
    query = select(Assignment).where(Assignment.classroom_id == room.id).order_by(Assignment.created_at.desc())
    if not runs:
        query = query.where(Assignment.published_at.is_not(None))
    brief = describe_classes(db, me, [room])[0]
    return s.ClassDetail(
        **brief.model_dump(), student_list=_students(db, room.id) if runs else [],
        assignments=describe_assignments(db, me, list(db.scalars(query))),
    )  # fmt: skip


# --- codes --------------------------------------------------------------------------


def _fingerprint(code: str) -> str:
    return keyed_digest("join-code", re.sub(r"[^A-Z0-9]", "", code.upper()))


def issue_code(db: Session, me: Actor, role: str, data: s.CodeIn, class_id: uuid.UUID | None) -> s.CodeOut:
    plain = "".join(secrets.choice(ALPHABET) for _ in range(8))
    row = JoinCode(
        org_id=me.tenant_id, classroom_id=class_id, role=role, code_hash=_fingerprint(plain),
        expires_at=utcnow() + timedelta(days=data.days), uses_left=data.uses,
    )  # fmt: skip
    db.add(row)
    audit(db, me.tenant_id, me.user_id, "invite.created", class_id or "", role=role, uses=data.uses)
    db.flush()
    return s.CodeOut(code=f"{plain[:4]}-{plain[4:]}", expires_at=row.expires_at, uses=data.uses)


def revoke_codes(db: Session, me: Actor, class_id: uuid.UUID) -> None:
    db.execute(
        update(JoinCode)
        .where(JoinCode.org_id == me.tenant_id, JoinCode.classroom_id == class_id, JoinCode.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    audit(db, me.tenant_id, me.user_id, "invite.revoked", class_id)


def join(me: Actor, code: str) -> s.JoinOut:
    """Runs outside the caller's current space, because it opens a new one to them."""
    with session_for() as db:
        row = db.scalar(select(JoinCode).where(JoinCode.code_hash == _fingerprint(code)).with_for_update())
        if row is None or row.revoked_at or row.uses_left < 1 or row.expires_at <= utcnow():
            raise AppError(404, "code_not_valid", "This code is wrong or no longer works")
        org = db.get_one(Organization, row.org_id)
        bind_context(db, org.id, me.user_id)
        member = db.scalar(select(Membership).where(Membership.org_id == org.id, Membership.user_id == me.user_id))
        fresh = False
        if member is None:
            member, fresh = Membership(org_id=org.id, user_id=me.user_id, role=row.role), True
            db.add(member)
        elif RANK[row.role] > RANK[member.role]:
            member.role, fresh = row.role, True
        name = None
        room = db.scalar(select(Classroom).where(Classroom.id == row.classroom_id)) if row.classroom_id else None
        if room is not None:
            name = room.name
            enrolled = db.scalar(
                select(Enrollment.id).where(Enrollment.classroom_id == room.id, Enrollment.user_id == me.user_id)
            )
            if enrolled is None and member.role == "student":
                db.add(Enrollment(tenant_id=org.id, user_id=me.user_id, classroom_id=room.id))
                fresh = True
        if fresh:
            row.uses_left -= 1
            audit(
                db, org.id, me.user_id, "member.joined", me.user_id, role=member.role, room=str(row.classroom_id or "")
            )
        return s.JoinOut(
            organization=OrganizationOut(id=org.id, name=org.name, kind=org.kind, role=member.role), class_name=name
        )


# --- assignments --------------------------------------------------------------------


def assignment_or_404(db: Session, me: Actor, assignment_id: uuid.UUID) -> Assignment:
    found = db.scalar(select(Assignment).where(Assignment.id == assignment_id))
    if found is None:
        raise not_found("assignment")
    class_or_404(db, me, found.classroom_id, manage=True)
    return found


def _brief(row: Submission) -> dict[str, Any]:
    return {
        "id": row.id, "status": row.status, "score": row.teacher_score if row.teacher_score is not None else row.score,
        "comment": row.comment, "late": row.late, "submitted_at": row.submitted_at,
    }  # fmt: skip


def describe_assignments(
    db: Session, me: Actor, rows: list[Assignment], learner: uuid.UUID | None = None
) -> list[s.AssignmentOut]:
    """`learner` is whose hand-ins to show. By default the caller's own."""
    ids = [a.id for a in rows]
    counts = {
        row[0]: row[1]
        for row in db.execute(
            select(Submission.assignment_id, func.count())
            .where(Submission.assignment_id.in_(ids))
            .group_by(Submission.assignment_id)
        )
    }
    own = {
        x.assignment_id: x
        for x in db.scalars(
            select(Submission).where(Submission.assignment_id.in_(ids), Submission.user_id == (learner or me.user_id))
        )
    }
    names = {
        c.id: c.name for c in db.scalars(select(Classroom).where(Classroom.id.in_({a.classroom_id for a in rows})))
    }
    return [
        s.AssignmentOut(
            id=a.id, class_id=a.classroom_id, class_name=names.get(a.classroom_id, ""), title=a.title,
            instructions=a.instructions, kind=a.kind, lesson_id=a.lesson_id, exam_id=a.exam_id, due_at=a.due_at,
            status="published" if a.published_at else "draft", submitted=counts.get(a.id, 0) if me.can("classes.manage") else 0,
            mine=s.SubmissionBrief(**_brief(own[a.id])) if a.id in own else None,
        )
        for a in rows
    ]  # fmt: skip


def for_student(db: Session, me: Actor) -> list[s.AssignmentOut]:
    rooms = select(Enrollment.classroom_id).where(Enrollment.user_id == me.user_id)
    query = (
        select(Assignment)
        .where(Assignment.classroom_id.in_(rooms), Assignment.published_at.is_not(None))
        .order_by(Assignment.due_at.asc().nulls_last(), Assignment.published_at.desc())
        .limit(100)
    )
    return describe_assignments(db, me, list(db.scalars(query)))


def assign(db: Session, me: Actor, room: Classroom, data: s.AssignmentIn) -> Assignment:
    if data.lesson_id and not db.scalar(select(Lesson.id).where(Lesson.id == data.lesson_id)):
        raise not_found("lesson")
    if data.exam_id and not db.scalar(select(Exam.id).where(Exam.id == data.exam_id, Exam.owner_id == me.user_id)):
        raise not_found("exam")
    row = Assignment(tenant_id=me.tenant_id, classroom_id=room.id, **data.model_dump())
    db.add(row)
    db.flush()
    return row


def publish_assignment(db: Session, me: Actor, row: Assignment) -> None:
    if row.published_at:
        return
    row.published_at = utcnow()
    if row.exam_id:
        db.get_one(Exam, row.exam_id).shared = True
    audit(db, me.tenant_id, me.user_id, "assignment.published", row.id)
    for student in _students(db, row.classroom_id):
        # Notifications are private rows, so each is written by a job that acts for its reader.
        enqueue(
            db, me.tenant_id, student.id, "tell_assignment", f"assignment:{row.id}:{student.id}", once=True,
            assignment_id=str(row.id),
        )  # fmt: skip
    db.flush()


@handles("tell_assignment")
def _tell(db: Session, payload: dict[str, Any]) -> None:
    row = db.get(Assignment, uuid.UUID(payload["assignment_id"]))
    if row and row.published_at:
        due = row.due_at.isoformat() if row.due_at else None
        notify(
            db, row.tenant_id, db.info["user_id"], "assignment_new", f"assignment:{row.id}", "/classes", title=row.title, due_at=due
        )  # fmt: skip


def _hand_in(db: Session, event: LessonCompleted | ExamSubmitted, score: float, final: bool, *target: Any) -> None:
    rooms = select(Enrollment.classroom_id).where(Enrollment.user_id == event.user_id)
    for row in db.scalars(
        select(Assignment).where(Assignment.classroom_id.in_(rooms), Assignment.published_at.is_not(None), *target)
    ):
        known = db.scalar(
            select(Submission.id).where(Submission.assignment_id == row.id, Submission.user_id == event.user_id)
        )
        if known:
            continue  # The first hand-in counts. Studying again is practice.
        db.add(
            Submission(
                tenant_id=event.tenant_id, user_id=event.user_id, assignment_id=row.id, score=round(score, 3),
                status="graded" if final else "submitted", late=bool(row.due_at and event.occurred_at > row.due_at),
                submitted_at=event.occurred_at, graded_at=event.occurred_at if final else None,
            )
        )  # fmt: skip
    db.flush()


@on(LessonCompleted)
def _lesson_handed_in(db: Session, event: LessonCompleted) -> None:
    session = db.scalar(
        select(StudySession)
        .where(StudySession.user_id == event.user_id, StudySession.lesson_id == event.lesson_id)
        .order_by(StudySession.updated_at.desc())
        .limit(1)
    )
    first: dict[uuid.UUID, float] = {}
    if session:
        for attempt in db.scalars(select(Attempt).where(Attempt.context_id == session.id).order_by(Attempt.created_at)):
            first.setdefault(attempt.concept_id, attempt.score)
    # How much was right the first time. The teacher decides the final mark.
    _hand_in(
        db, event, sum(first.values()) / len(first) if first else 0, False, Assignment.lesson_id == event.lesson_id
    )


@on(ExamSubmitted)
def _exam_handed_in(db: Session, event: ExamSubmitted) -> None:
    doubtful = db.scalar(
        select(func.count()).where(Attempt.context_id == event.exam_attempt_id, Attempt.needs_review.is_(True))
    )
    _hand_in(db, event, event.ratio, not doubtful, Assignment.exam_id == event.exam_id)


def submissions(db: Session, row: Assignment) -> list[s.SubmissionOut]:
    found = list(
        db.scalars(select(Submission).where(Submission.assignment_id == row.id).order_by(Submission.submitted_at))
    )
    names = _names(db, {x.user_id for x in found})
    return [
        s.SubmissionOut(**_brief(x), student=s.PersonOut(id=x.user_id, name=names.get(x.user_id, ""))) for x in found
    ]


def grade(db: Session, me: Actor, submission_id: uuid.UUID, data: s.GradeIn) -> s.SubmissionOut:
    row = db.scalar(select(Submission).where(Submission.id == submission_id))
    if row is None:
        raise not_found("submission")
    assignment = assignment_or_404(db, me, row.assignment_id)
    row.teacher_score, row.comment = data.score, data.comment
    row.status, row.graded_at = "graded", utcnow()
    audit(db, me.tenant_id, me.user_id, "submission.graded", row.id, assignment=str(assignment.id), score=data.score)
    db.flush()
    return next(x for x in submissions(db, assignment) if x.id == row.id)


# --- reports ------------------------------------------------------------------------


def report(db: Session, me: Actor, room: Classroom) -> s.ClassReport:
    """Study progress only. Notes and talks with the tutor are private and never appear."""
    students = _students(db, room.id)
    ids = [x.id for x in students]
    subject = db.get(Subject, room.subject_id) if room.subject_id else None
    concepts = {
        c.id: c.title for c in db.scalars(select(Concept).where(Concept.subject_id == room.subject_id))
    } if subject else {}  # fmt: skip
    rows = list(
        db.scalars(
            select(Mastery).where(Mastery.user_id.in_(ids), Mastery.concept_id.in_(concepts), Mastery.answers > 0)
        )
    )
    by_student: dict[uuid.UUID, list[Mastery]] = defaultdict(list)
    by_concept: dict[uuid.UUID, list[float]] = defaultdict(list)
    for row in rows:
        by_student[row.user_id].append(row)
        by_concept[row.concept_id].append(Belief(row.alpha, row.beta).mean)
    seen = {
        row[0]: row[1]
        for row in db.execute(
            select(LearningEvent.user_id, func.max(LearningEvent.occurred_at))
            .where(LearningEvent.user_id.in_(ids))
            .group_by(LearningEvent.user_id)
        )
    }
    given = list(
        db.scalars(select(Assignment).where(Assignment.classroom_id == room.id, Assignment.published_at.is_not(None)))
    )
    handed: dict[uuid.UUID, list[Submission]] = defaultdict(list)
    for x in db.scalars(select(Submission).where(Submission.assignment_id.in_([a.id for a in given]))):
        handed[x.user_id].append(x)
    now = utcnow()
    week = now - timedelta(days=7)

    def line(student: s.StudentOut) -> s.StudentRow:
        known, own = by_student[student.id], handed[student.id]
        done = {x.assignment_id for x in own}
        means = [Belief(m.alpha, m.beta).mean for m in known]
        return s.StudentRow(
            student=s.PersonOut(id=student.id, name=student.name), studied=len(known), concepts=len(concepts),
            mastery=round(sum(means) / len(means), 3) if means else None, answers=sum(m.answers for m in known),
            minutes_week=activity.minutes(activity.spans(db, student.id, week, now)), last_active_at=seen.get(student.id),
            submitted=len(own), late=sum(x.late for x in own),
            missing=sum(a.id not in done and a.due_at is not None and a.due_at < now for a in given),
        )  # fmt: skip

    audit(db, me.tenant_id, me.user_id, "report.viewed", room.id, students=len(students))
    return s.ClassReport(
        class_id=room.id, name=room.name, subject=subject.title if subject else "", assignments=len(given),
        students=[line(x) for x in students],
        concepts=sorted(
            (
                s.ConceptRow(concept_id=i, title=concepts[i], mastery=round(sum(v) / len(v), 3), students=len(v))
                for i, v in by_concept.items()
            ),
            key=lambda c: c.mastery,
        ),
    )  # fmt: skip


def student_report(db: Session, me: Actor, room: Classroom, student_id: uuid.UUID) -> s.StudentReport:
    if not db.scalar(select(Enrollment.id).where(Enrollment.classroom_id == room.id, Enrollment.user_id == student_id)):
        raise not_found("student")
    student = db.get_one(User, student_id)
    subject = db.get(Subject, room.subject_id) if room.subject_id else None
    given = db.scalars(
        select(Assignment)
        .where(Assignment.classroom_id == room.id, Assignment.published_at.is_not(None))
        .order_by(Assignment.published_at.desc())
    )
    audit(db, me.tenant_id, me.user_id, "report.viewed", student_id, room=str(room.id))
    preferences = Preferences.model_validate(student.preferences or {})
    return s.StudentReport(
        student=s.PersonOut(id=student.id, name=student.display_name),
        insights=insights(db, student.id, preferences, subject) if subject else None,
        assignments=describe_assignments(db, me, list(given), student.id),
    )


# --- institute ----------------------------------------------------------------------


def overview(db: Session, me: Actor) -> s.InstituteOut:
    roles = {
        row[0]: row[1]
        for row in db.execute(
            select(Membership.role, func.count()).where(Membership.org_id == me.tenant_id).group_by(Membership.role)
        )
    }
    since: datetime = utcnow() - timedelta(days=7)
    return s.InstituteOut(
        name=me.org.name, teachers=roles.get("teacher", 0), students=roles.get("student", 0),
        classes=db.scalar(select(func.count()).select_from(Classroom).where(Classroom.archived_at.is_(None))) or 0,
        active_week=db.scalar(
            select(func.count(func.distinct(LearningEvent.user_id))).where(LearningEvent.occurred_at > since)
        ) or 0,
    )  # fmt: skip


def members(db: Session, me: Actor) -> list[s.MemberOut]:
    rows = db.execute(
        select(User, Membership)
        .join(Membership, Membership.user_id == User.id)
        .where(Membership.org_id == me.tenant_id)
        .order_by(Membership.created_at)
    )
    return [
        s.MemberOut(user_id=u.id, name=u.display_name, email=u.email, role=m.role, joined_at=m.created_at)
        for u, m in rows
    ]


def _member(db: Session, me: Actor, user_id: uuid.UUID) -> Membership:
    found = db.scalar(select(Membership).where(Membership.org_id == me.tenant_id, Membership.user_id == user_id))
    if found is None:
        raise not_found("member")
    if found.role == "owner":
        others = db.scalar(
            select(func.count()).where(
                Membership.org_id == me.tenant_id, Membership.role == "owner", Membership.user_id != user_id
            )
        )
        if not others:
            raise conflict("last_owner", "A space needs at least one owner")
        if me.role != "owner":
            raise forbidden()
    return found


def set_role(db: Session, me: Actor, user_id: uuid.UUID, role: str) -> s.MemberOut:
    member = _member(db, me, user_id)
    if role == "admin" and me.role != "owner":
        raise forbidden()
    audit(db, me.tenant_id, me.user_id, "member.role_changed", user_id, before=member.role, after=role)
    member.role = role
    if role != "student":
        _leave_classes(db, me, user_id)
    db.flush()
    return next(m for m in members(db, me) if m.user_id == user_id)


def remove_member(db: Session, me: Actor, user_id: uuid.UUID) -> None:
    member = _member(db, me, user_id)
    if not db.scalar(select(Membership.id).where(Membership.user_id == user_id, Membership.org_id != me.tenant_id)):
        # Everyone keeps a place to sign in to.
        name = db.get_one(User, user_id).display_name
        own = Organization(name=name, kind="personal")
        db.add(own)
        db.flush()
        db.add(Membership(org_id=own.id, user_id=user_id, role="owner"))
    _leave_classes(db, me, user_id)
    take_over(db, user_id, me.user_id)
    audit(db, me.tenant_id, me.user_id, "member.removed", user_id)
    db.delete(member)
    db.flush()


def take_over(db: Session, user_id: uuid.UUID, heir: uuid.UUID) -> None:
    """Classes stay with the institute when their teacher goes."""
    db.execute(update(Classroom).where(Classroom.teacher_id == user_id).values(teacher_id=heir))
    db.execute(update(Exam).where(Exam.owner_id == user_id, Exam.shared.is_(True)).values(owner_id=heir))


def _leave_classes(db: Session, me: Actor, user_id: uuid.UUID) -> None:
    for row in db.scalars(select(Enrollment).where(Enrollment.user_id == user_id)):
        db.delete(row)


def trail(db: Session, me: Actor, limit: int) -> list[s.AuditOut]:
    rows = list(
        db.scalars(
            select(AuditLog).where(AuditLog.tenant_id == me.tenant_id).order_by(AuditLog.created_at.desc()).limit(limit)
        )
    )
    names = _names(db, {r.actor_id for r in rows if r.actor_id})
    return [
        s.AuditOut(
            action=r.action, actor=names.get(r.actor_id, "") if r.actor_id else "", target=r.target, details=r.details,
            created_at=r.created_at,
        )
        for r in rows
    ]  # fmt: skip
