"""Measures meaning-based search with the free local model (about 130 MB, downloaded once).

Runs only with ASCEND_TEST_SEMANTIC=1. The numbers are printed, and the floor for
each kind of query is what was measured, so a regression is noticed.
"""

import os
from collections import defaultdict

import pytest

pytestmark = pytest.mark.skipif(os.environ.get("ASCEND_TEST_SEMANTIC") != "1", reason="needs the local model")

PASSAGES = {
    "stp": "بروتوكول شجرة الامتداد هو بروتوكول يمنع الحلقات في الشبكة التي فيها أكثر من مسار بين السويتشات.",
    "vlan": "الشبكة الافتراضية هي تقسيم منطقي للشبكة المحلية إلى مجموعات بث منفصلة.",
    "cpu": "المعالج هو الجزء الذي ينفذ التعليمات داخل الحاسب، ويمر بمراحل الجلب وفك الشفرة والتنفيذ.",
    "report": "التقرير الفني وثيقة تعرض نتائج عمل محدد، وتبدأ بملخص ثم مقدمة ثم النتائج والتوصيات.",
    "join": "أمر JOIN يجمع صفوفًا من جدولين اعتمادًا على عمود مشترك بينهما.",
    "boot": "عند تشغيل الجهاز يفحص البرنامج الثابت العتاد، ثم يحمّل نظام التشغيل ويندوز إلى الذاكرة.",
    "event": "الحدث في فيجوال بيسك هو تصرف من المستخدم مثل الضغط على زر، ويستجيب له إجراء مكتوب في البرنامج.",
}
QUERIES = {
    "msa": {
        "كيف نمنع دوران البيانات بلا نهاية بين السويتشات": "stp",
        "فصل أقسام الشركة على نفس الشبكة": "vlan",
        "ما القطعة المسؤولة عن تنفيذ الأوامر": "cpu",
        "كيف أعرض نتائج المشروع في مستند": "report",
        "استخراج بيانات من جدولين معًا": "join",
        "ماذا يحدث عندما أضغط زر تشغيل الجهاز": "boot",
    },
    "english": {
        "splitting one LAN into separate broadcast domains": "vlan",
        "how do I structure an engineering document": "report",
        "combine rows from two tables": "join",
        "which part runs the instructions": "cpu",
        "prevent loops between switches": "stp",
        "code that runs when a button is clicked": "event",
    },
    "egyptian": {
        "ازاي امنع الداتا تلف في دايرة بين الاجهزة": "stp",
        "عايز اقسم الشبكة لحتت منفصلة": "vlan",
        "ايه اللي بيشغل الاوامر جوه الكمبيوتر": "cpu",
        "ازاي اكتب ورقة فيها نتيجة الشغل": "report",
        "عايز اجيب بيانات من جدولين مع بعض": "join",
        "ايه اللي بيحصل لما ادوس على زرار البرنامج": "event",
    },
}
FLOOR = {"msa": 1.0, "english": 0.8, "egyptian": 0.65}


def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    return float(dot / (sum(x * x for x in a) ** 0.5 * sum(y * y for y in b) ** 0.5))


def test_meaning_is_found_without_shared_words(capsys):
    from ascend.library.embed import embed_query, embed_texts

    vectors = dict(zip(PASSAGES, embed_texts(list(PASSAGES.values())), strict=True))
    right, missed = defaultdict(int), []
    for group, queries in QUERIES.items():
        for query, expected in queries.items():
            target = embed_query(query)
            assert target is not None and len(target) == 384
            best = max(vectors, key=lambda k: cosine(vectors[k], target))
            right[group] += best == expected
            if best != expected:
                missed.append(f"{group}: {query} -> {best}, expected {expected}")
    share = {g: right[g] / len(QUERIES[g]) for g in QUERIES}
    with capsys.disabled():
        print("\nfirst hit is right:", {g: round(v, 2) for g, v in share.items()}, *missed, sep="\n  ")
    assert all(share[g] >= FLOOR[g] for g in FLOOR), missed
