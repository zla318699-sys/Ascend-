"""Cards, their schedule and the review queue."""

from __future__ import annotations

import base64
import re
import uuid
from collections import defaultdict, deque
from collections.abc import Callable
from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import MemoryCoach, ReviewIn, ReviewOut
from ..assessment.grading import grade
from ..assessment.models import Question
from ..assessment.schemas import PointOut
from ..assessment.service import held_questions
from ..core.arabic import keywords, sentences
from ..core.clock import local_now, zone
from ..core.db import utcnow, uuid7
from ..core.deps import Actor
from ..core.errors import not_found
from ..core.events import AnswerGraded, CardReviewed, ConceptStudied, on, publish
from ..identity.models import User
from ..identity.schemas import Preferences
from ..learning.models import Segment
from ..library.models import Concept, Subject
from ..library.sources import Sources
from ..planner.models import Milestone
from . import schemas as s
from .models import Card, ReviewLog
from .scheduler import AGAIN, EARLY, elapsed, opens, personal_factor, recall

CHOICES: tuple[tuple[str, s.Grade], ...] = (("again", 1), ("hard", 2), ("good", 3), ("easy", 4))
# Where one part of an answer ends and the next begins. A colon inside a number or an address is none.
_PART = re.compile(r"[\u060c\u061b\n]|[,;:]\s")


def _preferences(db: Session, user_id: uuid.UUID) -> Preferences:
    user = db.get(User, user_id)
    return Preferences.model_validate(user.preferences or {}) if user else Preferences()


# --- cards from learning ------------------------------------------------------------


def _concept_card(db: Session, user_id: uuid.UUID, concept_id: uuid.UUID) -> Card | None:
    return db.scalar(select(Card).where(Card.user_id == user_id, Card.concept_id == concept_id, Card.front == ""))


@on(ConceptStudied)
def _open_card(db: Session, event: ConceptStudied) -> None:
    mine = _preferences(db, event.user_id)
    first = float(mine.ladder[0])
    due = opens(event.occurred_at.astimezone(zone(mine.timezone)), first)
    known = _concept_card(db, event.user_id, event.concept_id)
    if known:
        # Studying again never postpones a review. A parked part brings it closer.
        if event.parked:
            known.stage, known.interval_days, known.due_at = 0, first, min(known.due_at, due)
        return
    db.add(
        Card(
            tenant_id=event.tenant_id, user_id=event.user_id, subject_id=event.subject_id, concept_id=event.concept_id,
            question_id=event.question_id, stage=0, interval_days=first, last_reviewed_at=event.occurred_at, due_at=due,
        )
    )  # fmt: skip
    db.flush()


@on(AnswerGraded)
def _return_after_a_miss(db: Session, event: AnswerGraded) -> None:
    """A concept missed in practice or an exam is reviewed within a day."""
    if event.context not in ("practice", "exam") or event.verdict not in ("incorrect", "blank") or event.claimed:
        return
    soon = opens(event.occurred_at.astimezone(zone(_preferences(db, event.user_id).timezone)), 1)
    known = _concept_card(db, event.user_id, event.concept_id)
    if known:
        known.due_at = min(known.due_at, soon)
        return
    db.add(
        Card(
            tenant_id=event.tenant_id, user_id=event.user_id, subject_id=event.subject_id, concept_id=event.concept_id,
            stage=0, interval_days=1.0, last_reviewed_at=event.occurred_at, due_at=soon,
        )
    )  # fmt: skip
    db.flush()


# --- schedule -----------------------------------------------------------------------


def _exam_days(db: Session, user_id: uuid.UUID, today: date) -> dict[uuid.UUID, date]:
    rows = db.execute(
        select(Milestone.subject_id, func.min(Milestone.day))
        .where(Milestone.user_id == user_id, Milestone.day > today)
        .group_by(Milestone.subject_id)
    )
    return {row[0]: row[1] for row in rows}


