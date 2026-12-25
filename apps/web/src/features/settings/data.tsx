import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, url } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { departure, useAdoptMe } from '@/api/session';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Chip, ErrorState, Held, LoadingBlock, Notice } from '@/ui/feedback';
import { PasswordField } from '@/ui/field';
import { Group } from './group';
import { settingsWords } from './settings-words';
import { prefWords } from './settings-words';

function Export() {
  const { number, date } = useI18n();
  const pr = useWords(prefWords);
  const st = useWords(settingsWords);
  const client = useQueryClient();
  const [password, setPassword] = useState('');
  const state = useQuery({ queryKey: ['export'], queryFn: () => api.get<Schemas['ExportOut']>('/me/export'), refetchInterval: (q) => (q.state.data?.status === 'preparing' ? 2000 : false) });
  const ask = useMutation({ mutationFn: () => api.post<Schemas['ExportOut']>('/me/export', { password }), onSuccess: (now) => { setPassword(''); return keepNewest(client, ['export'], now); } });
  const s = state.data;
  return (
    <Group sketch="cabinet" title={pr('export')} hint={pr('exportHint')}>
      {state.isError && !s ? <ErrorState error={state.error} onRetry={() => void state.refetch()} /> : null}
      {s?.status === 'preparing' ? <Notice tone="info" live>{pr('exportWait')}</Notice> : null}
      {s?.status === 'failed' ? <Notice tone="error" live>{pr('exportFailed')}</Notice> : null}
      {s?.status === 'ready' ? <Notice tone="success" live action={<a href={url('/me/export/file')} download className="tap inline-flex items-center px-3 font-semibold underline underline-offset-4">{pr('exportGet')}</a>}>{pr('exportReady', { size: number(Math.max(0.1, (s.size ?? 0) / 1_048_576), { maximumFractionDigits: 1 }), when: date(s.expires_at!) })}</Notice> : null}
      {s?.status !== 'preparing' ? (
        <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); if (password) ask.mutate(); }}>
          {ask.isError ? <ErrorState error={ask.error} /> : null}
          <PasswordField label={st('currentPassword')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" look="quiet" className="w-fit" busy={ask.isPending} disabled={!password}>{pr('exportAsk')}</Button>
        </form>
      ) : null}
    </Group>
  );
}

function Automation() {
  const { comma, relativeDay } = useI18n();
  const pr = useWords(prefWords);
  const client = useQueryClient();
  const state = useQuery({ queryKey: ['automation'], queryFn: () => api.get<Schemas['AutomationOut']>('/automation') });
  const refresh = () => client.invalidateQueries({ queryKey: ['automation'] });
  const connect = useMutation({ mutationFn: () => api.post<Schemas['ConnectOut']>('/automation/connect'), onSuccess: refresh });
  const stop = useMutation({ mutationFn: () => api.delete<void>('/automation/connect'), onSuccess: () => { connect.reset(); void refresh(); } });
  const a = state.data;
  return (
    <Group sketch="relay" title={pr('automation')} hint={pr('automationHint')}>
      {connect.isError || stop.isError ? <ErrorState error={connect.error ?? stop.error} /> : null}
      {!a ? (state.isError ? <ErrorState error={state.error} onRetry={() => void state.refetch()} /> : <LoadingBlock lines={1} />) : !a.configured ? <p className="text-small text-muted">{pr('automationOff')}</p> : a.connected ? (
        <>
          <p>{pr('automationConnected', { when: relativeDay(a.consented_at!) })}</p>
          {connect.data ? <div className="grid gap-1"><p className="text-small font-semibold">{pr('automationRef')}</p><p dir="ltr" className="rounded-control bg-sunken px-4 py-3 text-start font-mono text-small break-all select-all">{connect.data.ref}</p><p className="text-small text-muted">{pr('automationRefHint')}</p></div> : null}
          {a.events.length > 0 ? <details><summary className="tap inline-flex items-center text-small">{pr('automationEvents')}</summary><ul className="rule text-small">{a.events.map((e, i) => <li key={i} className="flex justify-between gap-3 py-2"><span><code dir="ltr">{e.kind}</code>{comma}{relativeDay(e.created_at)}</span><Chip tone={e.status === 'sent' ? 'success' : e.status === 'dead' ? 'error' : 'neutral'}>{pr(`eventStatus.${e.status}`)}</Chip></li>)}</ul></details> : null}
          <Button look="quiet" className="w-fit" busy={stop.isPending} onClick={() => stop.mutate()}>{pr('automationStop')}</Button>
        </>
      ) : <Button look="quiet" className="w-fit" busy={connect.isPending} onClick={() => connect.mutate()}>{pr('automationConnect')}</Button>}
    </Group>
  );
}

function Models() {
  const { comma } = useI18n();
  const pr = useWords(prefWords);
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<Schemas['AiStatus']>('/ai/status'), staleTime: Infinity });
  if (ai.isError) return <Group title={pr('aiTitle')}><ErrorState error={ai.error} onRetry={() => void ai.refetch()} /></Group>;
  return <Group title={pr('aiTitle')}><p className="measure text-small text-muted"><Held known={!ai.isPending} lines={[3, 2]}>{ai.data ? (ai.data.available ? pr('aiOn', { names: ai.data.providers.map((p) => p.name).join(comma) }) : pr('aiOff')) : ''}</Held></p></Group>;
}

function Remove() {
  const { t } = useI18n();
  const pr = useWords(prefWords);
  const st = useWords(settingsWords);
  const adopt = useAdoptMe();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const remove = useMutation({ mutationFn: () => { departure.chosen = true; return api.post<void>('/me/delete', { password }); }, onSuccess: () => adopt(null), onError: () => { departure.chosen = false; } });
  return (
    <Group title={pr('remove')} hint={pr('removeHint')}>
      <Button look="danger" className="w-fit" onClick={() => setOpen(true)}>{pr('remove')}</Button>
      <Dialog open={open} onClose={() => { setOpen(false); setPassword(''); remove.reset(); }} title={pr('remove')}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (password) remove.mutate(); }}>
          <p>{pr('removeHint')}</p>
          {remove.isError ? <ErrorState error={remove.error} /> : null}
          <PasswordField label={st('currentPassword')} hint={pr('removeConfirm')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex gap-2"><Button type="submit" look="danger" busy={remove.isPending} disabled={!password}>{pr('removeAsk')}</Button><Button look="quiet" onClick={() => setOpen(false)}>{t('common.cancel')}</Button></div>
        </form>
      </Dialog>
    </Group>
  );
}

export const DataPage = () => <div className="bento items-start @4xl/page:grid-cols-2"><Export /><Models /><Automation /><Remove /></div>;
