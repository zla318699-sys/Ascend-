# ASCEND STUDY — MASTER CRITIQUE & REDESIGN V3
**وثيقة نقد وتصميم تصحيحي وتنفيذ موحّد | 25 ديسمبر 2026**

**المهمة:** تحسين التطبيق القائم، وليس بناء ASCEND مرة أخرى. هذا الملف هو المراجعة والبرومبت التنفيذي الجاهز لإرساله لوكيل البرمجة؛ لا يتضمن تنفيذ أي تغيير في الإنتاج أو دمج PR أو نشرًا جديدًا.

---

## 0. قرار التصميم في جملة واحدة

**أحتفظ بروح V3 النباتية الفاخرة، لكن أعيد توزيع كل شاشة وفق وظيفتها، وأستعيد من V2 تدفق التعلم المنضبط، ومن Quiet Home الإخراج السينمائي، ومن Aurora Nova حيوية المختبر والرحلة المعرفية، ومن Cobalt تنظيم المصادر والمواد.** لا أخلط هويات هذه النسخ كما هي، ولا أعيد الألوان الصاخبة أو الـDashboard المتكرر. أثبت الوظيفة أولًا، ثم أجعل الحركة والمجسمات تساعد الطالب على الفهم.

### الخلاصة التنفيذية

- أفضل أصل في V3: مشهد النبات تحت القبة الزجاجية، ألوان sage/ivory/amber، الغرفة المصغرة لقصر الذاكرة، العربية المصرية، المحاكاة المرتبطة بالمفهوم، والتقسيم بين محتوى الطالب والمحتوى التمهيدي.
- أكبر خسارة: الصفحة تبدو هادئة أكثر مما هي مفيدة. الهيرو واحد تقريبًا في كل المساحات، وتكبر بعض البطاقات بصريًا دون معلومات تبرر الحجم. على الهاتف تُدفن الوظائف وراء التمرير. بعض الأرقام والنصوص الثانوية تحتاج وضوحًا أفضل.
- أكثر إصلاح ذي قيمة للطالب: **المسار المتصل: خطوة اليوم ← درس صغير من مصدر ← تجربة ← سؤال من الذاكرة ← تصحيح مستند إلى الدليل ← موعد مراجعة ← توصية تالية.**
- أكثر إصلاح ذي قيمة بصرية: نمط تكوين مستقل لكل نوع شاشة؛ اللون والمواد والـmotion tokens موحدة، لا قالب واحد.
- **لا تدّعِ أن التطبيق بلا أنيميشن أو 3D أو وظائف استنادًا إلى JPG.** الأرشيف يحتوي بالفعل صورًا لزوايا متعددة، نماذج محاكاة، محررًا، أزرارًا ومخططات. المستودع نفسه يوثّق تسجيلات وتجارب. المطلوب إعادة اختبارها وتحسينها، لا تأسيسها من الصفر.
- الأولويات P0 صحة ومنفعة وأمان، P1 الفخامة والملاحة والاستعمال اليومي، P2 التوسعات ذات القيمة المثبتة. هذه أولويات داخل تنفيذ واحد، ليست مراحل بناء مستقلة تتطلب إيقاف العمل عند كل مرحلة.

## 1. الأدلة وحدود المراجعة

### 1.1 ماذا تم فحصه بالفعل؟

