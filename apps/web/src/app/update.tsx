import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { staysBelow } from '@/ui/stays';

const settled = (worker: ServiceWorker) => new Promise<void>((done) => {
  const look = () => { if (worker.state !== 'installing') done(); };
  worker.addEventListener('statechange', look);
  look();
});

/**
 * Opens the page again, in the newest version of the app. The one on this device asks for its code by name, and after
 * another version is published the server no longer has it: without this the same page would fall at every try.
 */
export async function openAgain() {
  const takeNewest = async () => {
    const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    const here = await workers?.getRegistration();
    if (!workers || !here) return;
    if (!here.waiting) await here.update().catch(() => undefined);
    if (!here.waiting && here.installing) await settled(here.installing);
    if (!here.waiting) return;
    const taken = new Promise<void>((done) => workers.addEventListener('controllerchange', () => done(), { once: true }));
    here.waiting.postMessage({ type: 'SKIP_WAITING' });
    await taken;
  };
  await Promise.race([takeNewest().catch(() => undefined), new Promise((late) => setTimeout(late, 20_000))]);
  location.reload();
}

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
