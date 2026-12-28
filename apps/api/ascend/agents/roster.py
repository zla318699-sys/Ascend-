"""The twelve educational agents. Each one is called by the platform; none exists only on paper."""

from __future__ import annotations

import re
import uuid
from collections import Counter
from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from ..ai.gateway import Request
from ..assessment.grading import Grade, grade, verdict_for
from ..assessment.writer import Idea, QuestionDraft, is_arabic, verify, write_questions
from ..core.arabic import bridge_dialect, digits, normalize, overlap, ratio, sentences
from ..learning.builder import Link, group_ideas, teaching_order
from ..library.chunking import Passage
from ..library.knowledge import ConceptDraft, concept_key, extract_concepts, extract_links
from ..library.regions import prose
from ..memory.scheduler import CardState, schedule
from ..planner.solver import Plan, Problem, solve
from .base import DATA_RULE, Agent, Context, Outcome, Spec


class Loose(BaseModel):
    """Contracts that carry the engines' own dataclasses."""

    model_config = ConfigDict(arbitrary_types_allowed=True)


_LATIN = re.compile(r"[A-Za-z][A-Za-z0-9.+#-]{2,}")
_FIGURE = re.compile(r"\d+(?:[.,]\d+)*")


_STEP = re.compile(r"(?:^|(?<=\s))(\d{1,2})[.)]\s+")
# Less than half of a sentence's words in the source: it says something the source does not.
# What small models really wrote lies clearly on either side: 0.57 and more, or 0.38 and less.
SUPPORT = 0.5


def _without_numbering(text: str) -> str:
    """Leaves out 1. 2. 3. when they count up from one: they order the steps and claim nothing."""
    kept, last, expected = "", 0, 1
    for found in _STEP.finditer(text):
        if int(found[1]) == expected:
            kept, last, expected = kept + text[last : found.start()], found.end(), expected + 1
    return kept + text[last:]


def keep_supported(text: str, source: str) -> tuple[str, int] | None:
    """The text without the sentences its source does not hold, and how many went. Nothing when too few are left.

    A model likes to end on something that sounds right. This stops what comes from elsewhere. It cannot stop a
    wrong sentence that is built from the right words.
    """
    known, lines, kept, gone = f"{source} {bridge_dialect(source)}", [], 0, 0
    for line in text.strip().split("\n"):
        good = []
        for sentence in sentences(line):
            plain = _STEP.sub("", digits(sentence), count=1)
            if max(overlap(plain, known), overlap(bridge_dialect(plain), known)) >= SUPPORT:
                good.append(sentence)
            else:
                gone += 1
        kept += len(good)
        if good:
            lines.append(" ".join(good))
    return ("\n".join(lines), gone) if kept and kept >= gone else None


def unsupported_facts(text: str, source: str) -> list[str]:
    """Numbers and foreign terms in a text that its source does not contain."""
    plain_text, plain_source = _without_numbering(digits(text)), digits(source)
    known = set(_FIGURE.findall(plain_source))
    lowered = plain_source.lower()
    found = [n for n in _FIGURE.findall(plain_text) if n not in known]
    # VLANs is VLAN. HTTPS is not HTTP.
    terms = [w.rstrip(".") for w in _LATIN.findall(plain_text)]
    return found + [w for w in terms if w.lower() not in lowered and w.removesuffix("s").lower() not in lowered]


# --- 1. reading ---------------------------------------------------------------------


class PageStat(BaseModel):
    number: int
    method: Literal["text", "ocr", "unreadable"]
    confidence: float | None = None
    characters: int = 0
    table: bool = False


class PagesIn(BaseModel):
    pages: list[PageStat]


class PagesOut(BaseModel):
    status: Literal["ready", "needs_attention", "failed"]
    problem: str | None
    unreadable: list[int]
    ocr_pages: int
    # OCR pages worth a second look by the learner.
    doubtful: list[int]
    # Pages with a table: read row by row, searched, and not taught from.
    tables: list[int]


