import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useStartLesson, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/practice/links';
import { Journey, WeekFlower } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { ErrorState, Held, LoadingBlock, Notice, Skeleton, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Swap } from '@/ui/motion';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { BlockDialog } from './block-dialog';
import { blockTitle, loadOf, noon, type Block, type Day, type Place } from './blocks';
import { FocusTimer } from './focus-timer';
import { Hours } from './hours';
import { planWords } from './plan-words';
import { offerQuery, Recovery } from './recovery';
import { Agenda, Calendar } from './week';

type Plan = Schemas['PlanOut'];

function useRefreshPlan() {
  const client = useQueryClient();
  return () => { void client.invalidateQueries({ queryKey: keys.plan }); void client.invalidateQueries({ queryKey: keys.home }); };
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

export function PlanPage() {
  const i18n = useI18n();
  const { t, date, minutes, relativeDay, number, comma } = i18n;
  const say = useWords(planWords);
  const toast = useToast();
  const refresh = useRefreshPlan();
  const start = useStartLesson();
  const wide = useWide();
  const panel = useId();
  const [params, setParams] = useSearchParams();
  const plan = useQuery({ queryKey: keys.plan, queryFn: () => api.get<Plan>('/plan') });
  const offer = useQuery(offerQuery);
  const rebuild = useMutation({ mutationFn: () => api.post<Plan>('/plan/rebuild'), onSuccess: () => { toast(t('plan.rebuilt')); refresh(); } });
  const removeExam = useMutation({ mutationFn: (id: string) => api.delete<void>(`/milestones/${id}`), onSuccess: refresh });
  const [chosen, setChosen] = useState<string | null>(null);
  // On a phone the days open where they stand. Until someone presses one, today is the one that is open.
  const [unfolded, setUnfolded] = useState<string[] | null>(null);
  const [open, setOpen] = useState<{ block: Block; place?: Place } | null>(null);
  const [hours, setHours] = useState(false);
  // Home and the exams page lead straight to the form. Closing it leaves a clean address.
  const exam = params.get('add') === 'exam';
  const setExam = (on: boolean) => setParams(on ? { add: 'exam' } : {}, { replace: true });
  const next = plan.data?.milestones[0];
  // The name of the page is there at once, with the room that its line and its buttons will take.
  const head = (more: ReactNode) => <PageHead thing="sundial" title={t('plan.title')} hint={plan.isError ? undefined : <Held known={plan.data !== undefined} lines={[1, 1]}>{next ? t('plan.daysLeft', { title: next.title, when: relativeDay(noon(next.day)) }) : say('noExam')}</Held>} more={more} />;
  if (plan.isPending || (offer.isPending && (plan.data?.behind.length ?? 0) > 0)) return <div className="grid grid-cols-1 gap-(--gap)">{head(<Skeleton className="h-11 w-60 max-w-full" />)}<LoadingBlock lines={5} /></div>;
  if (plan.isError) return <div className="grid grid-cols-1 gap-(--gap)">{head(null)}<ErrorState error={plan.error} onRetry={() => void plan.refetch()} /></div>;
  const p = plan.data;
  const day = p.days.find((d) => d.day === chosen) ?? p.days[0]!;
  const empty = p.days.every((d) => d.blocks.length === 0);
  const shown = unfolded ?? [p.today];
  const action = (b: Block, now: boolean) => (
    <span className={cx('flex items-center', now && 'flex-wrap')}>
      {!now || b.day !== p.today ? null : b.kind === 'learn' && b.lesson_id ? <Button busy={start.isPending && start.variables.lessonId === b.lesson_id} onClick={() => start.mutate({ lessonId: b.lesson_id! })}>{t('plan.openBlock')}</Button>
        : <LinkButton to={b.kind === 'review' ? '/review' : practiceLink(b.subject_id)}>{t('plan.openBlock')}</LinkButton>}
      <IconButton label={`${t('common.edit')}: ${blockTitle(b, i18n)}`} onClick={() => setOpen({ block: b })}><Ellipsis size={20} aria-hidden /></IconButton>
    </span>
  );
  const first = <div className="grid justify-items-start gap-3"><p className="measure text-muted">{t('plan.firstHint')}</p><Button size="large" busy={rebuild.isPending} onClick={() => rebuild.mutate()}>{t('plan.first')}</Button></div>;
  const inside = (d: Day) => {
    const load = loadOf(d, p.behind);
    // What was missed waits in the offer above, and not here as if its time were still to come.
    const ahead = d.blocks.filter((b) => !p.behind.some((x) => x.id === b.id));
    const gone = d.blocks.length - ahead.length;
    return (
      <div className="grid gap-4">
        {gone > 0 ? <p className="text-small text-muted">{say('gone', { count: gone })}</p> : null}
        {load.outside > 0 ? <p className="text-small text-warning-text">{say('outside', { time: minutes(load.outside) })}</p> : null}
        {ahead.length > 0 ? <Journey blocks={ahead} action={action} most={20} /> : empty ? first : gone > 0 ? null : <p className="text-muted">{say(load.free === 0 && d.day !== p.today ? 'offDay' : 'emptyDay')}</p>}
      </div>
    );
  };
  const load = loadOf(day, p.behind);
  const sums = [load.free > 0 ? say('free', { time: minutes(load.free) }) : '', load.planned > 0 ? say('planned', { time: minutes(load.planned) }) : say('nothing'), load.left > 0 ? say('left', { time: minutes(load.left) }) : '', load.done > 0 ? say('done', { time: minutes(load.done) }) : ''].filter(Boolean).join(comma);
  const week = { days: p.days, behind: p.behind, exams: p.milestones, today: p.today };
  const again = empty || p.behind.length > 0 ? null : <Button look="plain" className="w-fit" busy={rebuild.isPending} onClick={() => rebuild.mutate()}>{t('plan.rebuild')}</Button>;
  const late = p.unscheduled.length > 0 ? (
    <section className="grid gap-2 rounded-tile bg-warning-soft px-5 py-5 text-warning-text @3xl/page:px-6">
      <h2 className="font-title text-lead">{t('plan.overload')}</h2><p className="text-small">{t('plan.overloadHint')}</p>
      <ul className="grid gap-1 text-small">{p.unscheduled.slice(0, 5).map((u, i) => <li key={i}><bdi>{u.title || t(`plan.kind.${u.kind}`)}</bdi>{comma}{minutes(u.minutes)}{u.reason === 'no_time_before_due' ? '' : `${comma}${t(u.reason === 'no_free_time' ? 'plan.noTime' : 'plan.dayFull')}`}</li>)}{p.unscheduled.length > 5 ? <li>+{number(p.unscheduled.length - 5)}</li> : null}</ul>
      <Button look="plain" className="-ms-2 w-fit text-current" onClick={() => setHours(true)}>{t('plan.setHours')}</Button>
    </section>
  ) : null;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      {head(<><Button look="quiet" onClick={() => setExam(true)}>{t('plan.exam')}</Button><Button look="quiet" onClick={() => setHours(true)}>{t('plan.hours')}</Button></>)}
      {p.is_default_hours ? <Notice tone="info" action={<Button look="plain" onClick={() => setHours(true)}>{t('plan.setHours')}</Button>}>{t('plan.defaultHours')}</Notice> : null}
      {p.behind.length > 0 ? <Recovery behind={p.behind} today={p.today} refresh={refresh} onHours={() => setHours(true)} onOther={(block, place) => setOpen({ block, place })} /> : null}
      {wide ? <Tile className="p-2.5"><Calendar {...week} chosen={day.day} panel={panel} onChoose={setChosen} /></Tile> : null}
      <div className="bento items-start @4xl/page:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-1 content-start gap-(--gap)">
          {wide ? (
            <Tile id={panel} role="tabpanel" aria-labelledby={`${panel}-${day.day}`} className="grid gap-4 p-5 @3xl/page:p-7">
              <Section title={date(noon(day.day))} hint={sums}><Swap id={day.day}>{inside(day)}</Swap></Section>
              {again}
            </Tile>
          ) : <><Agenda {...week} open={shown} onToggle={(d) => setUnfolded(shown.includes(d) ? shown.filter((x) => x !== d) : [...shown, d])}>{inside}</Agenda>{again}</>}
          {late}
        </div>
        <div className="grid grid-cols-1 content-start gap-(--gap)">
          <FocusTimer />
          <Tile className="grid grid-cols-1 gap-1 p-5"><TileHead title={t('plan.week')} /><p className="text-small text-muted">{t(p.week.done_minutes > 0 ? 'plan.weekDone' : 'plan.weekNone', { done: minutes(p.week.done_minutes), goal: minutes(p.week.goal_minutes) })}</p><WeekFlower days={p.week.days} today={p.today} goal={p.week.goal_minutes} className="mx-auto w-56 max-w-full" /></Tile>
          {p.milestones.length > 0 ? <Tile className="p-5"><Section title={t('plan.upcoming')} action={<LinkButton look="plain" to="/exams">{say('ready')}</LinkButton>}><ul className="rule">{p.milestones.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 tiny:flex-wrap"><div className="min-w-0"><bdi className="font-semibold">{m.title}</bdi><p className="text-small text-muted"><bdi>{m.subject}</bdi>{comma}{relativeDay(noon(m.day))}</p></div><Button look="plain" aria-label={`${t('plan.removeExam')}: ${m.title}`} busy={removeExam.isPending && removeExam.variables === m.id} onClick={() => removeExam.mutate(m.id)}>{t('common.delete')}</Button></li>)}</ul></Section></Tile> : null}
        </div>
      </div>
      {open ? <BlockDialog key={open.block.id} {...open} days={p.days} refresh={refresh} onClose={() => setOpen(null)} /> : null}
      <ExamDialog key={params.get('subject') ?? ''} open={exam} first={params.get('subject') ?? ''} onClose={() => setExam(false)} today={p.today} />
      {hours ? <Hours onClose={() => setHours(false)} /> : null}
    </div>
  );
}
