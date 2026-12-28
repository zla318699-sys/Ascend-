import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Chip, ErrorState, LoadingBlock } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { Tile } from '@/ui/tile';
import { classWords } from './class-words';
import { JoinForm, Spaces } from './join';
import { NextWork, WorkList, type Work } from './work';

type Room = Schemas['ClassOut'];

function CreateClass({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useWords(classWords);
  const client = useQueryClient();
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const create = useMutation({ mutationFn: () => api.post<Room>('/classes', { name: name.trim(), subject_id: subject || null }), onSuccess: (room) => { void client.invalidateQueries({ queryKey: keys.classes }); void navigate(`/classes/${room.id}`); } });
  return (
    <Dialog open={open} onClose={onClose} title={c('create')}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (name.trim()) create.mutate(); }}>
        {create.isError ? <ErrorState error={create.error} /> : null}
        <TextField label={c('name')} dir="auto" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <SelectField label={c('subject')} hint={c('subjectHint')} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{c('subjectNone')}</option>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
        <Button type="submit" className="w-fit" busy={create.isPending} disabled={!name.trim()}>{c('create')}</Button>
      </form>
    </Dialog>
  );
}

/** How a class begins for a teacher. No example class: a made-up one would look like a real one. */
function Steps() {
  const { number } = useI18n();
  const c = useWords(classWords);
  return (
    <Tile className="grid gap-4 p-5 @3xl/page:p-6">
      <h2 className="text-heading">{c('none')}</h2>
      <ol className="grid gap-3">
        {(['teach1', 'teach2', 'teach3'] as const).map((s, i) => <li key={s} className="flex items-center gap-3"><span aria-hidden className="leaf-bud grid size-9 shrink-0 place-items-center bg-primary font-semibold text-on-primary"><span className="-rotate-45">{number(i + 1)}</span></span><p>{c(s)}</p></li>)}
      </ol>
    </Tile>
  );
}

/** One class in a line: whose it is, what is next in it, and what waits for whoever runs it. */
function RoomRow({ room: r, teach }: { room: Room; teach: boolean }) {
  const { comma, relativeDay, dir } = useI18n();
  const c = useWords(classWords);
  const On = dir === 'rtl' ? ChevronLeft : ChevronRight;
  return (
    <li>
      <Link to={`/classes/${r.id}`} className="grid min-h-18 grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 no-underline transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:px-5">
        <Thing name={r.subject ? thingFor(r.subject) : 'bench'} sizes="3.5rem" className="w-13" />
        <span className="grid min-w-0 gap-0.5">
          <span className="flex flex-wrap items-center gap-2"><strong className="font-semibold"><bdi>{r.name}</bdi></strong>{r.archived_at ? <Chip>{c('archived')}</Chip> : null}{r.to_grade > 0 ? <Chip tone="due">{c('toGrade', { count: r.to_grade })}</Chip> : null}{r.drafts > 0 ? <Chip>{c('drafts', { count: r.drafts })}</Chip> : null}</span>
          <span className="text-small text-muted">{r.subject ? <><bdi>{r.subject}</bdi>{comma}</> : null}{teach ? c('students', { count: r.students }) : c('teacher', { name: r.teacher })}</span>
          <span className="text-small text-muted">{r.next_title ? <>{c('next')}: <bdi>{r.next_title}</bdi>{r.next_due_at ? `${comma}${relativeDay(r.next_due_at)}` : null}</> : r.last_active_at ? c('last', { when: relativeDay(r.last_active_at) }) : c('still')}</span>
        </span>
        <On size={18} aria-hidden className="text-icon-muted" />
      </Link>
    </li>
  );
}

/**
 * What a learner has to hand in next, their classes, and the spaces they can go to. A teacher sees what waits in each
 * class. Whoever has no class yet is given the one thing that starts it: a learner types a code, a teacher makes a class.
 */
export function Classes() {
  const c = useWords(classWords);
  const me = useAccount();
  const teach = me.permissions.includes('classes.manage');
  const [creating, setCreating] = useState(false);
  // An invitation is a link with its code after the #, which no server ever sees. The code is shown, and joining stays the learner's own step.
  const invited = /^#join=([A-Za-z0-9-]{4,20})$/.exec(useLocation().hash)?.[1] ?? '';
  const rooms = useQuery({ queryKey: keys.classes, queryFn: () => api.get<Room[]>('/classes') });
  const work = useQuery({ queryKey: [...keys.classes, 'work'], queryFn: () => api.get<Work[]>('/assignments') });
  const [next, ...later] = (work.data ?? []).filter((w) => !w.mine);
  const done = (work.data ?? []).filter((w) => w.mine);
  const none = rooms.data?.length === 0;
  // Work stands over the classes, and one's spaces under both. They come together, so that nothing is pushed down.
  const waiting = rooms.isPending || work.isPending;
  const first = invited !== '' || (none && !teach);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="bench" title={c('title')} hint={c(teach ? 'headTeach' : 'headLearn')} action={teach ? <Button onClick={() => setCreating(true)}>{c('create')}</Button> : undefined} />
      <div className="grid grid-cols-1 items-start gap-(--gap) @4xl/page:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 grid-cols-1 gap-(--gap)">
          {invited || (first && !waiting) ? (
            <Tile className="grid items-center gap-5 p-5 @2xl/page:grid-cols-[minmax(0,1fr)_10rem] @3xl/page:p-6">
              <div className="grid gap-3"><h2 className="text-heading">{c('haveCode')}</h2><p className="measure text-muted">{c('waitJoin')}</p><JoinForm key={invited} first={invited} lead /></div>
              <Sketch name="hub" show className="mx-auto w-40 @max-2xl/page:hidden" />
            </Tile>
          ) : null}
          {next && !waiting ? <NextWork work={next} showClass /> : null}
          {waiting ? <LoadingBlock /> : rooms.isError ? <ErrorState error={rooms.error} onRetry={() => void rooms.refetch()} /> : none ? (teach ? <Steps /> : null) : (
            <Tile className="overflow-clip"><h2 className="sr-only">{c('mine')}</h2><ul className="rule">{rooms.data.map((r) => <RoomRow key={r.id} room={r} teach={teach} />)}</ul></Tile>
          )}
          {later.length > 0 && !waiting ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('after')}><WorkList items={later} showClass /></Section></Tile> : null}
          {done.length > 0 && !waiting ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('done')}><WorkList items={done} showClass /></Section></Tile> : null}
        </div>
        {waiting ? null : <Spaces join={!first} />}
      </div>
      <CreateClass open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
