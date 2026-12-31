import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { meQuery, useSignOut } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useForm } from '@/features/auth/use-form';
import { checkFilled, checkNewPassword } from '@/features/auth/validate';
import { SpaceList } from '@/features/classes/join';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Confirm } from '@/ui/dialog';
import { Chip, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { PasswordField, TextField } from '@/ui/field';
import { deviceOf } from './device';
import { Group } from './group';
import { settingsWords } from './settings-words';
import { prefWords } from './settings-words';

const own = words({
  needCode: 'لو خرجت، هتحتاج الكود بتاعك عشان تدخل تاني.', code: 'معاك كود من مدرّس أو معهد؟', join: 'انضم لفصل',
  on: '{browser} على {system}', unknown: 'جهاز مش معروف', rest: 'ورّيني الباقي ({count})', others: 'اخرج من كل الأجهزة التانية', othersHint: 'كل جهاز غير اللي معاك هيحتاج كلمة السر تاني.', othersDone: 'خرجت من كل الأجهزة التانية.', system: { iphone: 'آيفون', ipad: 'آيباد', android: 'أندرويد', chromebook: 'كروم بوك', windows: 'ويندوز', mac: 'ماك', linux: 'لينكس' },
}, {
  needCode: 'If you sign out, you will need your code to come back in.', code: 'Do you have a code from a teacher or an institute?', join: 'Join a class',
  on: '{browser} on {system}', unknown: 'Unknown device', rest: 'Show the rest ({count})', others: 'Sign out every other device', othersHint: 'Every device but this one will ask for the password again.', othersDone: 'Every other device is signed out.', system: { iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromebook: 'Chromebook', windows: 'Windows', mac: 'Mac', linux: 'Linux' },
});
/** How many devices are shown before somebody asks for all of them. */
const FIRST = 5;

function Profile() {
  const { t } = useI18n();
  const pr = useWords(prefWords);
  const st = useWords(settingsWords);
  const say = useWords(own);
  const me = useAccount();
  const toast = useToast();
  const client = useQueryClient();
  const [name, setName] = useState(me.user.display_name);
  const save = useMutation({ mutationFn: () => api.patch<Me>('/me', { display_name: name.trim() }), onSuccess: async (now) => { await keepNewest(client, meQuery.queryKey, now); toast(pr('saved')); } });
  return (
    <Group title={st('account')} {...(me.user.email ? { hint: <bdi>{me.user.email}</bdi> } : {})}>
      <form className="flex max-w-md items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save.mutate(); }}>
        <div className="flex-1"><TextField label={pr('name')} dir="auto" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <Button type="submit" look="quiet" busy={save.isPending} disabled={!name.trim() || name.trim() === me.user.display_name}>{t('common.save')}</Button>
      </form>
      {save.isError ? <ErrorState error={save.error} /> : null}
      {me.memberships.length > 1 ? <SpaceList /> : null}
      <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-small text-muted">{say('code')}<LinkButton look="quiet" to="/classes">{say('join')}</LinkButton></p>
    </Group>
  );
}

function Password() {
  const { t } = useI18n();
  const st = useWords(settingsWords);
  const toast = useToast();
  const client = useQueryClient();
  const form = useForm({ current: '', new: '' }, { current: checkFilled, new: checkNewPassword });
  const change = useMutation({ mutationFn: () => api.post<void>('/auth/password', form.values), onSuccess: () => { form.set('current', ''); form.set('new', ''); toast(st('passwordChanged')); void client.invalidateQueries({ queryKey: ['devices'] }); } });
  const say = (n: 'current' | 'new') => { const k = form.error(n); return k ? t(k) : null; };
  return (
    <Group title={st('changePassword')}>
      <form noValidate className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (form.ready(e.currentTarget)) change.mutate(); }}>
        {change.isError ? <ErrorState error={change.error} /> : null}
        <PasswordField label={st('currentPassword')} autoComplete="current-password" error={say('current')} {...form.bind('current')} />
        <PasswordField label={t('auth.newPassword')} autoComplete="new-password" hint={t('auth.passwordHint')} error={say('new')} {...form.bind('new')} />
        <Button type="submit" look="quiet" className="w-fit" busy={change.isPending}>{st('changePassword')}</Button>
      </form>
    </Group>
  );
}

function Recovery() {
  const st = useWords(settingsWords);
  const [password, setPassword] = useState('');
  const create = useMutation({ mutationFn: () => api.post<Schemas['RecoveryCodes']>('/auth/recovery-codes', { password }), onSuccess: () => setPassword('') });
  return (
    <Group sketch="padlock" title={st('recovery')} hint={st('recoveryHint')}>
      {create.data ? (
        <div className="grid gap-3"><Notice tone="warning" live>{st('recoverySave')}</Notice><ul dir="ltr" className="grid grid-cols-2 gap-2 rounded-tile bg-sunken p-4 font-mono sm:grid-cols-4">{create.data.codes.map((c) => <li key={c}>{c}</li>)}</ul></div>
      ) : (
        <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (password) create.mutate(); }}>
          {create.isError ? <ErrorState error={create.error} /> : null}
          <PasswordField label={st('currentPassword')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" look="quiet" className="w-fit" disabled={!password} busy={create.isPending}>{st('recoveryCreate')}</Button>
        </form>
      )}
    </Group>
  );
}

