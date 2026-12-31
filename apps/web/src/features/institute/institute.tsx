import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import Missing from '@/app/missing';
import { CodeDialog, newCode } from '@/features/classes/code';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Confirm } from '@/ui/dialog';
import { Chip, ErrorState, Held, LoadingBlock, useToast } from '@/ui/feedback';
import { InlineSelect } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { placeWords } from '@/features/classes/class-words';

type Member = Schemas['MemberOut'];
type Action = keyof typeof placeWords.ar.action;
/** What the server calls it, in the words of the trail. Something newer than these words is still a change. */
const actionOf = (code: string): Action => { const key = code.replaceAll('.', '_'); return key in placeWords.ar.action ? (key as Action) : 'unknown'; };

const own = words({
  students: { one: 'طالب واحد', two: 'طالبين', few: '{count} طلاب', many: '{count} طالب', other: '{count} طالب' }, teachers: { one: 'مدرّس واحد', two: 'مدرّسين اتنين', few: '{count} مدرّسين', many: '{count} مدرّس', other: '{count} مدرّس' },
  classes: { one: 'فصل واحد', two: 'فصلين', few: '{count} فصول', many: '{count} فصل', other: '{count} فصل' }, active: 'ذاكر منهم الأسبوع ده: {count}',
}, {
  students: { one: 'One student', other: '{count} students' }, teachers: { one: 'one teacher', other: '{count} teachers' }, classes: { one: 'one class', other: '{count} classes' }, active: 'Studied this week: {count}',
});

/** The size of the place, said in one line. Four small numbers do not need four boxes. */
function Size() {
  const { comma, number } = useI18n();
  const say = useWords(own);
  const facts = useQuery({ queryKey: ['institute'], queryFn: () => api.get<Schemas['InstituteOut']>('/institute') });
  if (facts.isError) return <ErrorState error={facts.error} onRetry={() => void facts.refetch()} />;
  const f = facts.data;
  return <Held known={Boolean(f)} lines={[2, 1]}>{f ? `${[say('students', { count: f.students }), say('teachers', { count: f.teachers }), say('classes', { count: f.classes })].join(comma)}. ${say('active', { count: number(f.active_week) })}` : null}</Held>;
}

function Members({ teach }: { teach: boolean }) {
  const p = useWords(placeWords);
  const me = useAccount();
  const client = useQueryClient();
  const toast = useToast();
  const [leaving, setLeaving] = useState<Member | null>(null);
  const members = useQuery({ queryKey: ['institute', 'members'], queryFn: () => api.get<Member[]>('/institute/members') });
  const refresh = () => client.invalidateQueries({ queryKey: ['institute'] });
  const role = useMutation({ mutationFn: (x: { id: string; role: string }) => api.patch(`/institute/members/${x.id}`, { role: x.role }), onSuccess: () => { toast(p('roleSaved')); void refresh(); } });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/institute/members/${id}`), onSuccess: () => { setLeaving(null); void refresh(); } });
  if (members.isPending) return <LoadingBlock lines={4} />;
  if (members.isError) return <ErrorState error={members.error} onRetry={() => void members.refetch()} />;
  return (
    <>
      {role.isError ? <ErrorState error={role.error} /> : null}
      <ul className="rule">
        {members.data.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <div className="min-w-0"><p className="font-semibold"><bdi>{m.name}</bdi></p>{m.email ? <p className="text-small text-muted wrap-anywhere"><bdi>{m.email}</bdi></p> : null}</div>
            {m.role === 'owner' || m.user_id === me.user.id || teach ? <span className="flex items-center gap-2"><Chip>{p(`roles.${m.role}`)}</Chip>{teach && m.role !== 'owner' ? <Button look="plain" aria-label={`${p('remove')}: ${m.name}`} onClick={() => setLeaving(m)}>{p('remove')}</Button> : null}</span> : (
              <span className="flex flex-wrap items-center gap-1">
                <InlineSelect label={`${p('role')}: ${m.name}`} value={m.role} disabled={role.isPending} onChange={(e) => role.mutate({ id: m.user_id, role: e.target.value })}>{(['admin', 'teacher', 'student'] as const).map((r) => <option key={r} value={r}>{p(`roles.${r}`)}</option>)}</InlineSelect>
                <Button look="plain" aria-label={`${p('remove')}: ${m.name}`} onClick={() => setLeaving(m)}>{p('remove')}</Button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <Confirm open={leaving !== null} onClose={() => setLeaving(null)} onConfirm={() => remove.mutate(leaving!.user_id)} busy={remove.isPending} title={`${p('remove')}: ${leaving?.name ?? ''}`} body={p('removeHint')} action={p('remove')} />
    </>
  );
}

function Trail() {
  const { comma, date } = useI18n();
  const p = useWords(placeWords);
  const trail = useQuery({ queryKey: ['institute', 'trail'], queryFn: () => api.get<Schemas['AuditOut'][]>('/institute/audit', { limit: 60 }) });
  if (trail.isPending) return <LoadingBlock lines={4} />;
  if (trail.isError) return <ErrorState error={trail.error} onRetry={() => void trail.refetch()} />;
  return (
    // A long list that scrolls must also scroll from the keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <ol className="rule max-h-[32rem] overflow-y-auto pe-2" tabIndex={0} aria-label={p('trail')}>
      {trail.data.map((a, i) => <li key={i} className="py-2.5"><p>{p(`action.${actionOf(a.action)}`)}</p><p className="text-small text-muted">{a.actor ? <><bdi>{a.actor}</bdi>{comma}</> : null}{date(a.created_at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p></li>)}
    </ol>
  );
}

export function Institute() {
  const p = useWords(placeWords);
  const me = useAccount();
  const whole = me.permissions.includes('institute.view');
  const inside = whole || me.permissions.includes('members.manage');
  const invite = useMutation({ mutationFn: (role: 'teacher' | 'student') => newCode('/institute/codes', { role }) });
  if (!inside) return <Missing item />;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="bench" title={<bdi>{me.organization.name}</bdi>} hint={whole ? <Size /> : p('members')} more={whole ? <><Button look="quiet" onClick={() => invite.mutate('teacher')}>{p('inviteTeacher')}</Button><Button look="quiet" onClick={() => invite.mutate('student')}>{p('inviteStudent')}</Button></> : null} />
      <div className="bento items-start @4xl/page:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Tile className="p-5 @3xl/page:p-6"><Section title={p('members')}><Members teach={!whole} /></Section></Tile>
        <Tile className="p-5 @3xl/page:p-6"><Section title={p('trail')} hint={p('trailHint')}><Trail /></Section></Tile>
      </div>
      {invite.isPending || invite.data || invite.isError ? <CodeDialog code={invite.data} error={invite.error} onClose={() => invite.reset()} /> : null}
    </div>
  );
}
