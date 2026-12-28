import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { api, url } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { PageProblem } from '@/app/problem';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Chip, EmptyState, ErrorState, LoadingBlock, Meter, useToast } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { thingFor } from '@/ui/things';
import { Tile } from '@/ui/tile';
import { AssignDialog, PreviewDialog, SubmissionsDialog, type Begin } from './assign';
import { classWords } from './class-words';
import { CodeDialog, newCode } from './code';
import { Students } from './students';
import { DueText, NextWork, WorkList, type Work } from './work';

type Room = Schemas['ClassDetail'];
type Report = Schemas['ClassReport'];

function WorkTable({ room, onOpen, onSee }: { room: Room; onOpen: (w: Work) => void; onSee: (w: Work) => void }) {
  const { comma, number } = useI18n();
  const c = useWords(classWords);
  const handed = (w: Work) => c('handedIn', { count: c('ofTotal', { done: number(w.submitted), total: number(room.students.length) }) });
  // What is not finished stands above what is out.
  const items = [...room.assignments].sort((a, b) => Number(b.status === 'draft') - Number(a.status === 'draft'));
  return (
    <ul className="rule">
      {items.map((w) => (
        <li key={w.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
          <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-semibold"><bdi>{w.title}</bdi>{w.status === 'draft' ? <Chip tone="due">{c('draft')}</Chip> : null}</p><p className="text-small text-muted">{c(w.kind)}{comma}<DueText at={w.due_at} /></p></div>
          <span className="-me-3 flex flex-wrap">
            {w.status === 'draft' ? <Button look="plain" aria-label={`${c('seeDraft')}: ${w.title}`} onClick={() => onSee(w)}>{c('seeDraft')}</Button> : <>
              <Button look="plain" aria-label={`${handed(w)}: ${w.title}`} onClick={() => onOpen(w)}>{handed(w)}</Button>
              <Button look="plain" aria-label={`${c('edit')}: ${w.title}`} onClick={() => onSee(w)}>{c('edit')}</Button>
            </>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Whether anybody can still come in, for how long, and the way to change that. */
function Invite({ room, onCode, busy }: { room: Room; onCode: () => void; busy: boolean }) {
  const { date } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const toast = useToast();
  const revoke = useMutation({ mutationFn: () => api.delete<void>(`/classes/${room.id}/codes`), onSuccess: () => { toast(c('revoked'), 'info'); void client.invalidateQueries({ queryKey: keys.classes }); } });
  return (
    <section aria-labelledby="invite" className="tile ink-room grid content-start gap-3 p-5">
      <h2 id="invite" className="text-heading">{c('invite')}</h2>
      <p className="text-small text-muted">{room.invite ? `${c('inviteOn', { when: date(room.invite.until, { day: 'numeric', month: 'long' }) })} ${c('inviteLeft', { count: room.invite.left })}` : c('inviteOff')}</p>
      {revoke.isError ? <ErrorState error={revoke.error} /> : null}
      <div className="flex flex-wrap gap-2"><Button look="quiet" busy={busy} onClick={onCode}>{c('makeCode')}</Button>{room.invite ? <Button look="plain" busy={revoke.isPending} onClick={() => revoke.mutate()}>{c('revoke')}</Button> : null}</div>
      <p className="text-small text-muted">{c('inviteOnce')}</p>
    </section>
  );
}

/** What the class finds hard, each with the lesson that teaches it. What only one or two answered is named apart, without a number: it says what they know, not what the class knows. */
function Hardest({ report, onAssign }: { report: Report | undefined; onAssign: (from: Begin) => void }) {
  const { percent } = useI18n();
  const c = useWords(classWords);
  const rows = report?.concepts ?? [];
  const hard = rows.filter((x) => x.mastery !== null && x.mastery < 0.8).slice(0, 5);
  const thin = rows.filter((x) => x.mastery === null).slice(0, 5);
  return (
    <section className="tile ink-room grid content-start gap-3 p-5">
      <h2 className="text-heading">{c('hardest')}</h2>
      {rows.length === 0 ? <p className="text-small text-muted">{c('hardestNone')}</p> : null}
      {report?.mastery == null ? (rows.length > 0 && hard.length === 0 ? <p className="text-small text-muted">{c('early')}</p> : null) : <p className="text-small text-muted">{c('average', { value: percent(report.mastery) })} {c('ofLearners', { count: report.measured })}</p>}
      {hard.length > 0 ? (
        <ul className="rule">
          {hard.map((x) => (
            <li key={x.concept_id} className="grid gap-1.5 py-3">
              <div className="flex items-baseline justify-between gap-3"><bdi className="font-semibold">{x.title}</bdi><span className="shrink-0 text-small">{percent(x.mastery!)}</span></div>
              <Meter value={x.mastery!} label={`${x.title}: ${percent(x.mastery!)}`} tone="accent" />
              <div className="flex flex-wrap items-center justify-between gap-x-3"><span className="text-small text-muted">{c('ofLearners', { count: x.students })}</span>
                {x.lesson_id ? <Button look="plain" className="-me-3 text-small" aria-label={`${c('assignOn')}: ${x.title}`} onClick={() => onAssign({ lesson: x.lesson_id! })}>{c('assignOn')}</Button> : null}</div>
            </li>
          ))}
        </ul>
      ) : null}
      {thin.length > 0 ? <div className="grid gap-1.5"><h3 className="text-small font-semibold">{c('waiting3')}</h3><ul className="grid gap-1 text-small">{thin.map((x) => <li key={x.concept_id} className="flex flex-wrap justify-between gap-x-3"><bdi>{x.title}</bdi><span className="text-muted">{c('answeredBy', { count: x.students })}</span></li>)}</ul></div> : null}
    </section>
  );
}

function TeacherView({ room }: { room: Room }) {
  const { comma } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const [assigning, setAssigning] = useState<Begin | null>(null);
  const [seen, setSeen] = useState<Work | null>(null);
  const [opened, setOpened] = useState<Work | null>(null);
  const report = useQuery({ queryKey: [...keys.classes, room.id, 'report'], queryFn: () => api.get<Report>(`/classes/${room.id}/report`) });
  const code = useMutation({ mutationFn: () => newCode(`/classes/${room.id}/codes`), onSuccess: () => client.invalidateQueries({ queryKey: [...keys.classes, room.id], exact: true }) });
  const archive = useMutation({ mutationFn: () => api.patch(`/classes/${room.id}`, { archived: !room.archived_at }), onSuccess: () => client.invalidateQueries({ queryKey: keys.classes }) });
  const nobody = room.students.length === 0;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={room.subject ? thingFor(room.subject) : 'bench'} title={<bdi>{room.name}</bdi>} hint={<>{room.subject ? <><bdi>{room.subject}</bdi>{comma}</> : null}{c('students', { count: room.students.length })}{room.archived_at ? <> <Chip>{c('archived')}</Chip></> : null}</>}
        action={<Button onClick={() => setAssigning({})}>{c('assign')}</Button>} />
      <div className="grid grid-cols-1 items-start gap-(--gap) @5xl/page:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 grid-cols-1 content-start gap-(--gap)">
          <Tile className="p-5 @3xl/page:p-6">
            <Section title={c('learners')} {...(nobody ? {} : { action: <a href={url(`/classes/${room.id}/report.csv`)} download title={c('takeHint')} className="plain tap inline-flex items-center gap-2 rounded-control px-3 text-small font-semibold text-primary-text no-underline hover:bg-primary-soft"><Download size={18} aria-hidden />{c('take')}</a> })}>
              {nobody ? <EmptyState level={3} className="px-0" drawing={<Sketch name="hub" show />} title={c('noStudents')} hint={c('noneHint')} action={<Button busy={code.isPending} onClick={() => code.mutate()}>{c('makeCode')}</Button>} />
                : report.isError ? <ErrorState error={report.error} onRetry={() => void report.refetch()} /> : report.data ? <><Students report={report.data} /><p className="pt-3 text-small text-muted">{c('reportHint')}</p></> : <LoadingBlock lines={4} />}
            </Section>
          </Tile>
          <Tile className="p-5 @3xl/page:p-6"><Section title={c('work')} hint={room.to_grade > 0 ? `${c('toGrade', { count: room.to_grade })}.` : undefined}>{room.assignments.length > 0 ? <WorkTable room={room} onOpen={setOpened} onSee={setSeen} /> : <p className="text-muted">{c('noWork')}</p>}</Section></Tile>
        </div>
        <div className="grid grid-cols-1 gap-(--gap)">
          <Hardest report={report.data} onAssign={setAssigning} />
          {nobody ? null : <Invite room={room} busy={code.isPending} onCode={() => code.mutate()} />}
          <section className="tile ink-room flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-4"><p className="min-w-0 flex-[1_1_9rem] text-small text-muted">{c('archiveHint')}</p><Button look="quiet" className="text-small" busy={archive.isPending} onClick={() => archive.mutate()}>{c(room.archived_at ? 'restore' : 'archive')}</Button></section>
        </div>
      </div>
      {assigning ? <AssignDialog room={room} begin={assigning} onClose={() => setAssigning(null)} onSee={(w) => { setAssigning(null); setSeen(w); }} /> : null}
      {seen ? <PreviewDialog key={seen.id} room={room} work={seen} onClose={() => setSeen(null)} /> : null}
      {opened ? <SubmissionsDialog work={opened} onClose={() => setOpened(null)} /> : null}
      {code.data || code.isError ? <CodeDialog code={code.data} error={code.error} onClose={() => code.reset()} /> : null}
    </div>
  );
}

function LearnerView({ room }: { room: Room }) {
  const { comma } = useI18n();
  const c = useWords(classWords);
  const byDue = [...room.assignments].sort((a, b) => (a.due_at ?? '9').localeCompare(b.due_at ?? '9'));
  const [next, ...later] = byDue.filter((w) => !w.mine);
  const done = byDue.filter((w) => w.mine);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={room.subject ? thingFor(room.subject) : 'bench'} title={<bdi>{room.name}</bdi>} hint={<>{room.subject ? <><bdi>{room.subject}</bdi>{comma}</> : null}{c('teacher', { name: room.teacher })}</>} />
      {next ? <NextWork work={next} /> : null}
      {later.length > 0 ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('after')}><WorkList items={later} /></Section></Tile> : null}
      {done.length > 0 ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('done')}><WorkList items={done} /></Section></Tile> : null}
      {byDue.length === 0 ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('work')}><p className="text-muted">{c('noWork')}</p></Section></Tile> : null}
    </div>
  );
}

export function ClassPage() {
  const { classId = '' } = useParams();
  const { permissions } = useAccount();
  const room = useQuery({ queryKey: [...keys.classes, classId], queryFn: () => api.get<Room>(`/classes/${classId}`) });
  if (room.isPending) return <LoadingBlock lines={5} />;
  if (room.isError) return <PageProblem error={room.error} onRetry={() => void room.refetch()} />;
  const runs = permissions.includes('classes.manage') && (room.data.mine || permissions.includes('members.manage'));
  return runs ? <TeacherView room={room.data} /> : <LearnerView room={room.data} />;
}
