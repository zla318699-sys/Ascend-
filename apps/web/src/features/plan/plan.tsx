import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useStartLesson, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/advice/advice';
import { Journey, WeekFlower } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Swap } from '@/ui/motion';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';
import { FocusTimer } from './focus-timer';
import { Hours } from './hours';
import { blockTitle, type Block } from './blocks';
import { planWords, WeekBoard } from './week-board';

type Plan = Schemas['PlanOut'];
const noon = (day: string) => `${day}T12:00`;
const toMinutes = (time: string) => { const [h = 0, m = 0] = time.split(':').map(Number); return h * 60 + m; };
const toTime = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

function useRefreshPlan() {
  const client = useQueryClient();
  return () => { void client.invalidateQueries({ queryKey: keys.plan }); void client.invalidateQueries({ queryKey: keys.home }); };
}

function BlockDialog({ block, onClose }: { block: Block; onClose: () => void }) {
  const i18n = useI18n();
  const { t } = i18n;
  const toast = useToast();
  const refresh = useRefreshPlan();
  const [day, setDay] = useState(block.day);
  const [time, setTime] = useState(toTime(block.start_minute));
  const change = useMutation({ mutationFn: (patch: Schemas['BlockPatch']) => api.patch<Block>(`/plan/blocks/${block.id}`, patch), onSuccess: (_, patch) => { if (patch.day) toast(t('plan.moved')); refresh(); onClose(); } });
  const remove = useMutation({ mutationFn: () => api.delete<void>(`/plan/blocks/${block.id}`), onSuccess: () => { refresh(); onClose(); } });
  return (
    <Dialog open onClose={onClose} title={blockTitle(block, i18n)}>
      {change.isError ? <ErrorState error={change.error} /> : null}
      <form className="grid grid-cols-2 items-end gap-3" onSubmit={(e) => { e.preventDefault(); change.mutate({ day, start_minute: toMinutes(time) }); }}>
        <TextField label={t('plan.newDay')} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        <TextField label={t('plan.newTime')} type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} />
        <Button type="submit" look="quiet" className="col-span-2" busy={change.isPending}>{t('plan.move')}</Button>
      </form>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {block.status === 'done' ? null : <Button look="plain" onClick={() => change.mutate({ status: 'done' })}>{t('plan.markDone')}</Button>}
        {block.status === 'planned' ? <Button look="plain" onClick={() => change.mutate({ status: 'skipped' })}>{t('plan.skip')}</Button> : null}
        <Button look="plain" busy={remove.isPending} onClick={() => remove.mutate()}>{t('plan.removeBlock')}</Button>
      </div>
    </Dialog>
  );
}