- الأرشيف المرسل [ASCEND-all-images-2026-12-25.zip]([private chat link removed])، الحجم **74,383,355 بايت**، يحتوي **330 ملف صورة** (298 JPG + 32 PNG) في 11 مجموعة رئيسية؛ تم فك ترميز كل صورة وفحص سلامة ZIP، بلا ملف تالف.
- تمت معاينة كل الصور باستخدام لوحات مقارنة مرقمة حسب ترتيب الأرشيف؛ في V3 عُرضت 22 لقطة Desktop و22 Phone و9 styles و3 overview بحجم أكبر. الصور القديمة الطويلة ولوحات الألوان والـboards جرى فحص تكوينها العام مصغّرًا، **لا أدّعي قراءة كل كلمة دقيقة أو كل بكسل من الصور الطويلة**. بعضها لقطات مكررة أو مركبة، وليست 330 شاشة مستقلة. ملحق آخر الملف يربط كل ID بالمسار والحجم الأصلي لتكرار التحقق.
- 22 شاشة Desktop + 22 Phone متطابقة الاسم في المجموعة 01؛ بعض الملفات بطول 1700/2000px تنتهي قبل بقية الصفحة؛ لا نستنتج من ذلك أن بقية الوظائف غير موجودة.
- المحادثة الأصلية: [النقد السابق]([private chat link removed])، [التوجيه الشامل]([private chat link removed])، [طلب الملف]([private chat link removed]).
- قراءة مباشرة للمستودع الخاص [Ascend-](https://github.com/zla318699-sys/Ascend-) عند شجرة main ذات المعرف `7c742d8756eb0fad06e843291c77fdcb96586dba`: [README](https://github.com/zla318699-sys/Ascend-/blob/main/README.md)، [manifest web](https://github.com/zla318699-sys/Ascend-/blob/main/apps/web/package.json)، [إثبات V3](https://github.com/zla318699-sys/Ascend-/blob/main/docs/evidence/v3/README.md)، [المشكلات المعروفة](https://github.com/zla318699-sys/Ascend-/blob/main/docs/known-issues.md)، [مراجعة impeccable](https://github.com/zla318699-sys/Ascend-/blob/main/docs/reports/impeccable.md)، [أداء V3](https://github.com/zla318699-sys/Ascend-/blob/main/docs/reports/performance.md)، [الحركة](https://github.com/zla318699-sys/Ascend-/blob/main/docs/design/motion.md)، [مكتبات V3](https://github.com/zla318699-sys/Ascend-/blob/main/docs/reports/dependencies-v3.md)، وmanifest Storybook. هذه أدلة ملفات وتقارير موجودة، لا نتائج اختبار جديد في هذه المراجعة.
- [ASCEND-ENGINEERING-TOOLKIT](https://github.com/zla318699-sys/ASCEND-ENGINEERING-TOOLKIT) — سجل main وشجرة `14891ab539af3f863bbf942ad910a8d74cd9ba28`؛ [PR #3](https://github.com/zla318699-sys/ASCEND-ENGINEERING-TOOLKIT/pull/3) مفتوح Draft وغير مدمج عند التحقق، head `aad82d6e7d0f553b290674bf1e6f5c6d9bbf2c49`. قُرئت registries من هذا الـhead فقط دون أي تغيير.
- رابط التطبيق المنشور المرجعي: https://my-ascend-study.vercel.app/ . لا يوجد تشغيل مباشر موثّق في هذه المراجعة، ولا ربط مثبت ما بين deployment المحدد وكل لقطة أو شجرة الكود الحالية. لذا لا أطلق حكم إنتاجيًّا على UX runtime أو المعمارية أو الاختبارات من الصور.
- الأرشيف لا يحتوي الفيديوهات الأصلية؛ لا يجوز ادعاء مراجعتها هنا. التقارير الموجودة تشير إلى مراجع الفيديو والأدلة السابقة، وملف known-issues يذكر أن سابع فيديو لم يصل في تلك المهمة.

### 1.2 درجات اليقين

- **[صورة]** ملاحظة مرئية يمكن تحديدها برقم/اسم لقطة.
- **[مستودع]** نص أو تبعية أو تقرير قرأته فعليًا، دون إعادة تشغيله.
- **[اقتراح]** تغيير تصحيحي أو تصميم جديد يحتاج تطبيقًا وتجربة.
- **[اختبار]** فحص قبول يجب على الوكيل تشغيله على نسخة معزولة لاحقًا. لا تعني كلمة اختبار أنه PASS الآن.

### 1.3 أهم تصحيح للمراجعة السابقة

آخر تقرير ChatGPT وضع V3 عند 6.4/10 بصريًا. لا أعتمد ذلك كدرجة تقنية. أقيّم تحديدًا الفخامة المنضبطة، الأولوية، قابلية القراءة، خصوصية تكوين الشاشة، الهاتف، والوضوح التعليمي. التقرير الموجود في المستودع يدّعي نتائج تاريخية 18/20 في تدقيق قابل للقياس و31/40 في نقد الاستخدام بعد تحسينات V3؛ هذا لا يتعارض مع أن التصميم ما زال يحتاج إخراجًا بصريًا أفضل. تقريره نفسه يذكر Today طويلًا، عدم وجود مساعدة داخل التطبيق، عدم اختبار قارئ شاشة حقيقي. هناك أيضًا 123 إشارة low-contrast من detector، بعضها false positives؛ لا تُسمّى كلها فشلًا ولا تُعاد تسميتها نجاحًا دون قياس فعلي.

**مقياس قبول مقترح بعد الإصلاح (100):** جودة التعلم والدقة 25، التفاعل/الوظائف 20، UX الهاتف 15، الهوية والبناء البصري 15، الوصول 10، الأداء 10، النزاهة والأمان 5. لا تُحسب درجة إجمالية قبل الاختبارات؛ أي كشف مبكر للإجابة، تسرب بيانات أو فقد ملاحظات أو اختبار غير آمن يمنع القبول مهما ارتفع المجموع.

## 2. مقارنة الأجيال كلها: ما نحتفظ به وما لا نعيده

| مجموعة الأرشيف / الأعداد وIDs | ما يظهر في الصور | ما نستعيده بالضبط | ما نتجنبه |
|---|---|---|---|
| 01 V3 Figma، 56، 001–056 | 22 زوجًا من الشاشات، 9 أشكال، overview للمحرر والثيمات. ورق عاجي، أخضر عميق، نبات بقبة ومجسمات تعليمية مصغرة، rail عائم | الهوية الحالية، القصر، flow الأخطاء، تقسيم المحتوى، أزرار عربية قابلة للفهم | تكرار hero، watermark إنجليزي ضخم، بطاقات بلا كثافة مبررة، scroll مفرط |
| 02 V2 rooms Figma، 46، 057–102 | foundations/buttons/flows؛ 12 شاشة هاتف منظمة، 24 مثال light/dark لـ6 غرف؛ رسوم نباتية مسطحة | 067–078: onboarding اختيار غرفة، explain الرسم في نفس الدرس، recall ثم feedback، تصنيف المصادر، exam timer، إعدادات مختصرة. 057–061: tokens/components/flow | مساحات Desktop قليلة الاستخدام، flat plant كرمز وحيد، عدم استبدال V3 بالتصميم القديم |
| 03 V2 app، 40، 103–142 | ألوان قبة متعددة وزاوية kitchen/room، 3D تركيب PC وCPU وشبكة، 2D tables/steps وslider وأزرار | 104–105 pins + zoom؛ 106/112 مراحل التركيب؛ 113–117 exploded CPU وMAC table؛ 120–142 سلسلة المختبر لكل المواد، 118 محرر الملاحظات | مشكلات تثبيت التنقل فوق أجزاء من المختبر في بعض لقطات الهاتف (120/125/141/142)، حجم النص الصغير؛ لا تعتبر الصور دلائل على عمل التحكم أو صحة المنطق |
| 04 Quiet Home، 10، 143–152 | سلالم رخامية وكُرات، إضاءة day/night موجهة، CTA واحد، هاتف وDesktop | إيقاع سينمائي، نقطة تركيز واحدة، نموذج الدرج كتعبير اختياري عن أيام 1/4/7/14/30/60 | النص الرفيع فوق الظل، درجات سوداء تذوب في الخلفية، لون أزرق وحيد لا يطغى على Botanical، عدم تحويل كل صفحة إلى مشهد full-screen |
| 05 Aurora Nova، 32، 153–184 | mascot و11 حالة، ألوان زاهية، journey map، CPU 2D/3D، Focus، مختبر MAC بنفس الرسم والجدول | 154–155 و174/181: data/state بجانب visualization؛ 156–157 focus؛ 165/183 رحلة متصلة للمواد، 177/184 تلخيص الأداء، icons subject-specific | تشبع البنفسجي/السيان، بطاقات ملونة متساوية، تكديس الهاتف الطويل، mascot دائم يغطي المحتوى وحكاية إنجازات غير مثبتة |
| 06 Claude Code، 28، 185–212 | دخول ثنائي اللغة، اختيار معهد، انتهاء جلسة، تصميم system وطريقة مراجعة سلمية، أكثر من نسخة متشابهة | 191/195/205/210 مسارات المؤسسة/انتهاء الجلسة؛ 185/198 قائمة الحساب؛ 186/187/199 انتظام system؛ 188/189/190 empty حقيقي بدل نسب مختلقة | Home سطحي وبيانات فارغة بلا خطوة تالية؛ شريط محدود، Settings طويلة جدًا |
| 07 First Calm Prototype، 4، 213–216 | prototype هادئ ببطاقة استرجاع وعينة bilingual؛ labels بيانات تجريبية | بساطة prompt وtextarea + تقييم ذاتي بعد الإجابة؛ البعد عن الديكور المزعج | لا تستخدم عينة الأحياء/الفيزياء/الكيمياء كمنهج فعلي؛ ليست من المواد السبع، ولا نعيد القالب الفقير |
| 08 Cobalt، 56، 217–272 | light/dark 26+26، boards أربع؛ بطاقات المواد السبعة، tabs فصول/مصادر/فيديوهات/ملازم/أسئلة/اختبر نفسك، قوائم المصادر، الأداء والإعدادات | 219–225/232–238 و245–251/258–264: فصل المصدر والدرس وbank؛ 228/241/254/267: حالة لا بيانات بعلامة —؛ 229/242/255/268 إعدادات الحركة | تشبع theme، تكرار hero الأزرق، طابع طفل/مساعد يطفو فوق الواجهة، صفحات اختبارات فارغة تحتاج CTA استيراد مصدر |
| 09 Colour Trials، 29، 273–301 | لوحات V8–V13، warm/green/cobalt/berry/ocean، اختلافات day/night على نفس dashboard | اختبار الألوان على نفس الوظائف؛ 276–283 تنوع خامة دافئة/رمادية، 284–294 contraste ومقارنة هاتف | لا نعتمد 16+ مجموعة بلا حاجة؛ لا نستبدل بيانات progress برسم لوني، ولا تكرار palettes |
| 10 First versions، 27، 302–328 | V2 phase home/subject، حوارات إضافة فيديو وسؤال، progress، quiz/results، مراجعات، أداء؛ ألوان قوية ونسخ warm | 308–314 سؤال/إجابة/صفحة المصدر، إنشاء سؤال محدد، النتائج بعد submit؛ 315–316 قائمة المراجعات؛ 317–328 نصائح ونقاط قوة/ضعف | mascot يغطي بعض الـCTA؛ مفتاح ترجمة ظاهر `insights.level_unknown` في 317–319؛ أرقام demo على الشاشة، ألوان neon |
| 11 icons، 2، 329–330 | أيقونة A/إنسان مبسط على navy وglyph صاعد أزرق | اختبر أيقونة نبات V3 الحالية مقابل رمز صعود مبسط عند 16/32/48/192/512px؛ اختر أصلًا واحدًا ونسخة maskable | لا تخلط شعارين قديمين مع علامة النبات؛ لا تزعم تغيّر PWA icon قبل فحص manifest |

**أفضل مزيج عملي:** V3 Art Direction (المنتج) + V2 Rooms (التعلم والهاتف) + V2 App (functional labs) + Quiet Home (سينمائية وانتقاء المشهد) + Nova (التصور التعليمي، لا الثيم) + Cobalt (information architecture) + Claude Code (حالات الصلاحيات والجلسات). لا تستخدم النسخ السابقة كقوالب للتطبيق الجديد، ولا تنسخ Apple/Notion/Duolingo/Brilliant/Endel/Obsidian حرفيًا؛ استلهم منها الخامة وتنظيم المعرفة والتحفيز والتجربة والهدوء والروابط على الترتيب.

## 3. نقد V3 على مستوى النظام

### 3.1 الخامة والتباين

[صورة 001، 003، 009، 012] الخلفية قريبة من لون السطح، الظلال المتكررة ناعمة، ونص الملحقات صغير/رمادي؛ بعض البطاقات تحتوي مساحات كبيرة بلا معنى. في 005 و008 الأخضر الداكن قوي، وهو أنجح نقطة تركيز. لا تجعل كل شيء أخضر أو أبيض. اختر ثلاث طبقات معنوية: canvas هادئ، reading surface معتم، action surface بارز. أعطِ primary CTA لونًا ثابت الدلالة؛ amber يحجز للمعلومة المهمة/التقدم/اختيار موضعي، لا لكل زر. ظلال contact/ambient قصيرة وهادئة لا هالات ضخمة.

[اقتراح] بداية لوحة Sage Whiskers: canvas #EFF0E8، surface #FAFBF3، primary/deep #344E41، secondary #6B705C، accent #DDA15E. هذه القيم من الـtoolkit، نقرأ tokens V3 أولًا ولا نستبدلها بلا تحقق. نشتق onSurface/onAccent/error/warning/disabled من contrast وليس اللون بالعين؛ نحافظ على semantic roles داخل كل الثيمات.

[اختبار] WCAG AA: 4.5:1 للنص العادي، 3:1 للنص الكبير والعناصر غير النصية اللازمة لفهم الوظيفة، focus ظاهر دائمًا؛ اختبر الفعلي المرسوم فوق gradient/overlay وليس hex وحده. لا تسوّق low-contrast watermark كمعلومة؛ decorative فقط، aria-hidden.

### 3.2 Typography واللغة

[صورة 001/035] كلمة Switching الضخمة تزاحم المجسم؛ في 008/042 مدى التقدير يجذب العين لكنه يحتاج قراءة رقمية موثوقة؛ الأسماء العربية/الإنجليزية مختلطة. [مستودع] في V3 تم اعتماد Alyamama للعناوين والدرس، Vazirmatn للصغير، Atkinson Hyperlegible Next/Mono للاتيني والكود، وتوجد اختبارات للأرقام. **لا تُرجع El Messiri ولا تحمل خمسة خطوط أخرى افتراضيًا.** الاقتراح السابق IBM Plex Sans Arabic وNoto Sans Arabic وCormorant Garamond وInter وJetBrains Mono يبقى مجموعة A/B داخل Figma فقط لو ثبت تحسين، مع الاحتفاظ بميزانية الخط الحالية.

[اقتراح] H1 28–36px Desktop و24–30px Phone، H2 20–24px، body 16–18px للدروس، UI 14–16px على الأقل حيث يلزم، line-height عربي 1.65–1.9 للنص التعليمي. أرقام/كود ثابتة العرض عند الحاجة لا كل النصوص. اتجاه aria/dir صحيح للعربية، `bdi` للأسماء المختلطة، MAC/IP/SQL/VB/code/1:N تبقى في ترتيبها التقني LTR، والتوقيت والأرقام حسب اختيار المستخدم. Egyptian Arabic الطبيعي، لا ترجمة حرفية ولا مصطلح أكاديمي بلا تفسير مبسط.

### 3.3 نظام التكوين والتنقل

لا تأخذ «نفس الهوية» بمعنى نسخ عنوان/مجسم/كلمة كبيرة/بطاقتين كل مرة. اقصر hero الكبير على Today/Login وبعض نقاط الدخول. الصفحات العملية تعتمد toolbar compact، مساحة محتوى، لوحة جانبية اختيارية. Sidebar desktop rail ذو عناوين عند التوسيع: **مساحتي** اليوم/ذاكر/المكتبة/المراجعة، **التخطيط والتقييم** الخطة/الامتحانات/مستواك، **الاستوديو** المحاكاة/الخريطة/القصر/الملاحظات، **اسأل/الإعدادات**؛ الفصول بحسب الدور فقط. أصلي 13 item في اللقطة يمكن اختصارها بتجميعها، لا حذف وظائف. Phone 5 tabs: اليوم، ذاكر، المكتبة، المراجعة، المزيد؛ bottom sheet مفهرسة، بحث/command palette من كل شاشة؛ لا rail مصغر. شريط ثابت له safe-area وpadding يمنع حجب محتوى أو composer. ارجع في الـbrowser دون فقد تحديد أو موضع scrolling.

### 3.4 الهاتف

[صور 035–056] Today hero وحدها تشغل نسبة كبيرة من الجزء المرئي، وStudy وLibrary وExams وPlanner وLook Studio تتحول إلى أعمدة طويلة. الخريطة 047 تتجاوز العرض المرئي، و049 أفعال أسفل البطاقة قريبة من زر المحاكاة. Bottom nav يظهر فوق أجزاء من آخر الشاشة في لقطات طويلة؛ قد تكون لقطة full-page وليست defect runtime، لذا تحقق بعد تمرير فعلي. صمّم عند 320/360/390/412، tablet 768، desktop 1280/1440. أعلى هاتف 390×844 يجيب: الحالة الحالية + فعل واحد + عدد المهام المهمة. لا تثبت كل أزرار الدراسة في طبقة واحدة؛ استخدم sticky action واحدة وBottom Sheet للأدوات، مع اختبار IME Arabic + iOS/Android safe area + keyboard + 200% zoom. لا carousel أساسي لا يمكن الوصول إليه.

## 4. نقد الشاشة بشاشة: 22 زوجًا (Desktop / Phone)

**مفتاح:** IDs من الملحق. كل فقرة تذكر دليلًا مرئيًا ثم التغيير ثم شرط قبول محدد. تُعاد معاينة الشاشات داخل التطبيق الحقيقي قبل اعتبار أي عيب مستمرًا لأن Figma/screenshot قد تكون أقدم من الكود. المقترحات ليست ادعاء نقص الوظائف بالفعل.

### R01 — Today / Living Dashboard — 001 + 035 | P0/P1

**[صورة]** النبات تحت القبة ذو خامة جميلة، CTA «كمّل الدرس» واضح، خطة اليوم timeline ومراجعة 6 بطاقات وامتحان خلال 8 أيام ومؤشر زهرة الأسبوع. الهيرو على الهاتف مرتفع، ثم خطة كاملة قبل بطاقات أخرى؛ Desktop بطاقة «اللي حفظته» واسعة وفارغة نسبيًا. «راجع دلوقتي» و«كمل الدرس» و«شوف استعدادك» تتنافس؛ لا أستطيع تحديد الأولوية من مجرد التجاور.
**[اقتراح]** Living Bento: أعلى الصفحة هيرو منقسم (عنوان خطوة واحدة + سبب + وقت متاح + CTA؛ المشهد النباتي على الجانب أو thumbnail صغير على phone). تحته شريط مراجعات/امتحان/وقت اليوم، timeline يبرز الآن ثم "كل الخطة". بطاقة مادة مُصغّرة لا تتكرر. بطاقة جديدة فارغة مفيدة: استورد مصدرًا مصرحًا أو افتح درسًا تمهيديًا مُصنّفًا؛ لا 0% مزيف. النبات يعكس mastery الحقيقي (مشهد 3D لا يحمّل إلا عند الحاجة)، يمكن إخفاؤه.
**[اختبار]** 390×844 CTA والسبب والمراجعات المستحقة ظاهرون دون scroll كبداية؛ empty وseeded وoffline/overdue variants؛ تكرار attempt لا يضاعف growth/XP/review؛ استكمال يفتح نفس الجزء المحفوظ.

### R02 — Study / Study Hub — 002 + 036 | P0

**[صورة]** hero سويتش ونفس STP، ثم استوديو التعلم، أسئلة مخلوطة ودفتر الأخطاء، قوائم مواد؛ فراغ تحت إحدى الأعمدة، وعلى الهاتف تكرار CTA «ابدأ الدرس». هذا Hub وليس بيئة الدرس نفسها.
**[اقتراح]** تفريق "ذاكر" كمركز توجيه قصير يعرض جلسة جارية واحدة، الاختيار بين درس/تدريب/مختبر حسب أولوية، شريط مواد قابل للبحث. درس منفصل R15 Focus Workspace. أوقف تكرار hero بين Today وStudy. اعرض prerequisites والمراجعة الحرجة قبل البدء مع تفسير. لا أضيف قفلًا تعسفيًا.
**[اختبار]** طالب جديد يصل لدرس أو استيراد مصدر في ≤2 أفعال؛ طالب عائد يعود لموضعه في فعل واحد؛ كل بطاقة تنتقل للمحتوى الصحيح ولا تعيد تشغيل timer.

### R03 — Library / Knowledge Gallery — 003 + 037 | P0

**[صورة]** بطاقة Switching الداكنة تستهلك مساحة كبيرة، باترن يشغل الصفحة رغم بيانات قليلة، بطاقات تمهيدية السبعة أدناه برسالة واضحة «مش مأخوذة من ملفاتك». يوجد تكرار أسماء مثل Switching/شبكات 2 في dataset التجريبي؛ قد تكون مادة مستخدم مختلفة لا duplicate.
**[اقتراح]** toolbar بحث MiniSearch + فرز/فلتر subject, StudyGuide/Exams/ExamsSolutions وstatus (جاهز/يُقرأ/غير واضح/فشل). رموز مصغرة لكل مادة، وضع Grid/List، source drawer فيه اسم/صفحة/preview PDF.js/حالة OCR وربط الدرس، معالجة التكرار بالمُعرّف لا الاسم. افصل مواد المستخدم الموثقة عن introductory content، وتجنب أي رفع تلقائي جديد إلى طرف ثالث. مصغّر Switching ثابت بقيمة mastery ومعنى، لا بطاقة عملاقة.
**[اختبار]** البحث بالأسماء العربية/الإنجليزية وMAC يرد بالمواد المصرح بها فقط؛ index يتحدث بعد حذف/تعديل؛ فشل OCR لا يولد منهجًا؛ لا تسرب على تغيير المؤسسة؛ 7 مواد المتوقعة عند اتصال Study Library.

### R04 — Review / Active Recall — 004 + 038 | P0

**[صورة]** بطاقة «اشرح الهب بكلامك وبعدين اقلب»، textarea، CTA إقلب البطاقة، احتمال تذكر 72% (في اللقطة) ووقت متبقٍ. القراءة واضحة نسبيًا، لكن يوجد hero قبل السؤال وخيار «الكتابة اختياري».
**[اقتراح]** Main card واحدة بدون ديكور كبير، session counter (السؤال/الإجمالي)، التصنيف المصدر/الموضوع، submit أو «مش فاكر» قبل إظهار الحل؛ self-rating بعد feedback فقط. بعد الخطأ شرح قصير وتأجيل إعادة الاسترجاع إلى سؤال مختلف. احتفظ بالأسلوب من 070–074 بدل الاقتصار على flip. لا تقدّم نسبة ذاكرة دقيقة لمستخدم بلا أدلة.
**[اختبار]** الحل ليس في DOM ولا payload الموجّه للطالب قبل submit/skip المقصود؛ حالتا النجاح/الخطأ وتقييم الثقة حقيقيتان؛ duplicate offline sync لا يولد مراجعتين؛ جدول 1/4/7/14/30/60 افتراضي قابل للضبط.

### R05 — Exams & Readiness — 005 + 039 | P0

**[صورة]** countdown/hourglass و«بين 26% و60%» تقدير نطاق مع تنبيه أنه ليس درجة مضمونة، أوزان موضوعات وقوائم حالات بلا امتحان. الرقم كبير، توضّح المصدر بشكل جزئي، والأوزان تظهر كبطاقات عريضة.
**[اقتراح]** Exam Center: readiness summary + confidence/sample details + date، فصل "امتحان فعلي" عن "توقع الاستعداد"؛ category drilldown، إعداد timed/untimed، سؤال واحد، flag، resume، نتيجة مع rubric ومراجعة بعد التسليم. عدم كفاية الأدلة = «لسه محتاج بيانات»، ليس 0 أو تنبؤ مُطمئن. امتحانات أصلية من ملفات مصرح بها، تدريب مولّد معلّم بوضوح. حافظ على hourglass للمؤقت فقط.
**[اختبار]** server timer معتبر؛ لا تغيير الوقت بتعديل الساعة المحلية؛ auto-submit/refresh/offline يلتزم سياسة واضحة؛ عدم تسريب الحلول قبل التسليم؛ score fixture معروف؛ لا نشر واجب أو امتحان في الإنتاج أثناء التطوير.

### R06 — Week Plan / Smart Planner — 006 + 040 | P0

**[صورة]** "فاتتك جلستين"، أعمدة أيام الأسبوع كأكواب طويلة يظهر المخطط فيها، timeline وFocus timer. على mobile الجدول ضيق ثم قائمة طويلة؛ لا يظهر نص واضح للوقت المتاح لكل يوم في لوحة الأسبوع إلا بعد اختيار اليوم.
**[اقتراح]** calendar وظيفي 7 أيام مع ساعات متاحة/مخططة/فائض وdeadline، Agenda افتراضي على الهاتف؛ recovery اقتراح «نقل جلستين إلى الخميس» مع سبب وpreview قبل الحفظ؛ لا جدولة فوق سقف الوقت أو تضحية بالنوم. اختيار اليوم باللمس/keyboard، manual move وundo. Focus 25/40/50 أو حسب الإعداد.
**[اختبار]** fixtures لستة أيام عمل ويوم إجازة وسقف متغير، ضغط امتحان، جلسات فائتة وتداخلات، timezone Africa/Cairo، عدم تكرار task id، لا تتجاوز الفترات المتاحة، إعادة تخطيط بدون تعديل الماضي.

### R07 — Ask / Source-grounded Assistant — 007 + 041 | P0

**[صورة]** chat blank state مع 3 prompts، desktop محادثات كثيرة متكررة «يعني إيه جدول MAC؟»، subject selector وcomposer؛ النص يصرّح بأن الإجابات اقتباس من الملفات بلا نموذج متصل.
**[اقتراح]** حافظ على الصراحة. تبويب assistant سياقي في الدرس وليس chat عام فقط: اختصارات «وضح الجزء الحالي»، «وضح الفرق»، «هات المصدر»، «اسألني». Citation chips (ملف+صفحة) وsource drawer، قائمة history مضغوطة بعناوين ووقت، بحث وحذف بإذن واضح. إن لم يجد المصدر قل «مش موجود في مصادرك» واقترح استيراده؛ لا كشف إجابة سؤال نشط، لا fabricated tool phases أو roleplay AI. استخدم rules-first وfree model optional.
**[اختبار]** مع دليل/بدونه، مصدر خاطئ/ملف محذوف، prompt injection داخل PDF كمحتوى غير موثوق، refusal لفتح الحل أثناء امتحان، composer لا يختفي مع keyboard، history يقتصر على المالك.

### R08 — Your level / Data Studio — 008 + 042 | P0/P1

**[صورة]** نطاق درجة، نبات ورقي، heatmap، مؤشرات "محتاج شغل"، أخطاء ومقارنة معرفية. الهاتف يكرر بطاقات طولية؛ رسم «لو ما راجعتش» يظهر منحنى لا يكفي وحده لفهم الزمن مع RTL.
**[اقتراح]** أول شاشة تعرض ما تعلّمت، ما التالي ولماذا، وثقة estimate. chart واضح label/time direction/range؛ drilldown by subject→chapter→concept→evidence، جدول موازٍ للقارئ. plant رمزي مرتبط بالأدلة لا بديل البيانات؛ heatmap يوضح اليوم المحدد بالاسم/القيمة وlegend. استخدم Recharts الموجود؛ ECharts فقط لو احتياج مثبت.
**[اختبار]** fixture إجابات موزونة قابلة لإعادة الحساب، لا بيانات ≠ 0%، inverse RTL axes tested، chart وtable consistent، click/keyboard يفتح الخطوة من actual weak concept.

### R09 — Classes / Spaces — 009 + 043 | P0/P1

**[صورة]** كارت فصل واحد وعدد 3 طلاب و«غيّر المساحة»؛ فراغ كبير Desktop؛ create/join ظاهرين سويًا، الأدوار المختلفة مختصرة.
**[اقتراح]** مدير مساحات شخصي/معهد واضح دائمًا، role badge، حالة invitation، أقرب واجب وlast activity، create/join حسب permission؛ onboarding للمعلم والطالب منفصل. Empty state يقدم «انضم بكود» إن كان طالبًا بدل خلفية فارغة. لا يعرض محتوى مؤسسة في الأخرى.
**[اختبار]** طالب لا يرى أفعال الإدارة أو يقدر يطلبها من API؛ مستخدم متعدد المؤسسات يبدّل بدون stale cache؛ invalid/expired code لا ينشئ membership؛ اختبر IDOR عبر مؤسستين اصطناعيتين.

### R10 — Look Studio / Appearance — 010 + 044 | P1

**[صورة]** preview كبيرة واحدة بجوار grid 9 styles، ثم rooms بالأسفل؛ على phone المعاينة التالية تأخذ مساحة طويلة قبل اختيار style. الاختلاف بين glass/spatial/liquid يبدو في بعض الخيارات حدودًا/زرًا أكثر من فلسفة تكوين.
**[اقتراح]** واجهة ثلاث قرارات: room palette، style/layout، day/night/system. preview لحظي لخمسة surface states (Today، reading، form، chart، lab)، selector واضح؛ قبل/بعد ومراجعة contrast، زر «استخدمه» ثم حفظ وreset؛ Quiet/Performance/No Motion مستقل عن الجلد. لا تنشئ 108 CSS copies، compose semantic tokens.
**[اختبار]** كل 6×9×2 = 108 توليفات على مستوى tokens/components، عينة كاملة للشاشات مع الحالة الفعلية؛ preview لا يغير الحساب حتى apply؛ persists بعد reload، no flash، keyboard access، no motion fallback.

### R11 — Memory Palace — 011 + 045 | P1/P2

**[صورة]** أقوى تصميم مميز: غرفة isometric مصغرة بمطبخ وسرير وباب وdesk مع pins 1–5 وقائمة المفاهيم. الهاتف يحتفظ بالخريطة والقائمة، لكن نقاط البيت قريبة في مساحة صغيرة؛ عنوان «احفظ القصر» وحالة «لسه ما اتحفظش».
**[اقتراح]** سبع غرف اختيارية (واحدة لكل مادة) + غرف فصل عند الطلب، pins كبيرة بالترقيم والعنوان، السير بالترتيب أو teleport اختياري، ربط مفهوم بمكان من التأكيد، ارتفاع mastery يغير دليل المكان؛ أثناء الاختبار لا يكشف مفهوم المكان قبل الإجابة. حفظ/استعادة وتحرير ترتيب/undo. 2D plan/list كامل بنفس المحتوى؛ الكاميرا 3D ليست إجبارية. خذ من 104–105 zoom خاص بكل pin.
**[اختبار]** إنشاء وحفظ مكان، استعادته بعد offline/reload، walk→recall→feedback، no-answer-before-submit، لا layout overflow، كل pin reachable بالkeyboard وlist، WebGL denied لا يفقد أي وظيفة.

### R12 — Study Settings — 012 + 046 | P1

**[صورة]** tabs شكل/مذاكرة/حساب/بيانات، حقول مدة الجلسة والإتقان والمنطقة، طريقة شرح، toggles ومراجعة الأيام وتذكيرات. على mobile نموذج عمودي طويل وزر حفظ بعيد؛ درجات الإتقان غير موضحة بما يكفي.
**[اقتراح]** أقسام مختصرة مع وصف عملي لكل خيار، autosave فقط لو ضمان ومعه status/error أو زر حفظ ثابت؛ معاينة لمواعيد المراجعة 1/4/7/14/30/60 مع validation لأعداد صحيحة صاعدة، درجة الإتقان ليست درجة امتحان، فصل الإشعارات عن صلاحية النظام. احتفظ بlocale/timezone؛ رفض أي جدول يؤدي لضياع الدراسة. حساب/خصوصية/export/recovery sign-outs منفصلة.
**[اختبار]** validation للمواعيد غير الصالحة، save وcancel/undo، toggle reduced-motion يوقف motion المستمر دون reload، account/organization timezone correctly isolates.

### R13 — Concept Map — 013 + 047 | P0/P1

**[صورة]** رسم React Flow مسطح داخل مساحة كبيرة على Desktop وnode labels صغيرة، الهاتف يعرض branches خارج الجزء المرئي. يوجد «اطوي الفروع»، «ورّي 9 نقط ضعف»، «المفاهيم كقائمة»، zoom controls. اللون الأحمر للمحتاج شرح متكرر.
**[اقتراح]** Knowledge Graph عملي: fit-to-screen مع hierarchy حسب prerequisites، selected node drawer يوضح دليل المفهوم والدرس والسؤال، filter ضعيف/متقن/لم يُدرس مع icon/text لا اللون وحده؛ mobile default tree/list أو overview + pan/zoom opt-in، search وfocus selected. الروابط تعبر علاقة موثقة (متطلب سابق/مرتبط/خلط)، لا graph decorative. لا تحوّل التقنية إلى 3D بلا سبب.
**[اختبار]** البحث بالعربية/English، zoom/pan مع touches دون تمرير أفقي للصفحة، جميع nodes بقائمة يمكن الوصول لها، filter يعكس البيانات، graph cycle/performance وsource links.

### R14 — Subject lessons — 014 + 048 | P0

**[صورة]** تبويبات الدروس/الامتحانات/الخريطة/الأسئلة، شريط واضح أن الدروس تمهيدية وليست الملفات، progress segments و«ذاكر تاني/كمّل الدرس» متماسكة؛ القوائم متشابهة وتفتقد نظرة على المصدر والـprerequisite.
**[اقتراح]** study roadmap مرتبة بما سبق وما التالي، حالة درس/جزء، مدة تقديرية، evidence source badge (introductory أو StudyGuide page)، أسئلة مبنية على الامتحانات بعد الفهم. إمكانية resume من موضع معين وليس فتح من البداية. تعديل الشرح action للطالب/المعلم حسب الصلاحية؛ حفظ الأصل + نسخة معدلة.
**[اختبار]** الاسم الطويل يظهر كاملًا عند 320/200%، completed ≠ درس محفوظ بلا recall، مصدر مفقود لا يوصف كمنهج، progress متزامن مع events.

### R15 — Lesson / Immersive Focus Workspace — 015 + 049 | P0 (أعلى قيمة)

**[صورة]** Focus كامل مع progress bars، عنوان Root Bridge، 4 سطور شرح، «مثال» في شريط بلا مثال مُفصل ظاهر، mnemonic «في STP الأقل هو اللي بيحكم»، disclaimer تمهيدي، CTA «شوفها شغالة»، «فهمت، اسألني»، «اشرحها بطريقة تانية». على الهاتف الأفعال ثابتة بجوار مكان المحاكاة؛ النص يقرأ بشكل جيد إجمالًا لكن mixed terms. اللقطة لا تثبت عمل الـ15 خطوة.
**[اقتراح]** Desktop: upper compact progress، reading pane مركزي 56–72 حرفًا تقريبيًا للسطر حسب العربية، split view PDF page/visual experiment اختياري، قائمة أجزاء ونوتس collapsible؛ الهاتف: chunk واحدة، tabs «الشرح/التجربة/المصدر» بالتزامن لا scroll لا نهائي، زر فهمت بعد جزء قصير. شرح من الصفر: مصطلح، مثال، رسم، سؤال استرجاع دون الحل، feedback محدد، تشخيص، سؤال ثانٍ، ثم ربط بالجزء السابق. حافظ على «اشرحها بطريقة تانية» وليس نسخ نص آخر. لا تنتقل لمفهوم جديد قبل محاولة فعلية أو skip explicit. عند الخروج احفظ الموضع.
**[اختبار]** synthetic Root Bridge بمستوى beginner، سؤال تعادل priority، تحقق عدم تقديم الإجابة من Ask/DOM/API؛ بعد إجابة خاطئة «أعلى priority» تصحح أقل Bridge ID وتعرض المصدر؛ replay event id لا يضيف XP؛ reopen restores. لا عرض لمصدر حقيقي بلا إذن.

### R16 — Mistake Notebook — 016 + 050 | P0

**[صورة]** سجل Access، foreign key، table… مع open statuses و«صلّحها دلوقتي»، تصنيف سبب/إجابتين صحيحين، mobile filter + chart ثم قائمة طويلة. «شوف السؤال والحل» يمكن أن يفيد مراجعة الماضي لكنه قد يكشف سؤال إعادة الاختبار لو لم يفصل النظام بين الحالتين.
**[اقتراح]** Mistake DNA (سبب: نقص أساس/خلط/نسيان/قراءة خاطئة/عدم إجابة، لا تشخيص شخصي)، cluster حسب concept، فرز أشد أولوية، مقارنة بين مفهومين مع مصدر، علاج قصير ثم سؤالين مختلفين، تاريخ قبل/بعد. لا عقاب أو ألوان مفرطة. حل الماضي بعد انتهاء المحاولة فقط.
**[اختبار]** خطأ واحد يُربط بدليل، تكرار سؤال واحد لا يصلحه، سؤالان distinct صحيحان يغيران الحالة حسب القاعدة، filter/count consistent بعد sync، لا تخمين سبب من غير دليل.

### R17 — Learning Studio — 017 + 051 | P0/P1

**[صورة]** مجموعة «ليك دلوقتي» + مجموعات Switching/Processors/Computer services؛ icon line-art واضح، لكن نفس محاكاة تظهر في التوصيات وفي القائمة، mobile طويل جدًا. CTA لكل مختبر غير بارز كفاية في gallery.
**[اقتراح]** Interactive Lab Launcher: filter المادة/مدة/هدف/2D أو 3D، featured experiment واحد مرتبط بنقطة ضعف، cards compact ثم categories collapsible، إظهار prerequisites و«جرّب الآن». ثنائية modes من نفس model، لا مشهد منفصل بلا تزامن. لا تقييم منهجي للمحاكاة العامة إلا بعد ربطها فعليًا بمصدر معتمد؛ حافظ على disclaimer الموجود.
**[اختبار]** اختيار الفرز/المادة يعمل، عدم تكرار catalog IDs، فتح مختبر مناسب في ≤2 actions، يعمل كل من 22 تجربة الموجودة وفق مصفوفة مختبرات واختبارات fixtures.

### R18 — Simulation — 018 + 052 | P0

**[صورة]** مثلث SW1–3، نجمة root وlegend، timeline/play/speed وdropdown priorities + قطع الكابل. أهم ملاحظة محددة: الأرقام المرسومة داخل العقد 32768:0A/0B/0C، بينما اختيارات الـpriority الظاهرة 24576 للثلاثة؛ قد يكون frame قديمًا قبل التطبيق أو stale UI، لكنه **تعارض مرئي يستحق اختبار state synchronization**. كذلك «توقع الأول» مع ظهور التفسير بالفعل في هذه اللقطة؛ لا نستنتج أن وضع التوقع فاشل، قد تكون اللقطة في وضع الشرح.
**[اقتراح]** split lab: الرسم واسع + control panel، mobile sticky step controls مع bottom sheet للمتغيرات، replay/pause/reset/single-step وspeed وwhy لكل event، legend واضحة للحالة، MAC/Bridge IDs ومخرجات بنفس state snapshot. توقع قبل تشغيل الحل في prediction mode؛ show result بعد attempt؛ يمكن switching بين schematic 2D و3D عند الحاجة فقط.
**[اختبار]** 3 switches/VLAN واحدة بمقاييس priority مضاعفات 4096 (مثال 24576 و32768) وMAC مرتبة صاعدة: أقل BID يفوز؛ tie→أقل MAC؛ قطع رابط يحدّث graph وports حسب scenario المحدد؛ restore يعيد baseline؛ snapshot الرسم والمحددات وlegend والمعنى متطابقة، لا infinite replay/loop. افصل 802.1D التعليمي عن RSTP ولا تدّعِ تمثيل كل variants دون اختبار.

### R19 — Teacher class — 019 + 053 | P0

**[صورة]** فصل باسم تجريبي وثلاثة طلاب، جدول تقرير ونسب إتقان وأصعب موضوعات وواجبات draft/publish/delete؛ على mobile كل طالب نصوص معلوماتية متكررة؛ ذُكر أن محادثات وملاحظات الطالب خاصة.
**[اقتراح]** Diagnostic Studio للمعلم: قائمة طلاب ذات row summary، weak concepts، assignment create/draft/preview/published، filter لمَن يحتاج مساعدة، report accessible وexport محدود؛ actions وفق teacher role وsoft confirm للأثر. لا تكتب ملاحظات الطالب الشخصية أو AI chats في التقارير.
**[اختبار]** RBAC على الخادم، student A لا يرى student B، معلم خارج الفصل لا يصل، لا نشر فعلي بتجربة؛ draft publish workflow في demo sandbox فقط؛ إحصاء الصف aggregate correct وخصوصية صغيرة sample.

### R20 — Sign in — 020 + 054 | P0/P1

**[صورة]** مشهد نبات ورسالة «سجّل دخولك وكمّل» وemail/password/نسيان كلمة المرور. Mobile مشهد مناسب لكنه يستهلك مساحة مفيدة عند keyboard. النسخة الأقدم Claude Code تصرح بأن المعهد ينشئ الحسابات؛ V3 تظهر «اعمل حساب». السياسات قد تطورت؛ لا تخلطهما.
**[اقتراح]** حافظ على plant hero لكن اختصره على الهاتف low-height؛ email/password manager/autofill/show/hide/enter؛ حالة تحميل وفشل network وinvalid credentials بلا كشف وجود الحساب، password reset وفق التنفيذ الحقيقي (التقرير يقول recovery code لا إرسال بريد)، onboarding optional ثم اختيار الغرفة بعد الدخول؛ دعوة مؤسسة منفصلة عن التسجيل الشخصي.
**[اختبار]** حساب اصطناعي valid/invalid، keyboard navigation وfocus، password recovery safe، session expiration screen من 195، PWA install على Android، لا fake login/credential exposure.

### R21 — Break / Calm Focus — 021 + 055 | P1

**[صورة]** دائرة ticks وخامة زجاج في الوسط، وصف «كملت 25 دقيقة، خمس دقايق بعيد عن الشاشة»، زر نكمل وخطوة تالية. تصميم جيد ومميز بالفعل؛ لا حاجة لمزيد من cards.
**[اقتراح]** احتفظ بالهدوء. رقم الوقت أكبر وpause/skip واضحة، ambient breathing اختياري (4/6 ثوانٍ وفق motion docs)، صوت اختياري مغلق افتراضيًا وأصول مرخصة إن أُضيف، لا autoplay؛ استمراريته لا تساوي بقاء الشاشة شغالة؛ لا عقاب لتخطي الراحة.
**[اختبار]** timer يحسب من deadline موثق، resume بعد background/reopen، reduced motion static يظل يعرض الرقم، لا صوت بلا طلب.

### R22 — Page not found — 022 + 056 | P1

**[صورة]** عنوان «مفيش صفحة هنا» وCTA «روح لليوم» في زاوية Desktop، phone محتوى صغير أعلى مساحة كبيرة. التعافي موجود، ليس صفحة فارغة تمامًا.
**[اقتراح]** استعادة سياقية: رجوع حيث أتيت، اليوم، بحث في المحتوى؛ مع عدم كشف اسم object غير مصرح به. تصميم centered editorial صغير وليس hero كامل؛ رسمة V3 مناسبة.
**[اختبار]** route غير صالح، removed/unauthorized item يمنح رسالة مناسبة؛ العودة لا تفقد state؛ PWA deep link وback works.

### R23 — Notes / editor (ملاحظة إضافية مستقلة) — 032 + 118 | P0

**[صورة]** محرر dark phone عربي/English مع toolbar H2/H3/B/I/link/list/highlight/checkbox، ولقطة Desktop محرر مع قائمة notes. لقطة dark تشير إلى «محفوظة على الجهاز وبتتبعت». لا نعتبر TipTap غير موجود: manifest V3 يتضمنه.
**[اقتراح]** note editor مربوط بconcept/source/page، Autosave status (device/sync/error/conflict) واضح، split view أو bottom sheet في الدرس، command palette للربط، keyboard-safe caret وRTL/LTR direction لكل فقرة، soft delete وundo، export JSON/Markdown حسب طلب الطالب، sanitization. لا paid editor cloud أو collaborative backend دون حاجة.
**[اختبار]** كتابة عنوان مختلط ونقاط وجدول ورابط، Android IME وpaste/undo/redo، offline edit ثم sync، تعارض نسختين يحفظ الاثنين، لا loss عند reload/logout؛ المدرس لا يرى ملاحظات الطالب الخاصة.

## 5. Look Studio — تسعة أشكال × ست هويات × إضاءة

### 5.1 تقييم استرشادي بصري للأشكال

الدرجة التالية **ذوقية للتكوين المصوّر** من 10، لا تعبر عن الأداء أو جودة كود أو درجات WCAG. جميعها تُبقي الوظائف نفسها؛ الهدف أن يتغير تصميم الخامة والإيقاع والتكوين، لا فقط لون الزر.

| الستايل والمرجع | رأيي في اللقطة | التعديل المطلوب |
|---|---|---|
| 023 Botanical Luxury | 8/10، أكثر انسجامًا مع التعلم، القبة والأخضر الدافئ ممتازان، لكن الأسطح شديدة الشحوب | الافتراضي: ivory واضح، أخضر غني، bronze المتزن، عمق مختار + ترتيب CTA |
| 024 Glassmorphism | 6/10، الكرات خلف panels تعطي عمقًا لكن شفافية واسعة وقراءة ثانوية أصعب | طبقتان فقط بوضوح، blur على tray/router لا مساحة النص، opacity fallback |
| 025 Spatial UI | 5/10؛ يشبه الزجاج الداكن مع ظلال مختلفة | مساحات عمل مستقلة، z-layer حقيقي في drawer/dialog/inspector وليس distortion؛ لا تحول نصوص القراءة إلى perspective |
| 026 Liquid Glass | 5/10؛ pill وoutline لامع لكن شبه Spatial | المادة تكون واضحة على عناصر interactive محدودة، rim/highlight responsive، الخلفية opaque في القراءة، لا تقليد علامة تجارية |
| 027 Bento | 7/10، أوضح اختلاف: hero منقسم dark/amber وكتل متباينة | grid معنى لا مجرد مستطيلات، كثافة تحكم بالـarea و3 مستويات أهمية؛ amber أقل |
| 028 Clay | 6/10، soft shadows ملموسة لكن surface وفرة الانتفاخ | تمييز pressed/focus/disabled، inner shadow خفيف، لا low contrast |
| 029 Maximalism | 5/10، نقوش محيطة وعناوين تكاد تتنافس | اختياري في Home/Look فقط؛ canvas هادئ للدرس، تدرج pattern حسب الوسائط، إيقاف الصور على Quiet |
| 030 Neo Brutalism | 6/10، حدود سوداء وشكل دعامة يميز البطاقات | جرأة typography وflat surface؛ غير افتراضي، لا حدود على كل عنصر ولا double nesting |
| 031 Soft Realism | 6/10، مجسم جيد لكن SWITCHING ضخمة ومكونات متلاصقة مربعّة | توظيف material/lighting/soft depth على object واحد، مساحة بيضاء وتوازن نص الحاسب؛ لا watermark كبير |
| 033–034 overview | يوضح مزيج palette/style light/dark، لكن board صغير لا يصلح لاختبار كل زوج | نحافظ على كل الأشكال، نختبر 108 combinations (6×9×2). شاشة كاملة phone/desktop على الافتراضي وعينة ممثلة على باقي التوليفات، tokens test شامل |

**القرار:** Botanical العام مع Bento على Today، Liquid Glass خفيف للـnavigation والتحكم، 3D Soft Realism للمشاهد التعليمية، Spatial للـworkspace ومساعد سياقي. كل الأشكال التسعة داخل Look Studio؛ لا تصبح كل صفحة خليطًا من كل أشكالها، ولا نعيد Maximalism في Focus Mode.

### 5.2 الهويات الست الفعلية

من الصور 079–102، 033 و103/107–110، ومن `design-tokens/palettes.json` بفرع الأدوات. قيم light التالية **مرجع مسجل** وليس بالضرورة مطابقًا لكل token في التطبيق الحالي. يجب قراءة ADE الفعلي وقياس الألوان بدل استخراجها من JPG compressed.

| Room | خلفية | سطح | نص | accent / secondary | قرار |
|---|---|---|---|---|---|
| Sage Whiskers | #EFF0E8 | #FAFBF3 | #344E41 | #344E41 / #DDA15E | الافتراضي Botanical؛ زيتوني عميق ونحاس |
| Snow White | #F7F2E8 | #FFFBF6 | #38424E | #99576D / #C9D5DF | وردي muted وثلجي؛ dark navy وليس عكس الأبيض |
| Cream Fur | #F5EBDD | #FFF9F0 | #352A29 | #795846 / #E8D2B5 | خامة ورق دافئ، بنّي نص واضح |
| Kitten Caramel | #F3E7D3 | #FFF9EF | #584431 | #866344 / #D9B98C | caramel بدون مبالغة في اللون الأصفر |
| Coffee Brown | #EDE0D1 | #FFF8F0 | #3B211A | #80513A / #D8B28F | داكن أعمق، مشهد حقيقي بالخشب/نحاس |
| Ocean Granite | #EFF1F0 | #FCFBF9 | #354B55 | #435B66 / #F4C2B2 | slate/rose هادئ، تجنب تداخل النص الوردي |

من صور V2 rooms لكل هوية نبات مختلف بصريًا، بينما 103–110 تعرض اختلاف لون الإناء والإضاءة في نفس family. نحتفظ بتخصيص الإضاءة والمادة والأيقونة والنبات لكن الدلالات الوظيفية ثابتة؛ خطأ ليس لونًا مختلفًا حسب المزاج. dark variant لا تُشتق بعكس ألوان light؛ ADE dark tokens وcontrast. الاستايل مستقل عن اللون وعن reduced motion.

## 6. ASCEND Motion Engine — حركة وظيفية حية وليست ديكورًا

**[مستودع]** `docs/design/motion.md` يوثّق حركات قائمة: shared element، springs، review flip، growth، map branches، sheet enter/exit، feedback، progress، lab playback، 3D/camera وbreathing. لا تضف نسخة ثانية من المحرك. زد جودة التنفيذ، اختبر التنقل حتى لا يتأخر التعلم. micro/macro 110–240ms ADE؛ الحركات التعليمية trace/reveal/unfurl أطول عند الطلب، ويمكن تسريعها/إيقافها. ملاحظة: وثيقة ADE تسمح spring object 616ms وtrace 480/900/1200ms؛ وليست كل هذه الحركات ضمن UI transition القصير.

| الحدث | الحركة | سلوك عدم الحركة وشرط القبول |
|---|---|---|
| Button/tab/filter | لون/ضغط 110–160ms، selected mark glide، focus واضح | لون/selected state آني، بلا layout shift أو نقرات ضائعة |
| Navigate from subject card to lesson | shared element للعنوان/الأيقونة فقط + 200–240ms transition | route وترويسة تظهر فورًا، back restores |
| Modal/Bottom Sheet | position enter/exit 160–240ms، focus trap | آني/opacity خفيف إذا سمح الإعداد، focus return وEscape |
| Review flip/Quiz feedback | 2D flip أو reveal قصير بعد submit فقط | answer آني بعد محاولة، screen reader announcement دون إزعاج |
| Plant growth | growth من milestone موثق، لا idle animation | static snapshot وlabel للتقدم؛ لا إعادة تشغيل كل زيارة |
| Planner fill/chart | تغيّر قيمة من event حقيقي، لا fake count-up | قيمة/جدول نصي فوري، لا إخفاء data عند no motion |
| Map graph | عند expand فقط، traced path للمفهوم المعني | visible full nodes/list، لا أعمدة ثابتة متحركة |
| Lab step | frame ينتقل على link، bus/value أو row highlight حسب simulation state | pause/seek/step; الحالة نفسها كصورة أو نص |
| Memory Palace | camera إلى pin اختياري، لا animation عند motion off | focus/list navigate، لا ضياع orientation |
| Break | optional slow breathing 4s/6s؛ لا تشغيل صوت تلقائيًا | دائرة ثابتة ورقم الوقت، skip/pause متاح |
| Ask/file | loading glyph حقيقي مرتبط بطلب حقيقي، لا invented stage | نص "بيبحث في المصادر" أو "جاري القراءة"، timeout/retry |

- استخدم Motion/CSS الموجودين أولًا وtokens في ADE. React Spring بديل فقط في object physics عندما يثبت اختبار أن Motion لا يكفي. لا runtime مزدوج لنفس effect. Lottie فقط لرسوم تعليمية vector أصلية صغيرة عند إثبات قيمة؛ SVG/CSS أولًا. Three.js/R3F/Drei لا تحملهم shell or Home before first render؛ استخدم demand render وlazy chunks، إيقاف RAF/animations offscreen/background، dispose geometries/materials/textures/listeners، DPR cap حسب الجهاز.
- [مستودع] V3 وثّق hairline وthinking-orbs وborder-beam وTransitions.dev (recipes) وaffectUI card وOpal Loop. حافظ على هذه الاستفادة بدل تكرارها؛ راجع `docs/reports/dependencies-v3.md`، والتراخيص الخاصة بالأجزاء (بعضها يسمح داخل المنتج لا إعادة توزيعه كحزمة)، لا Pro ولا telemetry ولا paid libraries. لا تخلط شكل thinking loader بمراحل غير حقيقية. 
- لا motion يوقف القراءة أو يشتت امتحانًا/سؤالًا. no audio by default. ما يتغير من معلومات ينتج نصًا/ARIA live مناسبًا لا يعتمد على اللون أو الحركة.
- وثّق before/after videos من بيئة اختبار اصطناعية، لا تستخدم صور المستخدم أو ملفات دراسته في تسجيل علني.

## 7. منظومة التعلم التفاعلي: تحسين الموجود بدل اختراع 22 محاكاة من جديد

### 7.1 العقد الموحد

الواجهات قد تمثل 22 simulations في Studio؛ التقرير من المستودع يذكر 22 موجودة، واللقطات السابقة تعرض أجزاء من هذه المجموعة. يجب فحص registry الحالي وتحديد كل سيناريو موجود. نريد **محركًا نقيًا deterministic** وأدوات متعددة فوقه، لا نسختين من منطق 2D/3D.

```text
Authorized Source / explicit Introductory dataset
     ↓ verified concept + source/page + learning objective
Simulation model: version + schema + fixture
     ↓ deterministic step/reducer(initial state, learner action)
Trace: {stepId, state, explanation, observations, legal actions, questionRef}
     ↓ synchronized SVG/React Flow/table AND optional Three/R3F
Prediction -> submit/skip -> feedback + source -> LearningEvent (idempotent)
     ↓ mastery update, error type, next due review
```

أي animation، electrical circuit illustration، query أو state change يشتق من نفس state؛ لا state منفصلة تتحكم في الرقم المعروض. اربط trace بمفهوم ومصدر؛ fixture تجريبية تُصرّح «محتوى تجريبي، ليس من المنهج». زر التوقع يُخفي النتائج المسبقة، اختر action ثم commit ثم reveal؛ simulation آزاد/حر يعطي explanation بدون ادعاء mastery.

### 7.2 مختبر كل مادة (صور واضحة قديمة يجب ألا نفقدها)

| المادة | دليل صور موجودة | الأفضل في V3 المحسنة | Gate منطقي |
|---|---|---|---|
| Switching | 116–117 network 3D، 120–121 VLAN، 126–129 MAC/frame/STP/port states، 018/052 | network schematic أو 3D اختيارية + MAC table + event log؛ source/dest/port/VLAN وBID؛ حفظ scenario، predict-first، قطع الرابط وstep reset | unknown unicast flood سوى منفذ الدخول داخل VLAN فقط، source MAC learns وknown unicast الصحيح، النقل بين VLAN ممنوع دون routing مصرح، STP tie deterministic، no duplicate loops |
| Processors | 113–115 exploded + CPU registers؛ 122 cycle، 130 lab | fetch/decode/execute، ALU/CU/PC/IR/ACC/memory، trace بسطر ومخزن، أجزاء 3D قابلة للفتح أو 2D map | fixture LOAD/ADD/STORE ينتج قيمة معلومة، stepping/back/reset يعيد state، حدود عمليات غير مدعومة برسالة |
| Computer Services | 106/112 PC build، 123 inside، 131/133/142 faults | الافتراضي 2D exploded، optional 3D تركيب قطع، تشخيص أعطال افتراضية باختيار آمن وترتيب منطقي | model القطع المطلوبة، dependency order، سبب فشل افتراضي وعدم السماح بتجربة خطرة على جهاز حقيقي؛ assert all required قبل «تشغيل» |
| Databases | 124 JOIN، 137 SQL Lab، 138 ERD، 139 normalization، 140 transactions | جداول + operator pipeline + explanation، ERD 1:N، constraints/normal forms، transactions مع concurrent synthetic states | SELECT/JOIN/HAVING expected rows وNULL semantics، rollback/correct isolation، sandbox dataset فقط، لا أوامر SQL على قاعدة الإنتاج |
| Visual Basic | 132/141 lab؛ conditional code + variables | editor LTR داخل RTL، step/run/trace inferred supported subset؛ اذكر ما لا ينفذ وما يحتاج compiler مستقل | cases If/Else/loop وفق subset؛ compile/parse failure by line، time limit، منع I/O/exec غير المصرح وعدم الادعاء بتشغيل VB كامل |
| Windows Systems | 134 path، 135 scheduling، 136 permission | virtual files/process/scheduling/permissions، no actual OS calls؛ case-based tasks | permission combinations صحيحة حسب نموذج موثق وexplicit deny، file path normalize، process schedule fixture |
| Technical Reports | 125 report parts، 032 editor | drag أو keyboard move للجمل إلى الأجزاء، editor template، rubric بالمعايير والمصدر، feedback بالنص؛ 2D أولًا | ترتيب intro/method/result وفق المصدر لا اعتباطي، drafts offline، feedback cites actual criteria، export لا حذف |

الرسوم تُظهر نماذج مبسطة ولا تُستبدل بها الحقيقة التقنية أو المعمل الفعلي. اطلب مراجعة المحتوى من المعلم أو مستند مرجعي قبل اعتبار محاكاة عامة سؤالًا امتحانيًا. 
**Demo V3 acceptance slice:** طالب اصطناعي يقرأ شرح STP صغير مع مصدر تمهيدي معلّم؛ يحدد Root Bridge أولًا، ثم يمثّل SW priorities وMAC، يجيب سؤالًا من الذاكرة، يرى التصحيح والسبب، تحفظ محاولة واحدة، تظهر مراجعة وفق القاعدة، يتاح نفس النشاط بلا WebGL. لا تنتقل إلى تحسين 3D لجميع المواد إن انهار هذا المسار.

## 8. ASCEND Intelligence: الأنظمة الذكية والإضافات المتفق عليها

كل اسم هنا يمثل مسؤولية واضحة، لا إنشاء microservice جديد لكل اسم. اشتغل على الخدمات والموديولات الحالية، rules-first، لا اعتماد أساسي على AI. المخرجات تأتي من بيانات الطالب المعتمدة فقط؛ لا نموذج خارجي مدفوع، ولا إرسال ملفات خاصة إلى نموذج دون تفويض. استخدم مزودًا مجانيًا فعليًا إن كان متاحًا ومسموحًا، وإلا fallback محلي deterministic.

| النظام | مدخلات → مخرجات | شرط قبول |
|---|---|---|
| ASCEND Brain / AI Study Director / Learning GPS | خطة الطالب، deadlines، prerequisites، mastery وdue reviews → next action + reason + estimate | نفس input → اختيار متكرر مفهوم؛ user override؛ لا تخمين ساعات جديدة |
| Cognitive Twin / Cognitive Profile + Mastery Engine | LearningEvents وattempts وrubric evidence → per-concept mastery, uncertainty, timestamp | لا درجة من غياب البيانات؛ قاعدة قابلة لإعادة الحساب. لا تشخيص طبي/شخصي |
| Mistake DNA + Confusion Detector | دليل الخطأ، السؤال، مفهومين محتملين → سبب مع proof، remedial prompt | لا سبب مبتكر؛ سؤالان مختلفان لإصلاح خطأ عند تحقق الشرط |
| Knowledge DNA / Knowledge Graph | ملفات وصفحات، concepts، prerequisites، links، أسئلة → graph | مصدر لكل عقدة/علاقة تعليمية؛ منع mixing بين المؤسسات |
| Exam Intelligence | أسئلة أصلية مفهرسة من Exams/ExamsSolutions + attempts → تكرار المواضيع وأوزان موصوفة ومدى استعداد | مصدر/سنة/صفحة، coverage/sample size؛ estimations لا ضمان نتيجة أو أسئلة مستقبلية |
| Forgetting Predictor & Smart Revision | last recall, ratings, interval, failure → موعد مراجعة مفسر | 1/4/7/14/30/60 baseline؛ إذا adaptive فيستخدم version واضح، اختبارات due dates وtimezones |
| Adaptive Tutor / Adaptive Difficulty | استجابة learner وتصحيح موثّق → مثال بسيط/تشبيه/سؤال مناسب/شرح بديل | لا تقدم دون إجابة أو skip مقصود؛ no reveal، لا تغيير منهج من AI؛ يبدأ بمثال وشرح كأنه طفل 10 سنوات عند الطلب |
| Source Guardian / Source Verification | claim + file/page/excerpt → supported/unsupported/conflicting | missing source = explicit unsupported; generated text لا ينسب للكتاب؛ PDF prompt-injection لا يغير الأذونات |
| Study Recovery | missed task + available time → اقتراح إعادة توزيع قبل التأكيد | لا يتجاوز سقف الوقت، لا ضغط يوم غير متاح، حفظ خطة تاريخية |
| AI Arbitration | اختيارياً إجابتان من مزودين متاحين ومسموحين → اختلاف/توافق + فحص المصدر | لا ادعاء إجماع إن أحد النموذجين فشل أو غاب، لا تكلفة خفية، مصدر يحسم التعارض |
| Personal Knowledge Vault | note + source/annotation + conceptual links → بحث واستعادة وexport | private، permission-aware، conflicts preserved؛ offline read/write على الجهاز المصرح |
| Simulation Engine | state machine/trace/version/action → visualization 2D/3D + result evidence | نفس الحالة لكل renderer؛ لا تقييم قبل attempt؛ fixtures لكل مادة |
| Learning Replay | event timestamps + source/attempt → خط زمني يبين "ليه اتغير المستوى" | idempotency؛ لا إعادة نشر سجل طالب؛ filters and accessible table |

### الإضافات الأخرى الواردة بالمحادثة

| P | وظيفة | تحقق قصير |
|---|---|---|
| P0 | Smart Notes (TipTap)، Session Recovery، Offline Learning (Dexie)، Smart Search (MiniSearch)، بنك الأخطاء، Concept Map | كتابة/تزامن/صراع نسخ/استعادة/صلاحية مستخدم حقيقية؛ لا placeholder |
| P0 | تحليل الامتحانات، PDF Preview المصدر، Active Recall، spaced repetition، exam countdown، Contextual AI | صفحات المصدر + no premature solution + reproducible scheduler |
| P1 | Global Command Palette، Focus Mode، Quiet Mode، Performance Mode، Split View، Personal Workspace | الوصول باللمس/keyboard، persist، لا تحميل 3D في Performance، CTA واضحة |
| P1 | Adaptive Onboarding، Smart Notifications، Study Recovery، Visual Learning Mode، Adaptive Planner، Mistake Recovery، مقارنة التقدم عبر الزمن | onboarding empty/teacher/student، إشعار بإذن وتكرار مضبوط، خطة مرتبطة بالمحتوى |
| P2 | نمو النبات، قصر الذاكرة 3D، Spatial Navigation، Ambient Focus Sounds الاختيارية | بيانات فعلية لا gamification طفولية؛ fallback 2D؛ لا صوت تلقائي؛ احترام الرخصة/الخصوصية |

**مصادر الطالب:** Study Library الحالية سبع مواد، StudyGuide/Exams/ExamsSolutions. التقرير في المستودع يصرح بعدم العثور على المجلد في الموصل الذي استخدمه، وعدم تنزيله أو اعتماد بديل. لا تُحوّل هذه العبارة إلى اتهام بأن ملفات المستخدم غير موجودة؛ استعلم عن المصدر المصرّح من Connector أو يختار المستخدم المجلد. حتى ذلك الحين استعمل محتوى demo معلّمًا فقط. عند وجود محتوى أصلي لا تنشئ منهجًا جديدًا من مصادر مجهولة. لا نضيف علم أحياء وفيزياء/كيمياء من prototypes.

## 9. الأدوات والمكتبات والمهارات: ماذا نستخدم فعليًا ولماذا

### 9.1 فرق مهم منذ إعداد PR #3

[مستودع] عندما أُعد الـtoolkit PR، سجل ثماني تبعيات موجودة في manifest التطبيق. **الآن manifest V3 web 0.3.0 في main المقروء يعلن Motion وThree.js وR3F وDrei وReact Flow وTipTap وMiniSearch وDexie وPlaywright وVitest وaxe عبر @axe-core/playwright، ويعلن Storybook في workspace منفصل apps/storybook.** إذن 12 من 15 موجودة كتصريحات مباشرة/حزم QA في الملفات الحالية، و3 غير معلنة (React Spring، Lottie، ECharts). هذا لا يثبت installed lockfile ولا صحة تشغيل. لا تنفذ تثبيت جماعي أو تستبدل stack. PR #3 غير مدمج؛ يمكن الرجوع إلى محتواه للقراءة كما فعلت، لا merge.

### 9.2 جدول كامل للمكتبات الـ15

| المكتبة / المصدر | الرخصة من سجل PR | تصريح V3 الحالي | الاستخدام والـtask IDs |
|---|---|---|---|
| [Motion](https://github.com/motiondivision/motion) (`motion`) | MIT | ^15.0.3 | إعادة استخدام؛ transitions/feedback؛ 02.06, 03.05, 05.03, 11.04 |
| [Three.js](https://github.com/mrdoob/three.js) (`three`) | MIT | ^0.188.0 | إعادة استخدام؛ مختبر/قصر/نبات lazy؛ 02.06, 05.03, 11.05 |
| [React Three Fiber](https://github.com/pmndrs/react-three-fiber) (`@react-three/fiber`) | MIT | ^9.8.2 | إعادة استخدام؛ demand rendering؛ 02.06, 05.03, 11.05 |
| [Drei](https://github.com/pmndrs/drei) (`@react-three/drei`) | MIT | ^10.7.9 | إعادة استخدام؛ camera/loader فقط؛ 02.06, 05.03, 11.05 |
| [React Spring](https://github.com/pmndrs/react-spring) (`@react-spring/web`) | MIT | غير معلنة؛ ليست إلزامية | بديل مشروط: لا تكرار Motion؛ 02.06, 05.03, 11.05 |
| [Lottie](https://github.com/airbnb/lottie-web) (`lottie-web`) | MIT | غير معلنة؛ ليست إلزامية | اختياري فقط لرسم تعليمي vector جديد؛ 02.06, 03.04, 05.03, 11.04 |
| [React Flow](https://github.com/xyflow/xyflow) (`@xyflow/react`) | MIT | ^13.1.0 | إعادة استخدام؛ خريطة وgraph؛ 05.06, 07.02, 11.04 |
| [Apache ECharts](https://github.com/apache/echarts) (`echarts`) | Apache-2.0 | غير معلنة؛ ليست إلزامية | بديل مشروط: Recharts موجود؛ 06.05, 07.04, 08.06, 09.04 |
| [TipTap](https://github.com/ueberdosis/tiptap) (`@tiptap/react`) | MIT | ^3.35.3 | إعادة استخدام؛ محرر المصدر والملاحظات؛ 05.02, 05.05, 11.03, 11.04 |
| [MiniSearch](https://github.com/lucaong/minisearch) (`minisearch`) | MIT | ^7.3.0 | إعادة استخدام؛ بحث محلي معزول؛ 04.06, 04.07, 11.05 |
| [Dexie](https://github.com/dexie/Dexie.js) (`dexie`) | Apache-2.0 | ^4.4.7 | إعادة استخدام؛ offline/sync conflicts؛ 03.06, 05.07, 07.03, 11.06 |
| [Playwright](https://github.com/microsoft/playwright) (`@playwright/test`) | Apache-2.0 | ^1.63.0 | QA؛ اختبارات flow وresponsive؛ 03.07, 11.02, 11.04, 11.05 |
| [Vitest](https://github.com/vitest-dev/vitest) (`vitest`) | MIT | ^5.1.2 | QA؛ state/logic؛ 00.05, 05.07, 06.06, 11.01 |
| [axe-core](https://github.com/dequelabs/axe-core) (`@axe-core/playwright`) | MPL-2.0 | ^4.14.1 | QA؛ wrapper في web + manual؛ 02.04, 11.04 |
| [Storybook](https://github.com/storybookjs/storybook) (`@storybook/react-vite`) | MIT | 11.1.0 (apps/storybook) | QA؛ workspace منفصل، لا runtime؛ 02.04, 02.07, 11.01, 11.04 |

### 9.3 جميع المراجع الـ43 في registry فرع PR #3

وجود مستودع في السجل لا يعني تحميله أو تشغيله. الاختيار حسب الوظيفة ومنع التكرار. القائمة التالية مصدرها registry المقروء، وليست أمر تثبيت.

- **engineering:** [obra/superpowers](https://github.com/obra/superpowers).
- **skills:** [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)، [anthropics/skills](https://github.com/anthropics/skills).
- **frontend:** [facebook/react](https://github.com/facebook/react)، [vitejs/vite](https://github.com/vitejs/vite)، [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss).
- **motion:** [motiondivision/motion](https://github.com/motiondivision/motion)، [pmndrs/react-spring](https://github.com/pmndrs/react-spring)، [airbnb/lottie-web](https://github.com/airbnb/lottie-web).
- **3d:** [mrdoob/three.js](https://github.com/mrdoob/three.js)، [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber)، [pmndrs/drei](https://github.com/pmndrs/drei).
- **education:** [xyflow/xyflow](https://github.com/xyflow/xyflow)، [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid).
- **design:** [shadcn-ui/ui](https://github.com/shadcn-ui/ui)، [lucide-icons/lucide](https://github.com/lucide-icons/lucide).
- **analytics:** [recharts/recharts](https://github.com/recharts/recharts)، [apache/echarts](https://github.com/apache/echarts).
- **pwa:** [vite-pwa/vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa)، [GoogleChrome/workbox](https://github.com/GoogleChrome/workbox).
- **backend:** [fastapi/fastapi](https://github.com/fastapi/fastapi)، [sqlalchemy/sqlalchemy](https://github.com/sqlalchemy/sqlalchemy)، [sqlalchemy/alembic](https://github.com/sqlalchemy/alembic).
- **database:** [postgres/postgres](https://github.com/postgres/postgres)، [pgvector/pgvector](https://github.com/pgvector/pgvector).
- **pdf:** [mozilla/pdf.js](https://github.com/mozilla/pdf.js)، [py-pdf/pypdf](https://github.com/py-pdf/pypdf).
- **ocr:** [tesseract-ocr/tesseract](https://github.com/tesseract-ocr/tesseract).
- **testing:** [vitest-dev/vitest](https://github.com/vitest-dev/vitest)، [pytest-dev/pytest](https://github.com/pytest-dev/pytest)، [microsoft/playwright](https://github.com/microsoft/playwright).
- **accessibility:** [dequelabs/axe-core](https://github.com/dequelabs/axe-core).
- **performance:** [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse).
- **automation:** [n8n-io/n8n](https://github.com/n8n-io/n8n).
- **ai-router:** [BerriAI/litellm](https://github.com/BerriAI/litellm).
- **desktop-optional:** [walidboulanouar/freefall](https://github.com/walidboulanouar/freefall).
- **security:** [gitleaks/gitleaks](https://github.com/gitleaks/gitleaks)، [semgrep/semgrep](https://github.com/semgrep/semgrep).
- **design-system-optional:** [meta/astryx](https://github.com/meta/astryx).
- **editor:** [ueberdosis/tiptap](https://github.com/ueberdosis/tiptap).
- **local-search:** [lucaong/minisearch](https://github.com/lucaong/minisearch).
- **offline:** [dexie/Dexie.js](https://github.com/dexie/Dexie.js).
- **component-development:** [storybookjs/storybook](https://github.com/storybookjs/storybook).

- خاص بـ n8n وFreefall: ليسا جزءًا مطلوبًا لتنفيذ ASCEND. المستخدم سبق أن اختار إخراج n8n من المنتج، والـREADME الحالي يسجل hooks اختيارية. لا تضف workflows جديدة أو اعتمادًا عليه؛ حافظ على فصل الموجود وعدم تعطيل بياناته إلا بتوجيه منفصل. Freefall أداة خارجية اختيارية ولا تتطلبها المراجعة. Astryx المرجع الاختياري المثبت بالفهرس (gitlink) لا يُستبدل به ADE ولا يُحذف. LiteLLM ليس شرطًا لتشغيل النظام.


### 9.4 مهارات Agent Skills

تُقرأ عند الحاجة وتوثّق اسم المهارة ونسختها ومخرجات استخدامها، ولا يكفي إدراج الاسم في التقرير. مصدر الحقيقة هو ملف SKILL.md أو runtime discovery في الوكيل المنفّذ، لا تاريخ أداة في مستضيف آخر.

**المهارات الأربع المحلية في Toolkit:**

- `skills/ascend-design-system/SKILL.md`: تصميم ADE + Figma / palettes / RTL / components.
- `skills/ascend-learning-engine/SKILL.md`: domain learning events, recall, simulations and source integrity.
- `skills/ascend-motion-review/SKILL.md`: tokens/motion, fallbacks, performance and interaction evidence.
- `skills/ascend-toolkit-governance/SKILL.md`: tool adoption, registry, free-only, provenance, rollback.

**الـ15 سجلاً خارجيًا في `registries/skills.json`:**

| المهارة | المطلوب منها | طريقة استخدامها أو بديلها |
|---|---|---|
| writing-plans | خطوات الإصلاح ومسار قبول | خطة مختصرة موحّدة داخل المهمة |
| test-driven-development | اختبار أحمر ثم إصلاح ثم أخضر | unit/contract/flow tests |
| systematic-debugging | إعادة إنتاج التعارضات | trace pre/post؛ لا معالجة عرضية |
| verification-before-completion | إرفاق إثبات لكل معيار | معرّف اختبار/لقطة/commit |
| figma-use | عمليات Figma المطلوبة | اقرأ وأصلح في نسخة مسموحة، لا تغير الأصل |
| figma-generate-design | تكوينات شاشات الهدف | 22 شاشة variants، style library |
| figma-design-to-code | مطابقة التنفيذ للتصميم | ربط tokens/components والاختلافات |
| figma-code-connect | ربط component paths | اختياري؛ السجل يذكر أنه blocked بسبب published library، حافظ على free fallback وصف مسار الكود |
| arabic-ux-microcopy | لغة مصرية/RTL and Bidi | مراجعة أفعال وصياغة الأخطاء |
| educational-motion-review | motion تفهم وتشرح | timeline + static alt + cognitive load |
| react-best-practices | React chunking/perf | بلا re-render زائد، lazy dependencies |
| figma-3d-transforms | 3D visual reference | اختياري؛ 3D فعلي R3F، لا fake |
| control-browser |  QA/inspection | Playwright إذا غير متاح |
| composio | خدمات مصرّح بها | اختياري، ليس شرط تعلم ولا مفتاح يُنسخ |
| create-plugin | إنشاء plugin | N/A إلا طلب خاص بplugin، لا تضف أدوات عشوائية |

**إضافية حسب احتياج المهمة:** Find Skills للبحث عن مهارة مفقودة، SkillSpector Review لمراجعة الملفات والتبعيات قبل الأخذ بها، Hallmark/Impeccable/Taste (anti-generic critique)، Karpathy Guidelines/Ponytail/Incremental Implementation (أصغر تغيير مفيد)، Vercel composition/react best practices، API and Interface Design، Security Best Practices بعد المراجعة، webapp-testing، documentation-and-adrs، Zain Study Tutor وZain Study Ultimate وZain OS Quest للشرح والتقييم والمراجعة/المحاكاة الصادق، Figma implement motion/figma generate library عند الحاجة. لا تنقل مهارة معزولة أو محجورة؛ لا تستخدم UI/UX Pro Max المعزولة في مسار V2.2، ولا تفترض أن كل skill موجودة حاليًا في المستضيف الآخر. **Impeccable** سبق أن وثّق repo V3 استخدامه؛ أعد audit بعد الإصلاح، وراجع false positives يدويًا بدل مطاردة صفر تحذيرات.

### 9.5 الـplugins التسعة في السجل والـMCP الأحد عشر

| Plugin/MCP | مهمة التصحيح | ضابط |
|---|---|---|
| Figma (كلاهما) | قراءة variables + screen flows، تصميم على branch/copy مسموحة | [ملف V3 المرجعي](https://www.figma.com/design/psPCqa0x8PyhvFvDJDfbpw)، ADE source؛ ممنوع Google Stitch |
| Context7 (كلاهما) | الوثائق المطابقة للإصدارات الفعلية | docs read-only، لا الاعتماد على ذاكرة API؛ fallback official docs |
| GitHub (كلاهما) | قراءة repo/PR/manifest، evidence، branch محلي/PR عند تفويض لاحق | لا merge ولا push ولا deploy في هذه المهمة |
| Zain GitHub Skills (plugin) | engineering/testing/design مهارات المستخدم | evidence من skill بعينه |
| Zain Antigravity Port (plugin) | Arabic UX / educational motion / Figma handoff | الأصول المحمولة ليست connectors |
| Google Drive (كلاهما) | الدراسة من مجلدات مصرح بها فقط | لا ملفات غير معتمدة، لا نقل بيانات لمزود خارجي |
| Supabase (كلاهما) | عند الحاجة لفهم نسخة trial أو contracts | لا قاعدة إنتاج؛ local isolated DB for tests; RLS/auth as appropriate |
| Composio (plugin) | اختياري لتكامل معتمد | لا ينشأ dependency جديدة لإتمام التعليم |
| Mobbin (plugin) | optional design pattern reference | مراجع المستخدم أولًا، لا نسخ شاشة |
| Playwright (MCP) | E2E screenshots/traces في sandbox | الCLI الحالي بديل كامل، لا تشغيل tests على production |
| Chrome DevTools (MCP) | trace layout, CPU, memory, network | إن لم يتاح فاستخدم CDP/Playwright الحالي |
| DeepWiki (MCP) | وثائق المستودعات عند الحاجة | راجع المصدر الأصلي؛ docs only |
| Microsoft Learn (MCP) | مرجع تقني Windows/VB | ليس مصدرًا امتحانيًا إلا إذا اعتمد منهج المستخدم |
| tldraw (MCP) | flow/diagram اختياري | Figma/React Flow كافيان في الإنتاج |
| Wolfram (MCP) | تحقق حسابي اختياري | الحسابات deterministic محليًا؛ دون إنشاء خدمة مدفوعة |

العدد **9 plugins و11 MCP entries** في السجل، بعضها مشترك. Audit تاريخي لبعضها verified/connected/invoked، وأخرى blocked/N/A. ملاحظة سجلية: الحقول الافتراضية connected/enabled=false، وهذا لا يكشف حالة حساب الوكيل الحالية. افحص وقت التنفيذ وصلاحياته. لا تؤخر التصحيح لأجل موصل اختياري.

### 9.6 Agents داخل تنفيذ واحد

يتضمن Toolkit 14 تعريفًا هندسيًا. لا يلزم استدعاء نموذج آخر/دفع رصيد؛ يُوزع الواجب داخل الوكيل الحالي إن لم يكن delegation متاحًا:

- **orchestrator + product-architect + software-architect:** تثبيت النطاق، actual baseline، جدول الأولويات، architecture contracts؛ لا إعادة بناء.
- **ui-ux-designer + figma-specialist:** Art Direction، Figma flows، mobile first، tokens وcomponents، screenshots.
- **animation-engineer + three-d-engineer + frontend-engineer:** state-driven UI، labs 2D/3D، lazy budgets، motion fallbacks.
- **backend-engineer + database-engineer:** source/event contracts، isolation، migrations reversible، sync/permissions.
- **performance-engineer + security-engineer + qa-engineer + code-reviewer:** budgets، security، tests، مستقل عن executor قدر الإمكان؛ لا claim "reviewer invoked" إن لم يحصل.
- التعليم تخصص مستقل من `docs/agents/educational/README.md`: curriculum source, tutor, recall, misconception, planner, reviewer. 
- إذا اختار المستخدم مستقبلًا نماذج مختلفة: orchestration/architecture = أقوى نموذج reasoning متاح، تنفيذ frontend/backend = coding model المتاح، QA وcritique = reviewer مستقل إن أمكن. **لا تدّعِ أن GPT Astra أو Opus أو Sonnet أو Carbon استُخدم دون إثبات.** لا نماذج مدفوعة جديدة.

## 10. معايير قبول قابلة للتشغيل (هذه الخطة ليست نتائج اختبار)

### 10.1 سلوك وظيفي موحّد

لكل route من R01–R23 اكتب `AC-<R>-<number>` بجانب route الحقيقي، fixture، viewport، expected/actual، screenshots/traces وhash. حالات empty / populated / loading / error / offline / denied / recovery وفق الشاشة. 41 صفحة أُشير إليها في impeccable report، بينما 22 زوج Figma في الأرشيف؛ اكتشف المسارات الفعلية من router وAPI لا تختلق routes جديدة. **كل الزرار له وظيفة أو disabled reason** ولا توجد placeholders كأنها منتج. إذا ثبت أن الهدف موجود اختبره وأصلح العيب فقط.

اختبارات عالية القيمة:
1. **G01**: تجربة الطالب end-to-end: بداية فارغة → source demo مميز أو مصدر مصرح → درس → سؤال بدون كشف الإجابة → محاولة واحدة → تقييم→ مراجعة due → اليوم متحدث. 
2. **G02**: STP fixture من R18: تغيير priorities وإعادة ضبط وإزالة رابط، graph/values/reason synchronized، step/pause/speed buttons، 2D و3D إن متاحان.
3. **G03**: 7 مواد، ingest لمستند اصطناعي يحتوي صفحة/سؤال/حل، فشل OCR/محتوى غير مؤكد، no answer before submit، isolation.
4. **G04**: 3 أدوار + معهدين، route/API/list/search/history/notes/export والتحقق من object ownership، fail closed.
5. **G05**: offline review+notes+session recovery، idempotent retry، conflict/merge policy، cache partition، logout cleanup، no sensitive answer cache leakage.
6. **G06**: امتحان timed/untimed، time authority، lock/submission، نتائج source-bound دون وعد بالدرجات؛ dashboard sample sizes.
7. **G07**: plan deadlines/recovery وقيود ساعة الطالب + Africa/Cairo. حالات 0/negative/invalid وDST إن لزم.
8. **G08**: account/login/session expired/404، dark/light/RTL/English LTR، keyboard/zoom/PWA. 
9. **G09**: notes source link + Arabic IME + formatting/undo + save offline/online؛ read/write/cross-tenant.
10. **G10**: style/room switching + reduced motion + low capability WebGL; no fake seed in user real data.

### 10.2 Visual / Accessibility / Mobile

- Repeat at 320, 360, 390, 412, 768, 1280, 1440px; 200% zoom and font-scale، portrait/landscape where relevant. اعرض 22 زوجًا جديدًا + محرر الملاحظات وحالات empty/loading/error/denied/keyboard. Verify `scrollWidth <= innerWidth` للصفحة العامة؛ جدول/Canvas يمكنه scroll داخليًا مع بديل نصي واضح. تحقق أن nav/composer/floating controls لا تغطي أي عنصر ولا تقع خارج safe area. 
- أقترح target 44×44 CSS px لمناطق اللمس الأساسية، وتحقيق WCAG 2.2 AA min target rules في باقي المكونات. جميع الأزرار لها accessible name؛ aria label للحذف/إعادة ضبط؛ focus ring واضح؛ modal trap + Escape + return؛ skip to content؛ سلامة heading hierarchy.
- Contrast لكل 108 تركيبة في token tests، Storybook لكل component state، visual sample على كل palette/style. 4.5:1 للنصوص العادية، 3:1 للكبار/حدود actionable controls وفق WCAG. افحص chart palette وerror/status beyond color-only. Axe automated + manual، لا تتوقف عند Lighthouse score.
- Text RTL: التواريخ وأسماء المواد والمدخلات الفنية بالعربية واللاتينية، نسبة 1:N وMAC والـcode لا تنعكس. ارفض glyph الترجمة مثل `insights.level_unknown`.
- UX metric مقترح: من Today استكمال الدرس في فعل واحد؛ إلى أي مختبر قريب ≤2؛ اختبار مستخدمين اصطناعيين/متطوعين وافقوا، لا تُزعم نتيجة user research لو لم يحدث.
- Design QA: Figma screenshot comparison مع مصدر layout الحالي، مع قبول اختلافات مقصودة وموثّقة؛ لا pixel-perfect رقم وهمي. كل شاشة لها واجهة تتناسب مع الغرض، لا watermark متكرر يعطل النص. Look preview uncommitted changes state؛ preserve favorites وsettings.

### 10.3 Performance, Motion and 3D gates

[مستودع] تقرير الأداء V3: 161/174/178KB gzip للـsign-in/Today/lesson، limit 180KB، LCP 1.96–1.99s لأول زيارة في lab، لكن يذكر أن ورقة/ظل زخرفي قد يكون largest element، قابلية استخدام sign-in 2.6s، لا جهاز مادي. We must not count larger decoration as proof of fast learning. 
- على fixture/build معزولة: LCP ≤2.5s، INP ≤200ms (lab interaction metric إن لم تتوفر field data)، CLS ≤0.1، JS الأولي ≤180KB gzip **وفق نفس budget method**. لا تسقط Lighthouse فقط. ضع حدًا إضافيًا مقترحًا time-to-primary-interactive ≤3s على throttle موثّق. قارن 7 cold runs و3 warm مع نفس بيانات وشبكة/CPU؛ raw evidence.
- `npm run budget` بعد كل تغيير ثقيل؛ shell لا يحمل three/charts/PDF/editor/map قبل الحاجة. AVIF/WebP with fallback، responsive source dimensions، reserve space to avoid CLS. استخدم font subsets الموجودة.
- 3D: افتح/اترك scene 12 مرة، تحقق من contexts opened=closed بعد الخروج، listeners/heap ليست في نمو غير مبرر؛ zero continuous draws بعد idle (مثلاً 3 ثوانٍ) وoffscreen؛ test software/no WebGL fallback وcapability switching. قيّم تفاعل GPU الحقيقي إن توفر؛ لا ادّعاء FPS من software rasterizer. هدف تجريبي 30FPS+ أثناء drag على جهاز متوسط عند الطلب، ليس gate لإبطال الطالب منخفض الإمكانات.
- Motion timings ADE 110–240ms؛ trace التعليمية عند الطلب يمكن الأطول، paused/step controls؛ prefers-reduced-motion وQuiet/Performance مستقلان، feedback يبقى معنى بلا animation.
- RAM budget: على لاب المستخدم 7GB، قبل backend أو OCR أو 3D heavy check available RAM ≥1.5GiB free، ابدأ تشغيل متسلسل لا تقفل تطبيقات المستخدم؛ لا تحمل نموذج محلي/embedding تلقائيًا. تقرير semantic search نحو 500MB إضافية؛ default off. تأكد من free disk قبل build؛ لا حذف caches/ملفات مستخدم.

### 10.4 Backend / Security

- Maintain FastAPI modular monolith، SQLAlchemy، Alembic، PostgreSQL 17، existing API; React/TS/Vite/Tailwind4. Supabase/free Vercel trial separate environment، no production actions. التحقق من free plan عند النشر مستقبلًا وليس في المهمة؛ repo known issues يذكر قيود الاستضافة وcold start والنسخ الاحتياطي. لا تدّعِ صلاحية مجانية لاستخدام مؤسسة دون مراجعة.
- قبل أي اختبار Postgres: `TEST_DATABASE_URL` dedicated disposable DB/user، عدم fallback إلى DATABASE_URL، fail-closed guard يرفض target مطابق للتطبيق أو credentials عامة قبل الاتصال/DROP/downgrade؛ unit tests تثبت عدم استدعاء الاتصال ثم isolated live migrations. لا تشغل كامل pytest قبل إثبات العزل. no destructive migrations on data، backup/restore trial في بيئة معزولة. 
- auth/permissions server enforced، Secret scan، no secrets logs، uploads limits/content type/size/security، sanitized HTML/TipTap، strict CSP حسب التطبيق، rate limits، no cross-tenant ids/cache leakage.
- جميع الـLearningEvent writes atomic/idempotent، server clock للامتحان، durable writes، offline replay conflict policy، source provenance. نتائج النموذج غير موثوقة حتى validation. no AI on unrelated data، منع prompt injection من المصدر/الويب، عدم إرسال مواد طالب لطرف ثالث.
- اختبارات App موجودة حسب manifest/repo: `npm run check`, `npm run budget`, `npm run e2e`، وعند safe DB `uv run pytest`, `uv run mypy ascend`, `uv run ruff check .`; build and Storybook check، gitleaks وSemgrep/security scan، dependency licenses/version lock. سم fatal vs warning مع إثبات لا استثناء صامت. لا تدّعي نتائج الاختبارات التاريخية نتائج هذه المهمة.

### 10.5 Evidence checklist

```text
AC id | route/component | observation/image ID | severity | baseline build SHA
      | fix files | fixture | test command | observed actual | PASS / FAIL / BLOCKED
      | screenshot before/after/trace path | limitations | reviewer
```

Self-review: إذا كانت الفجوة مجرد اقتراح لا تسميها bug. إذا كان test محجوبًا احفظ السبب ولا تستبدله بإحصائية أو screenshot. ممنوع تخطي assertions أو تمرير اختبارات بفصل الوظيفة. قائمة complete يجب أن تذكر كل R01–R23 والـ22 simulations الموجودة بعد inventory، حتى إذا unchanged أو not applicable مع الدليل.

## 11. أولويات إصلاح مرتبة — لا إعادة بناء

| P | الترتيب | النتيجة المطلوبة |
|---|---|---|
| P0 | 1. تثبيت source of truth، baseline SHA/version/target، read-only audit للأدوات والمصادر والroutes وknown issues | Ground truth، خطة تغییر لا تمس الإنتاج |
| P0 | 2. أصلح learning loop + state mismatch + no premature answers | درس واحد متكامل وأدلة تزامن المحاكاة |
| P0 | 3. Empty Today، source/library/notes، offline/recovery، permissions | حتى الطالب الفارغ يجد فعل مفيدًا، البيانات تتم مزامنتها دون خسارة |
| P0 | 4. Phone navigation, keyboard, contrast + accessibility | منع حجب/overflow، الوصول إلى كل فعل |
| P1 | 5. Figma + ADE، تكوين خاص لكل شاشة، typography، 6 rooms و9 styles | ثراء premium عملي بلا تكرار |
| P1 | 6. Motion Engine refinement & studio UI، diagrams/tables وresources | حركة وظيفية تحقق المعايير |
| P1 | 7. مستويات/أخطاء/امتحانات/Planner/teacher intelligence | تحسين decisions الموثقة لا زيادة الرسوم فقط |
| P2 | 8. نمو النبات وقصر الذاكرة 3D وenhancements | إضافة تدريجية بعد قياس القيمة والأداء، 2D مكافئ |
| P0 | 9. QA شامل واختبارات snapshot & interaction + تقرير مقارنة | لا نشر؛ تسليم patch/branch محلية جاهزة للمراجعة عند تكليف الوكيل |

## 12. البرومبت التنفيذي الموحد — انسخه مع هذا الملف كاملًا

> البرومبت التالي يوجه وكيل البرمجة إلى تنفيذ التصحيح لاحقًا في نسخة العمل المصرح بها. **أنا لم أرسل هذا البرومبت إلى وكيل آخر ولم أنفّذ الكود أو أدمج PR أو أنشر شيئًا.** أرسل معه الأرشيف الأصلي ورابط toolkit وFigma عند تشغيله؛ لا ترسل بيانات حساب أو API key في البرومبت.

---

**أنت فريق Product Design Engineering + Educational Engineering + QA متخصص. مهمتك تحسين ASCEND STUDY V3 الموجود حاليًا (web version 0.3.0 أو النسخة الأحدث الفعلية عند تثبيت الـbaseline)، وليس إعادة بناء من الصفر.**

المراجع: هذا الملف بالكامل `ASCEND_MASTER_CRITIQUE_AND_REDESIGN_V3.md`، أرشيف `ASCEND-all-images-2026-12-25.zip`، مستودع المشروع `zla318699-sys/Ascend-`، مستودع `zla318699-sys/ASCEND-ENGINEERING-TOOLKIT` (راجع Draft PR #3 دون دمجه)، Figma V3 file key psPCqa0x8PyhvFvDJDfbpw، النسخة المنشورة المرجعية `my-ascend-study.vercel.app` للمرجعية فقط. اقرأ AGENTS.md وPRODUCT.md وDESIGN.md وpackages/ade وdocs/known-issues وdocs/reports/impeccable.md وdocs/design/motion.md وdocs/reports/dependencies-v3.md وdocs/evidence/v2 وv3 وTOOLCHAIN_USAGE_LOG قبل أي تعديل. افصل الأدلة المرئية عن التقارير التاريخية وعن اختباراتك. استخرج routes والـsimulation catalog ونسخ package manifests وlockfile الحالية وأدلة التوافق، لا تفترض أن صورة Figma هي deployment الحالي.

**قيود غير قابلة للتفاوض:**
- حافظ على نفس مشروع وبيانات ومعمارية React 19/TS/Vite/Tailwind 4 + FastAPI/SQLAlchemy/Alembic/PostgreSQL17 modular monolith. لا تعِد بناء مشروع جديد ولا تستبدل backend أو تسجيل الدخول أو engines existing. لا deploy/no merge/no production DB writes/no push دون موافقة منفصلة. نفذ في working branch منفصلة، احمِ changes غير الملتزمة، خذ safe rollback point، لا read/write secrets. حافظ على بيانات المستخدم وحساباته الحقيقية.
- Figma فقط لتصميم layout/flows (لا Google Stitch مطلقًا)، ADE مصدر القيم والتوكنز والقواعد والحركة؛ أي تعارض يصلح في نسخة Figma المصرح بها لتطابق ADE، لا تغير الأصل التاريخي بلا إذن. لا تضف n8n أو paid service dependency. لا بطاقة/اشتراك أو model/API مدفوع؛ قواعد محلية first. أدوات وMCP catalog لا تعني runtime. لا ترسل PDF/ملاحظات/أسرار إلى طرف ثالث.
- احفظ المواد السبع ومصادر StudyGuide/Exams/ExamsSolutions. لا اختلاق منهج أو صفحات أو امتحانات أو grades/progress. استخدم محتوى اصطناعيًا مُعلّمًا بوضوح عند عدم توفّر مصدر. لا حلول قبل submit/skip الواعي؛ answer hidden أيضًا عن chat/DOM/API الموجه للطالب. 
- المطلوب تنفيذ واحد مستمر مرتب حسب P0→P1→P2 وتحقق بعد كل تغيير صغير، بلا انتظار موافقتي على مراحل روتينية، لكن توقف قبل أي أثر غير مصرح به، دفع، deploy أو بيانات حقيقية أو مانع أمني. لا تحذف/تعطل وظيفة موجودة بحجة تحسين التصميم. 
- ابدأ باختبارات معزولة، لا اختبار DB integration حتى إثبات fail-closed guard. قِس RAM/disk؛ لا تغلق برامج المستخدم ولا تتجاوز 1.5GiB available gate. لا تستبدل حقيقة بقياس من جهازك على اللاب.

**التصميم المستهدف:** Botanical Luxury × Quiet Luxury × Bento × Spatial UI × Liquid Glass × 3D Soft Realism، ست غرف light/dark وتسعة styles الموجودة دون خفض WCAG أو الأداء. نفذ كل قرارات Section 3 و5، وR01–R23 في Section 4. اجعل Today شاشة حية تعطي خطوة تالية واضحة فوق fold، لا تعرض نسبًا بلا بيانات. كل شاشة لها تكوين وظيفي خاص، لا قالب hero مكرر. استخدم أقوى مزايا الأجيال السابقة في جدول Section 2 دون نقل UI أو الألوان كما هي. Arabic RTL first مع mixed technical terms وmobile-first حقيقي. احتفظ بالخطوط المختبرة في V3 أولًا، لا تضف خطوطًا أخرى ما لم يظهر A/B evidence. استعد حالات الاسترجاع/التقييم والـsource links من V2 وCobalt. ارجع إلى الصور بالمعرّفات واسماء الملفات.

**محرك التعلم والوظائف:** طبق Section 7 وعقد state engine الواحد للمحاكاة، وSection 8 بكل الأنظمة والإضافات؛ افحص الموجود أولًا، أعد استخدام الـLearningEvents وmastery وschedule وnotes وsearch وexams الموجودة، وأصلح ناقصها دون إنشاء 14 backend service لمجرد الأسماء. ابدأ بــSTP synthetic vertical slice (Explain→Predict→Submit→Feedback→Review) ثم عمّم نفس العقد على 22 محاكاة القائمة. الربط بالمصدر والمفهوم قبل animation. أصلح mismatch bridge priority في لقطة R18 إن تأكد runtime؛ لا تدّعِ أنه قائم حتمًا. القصر سبع غرف اختيارية مرتبطة بالمفاهيم، renderer 2D كامل دائمًا مع 3D optional. Assistant source-first وممنوع الإجابات أثناء اختبارات نشطة؛ free model optional. Planner يحترم الوقت الحقيقي، exam estimate نطاق مع ثقة/عينة، mistake repair بدليل وسؤالين مختلفين. Smart Notes TipTap، MiniSearch local search، Dexie offline/sync من الموجود؛ no fake workflows أو data.

**الأدوات:** استخدم Section 9 كجدول اختيار لا قائمة install. اقرأ toolkit registries وfiles المحلية، تحقق من availability والأمان والترخيص والـversion والpeer ranges والlockfile؛ reuse 12 من 15 المُصرّح بها حاليًا (أعد التحقق أولًا). Motion أساسي، Three.js + R3F + Drei lazy demand، React Flow لgraph، Recharts الحالي، TipTap مفتوح المصدر، MiniSearch وDexie، Playwright/Vitest/axe/Storybook QA. React Spring/Lottie/ECharts فقط بعد حاجة مثبتة وتوافق وتجربة معزولة بموافقة مناسبة إذا كانت إضافة جديدة؛ لا تكرار motion أو charts. الحفاظ على مكتبات V3 الحالية المثبتة فعليًا (hairline/animations/recipes) وقيم ADE، وتوثيق الاستخدام أو عدم الانطباق. استخدم skills الأربعة الداخلية والخارجية حسب الحاجة، Figma/context7/GitHub/QA فقط بصلاحياتها، لا paid Code Connect ولا install غير ضروري. إذا لا توجد مهارة، سجل missing وحدودها واستخدم بديل موثوق. لا تزيف tool call.

**الحركة والأداء:** Section 6 و10؛ micro/macro 110–240ms، motion لكل استجابة تستحق الحركة، لا idle effects أو loop عندما الصفحة غير مرئية، reduced motion equivalent، 2D snapshot fallback، no audio autoplay. قم بقياس CPU/network/heap وLCP/INP/CLS/JS budget ≤180KB وفق baseline، 390×844 CTA في أول شاشة، 320px/200%/keyboard/IME/safe area، dark/light/6×9×2 token tests، zero cross-tenant leakage. كل simulation control يعمل في نموذج موحّد ويوقف event scheduling عند الإغلاق. كل زر route أو فعل له اختبار/سبب disabled.

**معيار الإكمال:** لكل R01–R23 والـroutes الأخرى المكتشفة، اختبر empty/populated/loading/error/offline/deny حيث تنطبق، وقارن before/after، نفذ unit وE2E وaccessibility وsecurity وperformance على نسخة معزولة وfixture اصطناعية. التزم checklist Section 10، جميع G01–G10، وسجل `AC-Rxx-xx` مع path/command/observed status. لا تعلن completion بنسبة شكلية، لا screenshots وحدها، لا false PASS. صوت المستخدم/معلمه الحقيقي لا يظهر في أي demo. بقي ما يحتاج حسابيًا/مصدرًا/GPU/هاتفًا فعليًا untested حتى إثباته.

**التسليم:** 1) ملخص بالعربية واضح، 2) actual baseline SHA + working branch + files diff وrollback instructions، 3) Screenshots before/after لجميع 22 زوج desktop/phone + notes وstyle/palette/sample states وanimations، 4) جدول AC كامل ودليل الاختبارات الخام PASS/FAIL/BLOCKED فقط، 5) جدول المهارات/المكتبات/MCP المستعملة فعليًا بإصدار ودور ودليل، 6) قائمة مشكلات وصلاحيات/مصادر لم تكن متاحة وحلول بديلة، 7) تقرير أرشيف مقارنة يتضمن ملاحظات الصورة ومقترحات لم تثبت. 8) لا تنشر أو تدمج PR. العمل ينتهي بتسليم إصلاح مستقر في نسخة العمل، لا مجرد كلام أو ادعاء اكتمال.

**الهدف النهائي:** اجعل ASCEND تجربة دراسة حقيقية فاخرة وهادئة وحيوية ومخصصة، تساعد يوسف على التفوق، لا Dashboard جديدًا ولا مكتبات أكثر بلا أثر. 
---

## الملحق A — فهرس كل الصور (330/330)

الأرقام متسلسلة حسب ترتيب ZIP، والمسار نسبي داخل ASCEND-all-images. تم فتح جميع ملفات الصور وفحص سلامة الأرشيف ومعاينتها ضمن اللوحات؛ الدقة الأصلية مدونة هنا. البصمة المختصرة كمساعد للتحقق وليست بديل SHA-256 الكامل. لا نستنتج من الصورة أن الوظيفة تعمل.

- عدد ملفات الصورة: 330. عدد البصمات الفريدة للبايتات: 330. عدد مجموعات التطابق التام: 0.
- SHA-256 للأرشيف: `7d245fd1a81574f7716daf95a5b8ea849ccc6b7de1d3e7c60b9b93f56fb12e19`.

| ID | المسار النسبي في ZIP | الدقة px | SHA-256 أول 12 حرفًا | موضع النقد |
|---:|---|---|---|---|
| 001 | `01-newest-v3-figma-25-dec/desktop/01-today.jpg` | 1280×1648 | `fd8dd5430a87` | R01 — Desktop |
| 002 | `01-newest-v3-figma-25-dec/desktop/02-study.jpg` | 1280×1700 | `9c292978b66f` | R02 — Desktop |
| 003 | `01-newest-v3-figma-25-dec/desktop/03-library.jpg` | 1280×1552 | `b4b094c62311` | R03 — Desktop |
| 004 | `01-newest-v3-figma-25-dec/desktop/04-review.jpg` | 1280×832 | `ddd329f52d2e` | R04 — Desktop |
| 005 | `01-newest-v3-figma-25-dec/desktop/05-exams-and-readiness.jpg` | 1280×1381 | `e777515ad94f` | R05 — Desktop |
| 006 | `01-newest-v3-figma-25-dec/desktop/06-week-plan.jpg` | 1280×1530 | `b243521ee430` | R06 — Desktop |
| 007 | `01-newest-v3-figma-25-dec/desktop/07-ask.jpg` | 1280×832 | `a38c8fef3bc3` | R07 — Desktop |
| 008 | `01-newest-v3-figma-25-dec/desktop/08-your-level.jpg` | 1280×1700 | `2221d32e46e5` | R08 — Desktop |
| 009 | `01-newest-v3-figma-25-dec/desktop/09-classes.jpg` | 1280×832 | `fa1281f4c843` | R09 — Desktop |
| 010 | `01-newest-v3-figma-25-dec/desktop/10-look-studio.jpg` | 1280×1700 | `6544dc5e0822` | R10 — Desktop |
| 011 | `01-newest-v3-figma-25-dec/desktop/11-memory-palace.jpg` | 1280×924 | `73466e01861d` | R11 — Desktop |
| 012 | `01-newest-v3-figma-25-dec/desktop/12-study-settings.jpg` | 1280×1700 | `5dd9e4547329` | R12 — Desktop |
| 013 | `01-newest-v3-figma-25-dec/desktop/13-concept-map.jpg` | 1280×1085 | `0bf04dae296d` | R13 — Desktop |
| 014 | `01-newest-v3-figma-25-dec/desktop/14-lessons-of-a-subject.jpg` | 1280×1046 | `70097c8cc7b7` | R14 — Desktop |
| 015 | `01-newest-v3-figma-25-dec/desktop/15-lesson.jpg` | 1280×832 | `30a838121521` | R15 — Desktop |
| 016 | `01-newest-v3-figma-25-dec/desktop/16-mistake-notebook.jpg` | 1280×1700 | `9022537c2d1d` | R16 — Desktop |
| 017 | `01-newest-v3-figma-25-dec/desktop/17-learning-studio.jpg` | 1280×1700 | `e73f7bbcec32` | R17 — Desktop |
| 018 | `01-newest-v3-figma-25-dec/desktop/18-a-simulation.jpg` | 1280×1272 | `909875d3ee6c` | R18 — Desktop |
| 019 | `01-newest-v3-figma-25-dec/desktop/19-a-class.jpg` | 1280×923 | `cde21ab4fdf6` | R19 — Desktop |
| 020 | `01-newest-v3-figma-25-dec/desktop/20-sign-in.jpg` | 1280×832 | `634e1ddfa58b` | R20 — Desktop |
| 021 | `01-newest-v3-figma-25-dec/desktop/21-break-after-a-sitting.jpg` | 1280×889 | `ed7d08811d31` | R21 — Desktop |
| 022 | `01-newest-v3-figma-25-dec/desktop/22-no-page-here.jpg` | 1280×832 | `28215682e608` | R22 — Desktop |
| 023 | `01-newest-v3-figma-25-dec/nine-styles/01-botanical-luxury-base.jpg` | 1280×1648 | `ea326cb74846` | Look Studio، الشكل 1 |
| 024 | `01-newest-v3-figma-25-dec/nine-styles/02-glassmorphism.jpg` | 1280×1648 | `502cfe7fe778` | Look Studio، الشكل 2 |
| 025 | `01-newest-v3-figma-25-dec/nine-styles/03-spatial.jpg` | 1280×1653 | `49aa754771e9` | Look Studio، الشكل 3 |
| 026 | `01-newest-v3-figma-25-dec/nine-styles/04-liquid-glass.jpg` | 1280×1648 | `5e95e75cefd9` | Look Studio، الشكل 4 |
| 027 | `01-newest-v3-figma-25-dec/nine-styles/05-bento.jpg` | 1280×1620 | `582b1b919d17` | Look Studio، الشكل 5 |
| 028 | `01-newest-v3-figma-25-dec/nine-styles/06-clay.jpg` | 1280×1640 | `c72cc6485f39` | Look Studio، الشكل 6 |
| 029 | `01-newest-v3-figma-25-dec/nine-styles/07-maximalism.jpg` | 1280×1687 | `2249f4e65136` | Look Studio، الشكل 7 |
| 030 | `01-newest-v3-figma-25-dec/nine-styles/08-neo-brutalism.jpg` | 1280×1680 | `7de90826c7a1` | Look Studio، الشكل 8 |
| 031 | `01-newest-v3-figma-25-dec/nine-styles/09-realism.jpg` | 1280×1601 | `e1ab1d03a199` | Look Studio، الشكل 9 |
| 032 | `01-newest-v3-figma-25-dec/overview/notes-editor-phone-dark.png` | 412×839 | `0709ef16e1fe` | R23 محرر dark |
| 033 | `01-newest-v3-figma-25-dec/overview/rooms-light-dark.jpg` | 2024×957 | `98f0cf18727e` | معاينة overview للمظهر |
| 034 | `01-newest-v3-figma-25-dec/overview/styles-light-dark.jpg` | 2436×768 | `7a37b1def90f` | معاينة overview للمظهر |
| 035 | `01-newest-v3-figma-25-dec/phone/01-today.jpg` | 390×2000 | `a585f7755d2c` | R01 — Phone |
| 036 | `01-newest-v3-figma-25-dec/phone/02-study.jpg` | 390×2000 | `bc99e5e61748` | R02 — Phone |
| 037 | `01-newest-v3-figma-25-dec/phone/03-library.jpg` | 390×2000 | `c146c27d876e` | R03 — Phone |
| 038 | `01-newest-v3-figma-25-dec/phone/04-review.jpg` | 390×844 | `86c3649a7dfb` | R04 — Phone |
| 039 | `01-newest-v3-figma-25-dec/phone/05-exams-and-readiness.jpg` | 390×2000 | `68e11d8e3e82` | R05 — Phone |
| 040 | `01-newest-v3-figma-25-dec/phone/06-week-plan.jpg` | 390×2000 | `a6d1326510c8` | R06 — Phone |
| 041 | `01-newest-v3-figma-25-dec/phone/07-ask.jpg` | 390×844 | `9889e1c3a6f9` | R07 — Phone |
| 042 | `01-newest-v3-figma-25-dec/phone/08-your-level.jpg` | 390×2000 | `ca4a6dd12a84` | R08 — Phone |
| 043 | `01-newest-v3-figma-25-dec/phone/09-classes.jpg` | 390×844 | `ed6b6f9a200f` | R09 — Phone |
| 044 | `01-newest-v3-figma-25-dec/phone/10-look-studio.jpg` | 390×2000 | `fc8b7e7a5ef6` | R10 — Phone |
| 045 | `01-newest-v3-figma-25-dec/phone/11-memory-palace.jpg` | 390×1380 | `c0ebc48b325b` | R11 — Phone |
| 046 | `01-newest-v3-figma-25-dec/phone/12-study-settings.jpg` | 390×2000 | `3985991400e1` | R12 — Phone |
| 047 | `01-newest-v3-figma-25-dec/phone/13-concept-map.jpg` | 390×1230 | `f6d34b47964b` | R13 — Phone |
| 048 | `01-newest-v3-figma-25-dec/phone/14-lessons-of-a-subject.jpg` | 390×1304 | `548112fa9ecf` | R14 — Phone |
| 049 | `01-newest-v3-figma-25-dec/phone/15-lesson.jpg` | 390×936 | `69776367bdf4` | R15 — Phone |
| 050 | `01-newest-v3-figma-25-dec/phone/16-mistake-notebook.jpg` | 390×2000 | `6e1c9d02f568` | R16 — Phone |
| 051 | `01-newest-v3-figma-25-dec/phone/17-learning-studio.jpg` | 390×2000 | `0479d74e9865` | R17 — Phone |
| 052 | `01-newest-v3-figma-25-dec/phone/18-a-simulation.jpg` | 390×2000 | `0af503e1dac8` | R18 — Phone |
| 053 | `01-newest-v3-figma-25-dec/phone/19-a-class.jpg` | 390×1631 | `c656ccb27a72` | R19 — Phone |
| 054 | `01-newest-v3-figma-25-dec/phone/20-sign-in.jpg` | 390×844 | `734f50ca23e7` | R20 — Phone |
| 055 | `01-newest-v3-figma-25-dec/phone/21-break-after-a-sitting.jpg` | 390×855 | `97f8e75b49ca` | R21 — Phone |
| 056 | `01-newest-v3-figma-25-dec/phone/22-no-page-here.jpg` | 390×844 | `090940e9728c` | R22 — Phone |
| 057 | `02-v2-rooms-figma-24-dec/boards/components.jpg` | 2680×3314 | `a737ab9b98fc` | V2 مكونات/تأسيس/حركة ومسارات |
| 058 | `02-v2-rooms-figma-24-dec/boards/cover.jpg` | 1600×900 | `a345685f50f8` | V2 مكونات/تأسيس/حركة ومسارات |
| 059 | `02-v2-rooms-figma-24-dec/boards/foundations.jpg` | 2428×4016 | `c2af2635a4a1` | V2 مكونات/تأسيس/حركة ومسارات |
| 060 | `02-v2-rooms-figma-24-dec/boards/motion-and-accessibility.jpg` | 2018×719 | `c249f750a468` | V2 مكونات/تأسيس/حركة ومسارات |
| 061 | `02-v2-rooms-figma-24-dec/boards/user-flows.jpg` | 1926×988 | `8200912b1de3` | V2 مكونات/تأسيس/حركة ومسارات |
| 062 | `02-v2-rooms-figma-24-dec/desktop/01-today.jpg` | 1440×900 | `cd5336b70fea` | V2 Layouts معروضة على Desktop |
| 063 | `02-v2-rooms-figma-24-dec/desktop/02-study-session.jpg` | 1440×900 | `75b7ad71ea11` | V2 Layouts معروضة على Desktop |
| 064 | `02-v2-rooms-figma-24-dec/desktop/03-teacher-class.jpg` | 1440×900 | `3341f770322c` | V2 Layouts معروضة على Desktop |
| 065 | `02-v2-rooms-figma-24-dec/desktop/04-library.jpg` | 1440×900 | `c70245849f72` | V2 Layouts معروضة على Desktop |
| 066 | `02-v2-rooms-figma-24-dec/desktop/05-your-level.jpg` | 1440×900 | `bc2985fe80a0` | V2 Layouts معروضة على Desktop |
| 067 | `02-v2-rooms-figma-24-dec/phone/01-sign-in.jpg` | 390×844 | `e34e8025cc15` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 068 | `02-v2-rooms-figma-24-dec/phone/02-choose-your-room.jpg` | 390×844 | `53b23eb4032f` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 069 | `02-v2-rooms-figma-24-dec/phone/03-today.jpg` | 390×844 | `b3b33e1f7069` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 070 | `02-v2-rooms-figma-24-dec/phone/04-lesson-explain.jpg` | 390×844 | `a82c4a6bbf0a` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 071 | `02-v2-rooms-figma-24-dec/phone/05-lesson-recall.jpg` | 390×844 | `866ab2e46bfc` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 072 | `02-v2-rooms-figma-24-dec/phone/06-lesson-feedback.jpg` | 390×844 | `c76277725bb7` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 073 | `02-v2-rooms-figma-24-dec/phone/07-library-subject.jpg` | 390×844 | `9724642762ba` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 074 | `02-v2-rooms-figma-24-dec/phone/08-review.jpg` | 390×844 | `68aa2ced731e` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 075 | `02-v2-rooms-figma-24-dec/phone/09-plan.jpg` | 390×844 | `acf64fd450a0` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 076 | `02-v2-rooms-figma-24-dec/phone/10-exam.jpg` | 390×844 | `61d371762846` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 077 | `02-v2-rooms-figma-24-dec/phone/11-insights.jpg` | 390×844 | `58b01568db11` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 078 | `02-v2-rooms-figma-24-dec/phone/12-settings.jpg` | 390×844 | `5c114e182520` | V2 تدفقات هاتف: دخول→درس→Recall→تقييم→مراجعة/امتحان |
| 079 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/01-sage-whiskers-light-mobile.jpg` | 390×844 | `2103cd23168f` | V2 مقارنة الغرف/الإضاءة |
| 080 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/02-sage-whiskers-dark-mobile.jpg` | 390×844 | `e0946ce98e2b` | V2 مقارنة الغرف/الإضاءة |
| 081 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/03-sage-whiskers-light-desktop.jpg` | 1440×900 | `dce51c2a8086` | V2 مقارنة الغرف/الإضاءة |
| 082 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/04-sage-whiskers-dark-desktop.jpg` | 1440×900 | `3baf62b29849` | V2 مقارنة الغرف/الإضاءة |
| 083 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/05-snow-white-light-mobile.jpg` | 390×844 | `ba9b3cae3c54` | V2 مقارنة الغرف/الإضاءة |
| 084 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/06-snow-white-dark-mobile.jpg` | 390×844 | `834331326c28` | V2 مقارنة الغرف/الإضاءة |
| 085 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/07-snow-white-light-desktop.jpg` | 1440×900 | `0eb926a425fd` | V2 مقارنة الغرف/الإضاءة |
| 086 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/08-snow-white-dark-desktop.jpg` | 1440×900 | `d7da85530898` | V2 مقارنة الغرف/الإضاءة |
| 087 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/09-cream-fur-light-mobile.jpg` | 390×844 | `45c4a4b6f00e` | V2 مقارنة الغرف/الإضاءة |
| 088 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/10-cream-fur-dark-mobile.jpg` | 390×844 | `544eda9d3ecc` | V2 مقارنة الغرف/الإضاءة |
| 089 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/11-cream-fur-light-desktop.jpg` | 1440×900 | `51766ddc1e08` | V2 مقارنة الغرف/الإضاءة |
| 090 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/12-cream-fur-dark-desktop.jpg` | 1440×900 | `8df0c81c6f30` | V2 مقارنة الغرف/الإضاءة |
| 091 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/13-kitten-caramel-light-mobile.jpg` | 390×844 | `6d1aa7aa7957` | V2 مقارنة الغرف/الإضاءة |
| 092 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/14-kitten-caramel-dark-mobile.jpg` | 390×844 | `8fbdbcc023f9` | V2 مقارنة الغرف/الإضاءة |
| 093 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/15-kitten-caramel-light-desktop.jpg` | 1440×900 | `9f6cb91d873c` | V2 مقارنة الغرف/الإضاءة |
| 094 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/16-kitten-caramel-dark-desktop.jpg` | 1440×900 | `e9f718b7a7f5` | V2 مقارنة الغرف/الإضاءة |
| 095 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/17-coffee-brown-light-mobile.jpg` | 390×844 | `2e3618337f92` | V2 مقارنة الغرف/الإضاءة |
| 096 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/18-coffee-brown-dark-mobile.jpg` | 390×844 | `b49f42560944` | V2 مقارنة الغرف/الإضاءة |
| 097 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/19-coffee-brown-light-desktop.jpg` | 1440×900 | `7f6d54e62452` | V2 مقارنة الغرف/الإضاءة |
| 098 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/20-coffee-brown-dark-desktop.jpg` | 1440×900 | `1806f38ba4e8` | V2 مقارنة الغرف/الإضاءة |
| 099 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/21-ocean-granite-light-mobile.jpg` | 390×844 | `02e5f1d148b8` | V2 مقارنة الغرف/الإضاءة |
| 100 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/22-ocean-granite-dark-mobile.jpg` | 390×844 | `3fef373a2983` | V2 مقارنة الغرف/الإضاءة |
| 101 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/23-ocean-granite-light-desktop.jpg` | 1440×900 | `ec374013fc97` | V2 مقارنة الغرف/الإضاءة |
| 102 | `02-v2-rooms-figma-24-dec/six-rooms-light-dark/24-ocean-granite-dark-desktop.jpg` | 1440×900 | `ee3b7282d3c7` | V2 مقارنة الغرف/الإضاءة |
| 103 | `03-v2-app-24-dec/01-home-plant-sage.jpg` | 940×938 | `3a8fbd7d4f9c` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 104 | `03-v2-app-24-dec/02-memory-palace-3d.jpg` | 940×784 | `fe817a5ae2ab` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 105 | `03-v2-app-24-dec/03-memory-palace-kitchen-3d.jpg` | 940×782 | `16bb89cdc66b` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 106 | `03-v2-app-24-dec/04-build-a-computer-3d-step3.jpg` | 940×1168 | `754f678e1b3d` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 107 | `03-v2-app-24-dec/05-home-plant-ocean.jpg` | 940×938 | `7565cb09ce5d` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 108 | `03-v2-app-24-dec/06-home-plant-cream.jpg` | 940×938 | `14aa5b97f7c1` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 109 | `03-v2-app-24-dec/07-home-plant-coffee-dark.jpg` | 940×938 | `8de756e8482b` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 110 | `03-v2-app-24-dec/08-home-plant-snow.jpg` | 940×938 | `993ac52855fe` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 111 | `03-v2-app-24-dec/09-home-hero-laptop.jpg` | 940×388 | `74c90e1e2920` | V2 نبات/قصر/زاوية مشهد؛ 106 اختبار تركيب |
| 112 | `03-v2-app-24-dec/10-build-a-computer-3d-done.jpg` | 940×1168 | `4dc66cf06a6d` | V2 مختبر 3D CPU/PC/network state |
| 113 | `03-v2-app-24-dec/11-inside-processor-3d-1.jpg` | 940×1100 | `208a0aadf855` | V2 مختبر 3D CPU/PC/network state |
| 114 | `03-v2-app-24-dec/12-inside-processor-3d-2.jpg` | 940×1100 | `582b358155d2` | V2 مختبر 3D CPU/PC/network state |
| 115 | `03-v2-app-24-dec/13-processor-lab-3d.jpg` | 940×1684 | `94dda141a960` | V2 مختبر 3D CPU/PC/network state |
| 116 | `03-v2-app-24-dec/14-network-3d-1.jpg` | 940×1316 | `a1d527bc2bc1` | V2 مختبر 3D CPU/PC/network state |
| 117 | `03-v2-app-24-dec/15-network-3d-2.jpg` | 940×1316 | `034cf9d9e99a` | V2 مختبر 3D CPU/PC/network state |
| 118 | `03-v2-app-24-dec/16-notes-laptop.jpg` | 1400×886 | `a097462994ef` | V2 ملاحظات/دخول Desktop |
| 119 | `03-v2-app-24-dec/17-login-laptop.jpg` | 1400×886 | `38353b0badd2` | V2 ملاحظات/دخول Desktop |
| 120 | `03-v2-app-24-dec/18-network-phone.jpg` | 536×2172 | `f62bb6d3c6be` | V2 محاكاة هاتف: حالات وcontrols |
| 121 | `03-v2-app-24-dec/19-vlan-phone.jpg` | 536×1154 | `ddac675c73a8` | V2 محاكاة هاتف: حالات وcontrols |
| 122 | `03-v2-app-24-dec/20-cpu-cycle-phone.jpg` | 536×980 | `647b5d0f2985` | V2 محاكاة هاتف: حالات وcontrols |
| 123 | `03-v2-app-24-dec/21-inside-computer-phone.jpg` | 536×1090 | `57a00a91a8a5` | V2 محاكاة هاتف: حالات وcontrols |
| 124 | `03-v2-app-24-dec/22-sql-join-phone.jpg` | 536×1066 | `fd70b59fa0f1` | V2 محاكاة هاتف: حالات وcontrols |
| 125 | `03-v2-app-24-dec/23-report-parts-phone.jpg` | 536×1512 | `48819714e17b` | V2 محاكاة هاتف: حالات وcontrols |
| 126 | `03-v2-app-24-dec/24-switch-learning.jpg` | 940×1036 | `55f82bc6daca` | V2 محاكاة 2D/phone: section 7 |
| 127 | `03-v2-app-24-dec/25-ethernet-frame.jpg` | 940×672 | `c96d5d60b5f8` | V2 محاكاة 2D/phone: section 7 |
| 128 | `03-v2-app-24-dec/26-spanning-tree.jpg` | 940×998 | `2b87f10ffadb` | V2 محاكاة 2D/phone: section 7 |
| 129 | `03-v2-app-24-dec/27-stp-port-states.jpg` | 940×728 | `5e0e0c888a3d` | V2 محاكاة 2D/phone: section 7 |
| 130 | `03-v2-app-24-dec/28-processor-lab.jpg` | 940×1228 | `81f7d9c592a1` | V2 محاكاة 2D/phone: section 7 |
| 131 | `03-v2-app-24-dec/29-build-a-computer.jpg` | 940×1044 | `23152f94ac6b` | V2 محاكاة 2D/phone: section 7 |
| 132 | `03-v2-app-24-dec/30-visual-basic-lab.jpg` | 940×1280 | `09b2d4f85b5d` | V2 محاكاة 2D/phone: section 7 |
| 133 | `03-v2-app-24-dec/31-computer-faults.jpg` | 940×910 | `246c18d0b7b6` | V2 محاكاة 2D/phone: section 7 |
| 134 | `03-v2-app-24-dec/32-file-paths.jpg` | 940×1360 | `5b2a6499191b` | V2 محاكاة 2D/phone: section 7 |
| 135 | `03-v2-app-24-dec/33-processes.jpg` | 940×810 | `eeff8ee34f53` | V2 محاكاة 2D/phone: section 7 |
| 136 | `03-v2-app-24-dec/34-permissions.jpg` | 940×1220 | `15fdf457f0b6` | V2 محاكاة 2D/phone: section 7 |
| 137 | `03-v2-app-24-dec/35-sql-lab.jpg` | 940×1032 | `6fbf3f06e5a7` | V2 محاكاة 2D/phone: section 7 |
| 138 | `03-v2-app-24-dec/36-erd.jpg` | 940×826 | `13ec8abd81be` | V2 محاكاة 2D/phone: section 7 |
| 139 | `03-v2-app-24-dec/37-normal-forms.jpg` | 940×924 | `70d3d5e007ab` | V2 محاكاة 2D/phone: section 7 |
| 140 | `03-v2-app-24-dec/38-transactions.jpg` | 940×870 | `37ce833d2ac4` | V2 محاكاة 2D/phone: section 7 |
| 141 | `03-v2-app-24-dec/39-visual-basic-phone.jpg` | 448×1644 | `b0ebf0b47d18` | V2 محاكاة 2D/phone: section 7 |
| 142 | `03-v2-app-24-dec/40-computer-faults-phone.jpg` | 446×1172 | `36bcb34972a3` | V2 محاكاة 2D/phone: section 7 |
| 143 | `04-quiet-home-23-dec/1-phone-night.jpg` | 1236×2745 | `793248a5dd47` | Quiet Home: تكوين hero وreview ladder |
| 144 | `04-quiet-home-23-dec/2-phone-day.jpg` | 1236×2745 | `a9ab977091c1` | Quiet Home: تكوين hero وreview ladder |
| 145 | `04-quiet-home-23-dec/3-phone-night-full-page.jpg` | 1236×5070 | `11272dc2a731` | Quiet Home: تكوين hero وreview ladder |
| 146 | `04-quiet-home-23-dec/4-phone-day-full-page.jpg` | 1236×5070 | `6371ef941671` | Quiet Home: تكوين hero وreview ladder |
| 147 | `04-quiet-home-23-dec/5-laptop-night.jpg` | 2880×3180 | `3ae3be39dc7f` | Quiet Home: تكوين hero وreview ladder |
| 148 | `04-quiet-home-23-dec/6-laptop-day.jpg` | 2880×3180 | `bfd11c90ecea` | Quiet Home: تكوين hero وreview ladder |
| 149 | `04-quiet-home-23-dec/3d-scenes/desk_day.jpg` | 2880×1800 | `c7b01778c793` | Quiet Home: scene دون واجهة |
| 150 | `04-quiet-home-23-dec/3d-scenes/desk_night.jpg` | 2880×1800 | `debd906f1929` | Quiet Home: scene دون واجهة |
| 151 | `04-quiet-home-23-dec/3d-scenes/phone_day.jpg` | 1236×2400 | `5b6e19c634db` | Quiet Home: scene دون واجهة |
| 152 | `04-quiet-home-23-dec/3d-scenes/phone_night.jpg` | 1236×2400 | `4650cbae3d4f` | Quiet Home: scene دون واجهة |
| 153 | `05-v5-aurora-nova-21-22-dec/figma-nova-and-components.jpg` | 2700×2216 | `6f5827602317` | Nova design components/mascot |
| 154 | `05-v5-aurora-nova-21-22-dec/app/cpu2d-desk-dark.jpg` | 1440×1333 | `8c1195242b1b` | Nova CPU 2D/3D أو Focus |
| 155 | `05-v5-aurora-nova-21-22-dec/app/cpu3d-desk-dark.jpg` | 1440×1333 | `e5b841aa6e1a` | Nova CPU 2D/3D أو Focus |
| 156 | `05-v5-aurora-nova-21-22-dec/app/focus-desk-light.jpg` | 1440×900 | `4885ba2a306c` | Nova CPU 2D/3D أو Focus |
| 157 | `05-v5-aurora-nova-21-22-dec/app/focus-phone-dark.jpg` | 780×1960 | `d66960e55b02` | Nova CPU 2D/3D أو Focus |
| 158 | `05-v5-aurora-nova-21-22-dec/app/home-desk-dark.jpg` | 1440×2265 | `1a2bd5654fa3` | Nova Home رحلة ومواد |
| 159 | `05-v5-aurora-nova-21-22-dec/app/home-desk-light.jpg` | 1440×2265 | `6fd9a4a7f67c` | Nova Home رحلة ومواد |
| 160 | `05-v5-aurora-nova-21-22-dec/app/home-phone-dark.jpg` | 780×7374 | `bb467f19dbc4` | Nova Home رحلة ومواد |
| 161 | `05-v5-aurora-nova-21-22-dec/app/home-phone-light.jpg` | 780×7374 | `1dd3acd3375e` | Nova Home رحلة ومواد |
| 162 | `05-v5-aurora-nova-21-22-dec/app/performance-cortex-desk-dark.jpg` | 1440×3248 | `2502ca4a731c` | Nova أداء/مادة/شبكة |
| 163 | `05-v5-aurora-nova-21-22-dec/app/subject-switching-desk-dark.png` | 939×1100 | `b0a3c7906316` | Nova أداء/مادة/شبكة |
| 164 | `05-v5-aurora-nova-21-22-dec/app/switching-lab-network.png` | 502×252 | `340a7125832c` | Nova أداء/مادة/شبكة |
| 165 | `05-v5-aurora-nova-21-22-dec/figma-screens/01-home-desktop-twilight.jpg` | 1440×2026 | `2a8d92689531` | Nova Figma day/twilight: layout/function |
| 166 | `05-v5-aurora-nova-21-22-dec/figma-screens/02-home-mobile-twilight.jpg` | 390×2741 | `f120ebb64d70` | Nova Figma day/twilight: layout/function |
| 167 | `05-v5-aurora-nova-21-22-dec/figma-screens/03-home-mobile-day.jpg` | 390×2741 | `8dbc1b8af186` | Nova Figma day/twilight: layout/function |
| 168 | `05-v5-aurora-nova-21-22-dec/figma-screens/04-subject-universe-desktop-twilight.jpg` | 1440×1688 | `855a816c41ee` | Nova Figma day/twilight: layout/function |
| 169 | `05-v5-aurora-nova-21-22-dec/figma-screens/05-subject-universe-mobile-twilight.jpg` | 390×2070 | `469bc5334608` | Nova Figma day/twilight: layout/function |
| 170 | `05-v5-aurora-nova-21-22-dec/figma-screens/06-subject-universe-mobile-day.jpg` | 390×2070 | `cf0627063e01` | Nova Figma day/twilight: layout/function |
| 171 | `05-v5-aurora-nova-21-22-dec/figma-screens/07-study-environment-desktop-twilight.jpg` | 1440×1044 | `00a932cb598e` | Nova Figma day/twilight: layout/function |
| 172 | `05-v5-aurora-nova-21-22-dec/figma-screens/08-study-environment-mobile-twilight.jpg` | 390×1961 | `6db4ae4e8bd7` | Nova Figma day/twilight: layout/function |
| 173 | `05-v5-aurora-nova-21-22-dec/figma-screens/09-study-environment-mobile-day.jpg` | 390×1961 | `cae87ba2cd12` | Nova Figma day/twilight: layout/function |
| 174 | `05-v5-aurora-nova-21-22-dec/figma-screens/10-interactive-learning-lab-desktop-twilight.jpg` | 1440×1232 | `031d51284a95` | Nova Figma day/twilight: layout/function |
| 175 | `05-v5-aurora-nova-21-22-dec/figma-screens/11-interactive-learning-lab-mobile-twilight.jpg` | 390×2040 | `d92609851836` | Nova Figma day/twilight: layout/function |
| 176 | `05-v5-aurora-nova-21-22-dec/figma-screens/12-interactive-learning-lab-mobile-day.jpg` | 390×2040 | `41bce73b4577` | Nova Figma day/twilight: layout/function |
| 177 | `05-v5-aurora-nova-21-22-dec/figma-screens/13-performance-achievements-desktop-twilight.jpg` | 1440×2099 | `bab5b98ac1a4` | Nova Figma day/twilight: layout/function |
| 178 | `05-v5-aurora-nova-21-22-dec/figma-screens/14-performance-achievements-mobile-twilight.jpg` | 390×3859 | `339be5d0811e` | Nova Figma day/twilight: layout/function |
| 179 | `05-v5-aurora-nova-21-22-dec/figma-screens/15-performance-achievements-mobile-day.jpg` | 390×3859 | `b8cf92110a81` | Nova Figma day/twilight: layout/function |
| 180 | `05-v5-aurora-nova-21-22-dec/figma-screens/16-study-environment-desktop-day.jpg` | 1440×1044 | `90ca4b0ca86f` | Nova Figma day/twilight: layout/function |
| 181 | `05-v5-aurora-nova-21-22-dec/figma-screens/17-interactive-learning-lab-desktop-day.jpg` | 1440×1232 | `7f8893cd6589` | Nova Figma day/twilight: layout/function |
| 182 | `05-v5-aurora-nova-21-22-dec/figma-screens/18-subject-universe-desktop-day.jpg` | 1440×1688 | `0443bb1499fa` | Nova Figma day/twilight: layout/function |
| 183 | `05-v5-aurora-nova-21-22-dec/figma-screens/19-home-desktop-day.jpg` | 1440×2026 | `c2d22aa82467` | Nova Figma day/twilight: layout/function |
| 184 | `05-v5-aurora-nova-21-22-dec/figma-screens/20-performance-achievements-desktop-day.jpg` | 1440×2099 | `4e8ecfa90ce9` | Nova Figma day/twilight: layout/function |
| 185 | `06-claude-code-build-20-22-dec/account-menu-ar-dark-375.jpg` | 750×3372 | `0b35f511184b` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 186 | `06-claude-code-build-20-22-dec/design-system-ar-dark-375.jpg` | 375×10562 | `f1ceb63cbdce` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 187 | `06-claude-code-build-20-22-dec/design-system-ar-light-1440.jpg` | 1440×5495 | `4d33df22b216` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 188 | `06-claude-code-build-20-22-dec/home-ar-dark-375.jpg` | 750×3372 | `b8b4667a23b8` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 189 | `06-claude-code-build-20-22-dec/home-ar-light-1440.jpg` | 2880×1800 | `18da38d0ceb8` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 190 | `06-claude-code-build-20-22-dec/home-en-dark-1440.jpg` | 2880×1826 | `6ac1703a13fd` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 191 | `06-claude-code-build-20-22-dec/institute-chooser-ar-dark-375.jpg` | 750×1624 | `f3543a8af3f3` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 192 | `06-claude-code-build-20-22-dec/login-ar-dark-375.jpg` | 750×1624 | `fcff8ab9e965` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 193 | `06-claude-code-build-20-22-dec/login-ar-light-1440.jpg` | 2880×1800 | `99348eb84c88` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 194 | `06-claude-code-build-20-22-dec/login-en-light-375.jpg` | 750×1624 | `0e0bf610fada` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 195 | `06-claude-code-build-20-22-dec/session-ended-ar-dark-375.jpg` | 750×1624 | `a6596173023b` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 196 | `06-claude-code-build-20-22-dec/settings-ar-dark-375.jpg` | 750×8308 | `1fd0bdae458b` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 197 | `06-claude-code-build-20-22-dec/settings-ar-light-1440.jpg` | 2880×6952 | `96a28ad08fe2` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 198 | `06-claude-code-build-20-22-dec/earlier-versions/account-menu-ar-dark-375-0af6.jpg` | 750×3372 | `b1fcfbda7f97` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 199 | `06-claude-code-build-20-22-dec/earlier-versions/design-system-ar-light-1440.jpg` | 1440×5495 | `57762158d4c3` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 200 | `06-claude-code-build-20-22-dec/earlier-versions/home-ar-dark-375-5148.jpg` | 750×3372 | `38f21727aed3` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 201 | `06-claude-code-build-20-22-dec/earlier-versions/home-ar-dark-375.jpg` | 750×3372 | `15058dd76ab7` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 202 | `06-claude-code-build-20-22-dec/earlier-versions/home-ar-light-1440-9810.jpg` | 2880×1800 | `f779b805b771` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 203 | `06-claude-code-build-20-22-dec/earlier-versions/home-ar-light-1440.jpg` | 2880×1800 | `ca221c198f00` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 204 | `06-claude-code-build-20-22-dec/earlier-versions/home-en-dark-1440-289f.jpg` | 2880×1826 | `0b291f6b8bf8` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 205 | `06-claude-code-build-20-22-dec/earlier-versions/institute-chooser-ar-dark-375-f62d.jpg` | 750×1624 | `22c10802b6bb` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 206 | `06-claude-code-build-20-22-dec/earlier-versions/login-ar-dark-375-79e1.jpg` | 750×1624 | `d30aea93990c` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 207 | `06-claude-code-build-20-22-dec/earlier-versions/login-ar-light-1440-e708.jpg` | 2880×1800 | `6312f61ff5ca` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 208 | `06-claude-code-build-20-22-dec/earlier-versions/login-ar-light-1440.jpg` | 2880×1800 | `21634f1d5ca2` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 209 | `06-claude-code-build-20-22-dec/earlier-versions/login-en-light-375-3589.jpg` | 750×1624 | `ffe9587b8551` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 210 | `06-claude-code-build-20-22-dec/earlier-versions/session-ended-ar-dark-375-a281.jpg` | 750×1624 | `d0e32b623c75` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 211 | `06-claude-code-build-20-22-dec/earlier-versions/settings-ar-dark-375-ba2c.jpg` | 750×8308 | `98b37d10143a` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 212 | `06-claude-code-build-20-22-dec/earlier-versions/settings-ar-light-1440-b09c.jpg` | 2880×6952 | `cdccd7dd7bcf` | Claude Code حساب/تسجيل/تصميم/empty/إعدادات |
| 213 | `07-first-calm-prototype-23-dec/01.jpg` | 563×1218 | `06df36ecae0e` | Calm Prototype: استرجاع + demo |
| 214 | `07-first-calm-prototype-23-dec/02.jpg` | 727×545 | `39ab68557830` | Calm Prototype: استرجاع + demo |
| 215 | `07-first-calm-prototype-23-dec/03.jpg` | 727×545 | `369b602c5abc` | Calm Prototype: استرجاع + demo |
| 216 | `07-first-calm-prototype-23-dec/04.jpg` | 338×731 | `445f43e2f599` | Calm Prototype: استرجاع + demo |
| 217 | `08-cobalt-app-21-dec/001-login-phone-light.jpg` | 1082×2202 | `a18ac47328e3` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 218 | `08-cobalt-app-21-dec/002-home-phone-light.jpg` | 1082×5885 | `87ad2ea79879` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 219 | `08-cobalt-app-21-dec/003-subjects-phone-light.jpg` | 1082×4355 | `ce8f27db0572` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 220 | `08-cobalt-app-21-dec/004-subject-phone-light.jpg` | 1082×3840 | `703bf0d8fe24` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 221 | `08-cobalt-app-21-dec/005-subject-tab2-phone-light.jpg` | 1082×6773 | `4823df82ce82` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 222 | `08-cobalt-app-21-dec/006-chapter-tab1-phone-light.jpg` | 1082×2688 | `45e569c72588` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 223 | `08-cobalt-app-21-dec/007-chapter-tab2-phone-light.jpg` | 1082×2688 | `b2c3901ed374` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 224 | `08-cobalt-app-21-dec/008-chapter-tab3-phone-light.jpg` | 1082×3271 | `4a9307d3f741` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 225 | `08-cobalt-app-21-dec/009-chapter-tab4-phone-light.jpg` | 1082×2557 | `7f62485923a5` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 226 | `08-cobalt-app-21-dec/010-quiz-phone-light.jpg` | 1082×2202 | `72a2e822033b` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 227 | `08-cobalt-app-21-dec/011-reviews-phone-light.jpg` | 1082×5775 | `fd52d49fe0fe` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 228 | `08-cobalt-app-21-dec/012-performance-phone-light.jpg` | 1082×9303 | `33655bf7d6fb` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 229 | `08-cobalt-app-21-dec/013-settings-phone-light.jpg` | 1082×4515 | `a437548f13f2` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 230 | `08-cobalt-app-21-dec/014-login-desk-light.jpg` | 1366×900 | `645628045b19` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 231 | `08-cobalt-app-21-dec/015-home-desk-light.jpg` | 1366×1338 | `64c1d3ce3343` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 232 | `08-cobalt-app-21-dec/016-subjects-desk-light.jpg` | 1366×900 | `2e803bf127e0` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 233 | `08-cobalt-app-21-dec/017-subject-desk-light.jpg` | 1366×1177 | `01f8ce5c68b6` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 234 | `08-cobalt-app-21-dec/018-subject-tab2-desk-light.jpg` | 1366×1629 | `f2491270468b` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 235 | `08-cobalt-app-21-dec/019-chapter-tab1-desk-light.jpg` | 1366×900 | `89f79dc28f93` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 236 | `08-cobalt-app-21-dec/020-chapter-tab2-desk-light.jpg` | 1366×900 | `b5cfa0b122ab` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 237 | `08-cobalt-app-21-dec/021-chapter-tab3-desk-light.jpg` | 1366×900 | `e6eb40864dee` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 238 | `08-cobalt-app-21-dec/022-chapter-tab4-desk-light.jpg` | 1366×900 | `411d7795ce81` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 239 | `08-cobalt-app-21-dec/023-quiz-desk-light.jpg` | 1366×900 | `d5ce5083dd86` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 240 | `08-cobalt-app-21-dec/024-reviews-desk-light.jpg` | 1366×1198 | `4f249e292cb9` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 241 | `08-cobalt-app-21-dec/025-performance-desk-light.jpg` | 1366×1773 | `418ec46484a3` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 242 | `08-cobalt-app-21-dec/026-settings-desk-light.jpg` | 1366×1460 | `7583e039040c` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 243 | `08-cobalt-app-21-dec/027-login-phone-dark.jpg` | 1082×2202 | `63c190738af5` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 244 | `08-cobalt-app-21-dec/028-home-phone-dark.jpg` | 1082×5885 | `31e1bbf83f5c` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 245 | `08-cobalt-app-21-dec/029-subjects-phone-dark.jpg` | 1082×4355 | `521181d3c5c1` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 246 | `08-cobalt-app-21-dec/030-subject-phone-dark.jpg` | 1082×3840 | `6bec5b3b91a4` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 247 | `08-cobalt-app-21-dec/031-subject-tab2-phone-dark.jpg` | 1082×6773 | `f82e7bec5dcc` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 248 | `08-cobalt-app-21-dec/032-chapter-tab1-phone-dark.jpg` | 1082×2688 | `792d23695d59` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 249 | `08-cobalt-app-21-dec/033-chapter-tab2-phone-dark.jpg` | 1082×2688 | `78c8eb87b367` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 250 | `08-cobalt-app-21-dec/034-chapter-tab3-phone-dark.jpg` | 1082×3271 | `b340a4dcd36e` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 251 | `08-cobalt-app-21-dec/035-chapter-tab4-phone-dark.jpg` | 1082×2557 | `7316cd3d2d9d` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 252 | `08-cobalt-app-21-dec/036-quiz-phone-dark.jpg` | 1082×2202 | `9ce93e573e94` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 253 | `08-cobalt-app-21-dec/037-reviews-phone-dark.jpg` | 1082×5775 | `e2d4f7086238` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 254 | `08-cobalt-app-21-dec/038-performance-phone-dark.jpg` | 1082×9303 | `c68266e141e1` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 255 | `08-cobalt-app-21-dec/039-settings-phone-dark.jpg` | 1082×4515 | `fec105baa941` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 256 | `08-cobalt-app-21-dec/040-login-desk-dark.jpg` | 1366×900 | `9cff3601024d` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 257 | `08-cobalt-app-21-dec/041-home-desk-dark.jpg` | 1366×1338 | `2358be204276` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 258 | `08-cobalt-app-21-dec/042-subjects-desk-dark.jpg` | 1366×900 | `bab383702de1` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 259 | `08-cobalt-app-21-dec/043-subject-desk-dark.jpg` | 1366×1177 | `acf59e12425d` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 260 | `08-cobalt-app-21-dec/044-subject-tab2-desk-dark.jpg` | 1366×1629 | `5c3c8eb85ab2` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 261 | `08-cobalt-app-21-dec/045-chapter-tab1-desk-dark.jpg` | 1366×900 | `38842541ac4a` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 262 | `08-cobalt-app-21-dec/046-chapter-tab2-desk-dark.jpg` | 1366×900 | `3354a6f1502a` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 263 | `08-cobalt-app-21-dec/047-chapter-tab3-desk-dark.jpg` | 1366×900 | `61206ce11d5a` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 264 | `08-cobalt-app-21-dec/048-chapter-tab4-desk-dark.jpg` | 1366×900 | `5579fb729b42` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 265 | `08-cobalt-app-21-dec/049-quiz-desk-dark.jpg` | 1366×900 | `ec4b25a1560d` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 266 | `08-cobalt-app-21-dec/050-reviews-desk-dark.jpg` | 1366×1198 | `6d8a9ba8d914` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 267 | `08-cobalt-app-21-dec/051-performance-desk-dark.jpg` | 1366×1773 | `bfb033c6eda4` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 268 | `08-cobalt-app-21-dec/052-settings-desk-dark.jpg` | 1366×1460 | `00e23904acc8` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 269 | `08-cobalt-app-21-dec/boards/board-desk-dark.jpg` | 2380×2679 | `cbe5787a76c9` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 270 | `08-cobalt-app-21-dec/boards/board-desk-light.jpg` | 2380×2679 | `f39f909714fd` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 271 | `08-cobalt-app-21-dec/boards/board-phone-dark.jpg` | 2324×3084 | `827e14e46329` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 272 | `08-cobalt-app-21-dec/boards/board-phone-light.jpg` | 2324×3084 | `a7c55dfea518` | Cobalt تنقل ومصادر ومراجعة وأداء؛ light/dark |
| 273 | `09-colour-trials-21-dec/v10-palettes-mine-dark-desk.jpg` | 1872×2112 | `f45badd9aff8` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 274 | `09-colour-trials-21-dec/v10-palettes-mine-light-desk.jpg` | 1872×2112 | `ee00ea017da3` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 275 | `09-colour-trials-21-dec/v10-palettes-mine-phone-home.jpg` | 2688×1940 | `9f46f74080a0` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 276 | `09-colour-trials-21-dec/v11-pick-04-desk.jpg` | 1366×900 | `760ab1700197` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 277 | `09-colour-trials-21-dec/v11-pick-04-home.jpg` | 1082×2202 | `2aca37fe3d6d` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 278 | `09-colour-trials-21-dec/v11-pick-05-desk.jpg` | 1366×900 | `b852d849482e` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 279 | `09-colour-trials-21-dec/v11-pick-05-home.jpg` | 1082×2202 | `a2ef51ab2183` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 280 | `09-colour-trials-21-dec/v11-pick-06-desk.jpg` | 1366×900 | `a188085c8dc8` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 281 | `09-colour-trials-21-dec/v11-pick-06-home.jpg` | 1082×2202 | `3e19dac049cf` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 282 | `09-colour-trials-21-dec/v11-pick-07-desk.jpg` | 1366×900 | `46c06224ea84` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 283 | `09-colour-trials-21-dec/v11-pick-07-home.jpg` | 1082×2202 | `d328556bcac7` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 284 | `09-colour-trials-21-dec/v12-cobalt-berry-A-desk.jpg` | 1366×2279 | `648251e346ce` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 285 | `09-colour-trials-21-dec/v12-cobalt-berry-A-home.jpg` | 1082×2202 | `bd633f3dc949` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 286 | `09-colour-trials-21-dec/v12-cobalt-berry-A-phone.jpg` | 1082×2202 | `413d2763a661` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 287 | `09-colour-trials-21-dec/v12-cobalt-berry-B-desk.jpg` | 1366×2279 | `3724dd9ee00c` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 288 | `09-colour-trials-21-dec/v12-cobalt-berry-B-home.jpg` | 1082×2202 | `f2cd1bcfbcde` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 289 | `09-colour-trials-21-dec/v12-cobalt-berry-C-desk.jpg` | 1366×2279 | `46a1f46c34bb` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 290 | `09-colour-trials-21-dec/v12-cobalt-berry-C-home.jpg` | 1082×2202 | `335bd1daa785` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 291 | `09-colour-trials-21-dec/v12-cobalt-berry-C-phone.jpg` | 1082×2202 | `4b87683be907` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 292 | `09-colour-trials-21-dec/v13-home-light-desk.jpg` | 1366×1311 | `5d893eb891e5` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 293 | `09-colour-trials-21-dec/v13-performance-light-desk.jpg` | 1366×2279 | `954eae95098a` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 294 | `09-colour-trials-21-dec/v13-phones-light-dark.jpg` | 2264×1340 | `7f3f2f1d567b` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 295 | `09-colour-trials-21-dec/v8-palettes-gallery-desk-1.jpg` | 1872×2808 | `4c1a127b8bf0` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 296 | `09-colour-trials-21-dec/v8-palettes-gallery-desk-2.jpg` | 1872×2112 | `59dd7dd73296` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 297 | `09-colour-trials-21-dec/v8-palettes-gallery-phone-home.jpg` | 3132×1940 | `9b0835739898` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 298 | `09-colour-trials-21-dec/v9-palettes-set2-desk-1.jpg` | 1872×2808 | `70124e5db6b6` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 299 | `09-colour-trials-21-dec/v9-palettes-set2-desk-2.jpg` | 1872×2808 | `27d99a71c5d4` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 300 | `09-colour-trials-21-dec/v9-palettes-set2-desk-3.jpg` | 1872×2112 | `272299636e72` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 301 | `09-colour-trials-21-dec/v9-palettes-set2-phone-home.jpg` | 3132×2898 | `d974dc8da2ba` | Colour Trial: اختبار ألوان على نفس المحتوى |
| 302 | `10-first-versions-20-21-dec/phase2-home-laptop.png` | 1280×860 | `61b798eb908f` | First version: home/subject |
| 303 | `10-first-versions-20-21-dec/phase2-home-phone.png` | 1082×5568 | `d667e339fbc0` | First version: home/subject |
| 304 | `10-first-versions-20-21-dec/phase2-subject-phone.png` | 1082×3032 | `418abb72d998` | First version: home/subject |
| 305 | `10-first-versions-20-21-dec/v2-home-laptop.png` | 1280×860 | `0b177c56de7b` | First version: home/subject |
| 306 | `10-first-versions-20-21-dec/v2-home-phone.png` | 649×1440 | `c074696c544f` | First version: home/subject |
| 307 | `10-first-versions-20-21-dec/v2-subject-phone.png` | 649×1440 | `b73186bd05a8` | First version: home/subject |
| 308 | `10-first-versions-20-21-dec/v3-library-add-video-phone.png` | 412×915 | `700404eb038e` | First version: إضافة مصدر/سؤال/quiz |
| 309 | `10-first-versions-20-21-dec/v3-library-questions-phone.png` | 412×915 | `80767d33e92f` | First version: إضافة مصدر/سؤال/quiz |
| 310 | `10-first-versions-20-21-dec/v4-progress-phone.png` | 412×915 | `8b884fd21934` | First version: إضافة مصدر/سؤال/quiz |
| 311 | `10-first-versions-20-21-dec/v4-question-bank-phone.png` | 412×915 | `e89c59a1d2d8` | First version: إضافة مصدر/سؤال/quiz |
| 312 | `10-first-versions-20-21-dec/v4-question-dialog-phone.png` | 412×915 | `e0bcf6f77a29` | First version: إضافة مصدر/سؤال/quiz |
| 313 | `10-first-versions-20-21-dec/v4-quiz-question-phone.png` | 412×915 | `d04aa238f3d9` | First version: إضافة مصدر/سؤال/quiz |
| 314 | `10-first-versions-20-21-dec/v4-quiz-results-phone.png` | 412×915 | `d6f662993f2f` | First version: إضافة مصدر/سؤال/quiz |
| 315 | `10-first-versions-20-21-dec/v4-reviews-methods-phone.png` | 412×915 | `903f285b42ae` | First version: review/advice/analytics |
| 316 | `10-first-versions-20-21-dec/v4-reviews-phone.png` | 412×915 | `7e1066c696e6` | First version: review/advice/analytics |
| 317 | `10-first-versions-20-21-dec/v5-performance-advice-phone.png` | 412×915 | `70da814d21a6` | First version: review/advice/analytics |
| 318 | `10-first-versions-20-21-dec/v5-performance-phone.png` | 412×915 | `8a12da926054` | First version: review/advice/analytics |
| 319 | `10-first-versions-20-21-dec/v5-performance-subject-phone.png` | 412×915 | `ec8f2c69def2` | First version: review/advice/analytics |
| 320 | `10-first-versions-20-21-dec/v6-home-phone.png` | 412×860 | `0c2af99c0777` | First version: قياس بصري للأداء والثيم |
| 321 | `10-first-versions-20-21-dec/v6-perf-1.png` | 412×860 | `7a7a1eb31a4e` | First version: قياس بصري للأداء والثيم |
| 322 | `10-first-versions-20-21-dec/v6-perf-2.png` | 412×860 | `339870c722ea` | First version: قياس بصري للأداء والثيم |
| 323 | `10-first-versions-20-21-dec/v6-perf-3.png` | 412×860 | `a009be920e35` | First version: قياس بصري للأداء والثيم |
| 324 | `10-first-versions-20-21-dec/v6-perf-laptop.png` | 1280×900 | `ca224b90b13b` | First version: قياس بصري للأداء والثيم |
| 325 | `10-first-versions-20-21-dec/v7-home-light-desk.png` | 1366×1311 | `4ee0e04ccb55` | First version: قياس بصري للأداء والثيم |
| 326 | `10-first-versions-20-21-dec/v7-performance-dark-desk.png` | 1366×2275 | `297eb1a72a89` | First version: قياس بصري للأداء والثيم |
| 327 | `10-first-versions-20-21-dec/v7-performance-light-desk.png` | 1366×2275 | `aa13447d82fe` | First version: قياس بصري للأداء والثيم |
| 328 | `10-first-versions-20-21-dec/v7-performance-light-phone.png` | 1082×11605 | `5854637ed978` | First version: قياس بصري للأداء والثيم |
| 329 | `11-icons/icon-claude-code-512.png` | 512×512 | `a8ca6e7cca12` | PWA icon مقارنة علامة واحدة |
| 330 | `11-icons/icon-v3-512.png` | 512×512 | `771a33a59861` | PWA icon مقارنة علامة واحدة |

## الملحق B — حدود التسليم

- المراجعة البصرية وفحص الأرشيف وقراءة السجلات هما ما تم إنجازه. لم أعد اختبار التطبيق المنشور أو أجهزة فعلية أو الوظائف أو الأنيميشن أو قواعد البيانات في هذه المهمة.
- لم أعدل GitHub أو Figma أو التطبيق، ولم أثبت أو أربط أدوات جديدة، ولم أدمج PR #3.
- كل معيار قبول أعلاه مطلوب من منفذ التصحيح؛ لا تُعتبر القائمة PASS.
