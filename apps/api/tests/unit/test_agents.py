"""Educational agents: each does real work without a model, and a model is never taken at its word."""

import uuid
from types import SimpleNamespace

import pytest

from ascend.agents.base import Context, Spec
from ascend.agents.roster import (
    AGENTS,
    Arbiter,
    Assessor,
    Explainer,
    KnowledgeExtractor,
    Opinion,
    QuestionWriter,
    unsupported_facts,
)
from ascend.ai.gateway import Result
from ascend.assessment.writer import Idea

SOURCE = "جدول MAC هو جدول داخل السويتش يربط كل عنوان MAC بالمنفذ الذي ظهر عليه. تبقى السجلات في الجدول لمدة 300 ثانية."


class Passage:
    stable_id, page_from, page_to, heading, ordinal, text = "p1", 2, 2, "", 0, SOURCE


class Script:
    """A gateway whose models answer what the test says, in order."""

    available = True

    def __init__(self, *replies):
        self.replies, self.asked = list(replies), []

    def complete(self, request, record=None, skip=frozenset()):
        self.asked.append(request)
        if not self.replies:
            return None
        reply = self.replies.pop(0)
        return Result(request.schema.model_validate(reply), "test", f"m{len(self.asked)}", 1, 1, 1) if reply else None

    def second_opinion(self, request, record=None):
        return self.complete(request), self.complete(request)

    def can_compare(self, needs):
        return True


def ctx(*replies):
    return Context(gateway=Script(*replies) if replies else None)


def idea(title="جدول MAC"):
    return Idea(uuid.uuid4(), title, (), SOURCE.split(". ")[0] + ".", 2, "p1", 0.8, 0)


SHORT = {
    "kind": "short", "options": [],
    "answer": {"points": [{"id": "1", "text": "يربط العنوان بالمنفذ", "weight": 1}, {"id": "2", "text": "يحذف السجل القديم بعد مدة", "weight": 1}]},
}  # fmt: skip


def test_the_twelve_agents_are_fully_described():
    assert len(AGENTS) == 12
    for agent in AGENTS:
        spec = agent.spec
        assert isinstance(spec, Spec)
        for name in ("name", "title", "mission", "tools", "model", "on_failure", "measured_by", "talks_to"):
            assert getattr(spec, name), (spec.name, name)
        assert agent.Input.model_json_schema() and agent.Output.model_json_schema()


def test_facts_that_are_not_in_the_source_are_found():
    assert unsupported_facts("تبقى 300 ثانية في جدول MAC", SOURCE) == []
    assert unsupported_facts("تبقى 500 ثانية حسب Cisco", SOURCE) == ["500", "Cisco"]


def explain(context):
    return Explainer().run(
        context, Explainer.Input(title="جدول MAC", source=SOURCE, alternative="شرح أبسط من الملف", style="simple")
    )


def test_without_a_model_the_explanation_is_the_authors():
    outcome = explain(ctx())
    assert (outcome.method, outcome.output.text) == ("rules", "شرح أبسط من الملف")


def test_a_model_explanation_is_used_when_the_source_supports_it():
    text = "تخيل دفتر جوه السويتش مكتوب فيه كل عنوان MAC واقف على أنهي منفذ."
    outcome = explain(ctx({"text": text}))
    assert (outcome.method, outcome.output.text, outcome.status) == ("model", text, "ok")


def test_a_model_explanation_with_an_invented_number_is_dropped():
    outcome = explain(ctx({"text": "الجدول يحفظ 8192 عنوان MAC لكل منفذ في السويتش."}))
    assert outcome.method == "rules" and outcome.checks["rejected"] == ["8192"]


# What a small model really wrote on 2026-12-23, and the source it was given.
SWITCH = (
    "السويتش جهاز يربط أجهزة الشبكة المحلية ويرسل كل إطار إلى المنفذ المطلوب فقط. لما يوصله إطار، بيقرأ عنوان الوجهة ويبعته للمنفذ "
    "المطلوب بس. بيشتغل في الطبقة الثانية من نموذج OSI، يعني بيتعامل مع عناوين MAC مش عناوين IP."
)
TRUE = (
    "السويتش هو جهاز يربط أجهزة الشبكة المحلية ويرسل كل إطار إلى المنفذ المطلوب فقط. يقرأ السويتش عنوان الوجهة في الإطار ويبعته للمنفذ "
    "المناسب."
)
ADDED = "يساعد السويتش في تحسين سرعة الشبكة وتجنب التداخل بين الأجهزة."


def reworded(reply, style="simple"):
    given = Explainer.Input(title="السويتش", source=SWITCH, alternative="بالقواعد", style=style)
    return Explainer().run(ctx({"text": reply}), given)


def test_a_sentence_the_source_does_not_hold_is_left_out():
    outcome = reworded(f"{TRUE} {ADDED}")
    assert (outcome.method, outcome.output.text) == ("model", TRUE)
    assert outcome.checks["left out"] == 1


def test_a_reply_that_is_mostly_unsupported_is_not_used():
    outcome = reworded(f"{ADDED} أمل أن يفهم هذا السؤال. السويتش يربط الأجهزة في الشبكة المحلية.")
    assert (outcome.method, outcome.output.text) == ("rules", "بالقواعد")


def test_numbered_steps_are_not_taken_for_invented_numbers():
    steps = "1. السويتش يستقبل الإطار.\n2. يقرأ عنوان الوجهة في الإطار.\n3. يرسل الإطار إلى المنفذ المطلوب فقط."
    assert reworded(steps, "steps").output.text == steps
    assert reworded(steps.replace("المنفذ المطلوب", "7 منافذ"), "steps").checks["rejected"] == ["7"]


