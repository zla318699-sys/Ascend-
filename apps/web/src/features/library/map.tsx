import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { lazy, Suspense, useMemo, useState } from 'react';
import { api } from '@/api/client';
import { usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { levelTone } from '@/features/progress/progress';
import { useI18n } from '@/i18n';
import { SelectField } from '@/ui/field';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { Chip, EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { practiceLink } from '../advice/advice';
import { foldedAtFirst, inSight, leadsTo, pathTo } from './layout';
import { useSubject } from './subject';
import { dirOf } from '@/ui/direction';

const Graph = lazy(() => import('./graph'));
// Asked for with this page, so its button is there with the others and pushes none of them away later.
const seeIt = import('@/features/studio/see-it');
const SeeIt = lazy(() => seeIt);
type Relation = Schemas['LinkOut']['relation'];

const roleOf = (l: Schemas['LinkOut'], chosen: string | null): Relation | 'needs' | 'opens' => (l.relation !== 'prerequisite' ? l.relation : l.to_id === chosen ? 'needs' : 'opens');

export function ConceptMap() {
  const { t } = useI18n();
  const { subject } = useSubject();
  const navigate = useNavigate();
  const others = useSubjects().data ?? [];
  // Search opens the map at the concept it found.
  const [params] = useSearchParams();
  const [chosen, setChosen] = useState<string | null>(params.get('concept'));
  // Null until the learner folds something: then the map keeps to what they chose.
  const [turned, setTurned] = useState<ReadonlySet<string> | null>(null);
  const graph = useQuery({ queryKey: ['subjects', subject.id, 'graph'], queryFn: () => api.get<Schemas['GraphOut']>(`/subjects/${subject.id}/graph`) });
  const plant = usePlant(subject.id);
  const levels = useMemo(() => new Map((plant.data?.leaves ?? []).map((l) => [l.concept_id, l.level])), [plant.data]);
  const [onlyWeak, setOnlyWeak] = useState(false);
  const first = useMemo(() => (graph.data ? foldedAtFirst(graph.data.nodes, graph.data.links) : new Set<string>()), [graph.data]);
  const branches = useMemo(() => leadsTo(graph.data?.links ?? []), [graph.data]);
  const weak = useMemo(() => [...levels].filter(([, level]) => level === 'weak').map(([id]) => id), [levels]);
  if (graph.isPending) return <LoadingBlock lines={4} />;
  if (graph.isError) return <ErrorState error={graph.error} onRetry={() => void graph.refetch()} />;
  if (graph.data.nodes.length === 0) return <EmptyState drawing={<Sketch name="settle" show />} title={t('library.mapNone')} />;
  // What is chosen, or looked for among the weak, is never left behind a fold.
  const wanted = [...(chosen ? [chosen] : []), ...(onlyWeak ? weak : [])];
  const above = new Set(wanted.flatMap((id) => [...pathTo(id, graph.data.links)].filter((x) => x !== id)));
  const folded = new Set([...(turned ?? first)].filter((id) => !above.has(id)));
  const fold = (id: string) => { const next = new Set(folded); if (!next.delete(id)) { next.add(id); if (chosen && !inSight(graph.data.nodes, graph.data.links, next).has(chosen)) setChosen(id); } setTurned(next); };
  const names = new Map(graph.data.nodes.map((n) => [n.id, n.title]));
  const concept = graph.data.nodes.find((n) => n.id === chosen) ?? null;
  const near = graph.data.links.filter((l) => l.from_id === chosen || l.to_id === chosen).map((l) => ({ id: l.id, title: names.get(l.from_id === chosen ? l.to_id : l.from_id) ?? '', role: roleOf(l, chosen) }));
  const roleText = (role: string) => (role === 'needs' || role === 'opens' ? t(`visual.${role}`) : t(`library.relation.${role as Relation}`));
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-muted">{t('library.mapHint')}</p>
        <div className="flex flex-wrap items-end gap-2">
          {others.length > 1 ? <div className="w-56"><SelectField label={t('library.mapOf')} value={subject.id} onChange={(e) => void navigate(`/library/${e.target.value}/map`)}>{others.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField></div> : null}
          {branches.size > 1 ? <Button look="quiet" onClick={() => { setTurned(folded.size > 0 ? new Set() : new Set(branches.keys())); if (folded.size === 0) setChosen(null); }}>{t(folded.size > 0 ? 'library.mapOpenAll' : 'library.mapFoldAll')}</Button> : null}
        {weak.length > 0 ? <Button look={onlyWeak ? 'primary' : 'quiet'} aria-pressed={onlyWeak} onClick={() => setOnlyWeak(!onlyWeak)}>{t('library.mapWeak', { count: weak.length })}</Button> : null}
        </div>
      </div>
      <div className="relative grid items-start gap-4">
        <Suspense fallback={<Skeleton className="h-[min(68dvh,38rem)] rounded-tile" />}><Graph graph={graph.data} levels={levels} chosen={chosen} onChoose={setChosen} lit={onlyWeak ? weak : null} folded={folded} onFold={fold} /></Suspense>
        <div aria-live="polite" className="@3xl/page:absolute @3xl/page:end-4 @3xl/page:top-4 @3xl/page:w-80">
          {concept ? (
            <article className="set-down pane ink-room grid gap-3 rounded-tile p-5">
              <header className="flex items-start justify-between gap-3"><h2 className="text-heading"><bdi>{concept.title}</bdi></h2><span className="flex items-center gap-1"><Chip tone={levelTone[levels.get(concept.id) ?? 'new']}>{t(`insights.level.${levels.get(concept.id) ?? 'new'}`)}</Chip><IconButton label={t('common.close')} onClick={() => setChosen(null)}><X size={18} aria-hidden /></IconButton></span></header>
              <p dir={dirOf(concept.summary)}>{concept.summary}</p>
              {near.length > 0 ? <ul className="grid gap-1 text-small">{near.map((n) => <li key={n.id}><span className="text-muted">{roleText(n.role)}:</span> <bdi>{n.title}</bdi></li>)}</ul> : null}
              <SourceLine source={concept.sources[0]} />
              <LinkButton to={practiceLink(subject.id, [concept.id])}>{t('library.studyConcept')}</LinkButton>
              <Suspense fallback={null}><SeeIt title={concept.title} /></Suspense>
            </article>
          ) : null}
        </div>
      </div>
      <details><summary className="tap inline-flex items-center font-semibold">{t('library.mapList')}</summary>
        <ul className="rule">{graph.data.nodes.map((n) => <li key={n.id}><button type="button" onClick={() => setChosen(n.id)} aria-pressed={n.id === chosen} className="tap flex w-full items-center justify-between gap-3 py-2 text-start"><bdi>{n.title}</bdi><Chip tone={levelTone[levels.get(n.id) ?? 'new']}>{t(`insights.level.${levels.get(n.id) ?? 'new'}`)}</Chip></button></li>)}</ul>
      </details>
    </div>
  );
}
