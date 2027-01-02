"""Reads the learner's record: the plant, strengths, mix-ups, exam range and what to do next."""

from __future__ import annotations

import uuid
from collections import Counter, defaultdict
from collections.abc import Collection
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any, Literal

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import PersonaliseIn, Personaliser
from ..assessment.models import Attempt, Exam, ExamAttempt, ExamItem, Question
from ..assessment.schemas import ConceptBrief
from ..core.clock import day_bounds, local_now, zone
from ..core.db import utcnow, uuid7
from ..core.deps import Actor
from ..identity.schemas import Preferences
from ..learning.models import Lesson, Segment
from ..learning.service import describe_lessons
from ..learning.standing import standings
from ..library.models import Concept, ConceptLink, Subject
from ..memory.models import Card, ReviewLog
from ..memory.scheduler import fade, recall
from ..memory.schemas import Retention
from ..memory.service import retention
from ..notifications.models import Notification
from ..planner import service as planner
from ..planner.models import Milestone
from . import activity
from . import schemas as s
from .mastery import Belief, estimate_exam, level
from .models import Confusion, LearningEvent, Mastery, Suggestion

ENOUGH_ANSWERS = 8
TYPICAL_EXAM = 20  # questions, for the width of the range
HIDE_DAYS = 14


@dataclass(frozen=True, slots=True)
class ConceptState:
    concept: Concept
    belief: Belief
    recall: float
    due_at: datetime | None
    stability: float = 1.0


def states_of(
    db: Session, user_id: uuid.UUID, subject_ids: Collection[uuid.UUID]
) -> dict[uuid.UUID, list[ConceptState]]:
    """What is known about every concept of these subjects, in three queries however many there are."""
    now = utcnow()
    known = {
        m.concept_id: m
        for m in db.scalars(select(Mastery).where(Mastery.user_id == user_id, Mastery.subject_id.in_(subject_ids)))
    }
    due = {
        row[0]: row[1]
        for row in db.execute(
            select(Card.concept_id, func.min(Card.due_at))
            .where(Card.user_id == user_id, Card.subject_id.in_(subject_ids), Card.concept_id.is_not(None))
            .group_by(Card.concept_id)
        )
    }
    result: dict[uuid.UUID, list[ConceptState]] = {i: [] for i in subject_ids}
    for concept in db.scalars(select(Concept).where(Concept.subject_id.in_(subject_ids)).order_by(Concept.position)):
        row = known.get(concept.id)
        belief = Belief(row.alpha, row.beta, row.answers, row.last_seen_at) if row else Belief()
        chance = 1.0
        if row and row.last_seen_at:
            chance = recall((now - row.last_seen_at).total_seconds() / 86_400, row.stability_days)
        stability = row.stability_days if row else 1.0
        result[concept.subject_id].append(ConceptState(concept, belief, chance, due.get(concept.id), stability))
    return result


def states(db: Session, user_id: uuid.UUID, subject_id: uuid.UUID) -> list[ConceptState]:
    return states_of(db, user_id, [subject_id])[subject_id]


def leaves(found: list[ConceptState], target: float) -> list[s.LeafOut]:
    return [
        s.LeafOut(
            concept_id=x.concept.id, title=x.concept.title, level=level(x.belief, target),
            mastery=round(x.belief.mean, 3) if x.belief.answers else 0, risk=fade(x.recall) if x.belief.answers else 0,
            answers=x.belief.answers, last_seen_at=x.belief.seen_at, due_at=x.due_at,
        )
        for x in found
    ]  # fmt: skip


def _brief(concept: Concept) -> ConceptBrief:
    return ConceptBrief(id=concept.id, title=concept.title, summary=concept.summary)


def weigh(found: list[ConceptState]) -> tuple[list[float], bool]:
    """How much each concept counts. Past exams decide once there are enough of their questions to mean something."""
    from_exams = sum(x.concept.exam_hits for x in found) >= 5
    return [(0.2 + x.concept.exam_hits) if from_exams else x.concept.importance for x in found], from_exams


def estimate(found: list[ConceptState]) -> s.EstimateOut | None:
    weights, from_exams = weigh(found)
    result = estimate_exam([(w, x.belief, x.recall) for w, x in zip(weights, found, strict=True)], TYPICAL_EXAM)
    if result is None or result.answers < ENOUGH_ANSWERS:
        return None
    return s.EstimateOut(
        mean=result.mean, low=result.low, high=result.high, answers=result.answers, seen_share=result.seen_share,
        basis="past_exams" if from_exams else "importance",
    )  # fmt: skip


