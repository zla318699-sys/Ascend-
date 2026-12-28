import type { Schemas } from '@/api/types';
import { normalise } from '@/features/search/arabic';

type Card = Schemas['CardOut'];
/** One place on the way. The key is only for the page: a place can be renamed and stays the same place. */
export interface Spot { key: string; name: string; card: string | null; picture: string }
export const MOST = 10;
/** How many corners the drawn room has. The places after them stand on the second floor of the same house. */
export const CORNERS = 5;

let made = 0;
export const newSpot = (name: string, card: string | null = null, picture = ''): Spot => ({ key: `p${(made += 1)}`, name, card, picture });
export const toSpots = (places: Schemas['Place'][]): Spot[] => places.map((p) => newSpot(p.name, p.card_id ?? null, p.picture ?? ''));
export const toPlaces = (spots: Spot[]): Schemas['Place'][] => spots.map((s) => ({ name: s.name.trim(), card_id: s.card, picture: s.picture.trim() }));
export const same = (a: Schemas['Place'][], b: Schemas['Place'][]) => JSON.stringify(a.map((p) => [p.name, p.card_id ?? null, p.picture ?? ''])) === JSON.stringify(b.map((p) => [p.name, p.card_id ?? null, p.picture ?? '']));

/**
 * A palace to begin with. Before palaces were kept whole, their places lived only in the hints of the cards, "place:
 * picture", so what was made then comes back from there. Whatever is still without a place takes the usual corners.
 */
export function firstPalace(cards: Card[], usual: string[]): Spot[] {
  const placed = cards.filter((c) => c.concept_id && c.hint.trim() && c.hint.split(':')[0]!.trim().length <= 60).slice(0, MOST)
    .map((c) => { const [name = '', ...rest] = c.hint.split(':'); return newSpot(name.trim(), c.id, rest.join(':').trim()); });
  const names = new Set(placed.map((s) => s.name));
  const free = cards.filter((c) => !placed.some((s) => s.card === c.id));
  const fresh = usual.filter((name) => !names.has(name)).slice(0, Math.max(0, usual.length - placed.length)).map((name) => newSpot(name, free.shift()?.id ?? null));
  // The usual corners keep the usual order, whichever of them came back from a hint.
  return [...placed, ...fresh].sort((a, b) => { const [i, j] = [usual.indexOf(a.name), usual.indexOf(b.name)]; return i < 0 || j < 0 ? 0 : i - j; });
}

/** Puts an idea in a place. Where it stood before gets what stood here, so nothing is lost and nothing stands twice. */
export function setIdea(spots: Spot[], at: number, card: string | null): Spot[] {
  const here = spots[at]!.card;
  return spots.map((s, i) => (i === at ? { ...s, card } : card !== null && s.card === card ? { ...s, card: here } : s));
}
export function move(spots: Spot[], at: number, by: -1 | 1): Spot[] {
  const to = at + by;
  if (to < 0 || to >= spots.length) return spots;
  const next = [...spots];
  [next[at], next[to]] = [next[to]!, next[at]!];
  return next;
}
/** What stops a palace from being kept, or nothing. */
export function wrongWith(spots: Spot[]): 'nameEmpty' | 'nameTwice' | null {
  const names = spots.map((s) => s.name.trim().toLocaleLowerCase());
  return names.some((n) => !n) ? 'nameEmpty' : new Set(names).size < names.length ? 'nameTwice' : null;
}
/** Whether what someone wrote names the idea, as people write: without a hamza, or only the word that matters. */
export function names(written: string, idea: string): boolean {
  const [a, b] = [normalise(written).trim(), normalise(idea).trim()];
  return a.length >= 2 && (b.includes(a) || a.includes(b));
}
