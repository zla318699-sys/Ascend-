"""Study sessions: loads the material, applies one step, and shows what comes next."""

from __future__ import annotations

import uuid
from collections import defaultdict
from dataclasses import replace
from datetime import datetime
from typing import Any

from sqlalchemy import and_, case, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import Explainer, ExplainIn
from ..analytics.mastery import Belief, level
from ..analytics.models import Mastery
from ..analytics.service import log_event
from ..assessment import mistakes, why
from ..assessment import service as assessment
from ..assessment.models import Attempt, Question
from ..assessment.schemas import ConceptBrief
from ..core.db import utcnow
from ..core.deps import Actor
from ..core.errors import conflict, invalid, not_found
from ..core.events import ConceptStudied, LessonCompleted, publish
from ..library.models import Concept, ConceptLink, Document, Subject
from ..library.schemas import SourceRef
from ..memory.models import Card
from . import engine
from . import schemas as s
from .models import Lesson, Segment, StudySession
from .standing import standings
from .starters import TryFile, WordsFile, trial_of

# Free recall first, recognition later: options appear only as help after a miss.
KIND_ORDER = {k: i for i, k in enumerate(("short", "numeric", "cloze", "order", "choice", "multi", "boolean"))}
IDLE_LIMIT = 300  # a longer gap between two steps is a break, not study


def lesson_or_404(db: Session, lesson_id: uuid.UUID) -> Lesson:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if lesson is None:
        raise not_found("lesson")
    return lesson


def list_lessons(db: Session, me: Actor, subject_id: uuid.UUID) -> list[s.LessonOut]:
    lessons = list(
        db.scalars(select(Lesson).where(Lesson.subject_id == subject_id).order_by(Lesson.position, Lesson.id))
    )
    return describe_lessons(db, me, lessons)


def describe_lessons(db: Session, me: Actor, lessons: list[Lesson]) -> list[s.LessonOut]:
    ids = [x.id for x in lessons]
    concepts: dict[uuid.UUID, list[str]] = defaultdict(list)
    ideas: dict[uuid.UUID, list[uuid.UUID]] = defaultdict(list)
    pages: dict[uuid.UUID, list[int]] = defaultdict(list)
    lectures: dict[uuid.UUID, list[dict[str, Any]]] = defaultdict(list)
    hits: dict[uuid.UUID, int] = defaultdict(int)
    for lesson_id, title, sources, concept_id, exam_hits in db.execute(
        select(Segment.lesson_id, Segment.title, Segment.sources, Concept.id, Concept.exam_hits)
        .join(Concept, Concept.id == Segment.concept_id)
        .where(Segment.lesson_id.in_(ids))
        .order_by(Segment.position)
    ):
        concepts[lesson_id].append(title)
        ideas[lesson_id].append(concept_id)
        pages[lesson_id] += [x["page"] for x in sources if x.get("page")]
        lectures[lesson_id] += [x for x in sources if x.get("origin") == "lecture"]
        hits[lesson_id] += exam_hits
    stand = standings(db, me.user_id, ids)
    files = {d.id: d for d in db.scalars(select(Document).where(Document.id.in_({x.document_id for x in lessons})))}
    needs = _needs(db, me, {i: set(found) for i, found in ideas.items()})
    result = []
    for lesson in lessons:
        now = stand[lesson.id]
        file, on = files.get(lesson.document_id) if lesson.document_id else None, pages[lesson.id]
        result.append(
            s.LessonOut(
                id=lesson.id, subject_id=lesson.subject_id, document_id=lesson.document_id, title=lesson.title,
                minutes=lesson.minutes, origin=lesson.origin, concepts=concepts[lesson.id],
                concept_ids=ideas[lesson.id], exam_hits=hits[lesson.id],
                status=now.status, session_id=now.session.id if now.session else None, states=list(now.states),
                done=now.states.count("done"), parked=now.states.count("parked"),
                source=s.LessonSource(
                    document_id=file.id, title=file.title, kind=file.kind,
                    first_page=min(on, default=None), last_page=max(on, default=None),
                ) if file else _lecture(lectures[lesson.id]),
                needs=needs[lesson.id],
            )
        )  # fmt: skip
    return result


