import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { FocusFrame } from '@/app/focus';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { ErrorState, Held } from '@/ui/feedback';
import { FocusTimer } from './focus-timer';
import { blockReason, blockTitle } from './blocks';

const own = words({ now: 'اللي عليه الدور', nothing: 'مفيش حاجة في الخطة دلوقتي. ذاكر اللي تحبه.' }, { now: 'Next in your plan', nothing: 'Nothing in the plan right now. Study what you like.' });

/** One clock, one task, nothing else on the screen. */
export function FocusPage() {
  const i18n = useI18n();
  const say = useWords(own);
  const navigate = useNavigate();
  const plan = useQuery({ queryKey: keys.plan, queryFn: () => api.get<Schemas['PlanOut']>('/plan') });
  const next = plan.data?.days.find((d) => d.day === plan.data.today)?.blocks.find((b) => b.status === 'planned');
  return (
    <FocusFrame onLeave={() => void navigate('/plan')} leaveLabel={i18n.t('common.close')}>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 pb-10">
        <FocusTimer big />
        <section className="grid max-w-md justify-items-center gap-1 text-center">
          <h2 className="text-small text-muted">{say('now')}</h2>
          {next ? <><p className="font-title text-heading"><bdi>{blockTitle(next, i18n)}</bdi></p><p className="text-small text-muted">{blockReason(next, i18n)}{i18n.comma}{i18n.minutes(next.minutes)}</p></> : plan.isError ? <ErrorState error={plan.error} onRetry={() => void plan.refetch()} /> : <p className="text-muted"><Held known={!plan.isPending} lines={[2, 2]}>{say('nothing')}</Held></p>}
        </section>
      </div>
    </FocusFrame>
  );
}
