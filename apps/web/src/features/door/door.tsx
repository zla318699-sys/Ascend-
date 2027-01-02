import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import '@/ade/worlds.css';
import { api, ApiError } from '@/api/client';
import { useAdoptMe } from '@/api/session';
import type { Schemas } from '@/api/types';
import { OfflineBanner } from '@/app/backdrop';
import type { Arrival } from '@/app/guard';
import { UpdatePrompt } from '@/app/update-host';
import '@/features/road/letters';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { ErrorState, Notice } from '@/ui/feedback';
import { media } from '@/ui/media';
import { CodeBox, LENGTH } from './code-box';
import { doorWords } from './door-words';
import './door.css';
import { phoneName } from './phone';

type Entry = Schemas['EntryOut'];
/** Says only that this phone has asked, so that the app opens on the answer when it is opened again. */
const ASKED = 'ascend.asked';
const wasAsked = () => { try { return localStorage.getItem(ASKED) !== null; } catch { return false; } };
const setAsked = (yes: boolean) => { try { if (yes) localStorage.setItem(ASKED, '1'); else localStorage.removeItem(ASKED); } catch { /* storage blocked: the code is typed again */ } };
/** How often a phone that waits looks for the answer, in milliseconds. */
const LOOK_EVERY = 15_000;
const picture = (name: string) => media(`/worlds/switching/${name}.webp`);

/** The night of the first world, with one station in it: lit for whoever comes in, and resting for a phone that waits. */
function Night({ lit, children }: { lit: boolean; children: ReactNode }) {
  return (
    <div data-mode="dark" className="door-room">
      <main data-world="switching" className="door">
        <div aria-hidden className="door-scene" data-lit={lit || undefined}>
          <img src={picture('phone')} alt="" fetchPriority="high" className="door-ground" />
          <i className="door-light" />
          <img src={picture(lit ? 'gold-l' : 'dim-l')} alt="" className="door-piece" />
        </div>
        <p className="door-mark" lang="en">ASCEND</p>
        <div className="door-words">{children}</div>
      </main>
      <OfflineBanner />
      <UpdatePrompt />
    </div>
  );
}

function TypeCode({ onEntry }: { onEntry: (entry: Entry) => void }) {
  const say = useWords(doorWords);
  const arrival = useLocation().state as Arrival | null;
  const [code, setCode] = useState('');
  const [none, setNone] = useState(false);
  const enter = useMutation({ mutationFn: async () => api.post<Entry>('/auth/code', { code, phone: await phoneName() }), onSuccess: onEntry });
  const whole = code.length === LENGTH;
  const go = (e: FormEvent) => { e.preventDefault(); if (whole && !enter.isPending) enter.mutate(); };
  return (
    <Night lit>
      <h1>{say('title')}</h1>
      <p className="door-hint">{say('hint')}</p>
      {arrival?.expired ? <Notice tone="info" live>{say('out')}</Notice> : null}
      <form noValidate onSubmit={go}>
        <CodeBox label={say('title')} value={code} onChange={(now) => { setCode(now); if (enter.isError) enter.reset(); }} invalid={enter.isError} />
        {enter.isError ? <ErrorState error={enter.error} /> : null}
        <button type="submit" className="door-gold" disabled={!whole || enter.isPending} aria-busy={enter.isPending}>{say('go')}</button>
      </form>
      <p>{say('yours')}<br />{say('moved')}</p>
      {none ? <div className="door-none"><p>{say('noneHint')}</p><Link to="/signin" state={arrival}>{say('email')}</Link></div> : <button type="button" className="door-link" onClick={() => setNone(true)}>{say('none')}</button>}
    </Night>
  );
}

function Wait({ asked, onEntry, onLost }: { asked: string | null | undefined; onEntry: (entry: Entry) => void; onLost: () => void }) {
  const say = useWords(doorWords);
  const { date, relativeDay, comma } = useI18n();
  const answer = useQuery({ queryKey: ['door'], queryFn: () => api.post<Entry>('/auth/phone'), refetchInterval: LOOK_EVERY, retry: false, gcTime: 0 });
  const { data, error } = answer;
  useEffect(() => { if (data && data.status !== 'waiting') onEntry(data); }, [data, onEntry]);
  useEffect(() => { if (error instanceof ApiError && error.status === 401) onLost(); }, [error, onLost]);
  const at = data?.asked_at ?? asked;
  return (
    <Night lit={false}>
      <h1>{say('waiting')}</h1>
      <p>{say('sent')}<br />{say('kept')}</p>
      <div className="door-asked" role="status"><i aria-hidden /><p><b>{at ? say('asked', { when: `${relativeDay(at)}${comma}${date(at, { hour: 'numeric', minute: '2-digit' })}` }) : say('still')}</b>{at ? <span>{say('still')}</span> : null}</p></div>
      {error && !(error instanceof ApiError && error.status === 401) ? <ErrorState error={error} /> : null}
      <button type="button" className="door-gold" disabled={answer.isFetching} aria-busy={answer.isFetching} onClick={() => void answer.refetch()}>{say('look')}</button>
      <p>{say('old')}<br />{say('alone')}</p>
    </Night>
  );
}

/** Where a learner comes in: a code, and nothing else. On another phone the same code waits here until the owner allows it. */
export function Door() {
  const say = useWords(doorWords);
  const adopt = useAdoptMe();
  const [entry, setEntry] = useState<Entry | null>(() => (wasAsked() ? { status: 'waiting', asked_at: null, me: null } : null));
  const [take] = useState(() => (now: Entry) => {
    setAsked(now.status === 'waiting');
    if (now.status === 'in' && now.me) void adopt(now.me); else setEntry(now);
  });
  const [back] = useState(() => () => { setAsked(false); setEntry(null); });
  if (!entry) return <TypeCode onEntry={take} />;
  if (entry.status === 'waiting') return <Wait asked={entry.asked_at} onEntry={take} onLost={back} />;
  return <Night lit={false}><h1>{say('refused')}</h1><p>{say('refusedHint')}</p><button type="button" className="door-gold" onClick={back}>{say('again')}</button></Night>;
}