def _lecture(places: list[dict[str, Any]]) -> s.LessonSource | None:
    """The lecture a lesson begins in, with its pages. A lesson that goes on into a second lecture names the first."""
    if not places:
        return None
    title = places[0]["title"]
    on = [x["page"] for x in places if x["title"] == title]
    return s.LessonSource(document_id=None, title=title, kind=None, first_page=min(on), last_page=max(on))


def _needs(db: Session, me: Actor, taught: dict[uuid.UUID, set[uuid.UUID]]) -> dict[uuid.UUID, list[s.NeedOut]]:
    """For each lesson, what its concepts are built on that this learner has not met or keeps getting wrong."""
    built_on = db.execute(
        select(ConceptLink.to_id, Concept, Mastery)
        .join(Concept, Concept.id == ConceptLink.from_id)
        .outerjoin(Mastery, and_(Mastery.concept_id == Concept.id, Mastery.user_id == me.user_id))
        .where(
            ConceptLink.relation == "prerequisite", ConceptLink.to_id.in_({c for own in taught.values() for c in own})
        )
        .order_by(Concept.position, Concept.id)
    ).all()
    where: dict[uuid.UUID, uuid.UUID] = {}
    for concept_id, lesson_id in db.execute(
        select(Segment.concept_id, Segment.lesson_id)
        .join(Lesson, Lesson.id == Segment.lesson_id)
        .where(Segment.concept_id.in_({concept.id for _, concept, _ in built_on}))
        .order_by(Lesson.position, Segment.position)
    ):
        where.setdefault(concept_id, lesson_id)
    found: dict[uuid.UUID, list[s.NeedOut]] = defaultdict(list)
    for lesson_id, own in taught.items():
        for concept, mastery in {c.id: (c, m) for to, c, m in built_on if to in own and c.id not in own}.values():
            held = level(Belief(mastery.alpha, mastery.beta, mastery.answers), 1) if mastery else "new"
            if held in ("new", "weak"):
                found[lesson_id].append(
                    s.NeedOut(concept_id=concept.id, title=concept.title, level=held, lesson_id=where.get(concept.id))
                )
    return found


