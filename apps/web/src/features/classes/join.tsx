import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, House } from 'lucide-react';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import { useAdoptMe } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip, ErrorState, Notice } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { classWords, placeWords } from './class-words';

type Org = Schemas['OrganizationOut'];

/** Moves the whole app to another space of the same person. Nothing cached crosses over. */
function useSwitchSpace() {
  const adopt = useAdoptMe();
  const navigate = useNavigate();
  const me = useAccount();
  // What was written here goes first. If it cannot, it waits on the device for the next time in this space.
  return useMutation({ mutationFn: async (id: string) => { await import('@/features/notes/leave').then((m) => m.carryOver(me)).catch(() => undefined); return api.post<Me>('/auth/switch', { org_id: id }); }, onSuccess: async (next) => { await adopt(next); void navigate('/'); } });
}

/** A code opens one more place. It is typed here, or it came with an invitation and is here already; joining is a press either way. */
export function JoinForm({ first = '', lead }: { first?: string; /** The one thing to do on this page. */ lead?: boolean }) {
  const c = useWords(classWords);
  const p = useWords(placeWords);
  const me = useAccount();
  const client = useQueryClient();
  const go = useSwitchSpace();
  const [code, setCode] = useState(first);
  const join = useMutation({ mutationFn: () => api.post<Schemas['JoinOut']>('/join', { code: code.trim() }), onSuccess: () => { setCode(''); void client.invalidateQueries({ queryKey: ['me'] }); void client.invalidateQueries({ queryKey: keys.classes }); } });
  const place = join.data?.organization;
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (code.trim().length >= 4) join.mutate(); }}>
      {join.isError ? <ErrorState error={join.error} /> : null}
      {go.isError ? <ErrorState error={go.error} /> : null}
      {place ? <Notice tone="success" live action={place.id === me.organization.id ? null : <Button look="plain" busy={go.isPending} onClick={() => go.mutate(place.id)}>{c('openSpace')}</Button>}>{c('joined', { name: join.data!.class_name ?? place.name })}</Notice> : null}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-[1_1_9rem]"><TextField label={c('code')} dir="ltr" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} className="font-mono tracking-widest" /></div>
        <Button type="submit" look={lead ? 'primary' : 'quiet'} busy={join.isPending} disabled={code.trim().length < 4}>{c('join')}</Button>
      </div>
      <p className="text-small text-muted">{p('spacesHint')}</p>
    </form>
  );
}

/** Where this person is, what they are there, and everywhere else they can go. */
export function SpaceList() {
  const c = useWords(classWords);
  const p = useWords(placeWords);
  const me = useAccount();
  const go = useSwitchSpace();
  const name = (o: Org) => (o.kind === 'personal' ? p('personal') : o.name);
  return (
    <>
      {go.isError ? <ErrorState error={go.error} /> : null}
      <ul className="rule">
        {me.memberships.map((o) => {
          const here = o.id === me.organization.id;
          const Sign = o.kind === 'personal' ? House : Building2;
          return (
            <li key={o.id} aria-current={here ? 'location' : undefined} className="grid min-h-14 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2 tiny:grid-cols-1">
              <Sign size={20} aria-hidden className={cx('tiny:hidden', here ? 'text-primary-text' : 'text-icon-muted')} />
              <div className="min-w-0"><p className={here ? 'font-semibold' : undefined}><bdi>{name(o)}</bdi></p><p className="text-small text-muted">{o.kind === 'personal' ? p('alone') : p(`roles.${o.role}`)}</p></div>
              {here ? <Chip tone="info">{p('here')}</Chip> : <Button look="quiet" className="text-small" busy={go.isPending && go.variables === o.id} aria-label={`${c('openSpace')}: ${name(o)}`} onClick={() => go.mutate(o.id)}>{c('openSpace')}</Button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The spaces on a sheet of their own. The way into a new one stands under them, unless the page has it already. */
export function Spaces({ join }: { join: boolean }) {
  const c = useWords(classWords);
  const p = useWords(placeWords);
  const id = useId();
  return (
    <section aria-labelledby={id} className="tile ink-room grid gap-3 p-5">
      <h2 id={id} className="text-heading">{p('places')}</h2>
      <SpaceList />
      {join ? <div className="grid gap-2 border-t border-line pt-4"><h3 className="font-semibold">{c('haveCode')}</h3><JoinForm /></div> : null}
    </section>
  );
}
