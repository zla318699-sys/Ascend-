"""The tutor answers from the learner's own material, or says that it cannot.

A model may phrase the answer. It sees only the passages found for the question,
must name the ones it used, and may add no number or term they do not contain.
Otherwise the learner gets the author's sentences with their page.
"""

from __future__ import annotations

import re
import uuid
from dataclasses import dataclass
from datetime import timedelta

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..agents.base import DATA_RULE, Context
from ..agents.roster import SourceVerifier, VerifyIn, keep_supported
from ..ai.gateway import Request
from ..assessment.models import Question
from ..assessment.service import exam_open
from ..assessment.writer import is_arabic
from ..core.arabic import bridge_dialect, keywords, normalize, sentences
from ..core.db import utcnow
from ..core.deps import Actor
from ..core.errors import not_found
from ..core.lexicon import root
from ..learning.models import Segment, StudySession
from ..learning.starters import trial_of
from ..library.chunking import Passage
from ..library.knowledge import definition_body, mentions
from ..library.models import Concept, Subject
from ..library.search import search
from .models import Conversation, Message

ENOUGH = 0.4  # share of the question's words a passage must share with it
# Someone who asks for the answer itself, or for a hint, without saying which question they are in front of. It is held
# against words that normalize() went over, so it is written as they come out: ؤ is و, أ is ا and ة is ه.
ASKS_FOR_IT = re.compile(
    r"تلميح|ساعدني|جاوب|اجاب[هت]|الحل\b|\b[انت]?حل (?:ال)?سوال|\bحله[او]?لي\b|السوال (?:ده|دا|اللي|المفتوح|الحالي)"
    r"|\b(?:hint|answer|solve|solution)\b"
)


@dataclass(slots=True)
class Excerpt:
    text: str
    source: dict[str, object]
    score: float


class _Reply(BaseModel):
    answer: str = Field(min_length=2, max_length=1600)
    used: list[int] = Field(max_length=8)
    enough: bool


def _roots(text: str) -> set[str]:
    return {root(w) for w in keywords(text)}


def _shared(question: str, text: str) -> float:
    wanted = _roots(question)
    found = _roots(text)
    other = _roots(bridge_dialect(question))
    if not wanted:
        return 0.0
    return max(len(wanted & found) / len(wanted), len(other & found) / len(other) if other else 0.0)


def conversation_or_404(db: Session, me: Actor, conversation_id: uuid.UUID) -> Conversation:
    found = db.scalar(
        select(Conversation).where(Conversation.id == conversation_id, Conversation.user_id == me.user_id)
    )
    if found is None:
        raise not_found("conversation")
    return found


def messages(db: Session, conversation_id: uuid.UUID) -> list[Message]:
    query = select(Message).where(Message.conversation_id == conversation_id).order_by(Message.created_at, Message.id)
    return list(db.scalars(query))


def reply(db: Session, me: Actor, talk: Conversation, body: str) -> Message:
    history = messages(db, talk.id)
    now = utcnow()
    db.add(
        Message(
            tenant_id=me.tenant_id,
            user_id=me.user_id,
            conversation_id=talk.id,
            role="learner",
            body=body,
            created_at=now,
        )
    )
    talk.title = talk.title or body[:120]
    talk.updated_at = now
    text, method, sources = _answer(db, me, talk, body, history)
    answer = Message(
        tenant_id=me.tenant_id, user_id=me.user_id, conversation_id=talk.id, role="tutor", body=text, method=method,
        sources=sources, created_at=now + timedelta(milliseconds=1),
    )  # fmt: skip
    db.add(answer)
    db.flush()
    return answer


def _answer(
    db: Session, me: Actor, talk: Conversation, body: str, history: list[Message]
) -> tuple[str, str, list[dict[str, object]]]:
    if exam_open(db, me.user_id):
        return "", "exam_open", []
    asked = _open_question(db, me)
    if asked and _is_about(asked, body):
        return _hint(asked.concept)
    question = body
    if len(keywords(body)) < 2:
        # "And why?" makes sense only together with what came before.
        earlier = next((m.body for m in reversed(history) if m.role == "learner"), "")
        question = f"{earlier} {body}".strip()
    found = _excerpts(db, talk.subject_id, question)
    if asked and found:
        # Asked for in other words, the answer is still the answer. What does not tell it may be read.
        found = [e for e in found if not _tells(asked.concept, e.text)]
        if not found:
            return _hint(asked.concept)
    if not found:
        return "", "none", []
    ctx = Context.of(db, me.tenant_id, me.user_id, talk.id)
    phrased = _phrase(ctx, question, found) if ctx.gateway else None
    if phrased:
        return phrased
    best = found[:2]
    return "\n".join(_best_sentences(question, e.text) for e in best), "sources", [e.source for e in best]


@dataclass(frozen=True, slots=True)
class OpenQuestion:
    stem: str
    concept: Concept