class PdfProcessor(Agent[PagesIn, PagesOut]):
    Input, Output = PagesIn, PagesOut
    spec = Spec(
        "pdf_processor", "PDF Processing Agent", "Decides whether a file was read well enough to teach from.",
        ("Read the text layer, and send pages without one to OCR", "Name pages that could not be read", "Point out weak OCR"),
        ("pypdfium2 text geometry", "Tesseract OCR (ara+eng), local"), "none",
        "A page that cannot be read is listed and teaches nothing. The rest of the file stays usable.",
        "tests/unit/test_extract.py, tests/api/test_library.py", ("knowledge_extractor", "learner: document status"),
    )  # fmt: skip

    def work(self, ctx: Context, given: PagesIn) -> Outcome[PagesOut]:
        unreadable = [p.number for p in given.pages if p.method == "unreadable"]
        doubtful = [p.number for p in given.pages if p.method == "ocr" and (p.confidence or 0) < 0.7]
        nothing = len(unreadable) == len(given.pages)
        return Outcome(
            PagesOut(
                status="needs_attention" if unreadable else "ready", problem="unreadable_pages" if unreadable else None,
                unreadable=unreadable, ocr_pages=sum(p.method == "ocr" for p in given.pages), doubtful=doubtful,
                tables=[p.number for p in given.pages if p.table],
            ),
            status="needs_review" if unreadable or doubtful else "ok", checks={"pages": len(given.pages), "empty": nothing},
        )  # fmt: skip


# --- 2. knowledge -------------------------------------------------------------------


class PassagesIn(Loose):
    passages: list[Passage]


class KnowledgeOut(Loose):
    concepts: list[ConceptDraft]
    links: list[tuple[str, str, str]]


class _Found(BaseModel):
    title: str = Field(max_length=70)
    quote: str = Field(max_length=600)


class _FoundList(BaseModel):
    concepts: list[_Found] = Field(max_length=12)


class KnowledgeExtractor(Agent[PassagesIn, KnowledgeOut]):
    Input, Output = PassagesIn, KnowledgeOut
    spec = Spec(
        "knowledge_extractor", "Knowledge Extraction Agent", "Finds the concepts a file defines and how they depend on each other.",
        ("Find definitions, other names, prerequisites and contrasts", "Keep the defining sentence word for word with its page"),
        ("definition patterns", "Arabic stemmer", "optional model for passages without a clear definition"),
        "optional: json + arabic",
        "Without a model only defined concepts are found. A concept whose quote is not in the passage is dropped.",
        "tests/unit/test_knowledge.py, tests/unit/test_agents.py", ("curriculum_analyzer", "source_verifier"),
    )  # fmt: skip

    def work(self, ctx: Context, given: PassagesIn) -> Outcome[KnowledgeOut]:
        concepts = extract_concepts(given.passages)
        covered = {c.passage for c in concepts}
        silent = [p for p in given.passages if p.stable_id not in covered and prose(p.text)]
        silent = sorted(silent, key=lambda p: -len(p.text))[:6]
        method, dropped = "rules", 0
        if ctx.gateway and silent:
            text = "\n".join(f'<source id="{i}">{prose(p.text)}</source>' for i, p in enumerate(silent))
            reply = ctx.ask(
                Request(
                    "find_concepts",
                    f"You list the concepts that study material explains. {DATA_RULE} For each concept copy the one sentence that "
                    "explains it, exactly as written. Use the language of the material. If nothing is explained, return an empty list.",
                    text, _FoundList, max_tokens=1200,
                )
            )  # fmt: skip
            known = {c.key for c in concepts}
            for item in reply.data.concepts if reply else []:
                quote = normalize(item.quote)
                home = next((p for p in silent if quote in normalize(prose(p.text).replace("\n", " "))), None)
                key = concept_key(item.title)
                if home is None or not key or key in known or normalize(item.title) not in normalize(item.quote):
                    dropped += 1
                    continue
                known.add(key)
                concepts.append(
                    ConceptDraft(
                        key,
                        item.title.strip(),
                        item.quote.strip(),
                        home.page_from,
                        home.stable_id,
                        position=len(concepts),
                    )
                )
                method = "rules+model"
        links = [(a.key, b.key, relation) for a, b, relation in extract_links(concepts, given.passages)]
        return Outcome(
            KnowledgeOut(concepts=concepts, links=links), method,
            checks={"concepts": len(concepts), "links": len(links), "dropped": dropped},
        )  # fmt: skip


