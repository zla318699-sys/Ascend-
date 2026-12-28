import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { staysBelow } from '@/ui/stays';
import { openAgain } from './open-again';

/** Asks before replacing the running version, so nobody loses an answer mid-exam. */
export function UpdatePrompt() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const { needRefresh: [ready, setReady] } = useRegisterSW({
    onRegisteredSW: (_url, registration) => { if (registration) setInterval(() => void registration.update(), 60 * 60_000); },
  });
  if (!ready) return null;
  return (
    <div ref={staysBelow} role="status" className="appear fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-lg flex-wrap items-center gap-2 rounded-tile border border-line bg-overlay px-4 py-3 shadow-high lg:bottom-6">
      <p className="flex-1 text-small">{t('update.ready')}</p>
      <Button look="plain" onClick={() => setReady(false)}>{t('update.later')}</Button>
      <Button busy={busy} onClick={() => { setBusy(true); void openAgain(); }}>{t('update.apply')}</Button>
    </div>
  );
}