def confusions(db: Session, user_id: uuid.UUID, subject_id: uuid.UUID | None, limit: int = 6) -> list[s.ConfusionOut]:
    query = select(Confusion).where(Confusion.user_id == user_id)
    if subject_id:
        query = query.where(Confusion.subject_id == subject_id)
    rows = list(db.scalars(query.order_by(Confusion.times.desc(), Confusion.last_at.desc()).limit(limit)))
    ids = {i for r in rows for i in (r.concept_id, r.other_id)}
    names = {c.id: c for c in db.scalars(select(Concept).where(Concept.id.in_(ids)))}
    return [
        s.ConfusionOut(
            concept=_brief(names[r.concept_id]), other=_brief(names[r.other_id]), times=r.times, last_at=r.last_at
        )
        for r in rows
        if r.concept_id in names and r.other_id in names
    ]


CALENDAR_DAYS = 84
AHEAD_DAYS = 14
PARTS: tuple[tuple[Literal["morning", "noon", "evening", "night"], range], ...] = (
    ("morning", range(5, 12)), ("noon", range(12, 17)), ("evening", range(17, 21)), ("night", range(0)),
)  # fmt: skip


def _part(hour: int) -> str:
    return next((name for name, hours in PARTS if hour in hours), "night")


def forgetting(found: list[ConceptState]) -> list[s.ForgettingPoint]:
    """Where memory goes from here without a review. An estimate from the same curve that sets the review dates."""
    known = [x for x in found if x.belief.answers]
    if not known:
        return []
    return [
        s.ForgettingPoint(
            in_days=k, recall=round(sum(x.recall * recall(k, x.stability) for x in known) / len(known), 3)
        )
        for k in range(AHEAD_DAYS + 1)
    ]


def _lessons_of(db: Session, subject_id: uuid.UUID) -> list[s.LessonLeaves]:
    found: dict[uuid.UUID, s.LessonLeaves] = {}
    rows = db.execute(
        select(Lesson.id, Lesson.title, Segment.concept_id)
        .join(Segment, Segment.lesson_id == Lesson.id)
        .where(Lesson.subject_id == subject_id)
        .order_by(Lesson.position, Lesson.id, Segment.position)
    )
    for lesson_id, title, concept_id in rows:
        lesson = found.setdefault(lesson_id, s.LessonLeaves(id=lesson_id, title=title, concepts=[]))
        if concept_id not in lesson.concepts:
            lesson.concepts.append(concept_id)
    return list(found.values())


def insights(db: Session, user_id: uuid.UUID, preferences: Preferences, subject: Subject) -> s.InsightsOut:
    found = states(db, user_id, subject.id)
    today = local_now(preferences.timezone).date()
    first = today - timedelta(days=27)
    since = day_bounds(first, preferences.timezone)[0]
    opening = today - timedelta(days=CALENDAR_DAYS - 1)
    whole = activity.spans(db, user_id, day_bounds(opening, preferences.timezone)[0], utcnow(), subject.id)
    minutes = activity.minutes_by_day(whole, preferences.timezone)
    parts: dict[str, list[int]] = {name: [0, 0] for name, _ in PARTS}
    answers: Counter[object] = Counter()
    correct: Counter[object] = Counter()
    errors: Counter[str] = Counter()
    for attempt in db.scalars(
        select(Attempt).where(Attempt.user_id == user_id, Attempt.subject_id == subject.id, Attempt.created_at >= since)
    ):
        local = attempt.created_at.astimezone(zone(preferences.timezone))
        day, part = local.date(), parts[_part(local.hour)]
        answers[day] += 1
        part[0] += 1
        if attempt.verdict == "correct":
            correct[day] += 1
            part[1] += 1
        if attempt.error_type:
            errors[attempt.error_type] += 1
    exams = db.execute(
        select(
            Exam.title,
            ExamAttempt.submitted_at,
            ExamAttempt.score,
            ExamAttempt.max_score,
            ExamAttempt.answers,
            select(func.count()).where(ExamItem.exam_id == Exam.id).scalar_subquery(),
        )
        .join(Exam, Exam.id == ExamAttempt.exam_id)
        .where(ExamAttempt.user_id == user_id, Exam.subject_id == subject.id, ExamAttempt.max_score > 0)
        .order_by(ExamAttempt.submitted_at)
    )
    remembered, reviews = retention(db, user_id)
    return s.InsightsOut(
        subject=s.SubjectBrief(id=subject.id, title=subject.title), leaves=leaves(found, preferences.target_mastery),
        estimate=estimate(found), answers_needed=max(0, ENOUGH_ANSWERS - sum(x.belief.answers for x in found)),
        confusions=confusions(db, user_id, subject.id),
        errors=[s.ErrorCount(kind=k, count=n) for k, n in errors.most_common()],
        days=[
            s.DayPoint(day=(d := first + timedelta(days=i)), minutes=round(minutes.get(d, 0)), answers=answers[d], correct=correct[d])
            for i in range(28)
        ],
        calendar=[
            s.CalendarDay(day=(d := opening + timedelta(days=i)), minutes=round(minutes.get(d, 0))) for i in range(CALENDAR_DAYS)
        ],
        forgetting=forgetting(found),
        hours=[s.DayPart(part=name, answers=parts[name][0], correct=parts[name][1]) for name, _ in PARTS],
        retention=Retention(rate=round(remembered / reviews, 3), reviews=reviews) if reviews else None,
        exams=[
            s.ExamPoint(title=t, at=at, ratio=round((score or 0) / (top or 1), 3), answered=len(given), questions=count)
            for t, at, score, top, given, count in exams
            if at
        ],
        lessons=_lessons_of(db, subject.id),
    )  # fmt: skip


