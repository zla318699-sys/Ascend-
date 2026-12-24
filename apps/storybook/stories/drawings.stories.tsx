import { Copy, Check, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { SIMS } from '@/features/studio/registry';
import { Button, IconButton, SignSwap } from '@/ui/button';
import { EmptyState } from '@/ui/feedback';
import { RightMark, Turning } from '@/ui/moves';
import { Sketch, type SketchName } from '@/ui/sketch';
import { Tile } from '@/ui/tile';
import { Riding, Working } from '@/ui/working';
import preview from '../.storybook/preview';

const meta = preview.meta({ title: 'Drawings and moves' });

/** The plates of the studio: what each simulation does, drawn. Point at one. */
export const Atlas = meta.story({
  render: () => (
    <Tile className="overflow-clip">
      <ul className="atlas grid grid-cols-2 md:grid-cols-4">
        {SIMS.map((s) => <li key={s.id} className="grid content-start gap-2 p-4"><Sketch name={s.sketch} className="mx-auto w-32" /><strong className="font-title text-lead">{s.title[0]}</strong></li>)}
      </ul>
    </Tile>
  ),
});

const PLACES: [SketchName, string][] = [['loupe', 'مفيش صفحة هنا'], ['plug', 'الصفحة وقعت'], ['query', 'جرّب تسأل'], ['drawer', 'مفيش ملفات لسه'], ['format', 'مفيش ملاحظات لسه'], ['plot', 'مفيش امتحانات لسه'], ['sieve', 'مفيش أخطاء مفتوحة'], ['basket', 'مفيش بطاقات لسه'], ['dish', 'مفيش تنبيهات'], ['hub', 'مفيش طلاب لسه']];
/** What is not here yet. */
export const NotHereYet = meta.story({
  render: () => <div className="grid gap-4 md:grid-cols-2">{PLACES.map(([name, title]) => <Tile key={name} className="@container p-2"><EmptyState drawing={<Sketch name={name} />} title={title} hint="سطر واحد بيقول ليه، وإيه اللي بعده." /></Tile>)}</div>,
});

function Moving() {
  const [left, setLeft] = useState(7);
  const [on, setOn] = useState(false);
  const [ask, setAsk] = useState(true);
  return (
    <div className="grid justify-items-start gap-6">
      <p className="flex items-center gap-4 text-lead"><Turning>{`باقي ${left.toLocaleString('ar-EG')} بطاقات`}</Turning><Button look="quiet" onClick={() => setLeft((n) => (n > 3 ? n - 1 : 7))}>اللي بعدها</Button></p>
      <p className="flex items-center gap-3 font-title text-title"><RightMark />صح</p>
      <div className="flex gap-3"><Button icon={<SignSwap on={on}><Copy size={18} /><Check size={18} /></SignSwap>} onClick={() => setOn(!on)}>{on ? 'اتنسخ' : 'انسخ'}</Button><IconButton label="بيّن كلمة السر" onClick={() => setOn(!on)}><SignSwap on={on}><Eye size={20} /><EyeOff size={20} /></SignSwap></IconButton></div>
      <div className="flex items-center gap-6 text-muted">{(['searching', 'weaving', 'composing', 'breathing'] as const).map((doing) => <Working key={doing} doing={doing} size={64} />)}</div>
      <p className="flex items-center gap-3 text-muted"><Working doing="searching" /><span className="sheen">بندوّر في ملفاتك</span></p>
      <div className="pane relative w-full max-w-md rounded-tile p-4"><Riding on={ask} />اسأل عن أي حاجة في موادك</div>
      <Button look="plain" onClick={() => setAsk(!ask)}>النور على الحافة</Button>
      <Button busy>بيتحفظ</Button>
    </div>
  );
}
export const Moves = meta.story({ render: () => <Moving /> });
