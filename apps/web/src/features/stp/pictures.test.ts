import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LINKS, START, SWITCHES, type Net } from './net';
import { STAGES, begin, pictureOf } from './state';

const folder = join(process.cwd(), 'public/objects/stp');
/** Every state the lab can come to: who has the lowest priority, which cable is cut, how far the tree is, and the protocol off. */
const nets: Net[] = [null, ...SWITCHES].flatMap((first) => [null, ...LINKS].flatMap((cut) => [true, false].map((on) => ({ priority: { ...START.priority, ...(first ? { [first]: 0 } : {}) }, cut: on ? cut : null, on }))));
const asked = new Set(nets.flatMap((net) => STAGES.map((_, stage) => pictureOf({ ...begin('tree'), net, stage }))));

describe('the photographs of the lab', () => {
  it('are there for every state it can come to, wide and tall, by day and by night, and small enough', () => {
    for (const name of asked) for (const night of ['', '-night']) for (const [shape, most] of [['wide', 45], ['tall', 24]] as const) {
      const file = join(folder, `${shape}-${name}${night}.avif`);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size, file).toBeLessThan(most * 1024);
    }
  });
  it('and none lies there that no state asks for', () => {
    expect(readdirSync(folder).filter((file) => !asked.has(file.replace(/^(wide|tall)-|(-night)?\.avif$/g, '')))).toEqual([]);
  });
});
