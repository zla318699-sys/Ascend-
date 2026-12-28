import { lazy, Suspense, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { homeQuery, keys, startersQuery } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { toConcepts } from '@/plant/from-api';
import { Alive } from '@/three/gate';
import { ErrorState, Skeleton } from '@/ui/feedback';
import { PageHead, StageSet } from '@/ui/stage';
import { useWide } from '@/ui/use-wide';
import { HomeView } from './home-view';
import { NoticeBell } from './notices';

const Glasshouse = lazy(() => import('@/three/glasshouse-scene'));

/** Someone who studies past midnight has not started a new morning yet. */
const isMorning = (hour: number) => hour >= 4 && hour < 12;

/** The frame of the page while its first answer is on the way: the same shapes in the same places. */
const Waiting = () => (
  <div className="grid grid-cols-1 gap-(--gap)" role="status">
    <div className="stage min-h-64 @2xl/page:min-h-72"><StageSet /></div>
    <Skeleton className="h-26 rounded-tile" />
    <div className="bento grid-cols-1 @5xl/page:grid-cols-12"><Skeleton className="h-72 rounded-tile @5xl/page:col-span-7" /><Skeleton className="h-72 rounded-tile @5xl/page:col-span-5" /></div>
  </div>
);

export function Today() {
  const me = useAccount();
  const client = useQueryClient();
  const home = useQuery(homeQuery);
  const manage = me.permissions.includes('library.manage');
  const fresh = home.data?.subjects.length === 0 && manage;
  const starters = useQuery({ ...startersQuery, enabled: fresh });
  const add = useMutation({
    mutationFn: (slug: string) => api.post<Schemas['SubjectOut']>(`/starters/${slug}`),
    onSuccess: () => { for (const key of [['starters'], keys.subjects, keys.home]) void client.invalidateQueries({ queryKey: key }); },
  });
  const { t } = useI18n();
  // Beside a wide page the bell stands in the rail.
  const wide = useWide();
  const leaves = useMemo(() => toConcepts(home.data?.plant?.leaves ?? []), [home.data]);
  if (home.isPending) return <Waiting />;
  if (home.isError) return <div className="grid grid-cols-1 gap-(--gap)"><PageHead thing="seed" title={t('nav.today')} /><ErrorState error={home.error} onRetry={() => void home.refetch()} /></div>;
  return (
    <>
      {add.isError ? <div className="mb-4"><ErrorState error={add.error} /></div> : null}
      <HomeView home={home.data} name={me.user.display_name.split(' ')[0] ?? ''} ladder={me.user.preferences.ladder ?? [1, 4, 7, 14, 30, 60]} morning={isMorning(new Date().getHours())} corner={wide ? undefined : <NoticeBell />} {...(leaves.length > 0 ? { live: (picture) => <Alive picture={picture} ask={t('home.wake')}>{(tell) => <Suspense fallback={null}><Glasshouse label={t('home.plantAlive', { count: leaves.length })} units={leaves} {...tell} /></Suspense>}</Alive> } : {})}
        {...(starters.data ? { starters: starters.data } : {})} onAdd={(slug) => add.mutate(slug)} adding={add.isPending ? add.variables : undefined} />
    </>
  );
}