class Study:
    """One session with everything needed to move it and to draw it."""

    def __init__(self, db: Session, me: Actor, session: StudySession) -> None:
        self.db, self.me, self.session = db, me, session
        self.lesson = lesson_or_404(db, session.lesson_id)
        wanted = [uuid.UUID(i) for i in session.state["segments"]]
        rows = {x.id: x for x in db.scalars(select(Segment).where(Segment.id.in_(wanted)))}
        self.segments = [rows[i] for i in wanted if i in rows]
        self.questions: dict[uuid.UUID, Question] = {}
        by_concept: dict[uuid.UUID, list[Question]] = defaultdict(list)
        for q in db.scalars(
            select(Question).where(
                Question.concept_id.in_([x.concept_id for x in self.segments]), Question.status == "verified"
            )
        ):
            self.questions[q.id] = q
            by_concept[q.concept_id].append(q)
        # What an open paper asks comes last, and is not marked here before the paper is handed in.
        held = assessment.held_questions(db, me.user_id)
        self.links = self._find_links()
        self.trials = self._find_trials()
        guesses = bool(session.state.get("tries"))
        self.parts = [
            engine.Part(
                tuple(
                    str(q.id)
                    for q in sorted(by_concept[x.concept_id], key=lambda q: (q.id in held, KIND_ORDER[q.kind], str(q.id)))
                ),
                (str(self.links[x.concept_id][0]),) if x.concept_id in self.links else (),
                guesses and x.concept_id in self.trials,
            )
            for x in self.segments
        ]  # fmt: skip
        self.state = engine.State.load(session.state["engine"]) if session.state.get("engine") else self._begin()

    def _begin(self) -> engine.State:
        try:
            return engine.State.start(self.parts)
        except ValueError as exc:
            raise invalid("nothing_to_study", "This lesson has no questions yet") from exc

    def _find_links(self) -> dict[uuid.UUID, tuple[uuid.UUID, str]]:
        """What each part builds on: something earlier in the lesson, or already studied."""
        concepts = [x.concept_id for x in self.segments]
        known = set(
            self.db.scalars(
                select(Mastery.concept_id).where(
                    Mastery.user_id == self.me.user_id,
                    Mastery.subject_id == self.lesson.subject_id,
                    Mastery.answers > 0,
                )
            )
        )
        best: dict[uuid.UUID, tuple[int, uuid.UUID, str]] = {}
        rank = {"contrasts": 0, "prerequisite": 1, "part_of": 2, "related": 3}
        for link in self.db.scalars(
            select(ConceptLink).where(ConceptLink.from_id.in_(concepts) | ConceptLink.to_id.in_(concepts))
        ):
            for own, other in ((link.from_id, link.to_id), (link.to_id, link.from_id)):
                if own not in concepts:
                    continue
                before = other in concepts[: concepts.index(own)] or (other not in concepts and other in known)
                if before and (own not in best or rank[link.relation] < best[own][0]):
                    best[own] = (rank[link.relation], other, link.relation)
        return {own: (other, relation) for own, (_, other, relation) in best.items()}

    def _find_trials(self) -> dict[uuid.UUID, TryFile | WordsFile]:
        """The parts that have a page of their own, with something to guess at: some of those that ASCEND wrote."""
        if self.lesson.origin != "starter":
            return {}
        rows = self.db.execute(
            select(Concept.id, Concept.key, Subject.starter)
            .join(Subject, Subject.id == Concept.subject_id)
            .where(Concept.id.in_([x.concept_id for x in self.segments]))
        )
        return {concept_id: found for concept_id, key, slug in rows if (found := trial_of(slug, key))}

    # --- moving -------------------------------------------------------------

    @property
    def segment(self) -> Segment:
        return self.segments[self.state.part]

    @property
    def trial(self) -> TryFile | WordsFile | None:
        return self.trials.get(self.segment.concept_id)

    @property
    def question(self) -> Question | None:
        return self.questions.get(uuid.UUID(self.state.question)) if self.state.question else None

    def act(self, action: s.ActionIn) -> None:
        session, now = self.session, utcnow()
        if session.state.get("last") == action.client_id:
            return
        if session.version != action.version:
            raise conflict("out_of_date", "This session moved on elsewhere", version=session.version)
        before = self.state
        try:
            self._apply(action)
        except engine.Refused as exc:
            raise conflict("wrong_step", "This step is not available now", step=before.step) from exc
        if self.state.results != before.results:
            self._close_part(before)
            session.state = {k: v for k, v in session.state.items() if k != "picks"}
        spent = int(min(IDLE_LIMIT, max(0, (now - session.updated_at).total_seconds())))
        session.seconds += spent
        log_event(
            self.db, self.me.tenant_id, self.me.user_id, "study.time", f"time:{session.id}:{session.version}", now,
            self.lesson.subject_id, seconds=spent,
        )  # fmt: skip
        session.version += 1
        session.step, session.segment = self.state.step, self.state.part
        session.state = {**session.state, "engine": self.state.dump(), "last": action.client_id}
        if self.state.step == "repair" and before.step == "feedback":
            session.state = {**session.state, "cause": self._diagnose()}
        session.updated_at = now
        if self.state.step == "summary":
            self._complete(now)
        self.db.flush()

    def _apply(self, action: s.ActionIn) -> None:
        match action.kind:
            case "try":
                self._guess(action.pick or "")
                self._write_guess(action)
            case "skip":
                self.state = engine.advance(self.state, engine.Skip(), self.parts)
            case "ready":
                self.state = engine.advance(self.state, engine.Ready(), self.parts)
            case "reread":
                self.state = engine.advance(self.state, engine.Reread(), self.parts)
            case "continue":
                self.state = engine.advance(self.state, engine.Continue(), self.parts)
            case "park":
                self.state = engine.advance(self.state, engine.Park(), self.parts)
            case "answer":
                self._answer(action)
            case "claim":
                self._claim(action)

    def _guess(self, pick: str) -> None:
        trial = self.trial
        if self.state.step != "try" or trial is None:
            raise engine.Refused("try")
        if pick not in trial.picks:
            raise invalid("not_in_drawing", "This cannot be picked here")
        self.state = engine.advance(self.state, engine.Tried(pick == trial.right), self.parts)
        self.session.state = {**self.session.state, "picks": [*self.session.state.get("picks", []), pick]}

    def _write_guess(self, action: s.ActionIn) -> None:
        """Kept in the journal beside the marked answers, and said to come before the explanation, and whether the idea had
        been answered about on another day. It is no attempt: it changes neither what is known, nor the notebook of
        mistakes, nor a review."""
        n = len(self.state.tries)
        log_event(
            self.db, self.me.tenant_id, self.me.user_id, "try", f"try:{self.session.id}:{self.state.part}:{n}", utcnow(),
            self.lesson.subject_id, self.segment.concept_id, before="explain", met=self._mastery() > 0, given=action.pick,
            verdict="correct" if self.state.tries[-1] else "incorrect", n=n, ms=action.response_ms,
        )  # fmt: skip

    def _mark(self) -> float:
        return self.me.preferences.target_mastery

    def _answer(self, action: s.ActionIn) -> None:
        question = self.question
        if self.state.step != "recall" or question is None or action.answer is None:
            raise engine.Refused("answer")
        before = self._mastery()
        attempt = assessment.record_answer(
            self.db, self.me.tenant_id, self.me.user_id, question, action.answer.given(), context="lesson",
            context_id=self.session.id, client_id=action.client_id, confidence=action.confidence,
            response_ms=action.response_ms,
        )  # fmt: skip
        event = engine.Answered(attempt.score, "guess" in attempt.feedback["notes"], self._mark())
        self.state = engine.advance(self.state, event, self.parts)
        growth = {"before": before, "after": self._mastery()}
        self.session.state = {**self.session.state, "attempt": str(attempt.id), "growth": growth}

    def _mastery(self) -> float:
        row = self.db.scalar(
            select(Mastery).where(Mastery.user_id == self.me.user_id, Mastery.concept_id == self.segment.concept_id)
        )
        # An untouched concept is a bud, whatever the engine assumes in advance.
        return round(Belief(row.alpha, row.beta).mean, 3) if row and row.answers else 0.0

    def _claim(self, action: s.ActionIn) -> None:
        attempt, question = self._last_attempt(), self.question
        if self.state.step != "feedback" or self.state.outcome != "again" or attempt is None or question is None:
            raise engine.Refused("claim")
        assessment.claim_points(self.db, attempt, question, action.claimed)
        growth = {**self.session.state.get("growth", {"before": 0.0}), "after": self._mastery()}
        self.session.state = {**self.session.state, "growth": growth}
        if attempt.score >= self._mark():
            self.state = replace(self.state, outcome="passed", failures=max(0, self.state.failures - 1))

    def _diagnose(self) -> dict[str, Any]:
        """Asks why, once, when the learner moves on from a miss. Kept so that the screen does not change on reload."""
        concept_id, user_id = self.segment.concept_id, self.me.user_id
        attempts = list(
            self.db.scalars(
                select(Attempt)
                .where(Attempt.user_id == user_id, Attempt.concept_id == concept_id)
                .order_by(Attempt.created_at.desc())
                .limit(8)
            )
        )[::-1]
        earlier = [a for a in attempts if a.context_id != self.session.id]
        away = (utcnow() - earlier[-1].created_at).total_seconds() / 86_400 if earlier else None
        stands_on = why.prerequisites(self.db, user_id, [concept_id])[concept_id]
        return why.reason(self._context(), attempts, stands_on, away).model_dump(mode="json")

    def _context(self) -> Context:
        return Context.of(self.db, self.me.tenant_id, self.me.user_id, self.segment.concept_id)

    def rephrase(self, style: str) -> s.RephraseOut:
        """The same facts in other words. Never while a question is open."""
        if self.state.step not in ("explain", "repair"):
            raise conflict("wrong_step", "This is available while an explanation is open", step=self.state.step)
        x, attempt = self.segment, self._last_attempt() if self.state.step == "repair" else None
        quotes = " ".join(r.get("quote", "") for r in x.sources)
        outcome = Explainer().run(
            self._context(),
            ExplainIn(
                title=x.title, source=f"{x.explanation}\n{x.example}\n{quotes}", alternative=x.alternative or x.explanation,
                style=style, missing=[p["text"] for p in attempt.feedback.get("missing", [])] if attempt else [],
            ),
        )  # fmt: skip
        return s.RephraseOut(
            text=outcome.output.text, method=outcome.method, sources=[SourceRef(**r) for r in x.sources]
        )

    def _last_attempt(self) -> Attempt | None:
        attempt_id = self.session.state.get("attempt")
        return self.db.get(Attempt, uuid.UUID(attempt_id)) if attempt_id else None

    def _close_part(self, before: engine.State) -> None:
        segment = self.segments[before.part]
        first = self.parts[before.part].questions[0]
        publish(
            self.db,
            ConceptStudied(
                tenant_id=self.me.tenant_id, user_id=self.me.user_id, concept_id=segment.concept_id,
                subject_id=self.lesson.subject_id, question_id=uuid.UUID(first),
                parked=self.state.results[before.part] == "parked",
            ),
        )  # fmt: skip

    def _complete(self, now: datetime) -> None:
        self.session.status, self.session.completed_at = "completed", now
        self.db.flush()
        # A session that began at a later part ends before the lesson does.
        if standings(self.db, self.me.user_id, [self.lesson.id])[self.lesson.id].status != "completed":
            return
        publish(
            self.db,
            LessonCompleted(
                tenant_id=self.me.tenant_id, user_id=self.me.user_id, lesson_id=self.lesson.id,
                subject_id=self.lesson.subject_id, seconds=self.session.seconds,
            ),
        )  # fmt: skip

    # --- drawing ------------------------------------------------------------

    def view(self) -> s.SessionOut:
        state, session = self.state, self.session
        step = state.step
        out = s.SessionOut(
            id=session.id, lesson_id=self.lesson.id, subject_id=self.lesson.subject_id,
            starter=self.db.scalar(select(Subject.starter).where(Subject.id == self.lesson.subject_id)),
            lesson_title="" if step == "recall" else self.lesson.title,
            origin=self.lesson.origin, status=session.status, version=session.version, step=step, outcome=state.outcome,
            part=state.part, can_park=state.can_park,
            track=[
                # The part's name is often the answer, so it is hidden while the question is open.
                s.Track(title="" if step == "recall" and i == state.part else x.title, result=r)
                for i, (x, r) in enumerate(zip(self.segments, state.results, strict=False))
            ],
        )  # fmt: skip
        trial = self.trial if step != "summary" else None
        out.drawn, out.pictured = trial is not None, isinstance(trial, TryFile)
        out.tried = bool(self.state.tries)
        if trial and step == "try":
            out.trial = self._trial(trial)
        elif trial and step != "recall":
            out.scene = self._scene(trial)
        if step == "explain":
            out.explain = s.ExplainOut(**self._explanation(self.segment.explanation))
        elif step == "recall" and self.question:
            out.question = assessment.show(self.question, session.id)
        elif step == "feedback":
            attempt = self._last_attempt()
            if attempt and self.question:
                out.question = assessment.show(self.question, session.id)
                out.feedback = assessment.feedback(self.db, attempt, self.question)
                out.feedback.can_claim = out.feedback.can_claim and state.outcome == "again"
                out.growth = s.Growth(**session.state["growth"]) if session.state.get("growth") else None
                if trial:
                    idea, own = self.segment.concept_id, self.me.user_id
                    if stands := mistakes.state_of(self.db, own, idea):
                        out.mistake = s.MistakeNote(concept_id=idea, state=stands[0], missed=stands[1])
                    card = (Card.user_id == own, Card.concept_id == idea, Card.front == "")
                    out.due_at = self.db.scalar(select(Card.due_at).where(*card))
        elif step == "repair":
            out.repair = self._repair()
        elif step == "link":
            out.link = self._link()
        elif step == "summary":
            out.summary = self._summary()
        return out

    def _trial(self, t: TryFile | WordsFile) -> s.TryOut:
        out = s.TryOut(
            scene=t.scene, ask=t.ask, about=t.about, hint=t.hint, options=t.picks, wrong=self._wrong(t),
            left=engine.TRIES - len(self.state.tries),
        )  # fmt: skip
        if isinstance(t, WordsFile):
            out.shown = t.example
        else:
            out.example, out.best, out.tag, out.devices = _devices(t.example), t.best, t.tag, _devices(t.devices)
        return out

    def _wrong(self, t: TryFile | WordsFile) -> list[str]:
        return [x for x in dict.fromkeys(self.session.state.get("picks", [])) if x != t.right]

    def _scene(self, t: TryFile | WordsFile) -> s.SceneOut:
        guessed = self.state.tries
        # Whoever changed the words of the part by hand wants to read those.
        own = self.segment.edited
        out = s.SceneOut(
            scene=t.scene, right=t.right, line=(t.yes if guessed[-1] else t.no) if guessed else "", found=any(guessed),
            wrong=self._wrong(t), name=t.name, point="" if own else t.point, text="" if own else t.short,
        )  # fmt: skip
        if isinstance(t, TryFile):
            out.devices, out.tag = _devices(t.devices), t.tag
            out.tie = s.TieOut(
                devices=[s.Device(name=n, number=t.tie.number, mac=mac) for n, mac in t.tie.macs.items()],
                right=t.tie.right, says=t.tie.says,
            )  # fmt: skip
        return out

    def _explanation(self, text: str) -> dict[str, Any]:
        x = self.segment
        return {
            "segment_id": x.id, "title": x.title, "text": text, "example": x.example, "mnemonic": x.mnemonic,
            "visual": x.visual, "sources": [SourceRef(**r) for r in x.sources], "method": x.method,
            "contrasts": self._contrasts(x.concept_id),
        }  # fmt: skip

    def _contrasts(self, concept_id: uuid.UUID) -> list[str]:
        other = case((ConceptLink.from_id == concept_id, ConceptLink.to_id), else_=ConceptLink.from_id)
        query = (
            select(Concept.title)
            .join(ConceptLink, Concept.id == other)
            .where(ConceptLink.relation == "contrasts")
            .where((ConceptLink.from_id == concept_id) | (ConceptLink.to_id == concept_id))
            .order_by(Concept.position, Concept.id)
        )
        return list(dict.fromkeys(self.db.scalars(query)))

    def _brief(self, concept_id: uuid.UUID | None) -> ConceptBrief | None:
        concept = self.db.get(Concept, concept_id) if concept_id else None
        return ConceptBrief(id=concept.id, title=concept.title, summary=concept.summary) if concept else None

    def _repair(self) -> s.RepairOut:
        attempt = self._last_attempt()
        text = self.segment.alternative or self.segment.explanation
        return s.RepairOut(
            **self._explanation(text),
            missing=[p["text"] for p in (attempt.feedback.get("missing", []) if attempt else [])],
            confused_with=self._brief(attempt.confused_with if attempt else None),
            cause=self._cause(),
        )

    def _cause(self) -> s.CauseOut | None:
        found = self.session.state.get("cause")
        if not found:
            return None
        concept = self._brief(uuid.UUID(found["concept_id"])) if found["concept_id"] else None
        return s.CauseOut(kind=found["cause"], concept=concept, evidence=found["evidence"])

    def _link(self) -> s.LinkStep | None:
        found = self.links.get(self.segment.concept_id)
        own, other = self._brief(self.segment.concept_id), self._brief(found[0] if found else None)
        if not found or own is None or other is None:
            return None
        return s.LinkStep(segment_id=self.segment.id, concept=own, other=other, relation=found[1])

    def _summary(self) -> s.SummaryOut:
        ids = [x.concept_id for x in self.segments]
        due = {
            c.concept_id: c.due_at
            for c in self.db.scalars(select(Card).where(Card.user_id == self.me.user_id, Card.concept_id.in_(ids)))
        }
        attempts = list(
            self.db.scalars(
                select(Attempt)
                .where(Attempt.context_id == self.session.id, Attempt.user_id == self.me.user_id)
                .order_by(Attempt.created_at)
            )
        )
        first: dict[uuid.UUID, Attempt] = {}
        for attempt in attempts:
            first.setdefault(attempt.concept_id, attempt)
        results = self.state.results
        following = self.db.scalar(
            select(Lesson)
            .where(
                Lesson.subject_id == self.lesson.subject_id, Lesson.id != self.lesson.id,
                (Lesson.position > self.lesson.position)
                | ((Lesson.position == self.lesson.position) & (Lesson.id > self.lesson.id)),
            )
            .order_by(Lesson.position, Lesson.id)
            .limit(1)
        )  # fmt: skip
        return s.SummaryOut(
            passed=results.count("passed"), parked=results.count("parked"), answers=len(attempts),
            right_first_time=sum(a.verdict == "correct" for a in first.values()), seconds=self.session.seconds,
            reviews=[
                s.ReviewDate(title=x.title, due_at=due[x.concept_id], parked=r == "parked")
                for x, r in zip(self.segments, results, strict=False)
                if x.concept_id in due
            ],
            next_lesson=describe_lessons(self.db, self.me, [following])[0] if following else None,
        )  # fmt: skip


