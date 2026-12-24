import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { SelectField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Tile } from '@/ui/tile';
import { InsightsView } from './view';

export function InsightsPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const subjects = useSubjects();
  const chosen = params.get('subject') ?? subjects.data?.[0]?.id;
  const insights = useQuery({ queryKey: [...keys.insights, chosen], queryFn: () => api.get<Schemas['InsightsOut']>('/insights', { subject_id: chosen }), enabled: Boolean(chosen), placeholderData: keepPreviousData });
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="rings" word="Growth" title={t('insights.title')} action={subjects.isPending ? <Skeleton className="h-19.5 w-full sm:w-64" /> : subjects.data && subjects.data.length > 1 ? <div className="w-full sm:w-64"><SelectField label={t('insights.subject')} value={chosen} onChange={(e) => setParams({ subject: e.target.value }, { replace: true })}>{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField></div> : null} />
      {subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} />
        : subjects.data?.length === 0 ? <Tile><EmptyState drawing={<Sketch name="plot" show />} title={t('insights.none')} hint={t('today.emptyHint')} action={<LinkButton to="/library">{t('today.emptyAction')}</LinkButton>} /></Tile>
          : insights.isError ? <ErrorState error={insights.error} onRetry={() => void insights.refetch()} />
            : insights.data ? <div className={cx('transition-opacity duration-(--motion-quick)', insights.isPlaceholderData && 'opacity-60')}><InsightsView data={insights.data} own /></div> : <LoadingBlock lines={6} />}
    </div>
  );
}