def test_the_plural_of_a_term_is_the_same_term():
    assert unsupported_facts("بين VLANs مختلفة", "الشبكة الافتراضية VLAN") == []
    assert unsupported_facts("عبر HTTPS", "بروتوكول HTTP") == ["HTTPS"]


def test_an_example_may_bring_its_own_words_but_no_numbers():
    example = "زي موظف استقبال في عمارة: بيقرأ اسم الساكن على الجواب ويوصّله لباب واحد."
    assert reworded(example, "analogy").output.text == example
    assert reworded(example.replace("لباب واحد", "للدور 12"), "analogy").method == "rules"


def mark(context, text):
    return Assessor().run(context, Assessor.Input(question=SHORT, given={"text": text})).output


def test_rules_mark_alone_when_no_model_is_set():
    assert mark(ctx(), "يربط العنوان بالمنفذ").score == 0.5


def finds(quote, *points):
    return {"points": [{"id": i, "present": True, "quote": quote} for i in points]}


def test_models_give_nothing_to_an_answer_in_which_the_rules_found_nothing():
    """Two live ones agreed on full marks for wrong answers like this, and quoted all of it as their proof."""
    wrong = "قائمة بأسماء المستخدمين وكلمات المرور"
    sure = finds(wrong, "1", "2")
    both = ctx(sure, sure)
    assert (mark(both, wrong).score, both.gateway.asked) == (0, [])


def test_one_model_alone_never_touches_a_mark():
    text, more = "يربط العنوان بالمنفذ وكمان بينضف نفسه لو محدش كلمه", finds("بينضف نفسه لو محدش كلمه", "2")
    assert mark(ctx(more, None), text).score == 0.5
    alone = ctx(more)
    alone.gateway.can_compare = lambda needs: False
    # The learner is not kept waiting for an opinion that cannot count.
    assert (mark(alone, text).score, alone.gateway.asked) == (0.5, [])


def test_a_model_can_find_a_point_said_in_other_words_if_it_quotes_the_learner():
    text = "يربط العنوان بالمنفذ وكمان بينضف نفسه لو محدش كلمه"
    both = {
        "points": [
            {"id": "1", "present": True, "quote": "يربط العنوان بالمنفذ"},
            {"id": "2", "present": True, "quote": "بينضف نفسه لو محدش كلمه"},
        ]
    }
    result = mark(ctx(both, both), text)
    assert result.score == 1 and result.needs_review is True


def test_a_quote_the_learner_never_wrote_earns_nothing():
    made_up = {"points": [{"id": "2", "present": True, "quote": "يحذف السجل بعد مدة"}]}
    assert mark(ctx(made_up, made_up), "يربط العنوان بالمنفذ").score == 0.5


def test_two_models_that_disagree_leave_the_lower_mark_and_ask_for_review():
    text = "يربط العنوان بالمنفذ وبينضف نفسه"
    yes = {"points": [{"id": "2", "present": True, "quote": "وبينضف نفسه"}]}
    no = {"points": [{"id": "2", "present": False, "quote": ""}]}
    result = mark(ctx(yes, no), text)
    assert result.score == 0.5 and result.needs_review is True


def test_the_arbiter_prefers_agreement_and_caution():
    agree = (
        Arbiter().run(ctx(), Arbiter.Input(first=Opinion(score=0.8, by="a"), second=Opinion(score=0.9, by="b"))).output
    )
    clash = (
        Arbiter().run(ctx(), Arbiter.Input(first=Opinion(score=1, by="a"), second=Opinion(score=0.2, by="b"))).output
    )
    assert agree.needs_review is False and agree.score == pytest.approx(0.85)
    assert clash.needs_review is True and clash.score == 0.2


def test_new_concepts_from_a_model_need_a_real_quote():
    text = "السرعة القصوى للكابل مهمة. الكابل المجدول يقلل التداخل بين الأسلاك لأنه يلفها حول بعضها."
    passage = SimpleNamespace(stable_id="p9", page_from=5, page_to=5, heading="", ordinal=0, text=text)
    found = {"concepts": [
        {"title": "الكابل المجدول", "quote": "الكابل المجدول يقلل التداخل بين الأسلاك لأنه يلفها حول بعضها."},
        {"title": "الألياف الضوئية", "quote": "الألياف الضوئية تنقل الضوء لمسافات بعيدة."},
    ]}  # fmt: skip
    outcome = KnowledgeExtractor().run(ctx(found), KnowledgeExtractor.Input.model_construct(passages=[passage]))
    assert [c.title for c in outcome.output.concepts] == ["الكابل المجدول"]
    assert outcome.output.concepts[0].page == 5


def test_generated_questions_are_answered_by_a_second_model_before_use():
    question = {
        "stem": "كم ثانية تبقى السجلات في جدول MAC؟", "right": "300", "wrong": ["60", "900", "30"],
        "quote": "تبقى السجلات في الجدول لمدة 300 ثانية.",
    }  # fmt: skip
    request = QuestionWriter.Input.model_construct(
        idea=idea(), others=[], passages=[Passage], links=[], document_id=uuid.uuid4(), title="دليل", extra=1
    )
    agreed = QuestionWriter().run(ctx({"questions": [question]}, {"answer": "300"}), request)
    doubted = QuestionWriter().run(ctx({"questions": [question]}, {"answer": "900"}), request)
    invented = QuestionWriter().run(
        ctx({"questions": [{**question, "quote": "جملة ليست في الملف أبدًا."}]}, {"answer": "300"}), request
    )
    by_model = lambda o: [q.status for q in o.output.questions if q.by_model]  # noqa: E731
    assert by_model(agreed) == ["verified"] and by_model(doubted) == ["draft"] and by_model(invented) == []