def _devices(numbers: dict[str, int]) -> list[s.Device]:
    return [s.Device(name=name, number=number) for name, number in numbers.items()]


def start(
    db: Session,
    me: Actor,
    lesson_id: uuid.UUID,
    *,
    only_parked: bool = False,
    at: int | None = None,
    tries: bool = False,
) -> tuple[Study, bool]:
    """Opens the lesson, or returns to the session already open on any device."""
    lesson = lesson_or_404(db, lesson_id)
    now = standings(db, me.user_id, [lesson.id])[lesson.id]
    if now.session:
        return Study(db, me, now.session), False
    if at is not None and at >= len(now.parts):
        raise invalid("no_such_part", "The lesson has no such part", parts=len(now.parts))
    wanted = list(now.parts[at:]) if at is not None else now.having("parked" if only_parked else "left")
    segments = [i for i in wanted if i in now.ready] or [i for i in now.parts if i in now.ready]
    session = StudySession(
        tenant_id=me.tenant_id,
        user_id=me.user_id,
        lesson_id=lesson.id,
        state={"segments": segments, **({"tries": True} if tries else {})},
        created_at=utcnow(),
    )
    study = Study(db, me, session)
    session.step, session.state = study.state.step, {**session.state, "engine": study.state.dump()}
    try:
        with db.begin_nested():
            db.add(session)
    except IntegrityError:
        # Two taps at once: keep the session that won.
        winner = standings(db, me.user_id, [lesson.id])[lesson.id].session
        if winner is None:
            raise
        return Study(db, me, winner), False
    return study, True


def load(db: Session, me: Actor, session_id: uuid.UUID, lock: bool = False) -> Study:
    query = select(StudySession).where(StudySession.id == session_id, StudySession.user_id == me.user_id)
    session = db.scalar(query.with_for_update() if lock else query)
    if session is None:
        raise not_found("session")
    return Study(db, me, session)


def describe_parts(db: Session, segments: list[Segment]) -> list[s.PartOut]:
    rows = db.execute(
        select(Question.concept_id, func.count())
        .where(Question.concept_id.in_([x.concept_id for x in segments]), Question.status == "verified")
        .group_by(Question.concept_id)
    )
    counts = {row[0]: row[1] for row in rows}
    return [s.PartOut.model_validate(x).model_copy(update={"questions": counts.get(x.concept_id, 0)}) for x in segments]


def detail(db: Session, me: Actor, lesson: Lesson) -> s.LessonDetail:
    segments = list(db.scalars(select(Segment).where(Segment.lesson_id == lesson.id).order_by(Segment.position)))
    return s.LessonDetail(**describe_lessons(db, me, [lesson])[0].model_dump(), parts=describe_parts(db, segments))
