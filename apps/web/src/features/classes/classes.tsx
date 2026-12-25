import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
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
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { LinkTile, Tile } from '@/ui/tile';
import { JoinDialog, Spaces } from './join';
import { WorkList } from './work';
import { classWords } from './class-words';
import { placeWords } from './class-words';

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

/** How a class begins, for the side that is looking. No example class: a made-up one would look like a real one. */
function Steps({ teach }: { teach: boolean }) {
  const { number } = useI18n();
  const c = useWords(classWords);
  const steps = teach ? (['teach1', 'teach2', 'teach3'] as const) : (['learn1', 'learn2', 'learn3'] as const);
  return (
    <section className="grid gap-3">
      <h2 className="px-1 text-heading">{c('none')}</h2>
      <ol className="bento @2xl/page:grid-cols-3">
        {steps.map((s, i) => <li key={s} className="tile ink-room grid content-start gap-2 p-5"><span aria-hidden className="leaf-bud grid size-9 place-items-center bg-primary font-semibold text-on-primary"><span className="-rotate-45">{number(i + 1)}</span></span><p>{c(`${s}`)}</p></li>)}
      </ol>
    </section>
  );
}

export function Classes() {
  const { comma } = useI18n();
  const p = useWords(placeWords);
  const c = useWords(classWords);
  const me = useAccount();
  const teach = me.permissions.includes('classes.manage');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  // An invitation is a link with its code after the #, which no server ever sees. The code is shown, and joining stays the learner's own step.
  const invited = /^#join=([A-Za-z0-9-]{4,20})$/.exec(useLocation().hash)?.[1] ?? '';
  const navigate = useNavigate();
  const rooms = useQuery({ queryKey: keys.classes, queryFn: () => api.get<Room[]>('/classes') });
  const work = useQuery({ queryKey: [...keys.classes, 'work'], queryFn: () => api.get<Schemas['AssignmentOut'][]>('/assignments') });
  const join = <Button look={teach ? 'quiet' : 'primary'} onClick={() => setJoining(true)}>{c('join')}</Button>;
  const open = (work.data ?? []).filter((w) => !w.mine);
  const done = (work.data ?? []).filter((w) => w.mine);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="bench" title={c('title')} hint={c(teach ? 'headTeach' : 'headLearn')} action={teach ? <Button onClick={() => setCreating(true)}>{c('create')}</Button> : join} more={teach ? join : null} />
      {open.length > 0 ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('work')}><WorkList items={open} showClass /></Section></Tile> : null}
      {rooms.isPending ? <LoadingBlock /> : rooms.isError ? <ErrorState error={rooms.error} onRetry={() => void rooms.refetch()} /> : rooms.data.length === 0 ? <Steps teach={teach} /> : (
        <ul className="bento @2xl/page:grid-cols-2 @5xl/page:grid-cols-3">
          {rooms.data.map((r) => (
            <li key={r.id}>
              <LinkTile to={`/classes/${r.id}`} className="grid min-h-40 grid-cols-[1fr_auto] items-end gap-x-3 ps-5">
                <span className="grid gap-1 self-center py-5"><span className="flex flex-wrap items-center gap-2 font-title text-heading"><bdi>{r.name}</bdi>{r.archived_at ? <Chip>{c('archived')}</Chip> : null}</span>
                <span className="text-small text-muted">{r.subject ? <><bdi>{r.subject}</bdi>{comma}</> : null}{teach ? c('students', { count: r.students }) : c('teacher', { name: r.teacher })}</span></span>
                <Thing name={r.subject ? thingFor(r.subject) : 'bench'} sizes="8rem" className="w-30 pe-2 pb-2" />
              </LinkTile>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 ? <Tile className="p-5 @3xl/page:p-6"><Section title={c('done')}><WorkList items={done} showClass /></Section></Tile> : null}
      {me.memberships.length > 1 ? <Tile className="p-5 @3xl/page:p-6"><Section title={p('switchSpace')} hint={p('spacesHint')}><Spaces /></Section></Tile> : null}
      <CreateClass open={creating} onClose={() => setCreating(false)} />
      <JoinDialog key={invited} first={invited} open={joining || invited !== ''} onClose={() => { setJoining(false); if (invited) void navigate('/classes', { replace: true }); }} />
    </div>
  );
}
