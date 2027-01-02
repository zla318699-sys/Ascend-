import { lazy, Suspense } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { departure, useMe, useSavedLook } from '@/api/session';
import type { Me } from '@/api/types';
import { useI18n } from '@/i18n';
import { ErrorState } from '@/ui/feedback';
import { roadIsOpen } from './lock';

// Nothing that the first look at a page needs.
const SendWaiting = lazy(() => import('./waiting'));

export function Splash() {
  const { t } = useI18n();
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <span className="arch breathe block h-24 w-18 bg-feature" aria-hidden />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}

/** What the way in knows about whoever comes to it: where they were going, and whether their session ended by itself. */
export interface Arrival { from?: string; expired?: boolean; recovered?: boolean }

export function RequireAccount() {
  const me = useMe();
  useSavedLook(me.data);
  const location = useLocation();
  if (me.isPending) return <Splash />;
  if (me.isError) return <main className="mx-auto grid min-h-dvh max-w-md content-center px-5"><ErrorState error={me.error} onRetry={() => void me.refetch()} /></main>;
  if (!me.data) return <Navigate to={roadIsOpen() ? '/code' : '/signin'} replace state={departure.chosen ? null : { from: location.pathname + location.search + location.hash, expired: departure.expired } satisfies Arrival} />;
  if (!me.data.user.onboarded && location.pathname !== '/welcome') return <Navigate to="/welcome" replace state={{ from: location.pathname + location.search + location.hash } satisfies Arrival} />;
  // Another space is another set of pages: nothing that was chosen or typed in the one is carried into the other.
  return <><Outlet key={me.data.organization.id} context={me.data} /><Suspense key={`${me.data.organization.id} waiting`} fallback={null}><SendWaiting /></Suspense></>;
}

export function GuestOnly() {
  const me = useMe();
  const location = useLocation();
  if (me.isPending) return <Splash />;
  const from = (location.state as Arrival | null)?.from;
  return me.data ? <Navigate to={from ?? '/'} replace /> : <Outlet />;
}

export function useAccount(): Me {
  const { data } = useMe();
  if (!data) throw new Error('useAccount needs RequireAccount');
  return data;
}
