import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Clock3, Sprout } from 'lucide-react';
import { Suspense, useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { homeQuery, useStartLesson } from '@/api/queries';
import { useCatalogue } from '@/features/search/catalogue';
import { practiceLink } from '@/features/advice/advice';
import { useShelf } from '@/features/notes/live';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { EmptyState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { Tile, TileHead } from '@/ui/tile';
import { SCENES } from './scenes';
import { FIELDS, SIMS, simOf, simsFor, showsIdea, type Sim } from './registry';

const own = words({
  title: 'استوديو التعلّم', hint: 'حاجات تجرّبها بإيدك: غيّر، توقّع، وشوف القاعدة بتشتغل خطوة خطوة.', forYou: 'ليك دلوقتي', because: 'عشان «{title}» محتاجة شغل', minutes: { one: 'دقيقة', two: 'دقيقتين', few: '{count} دقايق', many: '{count} دقيقة', other: '{count} دقيقة' },
  inYours: 'في موادك', inYoursNone: 'المفهوم ده مش في موادك لسه. لما تضيف مادته هتلاقي شرحه وأسئلته هنا.', study: 'ذاكر درسه', practise: 'اتدرّب عليه', more: 'محاكاة تانية من نفس المادة', back: 'كل المحاكاة', ours: 'محاكاة من ASCEND لقواعد عامة معروفة، مش من ملفاتك. مفيش درجات هنا.', none: 'مفيش محاكاة بالاسم ده', count: { one: 'محاكاة واحدة', two: 'محاكاتين', few: '{count} محاكيات', many: '{count} محاكاة', other: '{count} محاكاة' },
}, {
  title: 'Learning Studio', hint: 'Things to try with your own hands: change something, guess, and watch the rule at work step by step.', forYou: 'For you now', because: 'Because “{title}” needs work', minutes: { one: '1 minute', other: '{count} minutes' },
  inYours: 'In your subjects', inYoursNone: 'This idea is not in your subjects yet. Add its subject and you will find its lesson and questions here.', study: 'Study its lesson', practise: 'Practise it', more: 'More from this subject', back: 'All simulations', ours: 'Simulations by ASCEND of generally known rules, not from your files. Nothing here is marked.', none: 'There is no simulation by this name', count: { one: 'One simulation', other: '{count} simulations' },
});
const at = (locale: 'ar' | 'en') => (locale === 'ar' ? 0 : 1);

/** One plate of the atlas: a drawing of what it is about, and its name under it. On a narrow page they lie side by side. */
function Plate({ sim, note }: { sim: Sim; note?: string }) {
  const { locale } = useI18n();
  const say = useWords(own);
  return (
    <Link to={`/studio/${sim.id}`} viewTransition className="grid h-full grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-x-3 px-5 py-4 no-underline transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @2xl/page:grid-cols-1 @2xl/page:content-start @2xl/page:py-5">
      <Sketch name={sim.sketch} className="order-last w-full @2xl/page:order-first @2xl/page:mx-auto @2xl/page:mb-3 @2xl/page:w-40" />
      <span className="grid content-start gap-1">
        <strong className="font-title text-lead">{sim.title[at(locale)]}</strong><span className="text-small text-muted">{sim.about[at(locale)]}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-micro text-muted"><span className="flex items-center gap-1"><Clock3 size={14} aria-hidden />{say('minutes', { count: sim.minutes })}</span>{note ? <span className="flex items-center gap-1"><Sprout size={14} aria-hidden /><bdi>{note}</bdi></span> : null}</span>
      </span>
    </Link>
  );
}

function Shelf() {
  const { locale } = useI18n();
  const say = useWords(own);
  const home = useQuery(homeQuery);
  const wanted = useMemo(() => {
    const weak = (home.data?.plant?.leaves ?? []).filter((l) => l.level === 'weak' || l.level === 'growing').sort((a, b) => a.mastery - b.mastery);
    const found = new Map<string, { sim: Sim; title: string }>();
    for (const leaf of weak) for (const sim of simsFor(leaf.title)) if (!found.has(sim.id)) found.set(sim.id, { sim, title: leaf.title });
    // Someone without weak ideas yet starts with one simulation of three subjects.
    for (const f of FIELDS) { const first = SIMS.find((s) => s.field === f.id); if (found.size < 3 && first && !found.has(first.id)) found.set(first.id, { sim: first, title: '' }); }
    return [...found.values()].slice(0, 3);
  }, [home.data]);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="processor" word="Studio" title={say('title')} hint={say('hint')}><p className="text-small text-muted">{say('ours')}</p></PageHead>
      <section className="grid gap-3"><h2 className="px-1 text-heading">{say('forYou')}</h2>
        <Tile className="overflow-clip"><ul className="atlas grid @2xl/page:grid-cols-3">{home.isPending ? [0, 1, 2].map((i) => <li key={i} className="p-5"><Skeleton className="h-full min-h-28" /></li>) : wanted.map((w) => <li key={w.sim.id}><Plate sim={w.sim} {...(w.title ? { note: say('because', { title: w.title }) } : {})} /></li>)}</ul></Tile>
      </section>
      {FIELDS.map((f) => {
        const sims = SIMS.filter((s) => s.field === f.id);
        return (
          <section key={f.id} className="grid gap-(--gap) @4xl/page:grid-cols-[15rem_minmax(0,1fr)]">
            <Tile tone="velvet" petal className="grid grid-cols-[1fr_auto] items-center gap-3 overflow-hidden p-5 @4xl/page:grid-cols-1 @4xl/page:content-between"><span className="grid gap-0.5"><h2 className="font-title text-heading"><bdi>{f.title[at(locale)]}</bdi></h2><span className="text-small text-muted">{say('count', { count: sims.length })}</span></span><Thing name={f.thing} sizes="10rem" className="w-24 justify-self-end @4xl/page:w-36" /></Tile>
            <Tile className="overflow-clip"><ul className={cx('atlas grid', sims.length > 1 && '@2xl/page:grid-cols-2', sims.length > 2 && '@5xl/page:grid-cols-3')}>{sims.map((s) => <li key={s.id}><Plate sim={s} /></li>)}</ul></Tile>
          </section>
        );
      })}
    </div>
  );
}

function Bench({ sim }: { sim: Sim }) {
  const { locale, dir } = useI18n();
  const say = useWords(own);
  const shelf = useShelf();
  const names = useCatalogue(shelf);
  const start = useStartLesson();
  const field = FIELDS.find((f) => f.id === sim.field)!;
  const mine = useMemo(() => (names ?? []).filter((n) => n.kind === 'concept' && [n.title, ...(n.words ?? [])].some((x) => showsIdea(sim, x))).slice(0, 4), [names, sim]);
  const subject = (id: string) => names?.find((n) => n.kind === 'subject' && n.id === id)?.title;
  const Scene = SCENES[sim.id]!;
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={field.thing} word="Studio" title={sim.title[at(locale)]} hint={sim.about[at(locale)]} action={<LinkButton look="quiet" to="/studio" icon={<Back size={18} aria-hidden />}>{say('back')}</LinkButton>} />
      <div className="grid items-start gap-(--gap) @5xl/page:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0"><Suspense fallback={<Skeleton className="h-[max(28rem,92dvh)] rounded-tile" />}><Scene key={sim.id} /></Suspense></div>
        <div className="grid grid-cols-1 gap-(--gap)">
          <Tile className="grid content-start gap-3 p-5">
            <TileHead title={say('inYours')} />
            {!names ? <LoadingBlock lines={2} /> : mine.length === 0 ? <p className="text-small text-muted">{say('inYoursNone')}</p> : <ul className="rule">{mine.map((c) => <li key={c.id} className="grid gap-2 py-3"><span><bdi className="font-semibold">{c.title}</bdi><span className="block text-small text-muted"><bdi>{subject(c.subject_id)}</bdi></span></span><span className="flex flex-wrap gap-2">{c.lesson_id ? <Button look="quiet" className="text-small" busy={start.isPending && start.variables.lessonId === c.lesson_id} onClick={() => start.mutate({ lessonId: c.lesson_id! })}>{say('study')}</Button> : null}<LinkButton look="plain" className="text-small" to={practiceLink(c.subject_id, [c.id])}>{say('practise')}</LinkButton></span></li>)}</ul>}
          </Tile>
          <Tile className="grid content-start gap-2 p-5"><TileHead title={say('more')} /><ul className="grid">{SIMS.filter((s) => s.field === sim.field && s.id !== sim.id).map((s) => <li key={s.id}><LinkButton look="plain" className="w-full justify-start text-start" to={`/studio/${s.id}`}>{s.title[at(locale)]}</LinkButton></li>)}</ul></Tile>
          <p className="px-2 text-small text-muted">{say('ours')}</p>
        </div>
      </div>
    </div>
  );
}

export function Studio() {
  const { simId } = useParams();
  const say = useWords(own);
  const sim = simId ? simOf(simId) : undefined;
  if (sim) return <Bench sim={sim} />;
  if (simId) return <Tile className="p-2"><EmptyState level={1} drawing={<Sketch name="loupe" show />} title={say('none')} action={<LinkButton to="/studio">{say('back')}</LinkButton>} /></Tile>;
  return <Shelf />;
}