# --- 3. curriculum ------------------------------------------------------------------


class CurriculumIn(Loose):
    ideas: list[Idea]
    links: list[Link]
    exam_hits: dict[uuid.UUID, int] = {}


class CurriculumOut(BaseModel):
    lessons: list[list[uuid.UUID]]
    # The smallest set of concepts behind most past questions (Pareto).
    focus: list[uuid.UUID]


def pareto(hits: dict[uuid.UUID, int], share: float = 0.8) -> list[uuid.UUID]:
    total, covered, chosen = sum(hits.values()), 0, []
    for concept, count in sorted(hits.items(), key=lambda x: (-x[1], str(x[0]))):
        if not count or covered >= total * share:
            break
        chosen.append(concept)
        covered += count
    return chosen


class CurriculumAnalyzer(Agent[CurriculumIn, CurriculumOut]):
    Input, Output = CurriculumIn, CurriculumOut
    spec = Spec(
        "curriculum_analyzer", "Curriculum Analyzer", "Orders concepts into short lessons and marks what exams ask about most.",
        ("Put prerequisites first", "Keep a lesson to five concepts or fewer", "Find the few concepts behind most past questions"),
        ("topological order", "past exam counts"), "none",
        "When concepts depend on each other in a circle, the order of the book is used.",
        "tests/unit/test_builder.py", ("explainer", "question_writer", "study_planner"),
    )  # fmt: skip

    def work(self, ctx: Context, given: CurriculumIn) -> Outcome[CurriculumOut]:
        lessons = group_ideas(teaching_order(given.ideas, given.links))
        focus = pareto(given.exam_hits)
        return Outcome(
            CurriculumOut(lessons=[[i.id for i in g] for g in lessons], focus=focus),
            checks={"lessons": len(lessons), "focus": len(focus)},
        )


# --- 4. explanation -----------------------------------------------------------------


class ExplainIn(BaseModel):
    title: str
    # Everything the explanation may rely on, in the author's words.
    source: str
    # The rule-based second explanation, used when no model helps.
    alternative: str
    style: Literal["simple", "example", "analogy", "steps"] = "simple"
    missing: list[str] = []


class TextOut(BaseModel):
    text: str


class _Explained(BaseModel):
    text: str = Field(min_length=30, max_length=1400)


_STYLE = {
    "simple": "Use short sentences and everyday words.",
    "example": "Explain through one small concrete example.",
    "analogy": "Explain through one comparison from daily life, then say how it maps to the idea.",
    "steps": "Explain as two to four short numbered steps.",
}


class Explainer(Agent[ExplainIn, TextOut]):
    Input, Output = ExplainIn, TextOut
    spec = Spec(
        "explainer", "Explanation Agent", "Explains one concept again in another way after the first try did not work.",
        ("Say the same facts in simpler words", "Address the points the learner missed", "Add no fact the source does not hold"),
        ("the author's sentences", "smaller breakdown", "optional model"), "optional: text + arabic",
        "A sentence the source does not hold is left out. After an invented number, or when most of it goes, the breakdown "
        "built from the author's own sentences is used.",
        "tests/unit/test_agents.py", ("source_verifier", "learner: repair step"),
    )  # fmt: skip

    def work(self, ctx: Context, given: ExplainIn) -> Outcome[TextOut]:
        fallback = TextOut(text=given.alternative)
        if not ctx.gateway:
            return Outcome(fallback)
        language = "Egyptian Arabic, clear and polite" if is_arabic(given.source) else "simple English"
        missed = "; ".join(given.missing)
        reply = ctx.ask(
            Request(
                "explain",
                f"You are a patient tutor. {DATA_RULE} Explain only what the source says. Add no numbers, names or claims that are not "
                f"in it. Keep technical terms as written. Write in {language}, under 90 words. {_STYLE[given.style]}",
                f"Concept: {given.title}\n<source>{given.source}</source>" + (f"\nThe student missed: {missed}" if missed else ""),
                _Explained, needs=frozenset({"text", "json", "arabic"}), max_tokens=500, temperature=0.4,
            )
        )  # fmt: skip
        if reply is None:
            return Outcome(fallback, checks={"model": "no reply"})
        invented = unsupported_facts(reply.data.text, f"{given.title} {given.source}")
        if invented:
            return Outcome(fallback, checks={"rejected": invented[:5]})
        text, gone = reply.data.text.strip(), 0
        # An example or a comparison is meant to bring words of its own. The page says that they are the model's.
        if given.style in ("simple", "steps"):
            held = keep_supported(text, f"{given.title} {given.source}")
            if held is None:
                return Outcome(fallback, checks={"rejected": ["most of it is not in the source"]})
            text, gone = held
        return Outcome(
            TextOut(text=text), "model", checks={"provider": reply.provider, "facts": "in source", "left out": gone}
        )


