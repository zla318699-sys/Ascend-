import { Check, CircleDashed } from 'lucide-react';
import { useState } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n, type Key } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { Prose } from '@/ui/text';
import { SourceLine } from './source';
import { dirOf } from '@/ui/direction';

type Feedback = Schemas['FeedbackOut'];
type Point = Schemas['PointOut'];

export const verdictKey = (f: Feedback, outcome?: string | null): Key =>
  outcome === 'confirm' ? 'study.confirm' : ({ correct: 'study.correct', partial: 'study.partial', incorrect: 'study.incorrect', blank: 'study.blank' } as const)[f.verdict];

function Points({ title, points, tone, H }: { title: string; points: Point[]; tone: 'said' | 'missing'; H: 'h2' | 'h3' }) {
  if (points.length === 0) return null;
  const Icon = tone === 'said' ? Check : CircleDashed;
  return (
    <section className="grid gap-2">
      <H className={cx('text-small font-semibold', tone === 'said' ? 'text-success-text' : 'text-warning-text')}>{title}</H>
      <ul className="grid gap-2">
        {points.map((p) => (
          <li key={p.id} className={cx('flex items-start gap-3 rounded-control px-4 py-3', tone === 'said' ? 'bg-success-soft text-success-text' : 'bg-warning-soft text-warning-text')}>
            <Icon size={20} strokeWidth={2.25} aria-hidden className="mt-1 shrink-0" /><span dir={dirOf(p.text)}>{p.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Lets a learner tick key points they said in other words. */
export function Claim({ points, onClaim, busy }: { points: Point[]; onClaim: (ids: string[]) => void; busy: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  if (!open) return <Button look="plain" className="w-fit" onClick={() => setOpen(true)}>{t('study.claim')}</Button>;
  return (
    <form className="grid gap-3 rounded-tile border border-line-strong p-4" onSubmit={(e) => { e.preventDefault(); if (ids.length > 0) onClaim(ids); }}>
      <p className="text-small text-muted">{t('study.claimHint')}</p>
      {points.map((p) => (
        <label key={p.id} className="tap flex items-start gap-3">
          <input type="checkbox" className="mt-1.5 size-5 shrink-0 accent-(--primary)" checked={ids.includes(p.id)} onChange={() => setIds((x) => (x.includes(p.id) ? x.filter((i) => i !== p.id) : [...x, p.id]))} />
          <span dir={dirOf(p.text)}>{p.text}</span>
        </label>
      ))}
      <Button type="submit" look="quiet" className="w-fit" busy={busy} disabled={ids.length === 0}>{t('study.claimSave')}</Button>
    </form>
  );
}

export const given = (f: Feedback) => (typeof f.given.text === 'string' ? f.given.text : '');

/** Everything after the verdict: what was right, what was missing, the answer, why, and the page it comes from. `H` is one under the heading of the verdict. */
export function FeedbackDetails({ feedback: f, kind, H = 'h3', onClaim, claiming = false }: { feedback: Feedback; kind: Schemas['QuestionOut']['kind']; H?: 'h2' | 'h3'; onClaim?: (ids: string[]) => void; claiming?: boolean }) {
  const { t } = useI18n();
  const written = kind === 'short' || kind === 'cloze' || kind === 'numeric';
  const answer = f.solution.text ?? '';
  const items = f.solution.items ?? [];
  return (
    <div className="grid gap-5">
      {f.confused_with ? <Notice tone="due">{t('study.confused', { title: f.confused_with.title })}</Notice> : null}
      {f.misconception ? <Notice tone="due"><span dir={dirOf(f.misconception)}>{f.misconception}</span></Notice> : null}
      {f.notes.includes('spelling') ? <Notice tone="info">{t('study.spelling')}</Notice> : null}
      {f.notes.includes('guess') ? <Notice tone="info">{t('study.guessNote')}</Notice> : null}
      {f.notes.includes('overconfident') ? <Notice tone="info">{t('study.overconfident')}</Notice> : null}
      {f.notes.includes('second_opinion') ? <Notice tone="info">{t('study.secondOpinion')}</Notice> : null}
      {f.claimed ? <Notice tone="info">{t('study.claimed')}</Notice> : null}
      {written && given(f) ? <section><H className="text-small text-muted">{t('study.gave')}</H><p dir={dirOf(given(f))} className="measure whitespace-pre-line">{given(f)}</p></section> : null}
      <Points H={H} title={t('study.said')} points={f.matched} tone="said" />
      <Points H={H} title={t('study.missing')} points={f.missing} tone="missing" />
      {f.can_claim && onClaim ? <Claim points={f.missing} onClaim={onClaim} busy={claiming} /> : null}
      {kind === 'cloze' || kind === 'numeric' ? (f.verdict === 'correct' && !f.notes.includes('spelling') ? null : <section><H className="text-small text-muted">{t('study.solution')}</H><p className="text-lead font-semibold"><bdi>{answer}</bdi></p></section>) : null}
      {kind === 'order' && f.verdict !== 'correct' ? <section><H className="mb-1 text-small text-muted">{t('study.solution')}</H><ol className="grid list-inside list-decimal gap-1">{items.map((x) => <li key={x} dir={dirOf(x)}>{x}</li>)}</ol></section> : null}
      {f.explanation && !(kind === 'order') ? <section><H className="mb-1 text-small text-muted">{t('study.explanation')}</H><Prose text={f.explanation} /></section> : null}
      <SourceLine source={f.sources[0]} />
    </div>
  );
}
