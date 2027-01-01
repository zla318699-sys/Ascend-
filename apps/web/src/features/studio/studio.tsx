import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, Clock3, Sprout } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { homeQuery, startersQuery, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useCatalogue } from '@/features/search/catalogue';
import { practiceLink } from '@/features/practice/links';
import { useShelf } from '@/features/notes/live';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import Missing from '@/app/missing';
import { EmptyState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { Tile, TileHead } from '@/ui/tile';
import { SelectField } from '@/ui/field';
import { useWide } from '@/ui/use-wide';
import { Scene } from './scenes';
import { FIELDS, fieldsFor, SIMS, simOf, simsFor, showsIdea, type Kind, type Shelf as Field, type Sim } from './registry';

const own = words({
  title: 'المحاكاة', hint: 'حاجات تجرّبها بإيدك: غيّر، توقّع، وشوف القاعدة بتشتغل خطوة خطوة.', now: 'ابدأ بدي', because: 'عشان «{title}» محتاجة شغل منك', easy: 'بداية سهلة لأي حد', go: 'جرّبها دلوقتي', minutes: { one: 'دقيقة', two: 'دقيقتين', few: '{count} دقايق', many: '{count} دقيقة', other: '{count} دقيقة' },
  field: 'المادة', every: 'كل المواد', time: 'الوقت', any: 'أي وقت', upTo: 'لحد {time}', want: 'عايز إيه؟', all: 'أي حاجة', kind: { see: 'أتفرّج وأفهم', do: 'أغيّر وأجرّب', solve: 'أحل مشكلة' }, solid: 'ليها مجسّم', best: 'الأحسن بعد «{title}»', nothing: 'مفيش محاكاة بالاختيارات دي', clear: 'شيل الاختيارات',
  inYours: 'في موادك', inYoursNone: 'المفهوم ده مش في موادك لسه. لما تضيف مادته هتلاقي شرحه وأسئلته هنا.', study: 'ذاكر درسه', practise: 'اتدرّب عليه', more: 'محاكاة تانية من نفس المادة', back: 'كل المحاكاة', ours: 'محاكاة من ASCEND لقواعد عامة معروفة، مش من ملفاتك. مفيش درجات هنا.', none: 'مفيش محاكاة بالاسم ده', count: { one: 'محاكاة واحدة', two: 'محاكاتين', few: '{count} محاكاة', many: '{count} محاكاة', other: '{count} محاكاة' },
}, {
  title: 'Simulations', hint: 'Things to try with your own hands: change something, guess, and watch the rule at work step by step.', now: 'Start with this one', because: 'Because “{title}” needs work', easy: 'An easy start for anyone', go: 'Try it now', minutes: { one: '1 minute', other: '{count} minutes' },
  field: 'Subject', every: 'All subjects', time: 'Time', any: 'Any length', upTo: 'Up to {time}', want: 'What would you like?', all: 'Anything', kind: { see: 'Watch and understand', do: 'Change and try', solve: 'Work something out' }, solid: 'Has a model', best: 'Best after “{title}”', nothing: 'No simulation fits these choices', clear: 'Clear the choices',
  inYours: 'In your subjects', inYoursNone: 'This idea is not in your subjects yet. Add its subject and you will find its lesson and questions here.', study: 'Study its lesson', practise: 'Practise it', more: 'More from this subject', back: 'All simulations', ours: 'Simulations by ASCEND of generally known rules, not from your files. Nothing here is marked.', none: 'There is no simulation by this name', count: { one: '1 simulation', other: '{count} simulations' },
});
const at = (locale: 'ar' | 'en') => (locale === 'ar' ? 0 : 1);
const LENGTHS = [3, 5, 8];
const KINDS: Kind[] = ['see', 'do', 'solve'];

/** One simulation in one line: what it is, how long it takes, and what is best seen before it. */
function Row({ sim }: { sim: Sim }) {
  const { comma, locale } = useI18n();
  const say = useWords(own);
  const before = sim.after ? simOf(sim.after) : undefined;
  return (
    <Link to={`/studio/${sim.id}`} viewTransition className="group grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-3 no-underline transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4">
      <Sketch name={sim.sketch} className="w-full" />
      <span className="min-w-0">
        <strong className="block font-title text-lead leading-snug">{sim.title[at(locale)]}</strong><span className="block text-small text-muted">{sim.about[at(locale)]}</span>
        <span className="block text-micro text-muted">{say('minutes', { count: sim.minutes })}{sim.solid ? `${comma}${say('solid')}` : ''}{before ? `${comma}${say('best', { title: before.title[at(locale)] })}` : ''}</span>
      </span>
      <ChevronLeft size={18} aria-hidden className="text-icon-muted transition-transform duration-(--motion-quick) group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" />
    </Link>
  );
}

/** The simulation of the weakest idea that one shows. Someone without a weak idea yet begins with the first of their own subjects, or of all. */
function forNow(home: Schemas['HomeOut'] | undefined, sims: Sim[], mine: string[]): { sim: Sim; title: string } {
  const weak = (home?.plant?.leaves ?? []).filter((l) => l.level === 'weak' || l.level === 'growing').sort((a, b) => a.mastery - b.mastery);
  for (const leaf of weak) { const [sim] = simsFor(leaf.title).filter((s) => sims.includes(s)); if (sim) return { sim, title: leaf.title }; }
  return { sim: sims.find((s) => mine.includes(s.field)) ?? sims[0]!, title: '' };
}

function Shelf() {
  const { locale } = useI18n();
  const say = useWords(own);
  const wide = useWide();
  const home = useQuery(homeQuery);
  const starters = useQuery(startersQuery);
  const fields: Field[] = fieldsFor((starters.data ?? []).map((s) => s.slug));
  const sims = SIMS.filter((s) => fields.some((f) => f.id === s.field));
  const [params, setParams] = useSearchParams();
  const field = params.get('field') ?? '', time = Number(params.get('time') ?? 0), kind = params.get('kind') ?? '', solid = params.has('solid');
  const put = (key: string, value: string) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true, preventScrollReset: true, flushSync: true }); };
  const asked = Boolean(field || time || kind || solid);
  const lead = forNow(home.data, sims, fields.filter((f) => starters.data?.some((s) => s.slug === f.slug && s.subject_id)).map((f) => f.id));
  const fit = sims.filter((s) => (!field || s.field === field) && (!time || s.minutes <= time) && (!kind || s.kind === kind) && (!solid || s.solid));
  // It stands above, so it is not in its group as well, unless someone is looking for something.
  const shown = asked ? fit : fit.filter((s) => s.id !== lead.sim.id);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="processor" title={say('title')} hint={<>{say('hint')} {say('ours')}</>} />
      {asked ? null : home.isPending || starters.isPending ? <Skeleton className="h-80 rounded-tile @3xl/page:h-67" /> : (
        <section aria-label={say('now')} data-tone="velvet" data-petal="" className="tile ink-velvet grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-x-4 p-5 tiny:grid-cols-1 @3xl/page:grid-cols-[minmax(0,1fr)_15rem] @3xl/page:p-7">
          <div className="grid justify-items-start gap-2">
            <p className="text-small text-muted">{say('now')}</p>
            <h2 className="text-title">{lead.sim.title[at(locale)]}</h2>
            <p className="measure">{lead.sim.about[at(locale)]}</p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-muted"><span className="flex items-center gap-1.5"><Sprout size={16} aria-hidden /><bdi>{lead.title ? say('because', { title: lead.title }) : say('easy')}</bdi></span><span className="flex items-center gap-1.5"><Clock3 size={16} aria-hidden />{say('minutes', { count: lead.sim.minutes })}</span></p>
            <LinkButton size="large" className="mt-1" to={`/studio/${lead.sim.id}`}>{say('go')}</LinkButton>
          </div>
          <Sketch name={lead.sim.sketch} show className="w-full self-end" />
        </section>
      )}
      <Tile className="grid grid-cols-2 items-end gap-x-3 gap-y-2 p-3 tiny:grid-cols-1 @3xl/page:grid-cols-[repeat(3,minmax(0,1fr))_auto_auto] @3xl/page:p-4">
        <SelectField label={say('field')} value={field} onChange={(e) => put('field', e.target.value)}><option value="">{say('every')}</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.title[at(locale)]}</option>)}</SelectField>
        <SelectField label={say('time')} value={time || ''} onChange={(e) => put('time', e.target.value)}><option value="">{say('any')}</option>{LENGTHS.map((m) => <option key={m} value={m}>{say('upTo', { time: say('minutes', { count: m }) })}</option>)}</SelectField>
        <SelectField label={say('want')} value={kind} onChange={(e) => put('kind', e.target.value)}><option value="">{say('all')}</option>{KINDS.map((k) => <option key={k} value={k}>{say(`kind.${k}`)}</option>)}</SelectField>
        <label className="tap flex min-h-12 items-center gap-2.5 px-1"><input type="checkbox" className="size-5 accent-(--primary)" checked={solid} onChange={(e) => put('solid', e.target.checked ? '1' : '')} />{say('solid')}</label>
        {asked ? <Button look="plain" className="@max-3xl/page:col-span-2 @max-3xl/page:justify-self-start" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>{say('clear')}</Button> : null}
      </Tile>
      {shown.length === 0 ? <Tile className="p-2"><EmptyState drawing={<Sketch name="loupe" show />} title={say('nothing')} /></Tile> : null}
      <div className="@4xl/page:columns-2 @4xl/page:gap-(--gap)">
        {fields.map((f) => {
          const sims = shown.filter((s) => s.field === f.id);
          if (sims.length === 0) return null;
          return (
            <details key={`${f.id}-${asked}-${wide}`} open={wide || asked} className="tile ink-room mb-(--gap) break-inside-avoid overflow-clip [&[open]_summary_svg:last-child]:rotate-180">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 py-2.5 tiny:flex-wrap focus-visible:-outline-offset-4 [&::-webkit-details-marker]:hidden">
                <Thing name={f.thing} sizes="4rem" className="w-12 shrink-0 tiny:hidden" />
                <span className="min-w-0 flex-1 tiny:basis-full"><h2 className="font-title text-heading"><bdi>{f.title[at(locale)]}</bdi></h2></span>
                <span className="text-small text-muted">{say('count', { count: sims.length })}</span>
                <ChevronDown size={20} aria-hidden className="text-icon-muted transition-transform duration-(--motion-base)" />
              </summary>
              <ul className="rule border-t border-line">{sims.map((s) => <li key={s.id}><Row sim={s} /></li>)}</ul>
            </details>
          );
        })}
      </div>
    </div>
  );
}