# --- readiness -----------------------------------------------------------------------

HEAVIEST = 8


def readiness(db: Session, me: Actor) -> list[s.ReadinessOut]:
    """Every subject that can be examined: the ones with a date first, the nearest date before the others."""
    subjects = {x.id: x for x in _subjects(db, me)}
    found = states_of(db, me.user_id, list(subjects))
    exams = {m.subject_id: m for m in reversed(planner.view(db, me, None, 1).milestones)}
    papers: dict[uuid.UUID, tuple[int, float]] = {}
    taken = db.execute(
        select(Exam.subject_id, ExamAttempt.score, ExamAttempt.max_score)
        .join(Exam, Exam.id == ExamAttempt.exam_id)
        .where(ExamAttempt.user_id == me.user_id, ExamAttempt.submitted_at.is_not(None), ExamAttempt.max_score > 0)
        .order_by(ExamAttempt.submitted_at)
    )
    for subject_id, score, top in taken:
        papers[subject_id] = (papers.get(subject_id, (0, 0.0))[0] + 1, round((score or 0) / (top or 1), 3))
    result = []
    for subject in subjects.values():
        own = found[subject.id]
        if not own:
            continue
        weights, from_exams = weigh(own)
        total = sum(weights) or 1.0
        ranked = sorted(zip(weights, own, strict=True), key=lambda x: (-x[0], x[1].concept.position))
        result.append(
            s.ReadinessOut(
                subject=s.SubjectBrief(id=subject.id, title=subject.title), exam=exams.get(subject.id), estimate=estimate(own),
                answers=(answers := sum(x.belief.answers for x in own)), answers_needed=max(0, ENOUGH_ANSWERS - answers),
                covered=round(sum(w for w, x in ranked if x.belief.answers) / total, 3),
                basis="past_exams" if from_exams else "importance", concepts=len(own),
                topics=[
                    s.ReadinessTopic(
                        concept_id=x.concept.id, title=x.concept.title, weight=round(w / total, 4), seen=x.belief.answers > 0,
                        mastery=round(x.belief.mean, 3) if x.belief.answers else 0, risk=fade(x.recall) if x.belief.answers else 0,
                        answers=x.belief.answers, asked=x.concept.exam_hits,
                    )
                    for w, x in ranked[:HEAVIEST]
                ],
                papers=papers.get(subject.id, (0, 0.0))[0], last_ratio=papers[subject.id][1] if subject.id in papers else None,
            )
        )  # fmt: skip
    return sorted(result, key=lambda r: (r.exam is None, r.exam.day if r.exam else date.max))


# --- recommendations ----------------------------------------------------------------