def retention(db: Session, user_id: uuid.UUID) -> tuple[int, int]:
    """(remembered, reviews) over the last 200 reviews that were due."""
    recent = (
        select(ReviewLog.grade)
        .where(ReviewLog.user_id == user_id, ReviewLog.stage_before >= 0, ReviewLog.elapsed_days >= ReviewLog.planned_days * EARLY)
        .order_by(ReviewLog.created_at.desc())
        .limit(200)
        .subquery()
    )  # fmt: skip
    row = db.execute(select(func.count(), func.count().filter(recent.c.grade > AGAIN)).select_from(recent)).one()
    return row[1], row[0]


class Scheduler:
    """The settings of one learner, read once and used for many cards."""

    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        mine = _preferences(db, user_id)
        self.ladder, self.zone = mine.ladder, zone(mine.timezone)
        self.factor = personal_factor(*retention(db, user_id))
        self.exams = _exam_days(db, user_id, local_now(mine.timezone).date())

    def plan(self, card: Card, mark: s.Grade, now: datetime, ctx: Context | None = None) -> ReviewOut:
        given = ReviewIn(
            stage=card.stage, interval_days=card.interval_days, lapses=card.lapses, last_reviewed_at=card.last_reviewed_at,
            grade=mark, now=now.astimezone(self.zone), ladder=self.ladder, factor=self.factor, exam_on=self.exams.get(card.subject_id),
        )  # fmt: skip
        # Previews of the next interval are not recorded, a real review is.
        return MemoryCoach().run(ctx or Context(), given).output


def review(db: Session, me: Actor, batch: list[s.ReviewIn]) -> list[s.ReviewResult]:
    """Applies reviews in the order they happened. Safe to send twice."""
    now, settings = utcnow(), Scheduler(db, me.user_id)
    cards = {
        c.id: c
        for c in db.scalars(
            select(Card).where(Card.user_id == me.user_id, Card.id.in_({r.card_id for r in batch})).with_for_update()
        )
    }
    done = set(
        db.scalars(
            select(ReviewLog.client_id).where(
                ReviewLog.user_id == me.user_id, ReviewLog.client_id.in_([r.client_id for r in batch])
            )
        )
    )
    applied: dict[str, bool] = {}
    for item in sorted(batch, key=lambda r: r.reviewed_at):
        card = cards.get(item.card_id)
        fresh = card is not None and item.client_id not in done
        applied[item.client_id] = fresh
        if card is None or not fresh:
            continue
        done.add(item.client_id)
        _apply(db, me, card, item, min(item.reviewed_at, now), settings)
    db.flush()
    return [
        s.ReviewResult(
            client_id=r.client_id, card_id=r.card_id, applied=applied[r.client_id],
            interval_days=cards[r.card_id].interval_days if r.card_id in cards else 0,
            due_at=cards[r.card_id].due_at if r.card_id in cards else None,
        )
        for r in batch
    ]  # fmt: skip


def _apply(db: Session, me: Actor, card: Card, item: s.ReviewIn, at: datetime, settings: Scheduler) -> None:
    last = card.last_reviewed_at
    passed = elapsed(last, at.astimezone(settings.zone))
    plan = settings.plan(card, item.grade, at, Context.of(db, me.tenant_id, me.user_id, card.id))
    log = ReviewLog(
        id=uuid7(), tenant_id=me.tenant_id, user_id=me.user_id, card_id=card.id, client_id=item.client_id,
        grade=item.grade, stage_before=card.stage, planned_days=card.interval_days, elapsed_days=round(passed, 3),
        next_days=plan.interval_days, response_ms=item.response_ms, created_at=at,
    )  # fmt: skip
    db.add(log)
    db.flush()
    if last is not None and at < last and card.reviews > 0:
        return  # Another device reviewed this card later. Keep its schedule.
    card.stage, card.interval_days, card.lapses, card.due_at = plan.stage, plan.interval_days, plan.lapses, plan.due_at
    card.last_reviewed_at, card.reviews = at, card.reviews + 1
    publish(
        db,
        CardReviewed(
            tenant_id=me.tenant_id, user_id=me.user_id, occurred_at=at, log_id=log.id, subject_id=card.subject_id,
            concept_id=card.concept_id, grade=item.grade, interval_days=plan.interval_days,
        ),
    )  # fmt: skip