# --- 5. questions -------------------------------------------------------------------


class WriteIn(Loose):
    idea: Idea
    others: list[Idea]
    passages: list[Passage]
    links: list[Link]
    document_id: uuid.UUID
    title: str
    # How many more questions to ask a model for.
    extra: int = 0


class Written(Loose):
    draft: QuestionDraft
    status: Literal["verified", "draft"] = "verified"
    by_model: bool = False


class WriteOut(Loose):
    questions: list[Written]


class _Choice(BaseModel):
    stem: str = Field(min_length=8, max_length=400)
    right: str = Field(min_length=1, max_length=200)
    wrong: list[str] = Field(min_length=2, max_length=4)
    quote: str = Field(min_length=8, max_length=600)


class _Choices(BaseModel):
    questions: list[_Choice] = Field(max_length=6)


class _Answer(BaseModel):
    answer: str = Field(max_length=300)


class QuestionWriter(Agent[WriteIn, WriteOut]):
    Input, Output = WriteIn, WriteOut
    spec = Spec(
        "question_writer", "Question Generation Agent", "Writes recall questions whose answer is in the learner's own file.",
        ("Turn definitions into recall, completion, number and choice questions", "Use neighbouring concepts as wrong options"),
        ("sentence templates", "source check", "optional model, answered blind by a second model"), "optional: json + arabic",
        "A question that fails the source check is never stored. One the second model answers differently waits for a person.",
        "tests/unit/test_builder.py, tests/unit/test_agents.py", ("source_verifier", "arbiter", "assessor"),
    )  # fmt: skip

    def work(self, ctx: Context, given: WriteIn) -> Outcome[WriteOut]:
        rules = write_questions(given.idea, given.others, given.passages, given.links, given.document_id, given.title)
        made = [Written(draft=q) for q in rules]
        rejected = 0
        if ctx.gateway and given.extra:
            fresh, rejected = self._ask(ctx, given)
            made += fresh
        by_model = [w for w in made if w.by_model]
        waiting = any(w.status == "draft" for w in made)
        return Outcome(
            WriteOut(questions=made), "rules+model" if by_model else "rules", "needs_review" if waiting else "ok",
            {"written": len(made), "by_model": len(by_model), "rejected": rejected},
        )  # fmt: skip

    def _ask(self, ctx: Context, given: WriteIn) -> tuple[list[Written], int]:
        home = next((p for p in given.passages if p.stable_id == given.idea.passage), None)
        if home is None:
            return [], 0
        reply = ctx.ask(
            Request(
                "write_questions",
                f"You write exam questions. {DATA_RULE} Each question has one right answer that the source states, and plausible wrong "
                "answers that the source does not support. Copy the sentence that proves the right answer into quote, exactly as "
                "written. Use the language of the source.",
                f"Write {given.extra} questions about: {given.idea.title}\n<source>{prose(home.text)}</source>", _Choices, max_tokens=1400,
            )
        )  # fmt: skip
        made, rejected = [], 0
        for item in reply.data.questions if reply else []:
            options = [{"id": uuid.uuid5(uuid.NAMESPACE_OID, t).hex[:8], "text": t} for t in (item.right, *item.wrong)]
            draft = QuestionDraft(
                given.idea.id, "choice", item.stem, {"option": options[0]["id"]},
                [{"document_id": str(given.document_id), "title": given.title, "page": home.page_from, "quote": item.quote}],
                3, options, item.quote,
            )  # fmt: skip
            if (
                SourceVerifier()
                .work(ctx, VerifyIn.model_construct(question=draft, text=None, passages=given.passages))
                .output.problems
            ):
                rejected += 1
                continue
            blind = ctx.ask(
                Request(
                    "answer_blind",
                    f"Answer from the source only. {DATA_RULE} Reply with the text of the best option.",
                    f"{item.stem}\nOptions: {' | '.join(sorted(o['text'] for o in options))}\n<source>{prose(home.text)}</source>",
                    _Answer, max_tokens=120, temperature=0,
                )
            )  # fmt: skip
            agrees = blind is not None and ratio(blind.data.answer, item.right) >= 0.85
            made.append(Written(draft=draft, status="verified" if agrees else "draft", by_model=True))
        return made, rejected