function Devices() {
  const { t, number, relativeDay } = useI18n();
  const st = useWords(settingsWords);
  const say = useWords(own);
  const [all, setAll] = useState(false);
  const client = useQueryClient();
  const signOut = useSignOut();
  const devices = useQuery({ queryKey: ['devices'], queryFn: () => api.get<Schemas['DeviceOut'][]>('/auth/sessions') });
  const revoke = useMutation({ mutationFn: (id: string) => api.delete<void>(`/auth/sessions/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: ['devices'] }) });
  const toast = useToast();
  const [sure, setSure] = useState(false);
  const others = useMutation({ mutationFn: () => api.delete<void>('/auth/sessions'), onSuccess: () => { setSure(false); setAll(false); toast(say('othersDone')); void client.invalidateQueries({ queryKey: ['devices'] }); } });
  const me = useAccount();
  const [asking, setAsking] = useState(false);
  const [unsent, setUnsent] = useState({ notes: 0, reviews: 0 });
  // Signing out clears this device. Notes and reviews that only this device has are sent first, or named before they go.
  const leave = async () => {
    setAsking(true);
    const [notes, reviews] = await Promise.all([
      import('@/features/notes/leave').then((m) => m.settle(me)).catch(() => 0),
      import('@/features/review/outbox').then((m) => m.settle(me.memberships.map((space) => space.id))).catch(() => 0),
    ]);
    setAsking(false);
    if (notes + reviews > 0) setUnsent({ notes, reviews }); else signOut.mutate();
  };
  const name = (ua: string) => { const { browser, system } = deviceOf(ua); return browser && system ? say('on', { browser, system: say(`system.${system}`) }) : browser ?? (system ? say(`system.${system}`) : say('unknown')); };
  // The device in the hand comes first, then the others from the last one used.
  const list = [...(devices.data ?? [])].sort((a, b) => Number(b.current) - Number(a.current) || b.last_seen_at.localeCompare(a.last_seen_at));
  return (
    <Group sketch="laptop" title={st('devices')}>
      {devices.isPending ? <LoadingBlock lines={2} /> : devices.isError ? <ErrorState error={devices.error} onRetry={() => void devices.refetch()} /> : (
        <>
        <ul className="rule">{(all ? list : list.slice(0, FIRST)).map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p>{name(d.device)}</p><p className="text-small text-muted">{st('lastSeen', { when: relativeDay(d.last_seen_at) })}</p></div>
            {d.current ? <Chip tone="info">{st('thisDevice')}</Chip> : <Button look="quiet" busy={revoke.isPending && revoke.variables === d.id} onClick={() => revoke.mutate(d.id)}>{st('signOutDevice')}</Button>}
          </li>
        ))}</ul>
        {!all && list.length > FIRST ? <Button look="plain" className="-ms-3 w-fit" onClick={() => setAll(true)}>{say('rest', { count: number(list.length - FIRST) })}</Button> : null}
        </>
      )}
      {me.user.email === null ? <p className="text-small text-muted">{say('needCode')}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button look="quiet" busy={signOut.isPending || asking} onClick={() => void leave()}>{t('auth.signOut')}</Button>
        {list.length > 1 ? <Button look="plain" onClick={() => setSure(true)}>{say('others')}</Button> : null}
      </div>
      <Confirm open={sure} onClose={() => setSure(false)} onConfirm={() => others.mutate()} busy={others.isPending} title={say('others')} body={say('othersHint')} action={say('others')} />
      <Confirm open={unsent.notes + unsent.reviews > 0} onClose={() => setUnsent({ notes: 0, reviews: 0 })} onConfirm={() => signOut.mutate()} busy={signOut.isPending} title={st(unsent.reviews === 0 ? 'unsentTitle' : unsent.notes === 0 ? 'unsentReviewsTitle' : 'unsentBothTitle')}
        body={<>{unsent.notes > 0 ? <span className="block">{st('unsentHint', { count: unsent.notes })}</span> : null}{unsent.reviews > 0 ? <span className="block">{st('unsentReviews', { count: unsent.reviews })}</span> : null}</>} action={st('unsentGo')} />
    </Group>
  );
}

/** A learner who came in with a code has no password: nothing to change, and nothing to recover. */
export function AccountPage() {
  const { user } = useAccount();
  return <div className="bento items-start @4xl/page:grid-cols-2"><Profile />{user.email === null ? null : <><Password /><Recovery /></>}<Devices /></div>;
}
