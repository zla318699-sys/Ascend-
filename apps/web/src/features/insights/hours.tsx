import { LookScope } from '@/ade/theme';
import type { Hour } from '@/ade/tokens';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';

type Part = Schemas['DayPart'];
const LIGHT: Record<Part['part'], Hour> = { morning: 'dawn', noon: 'day', evening: 'dusk', night: 'night' };
const own = words({ morning: 'الصبح', noon: 'الضهر', evening: 'المغرب', night: 'الليل', right: 'صح {value}', few: 'إجابات قليلة', nothing: 'مفيش إجابات', hint: 'نسبة الصح في كل وقت، من إجابات آخر ٤ أسابيع.' },
  { morning: 'Morning', noon: 'Afternoon', evening: 'Evening', night: 'Night', right: '{value} right', few: 'Too few answers', nothing: 'No answers', hint: 'How much was right at each time of day, in the last 4 weeks.' });
/** Under this many answers a percentage would say more than is known. */
const ENOUGH = 5;

/** The time of day with the highest share of right answers, by name, once there are answers enough at two times to compare. */
export function useBestPart() {
  const t = useWords(own);
  return (hours: Part[], say: (part: string) => string): string | null => {
    const known = hours.filter((h) => h.answers >= ENOUGH);
    const best = known.sort((a, b) => b.correct / b.answers - a.correct / a.answers)[0];
    return best && known.length > 1 ? say(t(best.part)) : null;
  };
}

/** The four lights of a day, and how the answers went in each. It states facts and leaves the choice to the learner. */
export function DayParts({ hours }: { hours: Part[] }) {
  const t = useWords(own);
  const { t: say, percent } = useI18n();
  return (
    <div className="grid gap-3">
      <p className="text-small text-muted">{t('hint')}</p>
      <ul className="grid grid-cols-2 gap-2 @2xl/page:grid-cols-4">
        {hours.map((h) => (
          <li key={h.part} className="grid gap-1.5 text-center">
            <LookScope hour={LIGHT[h.part]} aria-hidden className="stage arch mx-auto h-20 w-full max-w-24 border-2 border-line-strong"><span className="stage-set daylight block [--table-h:24%]" /></LookScope>
            <strong>{t(h.part)}</strong>
            <span className="text-small">{h.answers >= ENOUGH ? t('right', { value: percent(h.correct / h.answers) }) : t(h.answers ? 'few' : 'nothing')}</span>
            {h.answers ? <span className="text-micro text-muted">{say('insights.answersCount', { count: h.answers })}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
