import { useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/feedback';
import { Pieces, type Piece } from '@/ui/progress';

type Lesson = Schemas['LessonOut'];

/** One piece for each part of a lesson, as far as it has come. */
export const piecesOf = (lesson: Lesson): Piece[] => lesson.concepts.map((_, i) => (i < lesson.done ? 'done' : i < lesson.done + lesson.parked ? 'parked' : lesson.status === 'active' && i === lesson.done + lesson.parked ? 'now' : 'left'));

/** One lesson and the single thing to do with it next. */
export function LessonRow({ lesson, level = 3 }: { lesson: Lesson; level?: 2 | 3 }) {
  const Heading = `h${level}` as 'h3';
  const { comma, t, minutes, number } = useI18n();
  const start = useStartLesson();
  const total = lesson.concepts.length;
  const active = lesson.status === 'active';
  const finished = lesson.status === 'completed';
  const label = active ? t('study.continue') : finished ? (lesson.parked > 0 ? t('study.onlyParked') : t('study.again')) : t('study.start');
  return (
    <div className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="grid min-w-0 gap-1.5">
        <Heading className="font-title text-lead"><bdi>{lesson.title}</bdi></Heading>
        <p className="text-small text-muted">
          {t('study.concepts', { count: total })}{comma}{t('study.about', { time: minutes(lesson.minutes) })}
          {lesson.exam_hits > 0 ? `${comma}${t('study.inExams', { count: lesson.exam_hits })}` : ''}
        </p>
        {active || finished ? <Pieces pieces={piecesOf(lesson)} label={t('study.progress', { done: number(lesson.done), total: number(total) })} className="max-w-56 pt-1" /> : null}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-self-end">
        {finished && lesson.parked === 0 ? <Chip tone="success">{t('study.completed')}</Chip> : null}
        <Button look={active ? 'primary' : 'quiet'} className="max-sm:flex-1" busy={start.isPending} aria-label={`${label}: ${lesson.title}`}
          onClick={() => start.mutate({ lessonId: lesson.id, onlyParked: finished && lesson.parked > 0 })}>{label}</Button>
      </div>
    </div>
  );
}