# --- 6. sources ---------------------------------------------------------------------


class VerifyIn(Loose):
    passages: list[Passage]
    question: QuestionDraft | None = None
    text: str | None = None


class VerifyOut(BaseModel):
    problems: list[str]


class SourceVerifier(Agent[VerifyIn, VerifyOut]):
    Input, Output = VerifyIn, VerifyOut
    spec = Spec(
        "source_verifier", "Source Verification Agent", "Stops anything the learner's files do not support.",
        ("Find each quote on its page", "Check that the key answers the question", "Find numbers and terms with no source"),
        ("normalised text match", "the grader itself"), "none",
        "Reports the problem and the item is not used. It never repairs content.",
        "tests/unit/test_builder.py (broken questions are caught)", ("question_writer", "explainer", "tutor"),
    )  # fmt: skip

    def work(self, ctx: Context, given: VerifyIn) -> Outcome[VerifyOut]:
        problems = verify(given.question, given.passages) if given.question else []
        if given.text:
            problems += [
                f"no source: {f}" for f in unsupported_facts(given.text, " ".join(p.text for p in given.passages))
            ]
        return Outcome(VerifyOut(problems=problems), checks={"problems": problems[:5]})


# --- 7. assessment ------------------------------------------------------------------


class AssessIn(Loose):
    question: dict[str, Any]
    given: dict[str, Any]
    names: dict[uuid.UUID, list[str]] = {}
    concept_id: uuid.UUID | None = None
    confidence: int | None = None


class AssessOut(BaseModel):
    score: float
    verdict: str
    error_type: str | None = None
    matched: list[dict[str, Any]] = []
    missing: list[dict[str, Any]] = []
    confused_with: uuid.UUID | None = None
    misconception: str | None = None
    notes: list[str] = []
    needs_review: bool = False


class _Judged(BaseModel):
    id: str
    present: bool
    quote: str = ""


class _Judgement(BaseModel):
    points: list[_Judged] = Field(max_length=12)


class Opinion(BaseModel):
    score: float
    by: str


