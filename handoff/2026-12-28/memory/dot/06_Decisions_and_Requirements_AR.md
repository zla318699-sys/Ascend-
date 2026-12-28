# الاتفاقات والمتطلبات الموحَّدة — ما الذي يُستبقى؟
**القاعدة:** الاتفاق المباشر الموثق أحدث من اقتراح سابق. موافقة يوسف على عمل محدد في ديسمبر 23/24 لا تُعد موافقة مفتوحة على تغييرات اليوم. أي تناقض في الروايات التقنية يُحل بمقارنة الفروع والـSHA والأدلة.

## 1. قرارات مستمرة
| المجال | ما اتفقنا/استقر عليه | ضابط الاختيار/الدليل |
|---|---|---|
| الهدف | نظام تعليم شخصي لإدارة الحياة الأكاديمية وتتبع الفهم، لا chatbot أو PDF viewer أو dashboard فقط | [وصف أداة ASCEND](03_Product_Vision.md)؛ الإتقان له دليل من محاولة |
| المستخدمون | طالب، مدرس، معهد/مؤسسة؛ Web + PWA؛ Arabic RTL أولًا | 01،02،03؛ لا ادعاء كل الأدوار تعمل قبل عزل tenant |
| Stack | React19 + TS + Vite + Tailwind v4، FastAPI + SQLAlchemy + Alembic + PostgreSQL17، Modular Monolith، Vitest + Pytest | الحفاظ على الأساس وعدم إعادة كتابة غير لازمة |
| الأدوات | كل شيء مجاني 100%؛ لا خدمة مدفوعة أو بطاقة، لا Google Stitch، n8n خارج ASCEND | registry للمرجع، ليس تثبيتًا أو صلاحية اتصال |
| IDE/Models | تاريخيًا Carbon 4 في Antigravity؛ توزيع على Astra 6.3 وOpus 5.6 وSonnet 5.6 وCarbon 4؛ الطلب الأحدث Codex GPT-6.3 Astra Persistent للإصلاح والتحسين | [برومبت ChatGPT الأخير](Appendix_D_Original_Latest_Codex_Prompt.md)؛ لا دليل تشغيل النموذج لمجرد البرومبت |
| التصميم | رفض Crimson الرخيص، اختيار Botanical Luxury: Quiet Premium VIP وCinematic Quiet Luxury، البساطة والهدوء لا الفراغ؛ الحفاظ على الحياة والحركة | [02](02_UI_Design.md)، [03](03_Product_Vision.md)، [04](04_Color_Identities.md) |
| المواد والحركة | Aurora Glass / Liquid Glass / Bento Grid / Spatial / Soft Realism، typography عربية، 2D/3D وظيفية؛ 110–240ms UI، تعليم حسب الزمن المناسب، reduced motion وfallback | لا WebGL مستمر للزخرفة أو كل مؤثر في كل شاشة |
| Figma/ADE | ADE مرجع design tokens والحركة والقواعد، Figma مرجع layout/flows؛ التعارض يُراجع ويصحح في Figma | Figma فقط، لا ادعاء import حي من JSON |
| الهويات | 6 أصلية محفوظة؛ Botanical/Sage Whiskers اختيار أساسي تاريخي. 41 مرفقًا لاحقًا/33 مرجعًا، 32 جديدًا وCoffee Brown مطابق؛ 38 مرجعًا إجمالاً **مكتبة Toolkit فقط** حتى طلب مستقل للتحسين. 9 styles منفصلة، Light/Dark | [المكتبة](https://github.com/zla318699-sys/ASCEND-ENGINEERING-TOOLKIT/blob/main/docs/OWNER_COLOR_REFERENCE_LIBRARY.md)، [تصحيح يوسف]([private chat link removed]). app #6 دمج خارج القصد، PR #7 جاهز وانتظار قرار |
| دورة الدراسة | مصدر معتمد → Concept/متطلبات → شرح صغير → التوقف وActive Recall بدون حل → محاولة → تصحيح بأدلة وربط بالسابق → مراجعة → خطة وملف أخطاء | لا حل في DOM/payload مسبقًا، لا نسبة إتقان من وقت أو صفحة، idempotent event |
| المراجعة | الفواصل الأصلية 1/4/7/14/30/60 يومًا؛ Memory Intelligence تكيفية مقترحة بحسب الأدلة | لا تغيير مواعيد بلا تفضيل/معيار؛ يميز hard/remembered |
| 7 مواد | Switching، Visual Basic، Technical Reports، Processors، Computer Services، Windows Systems، Databases | source-grounded، لا حشو غير ذي صلة |
| المصادر | Study Library من Drive؛ StudyGuide/Exams/ExamsSolutions، لا ملفات غير مأذون بها أو اختلاق صفحات/أسئلة حقيقية | BASE-02: لم يُعثر عليها وقت الفحص؛ OCR+موثوقية المصدر، لا استبدال |
| الجودة | Accessibility/AA، Arabic UX، loading/empty/error، 320/390/392px RTL، 200% zoom، keyboard، حركة 2D/3D مقاسة، أداء وأمان أولًا | لا UI جميلة فوق مسار تعلم معطل، لا تزوير اختبارات أو 60fps |
| المراحل | طلب بناء متعدد مهام ثم Prompt واحد بلا phases إلزامية؛ تنظيم مهام صغيرة مع بوابات الجودة | 12 مرحلة/75 مهمة تاريخيًا، T01..10 بديل تنظيم، لا مرحلة من الصفر دون داع |
| الأمان والعمل | لا إنتاج أو صلاحيات أو بيانات أو تثبيت جديد بلا نطاق؛ PR مستقل؛ DB G0 قبل الاختبارات؛ تقرير before/after | آخر موافقة لدخول حساب يوسف بتسليم آمن فقط، لا كلمة مرور في ملف، لا اختبار حقيقي على البيانات الشخصية |

## 2. خريطة 10 وحدات رئيسية مقابل 23 شاشة/فرصة
**الأسماء الأحدث الواردة حرفيًا في V3.1/V5 داخل محادثة تصميم الواجهة:** Home & Dashboard، Study Environment، Smart Learning، Materials & Knowledge، Exams & Assessments، Study Planner، Memory & Revision، Teacher & Institution Studio، Interactive Knowledge & Simulation، CORTEX & Intelligence. اقتراح التنظيم المرئي الثماني: ASCEND World، Study Studio، Knowledge Universe، Interactive Labs، Memory Center، Exam War Room، Mission Planner، CORTEX Intelligence؛ NOVA وCommand Center عابران.

وفي صياغة تاريخية أخرى ظهرت routes Home، Study Environment، Smart Planner، Review Center، Exam Arena، Knowledge Library، Knowledge Graph، Progress Analytics، Gamification، Settings. ليست كل القائمة توصيفًا واحدًا؛ حافظ على عدد الوحدات ووظائفها ولا تفرض إعادة تسمية تلقائية.
الـ23 شاشة V3/Codex فرص وسطح وظائف، لا 23 module منفصلة. نموذج الألوان V1/V2 10 صفحات مختلفة قليلًا (AI/Ask مكان Knowledge Graph). لا تستبدل routes دون مراجعة التطبيق. [المصفوفة](https://github.com/zla318699-sys/ASCEND-ENGINEERING-TOOLKIT/blob/main/docs/inspiration-analysis/SCREEN_BY_SCREEN_ANALYSIS.md)، [01](01_Phases_and_Review.md)، [02](02_UI_Design.md).

## 3. مقترحات قوية ليست اتفاق تنفيذ نهائي
- Living Design System بأوضاع Morning/Night/Deep Focus/Achievement داخل الهوية، Signature Motion، Cognitive Twin، AI Council (12 دورًا منطقيًا لا 12 API بالضرورة)، Knowledge Universe، Interactive Labs، Memory Intelligence، Mistake DNA، Teach Back، Sanctuary، Flow Engine، Exam Intelligence، Goal Navigator.
- Command Center، Universal Search، Voice، Canvas، Smart Notes، Source Guardian، Offline، Continuity، Teacher Studio، Institute Hub، Accessibility، Privacy Center، Performance Engine، Self-Evaluation. بعضها موجود جزئيًا وفق وثائق/صور، لا تعمم الغياب أو الاكتمال.
- 98 repo مرشح، 21 مهارة، 8 plugins، 19 MCP في محادثة وصف الأداة؛ لا تثبيت الكل. لقطة Toolkit main تحتوي 37 repo، 15 skill، 9 plugin، 11 MCP. PR #3 القديم اقترح 43 repo لكنه منفصل عن main. [لقطات الملفات](Reference_Snapshots/).
- خطوط للاختبار: Alyamama/Vazirmatn معلنان في التطبيق + Alexandria وIBM Plex Sans Arabic وNoto Sans Arabic وCairo كخيارات A/B. لا تغيير غير مجاز؛ اختبار الترخيص، WOFF2، الأوزان والنصوص المختلطة.
- 54 تطبيقًا/10 مصادر إلهام: reference only، لا نسخ screenshots/gallery/assets/code أو AI ingestion غير مأذون. تحقق الحقوق لكل أصل.

## 4. أهم التعارضات التي يجب ألا تُعاد إلى برومبت التنفيذ
| التعارض | الحل النهائي |
|---|---|
| «من الصفر» في build تاريخي مقابل أحدث طلب «تحسين وإصلاح» | حافظ على الموجود، لا rewrite، baseline محدد |
| «كل صورة واجهة» مقابل موافقة الست ثم مراجع لونية فقط | افصل layout/style/palette، حفظ 38 مرجعًا لا runtime، قرار explicit للتطبيق |
| حركة في كل عنصر مقابل جهاز ضعيف | حركة وظيفية lazy و2D fallback، قياس الضرورة |
| عشر موديولات مقابل 22/23 شاشة | عشر وظائف عليا وشاشات داخلها؛ لا routing اعتباطي |
| 54 apps مقابل 52 أو 64 | 54 +10=64 سجلًا، 45 صفحة عامة/19 وثائقيًا |
| n8n في plan قديم مقابل قرار استبعاده | لا n8n داخل ASCEND؛ عمل منفصل إذا طلبه المالك |
| «0 Canvas»/JPG مقابل 5 مشاهد بالكود | لا نقرر جودة/غياب حركة من صورة؛ اختبار GPU حقيقي |
| اختلاف الأدوار وأسماء الحسابات | RTL مصري ودخول بتسليم آمن ضمن النطاق، لا بيانات شخصية في الاختبارات |
| SKIP أو «التأسيس» تاريخيًا مقابل CI أخضر لاحقًا | لا تنقل PASS بين نسخ. [الحالة الراهنة](07_Current_State_and_Next_Steps.md) |
| برومبت مكتمل مقابل تطبيق مكتمل | البرومبت خطة؛ commit واختبارات قابلة للتحقق وحدها دليل الإنجاز |
