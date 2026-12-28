import { usePlant, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { toConcepts } from '@/plant/from-api';
import { PlantWindow } from '@/plant/plant';
import { Button, LinkButton } from '@/ui/button';
import { Chip } from '@/ui/feedback';
import { Tile } from '@/ui/tile';

/** What a lesson shows once something was answered: a leaf that grows, and the end. The plant is drawn by a file of its own. */
export { LeafGrowth } from '@/plant/growth';

/** `now`: the last step was done on this page, a moment ago. */
export function Summary({ session, now }: { session: Schemas['SessionOut']; now: boolean }) {
  const { t, relativeDay, minutes } = useI18n();
  const s = session.summary!;
  const plant = usePlant(session.subject_id);
  const start = useStartLesson();
  const parked = s.reviews.filter((r) => r.parked);
  return (
    <div className="grid gap-(--gap) pb-12">
      <header data-tone="velvet" data-petal="" className="tile ink-velvet grid items-end gap-6 overflow-hidden px-6 pt-6 @2xl/page:grid-cols-[1fr_auto] @2xl/page:px-10">
        <div className="grid gap-1 self-center @2xl/page:pb-8">
          <h1 className="text-display">{t('study.doneTitle')}</h1>
          <p className="text-lead"><bdi>{session.lesson_title}</bdi></p>
          <p className="text-on-feature-muted">{t('study.doneFirst', { right: s.right_first_time, total: session.track.length })} {s.seconds >= 60 ? t('study.doneTime', { time: minutes(Math.round(s.seconds / 60)) }) : ''}</p>
        </div>
        <PlantWindow subject={plant.data?.subject.title ?? ''} concepts={toConcepts(plant.data?.leaves ?? [])} opening={now} className="mx-auto w-52" />
      </header>
      {parked.length > 0 ? <Tile className="px-6 py-5"><h2 className="mb-2 text-heading">{t('study.parkedTitle')}</h2><ul className="flex flex-wrap gap-2">{parked.map((r) => <li key={r.title}><Chip tone="due"><bdi>{r.title}</bdi></Chip></li>)}</ul></Tile> : null}
      <Tile className="px-6 py-5">
        <h2 className="text-heading">{t('study.reviewsTitle')}</h2>
        <ul className="rule">{s.reviews.map((r) => <li key={r.title} className="flex justify-between gap-4 py-3"><bdi>{r.title}</bdi><span className="text-muted">{relativeDay(r.due_at)}</span></li>)}</ul>
      </Tile>
      <div className="flex flex-wrap gap-2">
        {s.next_lesson && s.next_lesson.status !== 'completed' ? <Button busy={start.isPending} onClick={() => start.mutate({ lessonId: s.next_lesson!.id })}>{t('study.nextLesson')}</Button> : null}
        <LinkButton to="/" look={s.next_lesson ? 'quiet' : 'primary'}>{t('study.toToday')}</LinkButton>
      </div>
    </div>
  );
}
