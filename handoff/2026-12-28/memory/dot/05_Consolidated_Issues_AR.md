# سجل الأخطاء الموحد — جميع المصادر الأربع
**اقرأ هذا أولًا عند الإصلاح.** سجل CSV المجاور يتيح الفلترة والتسليم للوكيل، والتقارير الأربع والملاحق تحفظ التفصيل والدليل الكامل. لا تجمع كل صف في رقم «عدد أعطال التطبيق»: بعض الصفوف مكررة أو تمثل لقطات تاريخية أو مخاطر تصميمية لا أخطاء runtime. راجع مصدرها قبل تغيير الكود.

## مفاتيح الحالة
- **CODE-CONFIRMED:** سلوك محدد في كود معروف، مشروط بالمدخل؛ لا يثبت وقوعه في الإنتاج.
- **OBSERVED-VISUAL:** ملاحظة في صورة أو واجهة مرئية، بتاريخها؛ لا تثبت سلوكًا حيًا.
- **HISTORICAL:** تقرير سابق/نموذج تجريبي أو عطل أُبلغ عنه؛ يجب إعادة إنتاجه على SHA المختار.
- **VERIFIED-CI:** اجتاز/فشل اختبار على رأس commit معزول معلوم.
- **PROPOSED/RISK:** اقتراح أو خطر، يحتاج اختيارًا أو قياسًا؛ ليس عطلًا مؤكدًا.
- **SCOPE/DECISION:** تعارض أو سوء تنفيذ قرار يجب حسمه لا ترقيعه.

