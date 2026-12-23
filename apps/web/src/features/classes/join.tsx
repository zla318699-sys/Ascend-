import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '@/api/client';
import { useAdoptMe } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Chip, ErrorState, Notice } from '@/ui/feedback';
import { TextField } from '@/ui/field';

type Org = Schemas['OrganizationOut'];

/** Moves the whole app to another space of the same person. Nothing cached crosses over. */
export function useSwitchSpace() {
  const adopt = useAdoptMe();
  const navigate = useNavigate();
  return useMutation({ mutationFn: (id: string) => api.post<Me>('/auth/switch', { org_id: id }), onSuccess: async (me) => { await adopt(me); void navigate('/'); } });
}

export function useSpaceName() {
  const { t } = useI18n();
  return (o: Org) => (o.kind === 'personal' ? t('institute.personal') : o.name);
}

export function Spaces() {
  const { t } = useI18n();
  const me = useAccount();
  const name = useSpaceName();
  const go = useSwitchSpace();
  return (
    <div className="grid gap-2">
      {go.isError ? <ErrorState error={go.error} /> : null}
      <ul className="rule">
        {me.memberships.map((o) => (
          <li key={o.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0"><p><bdi>{name(o)}</bdi></p>{o.kind === 'personal' ? null : <p className="text-small text-muted">{t(`institute.roles.${o.role}`)}</p>}</div>
            {o.id === me.organization.id ? <Chip tone="info">{t('institute.space')}</Chip> : <Button look="quiet" busy={go.isPending && go.variables === o.id} aria-label={`${t('classes.openSpace')}: ${name(o)}`} onClick={() => go.mutate(o.id)}>{t('classes.openSpace')}</Button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function JoinDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const go = useSwitchSpace();
  const [code, setCode] = useState('');
  const join = useMutation({ mutationFn: () => api.post<Schemas['JoinOut']>('/join', { code: code.trim() }), onSuccess: () => { setCode(''); void client.invalidateQueries({ queryKey: ['me'] }); void client.invalidateQueries({ queryKey: ['classes'] }); } });
  const close = () => { join.reset(); onClose(); };
  return (
    <Dialog open={open} onClose={close} title={t('classes.join')}>
      {join.data ? (
        <><Notice tone="success" live>{t('classes.joined', { name: join.data.class_name ?? join.data.organization.name })}</Notice><Button className="w-fit" busy={go.isPending} onClick={() => go.mutate(join.data.organization.id)}>{t('classes.openSpace')}</Button></>
      ) : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (code.trim().length >= 4) join.mutate(); }}>
          {join.isError ? <ErrorState error={join.error} /> : null}
          <TextField label={t('classes.code')} hint={t('classes.joinHint')} dir="ltr" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} className="font-mono tracking-widest" />
          <Button type="submit" className="w-fit" busy={join.isPending} disabled={code.trim().length < 4}>{t('classes.join')}</Button>
        </form>
      )}
    </Dialog>
  );
}
