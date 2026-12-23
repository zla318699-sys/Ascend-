import { describe, expect, it } from 'vitest';
import { parseLadder } from './ladder';

describe('review ladder', () => {
  it('reads Arabic or Latin digits with any comma', () => {
    expect(parseLadder('١، ٤، ٧، ١٤')).toEqual([1, 4, 7, 14]);
    expect(parseLadder('1,3 , 10')).toEqual([1, 3, 10]);
  });
  it('accepts only 2 to 10 rising numbers between 1 and 365', () => {
    expect(parseLadder('5')).toBeNull();
    expect(parseLadder('1, 1, 2')).toBeNull();
    expect(parseLadder('0, 3')).toBeNull();
    expect(parseLadder('1, 400')).toBeNull();
    expect(parseLadder('1, two')).toBeNull();
    expect(parseLadder('1, 2.5')).toBeNull();
    expect(parseLadder('1,2,3,4,5,6,7,8,9,10,11')).toBeNull();
  });
});
