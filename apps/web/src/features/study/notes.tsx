import { ExternalLink, X } from 'lucide-react';
import { lazy, Suspense, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { newId } from '@/api/id';
import { Kept } from '@/features/notes/kept';
import { startNote, useCarry, useLastKeys, useShelf } from '@/features/notes/live';
import { treeOf } from '@/features/notes/sync';
import { noteWords } from '@/features/notes/words';
import { useWriting } from '@/features/notes/writing';
import { openPalette } from '@/features/search/open';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { useLive, type KeptNote } from '@/store/shelf';
import { IconButton } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import { LoadingBlock, Skeleton } from '@/ui/feedback';

const NoteEditor = lazy(() => import('@/features/notes/editor'));

function Page({ lesson, note }: { lesson: { id: string; subject: string; title: string }; note: KeptNote | undefined }) {
  const { t } = useI18n();
  const say = useWords(noteWords);
  const navigate = useNavigate();
  const shelf = useShelf();
  const { state, soon, write } = useCarry();
  const keys = useLastKeys();
  // The first words make the note. After that it is always the same one.
  const id = useRef(note?.id ?? newId());
  const made = useRef(Boolean(note));
  const seen = useRef(note?.origin ?? 0);
  const first = { title: lesson.title, lesson_id: lesson.id, subject_id: lesson.subject };
  const { put, writing } = useWriting(async (patch) => {
    if (made.current) id.current = await write(id.current, patch, seen.current);
    else { made.current = true; await startNote(shelf, { id: id.current, ...first, segment_id: null, ...patch }); }
    soon();
  }, { hold: (patch) => keys(id.current).hold(patch, made.current ? undefined : first), letGo: () => keys(id.current).letGo() }, note?.edit);
  return (
    <div className="grid grid-cols-1 content-start gap-2">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3"><Kept note={note} carrying={state} writing={writing} />{note ? <Link to={`/notes/${note.id}`} aria-label={say('whole')} title={say('whole')} className="tap grid place-items-center text-icon-muted hover:text-icon"><ExternalLink size={18} aria-hidden /></Link> : null}</div>
      <Suspense fallback={<Skeleton className="h-[40dvh]" />}>
        <NoteEditor small doc={note?.doc ?? treeOf('')} label={t('study.notes')} onChange={put}
          onSelection={{ onAsk: (q) => void navigate(`/ask?q=${encodeURIComponent(q.slice(0, 400))}`), onSearch: openPalette }} />
      </Suspense>
    </div>
  );
}

/** What someone writes beside a lesson. It is the same note as in their notes, with all of its form, and it needs no connection. */
export default function Notes({ lesson, onClose }: { lesson: { id: string; subject: string; title: string }; onClose?: () => void }) {
  const { t } = useI18n();
  const say = useWords(noteWords);
  const shelf = useShelf();
  const here = useLive(async () => (await shelf.notes.where('lesson_id').equals(lesson.id).toArray()).filter((n) => n.state !== 'removed').sort((a, b) => b.updated_at.localeCompare(a.updated_at)), [shelf, lesson.id]);
  // Which one it is must not change while someone writes in it: the original before a copy, and then the first by its id.
  const own = here?.filter((n) => !n.segment_id).sort((a, b) => Number(a.copy ?? false) - Number(b.copy ?? false) || a.id.localeCompare(b.id))[0];
  const linked = here?.filter((n) => n.segment_id) ?? [];
  return (
    <div className="grid grid-cols-1 content-start gap-3">
      {onClose ? <div className="flex items-center justify-between"><h2 className="font-semibold">{t('study.notes')}</h2><IconButton label={t('common.close')} onClick={onClose}><X size={20} aria-hidden /></IconButton></div> : null}
      {/* It starts again only when another device's words arrive, and not when the first words make the note. */}
      {here ? <Page key={`${lesson.id}-${own?.origin ?? 0}`} lesson={lesson} note={own} /> : <LoadingBlock lines={3} />}
      <p className="text-small text-muted">{say('lessonHint')}</p>
      {linked.length > 0 ? <ul className="rule">{linked.map((n) => <li key={n.id} className="py-2.5"><p dir={dirOf(n.body)} className="text-small whitespace-pre-line">{n.body}</p></li>)}</ul> : null}
    </div>
  );
}
