import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, BookOpenText, ChevronDown, FileSearch, MessagesSquare, Plus, Quote, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Confirm, Dialog } from '@/ui/dialog';
import { ErrorState, Held, LoadingBlock } from '@/ui/feedback';
import { InlineSelect } from '@/ui/field';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Prose } from '@/ui/text';
import { useLeaving } from '@/ui/moves';
import { Tile } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { Riding, Working } from '@/ui/working';
import { dirOf } from '@/ui/direction';

type Talk = Schemas['ConversationDetail'];
type Message = Schemas['MessageOut'];

const own = words({
  how: 'إزاي وصلت لها', looked: 'دوّرت في {where}', kept: { one: 'لقيت مقطع واحد قريب من سؤالك', two: 'لقيت مقطعين قريبين من سؤالك', few: 'لقيت {count} مقاطع قريبة من سؤالك', many: 'لقيت {count} مقطع قريب من سؤالك', other: 'لقيت {count} مقطع قريب من سؤالك' },
  quoted: 'نقلت الكلام زي ما هو مكتوب، من غير ما أزوّد عليه', phrased: 'نموذج لغوي صاغها من المقاطع دي بس',
}, {
  how: 'How I got there', looked: 'Looked in {where}', kept: { one: 'Found one passage close to your question', other: 'Found {count} passages close to your question' },
  quoted: 'Copied the words as they are written, and added none', phrased: 'A language model phrased it from these passages only',
});

/**
 * How an answer was found, one line that opens. Each step is something that did happen and is in the answer itself.
 * The form follows the Tool Call Card of affectUI (MIT, (c) 2026 Florian Höller), in the parts and inks of ASCEND.
 */
function How({ message, where }: { message: Message; where: string }) {
  const say = useWords(own);
  const { still } = useLook();
  // It may open behind the box that floats above the page, so it is brought into view, once it is as tall as it will be.
  const shown = async (it: HTMLElement) => { await Promise.allSettled(it.getAnimations({ subtree: true }).map((a) => a.finished)); it.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); };
  const steps = [
    { icon: FileSearch, text: say('looked', { where }) },
    { icon: BookOpenText, text: say('kept', { count: message.sources.length }) },
    message.method === 'model' ? { icon: Sparkles, text: say('phrased') } : { icon: Quote, text: say('quoted') },
  ];
  return (
    <details className="group/how scroll-mb-48 text-small text-muted lg:scroll-mb-28" onToggle={(e) => { if (e.currentTarget.open) void shown(e.currentTarget); }}>
      <summary className="tap inline-flex list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">{say('how')}<ChevronDown size={16} aria-hidden className="transition-transform duration-(--motion-calm) group-open/how:rotate-180" /></summary>
      <ol className="grid gap-0 pb-1">{steps.map(({ icon: Icon, text }, i) => (
        <li key={i} className="relative flex items-start gap-3 pb-3 not-last:before:absolute not-last:before:start-[0.84375rem] not-last:before:top-8 not-last:before:bottom-1 not-last:before:w-px not-last:before:bg-line-strong">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-icon"><Icon size={15} aria-hidden /></span><bdi className="pt-0.5">{text}</bdi>
        </li>
      ))}</ol>
    </details>
  );
}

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

