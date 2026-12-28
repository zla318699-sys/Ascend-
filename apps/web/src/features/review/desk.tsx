import { useMutation } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LookScope } from '@/ade/theme';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { dirOf } from '@/ui/direction';
import { Chip, ErrorState, Notice } from '@/ui/feedback';
import { media } from '@/ui/media';
import { Prose } from '@/ui/text';
import { turnCard, type How, type QueueCard as Card } from './turn';
import './desk.css';

export type Grade = 1 | 2 | 3 | 4;

const own = words({
  explain: 'اشرح «{title}» بكلامك', write: 'اكتب اللي فاكره', writeHint: 'المحاولة نفسها بتثبّت، حتى لو الكلام ناقص.', said: 'قلتها في سري، ورّيني', compare: 'قارن إجابتي',
  first: 'أول مراجعة ليها', seen: 'راجعتها {times}، وآخرها {when}', back: 'الإجابة', right: 'اللي قلته صح', again: 'نفس الفكرة بكلام تاني', tomorrow: 'تمام، رجّعهالي بكرة',
}, {
  explain: 'Explain “{title}” in your own words', write: 'Write what you remember', writeHint: 'Trying is what makes it last, even when it is incomplete.', said: 'I said it to myself, show me', compare: 'Compare my answer',
  first: 'Its first review', seen: 'Reviewed {times}, last {when}', back: 'The answer', right: 'What you got right', again: 'The same idea in other words', tomorrow: 'Got it, bring it back tomorrow',
});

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
const Table = () => createPortal(<LookScope style="botanical" aria-hidden className="contents"><div className="desk-table daylight" data-photograph style={{ '--shade': SHADE } as CSSProperties} /></LookScope>, document.getElementById('root') ?? document.body);

interface SheetProps {
  card: Card;
  /** How many of today's cards are left, with this one. */
  left: number;
  onGrade: (grade: Grade, ms: number) => void;
}

/** One card of today, on a sheet of paper in the light of the window. What the page has to say stands above it. */
export function Desk({ card, left, onGrade, children }: SheetProps & { children?: ReactNode }) {
  return (
    // Paper is paper in every look. The inks of glass are made for what shows through it, and would be lost on this.
    <LookScope style="botanical" className="desk text-ink" data-clear>
      <Table />
      {children}
      <Sheet key={card.id} card={card} left={left} onGrade={onGrade} />
    </LookScope>
  );
}

/**
 * One question. The answer is not in the page and has not left the server until the learner has written something, has
 * said it to themselves, or admits that it is gone. How well it went is asked only after that.
 */
