import { newId } from '@/api/id';
import { shelfOf } from '@/store/shelf';
import { remote } from './live';
import { createSync } from './sync';

/** Sends what still waits and says how many notes would be lost if this device were cleared now. */
export async function settle(userId: string): Promise<number> {
  const sync = createSync(shelfOf(userId), remote, (title) => title, newId);
  if ((await sync.unsent()) === 0) return 0;
  await Promise.race([sync.run().catch(() => undefined), new Promise((done) => setTimeout(done, 6000))]);
  return sync.unsent();
}
