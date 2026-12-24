import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import { keys, useStartLesson, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/advice/advice';
import { WeekBars } from '@/features/progress/progress';
import { useI18n } from '@/i18n';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { PageTitle, Section } from '@/ui/text';
import { FocusTimer } from './focus-timer';
import { Hours } from './hours';
import { blockTitle, Timeline, type Block } from './timeline';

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

function ExamDialog({ open, onClose, today }: { open: boolean; onClose: () => void; today: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const refresh = useRefreshPlan();
  const subjects = useSubjects();
  const [subject, setSubject] = useState('');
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

export function PlanPage() {
  const i18n = useI18n();
  const { t, date, minutes, relativeDay, number } = i18n;
  const toast = useToast();
  const refresh = useRefreshPlan();
  const start = useStartLesson();
  const plan = useQuery({ queryKey: keys.plan, queryFn: () => api.get<Plan>('/plan') });
  const rebuild = useMutation({ mutationFn: () => api.post<Plan>('/plan/rebuild'), onSuccess: () => { toast(t('plan.rebuilt')); refresh(); } });
  const removeExam = useMutation({ mutationFn: (id: string) => api.delete<void>(`/milestones/${id}`), onSuccess: refresh });
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState<Block | null>(null);
  const [hours, setHours] = useState(false);
  const [exam, setExam] = useState(false);
  if (plan.isPending) return <LoadingBlock lines={5} />;
  if (plan.isError) return <ErrorState error={plan.error} onRetry={() => void plan.refetch()} />;
  const p = plan.data;
  const day = p.days.find((d) => d.day === chosen) ?? p.days[0]!;
  const top = Math.max(60, ...p.days.map((d) => d.planned_minutes));
  const empty = p.days.every((d) => d.blocks.length === 0);
  const next = p.milestones[0];
  const action = (b: Block, now: boolean) => (
    <span className="flex items-center">
      {!now || b.day !== p.today ? null : b.kind === 'learn' && b.lesson_id ? <Button look="quiet" busy={start.isPending && start.variables.lessonId === b.lesson_id} onClick={() => start.mutate({ lessonId: b.lesson_id! })}>{t('plan.openBlock')}</Button>
        : <LinkButton look="quiet" to={b.kind === 'review' ? '/review' : practiceLink(b.subject_id)}>{t('plan.openBlock')}</LinkButton>}
      <IconButton label={`${t('common.edit')}: ${blockTitle(b, i18n)}`} onClick={() => setOpen(b)}><Ellipsis size={20} aria-hidden /></IconButton>
    </span>
  );
  return (
    <div className="grid gap-7">
      <PageTitle title={t('plan.title')} hint={next ? t('plan.daysLeft', { title: next.title, when: relativeDay(noon(next.day)) }) : undefined} action={<div className="flex flex-wrap gap-2"><Button look="quiet" onClick={() => setExam(true)}>{t('plan.exam')}</Button><Button look="quiet" onClick={() => setHours(true)}>{t('plan.hours')}</Button></div>} />
      {p.is_default_hours ? <Notice tone="info" action={<Button look="plain" onClick={() => setHours(true)}>{t('plan.setHours')}</Button>}>{t('plan.defaultHours')}</Notice> : null}
      {empty ? <EmptyState title={t('plan.nothing')} hint={t('plan.firstHint')} action={<Button busy={rebuild.isPending} onClick={() => rebuild.mutate()}>{t('plan.first')}</Button>} /> : (
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="grid content-start gap-6">
            <div role="tablist" aria-label={t('plan.title')} className="grid grid-cols-7 gap-1">
              {p.days.map((d) => (
                <button key={d.day} type="button" role="tab" aria-selected={d.day === day.day} onClick={() => setChosen(d.day)}
                  className={cx('tap grid justify-items-center gap-1 rounded-control px-0.5 pt-2.5 pb-2 transition-colors duration-(--motion-quick)', d.day === day.day ? 'bg-primary text-on-primary' : 'hover:bg-sunken')}>
                  <span className="sr-only">{date(noon(d.day))}، {minutes(d.planned_minutes)}</span>
                  <span aria-hidden className={cx('text-micro', d.day !== day.day && 'text-muted')}>{date(noon(d.day), { weekday: 'narrow' })}</span><strong aria-hidden>{date(noon(d.day), { day: 'numeric' })}</strong>
                  <span aria-hidden className="flex h-6 items-end"><span className={cx('w-4 rounded-[3px]', d.day === day.day ? 'bg-accent' : 'bg-secondary')} style={{ height: `${Math.max(2, (d.planned_minutes / top) * 24)}px`, opacity: d.planned_minutes ? 1 : 0.4 }} /></span>
                </button>
              ))}
            </div>
            <Section title={date(noon(day.day))} hint={t('plan.busyLoad', { planned: minutes(day.planned_minutes), free: minutes(day.free_minutes) })}>
              {day.blocks.length > 0 ? <Timeline blocks={day.blocks} action={action} /> : <p className="text-muted">{t('plan.nothing')}</p>}
            </Section>
            <Button look="quiet" className="w-fit" busy={rebuild.isPending} onClick={() => rebuild.mutate()}>{t('plan.rebuild')}</Button>
          </div>
          <div className="grid content-start gap-7">
            {p.unscheduled.length > 0 ? (
              <section className="grid gap-2 rounded-tile bg-warning-soft px-5 py-4 text-warning-text">
                <h2 className="font-title text-lead">{t('plan.overload')}</h2><p className="text-small">{t('plan.overloadHint')}</p>
                <ul className="grid gap-1 text-small">{p.unscheduled.slice(0, 5).map((u, i) => <li key={i}><bdi>{u.title || t(`plan.kind.${u.kind}`)}</bdi>، {minutes(u.minutes)}{u.reason === 'no_time_before_due' ? '' : `، ${t(u.reason === 'no_free_time' ? 'plan.noTime' : 'plan.dayFull')}`}</li>)}{p.unscheduled.length > 5 ? <li>+{number(p.unscheduled.length - 5)}</li> : null}</ul>
              </section>
            ) : null}
            <FocusTimer />
            <section className="grid gap-1 rounded-tile border border-line bg-surface p-5"><h2 className="text-heading">{t('plan.week')}</h2><p className="text-small text-muted">{t('plan.weekDone', { done: minutes(p.week.done_minutes), goal: minutes(p.week.goal_minutes) })}</p><WeekBars days={p.week.days} today={p.today} /></section>
            {p.milestones.length > 0 ? <Section title={t('plan.upcoming')}><ul className="rule">{p.milestones.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-2.5"><div><bdi className="font-semibold">{m.title}</bdi><p className="text-small text-muted"><bdi>{m.subject}</bdi>، {relativeDay(noon(m.day))}</p></div><Button look="plain" aria-label={`${t('plan.removeExam')}: ${m.title}`} busy={removeExam.isPending && removeExam.variables === m.id} onClick={() => removeExam.mutate(m.id)}>{t('common.delete')}</Button></li>)}</ul></Section> : null}
          </div>
        </div>
      )}
      {open ? <BlockDialog key={open.id} block={open} onClose={() => setOpen(null)} /> : null}
      <ExamDialog open={exam} onClose={() => setExam(false)} today={p.today} />
      {hours ? <Hours onClose={() => setHours(false)} /> : null}
    </div>
  );
}
