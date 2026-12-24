import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, MessagesSquare, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Confirm, Dialog } from '@/ui/dialog';
import { ErrorState, Held, LoadingBlock } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Prose } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { dirOf } from '@/ui/direction';

type Talk = Schemas['ConversationDetail'];
type Message = Schemas['MessageOut'];

/** The pages an answer rests on, laid down one after another like sheets on a desk. Each opens at its own place. */
const Pages = ({ sources, body }: { sources: Message['sources']; body: string }) => (
  <ol className="grid gap-2.5">
    {sources.map((s, i) => (
      <li key={i} className="set-down" style={{ animationDelay: `${i * 90}ms` }}>
        <blockquote className="tile ink-room grid gap-1 rounded-tile rounded-ss-[0.4rem] px-5 py-4">{s.quote || body ? <p dir={dirOf(s.quote || body)} className="measure">{s.quote || body}</p> : null}<footer><SourceLine source={s} /></footer></blockquote>
      </li>
    ))}
  </ol>
);

function Answer({ message }: { message: Message }) {
  const { t } = useI18n();
  const { method, sources, body } = message;
  if (method === 'exam_open' || method === 'none') return <p className="text-muted">{t(method === 'none' ? 'ask.none' : 'ask.examOpen')}</p>;
  if (method === 'hint') return <div className="grid gap-1"><p className="text-muted">{t('ask.hintLead')}</p><p dir={dirOf(body)} className="text-lead">{body}</p><SourceLine source={sources[0]} /></div>;
  if (method === 'model') return (
    <div className="grid gap-3"><Prose text={body} /><div className="grid gap-2"><p className="text-small text-muted">{t('ask.model')}</p><Pages sources={sources} body="" /></div></div>
  );
  return <div className="grid gap-3"><p className="text-small text-muted">{t('ask.sources')}</p><Pages sources={sources} body={body} /></div>;
}

function Bubble({ who, children, quiet }: { who: string; children: React.ReactNode; quiet?: boolean }) {
  return <p className={cx('w-fit max-w-[88%] justify-self-start rounded-tile rounded-ss-[6px] bg-primary px-5 py-3 text-on-primary shadow-[var(--control-shadow)]', quiet && 'opacity-75')} dir="auto"><span className="sr-only">{who}: </span>{children}</p>;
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
            <NavLink to={`/ask/${x.id}`} onClick={onPick} className={({ isActive }) => cx('tap grid min-w-0 flex-1 content-center rounded-control px-3 py-1.5 no-underline', isActive ? 'well font-semibold' : 'hover:bg-sunken')}><bdi className="truncate">{x.title}</bdi><span className="text-micro font-normal text-muted">{relativeDay(x.updated_at)}</span></NavLink>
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
  const { comma, t } = useI18n();
  const wide = useWide();
  const client = useQueryClient();
  const navigate = useNavigate();
  // A question that was picked somewhere else is put in the field. Sending it stays the learner's own step.
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get('q')?.slice(0, 2000) ?? '');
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
    <div className="grid items-start gap-(--gap) lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="-mb-8 flex min-h-[calc(100dvh-9rem)] flex-col gap-6 lg:mb-0 lg:min-h-[calc(100dvh-4rem)]">
        <PageHead thing="lens" word="Ask" title={t('ask.title')} hint={<Held known={!talk.isLoading && !(talkId && subjects.isLoading)} lines={[1, 1]}>{about ? <>{t('ask.about')} <bdi>{about}</bdi></> : t('ask.hint')}</Held>} action={wide && !talkId ? null : <div className="flex gap-1">{wide ? null : <IconButton label={t('ask.talks')} onClick={() => setList(true)}><MessagesSquare size={22} aria-hidden /></IconButton>}{talkId ? <IconButton label={t('ask.newTalk')} onClick={() => { void navigate('/ask'); box.current?.focus(); }}><Plus size={22} aria-hidden /></IconButton> : null}</div>}><p className="well px-3.5 py-2 text-small text-muted">{ai.data ? (ai.data.available ? t('prefs.aiOn', { names: ai.data.providers.map((p) => p.name).join(comma) }) : t('ask.noModel')) : '…'}</p></PageHead>
        {fresh ? (
          <div className="grid grid-cols-1 gap-(--gap)">
            {subjects.data?.length === 0 ? <Tile className="grid justify-items-start gap-3 p-6"><h2 className="text-heading">{t('ask.noFiles')}</h2><p className="measure text-muted">{t('ask.noFilesHint')}</p><LinkButton to="/library">{t('today.emptyAction')}</LinkButton></Tile> : null}
            {subjects.data && subjects.data.length > 1 ? <SelectField label={t('ask.about')} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{t('ask.all')}</option>{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField> : null}
            {plant.data && plant.data.leaves.length > 0 ? (
              <div className="grid gap-2.5"><h2 className="text-small font-semibold">{t('ask.starters')}</h2><ul className="flex flex-wrap gap-2.5">{plant.data.leaves.slice(0, 3).map((l) => { const q = t('ask.starter', { title: l.title }); return <li key={l.concept_id}><Button look="quiet" className="font-normal" onClick={() => ask(q)}><bdi>{q}</bdi></Button></li>; })}</ul></div>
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
        <form className="sticky bottom-24 z-10 mt-auto pt-4 lg:bottom-3" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <div className="pane ink-room flex items-end gap-2 rounded-tile p-2 focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-focus">
            <textarea ref={box} rows={1} dir={text ? 'auto' : undefined} value={text} maxLength={2000} aria-label={t('ask.placeholder')} placeholder={t('ask.placeholder')} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }}
              className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-subtle" />
            <Button type="submit" aria-label={t('ask.send')} disabled={!text.trim()} busy={send.isPending} className="px-3.5"><ArrowUp size={20} aria-hidden /></Button>
          </div>
        </form>
      </div>
      {wide ? <Tile className="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto p-4"><h2 className="px-2 pb-3 text-heading">{t('ask.talks')}</h2><Talks /></Tile> : null}
      {list ? <Dialog open onClose={() => setList(false)} title={t('ask.talks')}><Talks onPick={() => setList(false)} /></Dialog> : null}
    </div>
  );
}
