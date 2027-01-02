import { useEffect, useState, type ReactNode } from 'react';
import { usePlant, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Actions } from '@/app/focus';
import { useI18n } from '@/i18n';
import { keepSubject } from '@/features/road/last';
import { toConcepts } from '@/plant/from-api';
import { LeafGrowth } from '@/plant/growth';
import { PlantWindow } from '@/plant/plant';
import { Button, LinkButton } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import { Chip, Notice } from '@/ui/feedback';
import { TextArea } from '@/ui/field';
import { RightMark } from '@/ui/moves';
import { Tile } from '@/ui/tile';
import { FeedbackDetails, verdictKey } from './feedback';
import { Phase } from './phase';
import { AnswerForm, Stem, type Answer } from './question';
import { ReportQuestion } from './report';
import { useTie } from './tie';

interface StepProps { session: Schemas['SessionOut']; send: (kind: Schemas['ActionIn']['kind'], more?: Partial<Schemas['ActionIn']>) => void; busy: boolean }

/*
 * What a lesson shows once something was answered: the correction, the tie to an idea before it, and the end. The plant is
 * drawn by a file of its own.
 */

function Verdict({ title, right, children, before, after }: { title: string; right?: boolean; children?: ReactNode; before: number; after: number }) {
  return (
    <header data-tone="velvet" className="tile ink-velvet grid grid-cols-[1fr_auto] items-end gap-4 overflow-hidden ps-6 @2xl/page:ps-9">
      <div className="grid gap-1 self-center py-6"><h1 className="flex items-center gap-3 text-title">{right ? <RightMark /> : null}{title}</h1>{children}</div>
      <div className="arch me-5 mt-5 w-24 overflow-hidden bg-window @2xl/page:me-9 @2xl/page:w-32"><span className="block aspect-6/7"><LeafGrowth before={before} after={after} className="block w-full" /></span></div>
    </header>
  );
}

export function Feedback({ session, send, busy }: StepProps) {
  const { t, percent } = useI18n();
  const f = session.feedback!;
  const question = session.question!;
  useEffect(() => keepSubject(session.subject_id, session.starter), [session.subject_id, session.starter]);
  const { before = 0, after = 0 } = session.growth ?? {};
  const title = session.track[session.part]?.title ?? '';
  const next = session.outcome === 'passed' ? t('study.next') : session.outcome === 'confirm' ? t('study.another') : t('study.explainAgain');
  return (
    <>
      <div className="grid grid-cols-1 gap-(--gap)">
        <Verdict title={t(verdictKey(f, session.outcome))} right={f.verdict === 'correct'} before={before} after={after}>
          {after !== before ? <p className="text-small text-on-feature-muted">{t(after > before ? 'practice.grew' : 'practice.fell', { title, before: percent(before), after: percent(after) })}</p> : null}
        </Verdict>
        <Tile className="grid gap-6 px-5 py-5 @2xl/page:px-9 @2xl/page:py-7">
        <details className="text-small"><summary className="tap inline-flex items-center text-muted">{t('exam.question', { current: session.part + 1, total: session.track.length })}</summary><div className="pt-2"><Stem text={question.stem} level={2} /></div></details>
        {question.kind === 'choice' || question.kind === 'multi' || question.kind === 'boolean' ? <AnswerForm question={question} value={f.given as Answer} onChange={() => undefined} locked solution={f.solution} /> : null}
        <FeedbackDetails H="h2" feedback={f} kind={question.kind} claiming={busy} onClaim={(claimed) => send('claim', { claimed })} />
        {session.can_park ? <Notice tone="info">{t('study.parkHint')}</Notice> : null}
        <ReportQuestion questionId={question.id} />
        </Tile>
      </div>
      <Actions>
        <Button className="max-sm:w-full" busy={busy} onClick={() => send('continue')}>{next}</Button>
        {session.can_park ? <Button look="quiet" className="max-sm:w-full" disabled={busy} onClick={() => send('park')}>{t('study.park')}</Button> : null}
      </Actions>
    </>
  );
}

