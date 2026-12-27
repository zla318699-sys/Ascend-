import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LookScope } from '@/ade/theme';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useOnline } from '@/app/online';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { dirOf } from '@/ui/direction';
import { Chip, Notice } from '@/ui/feedback';
import { media } from '@/ui/media';
import { Turning } from '@/ui/moves';
import { Prose } from '@/ui/text';
import './desk.css';

type Card = Schemas['QueueCard'];
export type Grade = 1 | 2 | 3 | 4;

const SAY = words(
  { of: '{now} من {all}', first: 'أول مراجعة ليها', write: 'اكتب اللي فاكره', inMind: 'قلتها في سري، ورّيني', compare: 'قارن اللي كتبته', forgot: 'مش فاكر', explain: 'اشرح «{title}» بكلامك' },
  { of: '{now} of {all}', first: 'Its first review', write: 'Write what you remember', inMind: 'I said it to myself, show me', compare: 'Compare what I wrote', forgot: 'I do not remember', explain: 'Explain “{title}” in your own words' },
);
const GRADES = [
  { grade: 1, key: 'again', look: 'text-error-text' },
  { grade: 2, key: 'hard', look: 'text-warning-text' },
  { grade: 3, key: 'good', look: 'text-primary-text' },
  { grade: 4, key: 'easy', look: 'text-success-text' },
] as const;
/** How thick the stack is. It thins out as the day's cards are done. */
const STACKS = [7, 4, 2, 1] as const;
export const stackFor = (left: number) => STACKS.find((n) => left >= n) ?? 1;

const SHADE = `url(${media('/objects/review/shade.avif')})`;
/** The table under the sheet. It covers the window, so it lies beside the page and not in it. */
const Table = () => createPortal(<LookScope style="botanical" aria-hidden className="contents"><div className="desk-table daylight" style={{ '--shade': SHADE } as CSSProperties} /></LookScope>, document.getElementById('root') ?? document.body);

export interface DeskProps {
  card: Card;
  /** How many of today's cards are done, and how many are left with this one. */
  done: number;
  left: number;
  onGrade: (grade: Grade, ms: number) => void;
  /** What else can be done here. */
  actions?: ReactNode;
  /** What has to be said about the connection. */
  children?: ReactNode;
}

/** One card of today, on a sheet of paper in the light of the window. The answer is not on the page before it is asked for. */
export function Desk({ card, done, left, onGrade, actions, children }: DeskProps) {
  const { comma, t, minutes, number } = useI18n();
  const say = useWords(SAY);
  return (
    // Paper is paper in every look. The inks of glass are made for what shows through it, and would be lost on this.
    <LookScope style="botanical" className="desk text-ink">
      <Table />
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div><h1 className="text-heading">{t('review.title')}</h1><p className="text-small"><Turning>{`${say('of', { now: number(done + 1), all: number(done + left) })}${comma}${t('review.about', { time: minutes(Math.max(1, Math.round(left * 0.75))) })}`}</Turning></p></div>
        {actions ? <div className="flex flex-wrap">{actions}</div> : null}
      </header>
      {children}
      <Sheet key={card.id} card={card} left={left} onGrade={onGrade} />
    </LookScope>
  );
}

function Sheet({ card, left, onGrade }: Pick<DeskProps, 'card' | 'left' | 'onGrade'>) {
  const { comma, t, number } = useI18n();
  const say = useWords(SAY);
  const online = useOnline();
  const id = useId();
  const [text, setText] = useState('');
  const [turned, setTurned] = useState<'told' | 'forgot' | null>(null);
  const [hint, setHint] = useState(false);
  const [started] = useState(() => performance.now());
  const { mutate: compare, data: checked } = useMutation({ mutationFn: () => api.post<Schemas['CheckOut']>(`/cards/${card.id}/check`, { text }) });
  const grade = useCallback((value: Grade) => onGrade(value, Math.round(performance.now() - started)), [onGrade, started]);
  const turn = (how: 'told' | 'forgot') => { setTurned(how); if (how === 'told' && text.trim() && online) compare(); };
  useEffect(() => {
    if (!turned) return;
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
      const value = '1234'.indexOf(e.key.replace(/[١-٤]/, (d) => String('٠١٢٣٤'.indexOf(d)))) + 1;
      if (value > 0) grade(value as Grade);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [turned, grade]);
  const days = (n: number) => (n < 1.5 ? t('review.tomorrow') : number(Math.round(n), { style: 'unit', unit: 'day', unitDisplay: 'long' }));
  const suggested = turned === 'forgot' ? 1 : checked?.suggested_grade;
  return (
    <>
      <article className="desk-sheet" style={{ '--shade': SHADE, '--stack': `url(${media(`/objects/review/stack-${stackFor(left)}.avif`)})` } as CSSProperties}>
        <div aria-hidden className="desk-paper" />
        <p className="flex flex-wrap items-center justify-between gap-2 text-small"><bdi className="font-semibold">{card.subject}</bdi>{card.kind === 'own' ? <Chip>{t('review.own')}</Chip> : card.reviews === 0 ? <span className="text-muted">{say('first')}</span> : null}</p>
        <h2 id={`${id}q`} className="desk-asks">{card.kind === 'own' ? card.front : say('explain', { title: card.front })}</h2>
        {card.hint ? (hint || turned ? <p dir={dirOf(card.hint)} className="border-s-2 border-accent ps-4 text-small">{card.hint}</p> : <Button look="plain" className="-mx-3 w-fit" onClick={() => setHint(true)}>{t('review.hint')}</Button>) : null}
        {turned ? (
          <div className="appear grid gap-5">
            {text.trim() ? <div><h3 className="text-small text-muted">{t('study.yourAnswer')}</h3><p dir={dirOf(text)} className="measure whitespace-pre-line">{text}</p></div> : null}
            <div className="border-t border-line-strong pt-5"><h3 className="sr-only">{t('study.solution')}</h3><Prose text={card.back} className="text-reading" /></div>
            {checked?.missing.length ? <Notice tone="due">{t('study.missing')}: <span dir="auto">{checked.missing.map((m) => m.text).join(comma)}</span></Notice> : null}
            {card.kind === 'concept' ? <SourceLine source={card.sources[0]} /> : null}
          </div>
        ) : (
          <>
            <textarea aria-label={t('review.yourWords')} aria-describedby={`${id}q ${id}h`} placeholder={say('write')} rows={4} maxLength={4000} dir={text ? 'auto' : undefined} value={text} onChange={(e) => setText(e.target.value)} className="desk-lines" />
            <p id={`${id}h`} className="sr-only">{t('review.yourWordsHint')}</p>
          </>
        )}
      </article>
      {turned ? (
        <fieldset className="appear">
          <legend className="mb-2 text-small font-semibold">{t('review.question')}{suggested ? <span className="font-normal"> {t('review.suggest', { grade: t(`review.${GRADES[suggested - 1]!.key}`) })}</span> : null}</legend>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ grade: value, key, look }) => (
              <button key={key} type="button" onClick={() => grade(value)} className={cx('tap clay grid justify-items-center gap-0.5 rounded-control px-1 py-3', look, suggested === value && 'outline-2 outline-offset-2 outline-current')}>
                <span className="font-semibold">{t(`review.${key}`)}</span><span className="text-micro text-ink">{days(card.next_days[key])}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="desk-turn">
          <Button size="large" onClick={() => turn('told')}>{say(text.trim() ? 'compare' : 'inMind')}</Button>
          <Button size="large" look="quiet" onClick={() => turn('forgot')}>{say('forgot')}</Button>
        </div>
      )}
    </>
  );
}
