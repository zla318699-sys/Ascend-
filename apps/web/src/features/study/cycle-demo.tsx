import { RotateCcw } from 'lucide-react';
import { useId, useState } from 'react';
import { useAccount } from '@/app/guard';
import { Ladder } from '@/features/review/ladder';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip } from '@/ui/feedback';
import { Swap } from '@/ui/fold';
import { Glide } from '@/ui/motion';
import { Tile } from '@/ui/tile';

const own = words({
  title: 'جرّب شكل الدرس', hint: 'مثال صغير مش من أي مادة. مفيش حاجة هنا بتتسجّل.', tag: 'مثال',
  step: { explain: 'شرح', hide: 'الشرح يختفي', recall: 'سؤال', mark: 'تصحيح', link: 'ربط', keep: 'مراجعة' },
  explain: 'الشمس بتطلع من ناحية وبتعلى لحد الظهر. كل ما تعلى، ظل الحاجة بيقصر. وبعد الظهر الظل بيطول تاني على الناحية التانية.',
  hidden: 'الشرح اختفى قبل السؤال. بتحاول تفتكر الأول، والمحاولة هي اللي بتثبّت.', toHide: 'فهمت',
  question: 'إمتى الظل بيبقى أقصر حاجة؟', answer: { morning: 'الصبح', noon: 'الظهر', sunset: 'المغرب' }, choose: 'اختار إجابة عشان تشوف التصحيح.',
  right: 'مظبوط', rightWhy: 'الشمس في أعلى نقطة، فالظل في أقصر طول.', wrong: 'مش دي', wrongMorning: 'الصبح الشمس واطية، والشمس الواطية بترمي ظل طويل. أقصر ظل وقت الظهر.', wrongSunset: 'المغرب الشمس واطية تاني، فالظل طويل زي الصبح. أقصر ظل وقت الظهر.',
  link: 'بعد التصحيح بنربط الفكرة بحاجة تعرفها: ظل عمود النور على الرصيف بيعمل نفس الحركة كل يوم.',
  keep: 'والمراجعة بترجعلك بعد أيام بتزيد كل مرة. لو نسيت بتقرب، ولو فاكر بتبعد.', again: 'من الأول', back: 'اللي قبله',
}, {
  title: 'Try what a lesson is like', hint: 'A small example that belongs to no subject. Nothing here is kept.', tag: 'Example',
  step: { explain: 'Explain', hide: 'Hide', recall: 'Ask', mark: 'Mark', link: 'Connect', keep: 'Review' },
  explain: 'The sun rises on one side and climbs until noon. The higher it stands, the shorter a shadow is. After noon the shadow grows again on the other side.',
  hidden: 'The explanation is gone before the question. You try to remember first, and it is the trying that makes it last.', toHide: 'Got it',
  question: 'When is a shadow shortest?', answer: { morning: 'Morning', noon: 'Noon', sunset: 'Sunset' }, choose: 'Choose an answer to see how it is marked.',
  right: 'Right', rightWhy: 'The sun is at its highest, so the shadow is at its shortest.', wrong: 'Not that one', wrongMorning: 'In the morning the sun is low, and a low sun throws a long shadow. The shortest one is at noon.', wrongSunset: 'At sunset the sun is low again, so the shadow is as long as in the morning. The shortest one is at noon.',
  link: 'After marking, the idea is tied to something you know: the shadow of a street lamp does the same on the pavement every day.',
  keep: 'The review comes back after days that grow each time. Forget, and it comes sooner. Remember, and it waits longer.', again: 'From the start', back: 'Previous',
});

const STEPS = ['explain', 'hide', 'recall', 'mark', 'link', 'keep'] as const;
type Step = (typeof STEPS)[number];
const RIGHT = 'noon';
const ANSWERS = ['morning', 'noon', 'sunset'] as const;

/** A sundial, which casts no shadow longer than it should. The drawing says what the text says. */
function Sun({ at }: { at: 'morning' | 'noon' | 'sunset' | null }) {
  const x = { morning: 18, noon: 60, sunset: 102 }[at ?? 'noon'];
  const y = at === 'noon' || at === null ? 14 : 34;
  const reach = (60 - x) * 0.95;
  return (
    <svg viewBox="0 0 120 84" aria-hidden className="mx-auto block w-full max-w-64">
      <path d="M8 44Q60-14 112 44" fill="none" stroke="var(--border-strong)" strokeDasharray="2 4" />
      <circle cx={x} cy={y} r={8} fill="var(--accent)" className="transition-all duration-(--motion-reveal) ease-shift" />
      <path d="M4 72H116" stroke="var(--border-strong)" strokeWidth={2} strokeLinecap="round" />
      <path d={`M60 72L${60 + reach} 72`} stroke="var(--text)" strokeOpacity={0.45} strokeWidth={5} strokeLinecap="round" className="transition-all duration-(--motion-reveal) ease-shift" />
      <path d="M56 72L60 44L64 72Z" fill="var(--primary)" />
    </svg>
  );
}

