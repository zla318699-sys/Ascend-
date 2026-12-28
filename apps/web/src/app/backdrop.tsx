import { WifiOff } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useOnline } from './online';

export function OfflineBanner() {
  const online = useOnline();
  const { t } = useI18n();
  return online ? null : <p role="status" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-small text-warning-text"><WifiOff size={18} aria-hidden />{t('common.offline')}</p>;
}

/** What lies behind every page. It is one layer, painted once: nothing in it moves. */
export const Backdrop = () => (
  <div aria-hidden className="backdrop fixed inset-0 -z-10"><div className="leaf-shadow aspect-4/3 w-[min(70rem,130vw)]" /></div>
);
