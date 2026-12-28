import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEMES } from '@/ade/rooms';

const folder = join(process.cwd(), 'public/objects/today');
const all = THEMES.flatMap(({ id }) => ['', '-night'].flatMap((night) => (['wide', 'tall'] as const).map((view) => ({ view, file: `${id}-${view}${night}.avif` }))));
/** Width and height as an AVIF says them of itself. */
const sizeOf = (file: string) => { const bytes = readFileSync(join(folder, file)), at = bytes.indexOf('ispe') + 8; return { width: bytes.readUInt32BE(at), height: bytes.readUInt32BE(at + 4) }; };

describe('the window of Today', () => {
  it('is there in every room, wide and tall, by day and by night, and small enough', () => {
    for (const { id } of THEMES) for (const night of ['', '-night']) for (const [view, most] of [['wide', 90], ['tall', 45]] as const) {
      const file = join(process.cwd(), 'public/objects/today', `${id}-${view}${night}.avif`);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size, file).toBeLessThan(most * 1024);
    }
  });
  it('has the same frame in all of them, the one that sunlit.css counts with', () => {
    for (const { view, file } of all) expect({ file, ...sizeOf(file) }).toEqual({ file, ...(view === 'wide' ? { width: 2625, height: 1350 } : { width: 1404, height: 1600 }) });
  });
  it('and no other picture lies beside them', () => {
    expect(readdirSync(folder).filter((file) => !all.some((one) => one.file === file))).toEqual([]);
  });
});
