import { describe, expect, it } from 'vitest';
import type { Schemas } from '@/api/types';
import { firstPalace, move, names, newSpot, setIdea, wrongWith } from './palace-places';

const card = (id: string, hint = ''): Schemas['CardOut'] => ({ id, concept_id: `c-${id}`, subject_id: 's', front: id, back: '', hint, stage: 0, last_reviewed_at: null, lapses: 0, reviews: 0, due_at: '', suspended: false }) as unknown as Schemas['CardOut'];
const usual = ['الباب', 'الصالة', 'المطبخ'];

describe('a palace', () => {
  it('begins with the usual corners, an idea in each', () => {
    expect(firstPalace([card('a'), card('b')], usual).map((s) => [s.name, s.card])).toEqual([['الباب', 'a'], ['الصالة', 'b'], ['المطبخ', null]]);
  });
  it('comes back from the hints of the time before it was kept whole', () => {
    const found = firstPalace([card('a'), card('b', 'السطوح: قطة'), card('c', 'الصالة')], usual);
    expect(found.map((s) => [s.name, s.card, s.picture])).toEqual(expect.arrayContaining([['السطوح', 'b', 'قطة'], ['الصالة', 'c', ''], ['الباب', 'a', '']]));
    expect(found).toHaveLength(3);
  });
  it('never has an idea in two places, and loses none', () => {
    const spots = [newSpot('١', 'a'), newSpot('٢', 'b'), newSpot('٣')];
    expect(setIdea(spots, 0, 'b').map((s) => s.card)).toEqual(['b', 'a', null]);
    expect(setIdea(spots, 2, 'a').map((s) => s.card)).toEqual([null, 'b', 'a']);
    expect(setIdea(spots, 0, null).map((s) => s.card)).toEqual([null, 'b', null]);
  });
  it('changes its order one step at a time and stops at the ends', () => {
    const spots = [newSpot('١'), newSpot('٢'), newSpot('٣')];
    expect(move(spots, 0, 1).map((s) => s.name)).toEqual(['٢', '١', '٣']);
    expect(move(spots, 0, -1)).toBe(spots);
  });
  it('cannot be kept with a place that has no name or the name of another', () => {
    expect(wrongWith([newSpot('الباب'), newSpot(' ')])).toBe('nameEmpty');
    expect(wrongWith([newSpot('Door'), newSpot('door ')])).toBe('nameTwice');
    expect(wrongWith([newSpot('الباب')])).toBeNull();
  });
  it('knows an idea that is written the way people write', () => {
    expect(names('الاغراق', 'الإغراق')).toBe(true);
    expect(names('mac', 'جدول MAC')).toBe(true);
    expect(names('ا', 'الإغراق')).toBe(false);
    expect(names('السويتش', 'الإغراق')).toBe(false);
  });
});
