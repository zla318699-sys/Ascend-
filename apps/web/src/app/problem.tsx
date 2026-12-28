import { lazy, Suspense } from 'react';
import { ApiError } from '@/api/client';
import { ErrorState, LoadingBlock } from '@/ui/feedback';

const Missing = lazy(() => import('./missing'));

/** Why a whole page has nothing to show. An address with a name that cannot be anyone's (422) is one more thing that is not here. */
export function PageProblem({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (error instanceof ApiError && [403, 404, 422].includes(error.status)) return <Suspense fallback={<LoadingBlock lines={3} />}><Missing item /></Suspense>;
  return <ErrorState error={error} {...(onRetry ? { onRetry } : {})} />;
}
