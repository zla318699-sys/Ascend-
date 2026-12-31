import { ArrowUpRight, Plus } from 'lucide-react';
import { useLook } from '@/ade/theme';
import { AdviceAction } from '@/features/advice/advice';
import { Link } from 'react-router';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Count } from '@/ui/motion';
import { Stage } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { LinkTile, Tile, TileHead } from '@/ui/tile';
import { BlockAction, Clock, Method, NoPlan, Steps, useFading, useMore, useStep, useWaits, useWeek, type Home, type HomeProps } from './day';
import { Droop, Journey, Ring, WeekFlower } from './parts';

/**
 * What waits today in one line: the cards, the exam and the time. Each leads to its own page, and none of them is as
 * loud as the step above it. They are in the first window of a phone.
 */
function Strip({ home }: { home: Home }) {
  const { t } = useI18n();
  return (
    <ul aria-label={t('home.strip')} className="t-strip tile ink-room grid grid-cols-3 overflow-hidden tiny:grid-cols-1">
      {useWaits(home).map(({ to, icon: Icon, waits, lead, note }, i) => (
        <li key={to} data-waits={waits || undefined} className={cx('flex min-w-0', i > 0 && 'border-s border-line tiny:border-s-0 tiny:border-t')}>
          <Link to={to} className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-0.5 px-3 py-3 no-underline transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @2xl/page:flex-row @2xl/page:items-center @2xl/page:px-6 @2xl/page:py-4">
            <span aria-hidden className={cx('grid size-7 shrink-0 place-items-center rounded-full @2xl/page:size-10', waits ? 'bg-accent text-on-accent' : 'bg-primary-soft text-on-primary-soft')}><Icon size={16} strokeWidth={2} /></span>
            <span className="min-w-0"><strong className="block font-title text-heading leading-snug">{lead}</strong><span className="block text-micro text-muted @2xl/page:text-small"><bdi>{note}</bdi></span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Week({ home, className }: { home: Home; className?: string }) {
  const { t, percent } = useI18n();
  const { share, says } = useWeek(home.week);
  return (
    <Tile className={cx('grid content-start gap-2 p-5 @3xl:p-6', className)}>
      <TileHead title={t('plan.week')} />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <WeekFlower days={home.week.days} today={home.today} goal={home.week.goal_minutes} className="mx-auto w-full max-w-44" />
        {share !== null ? (
          <div className="text-end">
            <p className="font-title text-title tabular-nums"><Count to={share} format={(n) => percent(n / 100)} /></p>
            <p className="max-w-28 text-small text-muted">{says}</p>
          </div>
        ) : <p className="max-w-32 text-small text-muted">{says}</p>}
      </div>
    </Tile>
  );
}

function Fading({ home, className }: { home: Home; className?: string }) {
  const { title, ideas, counted, hint } = useFading(home);
  return (
    <Tile className={cx('grid content-start gap-2 p-5 @3xl:p-6', className)}>
      <TileHead title={title} />
      {ideas.length > 0 ? (
        <ul className="grid gap-1">
          {ideas.map((l) => (
            <li key={l.id} className="flex items-center gap-3"><Droop risk={l.risk} /><span className="min-w-0 flex-1"><bdi className="block truncate font-semibold">{l.title}</bdi>{l.seen ? <span className="text-small text-muted">{l.seen}</span> : null}</span></li>
          ))}
        </ul>
      ) : counted !== null ? <p className="text-muted">{counted}</p> : <p className="flex items-center gap-3 text-small text-muted"><Droop risk={0} />{hint}</p>}
    </Tile>
  );
}

function Shelf({ home, starters, onAdd, adding, className }: Pick<HomeProps, 'home' | 'starters' | 'onAdd' | 'adding'> & { className?: string }) {
  const { t, percent } = useI18n();
  const own = home.subjects;
  const offered = own.length === 0 ? starters ?? [] : [];
  if (own.length === 0 && offered.length === 0) return null;
  const card = 'relative grid w-40 shrink-0 snap-start content-end gap-1 px-4 pt-2 pb-4 @3xl:w-full @3xl:shrink';
  return (
    <section className={cx('grid gap-3', className)}>
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-1">
        <div className="min-w-0 flex-[1_1_12rem]"><h2 className="text-heading">{t(own.length > 0 ? 'home.shelf' : 'home.shelfStart')}</h2>{own.length > 0 ? null : <p className="measure text-small text-muted">{t('library.startersHint')}</p>}</div>
        <LinkButton to="/library" look="plain">{t(own.length > 0 ? 'nav.library' : 'home.ownFile')}</LinkButton>
      </header>
      <ul className="-mx-(--pad) flex snap-x gap-(--gap) overflow-x-auto px-(--pad) pt-1 pb-5 [scroll-padding-inline:var(--pad)] @3xl:mx-0 @3xl:grid @3xl:overflow-visible @3xl:px-0 @3xl:pb-0" style={{ gridTemplateColumns: `repeat(${Math.min(7, Math.max(4, own.length || offered.length))}, minmax(0, 1fr))` }}>
        {own.slice(0, 7).map((s) => (
          <li key={s.id} className="flex">
            <LinkTile to={`/library/${s.id}${s.origin === 'starter' ? '/lessons' : ''}`} viewTransition className={card}>
              <Thing name={thingFor(s.title)} sizes="9rem" className="mx-auto w-28 max-w-full @3xl:w-32" />
              <span className="flex items-center justify-between gap-2"><bdi className="min-w-0 truncate font-semibold">{s.title}</bdi><Ring value={s.mastery} size={38} label={s.seen > 0 ? t('library.mastery', { value: percent(s.mastery) }) : t('home.notStarted')}>{s.seen > 0 ? percent(s.mastery).replace(/[%٪]/, '') : ''}</Ring></span>
            </LinkTile>
          </li>
        ))}
        {offered.map((s) => (
          <li key={s.slug} className="flex">
            <Tile className={cx(card, 'justify-items-start')}>
              <Thing name={thingFor(s.title)} sizes="9rem" className="mx-auto w-28 max-w-full @3xl:w-32" />
              <h3 className="font-text text-small font-semibold"><bdi>{s.title}</bdi></h3>
              <Button look="plain" icon={<Plus size={16} aria-hidden />} className="-mx-3 -mb-2 text-small" busy={adding === s.slug} aria-label={`${t('library.starterAdd')}: ${s.title}`} onClick={() => onAdd?.(s.slug)}>{t('library.starterAdd')}</Button>
            </Tile>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Advice({ home, className }: { home: Home; className?: string }) {
  const { t } = useI18n();
  const more = useMore(home);
  if (!more) return null;
  return (
    <Tile className={cx('flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 @3xl:px-6', className)}>
      <div className="min-w-0 flex-[1_1_16rem]"><h2 className="text-small text-muted">{t('advice.title')}</h2><p className="font-semibold"><bdi>{more.title}</bdi></p><p className="text-small text-muted"><bdi>{more.why}</bdi></p></div>
      <div className="flex flex-wrap items-center gap-2"><AdviceAction advice={more.advice} label={more.action} look="quiet" /><LinkButton to="/insights" look="plain" icon={<ArrowUpRight size={18} aria-hidden className="rtl:-scale-x-100" />}>{t('home.why')}</LinkButton></div>
    </Tile>
  );
}

/** Today in tiles, from nothing but what the server said. The same page for the first day and for the hundredth. */
export function HomeView({ home, name, starters, onAdd, adding, ladder, morning, corner, live }: HomeProps) {
  const { t } = useI18n();
  const { quiet } = useLook();
  const { title, hint, action } = useStep(home);
  const fresh = !home.steps.review;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <Stage thing="seed" {...(live ? { live } : {})} corner={corner} greeting={name ? t(morning ? 'today.morning' : 'today.evening', { name }) : t(morning ? 'today.goodMorning' : 'today.goodEvening')} title={title} hint={hint} action={action} />
      {home.steps.subject && !quiet ? <Strip home={home} /> : null}
      {home.subjects.length === 0 ? <Shelf home={home} {...(starters ? { starters } : {})} {...(onAdd ? { onAdd } : {})} adding={adding} className="mt-2" /> : null}
      <div className="home-bento bento grid-flow-dense grid-cols-1 @2xl/page:grid-cols-6 @5xl/page:grid-cols-12">
        {fresh ? <Tile className={cx('grid content-start gap-4 p-5 @3xl:p-7', 't-steps @2xl/page:col-span-6', quiet ? '@5xl/page:col-span-12' : '@5xl/page:col-span-7')}><TileHead title={t('home.first')} /><Steps steps={home.steps} /></Tile> : null}
        {fresh && !quiet ? <Tile className="grid content-between gap-3 p-5 @3xl:p-7 t-method @2xl/page:col-span-6 @5xl/page:col-span-5"><TileHead title={t('home.method')} /><Method ladder={ladder} /></Tile> : null}
        {home.steps.subject ? (
          <Tile className={cx('t-journey grid content-start gap-5 p-5 @2xl/page:col-span-6 @3xl:p-7', quiet ? '@5xl/page:col-span-12' : '@5xl/page:col-span-7 @5xl/page:row-span-2')}>
            <TileHead title={t('home.journey')} action={<LinkButton to="/plan" look="plain" className="-me-3 text-small">{t('home.planLink')}</LinkButton>} />
            {home.blocks.length > 0 ? <Journey blocks={home.blocks} most={4} action={(b, next) => <BlockAction block={b} next={next} />} /> : <NoPlan />}
            {quiet && !home.focus ? null : <Clock focus={home.focus} />}
          </Tile>
        ) : null}
        {quiet || !home.steps.subject ? null : (
          <>
            <Week home={home} className="t-week @2xl/page:col-span-3 @5xl/page:col-span-5" />
            <Fading home={home} className="t-fading @2xl/page:col-span-3 @5xl/page:col-span-5" />
            <Advice home={home} className="t-advice @2xl/page:col-span-6 @5xl/page:col-span-12" />
          </>
        )}
      </div>
      {home.subjects.length > 0 && !quiet ? <Shelf home={home} adding={adding} className="mt-2" /> : null}
    </div>
  );
}
