/// <reference lib="webworker" />
/**
 * Offline shell. Only build files are ever cached.
 *
 * Nothing under /api/ is intercepted, so no response that belongs to a person can
 * reach Cache Storage. Personal offline data lives in IndexedDB (src/api/offline.ts)
 * and is deleted at sign-out.
 */
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

declare let self: ServiceWorkerGlobalScope;

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();

registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }));

// Heavy code (3D, PDF, charts) is kept after its first use. Names carry a content hash.
registerRoute(
  ({ url, request }) => url.origin === self.location.origin && url.pathname.startsWith('/assets/') && ['script', 'style', 'font', 'worker'].includes(request.destination),
  new CacheFirst({ cacheName: 'ascend-code' }),
);

// Pictures of objects and their models. An address with a mark never changes what it holds; the few without one are looked at again.
const things = ({ url }: { url: URL }) => url.origin === self.location.origin && /^\/(objects|models|worlds)\//.test(url.pathname);
const keep = { cacheName: 'ascend-things', plugins: [new ExpirationPlugin({ maxEntries: 140, purgeOnQuotaError: true })] };
registerRoute((r) => things(r) && r.url.searchParams.has('v'), new CacheFirst(keep));
registerRoute((r) => things(r), new StaleWhileRevalidate(keep));

self.addEventListener('message', (event) => {
  if ((event.data as { type?: string } | null)?.type === 'SKIP_WAITING') void self.skipWaiting();
});
