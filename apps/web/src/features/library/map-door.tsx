import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router';
import { homeQuery, useSubjects } from '@/api/queries';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { Tile } from '@/ui/tile';

/** The map from the navigation. It opens at the subject that was studied last, and the map itself leads to the others. */
export function MapDoor() {
  const { t } = useI18n();
  const subjects = useSubjects();
  const home = useQuery(homeQuery);
  if (subjects.isError) return <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} />;
  // Whoever only reads has no page of today to ask, and begins with the first subject.
  if (subjects.isPending || home.isPending) return <LoadingBlock lines={4} />;
  const known = subjects.data.filter((s) => s.concepts > 0);
  const last = known.find((s) => s.id === home.data?.plant?.subject.id) ?? known[0];
  if (last) return <Navigate to={`/library/${last.id}/map`} replace />;
  return <Tile className="p-2"><EmptyState drawing={<Sketch name="settle" show />} title={t('nav.map')} hint={t('library.mapNone')} action={<LinkButton to="/library">{t('today.emptyAction')}</LinkButton>} /></Tile>;
}
