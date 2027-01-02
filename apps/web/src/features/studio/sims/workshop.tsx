import { Check, CloudLightning, DoorOpen, Flag, Hand, Handshake, HardHat, Heart, Map as MapIcon, OctagonX, Play, ShoppingBag, Store, Undo2, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { Player } from '../player';
import { useSay } from './parts';
import { ABILITIES, CASES, signAt, STOPS, stopOf, toggle, walk, type Ability, type Missing, type Place, type Sign } from './workshop-rules';

const TOOL: Record<Ability, LucideIcon> = { knowledge: MapIcon, skills: Hand, traits: Heart };
const ROAD: readonly Place[] = [...STOPS, 'end'];
const ALONG: Record<Place, LucideIcon> = { open: DoorOpen, first: ShoppingBag, problem: CloudLightning, rival: Store, end: Flag };
const LOOK: Record<Sign, string> = {
  ahead: 'border-dashed border-line-strong text-muted', here: 'border-accent bg-accent-soft text-on-accent-soft', stopped: 'border-error bg-error-soft text-error-text',
  passed: 'border-success bg-success-soft text-success-text', helped: 'border-success bg-success-soft text-success-text',
};
const SIGN: Record<Sign, LucideIcon | null> = { ahead: null, here: HardHat, passed: Check, helped: Handshake, stopped: OctagonX };

/** Somebody opens a small workshop with one ability missing. The road of its first year shows where that is felt. */
export function Workshop() {
  const say = useSay();
  const { comma } = useI18n();
  const [missing, setMissing] = useState<Missing>('knowledge');
  const [partner, setPartner] = useState(false);
  const [tried, setTried] = useState<Missing[]>(['knowledge']);
  const [step, setStep] = useState(0);
  const way = useMemo(() => walk(missing, partner), [missing, partner]);
  const last = way.length - 1;
  const at = Math.min(step, last);
  const stopAt = way.findIndex((m) => m.kind === 'stop');
  const helpAt = way.findIndex((m) => m.kind === 'help');

  const ability: Record<Ability, string> = { knowledge: say('المعرفة', 'Knowledge'), skills: say('المهارات', 'Skills'), traits: say('السمات', 'Traits') };
  const place: Record<Place, string> = { open: say('فتح الورشة', 'Opening'), first: say('أول زبون', 'First customer'), problem: say('مشكلة كبيرة', 'A big problem'), rival: say('منافس جديد', 'A new rival'), end: say('آخر الطريق', 'End of the road') };
  const sign: Record<Sign, string> = { ahead: say('لسه', 'Not yet'), here: say('الورشة هنا', 'The workshop is here'), passed: say('عدّت', 'Passed'), helped: say('عدّت بمساعدة', 'Passed with help'), stopped: say('وقفت هنا', 'Stopped here') };
  const who = (m: Missing) => ({
    knowledge: say('ترزية شاطرة ومثابرة، ماسألتش الناس بتدفع كام', 'A skilled tailor who keeps going, and never asked what people pay'),
    skills: say('فاهمة السوق وطموحة، ومابتعرفش تخيّط', 'Knows the market and has ambition, and cannot sew'),
    traits: say('شاطر وفاهم السوق، وبيسيب الشغل أول ما يصعب', 'Skilled, knows the market, and drops the work as soon as it gets hard'),
    none: say('فاهم وشاطر ومثابر', 'Knows the market, is skilled, and keeps going'),
  }[m ?? 'none']);

  const caption = (i: number) => {
    const m = way[i]!;
    if (m.kind === 'ready') return missing ? say(`${ability[missing]} ناقصة، والباقي موجود. يا ترى الورشة هتقف فين؟`, `${ability[missing]} missing, and the rest is there. Where will the workshop stop?`) : say('المعرفة والمهارات والسمات موجودين. شوف الطريق.', 'Knowledge, skills and traits are all there. Watch the road.');
    if (m.kind === 'help') return say('جه حد بيعرف الشغل، فأول زبون أخد طلبه والورشة كمّلت.', 'Somebody who can do the work came in, so the first customer was served and the workshop goes on.');
    if (m.kind === 'stop') return {
      knowledge: say('فتحت فعلًا، لأن فيها مهارة وسمات. وقفت لما المنافس كان عارف السوق أكتر.', 'It did open, because skills and traits were there. It stopped when the rival knew the market better.'),
      skills: say('وقفت عند أول زبون. المعرفة مش لاقية حاجة تتطبّق فيها، والشغل محتاج حد تاني يعمله.', 'It stopped at the first customer. The knowledge finds nothing to be applied to, and the work needs somebody else.'),
      traits: say('وقفت عند المشكلة الكبيرة. الصبر قليل، والفرص بتعدّي، ومفيش مخاطرة حتى لو محسوبة.', 'It stopped at the big problem. There is little patience, chances go by, and no risk is taken, not even a calculated one.'),
    }[missing!];
    return {
      open: missing ? say('الورشة فتحت. اللي ناقص لسه ماظهرش.', 'The workshop has opened. What is missing does not show yet.') : say('الورشة فتحت، والتلاتة موجودين.', 'The workshop has opened, with all three.'),
      first: say('أول زبون أخد طلبه، لأن المهارات موجودة.', 'The first customer was served, because the skills are there.'),
      problem: say('حصلت مشكلة كبيرة، والورشة صبرت عليها لأن السمات موجودة.', 'A big problem came, and the workshop held on through it, because the traits are there.'),
      rival: say('فتح منافس جديد، والورشة كمّلت لأن المعرفة بالسوق والزباين موجودة.', 'A new rival opened, and the workshop goes on, because it knows the market and the customers.'),
      end: helpAt > 0 ? say('الطريق مفتوح، والمهارات جاية من شريك أو موظف.', 'The road is open, and the skills come from a partner or an employee.') : say('الطريق مفتوح. ده مش وعد بالنجاح، بس مفيش قدرة ناقصة وقّفت الورشة.', 'The road is open. That is no promise of success, but no missing ability stopped the workshop.'),
    }[m.at];
  };
  const why = (i: number) => (missing && i >= stopAt ? {
    knowledge: say('اللي عنده مهارات وسمات يقدر يبدأ، بس من غير معرفة بالسوق والزباين غالبًا بيفشل وسط المنافسة.', 'Skills and traits are enough to begin, but without knowing the market and the customers it usually fails among rivals.'),
    skills: say('اللي عنده معرفة وسمات من غير مهارات بيعتمد كتير على غيره. الحل شريك، أو موظف عنده المهارة.', 'Knowledge and traits without skills lean heavily on others. The way out is a partner, or an employee who has the skill.'),
    traits: say('السمات زي المثابرة والثقة بالنفس هي اللي بتخلّي الشغل يكمّل لما يصعب.', 'Traits such as perseverance and confidence are what keeps the work going when it gets hard.'),
  }[missing] : say('المشروع محتاج التلاتة: المعرفة معلومات، والمهارة إنك تطبّقها، والسمات خصايص في الشخصية. نقص واحدة غالبًا بيعمل صعوبات. والمحطات هنا مثال يقرّب الفكرة.', 'A business needs all three: knowledge is information, a skill is being able to apply it, and traits are qualities of a person. Lacking one usually brings trouble. The stops here are an example that shows the idea.'));

  const pick = (next: Missing) => { setMissing(next); setPartner(false); setStep(0); if (!tried.includes(next)) setTried([...tried, next]); };
  const invite = () => { setPartner(!partner); setStep(partner ? stopAt : stopAt + 1); };
  const left = ABILITIES.filter((a) => !tried.includes(a)).map((a) => ability[a]);

  return (
    <Player id="workshop" title={say('الورشة بتقف فين؟', 'Where does the workshop stop?')} step={at} total={way.length} onStep={setStep} caption={caption} why={why}
      mark={(i) => { const m = way[i]!; return m.kind === 'ready' ? say('البداية', 'The start') : m.kind === 'pass' ? place[m.at] : sign[m.kind === 'stop' ? 'stopped' : 'helped']; }}
      guess={(i) => { const stop = stopOf(missing); return i === 0 && missing && stop ? { ask: say(`قفلت ${ability[missing]}. الورشة هتقف فين؟`, `${ability[missing]} switched off. Where will the workshop stop?`), options: STOPS.map((s) => place[s]), right: STOPS.indexOf(stop) } : null; }}
      view={(i, still) => (
        <div className="grid grid-cols-1 gap-4">
          <div className="well grid grid-cols-1 gap-3 px-3 py-3">
            <p className="text-center font-semibold">{who(missing)}</p>
            <ul aria-label={say('القدرات التلاتة', 'The three abilities')} className="grid grid-cols-[repeat(auto-fit,minmax(min(4.75rem,100%),1fr))] gap-2">
              {ABILITIES.map((a) => {
                const gone = a === missing;
                const lent = gone && helpAt > 0 && i >= helpAt;
                const Icon = lent ? Handshake : TOOL[a];
                return (
                  <li key={a} className="grid content-start justify-items-center gap-1 text-center text-small">
                    <span aria-hidden className={cx('grid size-12 place-items-center rounded-full transition-colors duration-(--motion-calm)', gone && !lent ? 'border-2 border-dashed border-line-strong' : 'bg-primary-soft text-on-primary-soft')}>{gone && !lent ? null : <Icon size={22} className="appear" />}</span>
                    <strong>{ability[a]}</strong>
                    <span className="text-muted">{lent ? say('من حد تاني', 'From someone else') : gone ? say('ناقصة', 'Missing') : say('موجودة', 'In place')}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ol aria-label={say('الطريق', 'The road')} className="grid grid-cols-1">
            {ROAD.map((p) => {
              const now = signAt(way, i, p);
              const Icon = ALONG[p];
              const Mark = SIGN[now];
              return (
                <li key={p} className="relative pt-2 before:absolute before:start-6 before:top-0 before:h-2 before:w-0.5 before:bg-line-strong first:pt-0 first:before:hidden">
                  <div className={cx('flex min-h-11 flex-wrap items-center gap-x-3 gap-y-0.5 rounded-control border-2 px-3 py-1.5 transition-colors duration-(--motion-calm)', LOOK[p === 'end' && now === 'here' ? 'passed' : now])}>
                    <Icon size={20} aria-hidden className="shrink-0" /><strong>{place[p]}</strong>
                    <span key={now} className={cx('ms-auto inline-flex flex-wrap items-center gap-1.5 text-small', now !== 'ahead' && 'appear font-semibold')}>{Mark ? <Mark size={18} aria-hidden className="shrink-0" /> : null}<span>{p === 'end' && now === 'here' ? say('الطريق مفتوح', 'The road is open') : sign[now]}</span></span>
                  </div>
                </li>
              );
            })}
          </ol>
          {missing === 'skills' && (still ? i === stopAt : i >= stopAt) ? <Button look="quiet" aria-pressed={partner} icon={partner ? <Check size={18} aria-hidden /> : <Handshake size={18} aria-hidden />} onClick={invite} className={cx('appear justify-self-center', partner && 'answer-chosen')}>{say('هات شريك أو موظف', 'Bring in a partner or an employee')}</Button> : null}
          {i === last ? <p className="appear text-center text-small">{left.length ? say(`جرّب تقفل كمان: ${left.join(comma)}.`, `Try switching off as well: ${left.join(comma)}.`) : say('من غير سمات مابيكمّلش، ومن غير مهارات محتاج غيره، ومن غير معرفة بيقع قدام المنافس.', 'Without traits it does not last, without skills it needs others, and without knowledge it falls to a rival.')}</p> : null}
        </div>
      )}
      extra={(
        <div className="grid grid-cols-1 gap-3">
          <SelectField label={say('مين بيفتح الورشة؟', 'Who opens the workshop?')} value={missing ?? 'none'} onChange={(e) => pick(CASES.find((c) => c === e.target.value) ?? null)}>{CASES.map((c) => <option key={c ?? 'none'} value={c ?? 'none'}>{who(c)}</option>)}</SelectField>
          <fieldset>
            <legend className="mb-1.5 text-small font-semibold">{say('القدرات، وواحدة بس بتتقفل كل مرة', 'The abilities, one switched off at a time')}</legend>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(6rem,100%),1fr))] gap-2">
              {/* Real checkboxes, so the player hears that something changed and asks again. */}
              {ABILITIES.map((a) => { const on = a !== missing; return (
                <label key={a} className="clay tap relative grid cursor-pointer justify-items-center gap-1.5 rounded-control px-2 py-2 text-small">
                  <input type="checkbox" role="switch" checked={on} onChange={() => pick(toggle(missing, a))} className="peer absolute inset-0 opacity-0" />
                  <span>{ability[a]}</span>
                  <span aria-hidden className={cx('flex h-6 w-10 items-center rounded-full border px-0.5 transition-colors duration-(--motion-base) peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus', on ? 'justify-end border-primary bg-primary' : 'justify-start border-field-line bg-sunken')}><span className={cx('size-4.5 rounded-full', on ? 'bg-on-primary' : 'bg-field-line')} /></span>
                </label>
              ); })}
            </div>
          </fieldset>
          <Button look="quiet" icon={at === last ? <Undo2 size={18} aria-hidden /> : <Play size={18} aria-hidden className="rtl:-scale-x-100" />} onClick={() => setStep(at === last ? 0 : last)}>{at === last ? say('ارجع لأول السنة', 'Back to the start of the year') : say('شغّل السنة', 'Run the year')}</Button>
        </div>
      )} />
  );
}
