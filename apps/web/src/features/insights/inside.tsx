import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/advice/advice';
import { Evidence } from '@/features/progress/evidence';
import { countLevels, LevelBar, levelIcon, levelInk, LEVELS, type Leaf, type Level } from '@/features/progress/progress';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Fold } from '@/ui/motion';
import { Tile } from '@/ui/tile';

const own = words({
  title: 'المادة درس درس', hint: 'افتح درس تشوف مفاهيمه، وافتح مفهوم تشوف إجاباتك عليه.', hintOther: 'افتح درس تشوف مفاهيمه.', all: 'الكل', show: 'ورّيني', met: 'شفت {seen} من {all}', metOther: 'اتشاف {seen} من {all}', loose: 'من غير درس', together: 'اتدرّب عليهم',
}, {
  title: 'The subject, lesson by lesson', hint: 'Open a lesson to see its ideas, and an idea to see your answers on it.', hintOther: 'Open a lesson to see its ideas.', all: 'All', show: 'Show', met: '{seen} of {all} met', metOther: '{seen} of {all} met', loose: 'Without a lesson', together: 'Practise these',
});
const line = 'transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4';

/** One idea: its level in words, its number only where there is one, and behind it what the number rests on. */
function Idea({ leaf: l, open, onToggle, onGo, own: mine, deep }: { leaf: Leaf; open: boolean; onToggle: () => void; onGo: (concept: string) => void; own: boolean; deep?: boolean }) {
  const { comma, t, percent } = useI18n();
  const id = useId();
  const Icon = levelIcon[l.level];
  const inside = (
    <>
      <Icon size={19} aria-hidden className={levelInk[l.level]} />
      <span className="min-w-0"><bdi className="font-semibold">{l.title}</bdi></span>
      <span className="text-small text-muted">{t(`insights.level.${l.level}`)}{l.answers > 0 ? `${comma}${percent(l.mastery)}` : ''}</span>
    </>
  );
  const grid = cx('grid min-h-13 w-full items-center gap-x-3 py-2 pe-4 text-start @3xl/page:pe-5', deep ? 'ps-8 @3xl/page:ps-12' : 'ps-4 @3xl/page:ps-5');
  if (!mine) return <li className={cx(grid, 'grid-cols-[auto_minmax(0,1fr)_auto]')}>{inside}</li>;
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className={cx(grid, line, 'grid-cols-[auto_minmax(0,1fr)_auto_auto]')}>{inside}<ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm)', open && 'rotate-180')} /></button>
      <Fold id={id} open={open}><div role="group" aria-label={l.title} className={cx('pe-4 pt-1 pb-5 @3xl/page:pe-5', deep ? 'ps-8 @3xl/page:ps-12' : 'ps-4 @3xl/page:ps-5')}>{open ? <Evidence concept={l.concept_id} onGo={onGo} /> : null}</div></Fold>
    </li>
  );
}

/** From the subject to a lesson, to an idea, to the answers behind it. A filter lays the lessons aside and puts the weakest first. */
export function Inside({ data, own: mine, only, onOnly, idea, onIdea }: { data: Schemas['InsightsOut']; own: boolean; only: Level | null; onOnly: (level: Level | null) => void; idea: string | null; onIdea: (concept: string | null) => void }) {
  const say = useWords(own);
  const { t, number } = useI18n();
  const id = useId();
  // Null until a lesson is pressed: then the lesson of the idea that is open is the one that is open.
  const [pressed, setPressed] = useState<{ id: string | null } | null>(null);
  const count = countLevels(data.leaves);
  const byId = new Map(data.leaves.map((l) => [l.concept_id, l]));
  const taught = new Set(data.lessons.flatMap((x) => x.concepts));
  const loose = data.leaves.filter((l) => !taught.has(l.concept_id));
  const groups = [...data.lessons.map((x) => ({ id: x.id, title: x.title, leaves: x.concepts.flatMap((c) => byId.get(c) ?? []) })), ...(loose.length > 0 ? [{ id: 'loose', title: say('loose'), leaves: loose }] : [])];
  const chosen = data.leaves.filter((l) => l.level === only).sort((a, b) => a.mastery - b.mastery);
  const lesson = pressed ? pressed.id : groups.find((g) => g.leaves.some((l) => l.concept_id === idea))?.id ?? null;
  /** To another idea, wherever it stands. */
  const go = (concept: string) => { onOnly(null); setPressed(null); onIdea(concept); };
  const ideas = (leaves: Leaf[], deep = false) => leaves.map((l) => <Idea key={l.concept_id} leaf={l} own={mine} deep={deep} open={idea === l.concept_id} onToggle={() => { if (deep) setPressed({ id: lesson }); onIdea(idea === l.concept_id ? null : l.concept_id); }} onGo={go} />);
  return (
    <Tile className="overflow-clip">
      <header className="grid gap-3 px-4 pt-4 pb-3 @3xl/page:px-5 @3xl/page:pt-5">
        <div><h2 className="text-lead font-semibold">{say('title')}</h2><p className="text-small text-muted">{say(mine ? 'hint' : 'hintOther')}</p></div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={say('show')}>
          {([null, ...LEVELS] as const).map((level) => {
            const Icon = level ? levelIcon[level] : null;
            const on = only === level;
            return <button key={level ?? 'all'} type="button" aria-pressed={on} disabled={level !== null && count[level] === 0} onClick={() => { onOnly(level); onIdea(null); setPressed(null); }} className={cx('tap inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-small transition-colors duration-(--motion-quick) disabled:opacity-50', on ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-field-line enabled:hover:bg-sunken')}>{Icon ? <Icon size={16} aria-hidden /> : null}{level ? t(`insights.level.${level}`) : say('all')} {number(level ? count[level] : data.leaves.length)}</button>;
          })}
        </div>
        {only && mine && chosen.length > 1 && only !== 'mastered' ? <LinkButton look="quiet" className="w-fit" to={practiceLink(data.subject.id, chosen.slice(0, 5).map((l) => l.concept_id))}>{say('together')}</LinkButton> : null}
      </header>
      {only ? <ul aria-label={t(`insights.level.${only}`)} className="rule border-t border-line">{ideas(chosen)}</ul> : (
        <ul aria-label={say('title')} className="rule border-t border-line">
          {groups.map((g) => {
            const here = lesson === g.id;
            return (
              <li key={g.id}>
                <h3 className="text-base font-normal"><button type="button" aria-expanded={here} aria-controls={`${id}-${g.id}`} onClick={() => { setPressed({ id: here ? null : g.id }); onIdea(null); }} className={cx('grid min-h-15 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-start @3xl/page:grid-cols-[minmax(0,1fr)_12rem_auto] @3xl/page:px-5', line)}>
                  <span className="min-w-0"><bdi className="font-semibold">{g.title}</bdi><span className="block text-small text-muted">{say(mine ? 'met' : 'metOther', { seen: number(g.leaves.filter((l) => l.answers > 0).length), all: number(g.leaves.length) })}</span></span>
                  <LevelBar leaves={g.leaves} className="h-2 @max-3xl/page:col-start-1" />
                  <ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm) @max-3xl/page:col-start-2 @max-3xl/page:row-span-2 @max-3xl/page:row-start-1', here && 'rotate-180')} />
                </button></h3>
                <Fold id={`${id}-${g.id}`} open={here}>{here ? <ul className="rule border-t border-line">{ideas(g.leaves, true)}</ul> : null}</Fold>
              </li>
            );
          })}
        </ul>
      )}
    </Tile>
  );
}