class Adviser:
    """Turns facts into at most a few suggestions. Each one carries the facts it came from."""

    def __init__(self, db: Session, me: Actor) -> None:
        self.db, self.me, self.now = db, me, local_now(me.preferences.timezone)
        self.subjects = {
            x.id: x
            for x in db.scalars(select(Subject).where(Subject.archived_at.is_(None)).order_by(Subject.created_at))
        }
        self.found: list[tuple[int, s.RecommendationOut]] = []

    def _add(
        self, rank: int, kind: s.RecommendationKind, occasion: str, evidence: dict[str, Any],
        subject_id: uuid.UUID | None = None, concepts: list[Concept] | None = None, lesson_id: uuid.UUID | None = None,
    ) -> None:  # fmt: skip
        self.found.append(
            (
                rank,
                s.RecommendationOut(
                    key=f"{kind}:{occasion}"[:120], kind=kind, subject_id=subject_id, lesson_id=lesson_id,
                    concepts=[_brief(c) for c in concepts or []], evidence=evidence,
                ),
            )
        )  # fmt: skip

    def advise(self, limit: int = 4) -> list[s.RecommendationOut]:
        if not self.subjects:
            self._add(0, "add_material", "first", {})
        self._reviews()
        self._lessons()
        # Everything below is drawn from this learner's own answers.
        if self.me.preferences.personalise:
            self._mix_ups()
            self._too_sure()
            self._subjects()
        hidden = set(
            self.db.scalars(
                select(Suggestion.key).where(
                    Suggestion.user_id == self.me.user_id, (Suggestion.until.is_(None)) | (Suggestion.until > self.now)
                )
            )
        )
        shown = [r for _, r in sorted(self.found, key=lambda x: x[0]) if r.key not in hidden]
        return shown[:limit]

    def _reviews(self) -> None:
        due = list(
            self.db.scalars(
                select(Card).where(Card.user_id == self.me.user_id, Card.suspended.is_(False), Card.due_at <= self.now)
            )
        )
        if due:
            oldest = max((self.now - c.due_at).days for c in due)
            self._add(1, "reviews_due", str(self.now.date()), {"count": len(due), "oldest_days": oldest})

    def _lessons(self) -> None:
        lessons = [
            x
            for x in self.db.scalars(select(Lesson).order_by(Lesson.position, Lesson.id))
            if x.subject_id in self.subjects
        ]
        stand = standings(self.db, self.me.user_id, [x.id for x in lessons])
        active = max(
            (x.session for x in stand.values() if x.session), key=lambda session: session.updated_at, default=None
        )
        if active:
            lesson = next(x for x in lessons if x.id == active.lesson_id)
            evidence = {"title": lesson.title, "part": active.segment + 1, "total": len(active.state["segments"])}
            self._add(2, "continue_lesson", str(active.id), evidence, lesson.subject_id, lesson_id=lesson.id)
            return
        # The first that is not whole yet, also when some of it is done.
        following = next((x for x in lessons if stand[x.id].status != "completed"), None)
        if following:
            evidence = {"title": following.title, "minutes": following.minutes}
            self._add(6, "start_lesson", str(following.id), evidence, following.subject_id, lesson_id=following.id)

    def _mix_ups(self) -> None:
        for row in self.db.scalars(
            select(Confusion).where(
                Confusion.user_id == self.me.user_id, Confusion.times >= 2, Confusion.last_at > self.now - timedelta(days=30),
                Confusion.subject_id.in_(self.subjects),
            ).order_by(Confusion.times.desc()).limit(3)
        ):  # fmt: skip
            pair = [c for i in (row.concept_id, row.other_id) if (c := self.db.get(Concept, i))]
            if len(pair) == 2:
                # A new mix-up after dismissing is a new occasion.
                self._add(3, "fix_confusion", f"{row.concept_id}:{row.other_id}:{row.times}", {"times": row.times}, row.subject_id, pair)  # fmt: skip

    def _too_sure(self) -> None:
        since = self.now - timedelta(days=14)
        misses = list(
            self.db.scalars(
                select(Attempt).where(
                    Attempt.user_id == self.me.user_id, Attempt.confidence == 3, Attempt.verdict == "incorrect",
                    Attempt.created_at > since,
                )
            )
        )  # fmt: skip
        if len(misses) >= 3:
            ids = [i for i, _ in Counter(a.concept_id for a in misses).most_common(3)]
            concepts = [c for i in ids if (c := self.db.get(Concept, i))]
            self._add(5, "overconfident", f"{len(misses) // 3}:{since.date().isocalendar().week}", {"times": len(misses)}, misses[-1].subject_id, concepts)  # fmt: skip

    def _subjects(self) -> None:
        """Everything about all subjects is read once, then looked at one subject at a time."""
        found = states_of(self.db, self.me.user_id, list(self.subjects))
        needs: dict[uuid.UUID, list[uuid.UUID]] = defaultdict(list)
        for link in self.db.scalars(
            select(ConceptLink).where(ConceptLink.subject_id.in_(self.subjects), ConceptLink.relation == "prerequisite")
        ):
            needs[link.to_id].append(link.from_id)
        today = local_now(self.me.preferences.timezone).date()
        exams: dict[uuid.UUID, Milestone] = {}
        for m in self.db.scalars(
            select(Milestone)
            .where(Milestone.user_id == self.me.user_id, Milestone.day >= today)
            .order_by(Milestone.day)
        ):
            exams.setdefault(m.subject_id, m)
        for subject in self.subjects.values():
            if found[subject.id]:
                self._weak_spots(subject, found[subject.id], needs)
                if exam := exams.get(subject.id):
                    self._exam(subject, found[subject.id], exam, (exam.day - today).days)

    def _weak_spots(self, subject: Subject, found: list[ConceptState], needs: dict[uuid.UUID, list[uuid.UUID]]) -> None:
        by_id = {x.concept.id: x for x in found}
        weak = [x for x in found if x.belief.answers >= 2 and x.belief.mean < 0.5]
        for x in sorted(weak, key=lambda x: (-x.concept.exam_hits, x.belief.mean))[:2]:
            shaky = next(
                (by_id[i] for i in needs[x.concept.id] if i in by_id and (by_id[i].belief.answers == 0 or by_id[i].belief.mean < 0.6)), None
            )  # fmt: skip
            facts = {"mastery": round(x.belief.mean, 2), "answers": x.belief.answers}
            if shaky:
                self._add(4, "weak_prerequisite", f"{x.concept.id}:{shaky.concept.id}", facts, subject.id, [x.concept, shaky.concept])  # fmt: skip
            else:
                self._add(5, "weak_concept", f"{x.concept.id}:{x.belief.answers // 4}", facts, subject.id, [x.concept])

    def _exam(self, subject: Subject, found: list[ConceptState], exam: Milestone, days: int) -> None:
        unseen = sorted(
            (x for x in found if x.belief.answers == 0), key=lambda x: (-x.concept.exam_hits, -x.concept.importance)
        )
        if days <= 21 and unseen:
            asked = sum(x.concept.exam_hits for x in unseen[:3])
            evidence = {
                "exam": exam.title,
                "days": days,
                "unseen": len(unseen),
                "total": len(found),
                "past_questions": asked,
            }
            self._add(2 if days <= 7 else 4, "exam_gap", f"{exam.id}:{len(unseen)}", evidence, subject.id, [x.concept for x in unseen[:3]])  # fmt: skip
            return
        recent = self.db.scalar(
            select(func.count())
            .select_from(ExamAttempt)
            .join(Exam, Exam.id == ExamAttempt.exam_id)
            .where(
                ExamAttempt.user_id == self.me.user_id, Exam.subject_id == subject.id,
                ExamAttempt.started_at > self.now - timedelta(days=5),
            )
        )  # fmt: skip
        bank = self.db.scalar(
            select(func.count()).where(Question.subject_id == subject.id, Question.status == "verified")
        )
        if days <= 14 and not recent and (bank or 0) >= 8:
            self._add(4, "try_exam", f"{exam.id}:{days // 5}", {"exam": exam.title, "days": days}, subject.id)


