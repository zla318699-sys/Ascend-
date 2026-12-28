import { useId } from 'react';
import type { Schemas } from '@/api/types';
import { AdviceAction, adviceText } from '@/features/advice/advice';
import { practiceLink } from '@/features/practice/links';
import { countLevels, LevelBar, levelIcon, levelInk, LEVELS, type Level } from '@/features/progress/progress';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { toConcepts } from '@/plant/from-api';
import { PlantWindow } from '@/plant/plant';
import { LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Meter } from '@/ui/feedback';
import { Tile } from '@/ui/tile';
import { RangeBar } from './range';

type Insights = Schemas['InsightsOut'];

const own = words({
  best: 'أقوى حاجات عندك', bestOther: 'أقوى حاجات عنده', worst: 'أكتر حاجات محتاجة شغل', nothing: 'لسه بدري', where: 'وصلت لفين', whereOther: 'وصل لفين', seen: 'شفت {seen} من {all} مفهوم في المادة.', seenOther: 'شاف {seen} من {all} مفهوم في المادة.', pick: 'اختار واحدة تشوف اللي فيها.', plant: 'النبتة رسم لنفس الأرقام: كل ورقة مفهوم، بتكبر مع إتقانه.', nil: 'ولا واحد',
  next: 'الخطوة الجاية', steady: 'المادة ثابتة عندك', steadyWhy: 'مفيش حاجة محتاجة تتصلّح دلوقتي. تدريب من المادة كلها بيحافظ عليها.', mixed: 'اتدرّب على المادة',
  none: 'لسه محتاج بيانات', soFar: 'جاوبت {done} من {all}.', need: 'قبل {all} إجابات أي رقم يبقى تخمين.', needOther: 'محتاجين {all} إجابات على الأقل.',
  wide: 'المدى واسع، لأن الإجابات لسه قليلة أو بعيدة عن بعض.', middle: 'المدى متوسط: كل إجابة كمان بتضيّقه.', narrow: 'المدى ضيّق، وده معناه إن الإجابات كفاية.', readiness: 'الامتحانات والأوزان',
}, {
  best: 'What you know best', bestOther: 'What they know best', worst: 'What needs most work', nothing: 'Too early to say', where: 'Where you stand', whereOther: 'Where they stand', seen: 'You have met {seen} of the {all} ideas in this subject.', seenOther: 'They have met {seen} of the {all} ideas in this subject.', pick: 'Choose one to see what is in it.', plant: 'The plant draws the same numbers: each leaf is an idea and grows as you master it.', nil: 'None',
  next: 'The next step', steady: 'This subject is steady', steadyWhy: 'Nothing needs mending now. Practice across the subject keeps it so.', mixed: 'Practise the subject',
  none: 'Not enough answers yet', soFar: '{done} of {all} answered.', need: 'Before {all} answers any number would be a guess.', needOther: 'At least {all} answers are needed.',
  wide: 'A wide range, because the answers are still few or far apart.', middle: 'A middling range: every answer narrows it.', narrow: 'A narrow range, which means that there are answers enough.', readiness: 'Exams and weights',
});

/** What is known and what is not, as four numbers that open what is in them. */
export function Standing({ data, own: mine, only, onOnly, onIdea, className }: { data: Insights; own: boolean; only: Level | null; onOnly: (level: Level) => void; onIdea: (concept: string) => void; className?: string | undefined }) {
  const say = useWords(own);
  const { t, number } = useI18n();
  const id = useId();
  const count = countLevels(data.leaves);
  const met = data.leaves.filter((l) => l.answers > 0);
  const seen = met.length;
  const best = met.filter((l) => l.level === 'mastered' || l.level === 'growing').sort((a, b) => b.mastery - a.mastery).slice(0, 3);
  const worst = met.filter((l) => l.level === 'weak').sort((a, b) => a.mastery - b.mastery).slice(0, 3);
  return (
    <Tile role="region" aria-labelledby={id} className={cx('grid grid-cols-[minmax(0,1fr)_auto] content-between gap-x-5 gap-y-4 p-5 @3xl/page:p-6', className)}>
      <div className="grid content-start gap-1"><h2 id={id} className="text-lead font-semibold">{say(mine ? 'where' : 'whereOther')}</h2>
        <p className="font-title text-title text-balance">{say(mine ? 'seen' : 'seenOther', { seen: number(seen), all: number(data.leaves.length) })}</p></div>
      <PlantWindow subject={data.subject.title} concepts={toConcepts(data.leaves)} className="w-20 @2xl/page:w-32" />
      {/* Names say more than counts, where there is room for both. */}
      <dl className="col-span-2 hidden grid-cols-2 gap-x-6 @4xl/page:grid">
        {([[mine ? 'best' : 'bestOther', best], ['worst', worst]] as const).map(([key, list]) => (
          <div key={key}><dt className="text-small text-muted">{say(key)}</dt>
            {list.length === 0 ? <dd className="py-1.5 text-small">{say('nothing')}</dd> : list.map((l) => <dd key={l.concept_id}>{mine ? <button type="button" onClick={() => onIdea(l.concept_id)} className="tap max-w-full truncate text-start font-semibold hover:underline"><bdi>{l.title}</bdi></button> : <bdi className="block truncate py-1 font-semibold">{l.title}</bdi>}</dd>)}</div>
        ))}
      </dl>
      <div className="col-span-2 grid gap-3">
        <LevelBar leaves={data.leaves} className="h-3" />
        <ul className="grid grid-cols-2 gap-1.5 tiny:grid-cols-1 @2xl/page:grid-cols-4">
          {LEVELS.map((level) => {
            const Icon = levelIcon[level];
            return (
              <li key={level}><button type="button" aria-pressed={only === level} disabled={count[level] === 0} onClick={() => onOnly(level)} className={cx('grid min-h-14 w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 rounded-control px-2.5 py-1.5 text-start transition-colors duration-(--motion-quick) enabled:hover:bg-sunken', only === level && 'bg-sunken')}>
                <Icon size={19} aria-hidden className={cx('row-span-2', levelInk[level])} /><span className="text-small text-muted">{t(`insights.level.${level}`)}</span><strong className="font-title text-heading leading-none">{count[level] ? number(count[level]) : say('nil')}</strong>
              </button></li>
            );
          })}
        </ul>
        <p className="text-small text-muted">{say('plant')}</p>
      </div>
    </Tile>
  );
}