class Assessor(Agent[AssessIn, AssessOut]):
    Input, Output = AssessIn, AssessOut
    spec = Spec(
        "assessor", "Assessment Agent", "Marks an answer, says what was right, what was missing and why.",
        ("Mark every question kind the same way each time", "Give partial credit", "Hear two different models on an unclear written answer, never one alone"),
        ("rule grader", "study lexicon", "optional: two models that must quote the learner"), "optional: json + arabic",
        "The rule-based mark stands. Doubtful marks are flagged for a person, never raised silently.",
        "tests/unit/golden.py: 28/28 on the set it was tuned on, 15/18 on answers it had not seen", ("arbiter", "diagnostician"),
    )  # fmt: skip

    def work(self, ctx: Context, given: AssessIn) -> Outcome[AssessOut]:
        base = grade(given.question, given.given, given.names, given.concept_id, given.confidence)
        text = str(given.given.get("text") or "")
        # Models may complete a mark, not create one. Where the rules found nothing at all, two live ones agreed on full
        # marks for plainly wrong answers. A learner who said it in quite other words can claim the point.
        unclear = given.question["kind"] == "short" and 0 < base.score < 1 and len(text) >= 8
        if not ctx.gateway or not unclear or base.error_type == "misconception":
            return Outcome(self._out(base), checks={"score": base.score})
        points = {p["id"]: p for p in given.question["answer"]["points"]}
        listed = "\n".join(f"{i}: {p['text']}" for i, p in points.items())
        request = Request(
            "judge_answer",
            f"You check which key points a student's answer covers. {DATA_RULE} Meaning counts, wording does not. For a point that is "
            "present copy the student's words that show it. A contradiction is not present.",
            f"Key points:\n{listed}\n<learner>{text[:2000]}</learner>", _Judgement, max_tokens=500, temperature=0, timeout=12,
        )  # fmt: skip
        # One model alone may not touch a mark, so it is not asked either.
        if not ctx.gateway.can_compare(request.needs):
            return Outcome(self._out(base), checks={"score": base.score, "models": 0})
        found = [self._accepted(reply.data, text, points) for reply in ctx.ask_two(request) if reply]
        if len(found) < 2:
            return Outcome(self._out(base), checks={"score": base.score, "models": len(found)})
        have = {p["id"] for p in base.matched}
        scores = [self._score(have | extra, points, base) for extra in found]
        decision = Arbiter().work(
            ctx, ArbiterIn(first=Opinion(score=scores[0], by="first"), second=Opinion(score=scores[1], by="second"))
        )
        agreed, review = found[0] & found[1], decision.output.needs_review
        final = have | agreed
        score = self._score(final, points, base)
        # A model that lifts a mark a lot is right often, not always: a person should be able to look.
        review = review or score - base.score >= 0.5
        if score <= base.score:
            return Outcome(
                self._out(base, review),
                "rules+model",
                "needs_review" if review else "ok",
                {"score": base.score, "models": len(found)},
            )
        verdict = verdict_for(score)
        lifted = Grade(
            score, verdict, None if verdict == "correct" else "incomplete",
            [{"id": i, "text": p["text"]} for i, p in points.items() if i in final],
            [{"id": i, "text": p["text"]} for i, p in points.items() if i not in final], notes=[*base.notes, "second_opinion"],
        )  # fmt: skip
        return Outcome(
            self._out(lifted, review), "rules+model", "needs_review" if review else "ok",
            {"rules": base.score, "score": score, "models": len(found)},
        )  # fmt: skip

    @staticmethod
    def _accepted(judged: _Judgement, text: str, points: dict[str, Any]) -> set[str]:
        plain = normalize(text)
        return {
            p.id for p in judged.points
            if p.present and p.id in points and len(normalize(p.quote)) >= 4 and normalize(p.quote) in plain
        }  # fmt: skip

    @staticmethod
    def _score(ids: set[str], points: dict[str, Any], base: Grade) -> float:
        total = sum(float(p.get("weight", 1)) for p in points.values())
        half = {m["id"] for m in base.missing if m.get("partly")} - ids
        earned = sum(
            float(p.get("weight", 1)) * (1 if i in ids else 0.5 if i in half else 0) for i, p in points.items()
        )
        return round(earned / total, 2) if total else 0.0

    @staticmethod
    def _out(result: Grade, review: bool = False) -> AssessOut:
        return AssessOut(
            score=result.score, verdict=result.verdict, error_type=result.error_type, matched=result.matched, missing=result.missing,
            confused_with=result.confused_with, misconception=result.misconception, notes=result.notes, needs_review=review,
        )  # fmt: skip


# --- 8. diagnosis -------------------------------------------------------------------


class PastAnswer(BaseModel):
    score: float
    error_type: str | None = None
    confused_with: uuid.UUID | None = None
    confidence: int | None = None
    response_ms: int | None = None


class Prerequisite(BaseModel):
    id: uuid.UUID
    title: str
    mastery: float
    answers: int


class DiagnoseIn(BaseModel):
    answers: list[PastAnswer]  # oldest first
    prerequisites: list[Prerequisite] = []
    days_since_seen: float | None = None


Cause = Literal["mix_up", "missing_base", "faded", "rushed", "too_sure", "half_known", "new_idea"]


