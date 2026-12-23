import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { usePreferences, useSignOut } from '@/api/session';
import type { Schemas } from '@/api/types';
import { useInstall } from '@/app/install';
import { useForm } from '@/features/auth/use-form';
import { checkFilled, checkNewPassword } from '@/features/auth/validate';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Chip, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { PasswordField } from '@/ui/field';
import { RoomPicker } from './rooms';

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="grid gap-4 py-7"><header><h2 className="text-heading">{title}</h2>{hint ? <p className="measure text-small text-muted">{hint}</p> : null}</header>{children}</section>
);

function LookSettings() {
  const { t } = useI18n();
  const look = useLook();
  const { change } = usePreferences();
  return (
    <Section title={t('settings.look')}>
      <RoomPicker onChoose={(theme) => change({ theme })} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Segmented label={t('settings.light')} value={look.mode} onChange={(mode) => change({ mode })} options={[{ value: 'system', label: t('settings.modeSystem') }, { value: 'light', label: t('settings.modeLight') }, { value: 'dark', label: t('settings.modeDark') }]} />
        <Segmented label={t('settings.motion')} value={look.motion} onChange={(motion) => change({ motion })} options={[{ value: 'system', label: t('settings.motionSystem') }, { value: 'full', label: t('settings.motionFull') }, { value: 'none', label: t('settings.motionNone') }]} />
        <Segmented label={t('settings.language')} value={look.locale} onChange={(locale) => change({ locale })} options={[{ value: 'ar', label: <span lang="ar">{t('settings.arabic')}</span> }, { value: 'en', label: <span lang="en">{t('settings.english')}</span> }]} />
        <Segmented label={t('settings.digits')} value={look.digits} onChange={(digits) => change({ digits })} options={[{ value: 'arab', label: t('settings.digitsArab') }, { value: 'latn', label: t('settings.digitsLatn') }]} />
      </div>
    </Section>
  );
}

function InstallSettings() {
  const { t } = useI18n();
  const { status, install } = useInstall();
  return (
    <Section title={t('settings.install')} hint={t('settings.installHint')}>
      {status === 'installed' ? <Notice tone="success">{t('settings.installed')}</Notice> : status === 'ready' ? <Button className="w-fit" onClick={() => void install()}>{t('settings.install')}</Button> : <p className="text-small">{t('settings.installManual')}</p>}
    </Section>
  );
}

function PasswordSettings() {
  const { t } = useI18n();
  const toast = useToast();
  const client = useQueryClient();
  const form = useForm({ current: '', new: '' }, { current: checkFilled, new: checkNewPassword });
  const change = useMutation({ mutationFn: () => api.post<void>('/auth/password', form.values), onSuccess: () => { form.set('current', ''); form.set('new', ''); toast(t('settings.passwordChanged')); void client.invalidateQueries({ queryKey: ['devices'] }); } });
  const say = (n: 'current' | 'new') => { const k = form.error(n); return k ? t(k) : null; };
  return (
    <Section title={t('settings.changePassword')}>
      <form noValidate className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (form.ready(e.currentTarget)) change.mutate(); }}>
        {change.isError ? <ErrorState error={change.error} /> : null}
        <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" error={say('current')} {...form.bind('current')} />
        <PasswordField label={t('auth.newPassword')} autoComplete="new-password" hint={t('auth.passwordHint')} error={say('new')} {...form.bind('new')} />
        <Button type="submit" look="quiet" className="w-fit" busy={change.isPending}>{t('settings.changePassword')}</Button>
      </form>
    </Section>
  );
}

function RecoverySettings() {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const create = useMutation({ mutationFn: () => api.post<Schemas['RecoveryCodes']>('/auth/recovery-codes', { password }), onSuccess: () => setPassword('') });
  return (
    <Section title={t('settings.recovery')} hint={t('settings.recoveryHint')}>
      {create.data ? (
        <div className="grid gap-3"><Notice tone="warning" live>{t('settings.recoverySave')}</Notice><ul dir="ltr" className="grid grid-cols-2 gap-2 rounded-tile bg-sunken p-4 font-mono sm:grid-cols-4">{create.data.codes.map((c) => <li key={c}>{c}</li>)}</ul></div>
      ) : (
        <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (password) create.mutate(); }}>
          {create.isError ? <ErrorState error={create.error} /> : null}
          <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" look="quiet" className="w-fit" disabled={!password} busy={create.isPending}>{t('settings.recoveryCreate')}</Button>
        </form>
      )}
    </Section>
  );
}

function Devices() {
  const { t, relativeDay } = useI18n();
  const client = useQueryClient();
  const signOut = useSignOut();
  const devices = useQuery({ queryKey: ['devices'], queryFn: () => api.get<Schemas['DeviceOut'][]>('/auth/sessions') });
  const revoke = useMutation({ mutationFn: (id: string) => api.delete<void>(`/auth/sessions/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: ['devices'] }) });
  const name = (ua: string) => /\(([^)]+)\)/.exec(ua)?.[1]?.split(';').slice(0, 2).join('،') ?? ua.slice(0, 60);
  return (
    <Section title={t('settings.devices')}>
      {devices.isPending ? <LoadingBlock lines={2} /> : devices.isError ? <ErrorState error={devices.error} /> : (
        <ul className="rule">{devices.data.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p><bdi>{name(d.device)}</bdi></p><p className="text-small text-muted">{t('settings.lastSeen', { when: relativeDay(d.last_seen_at) })}</p></div>
            {d.current ? <Chip tone="info">{t('settings.thisDevice')}</Chip> : <Button look="quiet" busy={revoke.isPending && revoke.variables === d.id} onClick={() => revoke.mutate(d.id)}>{t('settings.signOutDevice')}</Button>}
          </li>
        ))}</ul>
      )}
      <Button look="quiet" className="w-fit" busy={signOut.isPending} onClick={() => signOut.mutate()}>{t('auth.signOut')}</Button>
    </Section>
  );
}

export function SettingsPage() {
  const { t } = useI18n();
  return (
    <div className="max-w-3xl">
      <h1 className="text-title">{t('settings.title')}</h1>
      <div className="rule"><LookSettings /><InstallSettings /><PasswordSettings /><RecoverySettings /><Devices /></div>
    </div>
  );
}
