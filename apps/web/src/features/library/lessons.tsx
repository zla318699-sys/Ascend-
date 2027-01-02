import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Clock3, FileText, FileX2, PenLine, Sprout, Undo2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { api } from '@/api/client';
import { useLessons, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { practiceLink } from '@/features/practice/links';
import { nextPart, wayOn } from '@/features/study/pieces';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { TextArea } from '@/ui/field';
import { Pieces } from '@/ui/progress';
import { Sketch } from '@/ui/sketch';
import { Tile } from '@/ui/tile';
import { useSubject } from './subject';
import { useSource } from './use-source';

const SourceDrawer = lazy(() => import('./source-drawer'));
type Lesson = Schemas['LessonOut'];
const own = words({
  turn: 'عليه الدور', whole: 'خلص', from: 'هتكمّل من «{part}»', starter: 'تمهيدي من ASCEND', general: 'دروس قصيرة كتبها فريق ASCEND. مش مأخوذة من ملفاتك ولا من منهجك، وتقدر تمسحها.', teacher: 'كتبه مدرّسك', lost: 'ملفه مش موجود، فمفيش صفحة ترجعلها', source: 'من ملفك «{title}»', lecture: 'من «{title}»', page: 'صفحة {page}', pages: 'صفحات {from} لـ {to}',
  needs: 'الأحسن قبله:', level: { new: 'لسه', weak: 'محتاج تثبيت' }, parts: 'أجزاء الدرس', here: 'ابدأ من هنا', again: 'ذاكره تاني', is: { done: 'خلصته', parked: 'مؤجّل', now: 'مفتوح دلوقتي', left: 'لسه' },
  edited: 'متعدّل', restore: 'رجّع الأصل', restored: 'الكلام الأصلي رجع.',
}, {
  turn: 'Next', whole: 'Done', from: 'Goes on from “{part}”', starter: 'An introduction by ASCEND', general: 'Short lessons written by the ASCEND team. They are not taken from your files or your curriculum, and you can delete them.', teacher: 'Written by your teacher', lost: 'Its file is gone, so there is no page to go back to', source: 'From your file “{title}”', lecture: 'From “{title}”', page: 'page {page}', pages: 'pages {from} to {to}',
  needs: 'Best after:', level: { new: 'not met yet', weak: 'needs work' }, parts: 'Parts of the lesson', here: 'Start here', again: 'Study it again', is: { done: 'done', parked: 'left for later', now: 'open now', left: 'not yet' },
  edited: 'Changed', restore: 'Put the original back', restored: 'The original words are back.',
});

function EditPart({ part, onSaved }: { part: Schemas['PartOut']; onSaved: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [text, setText] = useState({ explanation: part.explanation, alternative: part.alternative, example: part.example, mnemonic: part.mnemonic });
  const say = useWords(own);
  const save = useMutation({ mutationFn: () => api.patch<Schemas['PartOut']>(`/segments/${part.id}`, text), onSuccess: () => { toast(t('library.edited')); onSaved(); } });
  // What the file or ASCEND said before the first change is kept, and comes back whole.
  const restore = useMutation({ mutationFn: () => api.post<Schemas['PartOut']>(`/segments/${part.id}/restore`), onSuccess: ({ explanation, alternative, example, mnemonic }) => { setText({ explanation, alternative, example, mnemonic }); toast(say('restored')); onSaved(); } });
  const field = (name: keyof typeof text, label: string, rows: number) => <TextArea label={label} rows={rows} maxLength={12000} value={text[name]} onChange={(e) => setText((x) => ({ ...x, [name]: e.target.value }))} />;
  return (
    <details className="border-b border-line last:border-0">
      <summary className="tap flex flex-wrap items-center gap-x-3 font-semibold"><bdi>{part.title}</bdi>{part.edited ? <Chip tone="info">{say('edited')}</Chip> : null}</summary>
      <div className="grid gap-4 pb-5">
        {field('explanation', t('study.explanation'), 5)}{field('alternative', t('study.repairTitle'), 4)}{field('example', t('study.example'), 2)}{field('mnemonic', t('study.mnemonic'), 1)}
        {save.isError || restore.isError ? <ErrorState error={save.error ?? restore.error} /> : null}
        <div className="flex flex-wrap gap-2"><Button look="quiet" busy={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>{part.edited ? <Button look="plain" icon={<Undo2 size={17} aria-hidden />} busy={restore.isPending} onClick={() => restore.mutate()}>{say('restore')}</Button> : null}</div>
      </div>
    </details>
  );
}

function EditLesson({ lessonId, onClose }: { lessonId: string; onClose: () => void }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const lesson = useQuery({ queryKey: ['lesson', lessonId], queryFn: () => api.get<Schemas['LessonDetail']>(`/lessons/${lessonId}`) });
  return (
    <Dialog open onClose={onClose} title={t('library.editLesson')}>
      {lesson.isPending ? <LoadingBlock /> : lesson.isError ? <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} /> : lesson.data.parts.map((p) => <EditPart key={p.id} part={p} onSaved={() => void client.invalidateQueries({ queryKey: ['lesson', lessonId] })} />)}
    </Dialog>
  );
}

/** Where a lesson comes from. What ASCEND wrote never passes for the learner's own book. */
export function Origin({ lesson: l, onOpen }: { lesson: Lesson; onOpen: (file: string, page: number) => void }) {
  const say = useWords(own);
  const { comma, number } = useI18n();
  const line = 'inline-flex items-center gap-1.5 text-small';
  if (!l.source && l.origin === 'starter') return <span className={cx(line, 'text-muted')}><Sprout size={16} aria-hidden className="shrink-0" />{say('starter')}</span>;
  if (!l.source) return <span className={cx(line, 'text-warning-text')}><FileX2 size={16} aria-hidden className="shrink-0" />{say(l.origin === 'teacher' ? 'teacher' : 'lost')}</span>;
  const { document_id: file, title, first_page: from, last_page: to } = l.source;
  const pages = from ? `${comma}${from === to || !to ? say('page', { page: number(from) }) : say('pages', { from: number(from), to: number(to) })}` : '';
  if (!file) return <span className={cx(line, 'text-muted')}><FileText size={16} aria-hidden className="shrink-0" /><span>{say('lecture', { title })}{pages}</span></span>;
  return <button type="button" onClick={() => onOpen(file, from ?? 1)} className={cx(line, 'tap text-start font-semibold hover:underline')}><FileText size={16} aria-hidden className="shrink-0 text-icon" /><span>{say('source', { title })}{pages}</span></button>;
}

/** The parts of a lesson with how each ended. While none is open, someone may begin at any of them. */
function Parts({ lesson: l, begin }: { lesson: Lesson; begin: ((at: number) => void) | undefined }) {
  const say = useWords(own);
  const { number } = useI18n();
  const mark = { done: <Check size={16} aria-hidden />, parked: <Clock3 size={16} aria-hidden />, now: <span aria-hidden className="size-2 rounded-full bg-current" />, left: null } as const;
  return (
    <details className="group/parts">
      <summary className="tap inline-flex cursor-pointer list-none items-center gap-1.5 text-small font-semibold [&::-webkit-details-marker]:hidden">{say('parts')}<span className="font-normal text-muted">({number(l.concepts.length)})</span><ChevronDown size={16} aria-hidden className="transition-transform duration-(--motion-calm) group-open/parts:rotate-180" /></summary>
      <ol aria-label={say('parts')} className="rule">
        {l.concepts.map((title, i) => {
          const state = l.states[i] ?? 'left';
          return (
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <span className={cx('grid size-7 shrink-0 place-items-center rounded-full border-2 text-small', state === 'done' ? 'border-primary bg-primary text-on-primary' : state === 'now' ? 'border-accent text-accent' : state === 'parked' ? 'border-warning text-warning-text' : 'border-line-strong text-muted')}>{mark[state] ?? number(i + 1)}</span>
              <span className="min-w-0 flex-[1_1_8rem]"><bdi>{title}</bdi><span className="block text-micro text-muted">{say(`is.${state}`)}</span></span>
              {begin ? <Button look="plain" className="text-small" aria-label={`${say(state === 'done' ? 'again' : 'here')}: ${title}`} onClick={() => begin(i)}>{say(state === 'done' ? 'again' : 'here')}</Button> : null}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

function Stop({ lesson: l, at, lead, learns, onSource, onEdit }: { lesson: Lesson; at: number; lead: boolean; learns: boolean; onSource: (file: string, page: number) => void; onEdit: (() => void) | undefined }) {
  const { comma, t, minutes, number } = useI18n();
  const say = useWords(own);
  const start = useStartLesson();
  const whole = l.status === 'completed' && l.parked === 0;
  const label = wayOn(l);
  const next = nextPart(l);
  const needs = l.needs.filter((n) => n.lesson_id !== l.id);
  return (
    <Tile className="grid grid-cols-1 gap-x-4 gap-y-2 p-4 @3xl/page:grid-cols-[minmax(0,1fr)_auto] @3xl/page:p-5" {...(lead ? { 'aria-current': 'step' as const } : {})}>
      <div className="grid min-w-0 grid-cols-1 gap-1.5">
        <div className="flex items-start gap-3 tiny:flex-col tiny:gap-1.5">
          <span aria-hidden className={cx('mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border-2 text-small tabular-nums', whole ? 'border-primary bg-primary text-on-primary' : lead ? 'border-accent bg-accent text-on-accent' : 'border-line-strong text-muted')}>{whole ? <Check size={18} /> : number(at + 1)}</span>
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-1 tiny:w-full">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="min-w-0 font-title text-lead wrap-anywhere"><bdi>{l.title}</bdi></h2>{whole ? <Chip tone="success">{say('whole')}</Chip> : lead ? <Chip tone="due">{say('turn')}</Chip> : null}</div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5"><p className="text-small text-muted">{t('study.about', { time: minutes(l.minutes) })}{comma}{t('study.concepts', { count: l.concepts.length })}{l.exam_hits > 0 ? `${comma}${t('study.inExams', { count: l.exam_hits })}` : ''}</p><Origin lesson={l} onOpen={onSource} /></div>
            {l.status === 'new' ? null : <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><Pieces pieces={l.states} label={t('study.progress', { done: number(l.done), total: number(l.concepts.length) })} className="max-w-56 min-w-32 flex-[1_1_8rem] py-1 tiny:min-w-0" />{l.status === 'active' && next !== null ? <p className="text-small">{say('from', { part: l.concepts[next]! })}</p> : null}</div>}
          </div>
        </div>
        {needs.length > 0 && l.status === 'new' ? <p className="ps-11 text-small text-muted">{say('needs')} {needs.slice(0, 3).map((n, i) => <span key={n.concept_id}>{i > 0 ? comma : ''}<bdi className="text-ink">{n.title}</bdi> ({say(`level.${n.level}`)})</span>)}</p> : null}
      </div>
      {learns ? <div className="flex flex-wrap items-start gap-2 @3xl/page:justify-self-end"><Button look={lead ? 'primary' : 'quiet'} className="@max-3xl/page:flex-1" busy={start.isPending && start.variables.at === undefined} aria-label={`${t(label)}: ${l.title}`} onClick={() => start.mutate({ lessonId: l.id, onlyParked: label === 'study.onlyParked' })}>{t(label)}</Button></div> : null}
      <div className="flex flex-wrap items-start justify-between gap-x-4 @3xl/page:col-span-2"><div className="min-w-0 flex-[1_1_9rem] has-[details[open]]:basis-full"><Parts lesson={l} begin={learns && !l.session_id ? (i) => start.mutate({ lessonId: l.id, at: i }) : undefined} /></div>
        {onEdit ? <Button look="plain" className="text-small font-normal" icon={<PenLine size={16} aria-hidden />} aria-label={`${t('library.editLesson')}: ${l.title}`} onClick={onEdit}>{t('library.editLesson')}</Button> : null}</div>
    </Tile>
  );
}

/** The lessons in the order that they stand on each other. One of them is next, and each says where it comes from and where someone stopped. */
export function Lessons() {
  const { t } = useI18n();
  const say = useWords(own);
  const { subject, manage } = useSubject();
  const { permissions } = useAccount();
  const lessons = useLessons(subject.id);
  const source = useSource();
  const [editing, setEditing] = useState<string | null>(null);
  if (lessons.isPending) return <LoadingBlock lines={4} />;
  if (lessons.isError) return <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />;
  if (lessons.data.length === 0) return <EmptyState drawing={<Sketch name="stack" show />} title={t('library.lessonsNone')} hint={t('library.lessonsNoneHint')} />;
  const learns = permissions.includes('learn');
  const lead = learns ? lessons.data.find((l) => l.session_id) ?? lessons.data.find((l) => l.status !== 'completed') : undefined;
  return (
    <div className="grid grid-cols-1 gap-5">
      {subject.origin === 'starter' && !lessons.data.some((l) => l.source) ? <Notice tone="info">{say('general')}</Notice> : null}
      {/* The line between two lessons is the way from one to the next. */}
      <ol className="grid grid-cols-1 gap-(--gap)">
        {lessons.data.map((l, i) => <li key={l.id} data-state={l.status} className="relative min-w-0 not-last:after:absolute not-last:after:start-8 not-last:after:top-full not-last:after:h-(--gap) not-last:after:w-0.5 not-last:after:bg-line-strong"><Stop lesson={l} at={i} lead={l === lead} learns={learns} onSource={(file, page) => source.open(file, page)} onEdit={manage ? () => setEditing(l.id) : undefined} /></li>)}
      </ol>
      {lessons.data.some((l) => l.done > 0) ? <LinkButton look="quiet" className="w-fit" to={practiceLink(subject.id)}>{t('study.practice')}</LinkButton> : null}
      {editing ? <EditLesson lessonId={editing} onClose={() => setEditing(null)} /> : null}
      <Suspense fallback={null}><SourceDrawer manage={manage} /></Suspense>
    </div>
  );
}
