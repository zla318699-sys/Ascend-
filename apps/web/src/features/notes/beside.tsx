import { useQuery } from '@tanstack/react-query';
import { Blocks, FileText, GraduationCap, Lightbulb, Link2, Unlink } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useSource } from '@/features/library/use-source';
import { useCatalogue } from '@/features/search/catalogue';
import { createIndex, fromCatalogue, type Found } from '@/features/search/engine';
import { simOf } from '@/features/studio/registry';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import type { KeptNote } from '@/store/shelf';
import { Button, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { SearchField } from '@/ui/search-field';
import { useShelf } from './live';
import type { Patch } from './sync';
import { noteWords } from './words';

type About = NonNullable<KeptNote['about']>;
const line = 'tap inline-flex min-w-0 items-center gap-1.5 text-start text-small font-semibold hover:underline';

/** Finds an idea or a file by its name. A file is linked at a page. */
function Tie({ note, onTie, onClose }: { note: KeptNote; onTie: (patch: Patch) => void; onClose: () => void }) {
  const say = useWords(noteWords);
  const { comma } = useI18n();
  const names = useCatalogue(useShelf());
  const index = useMemo(() => createIndex(fromCatalogue(names ?? [])), [names]);
  const [text, setText] = useState('');
  const [file, setFile] = useState<Found | null>(null);
  const [page, setPage] = useState('1');
  const subject = new Map((names ?? []).filter((n) => n.kind === 'subject').map((n) => [n.id, n.title]));
  const found = index.find(text, { kinds: ['concept', 'document'], most: 12 });
  const number = Math.trunc(Number(page));
  const tie = (about: About, subjectId: string | null) => { onTie({ about, ...(subjectId ? { subject_id: subjectId } : {}) }); onClose(); };
  return (
    <Dialog open onClose={onClose} title={say(note.about ? 'retie' : 'tie')}>
      {file ? (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (number >= 1) tie({ kind: 'page', id: file.id, page: number, step: null }, file.subject_id); }}>
          <p className="flex items-center gap-2 font-semibold"><FileText size={18} aria-hidden /><bdi>{file.title}</bdi></p>
          <TextField label={say('tiePage')} type="number" inputMode="numeric" min={1} max={99999} value={page} onChange={(e) => setPage(e.target.value)} />
          <Button type="submit" className="w-fit" disabled={!(number >= 1)}>{say('tieSave')}</Button>
        </form>
      ) : <>
        <SearchField label={say('tieFind')} value={text} onChange={setText} />
        {text.trim() && found.length === 0 ? <p role="status" className="text-small text-muted">{say('tieNone')}</p> : null}
        <ul className="rule empty:hidden">{found.map((f) => (
          <li key={f.key}><button type="button" onClick={() => (f.kind === 'document' ? setFile(f) : tie({ kind: 'concept', id: f.id, page: null, step: null }, f.subject_id))} className="tap flex w-full items-center gap-3 py-2 text-start hover:bg-sunken">
            {f.kind === 'document' ? <FileText size={18} aria-hidden className="shrink-0 text-icon" /> : <Lightbulb size={18} aria-hidden className="shrink-0 text-icon" />}
            <span className="min-w-0 flex-1"><bdi className="font-semibold">{f.title}</bdi><span className="block text-small text-muted">{say(f.kind === 'document' ? 'tieDocument' : 'tieConcept')}{f.subject_id && subject.has(f.subject_id) ? <>{comma}<bdi>{subject.get(f.subject_id)}</bdi></> : null}</span></span>
          </button></li>
        ))}</ul>
        {note.about ? <Button look="plain" className="w-fit" icon={<Unlink size={17} aria-hidden />} onClick={() => { onTie({ about: null }); onClose(); }}>{say('untie')}</Button> : null}
      </>}
    </Dialog>
  );
}

/** What a note was written beside, as the way back to it, and the button that links it to something else. */
export function Beside({ note, onTie }: { note: KeptNote; onTie: (patch: Patch) => void }) {
  const say = useWords(noteWords);
  const { locale, number } = useI18n();
  const names = useCatalogue(useShelf());
  const source = useSource();
  const [tying, setTying] = useState(false);
  const about = note.about;
  const file = useQuery({ queryKey: ['document', about?.id], queryFn: () => api.get<Schemas['DocumentOut']>(`/documents/${about!.id}`), enabled: about?.kind === 'page', retry: false });
  const lesson = note.lesson_id ? names?.find((n) => n.kind === 'lesson' && n.id === note.lesson_id) : undefined;
  let what: ReactNode = null;
  if (about?.kind === 'sim') {
    const sim = simOf(about.id);
    if (sim) what = <Link to={`/studio/${sim.id}?step=${(about.step ?? 0) + 1}`} className={line}><Blocks size={17} aria-hidden className="shrink-0" />{say('besideSim', { title: sim.title[locale === 'ar' ? 0 : 1], step: number((about.step ?? 0) + 1) })}</Link>;
  } else if (about?.kind === 'concept') {
    const idea = names?.find((n) => n.kind === 'concept' && n.id === about.id);
    if (idea) what = <Link to={`/library/${idea.subject_id}/map?concept=${idea.id}`} className={line}><Lightbulb size={17} aria-hidden className="shrink-0" />{say('besideConcept', { title: idea.title })}</Link>;
  } else if (about?.kind === 'page') {
    const title = file.data?.title ?? names?.find((n) => n.kind === 'document' && n.id === about.id)?.title;
    if (title) what = <button type="button" onClick={() => source.open(about.id, about.page ?? 1)} className={line}><FileText size={17} aria-hidden className="shrink-0" />{say('besidePage', { title, page: number(about.page ?? 1) })}</button>;
  } else if (lesson) what = <Link to={`/library/${lesson.subject_id}/lessons`} className={line}><GraduationCap size={17} aria-hidden className="shrink-0" />{say('besideLesson', { title: lesson.title })}</Link>;
  return (
    <>
      <span className="flex min-w-0 flex-wrap items-center gap-x-1.5">
        {what || about ? <><span className="text-small text-muted">{say('about')}</span>{what ?? <span className="text-small text-muted">{say('besideGone')}</span>}<IconButton label={say(about ? 'retie' : 'tie')} onClick={() => setTying(true)}><Link2 size={17} aria-hidden /></IconButton></>
          : <Button look="plain" className="text-small" icon={<Link2 size={17} aria-hidden />} onClick={() => setTying(true)}>{say('tie')}</Button>}
      </span>
      {tying ? <Tie note={note} onTie={onTie} onClose={() => setTying(false)} /> : null}
    </>
  );
}