function Sheet({ card, left, onGrade }: SheetProps) {
  const { comma, t, number, relativeDay } = useI18n();
  const say = useWords(own);
  const id = useId();
  const [text, setText] = useState('');
  const [hint, setHint] = useState(false);
  const [started] = useState(() => performance.now());
  const answer = useRef<HTMLHeadingElement>(null);
  const turn = useMutation({ mutationFn: (how: How) => turnCard(card.id, how, how === 'wrote' ? text : ''), networkMode: 'always' });
  const { data: back, variables: how } = turn;
  const turned = back !== undefined;
  const forgot = how === 'forgot';
  const grade = (value: Grade) => onGrade(value, Math.round(performance.now() - started));
  useEffect(() => { if (turned) answer.current?.focus({ preventScroll: true }); }, [turned]);
  const press = useEffectEvent((e: KeyboardEvent) => {
    if (!turned || forgot || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const value = '1234'.indexOf(e.key.replace(/[١-٤]/, (d) => String('٠١٢٣٤'.indexOf(d)))) + 1;
    if (value > 0) grade(value as Grade);
  });
  useEffect(() => { const key = (e: KeyboardEvent) => press(e); window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, []);
  const days = (n: number) => (n < 1.5 ? t('review.tomorrow') : number(Math.round(n), { style: 'unit', unit: 'day', unitDisplay: 'long' }));
  const [source] = card.sources;
  return (
    <>
      <article className="desk-sheet" style={{ '--shade': SHADE, '--stack': `url(${media(`/objects/review/stack-${stackFor(left)}.avif`)})` } as CSSProperties}>
        <div aria-hidden className="desk-paper" />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-small">
          <span className="font-semibold"><bdi>{card.subject}</bdi>{source?.document_id && source.title ? <span className="font-normal">{comma}<bdi>{source.title}</bdi></span> : null}</span>
          {card.kind === 'own' ? <Chip>{t('review.own')}</Chip> : <span className="text-muted">{card.reviews > 0 && card.last_reviewed_at ? say('seen', { times: t('common.times', { count: card.reviews }), when: relativeDay(card.last_reviewed_at) }) : say('first')}</span>}
        </div>
        <h2 id={`${id}q`} className="desk-asks" dir={card.kind === 'own' ? dirOf(card.front) : undefined}>{card.kind === 'own' ? card.front : say('explain', { title: card.front })}</h2>
        {card.hint ? (hint || turned ? <p dir={dirOf(card.hint)} className="border-s-2 border-accent ps-4 text-small">{card.hint}</p> : <Button look="plain" className="-mx-3 w-fit" onClick={() => setHint(true)}>{t('review.hint')}</Button>) : null}
        {turned ? (
          <div className="appear grid gap-5">
            {how === 'wrote' ? <div><h3 className="text-small text-muted">{t('study.yourAnswer')}</h3><p dir={dirOf(text)} className="measure whitespace-pre-line">{text}</p></div> : null}
            <div className="border-t border-line-strong pt-5"><h3 ref={answer} tabIndex={-1} className="text-small text-muted outline-none">{say('back')}</h3><Prose text={back.back} className="text-reading" /></div>
            {back.check?.matched.length ? <Notice tone="success">{say('right')}: <span dir="auto">{back.check.matched.map((m) => m.text).join(comma)}</span></Notice> : null}
            {back.check?.missing.length ? <Notice tone="due">{t('study.missing')}: <span dir="auto">{back.check.missing.map((m) => m.text).join(comma)}</span></Notice> : null}
            {back.again ? <div className="border-s-2 border-accent ps-4"><h3 className="text-small font-semibold">{say('again')}</h3><p dir={dirOf(back.again)} className="measure whitespace-pre-line">{back.again}</p></div> : null}
            {card.kind === 'concept' ? <SourceLine source={back.sources[0]} /> : null}
          </div>
        ) : (
          <>
            <textarea aria-label={say('write')} aria-describedby={`${id}q ${id}h`} placeholder={say('write')} rows={4} maxLength={4000} dir={text ? 'auto' : undefined} value={text} onChange={(e) => setText(e.target.value)} className="desk-lines" />
            <p id={`${id}h`} className="sr-only">{say('writeHint')}</p>
          </>
        )}
        {turn.isError ? <ErrorState error={turn.error} /> : null}
      </article>
      {!turned ? (
        <div className="desk-turn">
          <Button size="large" busy={turn.isPending && !forgot} onClick={() => turn.mutate(text.trim() ? 'wrote' : 'said')}>{say(text.trim() ? 'compare' : 'said')}</Button>
          <Button size="large" look="quiet" busy={turn.isPending && forgot} onClick={() => turn.mutate('forgot')}>{t('study.dontKnow')}</Button>
        </div>
      ) : forgot ? <div className="desk-turn"><Button size="large" onClick={() => grade(1)}>{say('tomorrow')}</Button></div> : (
        <fieldset className="appear">
          <legend className="mb-2 text-small font-semibold">{t('review.question')}{back.check ? <span className="font-normal"> {t('review.suggest', { grade: t(`review.${GRADES[back.check.suggested_grade - 1]!.key}`) })}</span> : null}</legend>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ grade: value, key, look }) => (
              <button key={key} type="button" onClick={() => grade(value)} className={cx('tap clay grid justify-items-center gap-0.5 rounded-control px-1 py-3', look, back.check?.suggested_grade === value && 'outline-2 outline-offset-2 outline-current')}>
                <span className="font-semibold">{t(`review.${key}`)}</span><span className="text-micro text-ink">{days(card.next_days[key])}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
