import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api, OfflineError } from '@/api/client';
import { newId } from '@/api/id';
import { refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Actions, FocusFrame } from '@/app/focus';
import { useMistake } from '@/features/mistakes/use-mistake';
import { FeedbackDetails, verdictKey } from '@/features/study/feedback';
import { AnswerForm, ConfidencePicker, isFilled, nothing, Stem, type Answer, type Confidence, type Question } from '@/features/study/question';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { LeafGrowth } from '@/plant/growth';
import { Button, LinkButton } from '@/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { RightMark } from '@/ui/moves';
import { Sketch } from '@/ui/sketch';
import { Pieces } from '@/ui/progress';

const Reminder = lazy(() => import('./reminder').then((m) => ({ default: m.Reminder })));
type Result = Schemas['PracticeResult'];
type Marked = Schemas['PracticeAnswerIn'];

function Ask({ question, busy, onAnswer }: { question: Question; busy: boolean; onAnswer: (answer: Answer, confidence: Confidence | null, ms: number) => void }) {
  const { t } = useI18n();
  const [answer, setAnswer] = useState<Answer>({});
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [started] = useState(() => performance.now());
  const value: Answer = question.kind === 'order' && !answer.order ? { order: question.options.map((o) => o.id) } : answer;
  const go = (a: Answer) => onAnswer(a, confidence, Math.round(performance.now() - started));
  return (
    <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (isFilled(question.kind, value)) go(value); }}>
      <div className="grid gap-6"><Stem text={question.stem} /><AnswerForm question={question} value={answer} onChange={setAnswer} /><ConfidencePicker value={confidence} onChange={setConfidence} /></div>
      <Actions>
        <Button type="submit" className="max-sm:w-full" busy={busy} disabled={!isFilled(question.kind, value)}>{t('study.submit')}</Button>
        <Button look="plain" disabled={busy} onClick={() => go(nothing(question.kind))}>{t('study.dontKnow')}</Button>
      </Actions>
    </form>
  );
}

const own = words({
  held: { one: 'السؤال الباقي في امتحان مفتوح', two: 'السؤالين الباقيين في امتحان مفتوح', few: '{count} أسئلة باقية في امتحان مفتوح', many: '{count} سؤال باقيين في امتحان مفتوح', other: '{count} سؤال باقيين في امتحان مفتوح' }, heldHint: 'مش هنسألهم هنا عشان ما نكشفش حلهم. سلّم الامتحان وهيرجعوا.', toExams: 'افتح الامتحانات',
  fixed: 'اتصلّحت', notYet: 'لسه محتاجة شوية', result: 'شوف النتيجة',
  recovery: 'جلسة علاج', recoveryNone: 'مفيش أخطاء مستنية تتصلّح', recoveryNoneHint: 'كل فكرة غلطت فيها جاوبت عليها صح مرتين.', mended: 'شوف دفتر الأخطاء',
  easier: 'السؤال ده أسهل شوية، عشان تثبّت الأساس.', harder: 'ماشي كويس. السؤال ده أصعب شوية.', steady: '',
}, {
  held: { one: 'The question that is left is on an open exam', other: 'The {count} questions that are left are on an open exam' }, heldHint: 'Asking them here would give their solutions away. Hand the exam in and they come back.', toExams: 'Open the exams',
  fixed: 'Put right', notYet: 'Not quite yet', result: 'See the result',
  recovery: 'Recovery session', recoveryNone: 'No mistakes left to put right', recoveryNoneHint: 'You answered every idea you had missed right, twice.', mended: 'Open your mistake notebook',
  easier: 'This one is a little easier, to steady the ground.', harder: 'Going well. This one is a little harder.', steady: '',
});

