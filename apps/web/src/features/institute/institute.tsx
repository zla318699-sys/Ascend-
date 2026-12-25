import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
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

type Member = Schemas['MemberOut'];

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
  if (facts.isError) return <ErrorState error={facts.error} />;
  const f = facts.data;
  return <Held known={Boolean(f)} lines={[2, 1]}>{f ? `${[say('students', { count: f.students }), say('teachers', { count: f.teachers }), say('classes', { count: f.classes })].join(comma)}. ${say('active', { count: number(f.active_week) })}` : null}</Held>;
}

function Members({ teach }: { teach: boolean }) {
  const { t } = useI18n();
  const me = useAccount();
  const client = useQueryClient();
  const toast = useToast();
  const [leaving, setLeaving] = useState<Member | null>(null);
  const members = useQuery({ queryKey: ['institute', 'members'], queryFn: () => api.get<Member[]>('/institute/members') });
  const refresh = () => client.invalidateQueries({ queryKey: ['institute'] });
  const role = useMutation({ mutationFn: (x: { id: string; role: string }) => api.patch(`/institute/members/${x.id}`, { role: x.role }), onSuccess: () => { toast(t('institute.roleSaved')); void refresh(); } });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/institute/members/${id}`), onSuccess: () => { setLeaving(null); void refresh(); } });
  if (members.isPending) return <LoadingBlock lines={4} />;
  if (members.isError) return <ErrorState error={members.error} onRetry={() => void members.refetch()} />;
  return (
    <>
      {role.isError ? <ErrorState error={role.error} /> : null}
      <ul className="rule">
        {members.data.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <div className="min-w-0"><p className="font-semibold"><bdi>{m.name}</bdi></p><p className="text-small text-muted"><bdi>{m.email}</bdi></p></div>
            {m.role === 'owner' || m.user_id === me.user.id || teach ? <span className="flex items-center gap-2"><Chip>{t(`institute.roles.${m.role}`)}</Chip>{teach && m.role !== 'owner' ? <Button look="plain" aria-label={`${t('institute.remove')}: ${m.name}`} onClick={() => setLeaving(m)}>{t('institute.remove')}</Button> : null}</span> : (
              <span className="flex items-center gap-1">
                <InlineSelect label={`${t('institute.role')}: ${m.name}`} value={m.role} disabled={role.isPending} onChange={(e) => role.mutate({ id: m.user_id, role: e.target.value })}>{(['admin', 'teacher', 'student'] as const).map((r) => <option key={r} value={r}>{t(`institute.roles.${r}`)}</option>)}</InlineSelect>
                <Button look="plain" aria-label={`${t('institute.remove')}: ${m.name}`} onClick={() => setLeaving(m)}>{t('institute.remove')}</Button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <Confirm open={leaving !== null} onClose={() => setLeaving(null)} onConfirm={() => remove.mutate(leaving!.user_id)} busy={remove.isPending} title={`${t('institute.remove')}: ${leaving?.name ?? ''}`} body={t('institute.removeHint')} action={t('institute.remove')} />
    </>
  );
}

function Trail() {
  const { t, tx, date } = useI18n();
  const trail = useQuery({ queryKey: ['institute', 'trail'], queryFn: () => api.get<Schemas['AuditOut'][]>('/institute/audit', { limit: 60 }) });
  if (trail.isPending) return <LoadingBlock lines={4} />;
  if (trail.isError) return <ErrorState error={trail.error} />;
  return (
    // A long list that scrolls must also scroll from the keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <ol className="rule max-h-[32rem] overflow-y-auto pe-2" tabIndex={0} aria-label={t('institute.trail')}>
      {trail.data.map((a, i) => <li key={i} className="py-2.5"><p>{tx('institute.action', a.action.replaceAll('.', '_'), t('institute.action.unknown'))}</p><p className="text-small text-muted">{t('institute.by', { actor: a.actor, when: date(a.created_at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) })}</p></li>)}
    </ol>
  );
}

export function Institute() {
  const { t } = useI18n();
  const me = useAccount();
  const whole = me.permissions.includes('institute.view');
  const invite = useMutation({ mutationFn: (role: 'teacher' | 'student') => newCode('/institute/codes', { role }) });
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="bench" word="School" title={<bdi>{me.organization.name}</bdi>} hint={whole ? <Size /> : t('institute.members')} action={whole ? <><Button look="quiet" onClick={() => invite.mutate('teacher')}>{t('institute.inviteTeacher')}</Button><Button look="quiet" onClick={() => invite.mutate('student')}>{t('institute.inviteStudent')}</Button></> : null} />
      <div className="bento items-start @4xl/page:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Tile className="p-5 @3xl/page:p-6"><Section title={t('institute.members')}><Members teach={!whole} /></Section></Tile>
        <Tile className="p-5 @3xl/page:p-6"><Section title={t('institute.trail')} hint={t('institute.trailHint')}><Trail /></Section></Tile>
      </div>
      {invite.isPending || invite.data || invite.isError ? <CodeDialog code={invite.data} error={invite.error} onClose={() => invite.reset()} /> : null}
    </div>
  );
}