/**
 * What a lesson is like, before there is one. A small example about shadows that anyone can try: it is called an
 * example, it belongs to no subject, and nothing that happens in it is kept.
 */
export function CycleDemo() {
  const { t } = useI18n();
  const w = useWords(own);
  const { ladder = [1, 4, 7, 14, 30, 60] } = useAccount().user.preferences;
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const [given, setGiven] = useState<(typeof ANSWERS)[number] | null>(null);
  const group = useId();
  const step: Step = STEPS[at]!;
  const go = (to: number) => { setBack(to < at); setAt(to); };
  const right = given === RIGHT;
  // The mark can only follow an answer, here as in a real lesson.
  const reached = given ? STEPS.length - 1 : 2;
  return (
    <Tile className="@container/demo grid gap-5 p-5 @3xl/page:p-7">
      <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-heading">{w('title')}</h2><p className="text-small text-muted">{w('hint')}</p></div><Chip tone="due">{w('tag')}</Chip></header>
      <ol className="flex gap-1 overflow-x-auto pb-1" aria-label={w('title')}>
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button type="button" aria-current={i === at ? 'step' : undefined} disabled={i > reached} onClick={() => go(i)} className={cx('tap relative isolate w-full rounded-control px-2 text-small whitespace-nowrap transition-colors duration-(--motion-quick) disabled:opacity-45', i === at ? 'font-semibold text-on-primary' : 'text-muted')}>
              {i === at ? <Glide group={group} className="rounded-control bg-primary shadow-[var(--control-shadow)]" /> : null}{w(`step.${s}`)}
            </button>
          </li>
        ))}
      </ol>
      <div className="grid min-h-64 items-center gap-6 @2xl/demo:grid-cols-[1fr_16rem]">
        <Swap id={step} back={back} className="grid gap-4">
          {step === 'explain' ? <p className="measure text-lead">{w('explain')}</p> : null}
          {step === 'hide' ? <><p aria-hidden className="measure text-lead blur-sm select-none">{w('explain')}</p><p className="measure font-semibold">{w('hidden')}</p></> : null}
          {step === 'recall' ? (
            <fieldset className="grid gap-3">
              <legend className="mb-3 text-lead font-semibold">{w('question')}</legend>
              <div className="grid gap-2 @md/demo:grid-cols-3">
                {ANSWERS.map((a) => <button key={a} type="button" aria-pressed={given === a} data-down={given === a ? '' : undefined} onClick={() => { setGiven(a); go(3); }} className="tap clay ink-room rounded-control px-4 py-3 font-semibold">{w(`answer.${a}`)}</button>)}
              </div>
            </fieldset>
          ) : null}
          {step === 'mark' ? <div aria-live="polite" className="grid gap-2"><p className="text-heading font-semibold">{w(right ? 'right' : 'wrong')}</p><p className="measure">{w(right ? 'rightWhy' : given === 'morning' ? 'wrongMorning' : 'wrongSunset')}</p></div> : null}
          {step === 'link' ? <p className="measure text-lead">{w('link')}</p> : null}
          {step === 'keep' ? <div className="grid gap-3"><p className="measure">{w('keep')}</p><Ladder days={ladder} /></div> : null}
        </Swap>
        <Sun at={step === 'mark' ? RIGHT : step === 'recall' || step === 'hide' ? null : 'morning'} />
      </div>
      <footer className="flex flex-wrap items-center gap-2">
        {step === 'recall' && !given ? <p className="text-small text-muted">{w('choose')}</p> : at < STEPS.length - 1 ? <Button onClick={() => go(at + 1)}>{step === 'explain' ? w('toHide') : t('common.next')}</Button> : <Button look="quiet" icon={<RotateCcw size={18} aria-hidden />} onClick={() => { setGiven(null); go(0); }}>{w('again')}</Button>}
        {at > 0 ? <Button look="plain" onClick={() => go(at - 1)}>{w('back')}</Button> : null}
      </footer>
    </Tile>
  );
}