# --- queue --------------------------------------------------------------------------


def _mix(cards: list[Card]) -> list[Card]:
    """Alternates subjects while keeping the most urgent card of each first."""
    lanes: dict[uuid.UUID, deque[Card]] = defaultdict(deque)
    for card in cards:
        lanes[card.subject_id].append(card)
    result: list[Card] = []
    last: uuid.UUID | None = None
    while lanes:
        options = [k for k in lanes if k != last] or list(lanes)
        # The longest lane first, so one subject is not left over at the end.
        pick = max(options, key=lambda k: len(lanes[k]))
        result.append(lanes[pick].popleft())
        if not lanes[pick]:
            del lanes[pick]
        last = pick
    return result


def queue(db: Session, me: Actor, subject_id: uuid.UUID | None, limit: int, horizon_days: int) -> s.QueueOut:
    now = utcnow()
    until = now + timedelta(days=horizon_days)
    base = select(Card).where(Card.user_id == me.user_id, Card.suspended.is_(False))
    if subject_id:
        base = base.where(Card.subject_id == subject_id)
    due = list(db.scalars(base.where(Card.due_at <= until)))

    def urgency(card: Card) -> float:
        if card.last_reviewed_at is None:
            return 1.0
        return recall((now - card.last_reviewed_at).total_seconds() / 86_400, card.interval_days)

    due.sort(key=lambda c: (urgency(c), c.due_at, str(c.id)))
    chosen = _mix(due[:limit])
    upcoming = db.scalar(select(func.min(base.where(Card.due_at > now).subquery().c.due_at)))
    return s.QueueOut(
        due=sum(c.due_at <= now for c in due), cards=_draw(db, me, chosen, now, urgency), next_due_at=upcoming
    )


def _draw(
    db: Session, me: Actor, cards: list[Card], now: datetime, urgency: Callable[[Card], float]
) -> list[s.QueueCard]:
    subjects = {x.id: x.title for x in db.scalars(select(Subject).where(Subject.id.in_({c.subject_id for c in cards})))}
    concepts = {
        x.id: x
        for x in db.scalars(select(Concept).where(Concept.id.in_({c.concept_id for c in cards if c.concept_id})))
    }
    settings = Scheduler(db, me.user_id)
    sources = Sources(db)
    result = []
    for card in cards:
        concept = concepts.get(card.concept_id) if card.concept_id else None
        own = card.front != ""
        days = {name: settings.plan(card, mark, now).interval_days for name, mark in CHOICES}
        result.append(
            s.QueueCard(
                id=card.id, subject_id=card.subject_id, concept_id=card.concept_id, hint=card.hint, stage=card.stage,
                front=card.front if own or concept is None else concept.title,
                back="", last_reviewed_at=card.last_reviewed_at, lapses=card.lapses, reviews=card.reviews, due_at=card.due_at, suspended=card.suspended,
                subject=subjects.get(card.subject_id, ""), kind="own" if own else "concept",
                sources=sources(concept.sources, quotes=False) if concept and not own else [],
                next_days=s.NextDays(**days), recall=round(urgency(card), 3),
            )
        )  # fmt: skip
    return result


def summary(db: Session, me: Actor) -> s.ReviewSummary:
    now = local_now(_preferences(db, me.user_id).timezone)
    cards = list(db.scalars(select(Card).where(Card.user_id == me.user_id, Card.suspended.is_(False))))
    today = now.date()
    counts: dict[date, int] = defaultdict(int)
    for card in cards:
        counts[max(today, card.due_at.astimezone(now.tzinfo).date())] += 1
    remembered, reviews = retention(db, me.user_id)
    return s.ReviewSummary(
        due=sum(c.due_at <= now for c in cards), cards=len(cards),
        week=[s.DayCount(day=(d := today + timedelta(days=i)), count=counts[d]) for i in range(7)],
        retention=s.Retention(rate=round(remembered / reviews, 3), reviews=reviews) if reviews else None,
        factor=personal_factor(remembered, reviews),
    )  # fmt: skip


