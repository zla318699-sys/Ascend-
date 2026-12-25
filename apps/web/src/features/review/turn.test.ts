import { describe, expect, it } from 'vitest';
import { unseal } from './turn';

// Made by apps/api/ascend/memory/service.py, so the two sides are held to the same seal.
const ID = '01a2ad3c-5f82-7ab7-87f3-9adbf5273daf';
const SEALED = 'eoDPXTzpWI2n0UJ8LKPlHNgqdLaHKKIDpysyAn//kHaAehUchzujMV57QnwsoR3iQOGN5dtb+W4D00NeLKHkLtkSjxB/oAnY8oH5voYFB49a/4EcfeMd1u6duOHVBeUA2CN1loczWm8+KhwDUv61dot7Kx4i';

describe('a card kept for a day without a network', () => {
  it('opens to what the server closed in it', () => {
    expect(unseal(ID, SEALED)).toEqual({ back: 'السويتش بيحفظ عنوان MAC لكل منفذ', sources: [], again: 'دفتر عناوين' });
  });
  it('does not show its words to whoever comes past', () => { expect(atob(SEALED)).not.toMatch(/back|MAC/); });
});