/** `now`: the last step was done on this page, a moment ago. */
export function Summary({ session, now }: { session: Schemas['SessionOut']; now: boolean }) {
  const { t, relativeDay, minutes } = useI18n();
  const s = session.summary!;
  const plant = usePlant(session.subject_id);
  const start = useStartLesson();
  const parked = s.reviews.filter((r) => r.parked);
  return (
    <div className="grid gap-(--gap) pb-12">
      <header data-tone="velvet" data-petal="" className="tile ink-velvet grid items-end gap-6 overflow-hidden px-6 pt-6 @2xl/page:grid-cols-[1fr_auto] @2xl/page:px-10">
        <div className="grid gap-1 self-center @2xl/page:pb-8">
          <h1 className="text-display">{t('study.doneTitle')}</h1>
          <p className="text-lead"><bdi>{session.lesson_title}</bdi></p>
          <p className="text-on-feature-muted">{t('study.doneFirst', { right: s.right_first_time, total: session.track.length })} {s.seconds >= 60 ? t('study.doneTime', { time: minutes(Math.round(s.seconds / 60)) }) : ''}</p>
        </div>
        <PlantWindow subject={plant.data?.subject.title ?? ''} concepts={toConcepts(plant.data?.leaves ?? [])} opening={now} className="mx-auto w-52" />
      </header>
      {parked.length > 0 ? <Tile className="px-6 py-5"><h2 className="mb-2 text-heading">{t('study.parkedTitle')}</h2><ul className="flex flex-wrap gap-2">{parked.map((r) => <li key={r.title}><Chip tone="due"><bdi>{r.title}</bdi></Chip></li>)}</ul></Tile> : null}
      <Tile className="px-6 py-5">
        <h2 className="text-heading">{t('study.reviewsTitle')}</h2>
        <ul className="rule">{s.reviews.map((r) => <li key={r.title} className="flex justify-between gap-4 py-3"><bdi>{r.title}</bdi><span className="text-muted">{relativeDay(r.due_at)}</span></li>)}</ul>
      </Tile>
      <div className="flex flex-wrap gap-2">
        {s.next_lesson && s.next_lesson.status !== 'completed' ? <Button busy={start.isPending} onClick={() => start.mutate({ lessonId: s.next_lesson!.id })}>{t('study.nextLesson')}</Button> : null}
        <LinkButton to="/" look={s.next_lesson ? 'quiet' : 'primary'}>{t('study.toToday')}</LinkButton>
      </div>
    </div>
  );
}

/** The last step of a part: tied to an idea that came before it, in the learner's own words. */
export function LinkStep({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const link = session.link;
  const { text, setText, prompt, keep } = useTie(session);
  const [compare, setCompare] = useState(false);
  return (
    <>
      <Tile className="grid gap-6 px-5 py-6 @2xl/page:px-9 @2xl/page:py-8">
        <header className="flex items-start justify-between gap-4 tiny:flex-wrap"><h1 className="text-title">{prompt}</h1><Phase at="link" /></header>
        <TextArea label={t('study.linkWrite')} hint={t('study.linkFree')} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        {compare && link ? (
          <dl className="appear grid gap-3 sm:grid-cols-2">
            {[link.other, link.concept].map((c) => <div key={c.id} className="well px-5 py-4"><dt className="font-semibold"><bdi>{c.title}</bdi></dt><dd dir={dirOf(c.summary)}>{c.summary}</dd></div>)}
          </dl>
        ) : <Button look="quiet" className="w-fit" onClick={() => setCompare(true)}>{t('study.linkCompare')}</Button>}
      </Tile>
      <Actions><Button className="max-sm:w-full" busy={busy} onClick={() => { keep(); send('continue'); }}>{t('study.next')}</Button></Actions>
    </>
  );
}