## 1. الأخطاء والحواجز الأعلى أولوية
| ID | الأولوية | المشكلة/الأثر | الحالة الحالية | حل وقبول مختصر | أصل الدليل |
|---|---|---|---|---|---|
| M01 | P0 | افتراض أن الهويات الجديدة runtime بدل reference-only | SCOPE مؤكد: التطبيق #6 merged؛ Toolkit #6 merged؛ استعادة app #7 draft وCI/Cloud خضراء | قرار المالك قبل دمج الاستعادة، لا تغيير default أو استيراد 38؛ منع نشر غير مأذون | [الحالة](07_Current_State_and_Next_Steps.md)؛ BASE-13 |
| M02 | P0 | تزوير صفحة 1 عند page=null | CODE-CONFIRMED مشروط؛ لم يثبت في الإنتاج | عدم ادعاء صفحة؛ رابط الصفحة المحددة، حالة لا مصدر، keyboard؛ اختبار page null/12 | BASE-01؛ [تقرير الأصل](Appendix_A_Original_Baseline_Review.md) |
| M03 | P0 | مكتبة سبع مواد غير موجودة وفق وثيقة 24 ديسمبر؛ لا OAuth للتطبيق | HISTORICAL، ليس بحثًا جديدًا | تحقق Drive مأذون لـStudyGuide/Exams/ExamsSolutions؛ إبقاء قواعد رفع يدوي، تحذير missing، لا استبدال | BASE-02؛ وثيقة Known issues |
| M04 | P0 | حل Active Recall قد يصل مبكرًا في prototype، اختبار التطبيق موجود دون ضمان الإنتاج | HISTORICAL / unverified | افحص JSON/API وDOM قبل المحاولة؛ rubric بعد submission | COL-08؛ BASE-03؛ R02/R15 |
| M05 | P0 | إتقان/XP/مراجعة مبنية على بيانات demo أو إكمال، لا محاولة | prototype مشاهد؛ إنتاج يحتاج اختبار | لا أرقام من العدم؛ event ID واحد، replay لا يكرر، self-rating صعوبة مختلفة، reset/resume | COL-04..07، PVR-05..07، BASE-06 |
| M06 | P0 | خطر تشغيل migrations/pytest على DB عادية أو E2E خارجية | حارس fail-closed لم يثبت بقراءة تاريخية؛ CI المعروف على disposable | فحص G0 قبل الاتصال، رفض app/prod URL، mocks للحارس ثم DB disposable، synthetic accounts | [P0 gates](https://github.com/zla318699-sys/ASCEND-ENGINEERING-TOOLKIT/blob/main/docs/inspiration-analysis/P0_DELIVERY_GATES.md) |
| M07 | P0 | RBAC/عزل طالب ومعلم ومعهد غير مثبت على الإنتاج، خصوصية notes | unverified | اختبارات negative tenant/role/IDOR، لا بيانات عبر مؤسسة أو تقارير معلم بلا إذن | R09/R19/R23؛ خطة المنتج |
| M08 | P0 | تضارب أرقام أو نصوص progress ومقاييس غير مفسرة | PREVIEW: Toolkit 75% نص vs 68% شريط صُحح؛ منتج 72% retention صورة يحتاج دليل | القيمة نفسها من المصدر + وصف الفترة/العينة؛ empty detail؛ لا تلقي أرقام demo كحقيقة | BASE-06؛ PR #5 Toolbox؛ R01/R08 |
| M09 | P0 | خطر نموذج شكلي/شاشات فارغة وأزرار غير وظيفية؛ لا ضمان data source | رفض المستخدم سابقًا؛ V3 أثبت وجود صور ومواد/محاكاة فلا تصف الإصدار الحالي فارغًا | new-user empty/seeded؛ أول فعل مفيد/CTA؛ استيراد المصدر؛ حالة انتظار وخطأ | [01](01_Phases_and_Review.md)، [02](02_UI_Design.md) |
| M10 | P0 | غياب دليل تحفظ العمل بين النسخ والفروع؛ إسناد إنجاز نموذج أو PR لنسخة مختلفة | تاريخي: V2.2/V5 وdemo/production مسارات مختلفة | تثبيت SHA، branch، بيئة، actual tests، no claims بدون evidence؛ سمِّ blockers | 01،02،04، [الحالة](07_Current_State_and_Next_Steps.md) |

## 2. UI/UX: كل شاشة ليست Dashboard متكررًا
الاتجاه المطلوب **وظيفة ثم فخامة**. لا تستبدل واجهة سليمة بسبب رأي عن كونها «AI-generated». التكرار البصري يضعف الأصالة (hero/cards متشابهة، watermarkات إنجليزية كبيرة، ظل/ivory منخفض التباين، mascot رمزي بلا فائدة، نص صغير، غياب hierarchy). بعض هذه الملاحظات ترتبط بصور قديمة، والـScreenshot لا يُظهر الحركة أو الحالة أو الأداء.
| ID | المشكلة/النقد | الأولوية | معيار قبول | التفصيل |
|---|---|---|---|---|
| M11 | هيرو كبير وأفعال تتنافس، مهمة اليوم أسفل scroll | P1 | في 390px الإجراء التالي + مدته والمصدر، no fake progress | R01، BASE-11 |
| M12 | Study dashboard متكرر وCTA كثيرة؛ جلسة لا تربط الفهم بالمحاكاة | P0/P1 | سير تعلم منضبط، CTA واحد، سؤال بعد شرح صغير، مصدر، حفظ الموضع | R02/R15 |
| M13 | مكتبة بطاقات غير متوازنة وأسماء مكررة/مصادر غير مفهومة | P1 | filter/name/ID/OCR/source pages، no duplicate claim دون تحقق | R03/R14، BASE-02/07/15 |
| M14 | شاشة مراجعة نسبة 72% دون طريقة الحساب | P1 | denominator/time/confidence/source وno data واضح، اختلاف hard/ok | R04؛ BASE-06 |
| M15 | كثافة الامتحان/الوقت والأرقام الاحتمالية | P0/P1 | 30 سؤالًا، timer server، منع كشف الحل، no horizontal overflow/keyboard | R05؛ BASE-10 |
| M16 | مخطط أسبوعي صغير مع فوات الجلسة وسقف ساعات غير واضح | P1 | Agenda، إعادة جدولة بإذن وundo، timezone القاهرة وحد الوقت | R06 |
| M17 | مساعد chat تقليدي، citations ناقصة أو تاريخ مكرر | P0/P1 | سؤال مصدر-مرتبط، evidence/source drawer، no hallucinations أو كشف حل امتحان | R07، BASE-01/15 |
| M18 | مؤشرات performance/level بلا عدد محاولات أو فترة | P1 | drilldown وtable بديل، no data≠0؛ لا تقدير دخول أو نتيجة امتحان قطعية | R08؛ PVR-16 |
| M19 | classes فراغ وتنقل متشابه، فرق role مبهم | P1/P0 | واضحة للمستخدم + عزل على server | R09/R19 |
| M20 | Look Studio: styles متشابهة وoptions طويلة، palette/style متداخلان | P1 | معاينة قبل/بعد، independently palette/style/mode، apply موافقة، reset، contrast | R10 |
| M21 | Memory Palace pins صغيرة ولا حفظ أو 2D بديل مثبت | P1 | list/plan 2D كامل، 3D اختياري، recall قبل reveal، save/undo | R11 |
| M22 | Study settings نموذج طويل وsave بعيد، مراجعات/الإتقان مبهمة | P1 | تقسيم/validation/status وintervals configurable؛ keyboard/mobile | R12 |
| M23 | Concept Map labels صغيرة وbranches خارج الهاتف | P1 | fit/zoom/search/list/text alternative، prerequisite/related/confusion evidence | R13، BASE-12 |
| M24 | lesson مثال غير مفصل، CTA fixed قرب محاكاة وتفاعل قليل | P1 | chunk/example/recall/feedback/remediation، no focus obscured | R14/R15 |
| M25 | Mistake Notebook قائمة طويلة ولا وصف سبب الخطأ | P1 | Mistake DNA سبب مثبت + علاج وسؤال جديد + source | R16 |
| M26 | Learning Studio بطاقة مكررة وواجهة الهاتف طويلة | P1 | filter subject/objective/time/2D3D، featured مرتبط بضعف حقيقي | R17 |
| M27 | STP اختلاف 32768 في الرسم و24576 في القائمة | P1 | **فرضية مرئية**. الكود يربط الرسم والقوائم بنفس state؛ إعادة إنتاج قبل الإصلاح | R18، BASE-08 |
| M28 | Class details إداري جامد ومعلومات هاتف مكررة وnotes حساسة | P0/P1 | RBAC/IDOR Synthetic، diagnostic studio، drafts/publish | R19 |
| M29 | الدخول/التسجيل/استرجاع: plant hero رائع لكن القيمة غير واضحة، roles/registration code أو recovery غير واضح | P1 | وضوح المنفعة، validation، رسالة أمام الحقل، recovery آمن، لا تغيير حسابات حقيقية | R20، BASE-04، فحص 26/12 |
| M30 | Break/404/Notes لا ضمان journey وظيفي | P2 | pause/skip، reduced-motion، return/search recovery، حفظ ملاحظات/sync بلا فقد | R21–23 |
| M31 | انخفاض contrast، نص ثانوي صغير، watermark، أزرار لمس صغيرة، nav/fixed focus قد يحجب | P1 | WCAG AA فوق composited Glass؛ 44px، 320/360/390/412/768/1280/1440، zoom 200%، RTL وkeyboard | COL-11؛ BASE-10؛ 01 نقد V3؛ [Appendix C](Appendix_C_Original_V3_Critique.md) |
| M32 | 9 styles شكليًا متقاربة؛ Spatial/Liquid أضعف، Clay/Maximal/NeoBrutal محدود | P1 | فرق تركيبي ووظيفي وmaterials واضح؛ لا إلزام بتركيبات إضافية أو WebGL دائم | 01/02/04 |
| M33 | 2D/3D حركة لم تظهر في فحص تاريخي؛ JPG ليس دليل animation، GPU الحقيقي غير مُختبر | P1 | CSS/SVG/2D أولًا، 3D عند فائدة، fallback، FPS/ذاكرة وموبايل حقيقي | BASE-09؛ COL-10؛ PVR-01/02 |
| M34 | اختيارات خطوط ونسب/أرقام عربية غير مقاسة | P1 | مقارنة Alyamama/Vazirmatn مع Alexandria/IBM Plex Sans Arabic/Noto Sans Arabic؛ license/WOFF2/weight/Arabic digits/MAC/SQL وزمن التحميل | 01/02 وBaseline |
| M35 | قيود JS performance شديدة، session 182KB فشل سابقًا؛ بعد إصلاح 179/180 | P0 gate؛ VERIFIED-CI PR6 | تحميل lazy، لا تجاوز 180KB gzip، قياس مبكر قبل إضافة 3D/مكتبة/خط | CI run #54؛ BASE-14؛ PVR-12 |

## 3. أخطاء وظيفية/تعليمية ومخاطر التنفيذ الأخرى
| ID | الوصف | العلاج المقترح |
|---|---|---|
| M36 | استخراج PDF أعمدة وجداول بترتيب سيئ، خط اليد غير مدعوم | OCR عربي واختبار fixtures حقيقية مصرح بها وحفظ صورة الصفحة؛ لا مصدر مزعوم |
| M37 | كتابة الإجابات تقييمه محدود: 15/18 في عينة جديدة تاريخية | عينات عربية/مصرية متنوعة وتصحيح بشري وrubric ونشر مقاييس، لا ادعاء general accuracy |
| M38 | بحث دلالي off ويستهلك ~500MB، المصري أضعف تاريخيًا 4/6 | lexical أولًا، قياس search عربي/English/mixed، opt-in والموارد |
| M39 | تقدير الامتحان غير معاير مقابل نتائج حقيقية | نطاق واحتمال بتفسير وتعليمات، لا ضمان توقع الامتحان أو مجموع 100% |
| M40 | نموذج AI محلي/قواعد وGroq/OpenRouter لم تختبر تاريخيًا | قواعد تعليمية حتمية، LLM عند الحاجة فقط مع source guardian ورصيد مجاني مثبت |
| M41 | المحاكاة عامة وغير مراجعَة من مدرس، VB وSQL محدودة | curriculum mapping وteacher gold cases؛ اختبار الأخطاء والمُدخلات، توضيح عدم الدعم |
| M42 | PWA/Windows/Phone/GPU فعليين غير متحققين وقت الوثائق | اختبار isolated local/Android وتشغيل fallback ورصد تثبيت وكفاءة |
| M43 | عدم إرسال بريد، الاسترجاع بالكود فقط؛ إشعارات الهاتف المغلق غير مثبتة | recovery code تعليمات ومسار مساعدة آمن؛ لا اعتماد على n8n داخل ASCEND، لا وعد إشعار غير مدعوم |
| M44 | حدود استضافة Vercel/Supabase مجانية تاريخية، cold starts، backups وexport كبيرة | تحقق شروط الخدمة الحالية قبل نشر، لا paid، قياس فعلي واستراتيجية backup/offline، لا وعود 5000/30s غير مقاسة |
| M45 | نقص OAuth ومفاتيح أو مصادر معتمدة؛ لا اختبار حقيقي للتكاملات | synthetic واختبار sandbox بعد إذن، لا إدخال مفاتيح للبرومبت، أوقف الخدمات المدفوعة |
| M46 | AVIF/Firefox @scope support أقدم على بعض الأجهزة | fallback صور/2D/layout أساسي، اختبار نطاق الأجهزة المستهدف؛ عدم افتراض دعم الجميع |
| M47 | اعتماد أمني تاريخي على استثناء CVE في Pillow | تحقق حديث من advisory والإصدار الرسمي قبل الإصلاح، لا قبول دائم ولا تضليل |
| M48 | Code Connect غير مهيأ؛ يحتاج Figma paid library بحسب التاريخ | لا شراء؛ استخدم ADE+Figma variables/layout وhandoff مجاني دون ادعاء تشغيل Code Connect |
| M49 | رخصة مرجع/مصدر إلهام ليست رخصة أصول أو كود؛ 4 حالات غير محسومة/جزئية | reference-only، لا نسخ screenshots/gallery/training/assets، license check لكل مورد |
| M50 | Craft Anything: PATH/PowerShell/31 vs 38 tools؛ لا إثبات Cloud/Antigravity أو تحكم كامل | راجع capability evidence ونسخة فعالة عند حاجة، لا تكرر tests التي أوقفها المالك |
| M51 | خلط تاريخي n8n داخل ASCEND مع قرار فصله | استبعاد n8n من نواة ASCEND؛ لا إعادة إدخال تلقائية. ما ذُكر عنه كـworkflow منفصل وليس شرطًا للمنتج |
| M52 | نموذج مثال V1/V2 لا DB/PWA/LLM ولا بيانات حقيقية | COL-02..14 محفوظة؛ لا تقيّم المنتج الحالي من prototype السابق |
| M53 | النماذج والتقارير تدعي جاهزية أكبر من الواقع/ربط أدوات بمجرد فهرسة | registry ≠ installed ≠ invoked ≠ proven؛ PASS على scope وcommit معين فقط |
| M54 | تضخم الأدوات/skill/plugin/agent، خطر duplicate libraries، حد موارد وحقوق | ترشيحات 98 وليس 98 مطلوبة؛ انتخاب justified؛ free-only وRAM check، لا install بلا سبب |
| M55 | مخاطر تصميم وإدارة تعلم مستقبلية (PVR-01..20) | التدرج وتحكم المستخدم، الحركة هادفة، on-demand، تعليم مصدر، معايير إتقان، fail-closed وقرار منفصل |
**مراجع القسم:** [وثيقة Known issues التاريخية](Appendix_B_Repository_Known_Issues_Historical.md)، [BASE-01..15](Appendix_A_Original_Baseline_Review.md)، [مقترحات الرؤية](03_Product_Vision.md)، [المعاينة اللونية](04_Color_Identities.md)، [مراجعة مراحل](01_Phases_and_Review.md).

## 4. ما أصلح بالفعل وما يلزم إعادة اختباره
- تصحيح 75%/68% في **Preview Toolkit** لا يثبت التطبيق؛ PR #5 دُمج. 
- أخطاء دمج الألوان: lint __ROOMS__، TS3D material fallback، composite config، budget session 182/180، خطأ boot placeholder. أصلحت فعليًا في PR التطبيق #6 وCI الأخير نجح. لكن هذا التنفيذ خارج مقصد المالك المرجعي؛ لا تُعامل فائدته بوصفها موافقة على تفعيله.
- إصلاحات 0.3.1 (التركيز تحت bars، تداخل مؤقت الامتحان، زر آخر الدرس) وردت بسجل التطبيق؛ وجود الاختبارات لا يساوي ضمان التجربة الحية.
- **PR #7** استعادة المصدر السابق جاهزة وCI/Cloud ناجحان؛ لم تُدمج. لا تصحح حالة التطبيق عبر فرض rollback في هذا التقرير.
- كل صف في الأقسام أعلاه مرتبط بتفصيل مصدر. الملفات الكاملة تتضمن حالات فرعية وفروق النسخ و14 معايير التحقق المقترحة و23 شاشة؛ سجل CSV يجمع البنود حسب ID الأصلي لتقليل فقد الأدلة.
