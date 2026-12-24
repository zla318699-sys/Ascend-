import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, url } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { departure, useAdoptMe } from '@/api/session';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Chip, ErrorState, Held, LoadingBlock, Notice } from '@/ui/feedback';
import { PasswordField } from '@/ui/field';
import { Group } from './group';

function Export() {
  const { t, number, date } = useI18n();
  const client = useQueryClient();
  const [password, setPassword] = useState('');
  const state = useQuery({ queryKey: ['export'], queryFn: () => api.get<Schemas['ExportOut']>('/me/export'), refetchInterval: (q) => (q.state.data?.status === 'preparing' ? 2000 : false) });
  const ask = useMutation({ mutationFn: () => api.post<Schemas['ExportOut']>('/me/export', { password }), onSuccess: (now) => { setPassword(''); return keepNewest(client, ['export'], now); } });
  const s = state.data;
  return (
    <Group sketch="cabinet" title={t('prefs.export')} hint={t('prefs.exportHint')}>
      {s?.status === 'preparing' ? <Notice tone="info" live>{t('prefs.exportWait')}</Notice> : null}
      {s?.status === 'failed' ? <Notice tone="error" live>{t('prefs.exportFailed')}</Notice> : null}
      {s?.status === 'ready' ? <Notice tone="success" live action={<a href={url('/me/export/file')} download className="tap inline-flex items-center px-3 font-semibold underline underline-offset-4">{t('prefs.exportGet')}</a>}>{t('prefs.exportReady', { size: number(Math.max(0.1, (s.size ?? 0) / 1_048_576), { maximumFractionDigits: 1 }), when: date(s.expires_at!) })}</Notice> : null}
      {s?.status !== 'preparing' ? (
        <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (password) ask.mutate(); }}>
          {ask.isError ? <ErrorState error={ask.error} /> : null}
          <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" look="quiet" className="w-fit" busy={ask.isPending} disabled={!password}>{t('prefs.exportAsk')}</Button>
        </form>
      ) : null}
    </Group>
  );
}

function Automation() {
  const { comma, t, relativeDay } = useI18n();
  const client = useQueryClient();
  const state = useQuery({ queryKey: ['automation'], queryFn: () => api.get<Schemas['AutomationOut']>('/automation') });
  const refresh = () => client.invalidateQueries({ queryKey: ['automation'] });
  const connect = useMutation({ mutationFn: () => api.post<Schemas['ConnectOut']>('/automation/connect'), onSuccess: refresh });
  const stop = useMutation({ mutationFn: () => api.delete<void>('/automation/connect'), onSuccess: () => { connect.reset(); void refresh(); } });
  const a = state.data;
  return (
    <Group sketch="relay" title={t('prefs.automation')} hint={t('prefs.automationHint')}>
      {connect.isError || stop.isError ? <ErrorState error={connect.error ?? stop.error} /> : null}
      {!a ? <LoadingBlock lines={1} /> : !a.configured ? <p className="text-small text-muted">{t('prefs.automationOff')}</p> : a.connected ? (
        <>
          <p>{t('prefs.automationConnected', { when: relativeDay(a.consented_at!) })}</p>
          {connect.data ? <div className="grid gap-1"><p className="text-small font-semibold">{t('prefs.automationRef')}</p><p dir="ltr" className="rounded-control bg-sunken px-4 py-3 text-start font-mono text-small break-all select-all">{connect.data.ref}</p><p className="text-small text-muted">{t('prefs.automationRefHint')}</p></div> : null}
          {a.events.length > 0 ? <details><summary className="tap inline-flex items-center text-small">{t('prefs.automationEvents')}</summary><ul className="rule text-small">{a.events.map((e, i) => <li key={i} className="flex justify-between gap-3 py-2"><span><code dir="ltr">{e.kind}</code>{comma}{relativeDay(e.created_at)}</span><Chip tone={e.status === 'sent' ? 'success' : e.status === 'dead' ? 'error' : 'neutral'}>{t(`prefs.eventStatus.${e.status}`)}</Chip></li>)}</ul></details> : null}
          <Button look="quiet" className="w-fit" busy={stop.isPending} onClick={() => stop.mutate()}>{t('prefs.automationStop')}</Button>
        </>
      ) : <Button look="quiet" className="w-fit" busy={connect.isPending} onClick={() => connect.mutate()}>{t('prefs.automationConnect')}</Button>}
    </Group>
  );
}

function Models() {
  const { comma, t } = useI18n();
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<Schemas['AiStatus']>('/ai/status'), staleTime: Infinity });
  return <Group title={t('prefs.aiTitle')}><p className="measure text-small text-muted"><Held known={!ai.isPending} lines={[3, 2]}>{ai.data ? (ai.data.available ? t('prefs.aiOn', { names: ai.data.providers.map((p) => p.name).join(comma) }) : t('prefs.aiOff')) : ''}</Held></p></Group>;
}

function Remove() {
  const { t } = useI18n();
  const adopt = useAdoptMe();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const remove = useMutation({ mutationFn: () => { departure.chosen = true; return api.post<void>('/me/delete', { password }); }, onSuccess: () => adopt(null), onError: () => { departure.chosen = false; } });
  return (
    <Group title={t('prefs.remove')} hint={t('prefs.removeHint')}>
      <Button look="danger" className="w-fit" onClick={() => setOpen(true)}>{t('prefs.remove')}</Button>
      <Dialog open={open} onClose={() => { setOpen(false); setPassword(''); remove.reset(); }} title={t('prefs.remove')}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (password) remove.mutate(); }}>
          <p>{t('prefs.removeHint')}</p>
          {remove.isError ? <ErrorState error={remove.error} /> : null}
          <PasswordField label={t('settings.currentPassword')} hint={t('prefs.removeConfirm')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex gap-2"><Button type="submit" look="danger" busy={remove.isPending} disabled={!password}>{t('prefs.removeAsk')}</Button><Button look="quiet" onClick={() => setOpen(false)}>{t('common.cancel')}</Button></div>
        </form>
      </Dialog>
    </Group>
  );
}

export const DataPage = () => <div className="bento items-start @4xl/page:grid-cols-2"><Export /><Models /><Automation /><Remove /></div>;
