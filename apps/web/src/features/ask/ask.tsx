import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, MessagesSquare, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router';
import { api } from '@/api/client';
import { usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { Button, IconButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Confirm, Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { PageTitle, Prose } from '@/ui/text';
import { useWide } from '@/ui/use-wide';

type Talk = Schemas['ConversationDetail'];
type Message = Schemas['MessageOut'];

function Answer({ message }: { message: Message }) {
  const { t } = useI18n();
  const { method, sources, body } = message;
  if (method === 'exam_open' || method === 'none') return <p className="text-muted">{t(method === 'none' ? 'ask.none' : 'ask.examOpen')}</p>;
  if (method === 'hint') return <div className="grid gap-1"><p className="text-muted">{t('ask.hintLead')}</p><p dir="auto" className="text-lead">{body}</p><SourceLine source={sources[0]} /></div>;
  if (method === 'model') return (
    <div className="grid gap-3"><Prose text={body} /><div><p className="text-small text-muted">{t('ask.model')}</p>{sources.map((s, i) => <SourceLine key={i} source={s} />)}</div></div>
  );
  return (
    <div className="grid gap-3">
      <p className="text-small text-muted">{t('ask.sources')}</p>
      {sources.map((s, i) => <blockquote key={i} className="grid gap-0.5 border-s-2 border-accent ps-4"><p dir="auto" className="measure">{s.quote || body}</p><footer><SourceLine source={s} /></footer></blockquote>)}
    </div>
  );
}

function Bubble({ who, children, quiet }: { who: string; children: React.ReactNode; quiet?: boolean }) {
  return <p className={cx('w-fit max-w-[88%] justify-self-start rounded-tile rounded-ss-[6px] bg-primary-soft px-4 py-2.5 text-on-primary-soft', quiet && 'opacity-70')} dir="auto"><span className="sr-only">{who}: </span>{children}</p>;
}

function Talks({ onPick }: { onPick?: () => void }) {
  const { t, relativeDay } = useI18n();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { talkId } = useParams();
  const [removing, setRemoving] = useState<Schemas['ConversationOut'] | null>(null);
  const talks = useQuery({ queryKey: ['talks'], queryFn: () => api.get<Schemas['ConversationOut'][]>('/tutor/conversations') });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/tutor/conversations/${id}`),
    onSuccess: (_, id) => { setRemoving(null); void client.invalidateQueries({ queryKey: ['talks'] }); if (id === talkId) void navigate('/ask', { replace: true }); },
  });
  if (talks.isPending) return <LoadingBlock lines={3} />;
  if (talks.isError) return <ErrorState error={talks.error} />;
  return (
    <>
      <ul className="grid gap-0.5">
        {talks.data.filter((x) => x.title).map((x) => (
          <li key={x.id} className="flex items-center">
            <NavLink to={`/ask/${x.id}`} onClick={onPick} className={({ isActive }) => cx('tap grid min-w-0 flex-1 content-center rounded-control px-3 py-1.5 no-underline', isActive ? 'bg-sunken font-semibold' : 'hover:bg-sunken')}><bdi className="truncate">{x.title}</bdi><span className="text-micro font-normal text-muted">{relativeDay(x.updated_at)}</span></NavLink>
            <IconButton label={`${t('ask.deleteTalk')}: ${x.title}`} onClick={() => setRemoving(x)}><Trash2 size={17} aria-hidden /></IconButton>
          </li>
        ))}
      </ul>
      <p className="pt-3 text-small text-muted">{t('ask.private')}</p>
      <Confirm open={removing !== null} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing!.id)} busy={remove.isPending} title={t('ask.deleteTalk')} body={removing?.title ?? ''} action={t('ask.deleteTalk')} />
    </>
  );
}

export function Ask() {
  const { talkId } = useParams();
  const { t } = useI18n();
  const wide = useWide();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [subject, setSubject] = useState('');
  const [list, setList] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const subjects = useSubjects();
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<Schemas['AiStatus']>('/ai/status'), staleTime: Infinity });
  const load = (id: string) => ({ queryKey: ['talk', id], queryFn: () => api.get<Talk>(`/tutor/conversations/${id}`) });
  const talk = useQuery({ ...load(talkId ?? ''), enabled: Boolean(talkId) });
  const plant = usePlant(talkId ? undefined : subject || subjects.data?.[0]?.id);
  const send = useMutation({
    mutationFn: async (body: string) => {
      const id = talkId ?? (await api.post<Talk>('/tutor/conversations', { subject_id: subject || null })).id;
      await api.post<Message>(`/tutor/conversations/${id}/messages`, { body });
      // The question stays on screen until the whole talk is here.
      await client.fetchQuery({ ...load(id), staleTime: 0 });
      return id;
    },
    onSuccess: (id) => { void client.invalidateQueries({ queryKey: ['talks'] }); if (id !== talkId) void navigate(`/ask/${id}`, { replace: true }); },
    onError: (_, body) => setText((now) => now || body),
  });
  const ask = (body: string) => { if (body.trim() && !send.isPending) { setText(''); send.mutate(body.trim()); } };
  const messages = talkId ? talk.data?.messages ?? [] : [];
  const count = messages.length + (send.isPending ? 1 : 0);
  useEffect(() => { if (count > 0) end.current?.scrollIntoView({ block: 'end' }); }, [count]);
  const about = talk.data?.subject_id ? subjects.data?.find((s) => s.id === talk.data.subject_id)?.title : null;
  const fresh = !talkId && !send.isPending;
  return (
    <div className="grid gap-x-10 lg:grid-cols-[1fr_17rem]">
      <div className="-mb-8 flex min-h-[calc(100dvh-6.5rem)] flex-col gap-6 lg:mb-0 lg:min-h-[calc(100dvh-7rem)]">
        <PageTitle title={t('ask.title')} hint={about ? <>{t('ask.about')} <bdi>{about}</bdi></> : t('ask.hint')} action={<div className="flex gap-1">{wide ? null : <IconButton label={t('ask.talks')} onClick={() => setList(true)}><MessagesSquare size={22} aria-hidden /></IconButton>}{talkId ? <IconButton label={t('ask.newTalk')} onClick={() => { void navigate('/ask'); box.current?.focus(); }}><Plus size={22} aria-hidden /></IconButton> : null}</div>} />
        {fresh ? (
          <div className="grid max-w-xl gap-5">
            {subjects.data && subjects.data.length > 1 ? <SelectField label={t('ask.about')} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{t('ask.all')}</option>{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField> : null}
            {plant.data && plant.data.leaves.length > 0 ? (
              <div className="grid gap-2"><h2 className="text-small font-semibold">{t('ask.starters')}</h2><ul className="grid justify-items-start gap-2">{plant.data.leaves.slice(0, 3).map((l) => { const q = t('ask.starter', { title: l.title }); return <li key={l.concept_id}><Button look="quiet" className="font-normal" onClick={() => ask(q)}><bdi>{q}</bdi></Button></li>; })}</ul></div>
            ) : null}
          </div>
        ) : null}
        {talkId && talk.isPending ? <LoadingBlock lines={4} /> : talkId && talk.isError ? <ErrorState error={talk.error} onRetry={() => void talk.refetch()} /> : null}
        <div role="log" aria-label={t('ask.title')} className="grid gap-6">
          {messages.map((m) => (m.role === 'learner' ? <Bubble key={m.id} who={t('ask.you')}>{m.body}</Bubble> : <article key={m.id} className="appear"><span className="sr-only">{t('ask.tutor')}: </span><Answer message={m} /></article>))}
          {send.isPending ? <><Bubble who={t('ask.you')} quiet>{send.variables}</Bubble><p className="breathe text-muted">{t('ask.thinking')}</p></> : null}
        </div>
        {send.isError ? <ErrorState error={send.error} onRetry={() => ask(text)} /> : null}
        <div ref={end} className="scroll-mb-44" />
        <form className="sticky bottom-18 z-10 mt-auto grid gap-1.5 bg-linear-to-t from-page from-80% to-transparent pt-4 pb-2 lg:bottom-0" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <div className="flex items-end gap-2 rounded-tile border border-field-line bg-field p-1.5 focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-focus">
            <textarea ref={box} rows={1} dir={text ? 'auto' : undefined} value={text} maxLength={2000} aria-label={t('ask.placeholder')} placeholder={t('ask.placeholder')} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }}
              className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-subtle" />
            <Button type="submit" aria-label={t('ask.send')} disabled={!text.trim()} busy={send.isPending} className="px-3"><ArrowUp size={20} aria-hidden /></Button>
          </div>
          {ai.data ? <p className="px-2 text-micro text-muted">{ai.data.available ? t('prefs.aiOn', { names: ai.data.providers.map((p) => p.name).join('، ') }) : t('ask.noModel')}</p> : null}
        </form>
      </div>
      {wide ? <aside className="border-s border-line ps-6"><h2 className="pb-3 text-heading">{t('ask.talks')}</h2><Talks /></aside> : null}
      {list ? <Dialog open onClose={() => setList(false)} title={t('ask.talks')}><Talks onPick={() => setList(false)} /></Dialog> : null}
    </div>
  );
}
