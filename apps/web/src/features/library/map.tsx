import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { practiceLink } from '@/features/practice/links';
import { Evidence } from '@/features/evidence/evidence';
import { Idea } from '@/features/evidence/idea';
import { countLevels, levelIcon, LEVELS, levelTone, type Leaf, type Level } from '@/features/progress/progress';
import { normalise } from '@/features/search/arabic';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { dirOf } from '@/ui/direction';
import { Chip, EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { SearchField } from '@/ui/search-field';
import { Sketch } from '@/ui/sketch';
import { Tile } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { foldedAtFirst, inSight, layoutGraph, leadsTo, pathTo } from './layout';
import { useSubject } from './subject';

const Graph = lazy(() => import('./graph'));
// Asked for with this page, so its button is there with the others and pushes none of them away later.
const seeIt = import('@/features/studio/see-it');
const SeeIt = lazy(() => seeIt);
type Concept = Schemas['ConceptOut'];
type Relation = Schemas['LinkOut']['relation'];
const RELATIONS: readonly Relation[] = ['prerequisite', 'part_of', 'related', 'contrasts'];
const lines: Record<Relation, { color: string; dash?: string; arrow?: boolean }> = { prerequisite: { color: 'var(--text-muted)', arrow: true }, part_of: { color: 'var(--text-muted)', dash: '2 4' }, related: { color: 'var(--text-muted)', dash: '5 6' }, contrasts: { color: 'var(--accent)', dash: '5 6' } };

const own = words({
  find: 'دوّر عن مفهوم', none: 'مفيش مفهوم بالاسم ده في المادة.', draw: 'رسم', list: 'قايمة', how: 'الشكل', show: 'ورّيني', all: 'الكل', inOrder: 'المفاهيم بالترتيب',
  base: 'الأساس', step: 'الخطوة {n}', baseHint: 'مش محتاجة حاجة قبلها.', stepHint: 'مبنية على اللي قبلها.',
  legend: 'معنى الخطوط', prerequisite: 'سهم: لازم الأول', part_of: 'خط منقّط: جزء من', related: 'خط متقطع: له علاقة', contrasts: 'خط متقطع ملوّن: بيتقارن بيه', from: 'العلاقات دي من دروس المادة وملفاتها.',
  move: 'اسحب جوه الإطار، وكبّر بصباعين أو بالزراير.',
}, {
  find: 'Find an idea', none: 'No idea in this subject has that name.', draw: 'Drawing', list: 'List', how: 'Shape', show: 'Show', all: 'All', inOrder: 'Ideas in order',
  base: 'The ground', step: 'Step {n}', baseHint: 'They need nothing before them.', stepHint: 'They stand on what comes before.',
  legend: 'What the lines mean', prerequisite: 'Arrow: comes first', part_of: 'Dotted: part of', related: 'Dashed: related', contrasts: 'Dashed in colour: compared with', from: 'These ties come from the lessons and files of the subject.',
  move: 'Drag inside the frame, and zoom with two fingers or the buttons.',
});

/** What is behind an idea. Whoever has no answers of their own, a teacher, reads what it is and where it comes from. */
function Behind({ concept, subject, learns, onGo }: { concept: Concept; subject: string; learns: boolean; onGo: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={concept.title} className="grid gap-4">
      <p dir={dirOf(concept.summary)}>{concept.summary}</p>
      <Suspense fallback={null}><SeeIt title={concept.title} /></Suspense>
      {learns ? <Evidence key={concept.id} concept={concept.id} onGo={onGo} onMap /> : <><SourceLine source={concept.sources[0]} /><LinkButton className="w-fit" to={practiceLink(subject, [concept.id])}>{t('library.studyConcept')}</LinkButton></>}
    </div>
  );
}

function Legend({ relations }: { relations: Relation[] }) {
  const say = useWords(own);
  if (relations.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-1 text-small text-muted">
      <ul aria-label={say('legend')} className="flex flex-wrap gap-x-5 gap-y-1">
        {relations.map((r) => <li key={r} className="flex items-center gap-2"><svg aria-hidden viewBox="0 0 30 10" className="h-2.5 w-7.5 ltr:-scale-x-100"><path d={lines[r].arrow ? 'M29 5H6' : 'M29 5H1'} stroke={lines[r].color} strokeWidth={2} strokeDasharray={lines[r].dash} />{lines[r].arrow ? <path d="M8 1 1 5l7 4Z" fill={lines[r].color} /> : null}</svg>{say(r)}</li>)}
      </ul>
      <span>{say('from')}</span>
    </div>
  );
}

/** The ideas of a subject and what ties them together: as a list by step, or drawn. What someone looks for is in the address. */
export function ConceptMap() {
  const { t, number } = useI18n();
  const say = useWords(own);
  const { subject } = useSubject();
  const navigate = useNavigate();
  const wide = useWide();
  const learns = useAccount().permissions.includes('learn');
  const subjects = useSubjects();
  const others = subjects.data ?? [];
  const [params, setParams] = useSearchParams();
  const put = (change: Record<string, string | null>) => setParams((now) => { const next = new URLSearchParams(now); for (const [k, v] of Object.entries(change)) if (v) next.set(k, v); else next.delete(k); return next; }, { replace: true, preventScrollReset: true });
  const chosen = params.get('concept');
  const choose = (id: string | null) => put({ concept: id });
  // Where there is little room the list comes first, and the drawing is one press away. The press shows at once; the address follows.
  const [picked, setPicked] = useState(() => (['draw', 'list'] as const).find((v) => v === params.get('view')) ?? null);
  const shape = picked ?? (wide ? 'draw' : 'list');
  const only = LEVELS.find((l) => l === params.get('only')) ?? null;
  const [text, setText] = useState('');
  // Null until the learner folds something: then the map keeps to what they chose.
  const [turned, setTurned] = useState<ReadonlySet<string> | null>(null);
  const graph = useQuery({ queryKey: ['subjects', subject.id, 'graph'], queryFn: () => api.get<Schemas['GraphOut']>(`/subjects/${subject.id}/graph`) });
  const plant = usePlant(subject.id);
  const leaves = useMemo(() => new Map((plant.data?.leaves ?? []).map((l) => [l.concept_id, l])), [plant.data]);
  const levels = useMemo(() => new Map([...leaves].map(([id, l]) => [id, l.level])), [leaves]);
  const first = useMemo(() => (graph.data ? foldedAtFirst(graph.data.nodes, graph.data.links) : new Set<string>()), [graph.data]);
  const branches = useMemo(() => leadsTo(graph.data?.links ?? []), [graph.data]);
  // One step after another, with no limit to how many stand beside each other: that is for the drawing.
  const steps = useMemo(() => {
    const found = new Map<number, Concept[]>();
    if (graph.data) { const spots = layoutGraph(graph.data.nodes, graph.data.links, graph.data.nodes.length); for (const n of [...graph.data.nodes].sort((a, b) => a.position - b.position)) { const at = spots.get(n.id)!.level; found.set(at, [...(found.get(at) ?? []), n]); } }
    return [...found.entries()].sort((a, b) => a[0] - b[0]).map(([, all]) => all);
  }, [graph.data]);
  // Whoever comes to one idea by its address, by a search or from another idea finds it in the window.
  const ready = graph.isSuccess;
  useEffect(() => { if (ready && chosen && shape === 'list') document.querySelector(`[data-concept="${CSS.escape(chosen)}"]`)?.scrollIntoView({ block: 'nearest' }); }, [ready, chosen, shape]);
  if (graph.isPending || subjects.isPending) return <LoadingBlock lines={4} />;
  if (graph.isError) return <ErrorState error={graph.error} onRetry={() => void graph.refetch()} />;
  if (graph.data.nodes.length === 0) return <EmptyState drawing={<Sketch name="settle" show />} title={t('library.mapNone')} />;
  const { nodes, links } = graph.data;
  const levelOf = (id: string): Level => levels.get(id) ?? 'new';
  const leafOf = (c: Concept): Leaf => leaves.get(c.id) ?? { concept_id: c.id, title: c.title, level: 'new', mastery: 0, risk: 0, answers: 0, last_seen_at: null, due_at: null };
  const count = countLevels(nodes.map(leafOf));
  const wanted = normalise(text).trim();
  const fits = (c: Concept) => (only === null || levelOf(c.id) === only) && (!wanted || [c.title, ...c.aliases].some((name) => normalise(name).includes(wanted)));
  const found = nodes.filter(fits);
  const lit = only || wanted ? found.map((c) => c.id) : null;
  // What is chosen or looked for is never left behind a fold.
  const above = new Set([...(chosen ? [chosen] : []), ...(lit ?? [])].flatMap((id) => [...pathTo(id, links)].filter((x) => x !== id)));
  const folded = new Set([...(turned ?? first)].filter((id) => !above.has(id)));
  const fold = (id: string) => { const next = new Set(folded); if (!next.delete(id)) { next.add(id); if (chosen && !inSight(nodes, links, next).has(chosen)) choose(id); } setTurned(next); };
  const concept = nodes.find((n) => n.id === chosen) ?? null;
  const level = concept ? levelOf(concept.id) : 'new';
  const go = (id: string) => { setText(''); put({ concept: id, only: null }); };
  const behind: ReactNode = concept ? <Behind concept={concept} subject={subject.id} learns={learns} onGo={go} /> : null;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <Tile className="grid grid-cols-1 gap-3 p-3 @3xl/page:p-4">
        <form className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 tiny:grid-cols-1 @3xl/page:flex @3xl/page:gap-3" onSubmit={(e) => { e.preventDefault(); if (wanted && found[0]) put({ concept: found[0].id }); }}>
          <SearchField label={say('find')} value={text} onChange={setText} className="col-span-2 tiny:col-span-1 @3xl/page:min-w-0 @3xl/page:flex-1" />
          {others.length > 1 ? <div className="@3xl/page:w-52"><SelectField label={t('library.mapOf')} value={subject.id} onChange={(e) => void navigate(`/library/${e.target.value}/map`)}>{others.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField></div> : null}
          <div className="w-36 max-w-full"><Segmented label={say('how')} hideLabel value={shape} onChange={(v) => { setPicked(v); put({ view: v }); }} options={[{ value: 'draw', label: say('draw') }, { value: 'list', label: say('list') }]} /></div>
        </form>
        <div className="flex flex-wrap items-center gap-1.5">
          <div role="group" aria-label={say('show')} className="flex flex-wrap gap-1.5">
            {([null, ...LEVELS] as const).map((l) => {
              const Icon = l ? levelIcon[l] : null;
              const on = only === l;
              return <button key={l ?? 'all'} type="button" aria-pressed={on} disabled={l !== null && count[l] === 0} onClick={() => put({ only: l, concept: null })} className={cx('tap inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-small transition-colors duration-(--motion-quick) disabled:opacity-50', on ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-field-line enabled:hover:bg-sunken')}>{Icon ? <Icon size={16} aria-hidden /> : null}{l ? t(`insights.level.${l}`) : say('all')}{l && !count[l] ? null : ` ${number(l ? count[l] : nodes.length)}`}</button>;
            })}
          </div>
          {shape === 'draw' && branches.size > 1 ? <Button look="plain" className="text-small" onClick={() => { setTurned(folded.size > 0 ? new Set() : new Set(branches.keys())); if (folded.size === 0) choose(null); }}>{t(folded.size > 0 ? 'library.mapOpenAll' : 'library.mapFoldAll')}</Button> : null}
        </div>
        {wanted && found.length === 0 ? <p role="status" className="text-small text-warning-text">{say('none')}</p> : null}
      </Tile>
      {shape === 'draw' ? (
        <>
          <div className="relative">
            <Suspense fallback={<Skeleton className="h-[min(68dvh,38rem)] rounded-tile" />}><Graph graph={graph.data} levels={levels} chosen={chosen} onChoose={choose} lit={lit} folded={folded} onFold={fold} /></Suspense>
            {wide && concept ? (
              <article className="set-down pane ink-room absolute inset-y-3 end-3 grid w-[min(24rem,42%)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-tile">
                <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-2"><h2 className="text-heading"><bdi>{concept.title}</bdi></h2><span className="flex items-center gap-1"><Chip tone={levelTone[level]}>{t(`insights.level.${level}`)}</Chip><IconButton label={t('common.close')} onClick={() => choose(null)}><X size={18} aria-hidden /></IconButton></span></header>
                {/* It scrolls on its own beside the drawing, so the keys must be able to reach it. */}
                {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
                <div tabIndex={0} role="region" aria-label={concept.title} className="overflow-y-auto px-5 pt-1 pb-5 focus-visible:-outline-offset-4">{behind}</div>
              </article>
            ) : null}
          </div>
          <Legend relations={RELATIONS.filter((r) => links.some((l) => l.relation === r))} />
          {wide ? null : <><p className="px-1 text-small text-muted">{say('move')}</p><Dialog open={concept !== null} onClose={() => choose(null)} title={concept?.title ?? ''}>{behind}</Dialog></>}
        </>
      ) : (
        <ol aria-label={say('inOrder')} className="grid grid-cols-1 gap-(--gap)">
          {steps.map((all, n) => {
            const here = all.filter(fits);
            return here.length === 0 ? null : (
              <li key={n}><Tile className="overflow-clip">
                <header className="flex flex-wrap items-baseline gap-x-3 px-4 pt-4 pb-2 @3xl/page:px-5"><h2 className="text-lead font-semibold">{n === 0 ? say('base') : say('step', { n: number(n + 1) })}</h2><p className="text-small text-muted">{say(n === 0 ? 'baseHint' : 'stepHint')}</p></header>
                <ul className="rule border-t border-line">{here.map((c) => <Idea key={c.id} leaf={leafOf(c)} opens={learns} open={chosen === c.id} onToggle={() => choose(chosen === c.id ? null : c.id)} onGo={go} onMap />)}</ul>
              </Tile></li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