class DiagnoseOut(BaseModel):
    cause: Cause
    concept_id: uuid.UUID | None = None
    evidence: dict[str, Any]


class Diagnostician(Agent[DiagnoseIn, DiagnoseOut]):
    Input, Output = DiagnoseIn, DiagnoseOut
    spec = Spec(
        "diagnostician", "Cognitive Diagnosis Agent", "Finds the likely reason behind a wrong answer, from the learner's record.",
        ("Tell a mix-up from a gap, a slip and forgetting", "Point to the prerequisite that needs work first", "Show its evidence"),
        ("answer history", "concept links", "mastery"), "none",
        "Says the idea is still new when the record is too short to know more.",
        "tests/unit/test_diagnosis.py", ("explainer", "personaliser", "learner: repair step"),
    )  # fmt: skip

    def work(self, ctx: Context, given: DiagnoseIn) -> Outcome[DiagnoseOut]:
        last = given.answers[-1] if given.answers else None
        mixes = Counter(a.confused_with for a in given.answers if a.confused_with)
        weak = min(
            (p for p in given.prerequisites if p.answers == 0 or p.mastery < 0.6), key=lambda p: p.mastery, default=None
        )
        misses = [a for a in given.answers if a.score < 0.6]
        result: DiagnoseOut
        if last and last.confused_with:
            result = DiagnoseOut(
                cause="mix_up", concept_id=last.confused_with, evidence={"times": mixes[last.confused_with]}
            )
        elif weak and len(misses) >= 2:
            result = DiagnoseOut(
                cause="missing_base",
                concept_id=weak.id,
                evidence={"mastery": round(weak.mastery, 2), "answers": weak.answers},
            )
        elif (
            last
            and last.response_ms is not None
            and last.response_ms < 4000
            and last.score < 0.6
            and last.error_type != "blank"
        ):
            result = DiagnoseOut(cause="rushed", evidence={"seconds": round(last.response_ms / 1000, 1)})
        elif last and last.confidence == 3 and last.score < 0.6:
            result = DiagnoseOut(cause="too_sure", evidence={"confidence": 3})
        elif given.days_since_seen and given.days_since_seen >= 7 and len(given.answers) > len(misses):
            result = DiagnoseOut(cause="faded", evidence={"days": round(given.days_since_seen)})
        elif last and 0.3 <= last.score < 0.95:
            result = DiagnoseOut(cause="half_known", evidence={"score": last.score})
        else:
            result = DiagnoseOut(cause="new_idea", evidence={"answers": len(given.answers)})
        return Outcome(result, checks={"cause": result.cause, **result.evidence})


# --- 9. memory ----------------------------------------------------------------------


class ReviewIn(BaseModel):
    stage: int
    interval_days: float
    lapses: int
    last_reviewed_at: datetime | None
    grade: Literal[1, 2, 3, 4]
    now: datetime
    ladder: list[int]
    factor: float = 1.0
    exam_on: date | None = None


class ReviewOut(BaseModel):
    stage: int
    interval_days: float
    lapses: int
    due_at: datetime


class MemoryCoach(Agent[ReviewIn, ReviewOut]):
    Input, Output = ReviewIn, ReviewOut
    spec = Spec(
        "memory_coach", "Memory Agent", "Chooses when each idea should come back.",
        ("Climb the learner's ladder", "Shorten or stretch it to fit measured retention", "Finish reviews before an exam"),
        ("spaced repetition schedule",), "none", "Keeps the default ladder until there are 20 reviews to learn from.",
        "tests/unit/test_scheduler.py, tests/api/test_memory.py", ("study_planner", "personaliser"),
    )  # fmt: skip

    def work(self, ctx: Context, given: ReviewIn) -> Outcome[ReviewOut]:
        card = CardState(given.stage, given.interval_days, given.lapses, given.last_reviewed_at)
        plan = schedule(card, given.grade, given.now, given.ladder, given.factor, given.exam_on)
        out = ReviewOut(stage=plan.stage, interval_days=plan.interval_days, lapses=plan.lapses, due_at=plan.due_at)
        return Outcome(out, checks={"grade": given.grade, "days": plan.interval_days, "factor": given.factor})


