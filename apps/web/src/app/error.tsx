import { isRouteErrorResponse, useRouteError } from 'react-router';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { EmptyState } from '@/ui/feedback';

export function NotFound() {
  const { t } = useI18n();
  return <EmptyState level={1} title={t('errors.missing')} hint={t('errors.missingHint')} action={<LinkButton to="/">{t('errors.home')}</LinkButton>} />;
}

export function RouteError() {
  const error = useRouteError();
  const { t } = useI18n();
  if (isRouteErrorResponse(error) && error.status === 404) return <main className="grid min-h-dvh place-items-center"><NotFound /></main>;
  return (
    <main className="grid min-h-dvh place-items-center">
      <EmptyState level={1} title={t('errors.page')} hint={t('errors.pageHint')} action={<Button onClick={() => location.reload()}>{t('common.retry')}</Button>} />
    </main>
  );
}
