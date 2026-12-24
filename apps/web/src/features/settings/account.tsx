import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { meQuery, useSignOut } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useForm } from '@/features/auth/use-form';
import { checkFilled, checkNewPassword } from '@/features/auth/validate';
import { Spaces } from '@/features/classes/join';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Confirm } from '@/ui/dialog';
import { Chip, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { PasswordField, TextField } from '@/ui/field';
import { Group } from './group';

function Profile() {
  const { t } = useI18n();
  const me = useAccount();
  const toast = useToast();
  const client = useQueryClient();
  const [name, setName] = useState(me.user.display_name);
  const save = useMutation({ mutationFn: () => api.patch<Me>('/me', { display_name: name.trim() }), onSuccess: async (now) => { await keepNewest(client, meQuery.queryKey, now); toast(t('prefs.saved')); } });
  return (
    <Group title={t('settings.account')} hint={<bdi>{me.user.email}</bdi>}>
      <form className="flex max-w-md items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save.mutate(); }}>
        <div className="flex-1"><TextField label={t('prefs.name')} dir="auto" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <Button type="submit" look="quiet" busy={save.isPending} disabled={!name.trim() || name.trim() === me.user.display_name}>{t('common.save')}</Button>
      </form>
      {save.isError ? <ErrorState error={save.error} /> : null}
      {me.memberships.length > 1 ? <Spaces /> : null}
    </Group>
  );
}

function Password() {
  const { t } = useI18n();
  const toast = useToast();
  const client = useQueryClient();
  const form = useForm({ current: '', new: '' }, { current: checkFilled, new: checkNewPassword });
  const change = useMutation({ mutationFn: () => api.post<void>('/auth/password', form.values), onSuccess: () => { form.set('current', ''); form.set('new', ''); toast(t('settings.passwordChanged')); void client.invalidateQueries({ queryKey: ['devices'] }); } });
  const say = (n: 'current' | 'new') => { const k = form.error(n); return k ? t(k) : null; };
  return (
    <Group title={t('settings.changePassword')}>
      <form noValidate className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (form.ready(e.currentTarget)) change.mutate(); }}>
        {change.isError ? <ErrorState error={change.error} /> : null}
        <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" error={say('current')} {...form.bind('current')} />
        <PasswordField label={t('auth.newPassword')} autoComplete="new-password" hint={t('auth.passwordHint')} error={say('new')} {...form.bind('new')} />
        <Button type="submit" look="quiet" className="w-fit" busy={change.isPending}>{t('settings.changePassword')}</Button>
      </form>
    </Group>
  );
}

function Recovery() {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const create = useMutation({ mutationFn: () => api.post<Schemas['RecoveryCodes']>('/auth/recovery-codes', { password }), onSuccess: () => setPassword('') });
  return (
    <Group title={t('settings.recovery')} hint={t('settings.recoveryHint')}>
      {create.data ? (
        <div className="grid gap-3"><Notice tone="warning" live>{t('settings.recoverySave')}</Notice><ul dir="ltr" className="grid grid-cols-2 gap-2 rounded-tile bg-sunken p-4 font-mono sm:grid-cols-4">{create.data.codes.map((c) => <li key={c}>{c}</li>)}</ul></div>
      ) : (
        <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (password) create.mutate(); }}>
          {create.isError ? <ErrorState error={create.error} /> : null}
          <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" look="quiet" className="w-fit" disabled={!password} busy={create.isPending}>{t('settings.recoveryCreate')}</Button>
        </form>
      )}
    </Group>
  );
}

function Devices() {
  const { comma, t, relativeDay } = useI18n();
  const client = useQueryClient();
  const signOut = useSignOut();
  const devices = useQuery({ queryKey: ['devices'], queryFn: () => api.get<Schemas['DeviceOut'][]>('/auth/sessions') });
  const revoke = useMutation({ mutationFn: (id: string) => api.delete<void>(`/auth/sessions/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: ['devices'] }) });
  const me = useAccount();
  const [asking, setAsking] = useState(false);
  const [unsent, setUnsent] = useState(0);
  // Signing out clears this device. Notes that only this device has are sent first, or named before they go.
  const leave = async () => {
    setAsking(true);
    const left = await import('@/features/notes/leave').then((m) => m.settle(me.user.id), () => 0);
    setAsking(false);
    if (left > 0) setUnsent(left); else signOut.mutate();
  };
  const name = (ua: string) => /\(([^)]+)\)/.exec(ua)?.[1]?.split(';').slice(0, 2).join(comma) ?? ua.slice(0, 60);
  return (
    <Group title={t('settings.devices')}>
      {devices.isPending ? <LoadingBlock lines={2} /> : devices.isError ? <ErrorState error={devices.error} /> : (
        <ul className="rule">{devices.data.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p><bdi>{name(d.device)}</bdi></p><p className="text-small text-muted">{t('settings.lastSeen', { when: relativeDay(d.last_seen_at) })}</p></div>
            {d.current ? <Chip tone="info">{t('settings.thisDevice')}</Chip> : <Button look="quiet" busy={revoke.isPending && revoke.variables === d.id} onClick={() => revoke.mutate(d.id)}>{t('settings.signOutDevice')}</Button>}
          </li>
        ))}</ul>
      )}
      <Button look="quiet" className="w-fit" busy={signOut.isPending || asking} onClick={() => void leave()}>{t('auth.signOut')}</Button>
      <Confirm open={unsent > 0} onClose={() => setUnsent(0)} onConfirm={() => signOut.mutate()} busy={signOut.isPending} title={t('settings.unsentTitle')} body={t('settings.unsentHint', { count: unsent })} action={t('settings.unsentGo')} />
    </Group>
  );
}

export const AccountPage = () => <div className="bento items-start @4xl/page:grid-cols-2"><Profile /><Password /><Recovery /><Devices /></div>;
