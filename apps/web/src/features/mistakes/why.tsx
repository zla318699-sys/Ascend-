import { CircleDashed, CircleDot, CircleHelp, History, Layers, Shuffle, ShieldQuestion, Zap, type LucideIcon } from 'lucide-react';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { dirOf } from '@/ui/direction';

type Why = Schemas['CauseOut'];
export const whyIcon: Record<Why['kind'], LucideIcon> = { mix_up: Shuffle, missing_base: Layers, faded: History, rushed: Zap, too_sure: ShieldQuestion, half_known: CircleDot, new_idea: CircleHelp };
export const blankIcon = CircleDashed;

const own = words({
  mix_up: 'اتلخبطت مع «{other}» {times}', missing_base: 'مبنية على «{other}»، وإتقانك فيها {mastery}', missing_new: 'مبنية على «{other}»، ولسه ما جاوبتش عليها', faded: 'كنت عارفها، وعدّى عليها {days} من غير ما تشوفها', rushed: 'جاوبت في {seconds}', too_sure: 'كنت متأكد من إجابة غلط', half_known: 'قلت جزء منها بس', new_idea: 'لسه بدري على السبب: {answers} بس', blank: 'سبتها من غير إجابة',
  answers: { one: 'إجابة واحدة', two: 'إجابتين', few: '{count} إجابات', many: '{count} إجابة', other: '{count} إجابة' }, days: { one: 'يوم', two: 'يومين', few: '{count} أيام', many: '{count} يوم', other: '{count} يوم' }, seconds: { one: 'ثانية', two: 'ثانيتين', few: '{count} ثواني', many: '{count} ثانية', other: '{count} ثانية' },
  meaning: 'معناها', example: 'مثال', source: 'المصدر', side: 'الفكرتين جنب بعض',
}, {
  mix_up: 'Mixed up with “{other}” {times}', missing_base: 'It stands on “{other}”, where your mastery is {mastery}', missing_new: 'It stands on “{other}”, which you have not answered on yet', faded: 'You knew it, and {days} went by without it', rushed: 'Answered in {seconds}', too_sure: 'You were sure of a wrong answer', half_known: 'You said only part of it', new_idea: 'Too early for a reason: only {answers}', blank: 'Left without an answer',
  answers: { one: '1 answer', other: '{count} answers' }, days: { one: 'a day', other: '{count} days' }, seconds: { one: 'a second', other: '{count} seconds' },
  meaning: 'What it is', example: 'Example', source: 'Source', side: 'The two ideas side by side',
});

/** A reason in one sentence that carries its own fact. Where the record is too short, it says that and nothing else. */
export function useWhy() {
  const say = useWords(own);
  const { t, percent } = useI18n();
  return (why: Why, cause: string | null): string => {
    const e = why.evidence as Record<string, number | undefined>;
    const other = why.concept?.title ?? '';
    switch (why.kind) {
      case 'mix_up': return say('mix_up', { other, times: t('common.times', { count: e.times ?? 1 }) });
      case 'missing_base': return e.answers ? say('missing_base', { other, mastery: percent(e.mastery ?? 0) }) : say('missing_new', { other });
      case 'faded': return say('faded', { days: say('days', { count: e.days ?? 7 }) });
      case 'rushed': return say('rushed', { seconds: say('seconds', { count: Math.max(1, Math.round(e.seconds ?? 1)) }) });
      case 'new_idea': return cause === 'blank' ? say('blank') : say('new_idea', { answers: say('answers', { count: e.answers ?? 1 }) });
      default: return say(why.kind);
    }
  };
}

/** Two ideas that get mixed up, line against line. What each means, an example, and the page that says it. */
export function Sides({ sides }: { sides: Schemas['SideOut'][] }) {
  const say = useWords(own);
  if (sides.length < 2) return null;
  const line = 'border-t border-line py-2.5 pe-3 align-top';
  return (
    <table className="w-full table-fixed text-small">
      <caption className="pb-2 text-start font-semibold">{say('side')}</caption>
      <thead><tr>{sides.map((s) => <th key={s.concept.id} scope="col" className="py-2 pe-3 text-start text-lead font-semibold"><bdi>{s.concept.title}</bdi></th>)}</tr></thead>
      <tbody>
        <tr aria-label={say('meaning')}>{sides.map((s) => <td key={s.concept.id} className={line}><span className="block text-muted">{say('meaning')}</span><span dir={dirOf(s.concept.summary)} className="block">{s.concept.summary}</span></td>)}</tr>
        {sides.some((s) => s.example) ? <tr aria-label={say('example')}>{sides.map((s) => <td key={s.concept.id} className={line}>{s.example ? <><span className="block text-muted">{say('example')}</span><span dir={dirOf(s.example)} className="block">{s.example}</span></> : null}</td>)}</tr> : null}
        <tr aria-label={say('source')}>{sides.map((s) => <td key={s.concept.id} className={line}><span className="block text-muted">{say('source')}</span><SourceLine source={s.source ?? undefined} /></td>)}</tr>
      </tbody>
    </table>
  );
}