def recommend(db: Session, me: Actor, limit: int) -> list[s.RecommendationOut]:
    # Reading a page is not worth a record, so the agent gets no one to record it for.
    found = Personaliser().run(Context(db=db), PersonaliseIn(me=me, limit=limit)).output
    return [s.RecommendationOut.model_validate(r) for r in found.recommendations]


def next_step(db: Session, me: Actor, subject_id: uuid.UUID) -> s.RecommendationOut | None:
    """What to do next in one subject: what its own answers say, and otherwise the lesson whose turn it is."""
    adviser = Adviser(db, me)
    adviser.subjects = {i: x for i, x in adviser.subjects.items() if i == subject_id}
    # Cards that are due are of every subject. They have their own page and their own number.
    return next((r for r in adviser.advise(limit=20) if r.subject_id == subject_id), None)


def dismiss(db: Session, me: Actor, key: str) -> None:
    until = utcnow() + timedelta(days=HIDE_DAYS)
    db.execute(
        insert(Suggestion)
        .values(id=uuid7(), tenant_id=me.tenant_id, user_id=me.user_id, key=key[:120], status="dismissed", until=until, created_at=utcnow())
        .on_conflict_do_update(index_elements=["user_id", "key"], set_={"status": "dismissed", "until": until})
    )  # fmt: skip


