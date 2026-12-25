import { newId } from '@/api/id';
import { shelfKey } from '@/api/space';
import type { Me } from '@/api/types';
import { shelvesOf } from '@/store/names';
import { shelfOf } from '@/store/shelf';
import { remote } from './live';
import { createSync } from './sync';

const syncOf = (key: string) => createSync(shelfOf(key), remote, (title) => title, newId);

/** Sends what still waits in this space, for as long as somebody would wait for it. */
export async function carryOver(me: Me): Promise<void> {
  const sync = syncOf(shelfKey(me));
  if ((await sync.unsent()) > 0) await Promise.race([sync.run().catch(() => undefined), new Promise((done) => setTimeout(done, 6000))]);
}

/** The same, and then how many notes would be lost if this device were cleared now. Those of another space can only be sent from there. */
export async function settle(me: Me): Promise<number> {
  await carryOver(me);
  let left = 0;
  for (const key of new Set([...shelvesOf(me.user.id), shelfKey(me)])) left += await syncOf(key).unsent();
  return left;
}
