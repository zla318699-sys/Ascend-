import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { PageProblem } from '@/app/problem';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Chip, EmptyState, ErrorState, LoadingBlock, Meter, Skeleton, useToast } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { thingFor } from '@/ui/things';
import { Tile } from '@/ui/tile';
import { AssignDialog, SubmissionsDialog } from './assign';
import { CodeDialog, newCode } from './code';
import { DueText, WorkList } from './work';
import { classWords } from './class-words';

type Room = Schemas['ClassDetail'];
type Work = Schemas['AssignmentOut'];

function Students({ room, report }: { room: Room; report: Schemas['ClassReport'] | undefined }) {
  const { t, number, percent, minutes, relativeDay } = useI18n();
  const c = useWords(classWords);
  if (room.students.length === 0) return <EmptyState level={3} className="px-0" drawing={<Sketch name="hub" show />} title={c('noStudents')} hint={c('noneHint')} />;
  if (!report) return <div role="status" className="grid gap-3 py-2 lg:pt-11"><span className="sr-only">{t('common.loading')}</span>{room.students.map((s) => <Skeleton key={s.id} className="h-28 lg:h-12" />)}</div>;
  const rows = [...report.students].sort((a, b) => (a.mastery ?? 2) - (b.mastery ?? 2));
  const cell = 'py-3 pe-4 align-middle max-lg:py-0 max-lg:pe-0';
  const label = (text: string) => <span className="text-muted lg:sr-only">{text}: </span>;
  return (
    <table className="w-full max-lg:block">
      <thead className="max-lg:sr-only"><tr className="text-small text-muted">{(['student', 'mastery', 'studied', 'weekMinutes', 'workCol', 'lastActive'] as const).map((k) => <th key={k} scope="col" className="border-b border-line-strong py-2 pe-4 text-start font-semibold">{c(`${k}`)}</th>)}</tr></thead>
      <tbody className="max-lg:block">
        {rows.map((s) => (
          <tr key={s.student.id} className="border-b border-line max-lg:flex max-lg:flex-wrap max-lg:gap-x-4 max-lg:gap-y-0.5 max-lg:py-3 max-lg:text-small">
            <th scope="row" className={`${cell} text-start max-lg:w-full max-lg:text-body`}><Link to={`/classes/${room.id}/students/${s.student.id}`} className="tap inline-flex items-center font-semibold no-underline hover:underline"><bdi>{s.student.name}</bdi></Link></th>
            <td className={cell}>{label(c('mastery'))}{s.mastery === null ? c('never') : <span className="inline-flex items-center gap-2"><Meter value={s.mastery} label={`${s.student.name}: ${percent(s.mastery)}`} tone={s.mastery < 0.5 ? 'error' : s.mastery < 0.8 ? 'accent' : 'primary'} className="w-20 max-lg:hidden" />{percent(s.mastery)}</span>}</td>
            <td className={cell}>{label(c('studied'))}{c('ofTotal', { done: number(s.studied), total: number(s.concepts) })}</td>
            <td className={cell}>{label(c('weekMinutes'))}{s.minutes_week > 0 ? minutes(s.minutes_week) : c('nothingWeek')}</td>
            <td className={cell}>{label(c('workCol'))}{c('ofTotal', { done: number(s.submitted), total: number(report.assignments) })}{s.missing > 0 ? <> <Chip tone="error">{c('missingCount', { count: s.missing })}</Chip></> : null}</td>
            <td className={`${cell} text-small text-muted`}>{label(c('lastActive'))}{s.last_active_at ? relativeDay(s.last_active_at) : c('never')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function WorkTable({ room, onOpen }: { room: Room; onOpen: (w: Work) => void }) {
  const { comma, t, number } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: keys.classes });
  const publish = useMutation({ mutationFn: (id: string) => api.post(`/assignments/${id}/publish`), onSuccess: refresh });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/assignments/${id}`), onSuccess: refresh });
  const handed = (w: Work) => c('handedIn', { count: c('ofTotal', { done: number(w.submitted), total: number(room.students.length) }) });
  return (
    <ul className="rule">
      {room.assignments.map((w) => (
        <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-semibold"><bdi>{w.title}</bdi>{w.status === 'draft' ? <Chip>{c('draft')}</Chip> : null}</p><p className="text-small text-muted">{c(`${w.kind}`)}{comma}<DueText at={w.due_at} /></p></div>
          {w.status === 'draft' ? <span className="flex"><Button look="plain" busy={publish.isPending && publish.variables === w.id} onClick={() => publish.mutate(w.id)}>{c('publish')}</Button><Button look="plain" busy={remove.isPending && remove.variables === w.id} aria-label={`${t('common.delete')}: ${w.title}`} onClick={() => remove.mutate(w.id)}>{t('common.delete')}</Button></span>
            : <Button look="plain" aria-label={`${handed(w)}: ${w.title}`} onClick={() => onOpen(w)}>{handed(w)}</Button>}
        </li>
      ))}
    </ul>
  );
}

function TeacherView({ room }: { room: Room }) {
  const { comma } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const toast = useToast();
  const [assigning, setAssigning] = useState(false);
  const [opened, setOpened] = useState<Work | null>(null);
  const report = useQuery({ queryKey: [...keys.classes, room.id, 'report'], queryFn: () => api.get<Schemas['ClassReport']>(`/classes/${room.id}/report`) });
  const code = useMutation({ mutationFn: () => newCode(`/classes/${room.id}/codes`) });
  const revoke = useMutation({ mutationFn: () => api.delete<void>(`/classes/${room.id}/codes`), onSuccess: () => { toast(c('revoked'), 'info'); code.reset(); } });
  const archive = useMutation({ mutationFn: () => api.patch(`/classes/${room.id}`, { archived: !room.archived_at }), onSuccess: () => client.invalidateQueries({ queryKey: keys.classes }) });
  const hardest = (report.data?.concepts ?? []).filter((c) => c.mastery < 0.8).slice(0, 5);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={room.subject ? thingFor(room.subject) : 'bench'} title={<bdi>{room.name}</bdi>} hint={<>{room.subject ? <><bdi>{room.subject}</bdi>{comma}</> : null}{c('students', { count: room.students.length })}</>} action={<Button onClick={() => setAssigning(true)}>{c('assign')}</Button>} more={<><Button look="quiet" onClick={() => code.mutate()}>{c('makeCode')}</Button><Button look="plain" busy={archive.isPending} onClick={() => archive.mutate()}>{c(room.archived_at ? 'restore' : 'archive')}</Button></>} />
      <div className="bento items-start @5xl/page:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 content-start gap-(--gap)">
          <Tile className="p-5 @3xl/page:p-6"><Section title={c('report')} hint={c('reportHint')}>{report.isError ? <ErrorState error={report.error} onRetry={() => void report.refetch()} /> : <Students room={room} report={report.data} />}</Section></Tile>
          <Tile className="p-5 @3xl/page:p-6"><Section title={c('work')}>{room.assignments.length > 0 ? <WorkTable room={room} onOpen={setOpened} /> : <p className="text-muted">{c('noWork')}</p>}</Section></Tile>
        </div>
        <section className="tile ink-room grid content-start gap-4 p-5 @3xl/page:p-6">
          <h2 className="text-heading">{c('hardest')}</h2>
          {hardest.length > 0 ? <ul className="grid gap-3">{hardest.map((c) => <HardRow key={c.concept_id} row={c} />)}</ul> : <p className="text-small text-muted">{c('hardestNone')}</p>}
        </section>
      </div>
      {assigning ? <AssignDialog room={room} onClose={() => setAssigning(false)} /> : null}
      {opened ? <SubmissionsDialog work={opened} onClose={() => setOpened(null)} /> : null}
      {code.isPending || code.data || code.isError ? <CodeDialog code={code.data} error={code.error} onClose={() => code.reset()} onRevoke={() => revoke.mutate()} revoking={revoke.isPending} /> : null}
    </div>
  );
}

function HardRow({ row }: { row: Schemas['ConceptRow'] }) {
  const { comma, percent } = useI18n();
  const c = useWords(classWords);
  return <li className="grid gap-1.5"><div className="flex justify-between gap-3"><bdi>{row.title}</bdi><span className="shrink-0 text-small text-muted">{percent(row.mastery)}{comma}{c('students', { count: row.students })}</span></div><Meter value={row.mastery} label={`${row.title}: ${percent(row.mastery)}`} tone={row.mastery < 0.5 ? 'error' : 'accent'} /></li>;
}

export function ClassPage() {
  const { classId = '' } = useParams();
  const { comma } = useI18n();
  const c = useWords(classWords);
  const { permissions } = useAccount();
  const room = useQuery({ queryKey: [...keys.classes, classId], queryFn: () => api.get<Room>(`/classes/${classId}`) });
  if (room.isPending) return <LoadingBlock lines={5} />;
  if (room.isError) return <PageProblem error={room.error} onRetry={() => void room.refetch()} />;
  if (permissions.includes('classes.manage') && (room.data.mine || permissions.includes('members.manage'))) return <TeacherView room={room.data} />;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={room.data.subject ? thingFor(room.data.subject) : 'bench'} title={<bdi>{room.data.name}</bdi>} hint={<>{room.data.subject ? <><bdi>{room.data.subject}</bdi>{comma}</> : null}{c('teacher', { name: room.data.teacher })}</>} />
      <Tile className="p-5 @3xl/page:p-6"><Section title={c('work')}>{room.data.assignments.length > 0 ? <WorkList items={room.data.assignments} /> : <p className="text-muted">{c('noWork')}</p>}</Section></Tile>
    </div>
  );
}
