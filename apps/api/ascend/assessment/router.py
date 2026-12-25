from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from ..core.deps import Author, Db, Learner
from ..core.errors import not_found
from ..library.router import subject_or_404
from . import exams, mistakes, practice, service
from . import schemas as s
from .models import Exam, Question

router = APIRouter(tags=["assessment"])


@router.post("/practice/next")
def next_practice_question(data: s.PracticeIn, me: Learner, db: Db) -> s.PracticeOut:
    if data.subject_id:
        subject_or_404(db, data.subject_id)
    return practice.next_question(db, me, data)


@router.post("/practice/answers")
def answer_practice_question(data: s.PracticeAnswerIn, me: Learner, db: Db) -> s.PracticeResult:
    return practice.answer(db, me, data)


@router.post("/practice/answers/{attempt_id}/claim")
def claim_practice_points(attempt_id: uuid.UUID, data: s.ClaimIn, me: Learner, db: Db) -> s.PracticeResult:
    """The learner marks key points they said in other words."""
    return practice.claim(db, me, attempt_id, data.points)


@router.get("/mistakes")
def read_mistakes(
    me: Learner, db: Db, subject_id: uuid.UUID | None = None, state: s.MistakeState | None = None
) -> s.MistakesOut:
    """What went wrong, by idea, with its cause. An idea is put right by two right answers to different questions."""
    if subject_id:
        subject_or_404(db, subject_id)
    return mistakes.notebook(db, me, subject_id, state)


@router.get("/mistakes/{concept_id}")
def read_mistake(concept_id: uuid.UUID, me: Learner, db: Db) -> s.MistakeDetail:
    """One idea out of the notebook, with the question that was missed and its solution. Closed while a paper is open."""
    return mistakes.detail(db, me, concept_id)


@router.get("/subjects/{subject_id}/questions")
def list_questions(
    subject_id: uuid.UUID,
    me: Author,
    db: Db,
    origin: Annotated[str | None, Query(max_length=20)] = None,
    status: Annotated[str | None, Query(max_length=20)] = None,
    concept_id: uuid.UUID | None = None,
    offset: Annotated[int, Query(ge=0, le=1_000_000)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> s.BankPage:
    subject_or_404(db, subject_id)
    query = select(Question).where(Question.subject_id == subject_id)
    if origin:
        query = query.where(Question.origin == origin)
    if status:
        query = query.where(Question.status == status)
    if concept_id:
        query = query.where(Question.concept_id == concept_id)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(query.order_by(Question.created_at.desc(), Question.id).offset(offset).limit(limit))
    return s.BankPage(total=total, items=[s.BankQuestion.model_validate(q) for q in rows])


@router.post("/subjects/{subject_id}/questions", status_code=201)
def create_question(subject_id: uuid.UUID, data: s.QuestionIn, me: Author, db: Db) -> s.BankQuestion:
    subject_or_404(db, subject_id)
    return s.BankQuestion.model_validate(practice.create(db, me, subject_id, data))


@router.put("/questions/{question_id}/status")
def set_question_status(question_id: uuid.UUID, data: s.StatusIn, me: Author, db: Db) -> s.BankQuestion:
    question = service.question_or_404(db, question_id)
    question.status, question.review_note = data.status, None
    db.flush()
    return s.BankQuestion.model_validate(question)


@router.post("/questions/{question_id}/report")
def report_question(question_id: uuid.UUID, data: s.ReportIn, me: Learner, db: Db) -> s.ReportOut:
    """In your own library this retires the question. In a shared one it asks the author to look."""
    question = service.question_or_404(db, question_id)
    question.review_note = data.reason
    if me.can("library.manage"):
        question.status = "rejected"
    db.flush()
    return s.ReportOut(status=question.status)


@router.get("/exams")
def list_exams(me: Learner, db: Db, subject_id: uuid.UUID | None = None) -> list[s.ExamOut]:
    query = select(Exam).where(Exam.shared | (Exam.owner_id == me.user_id)).order_by(Exam.created_at.desc()).limit(100)
    if subject_id:
        query = query.where(Exam.subject_id == subject_id)
    return exams.describe(db, me, list(db.scalars(query)))


@router.post("/exams", status_code=201)
def create_exam(data: s.ExamIn, me: Learner, db: Db) -> s.ExamOut:
    subject_or_404(db, data.subject_id)
    return exams.create(db, me, data)


@router.delete("/exams/{exam_id}", status_code=204)
def delete_exam(exam_id: uuid.UUID, me: Learner, db: Db) -> None:
    exam = exams.exam_or_404(db, me, exam_id)
    if exam.owner_id != me.user_id:
        raise not_found("exam")
    db.delete(exam)


@router.post("/exams/{exam_id}/attempts", status_code=201)
def start_exam(exam_id: uuid.UUID, me: Learner, db: Db) -> s.ExamAttemptOut:
    """Starts the clock, or returns the attempt that is already running."""
    return exams.view(db, exams.start(db, me, exam_id))


@router.get("/exam-attempts/{attempt_id}")
def read_exam_attempt(attempt_id: uuid.UUID, me: Learner, db: Db) -> s.ExamAttemptOut:
    attempt = exams.load(db, me, attempt_id)
    exams.close_if_due(db, attempt)
    return exams.view(db, attempt)


@router.put("/exam-attempts/{attempt_id}/answers")
def save_exam_answers(attempt_id: uuid.UUID, data: s.SaveIn, me: Learner, db: Db) -> s.SavedOut:
    saved = exams.save(db, exams.load(db, me, attempt_id), data)
    if saved is None:
        # Closing at the deadline must be kept even though this request is refused.
        db.commit()
        raise exams.closed()
    return saved


@router.post("/exam-attempts/{attempt_id}/submit")
def submit_exam(attempt_id: uuid.UUID, me: Learner, db: Db) -> s.ExamAttemptOut:
    attempt = exams.load(db, me, attempt_id)
    exams.submit(db, attempt)
    return exams.view(db, attempt)