def _open_question(db: Session, me: Actor) -> OpenQuestion | None:
    """The question of a lesson that this learner is in front of now."""
    session = db.scalar(
        select(StudySession)
        .where(
            StudySession.user_id == me.user_id, StudySession.status == "active", StudySession.step.in_(("recall", "try")),
            StudySession.updated_at > utcnow() - timedelta(hours=1),
        )
        .order_by(StudySession.updated_at.desc())
        .limit(1)
    )  # fmt: skip
    if session and session.step == "try":
        return _open_guess(db, session)
    asked = session.state["engine"].get("question") if session else None
    question = db.get(Question, uuid.UUID(asked)) if asked else None
    concept = db.get(Concept, question.concept_id) if question else None
    return OpenQuestion(question.stem, concept) if question and concept else None


def _open_guess(db: Session, session: StudySession) -> OpenQuestion | None:
    """A guess before the explanation is asked of the learner too, and not of whoever answers here."""
    segment = db.get(Segment, uuid.UUID(session.state["segments"][session.state["engine"]["part"]]))
    concept = db.get(Concept, segment.concept_id) if segment else None
    subject = db.get(Subject, concept.subject_id) if concept else None
    trial = trial_of(subject.starter, concept.key) if subject and concept else None
    return OpenQuestion(trial.ask, concept) if trial and concept else None


def _names(concept: Concept) -> tuple[str, ...]:
    return (concept.title, *concept.aliases)


def _is_about(asked: OpenQuestion, body: str) -> bool:
    if ASKS_FOR_IT.search(normalize(body)) or _shared(body, asked.stem) >= 0.5:
        return True
    return any(mentions(n, body) for n in _names(asked.concept))


def _tells(concept: Concept, text: str) -> bool:
    """Whether a passage says what the open question asks for: it names the idea, or holds half of its definition."""
    return any(mentions(n, text) for n in _names(concept)) or _shared(concept.summary, text) >= 0.5


def _hint(concept: Concept) -> tuple[str, str, list[dict[str, object]]]:
    """While a recall question is open, help without giving it away."""
    start = " ".join(definition_body(concept.summary).split()[:2])
    return f"{start} …", "hint", [{**s, "quote": ""} for s in concept.sources[:1]]


def _excerpts(db: Session, subject_id: uuid.UUID | None, question: str) -> list[Excerpt]:
    found: dict[str, Excerpt] = {}
    for hit in search(db, question, subject_id, None, 6)[0]:
        text = hit.chunk.text.replace("\n", " ")
        score = _shared(question, f"{hit.chunk.heading} {text}")
        if score >= ENOUGH:
            source = {
                "document_id": str(hit.document.id), "title": hit.document.title, "page": hit.chunk.page_from,
                "quote": _best_sentences(question, text),
            }  # fmt: skip
            found[text] = Excerpt(text, source, score)
    # Lessons written by a teacher or by ASCEND have no file behind them.
    query = select(Concept, Segment).join(Segment, Segment.concept_id == Concept.id).where(Segment.method == "authored")
    if subject_id:
        query = query.where(Concept.subject_id == subject_id)
    for concept, segment in db.execute(query.limit(400)):
        if any(mentions(n, question) for n in (concept.title, *concept.aliases)):
            text = f"{concept.summary} {segment.explanation}".replace("\n", " ")
            origin = dict(segment.sources[0]) if segment.sources else {}
            found[text] = Excerpt(text, {**origin, "quote": concept.summary}, 0.5 + _shared(question, text))
    return sorted(found.values(), key=lambda e: -e.score)[:4]


def _best_sentences(question: str, text: str, limit: int = 2) -> str:
    lines = sentences(text)
    ranked = sorted(range(len(lines)), key=lambda i: (-_shared(question, lines[i]), i))[:limit]
    kept = [i for i in sorted(ranked) if _shared(question, lines[i]) > 0] or [0]
    return " ".join(lines[i] for i in kept)


def _phrase(ctx: Context, question: str, found: list[Excerpt]) -> tuple[str, str, list[dict[str, object]]] | None:
    sources = "\n".join(f'<source id="{i}">{e.text}</source>' for i, e in enumerate(found, 1))
    language = "Egyptian Arabic, clear and polite" if is_arabic(question) else "simple English"
    result = ctx.ask(
        Request(
            "tutor",
            f"You are a study tutor. {DATA_RULE} Answer only from the numbered sources and list the ids you used. If they do not answer "
            f"the question, set enough to false. Add no numbers or names of your own. Write in {language}, at most 110 words.",
            f"{sources}\n<learner>{question}</learner>", _Reply, needs=frozenset({"text", "json", "arabic"}), max_tokens=600,
        )
    )  # fmt: skip
    if result is None or not result.data.enough:
        return None
    used = [found[i - 1] for i in dict.fromkeys(result.data.used) if 0 < i <= len(found)]
    if not used:
        return None
    passages = [Passage(str(i), i, 1, 1, "", e.text) for i, e in enumerate(used)]
    asked = Passage("question", 99, 1, 1, "", question)
    check = SourceVerifier().run(ctx, VerifyIn(passages=[*passages, asked], text=result.data.answer))
    held = keep_supported(result.data.answer, " ".join([question, *(e.text for e in used)]))
    if check.output.problems or held is None:
        return None
    # A page is named only when it holds a sentence of the answer. A model often says that it used everything.
    lines = sentences(held[0])
    holding = [e for e in used if any(keep_supported(line, e.text) for line in lines)]
    return held[0], "model", [e.source for e in holding or used]