function ExamDialog({ open, onClose, today, first }: { open: boolean; onClose: () => void; today: string; first: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const refresh = useRefreshPlan();
  const subjects = useSubjects();
  const [subject, setSubject] = useState(first);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('');
  const chosen = subject || subjects.data?.[0]?.id || '';
  const add = useMutation({
    mutationFn: async () => { await api.post('/milestones', { subject_id: chosen, title: title.trim(), day }); await api.post('/plan/rebuild'); },
    onSuccess: () => { setTitle(''); setDay(''); toast(t('plan.examSaved')); refresh(); onClose(); },
  });
  return (
    <Dialog open={open} onClose={onClose} title={t('plan.exam')} footer={<Button busy={add.isPending} disabled={!chosen || !title.trim() || !day} onClick={() => add.mutate()}>{t('common.add')}</Button>}>
      {add.isError ? <ErrorState error={add.error} /> : null}
      <SelectField label={t('plan.examSubject')} value={chosen} onChange={(e) => setSubject(e.target.value)}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
      <TextField label={t('plan.examTitle')} dir="auto" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField label={t('plan.examDay')} type="date" min={today} value={day} onChange={(e) => setDay(e.target.value)} />
    </Dialog>
  );
}

/** What the week asked for and did not get. One press puts it into the next free time. */
function Behind({ blocks, today, busy, onRecover }: { blocks: Block[]; today: string; busy: boolean; onRecover: () => void }) {
  const i18n = useI18n();
  const say = useWords(planWords);
  return (
    <Tile tone="accent" className="grid items-center gap-x-6 gap-y-3 p-5 @3xl/page:grid-cols-[1fr_auto] @3xl/page:p-6">
      <div className="grid gap-1.5">
        <h2 className="font-title text-heading">{say('behind', { count: blocks.length })}</h2>
        <p className="text-small">{say('behindHint')}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-small">{blocks.slice(0, 4).map((b) => <li key={b.id}><strong><bdi>{blockTitle(b, i18n)}</bdi></strong>{i18n.comma}{say('wasOn', { when: b.day === today ? i18n.time(b.start_minute) : i18n.relativeDay(noon(b.day)) })}</li>)}</ul>
      </div>
      <Button look="quiet" busy={busy} onClick={onRecover}>{say('recover')}</Button>
    </Tile>
  );
}

export function PlanPage() {
  const i18n = useI18n();
  const { t, date, minutes, relativeDay, number } = i18n;
  const say = useWords(planWords);
  const toast = useToast();
  const refresh = useRefreshPlan();
  const start = useStartLesson();
  const [params, setParams] = useSearchParams();
  const plan = useQuery({ queryKey: keys.plan, queryFn: () => api.get<Plan>('/plan') });
  const rebuild = useMutation({ mutationFn: () => api.post<Plan>('/plan/rebuild'), onSuccess: () => { toast(t('plan.rebuilt')); refresh(); } });
  const removeExam = useMutation({ mutationFn: (id: string) => api.delete<void>(`/milestones/${id}`), onSuccess: refresh });
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState<Block | null>(null);
  const [hours, setHours] = useState(false);
  // Home and the exams page lead straight to the form. Closing it leaves a clean address.
  const exam = params.get('add') === 'exam';
  const setExam = (on: boolean) => setParams(on ? { add: 'exam' } : {}, { replace: true });
  if (plan.isPending) return <LoadingBlock lines={5} />;
  if (plan.isError) return <ErrorState error={plan.error} onRetry={() => void plan.refetch()} />;
  const p = plan.data;
  const day = p.days.find((d) => d.day === chosen) ?? p.days[0]!;
  const empty = p.days.every((d) => d.blocks.length === 0);
  const next = p.milestones[0];
  const action = (b: Block, now: boolean) => (
    <span className={cx('flex items-center', now && 'flex-wrap')}>
      {!now || b.day !== p.today ? null : b.kind === 'learn' && b.lesson_id ? <Button busy={start.isPending && start.variables.lessonId === b.lesson_id} onClick={() => start.mutate({ lessonId: b.lesson_id! })}>{t('plan.openBlock')}</Button>
        : <LinkButton to={b.kind === 'review' ? '/review' : practiceLink(b.subject_id)}>{t('plan.openBlock')}</LinkButton>}
      <IconButton label={`${t('common.edit')}: ${blockTitle(b, i18n)}`} onClick={() => setOpen(b)}><Ellipsis size={20} aria-hidden /></IconButton>
    </span>
  );
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="sundial" word="Plan" title={t('plan.title')} hint={next ? t('plan.daysLeft', { title: next.title, when: relativeDay(noon(next.day)) }) : undefined} action={<><Button look="quiet" onClick={() => setExam(true)}>{t('plan.exam')}</Button><Button look="quiet" onClick={() => setHours(true)}>{t('plan.hours')}</Button></>} />
      {p.is_default_hours ? <Notice tone="info" action={<Button look="plain" onClick={() => setHours(true)}>{t('plan.setHours')}</Button>}>{t('plan.defaultHours')}</Notice> : null}
      {p.behind.length > 0 ? <Behind blocks={p.behind} today={p.today} busy={rebuild.isPending} onRecover={() => rebuild.mutate()} /> : null}
      <Tile className="grid gap-2 p-2.5 @3xl/page:p-4">
        <WeekBoard days={p.days} chosen={day.day} today={p.today} label={t('plan.title')} onChoose={setChosen} />
        <p className="px-2 pb-1 text-small text-muted">{say('weekHint')}</p>
      </Tile>
      <div className="bento items-start @4xl/page:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-(--gap)">
          <Tile className="grid gap-4 p-5 @3xl/page:p-7">
            <Section title={date(noon(day.day))} hint={t('plan.busyLoad', { planned: minutes(day.planned_minutes), free: minutes(day.free_minutes) })}>
              <Swap id={day.day}>
                {day.blocks.length > 0 ? <Journey blocks={day.blocks} action={action} most={20} />
                  : empty ? <div className="grid justify-items-start gap-3"><p className="measure text-muted">{t('plan.firstHint')}</p><Button size="large" busy={rebuild.isPending} onClick={() => rebuild.mutate()}>{t('plan.first')}</Button></div>
                    : <p className="text-muted">{say('emptyDay')}</p>}
              </Swap>
            </Section>
            {empty || p.behind.length > 0 ? null : <Button look="plain" className="w-fit" busy={rebuild.isPending} onClick={() => rebuild.mutate()}>{t('plan.rebuild')}</Button>}
          </Tile>
          {p.unscheduled.length > 0 ? (
            <section className="grid gap-2 rounded-tile bg-warning-soft px-6 py-5 text-warning-text">
              <h2 className="font-title text-lead">{t('plan.overload')}</h2><p className="text-small">{t('plan.overloadHint')}</p>
              <ul className="grid gap-1 text-small">{p.unscheduled.slice(0, 5).map((u, i) => <li key={i}><bdi>{u.title || t(`plan.kind.${u.kind}`)}</bdi>{i18n.comma}{minutes(u.minutes)}{u.reason === 'no_time_before_due' ? '' : `${i18n.comma}${t(u.reason === 'no_free_time' ? 'plan.noTime' : 'plan.dayFull')}`}</li>)}{p.unscheduled.length > 5 ? <li>+{number(p.unscheduled.length - 5)}</li> : null}</ul>
            </section>
          ) : null}
        </div>
        <div className="grid content-start gap-(--gap)">
          <FocusTimer />
          <Tile className="grid grid-cols-1 gap-1 p-5"><TileHead title={t('plan.week')} /><p className="text-small text-muted">{t('plan.weekDone', { done: minutes(p.week.done_minutes), goal: minutes(p.week.goal_minutes) })}</p><WeekFlower days={p.week.days} today={p.today} goal={p.week.goal_minutes} className="mx-auto w-56 max-w-full" /></Tile>
          {p.milestones.length > 0 ? <Tile className="p-5"><Section title={t('plan.upcoming')} action={<LinkButton look="plain" to="/exams">{say('ready')}</LinkButton>}><ul className="rule">{p.milestones.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-2.5"><div><bdi className="font-semibold">{m.title}</bdi><p className="text-small text-muted"><bdi>{m.subject}</bdi>{i18n.comma}{relativeDay(noon(m.day))}</p></div><Button look="plain" aria-label={`${t('plan.removeExam')}: ${m.title}`} busy={removeExam.isPending && removeExam.variables === m.id} onClick={() => removeExam.mutate(m.id)}>{t('common.delete')}</Button></li>)}</ul></Section></Tile> : null}
        </div>
      </div>
      {open ? <BlockDialog key={open.id} block={open} onClose={() => setOpen(null)} /> : null}
      <ExamDialog key={params.get('subject') ?? ''} open={exam} first={params.get('subject') ?? ''} onClose={() => setExam(false)} today={p.today} />
      {hours ? <Hours onClose={() => setHours(false)} /> : null}
    </div>
  );
}