export function Practice() {
  const say = useWords(own);
  const { t, percent } = useI18n();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const subjectId = params.get('subject') ?? undefined;
  const concepts = params.get('concepts')?.split(',').filter(Boolean) ?? [];
  const mending = params.get('focus') === 'mistakes';
  const [sitting] = useState(newId);
  // One idea out of the notebook begins with a reminder of it, and is over when the notebook says that it is put right.
  const single = mending && concepts.length === 1 ? concepts[0]! : null;
  const [reminded, setReminded] = useState(single === null);
  const [asked, setAsked] = useState<string[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [ended, setEnded] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const next = useQuery({
    queryKey: ['practice', sitting, asked.length],
    queryFn: () => api.post<Schemas['PracticeOut']>('/practice/next', { subject_id: subjectId ?? null, concept_ids: concepts, recent: asked, focus: mending ? 'mistakes' : 'mixed' }),
    staleTime: Infinity, gcTime: 0, enabled: reminded,
  });
  const mark = useMutation({
    mutationFn: (answer: Marked) => api.post<Result>('/practice/answers', answer),
    retry: (count, error) => error instanceof OfflineError && count < 4,
    networkMode: 'always',
    onSuccess: (result) => setResults((list) => [...list, result]),
  });
  const claim = useMutation({ mutationFn: (points: string[]) => api.post<Result>(`/practice/answers/${results.at(-1)!.feedback.attempt_id}/claim`, { points }), onSuccess: (result) => setResults((list) => [...list.slice(0, -1), result]) });
  const question = next.data?.question ?? null;
  const standing = useMistake(results.length > 0 ? single : null, results.length);
  const mendedNow = standing.data?.state === 'fixed';
  const shown = mark.isSuccess ? results.at(-1) : undefined;
  const stage = `${reminded}-${asked.length}-${Boolean(shown)}-${ended}`;
  useEffect(() => { window.scrollTo({ top: 0 }); top.current?.focus({ preventScroll: true }); }, [stage]);

  const onward = () => { if (question) setAsked((a) => [...a, question.id]); mark.reset(); claim.reset(); };
  const finish = () => { setEnded(true); refreshProgress(client); };
  const right = results.filter((r) => r.feedback.verdict === 'correct').length;
  const moved = [...new Map(results.map((r) => [r.mastery.concept.id, r])).values()].map((last) => ({ title: last.mastery.concept.title, before: results.find((r) => r.mastery.concept.id === last.mastery.concept.id)!.mastery.before, after: last.mastery.after }));
  return (
    <FocusFrame onLeave={() => { refreshProgress(client); void navigate(-1); }} leaveLabel={t('practice.finish')}
      progress={<Pieces pieces={[...results.map((r) => (r.feedback.verdict === 'correct' ? 'done' as const : 'parked' as const)), ...(ended ? [] : ['now' as const]), ...Array.from({ length: Math.max(0, 7 - results.length) }, () => 'left' as const)].slice(-10)} label={t('practice.score', { right, total: results.length })} />}
      end={mending ? <span className="text-small text-muted">{say('recovery')}</span> : results.length > 0 ? <span aria-hidden className="text-small text-muted">{t('practice.score', { right, total: results.length })}</span> : null}>
      <div key={stage} ref={top} tabIndex={-1} className="appear flex flex-1 flex-col outline-none">
        {ended ? (
          <div className="grid gap-7 pb-12">
            <header data-tone="velvet" data-petal="" className="tile ink-velvet grid gap-1 px-7 py-8"><h1 className="text-title">{single ? say(mendedNow ? 'fixed' : 'notYet') : mending ? say('recovery') : t('practice.done')}</h1><p className="text-lead">{t('practice.score', { right, total: results.length })}</p></header>
            <ul className="rule">{moved.map((m) => <li key={m.title} className="flex items-center gap-4 py-3"><LeafGrowth before={m.before} after={m.after} className="arch w-12 shrink-0 bg-window" /><span dir="auto">{t(m.after >= m.before ? 'practice.grew' : 'practice.fell', { title: m.title, before: percent(m.before), after: percent(m.after) })}</span></li>)}</ul>
            <div className="flex flex-wrap gap-2"><Button onClick={() => { setResults([]); setEnded(false); onward(); }}>{t('practice.again')}</Button>{mending ? <LinkButton to="/mistakes" look="quiet">{say('mended')}</LinkButton> : null}<LinkButton to="/" look="quiet">{t('study.toToday')}</LinkButton></div>
          </div>
        ) : !reminded && single ? <Suspense fallback={<LoadingBlock lines={5} />}><Reminder concept={single} onReady={() => setReminded(true)} /></Suspense>
          : next.isPending ? <LoadingBlock lines={5} /> : next.isError ? <ErrorState error={next.error} onRetry={() => void next.refetch()} />
          : !question && next.data.held > 0 ? <EmptyState drawing={<Sketch name="basket" show />} title={say('held', { count: next.data.held })} hint={say('heldHint')} action={<><LinkButton to="/exams">{say('toExams')}</LinkButton>{results.length > 0 ? <Button look="quiet" onClick={finish}>{t('practice.finish')}</Button> : null}</>} />
            : !question ? <EmptyState drawing={<Sketch name={mending ? 'sieve' : 'basket'} show />} title={mending ? say('recoveryNone') : t('practice.none')} hint={mending ? say('recoveryNoneHint') : t('practice.noneHint')} action={results.length > 0 ? <Button onClick={finish}>{t('practice.finish')}</Button> : <LinkButton to="/study">{t('nav.study')}</LinkButton>} />
            : shown ? (
              <>
                <div className="grid gap-6">
                  <header data-tone="velvet" className="grid grid-cols-[1fr_auto] items-end gap-4 overflow-hidden tile ink-velvet ps-6">
                    <div className="grid gap-1 self-center py-5"><h1 className="flex items-center gap-3 text-title">{shown.feedback.verdict === 'correct' ? <RightMark /> : null}{t(verdictKey(shown.feedback))}</h1><p dir="auto" className="text-small text-on-feature-muted">{t(shown.mastery.after >= shown.mastery.before ? 'practice.grew' : 'practice.fell', { title: shown.mastery.concept.title, before: percent(shown.mastery.before), after: percent(shown.mastery.after) })}</p></div>
                    <div className="arch me-5 mt-5 w-24 overflow-hidden bg-window"><LeafGrowth before={shown.mastery.before} after={shown.mastery.after} className="block w-full" /></div>
                  </header>
                  <Stem text={question.stem} level={2} />
                  {question.kind === 'choice' || question.kind === 'multi' || question.kind === 'boolean' ? <AnswerForm question={question} value={shown.feedback.given as Answer} onChange={() => undefined} locked solution={shown.feedback.solution} /> : null}
                  <FeedbackDetails H="h2" feedback={shown.feedback} kind={question.kind} claiming={claim.isPending} onClaim={(ids) => claim.mutate(ids)} />
                </div>
                <Actions>{mendedNow ? <Button className="max-sm:w-full" onClick={finish}>{say('result')}</Button> : <><Button className="max-sm:w-full" onClick={onward}>{t('practice.next')}</Button><Button look="quiet" className="max-sm:w-full" onClick={finish}>{t('practice.finish')}</Button></>}</Actions>
              </>
            ) : (
              <>
                {next.data && next.data.level !== 'steady' ? <p role="status" className="set-down well mb-5 w-fit px-4 py-2 text-small">{say(next.data.level)}</p> : null}
                {mark.isError ? <div className="mb-4"><ErrorState error={mark.error} /></div> : null}
                <Ask question={question} busy={mark.isPending} onAnswer={(answer, confidence, ms) => mark.mutate({ question_id: question.id, client_id: newId(), answer, confidence, response_ms: ms })} />
              </>
            )}
      </div>
    </FocusFrame>
  );
}
