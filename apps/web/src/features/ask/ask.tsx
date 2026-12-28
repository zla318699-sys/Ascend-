import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, MessagesSquare, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { fits, normalise } from '@/features/search/arabic';
import { SearchField } from '@/ui/search-field';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { dirWritten } from '@/ui/direction';
import { Confirm, Dialog } from '@/ui/dialog';
import { PageProblem } from '@/app/problem';
import { ErrorState, Held, LoadingBlock, Notice } from '@/ui/feedback';
import { InlineSelect } from '@/ui/field';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { staysBelow } from '@/ui/stays';
import { useLeaving } from '@/ui/moves';
import { Tile } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { Riding } from '@/ui/working';
import { Thread } from './answer';
import { useTalk } from './talk';
import { prefWords } from '@/features/settings/settings-words';

const own = words({
  find: 'دوّر في محادثاتك', none: 'مفيش محادثة فيها الكلام ده', empty: 'لسه ما سألتش. أول سؤال هيتحفظ هنا.', same: 'ورّيني {count} زيها', fold: 'خبّي اللي زيها',
}, {
  find: 'Search your talks', none: 'No talk has these words', empty: 'Nothing asked yet. Your first question will be kept here.', same: 'Show {count} like it', fold: 'Hide those like it',
});
type Brief = Schemas['ConversationOut'];

/** The same question asked again stands under the latest one, so that seven of them are one line and not seven. */
function gathered(talks: Brief[]): Brief[][] {
  const groups = new Map<string, Brief[]>();
  for (const x of talks) { const key = `${x.subject_id}:${normalise(x.title).trim()}`; groups.set(key, [...(groups.get(key) ?? []), x]); }
  return [...groups.values()];
}