# --- home ---------------------------------------------------------------------------


FADING = 0.25  # a chance of having forgotten that is worth a word


def _subjects(db: Session, me: Actor) -> list[Subject]:
    """The subjects in use, the one studied last first and the untouched ones in the order they were added."""
    touched = (
        select(LearningEvent.subject_id, func.max(LearningEvent.occurred_at).label("at"))
        .where(LearningEvent.user_id == me.user_id)
        .group_by(LearningEvent.subject_id)
        .subquery()
    )
    return list(
        db.scalars(
            select(Subject)
            .outerjoin(touched, touched.c.subject_id == Subject.id)
            .where(Subject.archived_at.is_(None))
            .order_by(touched.c.at.desc().nulls_last(), Subject.created_at)
        )
    )


def _growth(subject: Subject, grown: list[s.LeafOut]) -> s.SubjectGrowth:
    return s.SubjectGrowth(
        id=subject.id, title=subject.title, origin=subject.origin, starter=subject.starter, concepts=len(grown),
        seen=sum(x.answers > 0 for x in grown), mastered=sum(x.level == "mastered" for x in grown),
        fading=sum(x.risk > FADING for x in grown),
        mastery=round(sum(x.mastery for x in grown) / len(grown), 3) if grown else 0,
    )  # fmt: skip


def home(db: Session, me: Actor) -> s.HomeOut:
    plan = planner.view(db, me, None, 1)
    subjects = _subjects(db, me)
    found = states_of(db, me.user_id, [x.id for x in subjects])
    grown = {i: leaves(x, me.preferences.target_mastery) for i, x in found.items()}
    # The subject studied last, or the first one with something to study.
    subject = next((x for x in subjects if grown[x.id]), None)
    plant = None
    if subject:
        plant = s.PlantOut(subject=s.SubjectBrief(id=subject.id, title=subject.title), leaves=grown[subject.id])
    counts = Counter(x.level for x in plant.leaves) if plant else Counter()
    recommendations = recommend(db, me, 4)
    opened = next((r for r in recommendations if r.kind == "continue_lesson"), None)
    unread = db.scalar(select(func.count()).where(Notification.user_id == me.user_id, Notification.read_at.is_(None)))
    now = utcnow()
    clock = planner.current_focus(db, me.user_id)
    due, coming = db.execute(
        select(func.count().filter(Card.due_at <= now), func.min(Card.due_at)).where(
            Card.user_id == me.user_id, Card.suspended.is_(False)
        )
    ).one()
    reviewed = db.scalar(select(select(ReviewLog.id).where(ReviewLog.user_id == me.user_id).exists()))
    return s.HomeOut(
        today=plan.today, blocks=plan.days[0].blocks, free_minutes=plan.days[0].free_minutes,
        continue_lesson=_continue(db, me, opened) if opened else None, due=due, next_review_at=None if due else coming,
        subjects=[_growth(x, grown[x.id]) for x in subjects],
        steps=s.Steps(subject=bool(subjects), lesson=any(x.answers for row in grown.values() for x in row), review=bool(reviewed)),
        week=plan.week, next_exam=plan.milestones[0] if plan.milestones else None, plant=plant,
        overview=s.Overview(mastered=counts["mastered"], growing=counts["growing"], weak=counts["weak"], new=counts["new"]),
        recommendations=[r for r in recommendations if r.kind != "continue_lesson"][:3], unread=unread or 0,
        focus=planner.show_focus(clock) if clock else None,
    )  # fmt: skip


def _continue(db: Session, me: Actor, r: s.RecommendationOut) -> s.ContinueOut | None:
    lesson = db.get(Lesson, r.lesson_id)
    if lesson is None:
        return None
    brief = describe_lessons(db, me, [lesson])[0]
    subject = db.get_one(Subject, lesson.subject_id)
    if brief.session_id is None:
        return None
    return s.ContinueOut(
        session_id=brief.session_id, lesson_id=lesson.id, subject_id=subject.id, title=lesson.title, subject=subject.title,
        part=int(r.evidence["part"]), total=int(r.evidence["total"]),
    )  # fmt: skip
