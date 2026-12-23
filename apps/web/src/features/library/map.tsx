import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useMemo, useState } from 'react';
import { api } from '@/api/client';
import { usePlant } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { levelTone } from '@/features/today/today';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { Chip, EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { practiceLink } from '../advice/advice';
import { useSubject } from './subject';

const Graph = lazy(() => import('./graph'));
type Relation = Schemas['LinkOut']['relation'];

const roleOf = (l: Schemas['LinkOut'], chosen: string | null): Relation | 'needs' | 'opens' => (l.relation !== 'prerequisite' ? l.relation : l.to_id === chosen ? 'needs' : 'opens');

export function ConceptMap() {
  const { t } = useI18n();
  const { subject } = useSubject();
  const [chosen, setChosen] = useState<string | null>(null);
  const graph = useQuery({ queryKey: ['subjects', subject.id, 'graph'], queryFn: () => api.get<Schemas['GraphOut']>(`/subjects/${subject.id}/graph`) });
  const plant = usePlant(subject.id);
  const levels = useMemo(() => new Map((plant.data?.leaves ?? []).map((l) => [l.concept_id, l.level])), [plant.data]);
  if (graph.isPending) return <LoadingBlock lines={4} />;
  if (graph.isError) return <ErrorState error={graph.error} onRetry={() => void graph.refetch()} />;
  if (graph.data.nodes.length === 0) return <EmptyState title={t('library.mapNone')} />;
  const names = new Map(graph.data.nodes.map((n) => [n.id, n.title]));
  const concept = graph.data.nodes.find((n) => n.id === chosen) ?? null;
  const near = graph.data.links.filter((l) => l.from_id === chosen || l.to_id === chosen).map((l) => ({ id: l.id, title: names.get(l.from_id === chosen ? l.to_id : l.from_id) ?? '', role: roleOf(l, chosen) }));
  const roleText = (role: string) => (role === 'needs' || role === 'opens' ? t(`visual.${role}`) : t(`library.relation.${role as Relation}`));
  return (
    <div className="grid gap-5">
      <p className="text-small text-muted">{t('library.mapHint')}</p>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<Skeleton className="h-96 rounded-tile" />}><Graph graph={graph.data} levels={levels} chosen={chosen} onChoose={setChosen} /></Suspense>
        <div aria-live="polite">
          {concept ? (
            <article className="appear grid gap-3 rounded-tile border border-line bg-surface p-5">
              <header className="flex items-start justify-between gap-3"><h2 className="text-heading"><bdi>{concept.title}</bdi></h2><Chip tone={levelTone[levels.get(concept.id) ?? 'new']}>{t(`insights.level.${levels.get(concept.id) ?? 'new'}`)}</Chip></header>
              <p dir="auto">{concept.summary}</p>
              {near.length > 0 ? <ul className="grid gap-1 text-small">{near.map((n) => <li key={n.id}><span className="text-muted">{roleText(n.role)}:</span> <bdi>{n.title}</bdi></li>)}</ul> : null}
              <SourceLine source={concept.sources[0]} subjectId={subject.id} />
              <LinkButton look="quiet" to={practiceLink(subject.id, [concept.id])}>{t('library.studyConcept')}</LinkButton>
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