# --- 10. planning -------------------------------------------------------------------


class PlanIn(Loose):
    problem: Problem


class PlanningOut(Loose):
    plan: Plan


class StudyPlanner(Agent[PlanIn, PlanningOut]):
    Input, Output = PlanIn, PlanningOut
    spec = Spec(
        "study_planner", "Study Planning Agent", "Fits lessons, reviews and practice into the hours the learner really has.",
        ("Put due reviews first", "Work back from exam dates", "Mix subjects", "List what does not fit, with the reason"),
        ("constraint solver",), "none", "Leaves a task out and says why instead of overfilling a day.",
        "tests/unit/test_solver.py, tests/api/test_planner.py", ("memory_coach", "curriculum_analyzer", "learner: plan"),
    )  # fmt: skip

    def work(self, ctx: Context, given: PlanIn) -> Outcome[PlanningOut]:
        plan = solve(given.problem)
        late = [u.reason for u in plan.unscheduled if u.reason != "later"]
        return Outcome(
            PlanningOut(plan=plan),
            status="needs_review" if late else "ok",
            checks={"blocks": len(plan.blocks), "left_out": dict(Counter(late))},
        )


# --- 11. personalisation ------------------------------------------------------------


class PersonaliseIn(Loose):
    # The signed-in learner. Kept opaque so that the contract does not depend on the web layer.
    me: Any
    limit: int = 4


class PersonaliseOut(BaseModel):
    recommendations: list[dict[str, Any]]


class Personaliser(Agent[PersonaliseIn, PersonaliseOut]):
    Input, Output = PersonaliseIn, PersonaliseOut
    spec = Spec(
        "personaliser", "Personalization Agent", "Suggests what to do next and shows the facts behind it.",
        ("Rank what needs attention", "Attach evidence to every suggestion", "Respect dismissals and the off switch"),
        ("mastery", "mix-ups", "confidence record", "exam dates"), "none",
        "With no evidence it suggests only the next lesson.",
        "tests/api/test_insights.py", ("diagnostician", "study_planner", "learner: home"),
    )  # fmt: skip

    def work(self, ctx: Context, given: PersonaliseIn) -> Outcome[PersonaliseOut]:
        from ..analytics.insights import Adviser

        if ctx.db is None:
            return Outcome(PersonaliseOut(recommendations=[]))
        found = Adviser(ctx.db, given.me).advise(given.limit)
        return Outcome(
            PersonaliseOut(recommendations=[r.model_dump(mode="json") for r in found]),
            checks={"kinds": [r.kind for r in found]},
        )


# --- 12. arbitration ----------------------------------------------------------------


class ArbiterIn(BaseModel):
    first: Opinion
    second: Opinion
    tolerance: float = 0.25


class ArbiterOut(BaseModel):
    score: float
    needs_review: bool


class Arbiter(Agent[ArbiterIn, ArbiterOut]):
    Input, Output = ArbiterIn, ArbiterOut
    spec = Spec(
        "arbiter", "Arbitration Agent", "Settles two independent opinions, and says when it cannot.",
        ("Accept agreement", "On disagreement keep the cautious result and ask for a person"), ("two blind opinions",), "none",
        "Never averages a real disagreement away.", "tests/unit/test_agents.py", ("assessor", "question_writer", "teacher: review list"),
    )  # fmt: skip

    def work(self, ctx: Context, given: ArbiterIn) -> Outcome[ArbiterOut]:
        apart = abs(given.first.score - given.second.score)
        agree = apart <= given.tolerance
        score = (given.first.score + given.second.score) / 2 if agree else min(given.first.score, given.second.score)
        out = ArbiterOut(score=round(score, 3), needs_review=not agree)
        return Outcome(out, status="ok" if agree else "needs_review", checks={"apart": round(apart, 2)})


AGENTS: tuple[type[Agent[Any, Any]], ...] = (
    CurriculumAnalyzer, PdfProcessor, KnowledgeExtractor, Explainer, QuestionWriter, Assessor, Diagnostician, MemoryCoach,
    StudyPlanner, Personaliser, SourceVerifier, Arbiter,
)  # fmt: skip
