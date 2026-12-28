import type { Me } from './types';

/**
 * Which of a person's spaces this page is in: their own, or an institute's.
 *
 * The session is one for all tabs, so a page that was left open in one space would else read and write in another. Every
 * request therefore says where its page is, and the server refuses what comes from elsewhere. What the device keeps is
 * kept for each space by itself.
 */
let now: string | null = null;
export const setSpace = (id: string | null) => { now = id; };
export const spaceNow = () => now;

/** The name under which the device keeps something of this space. */
export const inSpaceOf = (id: string, key: string) => `${id}/${key}`;
export const inSpace = (key: string) => inSpaceOf(now ?? 'nobody', key);
/** Under it the reviews wait that the server has not confirmed: features/review/outbox.ts. */
export const WAITING = 'reviews.waiting';

/**
 * The shelf of a person's own words in the space that they are in. Until spaces were told apart a person had one shelf,
 * under their own name. It stays with the space that they began with, so nothing on it has to be moved.
 */
export function shelfKey(me: Pick<Me, 'user' | 'organization' | 'memberships'>): string {
  const first = me.memberships.find((o) => o.kind === 'personal') ?? me.memberships[0];
  return !first || first.id === me.organization.id ? me.user.id : `${me.user.id}.${me.organization.id}`;
}
