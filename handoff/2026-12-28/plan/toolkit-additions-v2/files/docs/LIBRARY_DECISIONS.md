# قرارات المكتبات

مراجعة 26 ديسمبر 2026. الإصدارات والرخص من npm وPyPI ومن ملفات القفل في التطبيق عند `61eb620`.

## شغالة في التطبيق وما كانتش مكتوبة في السجل

| المستودع | الإصدار | الرخصة | بتعمل إيه |
|---|---|---|---|
| [TanStack/query](https://github.com/TanStack/query) | 5.108.9 | MIT | البيانات بين الشاشة والسيرفر |
| [remix-run/react-router](https://github.com/remix-run/react-router) | 8.5.5 | MIT | التنقل بين الصفحات. محتاج Node 22.22 أو أحدث |
| [ueberdosis/tiptap](https://github.com/ueberdosis/tiptap) | 3.35.3 | MIT | محرر الملاحظات |
| [dexie/Dexie.js](https://github.com/dexie/Dexie.js) | 4.4.7 | Apache-2.0 | التخزين على الجهاز للأوفلاين |
| [lucaong/minisearch](https://github.com/lucaong/minisearch) | 7.3.0 | MIT | البحث على الجهاز |
| [storybookjs/storybook](https://github.com/storybookjs/storybook) | 11.1.0 | MIT | معمل المكوّنات للمطور بس |
| [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline) | 0.5.1 | MIT | رسومات صغيرة |
| [Jakubantalik/Libraries.dev](https://github.com/Jakubantalik/Libraries.dev) | border-beam 1.4.1, thinking-orbs 0.3.2 | MIT | لمسة ضوء، ونقط الانتظار |
| [fontsource/font-files](https://github.com/fontsource/font-files) | 5.3.1 | OFL-1.1 | الخطوط: Alyamama وVazirmatn وAtkinson Hyperlegible |
| [testing-library/react-testing-library](https://github.com/testing-library/react-testing-library) | 16.3.3 | MIT | اختبارات المكوّنات |
| [dumbmatter/fakeIndexedDB](https://github.com/dumbmatter/fakeIndexedDB) | 6.2.9 | Apache-2.0 | اختبار التخزين على الجهاز |
| [jsx-eslint/eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y) | 6.10.2 | MIT | فحص سهولة الوصول وقت الكتابة |
| [typescript-eslint/typescript-eslint](https://github.com/typescript-eslint/typescript-eslint) | 8.77.0 | MIT | فحص الكود |
| [openapi-ts/openapi-typescript](https://github.com/openapi-ts/openapi-typescript) | 7.13.0 | MIT | أنواع الـAPI بتتولّد من السيرفر |
| [psycopg/psycopg](https://github.com/psycopg/psycopg) | 3.3.10 | LGPL-3.0-only | الاتصال بقاعدة البيانات |
| [pydantic/pydantic](https://github.com/pydantic/pydantic) | 2.14.4 | MIT | فحص البيانات الداخلة والخارجة |
| [hynek/argon2-cffi](https://github.com/hynek/argon2-cffi) | 25.1.0 | MIT | حفظ كلمات السر |
| [pyca/cryptography](https://github.com/pyca/cryptography) | 51.0.1 | Apache-2.0 OR BSD-3-Clause | التشفير |
| [pypdfium2-team/pypdfium2](https://github.com/pypdfium2-team/pypdfium2) | 5.15.2 | BSD-3-Clause, Apache-2.0 | تحويل صفحات PDF لصور وقراية أماكن الكلمات |
| [madmaze/pytesseract](https://github.com/madmaze/pytesseract) | 0.3.13 | Apache-2.0 | قراية الصور |
| [python-pillow/Pillow](https://github.com/python-pillow/Pillow) | 13.0.0 | MIT-CMU | الصور. فيها ثغرة CVE-2026-137940 لسه ملهاش إصدار مصلّح |
| [giampaolo/psutil](https://github.com/giampaolo/psutil) | 7.2.2 | BSD-3-Clause | بيشوف الرام الفاضية قبل القراية التقيلة |
| [qdrant/fastembed](https://github.com/qdrant/fastembed) | 0.10.0 | Apache-2.0 | البحث بالمعنى. اختياري ومقفول |
| [astral-sh/uv](https://github.com/astral-sh/uv) | حسب الجهاز | MIT OR Apache-2.0 | تثبيت حزم بايثون |
| [astral-sh/ruff](https://github.com/astral-sh/ruff) | 0.17.7 | MIT | فحص كود بايثون |
| [python/mypy](https://github.com/python/mypy) | 2.5.0 | MIT | فحص الأنواع |
| [PyCQA/bandit](https://github.com/PyCQA/bandit) | 1.9.4 | Apache-2.0 | فحص أمان الكود |
| [pypa/pip-audit](https://github.com/pypa/pip-audit) | 2.10.1 | Apache-2.0 | فحص ثغرات الحزم |

## مرشحة، ومحتاجة موافقة وقياس قبل وبعد

| المستودع | الإصدار | الرخصة | الحجم | ليه | إمتى |
|---|---|---|---|---|---|
| [HypothesisWorks/hypothesis](https://github.com/HypothesisWorks/hypothesis) | 6.179.0 | MPL-2.0 | للاختبار بس | بيجرّب مئات الحالات لوحده على مواعيد المراجعة والخطة والتصحيح، ومنها يوم تغيير التوقيت الصيفي في مصر، ويطلّع الحالة اللي بتكسرهم | المرحلة 2 |
| [dubzzz/fast-check](https://github.com/dubzzz/fast-check) | 5.0.1 | MIT | للاختبار بس | نفس الفكرة للمعامل: الرسم والجدول والكلام لازم يتفقوا في أي حالة. ومعاه لازم حالات معروفة النتيجة، لأن الكل ممكن يتفق على غلط | المرحلة 5 |
| [import-linter/import-linter](https://github.com/import-linter/import-linter) | 2.18 | BSD-2-Clause | للاختبار بس | بيمنع الوحدات تتداخل في بعض، ودلوقتي مفيش فحص بيعمل كده في السيرفر | المرحلة 1 |
| [webpro-nl/knip](https://github.com/webpro-nl/knip) | 6.58.0 | ISC | للاختبار بس | بيلاقي الكود والحزم اللي مش مستخدمة. للتحليل بس، وما يمسحش حاجة لوحده | المرحلة 3 |
| [sql-js/sql.js](https://github.com/sql-js/sql.js) | 1.17.0 | MIT | حوالي 340 كيلوبايت مضغوط، عند الطلب | SQL حقيقي (SQLite) في معمل قواعد البيانات. بشرط نعرف الأول منهجك بيستخدم أنهي نوع | المرحلة 6، بعد ما نعرف نوع SQL في منهجك |
| [codemirror/basic-setup](https://code.haverbeke.berlin/codemirror/basic-setup) | 6.0.2 | MIT | جوه المعمل بس، ولسه حجمه ما اتقاسش | خانة كتابة كود محترمة لمعامل SQL وVisual Basic. هي للكتابة بس، مش بتشغّل Visual Basic | المرحلة 6 |
| [open-spaced-repetition/py-fsrs](https://github.com/open-spaced-repetition/py-fsrs) | 6.3.4 | MIT | على السيرفر، حجمها صغير من غير جزء التحسين | مقارنة مواعيدنا بمواعيد FSRS على مراجعاتك القديمة، من غير ما نغيّر حاجة | لما يبقى فيه 512 مراجعة |

**الخطوط:** Noto Sans Arabic وIBM Plex Sans Arabic وAlexandria، كلهم OFL ومجانيين من Fontsource. للمقارنة بس، ونختار واحد.

## مرفوضة دلوقتي

| المكتبة | السبب |
|---|---|
| lottie-web | مكتبة حركة تانية جنب Motion. مكتوبة في PR 3 |
| ECharts | مكتبة رسوم تانية جنب Recharts. مكتوبة في PR 3 |
| React Spring وGSAP | نفس شغل Motion |
| shadcn/ui وAstryx وMermaid | اترفضوا قبل كده بأسباب مكتوبة في السجل، ولسه الأسباب قايمة |
| PGlite | صفحته بتقول 3 ميجا، واللي بينزل فعلًا 5.4 ميجا مضغوط (قست الملفات). يرجع للمراجعة لو منهجك محتاج PostgreSQL نفسه |
| Docling وPaddleOCR | نماذج تقيلة على جهاز 7 جيجا رام |
| OCRmyPDF | بيستخدم Tesseract اللي عندنا أصلًا |
| ts-fsrs | محتاج Node 24، والتطبيق على 22. نسخة بايثون كفاية |
| Style Dictionary وsize-limit | عندنا سكربت للألوان وسكربت للحجم شغالين في الفحص |
| LangGraph وAutoGen وCrewAI | التطبيق شغال بقواعد واضحة. إطار وكلاء بيزوّد تعقيد من غير فايدة دلوقتي |
| Ragas وpromptfoo | بيقيسوا إجابات نموذج ذكاء، والتطبيق مش معتمد على نموذج |
| Google Stitch وn8n وأي خدمة مدفوعة | ممنوعين بقرارك |