function Bench({ sim }: { sim: Sim }) {
  // A remark leads back to its step, counted as it is read: from 1.
  const [params] = useSearchParams();
  const { locale, dir } = useI18n();
  const say = useWords(own);
  const shelf = useShelf();
  const names = useCatalogue(shelf);
  const start = useStartLesson();
  const field = FIELDS.find((f) => f.id === sim.field)!;
  const mine = useMemo(() => (names ?? []).filter((n) => n.kind === 'concept' && [n.title, ...(n.words ?? [])].some((x) => showsIdea(sim, x))).slice(0, 4), [names, sim]);
  const subject = (id: string) => names?.find((n) => n.kind === 'subject' && n.id === id)?.title;
  const more = SIMS.filter((s) => s.field === sim.field && s.id !== sim.id);
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={field.thing} title={sim.title[at(locale)]} hint={sim.about[at(locale)]} action={<LinkButton look="quiet" to="/studio" icon={<Back size={18} aria-hidden />}><span className="@max-sm/page:sr-only">{say('back')}</span></LinkButton>} />
      {/* The whole width is for the drawing and what is said about it. What leads elsewhere comes after. */}
      <Scene key={sim.id} id={sim.id} step={Math.max(0, Number(params.get('step') ?? 1) - 1) || 0} />
      <div className={cx('bento items-start', more.length > 0 && '@3xl/page:grid-cols-2')}>
        <Tile className="grid content-start gap-3 p-5">
          <TileHead title={say('inYours')} />
          {!names ? <LoadingBlock lines={2} /> : mine.length === 0 ? <p className="text-small text-muted">{say('inYoursNone')}</p> : <ul className="rule">{mine.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><bdi className="font-semibold">{c.title}</bdi><span className="block text-small text-muted"><bdi>{subject(c.subject_id)}</bdi></span></span><span className="flex flex-wrap gap-2">{c.lesson_id ? <Button look="quiet" className="text-small" busy={start.isPending && start.variables.lessonId === c.lesson_id} onClick={() => start.mutate({ lessonId: c.lesson_id! })}>{say('study')}</Button> : null}<LinkButton look="plain" className="text-small" to={practiceLink(c.subject_id, [c.id])}>{say('practise')}</LinkButton></span></li>)}</ul>}
        </Tile>
        {more.length > 0 ? <Tile className="grid content-start gap-2 p-5"><TileHead title={say('more')} /><ul className="grid">{more.map((s) => <li key={s.id}><LinkButton look="plain" className="w-full justify-start text-start" to={`/studio/${s.id}`}>{s.title[at(locale)]}</LinkButton></li>)}</ul></Tile> : null}
      </div>
      <p className="px-2 text-small text-muted">{say('ours')}</p>
    </div>
  );
}

export function Studio() {
  const { simId } = useParams();
  const sim = simId ? simOf(simId) : undefined;
  if (sim) return <Bench sim={sim} />;
  if (simId) return <Missing item />;
  return <Shelf />;
}
