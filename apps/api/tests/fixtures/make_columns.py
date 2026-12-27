"""Builds columns.pdf: ten Arabic pages in two columns, from text written for the tests. No learner's file is used.

The lines are put in the file by their height on the page, the left column first, because that is the order that used
to mix the two columns. Run with: uv run --with pymupdf tests/fixtures/make_columns.py  (needs LibreOffice)
"""

import re
import subprocess
import tempfile
from pathlib import Path

import pymupdf

CONCEPTS = [
    ("السويتش", "هو جهاز يربط أجهزة الشبكة المحلية ويبعت كل إطار للمنفذ المطلوب فقط"),
    ("الراوتر", "هو جهاز ينقل الحزم بين شبكات مختلفة ويختار لكل حزمة أقصر طريق"),
    ("الكابل النحاسي", "هو سلك يوصل الجهاز بالسويتش وأقصى طول له مية متر"),
    ("المنفذ", "هو فتحة في السويتش يدخل فيها كابل واحد ولها رقم خاص بها"),
    ("الوسم", "هو رقم صغير يتحط على الإطار حتى يعرف الطرف التاني مجموعته"),
    ("البث", "هو رسالة واحدة توصل لكل جهاز في نفس المجموعة"),
    ("تكلفة الوصلة", "هي رقم يقل كل ما زادت سرعة الوصلة ويتجمع على طول الطريق"),
    ("عنوان الجهاز", "هو رقم يتكتب في كارت الشبكة من المصنع وما يتكررش"),
    ("جدول التوجيه", "هو قايمة في الراوتر فيها كل شبكة معروفة والطريق الموصل لها"),
    ("الجدار الناري", "هو نظام يقرر أي حزمة تعدي وأي حزمة تقف حسب قواعد مكتوبة"),
]
ADVICE = [
    "قبل ما تكمل، ارسم الشبكة بإيدك في ورقة واكتب اسم كل جهاز جنبه، وبعدها قارن رسمك بالرسم اللي في آخر الفصل.",
    "جرب تشرح الفكرة لزميل ما حضرش الدرس، ولو وقفت في نص الكلام ارجع للجزء اللي قبله واقرا منه تاني.",
    "خد بالك من ترتيب الخطوات، لأن الجهاز بينفذها واحدة واحدة ومش بيرجع للخطوة اللي فاتت غير لو الكابل اتفصل.",
    "السؤال ده بييجي كتير في التمارين، فاكتب إجابتك من غير ما تبص، وبعدها صحح لنفسك بلون مختلف.",
    "في المعمل هتشوف نفس الفكرة على أجهزة حقيقية، وساعتها هتلاحظ الفرق في الوقت بين أول مرة وتاني مرة.",
    "لو الأرقام متساوية بص على اللي بعدها، ومتغيرش أكتر من رقم واحد في المرة علشان تعرف مين اللي أثر.",
]

PARAGRAPH = 'style:writing-mode="rl-tb" fo:text-align="end" fo:margin-bottom="0.35cm" fo:line-height="150%"'
NAMESPACES = " ".join(
    f'xmlns:{short}="urn:oasis:names:tc:opendocument:xmlns:{name}:1.0"'
    for short, name in [
        ("office", "office"),
        ("style", "style"),
        ("text", "text"),
        ("fo", "xsl-fo-compatible"),
        ("svg", "svg-compatible"),
    ]
)


def _style(name: str, size: int, extra: str = "") -> str:
    letters = f'style:font-name="V" style:font-name-complex="V" style:font-size-complex="{size}pt"'
    return (
        f'<style:style style:name="{name}" style:family="paragraph"><style:paragraph-properties {extra} {PARAGRAPH}/>'
        f'<style:text-properties {letters} style:language-complex="ar" style:country-complex="EG"/></style:style>'
    )


def _page(number: int) -> str:
    title, definition = CONCEPTS[number]
    parts = []
    for k in range(6):
        if k == number % 6:
            parts.append(f"{title} {definition}.")
        first, second = (number + k) % 6, (number * 2 + k + 3) % 6
        second = (first + 1) % 6 if second == first else second
        parts.append(f"فكرة {'١٢٣٤٥٦'[k]}: {ADVICE[first]} {ADVICE[second]}")
    head = f"درس عن {title} ومكانه في الشبكة وشكله في المعمل والتمرين"
    body = "".join(f'<text:p text:style-name="P">{part}</text:p>' for part in parts)
    return (
        f'<text:h text:style-name="{"Next" if number else "First"}" text:outline-level="1">{head}</text:h>'
        f'<text:section text:style-name="Columns" text:name="s{number}">{body}</text:section>'
    )


def _document() -> str:
    pages = "".join(_page(number) for number in range(len(CONCEPTS)))
    return (
        f'<?xml version="1.0" encoding="UTF-8"?><office:document {NAMESPACES} office:version="1.3" '
        'office:mimetype="application/vnd.oasis.opendocument.text"><office:font-face-decls>'
        '<style:font-face style:name="V" svg:font-family="DejaVu Sans"/></office:font-face-decls>'
        "<office:automatic-styles>"
        '<style:page-layout style:name="L"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" '
        'fo:margin="2cm" style:writing-mode="rl-tb"/></style:page-layout>'
        + _style("First", 20)
        + _style("Next", 20, 'fo:break-before="page"')
        + _style("P", 12)
        + '<style:style style:name="Columns" style:family="section">'
        '<style:section-properties style:writing-mode="rl-tb">'
        '<style:columns fo:column-count="2" fo:column-gap="1cm"/></style:section-properties></style:style>'
        "</office:automatic-styles><office:master-styles>"
        '<style:master-page style:name="Standard" style:page-layout-name="L"/></office:master-styles>'
        f"<office:body><office:text>{pages}</office:text></office:body></office:document>"
    )


def _by_height(block: re.Match[bytes]) -> tuple[int, float]:
    place = re.search(rb"([-\d.]+) ([-\d.]+) T[md]", block.group())
    assert place
    return -round(float(place[2])), float(place[1])


def main() -> None:
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "columns.fodt"
        source.write_text(_document(), "utf-8")
        convert = ["soffice", "--headless", "--convert-to", "pdf", "--outdir", folder, str(source)]
        subprocess.run(convert, check=True)  # noqa: S603, S607
        book = pymupdf.open(source.with_suffix(".pdf"))
        for page in book:
            (stream,) = page.get_contents()
            drawn = book.xref_stream(stream)
            blocks = list(re.finditer(rb"BT\n.*?ET\n", drawn, re.DOTALL))
            out, last = [], 0
            for here, block in zip(blocks, sorted(blocks, key=_by_height), strict=True):
                out += [drawn[last : here.start()], block.group()]
                last = here.end()
            book.update_stream(stream, b"".join(out) + drawn[last:])
        book.set_metadata({})
        book.save(Path(__file__).with_name("columns.pdf"), garbage=4, deflate=True)


if __name__ == "__main__":
    main()
