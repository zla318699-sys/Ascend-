import { useState } from 'react';
import { THEMES } from '@/ade/tokens';
import { Plant } from '@/plant/plant';
import { Button } from '@/ui/button';
import { Fold, Swap } from '@/ui/fold';
import { Count, Glide, Lean, useGlideGroup } from '@/ui/motion';
import { PageHead, Stage } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { THINGS } from '@/ui/things';
import preview from '../.storybook/preview';

const meta = preview.meta({ title: 'Objects' });
export const AllObjects = meta.story({ name: 'All objects', render: () => <ul className="bento grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">{THINGS.map((t) => <li key={t} className="tile ink-room grid justify-items-center gap-1 p-3 text-small"><Thing name={t} sizes="10rem" className="w-full" /><bdi>{t}</bdi></li>)}</ul> });
export const TopOfAPage = meta.story({ name: 'Top of a page', render: () => <div className="@container/page grid gap-6"><Stage thing="switch" greeting="صباح الخير يا زين" title="منع الحلقات: STP" hint="الجزء ٣ من ٤" action={<Button size="large">كمّل الدرس</Button>} /><PageHead thing="hourglass" title="راجع قبل ما تنسى" hint="٧ بطاقات مستنياك" action={<Button>ابدأ</Button>} /></div> });

const LEAVES = Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, title: `مفهوم ${i + 1}`, mastery: [0.95, 0.9, 0.7, 0.5, 0.3, 0.1][i % 6]!, risk: i % 5 === 0 ? 0.7 : 0.05 }));
export const Plants = meta.story({ render: () => <ul className="bento grid-cols-2 lg:grid-cols-6">{THEMES.map((t) => <li key={t.id} className="tile ink-room p-3"><Plant kind={t.plant.kind} concepts={LEAVES} label={`${t.plant.kind}: ١٢ مفهوم`} className="block h-auto w-full" /></li>)}</ul> });

function Moving() {
  const [sum, setSum] = useState(64);
  const [open, setOpen] = useState(true);
  const [card, setCard] = useState(0);
  const [tab, setTab] = useState(0);
  const group = useGlideGroup('story');
  return (
    <div className="grid max-w-xl gap-6">
      <div className="grid gap-2"><Button look="quiet" className="w-fit" aria-expanded={open} onClick={() => setOpen(!open)}>افتح واقفل</Button><Fold open={open}><p className="well p-4">اللي بيتفتح بياخد مكانه بالراحة، واللي تحته بينزل معاه.</p></Fold></div>
      <div className="grid gap-2"><Button look="quiet" className="w-fit" onClick={() => setCard(card + 1)}>البطاقة اللي بعدها</Button><Swap id={String(card)} className="tile ink-room p-6"><span className="text-heading">بطاقة {card + 1}</span></Swap></div>
      <div className="well flex w-fit gap-1 p-1">{['اليوم', 'الأسبوع', 'الشهر'].map((x, i) => <button key={x} type="button" aria-pressed={i === tab} onClick={() => setTab(i)} className="tap relative isolate rounded-control px-5">{i === tab ? <Glide group={group} className="rounded-control bg-raised shadow-[var(--clay-shadow)]" /> : null}{x}</button>)}</div>
      <div className="flex items-center gap-4"><p className="text-display"><Count to={sum} />٪</p><Button look="quiet" onClick={() => setSum(sum >= 90 ? 40 : sum + 13)}>القيمة اتغيّرت</Button></div>
      <span aria-hidden className="block h-2.5 overflow-hidden rounded-full bg-sunken"><span className="measured block h-full rounded-full bg-primary" style={{ width: `${sum}%` }} /></span>
      <Lean className="tile ink-room w-64 p-6">بيميل ناحية المؤشر، وبيرجع.</Lean>
    </div>
  );
}
export const Movements = meta.story({ render: () => <Moving /> });
