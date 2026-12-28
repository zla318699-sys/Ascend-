import { lazy, Suspense, useState, type ComponentType } from 'react';
import { useLocation } from 'react-router';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { EmptyState } from '@/ui/feedback';
import { openAgain } from './open-again';

/** The drawing comes by itself, if it can: a page may have fallen because nothing can be fetched now. */
interface DrawnProps { name: 'plug'; show?: boolean }
const Sketch = lazy<ComponentType<DrawnProps>>(() => import('@/ui/sketch').then((m) => ({ default: m.Sketch }), () => ({ default: () => null })));
const Drawn = ({ name }: DrawnProps) => <Suspense fallback={<div className="aspect-5/4" />}><Sketch name={name} show /></Suspense>;

/** A page that fell, in its own place: the bars around it stay, and with them the way out. */
export function PageError() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <EmptyState level={1} drawing={<Drawn name="plug" />} title={t('errors.page')} hint={t('errors.pageHint')} action={<>
      <Button busy={busy} onClick={() => { setBusy(true); void openAgain(); }}>{t('common.retry')}</Button>
      {pathname === '/' ? null : <LinkButton look="plain" to="/">{t('errors.home')}</LinkButton>}
    </>} />
  );
}

/** The same for a page without bars, and for the bars themselves. */
export const RouteError = () => <main className="grid min-h-dvh place-items-center"><PageError /></main>;
