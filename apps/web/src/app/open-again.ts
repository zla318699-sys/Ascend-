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