def card_or_404(db: Session, me: Actor, card_id: uuid.UUID) -> Card:
    card = db.scalar(select(Card).where(Card.id == card_id, Card.user_id == me.user_id))
    if card is None:
        raise not_found("card")
    return card


def show(db: Session, card: Card) -> s.CardOut:
    out = s.CardOut.model_validate(card)
    if card.front == "" and card.concept_id:
        out.front, out.back = db.get_one(Concept, card.concept_id).title, ""
    return out


def _backs(db: Session, cards: list[Card]) -> dict[uuid.UUID, s.BackOut]:
    ids = {c.concept_id for c in cards if c.concept_id and c.front == ""}
    concepts = {x.id: x for x in db.scalars(select(Concept).where(Concept.id.in_(ids)))}
    others: dict[uuid.UUID, str] = {}
    for part in db.scalars(select(Segment).where(Segment.concept_id.in_(ids)).order_by(Segment.position, Segment.id)):
        said = (part.alternative, part.example, part.mnemonic)
        others.setdefault(part.concept_id, next((x for x in said if x and x != concepts[part.concept_id].summary), ""))
    result = {}
    sources = Sources(db)
    for card in cards:
        concept = concepts.get(card.concept_id) if card.concept_id else None
        result[card.id] = (
            s.BackOut(
                back=concept.summary,
                sources=sources(concept.sources),
                again=others.get(concept.id, ""),
            )
            if concept
            else s.BackOut(back=card.back, sources=[])
        )
    return result


def turn(db: Session, card: Card, data: s.TurnIn) -> s.TurnOut:
    back = _backs(db, [card])[card.id]
    return s.TurnOut(
        back=back.back, sources=back.sources, again=back.again if data.how == "forgot" else "",
        check=check(db, card, data.text) if data.how == "wrote" else None,
    )  # fmt: skip


def pack(db: Session, me: Actor) -> s.PackOut:
    coming = queue(db, me, None, 200, 2)
    kept = list(db.scalars(select(Card).where(Card.id.in_({c.id for c in coming.cards}))))
    sealed = {}
    for card_id, back in _backs(db, kept).items():
        inside = back.model_dump_json().encode()
        sealed[card_id] = base64.b64encode(bytes(b ^ card_id.bytes[i % 16] for i, b in enumerate(inside))).decode()
    return s.PackOut(due=coming.due, cards=coming.cards, next_due_at=coming.next_due_at, sealed=sealed)


def _key(db: Session, card: Card, back: str) -> dict[str, Any]:
    """What a card is held against: the points of the idea's own question, where the answer on the card says all of them.

    That question may ask something else about the idea: how to guard against it, or what another thing does instead.
    The card never asked for that, so nobody has forgotten it. Then it is the answer itself, part by part.
    """
    parts = [p.strip(" .") for line in sentences(back) for p in _PART.split(line) if keywords(p)]
    if card.front == "":
        asked = db.scalars(
            select(Question)
            .where(Question.concept_id == card.concept_id, Question.kind == "short", Question.status == "verified")
            .order_by(Question.created_at, Question.id)
        ).all()
        # The key of a question that is on an open paper stays closed, and a part of the answer may be one of its points.
        # So the answer is not taken apart then: it counts as a whole.
        held = held_questions(db, card.user_id)
        for question in asked:
            told = grade({"kind": "short", "answer": question.answer}, {"text": back})
            if question.id not in held and told.verdict == "correct":
                return question.answer
        if any(question.id in held for question in asked):
            parts = []
    return {"points": [{"id": str(i), "text": p, "weight": 1} for i, p in enumerate(parts or [back], 1)]}


def check(db: Session, card: Card, text: str) -> s.CheckOut:
    """Compares typed recall with the answer on the card. A suggestion only: the learner decides the grade."""
    result = grade({"kind": "short", "answer": _key(db, card, _backs(db, [card])[card.id].back)}, {"text": text})
    return s.CheckOut(
        score=result.score, matched=[PointOut(**p) for p in result.matched], missing=[PointOut(**p) for p in result.missing],
        suggested_grade=3 if result.score >= 0.75 else 2 if result.score >= 0.4 else 1,
    )  # fmt: skip