function Talks({ onPick }: { onPick?: () => void }) {
  const { t, number, relativeDay } = useI18n();
  const say = useWords(own);
  const client = useQueryClient();
  const navigate = useNavigate();
  const { talkId } = useParams();
  const [removing, setRemoving] = useState<Brief | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const talks = useQuery({ queryKey: ['talks'], queryFn: () => api.get<Brief[]>('/tutor/conversations') });
  const [leaves, leave] = useLeaving(() => void client.invalidateQueries({ queryKey: ['talks'] }));
  const remove = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/tutor/conversations/${id}`),
    onSuccess: (_, id) => { setRemoving(null); leave(id); if (id === talkId) void navigate('/ask', { replace: true }); },
  });
  if (talks.isPending) return <LoadingBlock lines={3} />;
  if (talks.isError) return <ErrorState error={talks.error} onRetry={() => void talks.refetch()} />;
  const all = talks.data.filter((x) => x.title);
  if (all.length === 0) return <p className="text-small text-muted">{say('empty')}</p>;
  const fit = fits(query);
  const groups = gathered(all.filter((x) => fit(x.title)));
  const row = (x: Brief) => (
    <div className={cx('flex items-center', leaves(x.id))}>
      <NavLink to={`/ask/${x.id}`} onClick={onPick} className={({ isActive }) => cx('tap grid min-w-0 flex-1 content-center rounded-control px-3 py-1.5 no-underline', isActive ? 'well font-semibold' : 'hover:bg-sunken')}><bdi className="truncate">{x.title}</bdi><span className="text-micro font-normal text-muted">{relativeDay(x.updated_at)}</span></NavLink>
      <IconButton label={`${t('ask.deleteTalk')}: ${x.title}`} onClick={() => setRemoving(x)}><Trash2 size={17} aria-hidden /></IconButton>
    </div>
  );
  return (
    <>
      {all.length > 3 ? <SearchField label={say('find')} value={query} onChange={setQuery} className="mb-3" /> : null}
      <ul aria-label={t('ask.talks')} className="grid gap-0.5">
        {groups.map(([latest, ...rest]) => {
          const shown = open.has(latest!.id) || rest.some((x) => x.id === talkId);
          return (
            <li key={latest!.id}>
              {row(latest!)}
              {rest.length > 0 ? <button type="button" aria-expanded={shown} onClick={() => setOpen((x) => { const next = new Set(x); if (!next.delete(latest!.id)) next.add(latest!.id); return next; })} className="plain tap rounded-control px-3 text-micro text-muted hover:text-ink">{shown ? say('fold') : say('same', { count: number(rest.length) })}</button> : null}
              {shown && rest.length > 0 ? <ul className="ms-3 grid gap-0.5 border-s border-line ps-1">{rest.map((x) => <li key={x.id}>{row(x)}</li>)}</ul> : null}
            </li>
          );
        })}
      </ul>
      {groups.length === 0 ? <p role="status" className="px-3 text-small text-muted">{say('none')}</p> : null}
      <p className="pt-3 text-small text-muted">{t('ask.private')}</p>
      <Confirm open={removing !== null} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing!.id)} busy={remove.isPending} title={t('ask.deleteTalk')} body={removing?.title ?? ''} action={t('ask.deleteTalk')} />
    </>
  );
}

export function Ask() {
  const { talkId } = useParams();
  const { comma, t } = useI18n();
  const pr = useWords(prefWords);
  const wide = useWide();
  const navigate = useNavigate();
  // A question that was picked somewhere else is put in the field. Sending it stays the learner's own step.
  const [params] = useSearchParams();
  const [subject, setSubject] = useState('');
  const [list, setList] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const subjects = useSubjects();
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<Schemas['AiStatus']>('/ai/status'), staleTime: Infinity });
  // While a paper is open nothing is answered here. That is said before anyone writes, with the way back to the paper.
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Schemas['ExamOut'][]>('/exams') });
  const paper = exams.data?.find((e) => e.status === 'running');
  const plant = usePlant(talkId ? undefined : subject || subjects.data?.[0]?.id);
  const { talk, send, ask, text, setText, messages, waiting } = useTalk({ id: talkId, subject: subject || null, first: params.get('q')?.slice(0, 2000) ?? '', onMade: (id) => void navigate(`/ask/${id}`, { replace: true }) });
  const count = messages.length + (send.isPending ? 1 : 0);
  useEffect(() => { if (count > 0) end.current?.scrollIntoView({ block: 'end' }); }, [count]);
  const about = talk.data?.subject_id ? subjects.data?.find((s) => s.id === talk.data.subject_id)?.title : null;
  const fresh = !talkId && !send.isPending;
  if (talkId && talk.isError) return <PageProblem error={talk.error} onRetry={() => void talk.refetch()} />;
  return (
    <div className="grid items-start gap-(--gap) lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="-mb-8 flex min-h-[calc(100dvh-9rem)] flex-col gap-6 lg:mb-0 lg:min-h-[calc(100dvh-4rem)]">
        <PageHead thing="lens" title={t('ask.title')} hint={<Held known={!talk.isLoading && !(talkId && subjects.isLoading)} lines={[1, 1]}>{about ? <>{t('ask.about')} <bdi>{about}</bdi></> : t('ask.hint')}</Held>}
          action={wide && !talkId ? undefined : <div className="flex gap-1">{talkId ? <IconButton label={t('ask.newTalk')} onClick={() => { void navigate('/ask'); box.current?.focus(); }}><Plus size={22} aria-hidden /></IconButton> : null}{wide ? null : <IconButton label={t('ask.talks')} onClick={() => setList(true)}><MessagesSquare size={22} aria-hidden /></IconButton>}</div>}>
          <p className="measure text-small text-muted"><Held known={!ai.isPending} lines={[2, 1]}>{ai.data ? (ai.data.available ? pr('aiOn', { names: ai.data.providers.map((p) => p.name).join(comma) }) : t('ask.noModel')) : null}</Held></p>
        </PageHead>
        {paper ? <Notice tone="info" action={<LinkButton look="plain" to={`/exams/attempt/${paper.attempt_id}`}>{t('exam.resume')}</LinkButton>}>{t('ask.examOpen')}</Notice> : null}
        {fresh ? (
          <div className="my-auto grid grid-cols-1 gap-(--gap)">
            {subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} /> : null}
            {subjects.data?.length === 0 ? <Tile className="grid justify-items-start gap-3 p-6"><h2 className="text-heading">{t('ask.noFiles')}</h2><p className="measure text-muted">{t('ask.noFilesHint')}</p><LinkButton to="/library">{t('today.emptyAction')}</LinkButton></Tile> : null}
            {plant.data && plant.data.leaves.length > 0 && !exams.isPending && !paper ? (
              <div className="grid grid-cols-1 justify-items-center gap-3 text-center"><Sketch name="query" show className="w-44 max-w-full" /><h2 className="text-lead font-semibold">{t('ask.starters')}</h2><ul className="flex flex-wrap justify-center gap-2.5">{plant.data.leaves.slice(0, 3).map((l) => { const q = t('ask.starter', { title: l.title }); return <li key={l.concept_id}><Button look="quiet" className="font-normal" onClick={() => ask(q)}><bdi>{q}</bdi></Button></li>; })}</ul></div>
            ) : null}
          </div>
        ) : null}
        {talkId && talk.isPending ? <LoadingBlock lines={4} /> : null}
        <Thread messages={messages} where={about ?? t('ask.all')} waiting={waiting} />
        {send.isError ? <ErrorState error={send.error} onRetry={() => ask(text)} /> : null}
        <div ref={end} />
        <form ref={staysBelow} data-composer className="sticky bottom-[calc(var(--floor,0px)+0.75rem)] z-10 mt-auto pt-4 lg:bottom-3" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <div className="pane ink-room relative grid gap-1 rounded-tile p-2 focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-focus">
            <Riding on={send.isPending} />
            {/* The line for the subject keeps its place until the subjects are here, so the field stays under the finger. */}
            {fresh && (subjects.isPending || (subjects.data?.length ?? 0) > 1) ? <label className={cx(subjects.isPending && 'invisible', "flex min-w-0 flex-wrap items-center gap-2 px-3 pt-1 text-small text-muted")}><span aria-hidden>{t('ask.about')}</span><InlineSelect label={t('ask.about')} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{t('ask.all')}</option>{subjects.data?.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</InlineSelect></label> : null}
            <div className="flex items-end gap-2">
            <textarea ref={box} rows={1} dir={dirWritten(text)} value={text} disabled={paper !== undefined} maxLength={2000} aria-label={t('ask.placeholder')} placeholder={t('ask.placeholder')} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }}
              className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none disabled:cursor-not-allowed" />
            <Button type="submit" aria-label={t('ask.send')} disabled={!text.trim() || paper !== undefined} busy={send.isPending} className="px-3.5"><ArrowUp size={20} aria-hidden /></Button>
            </div>
          </div>
        </form>
      </div>
      {wide ? <Tile className="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto p-4"><h2 className="px-2 pb-3 text-heading">{t('ask.talks')}</h2><Talks /></Tile> : null}
      {list ? <Dialog open onClose={() => setList(false)} title={t('ask.talks')}><Talks onPick={() => setList(false)} /></Dialog> : null}
    </div>
  );
}
