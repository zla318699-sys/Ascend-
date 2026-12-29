# حزمة تسليم ASCEND، 29 ديسمبر 2026

للقراية بس. الفرع ده ما يتدمجش ولا يتعمل عليه PR. الشغل الجديد على فرع لوحده طالع من `57406d2`.

ابدأ بـ`00-PROMPT.txt`. القسم 0 و3 و13 و22 الأول.

## تفتحها إزاي

```
git fetch origin claude/ascend-handoff-2026-12-29
git worktree add ../ascend-handoff-29 origin/claude/ascend-handoff-2026-12-29
```

الملفات في `handoff/2026-12-29/`.

## فيها إيه

| المكان | إيه ده |
|---|---|
| `00-PROMPT.txt` | البرومبت النهائي، النسخة 4.1. بيلغي شكل النسخة 3 |
| `look.json` | الألوان والمقاسات والأماكن. اقتراح، وADE هو الصح |
| `pictures/new/0-before-after.jpg` | قبل وبعد: الصفحة الأولى والتجربة والشرح |
| `pictures/new/1-path.jpg` | الصفحة الأولى: الطريق |
| `pictures/new/2-try.jpg` | الدرس: جرّب |
| `pictures/new/3-chosen.jpg` | بعد ما يختار |
| `pictures/new/4-wrong.jpg` | لما يغلط |
| `pictures/new/5-explain.jpg` | الشرح |
| `pictures/new/6-lit.jpg` | المحطة نوّرت |
| `pictures/new/7-lesson-in-seven-colours.jpg` | نفس الصفحة في السبع مواد |
| `pictures/character/ages.jpg` | أعمار الشخصية الأربعة، متوافق عليها. اسمها فانو |
| `pictures/character/feelings.jpg` | مشاعرها الـ15، متوافق عليها. بناؤها آخر حاجة |
| `pictures/worlds/` | السبع عوالم، وصورة تجمعهم |
| `pictures/too-playful/` | الدرس الأول اللي طلع لعبة زيادة. ما تعملش زيه |
| `art/` | رسومات من غير كلام (WebP)، وسكربتات الرسم في `art/scripts` |

السبع عوالم اترسموا قبل ما الصفحة الأولى تتغيّر: خد منهم العالم نفسه، وخد ترتيب الصفحة من `pictures/new/1-path.jpg`.

السكربتات للرسم بس. محتاجة `bpy` و`@napi-rs/canvas` وخط Baloo Bhaijaan 2، وما تدخلش التطبيق.
