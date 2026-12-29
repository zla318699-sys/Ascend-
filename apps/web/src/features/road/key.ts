/** Turns the lock of app/lock.ts on this device. The routes are made once, so the app begins anew. */
export function turnRoad(open: boolean) {
  try { if (open) localStorage.setItem('ascend.road', 'open'); else localStorage.removeItem('ascend.road'); } catch { /* storage blocked: it stays locked */ }
  window.location.assign('/');
}