/** One thing to do, and the reason for it out of the learner's own answers. */
export function Next({ data, className }: { data: Insights; className?: string }) {
  const say = useWords(own);
  const i18n = useI18n();
  const id = useId();
  const words = data.next ? adviceText(data.next, i18n) : null;
  return (
    <Tile tone="velvet" petal role="region" aria-labelledby={id} className={cx('grid content-between gap-4 p-5 @3xl/page:p-6', className)}>
      <div className="grid gap-1"><h2 id={id} className="text-small font-normal text-muted">{say('next')}</h2>
        <p className="font-title text-heading"><bdi>{words?.title ?? say('steady')}</bdi></p><p className="text-small text-muted"><bdi>{words?.why ?? say('steadyWhy')}</bdi></p></div>
      <div>{data.next && words ? <AdviceAction advice={data.next} label={words.action} look="primary" /> : <LinkButton to={practiceLink(data.subject.id)}>{say('mixed')}</LinkButton>}</div>
    </Tile>
  );
}

/** A range and how much it is worth. Before there are answers enough there is no number at all. */
export function Estimate({ data, own: mine, className }: { data: Insights; own: boolean; className?: string }) {
  const say = useWords(own);
  const { t, percent, number } = useI18n();
  const id = useId();
  const e = data.estimate;
  const answers = data.leaves.reduce((sum, l) => sum + l.answers, 0);
  const all = answers + data.answers_needed;
  const width = e ? e.high - e.low : 1;
  return (
    <Tile role="region" aria-labelledby={id} className={cx('grid content-between gap-3 p-5 @3xl/page:p-6', className)}>
      <h2 id={id} className="text-lead font-semibold">{t(mine ? 'insights.estimate' : 'insights.estimateOther')}</h2>
      {e ? (
        <>
          <div className="grid gap-2"><p className="font-title text-title text-balance">{t('insights.range', { low: percent(e.low), high: percent(e.high) })}</p><RangeBar low={e.low} high={e.high} mean={e.mean} /></div>
          <p className="text-small text-muted"><strong className="font-semibold text-ink">{say(width > 0.35 ? 'wide' : width > 0.18 ? 'middle' : 'narrow')}</strong> {t('insights.basis', { count: e.answers })} {t(mine ? 'insights.seen' : 'insights.seenOther', { value: percent(e.seen_share) })} {t(e.basis === 'past_exams' ? 'insights.fromExams' : 'insights.fromImportance')}</p>
        </>
      ) : (
        <><p className="font-title text-heading">{say('none')}</p>
          <div className="grid gap-2"><Meter value={answers / all} label={say('soFar', { done: number(answers), all: number(all) })} /><p className="text-small"><strong className="font-semibold">{say('soFar', { done: number(answers), all: number(all) })}</strong> <span className="text-muted">{say(mine ? 'need' : 'needOther', { all: number(all) })}</span></p></div></>
      )}
      {mine ? <LinkButton look="plain" className="-ms-2 w-fit text-small" to={`/exams?subject=${data.subject.id}`}>{say('readiness')}</LinkButton> : null}
    </Tile>
  );
}