function Answer({ message, where }: { message: Message; where: string }) {
  const { t } = useI18n();
  const { method, sources, body } = message;
  if (method === 'exam_open' || method === 'none') return <p className="text-muted">{t(method === 'none' ? 'ask.none' : 'ask.examOpen')}</p>;
  if (method === 'hint') return <div className="grid gap-1"><p className="text-muted">{t('ask.hintLead')}</p><p dir={dirOf(body)} className="text-lead">{body}</p><SourceLine source={sources[0]} /></div>;
  if (method === 'model') return (
    <div className="grid gap-3"><Prose text={body} /><div className="grid gap-2"><p className="text-small text-muted">{t('ask.model')}</p><Pages sources={sources} body="" /></div><How message={message} where={where} /></div>
  );
  return <div className="grid gap-3"><p className="text-small text-muted">{t('ask.sources')}</p><Pages sources={sources} body={body} /><How message={message} where={where} /></div>;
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
  const [leaves, leave] = useLeaving(() => void client.invalidateQueries({ queryKey: ['talks'] }));
  const remove = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/tutor/conversations/${id}`),
    onSuccess: (_, id) => { setRemoving(null); leave(id); if (id === talkId) void navigate('/ask', { replace: true }); },
  });
  if (talks.isPending) return <LoadingBlock lines={3} />;
  if (talks.isError) return <ErrorState error={talks.error} />;
  return (
    <>
      <ul className="grid gap-0.5">
        {talks.data.filter((x) => x.title).map((x) => (
          <li key={x.id} className={cx('flex items-center', leaves(x.id))}>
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
        <PageHead thing="lens" word="Ask" title={t('ask.title')} hint={<Held known={!talk.isLoading && !(talkId && subjects.isLoading)} lines={[1, 1]}>{about ? <>{t('ask.about')} <bdi>{about}</bdi></> : t('ask.hint')}</Held>}
          corner={wide && !talkId ? undefined : <div className="flex gap-2">{talkId ? <IconButton label={t('ask.newTalk')} onClick={() => { void navigate('/ask'); box.current?.focus(); }}><Plus size={22} aria-hidden /></IconButton> : null}{wide ? null : <IconButton label={t('ask.talks')} onClick={() => setList(true)}><MessagesSquare size={22} aria-hidden /></IconButton>}</div>}>
          <p className="measure text-small text-muted">{ai.data ? (ai.data.available ? t('prefs.aiOn', { names: ai.data.providers.map((p) => p.name).join(comma) }) : t('ask.noModel')) : '…'}</p>
        </PageHead>
        {fresh ? (
          <div className="my-auto grid grid-cols-1 gap-(--gap)">
            {subjects.data?.length === 0 ? <Tile className="grid justify-items-start gap-3 p-6"><h2 className="text-heading">{t('ask.noFiles')}</h2><p className="measure text-muted">{t('ask.noFilesHint')}</p><LinkButton to="/library">{t('today.emptyAction')}</LinkButton></Tile> : null}
            {plant.data && plant.data.leaves.length > 0 ? (
              <div className="grid justify-items-center gap-3 text-center"><Sketch name="query" show className="w-44" /><h2 className="text-lead font-semibold">{t('ask.starters')}</h2><ul className="flex flex-wrap justify-center gap-2.5">{plant.data.leaves.slice(0, 3).map((l) => { const q = t('ask.starter', { title: l.title }); return <li key={l.concept_id}><Button look="quiet" className="font-normal" onClick={() => ask(q)}><bdi>{q}</bdi></Button></li>; })}</ul></div>
            ) : null}
          </div>
        ) : null}
        {talkId && talk.isPending ? <LoadingBlock lines={4} /> : talkId && talk.isError ? <ErrorState error={talk.error} onRetry={() => void talk.refetch()} /> : null}
        <div role="log" aria-label={t('ask.title')} className="grid gap-6">
          {messages.map((m) => (m.role === 'learner' ? <Bubble key={m.id} who={t('ask.you')}>{m.body}</Bubble> : <article key={m.id} className="appear"><span className="sr-only">{t('ask.tutor')}: </span><Answer message={m} where={about ?? t('ask.all')} /></article>))}
          {send.isPending ? <><Bubble who={t('ask.you')} quiet>{send.variables}</Bubble><p role="status" className="flex items-center gap-3 text-muted"><Working doing="searching" /><span className="sheen">{t('ask.thinking')}</span></p></> : null}
        </div>
        {send.isError ? <ErrorState error={send.error} onRetry={() => ask(text)} /> : null}
        <div ref={end} className="scroll-mb-44" />
        <form className="sticky bottom-24 z-10 mt-auto pt-4 lg:bottom-3" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <div className="pane ink-room relative grid gap-1 rounded-tile p-2 focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-focus">
            <Riding on={send.isPending} />
            {fresh && subjects.data && subjects.data.length > 1 ? <label className="flex min-w-0 flex-wrap items-center gap-2 px-3 pt-1 text-small text-muted"><span aria-hidden>{t('ask.about')}</span><InlineSelect label={t('ask.about')} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{t('ask.all')}</option>{subjects.data.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</InlineSelect></label> : null}
            <div className="flex items-end gap-2">
            <textarea ref={box} rows={1} dir={text ? 'auto' : undefined} value={text} maxLength={2000} aria-label={t('ask.placeholder')} placeholder={t('ask.placeholder')} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }}
              className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-subtle" />
            <Button type="submit" aria-label={t('ask.send')} disabled={!text.trim()} busy={send.isPending} className="px-3.5"><ArrowUp size={20} aria-hidden /></Button>
            </div>
          </div>
        </form>
      </div>
      {wide ? <Tile className="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto p-4"><h2 className="px-2 pb-3 text-heading">{t('ask.talks')}</h2><Talks /></Tile> : null}
      {list ? <Dialog open onClose={() => setList(false)} title={t('ask.talks')}><Talks onPick={() => setList(false)} /></Dialog> : null}
    </div>
  );
}
