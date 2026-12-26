import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEMES } from '@/ade/tokens';
import { STUFFS } from '@/three/stuffs';
import { thingFor, THINGS } from './things';

const at = (path: string) => join(process.cwd(), 'public', path);
const size = (path: string) => statSync(at(path)).size;

describe('the pictures of the objects', () => {
  it('are there for every room and its declared asset fallback, at both widths, and small enough', () => {
    for (const room of THEMES) for (const thing of THINGS) for (const file of [`${thing}.avif`, `${thing}-s.avif`]) {
      const path = `objects/${room.assetRoom ?? room.id}/${file}`;
      expect(existsSync(at(path)), path).toBe(true);
      expect(size(path), path).toBeLessThan((thing === 'palace' ? 110 : 90) * 1024);
    }
  });
  it('and nothing lies there that no page asks for', () => {
    const known = new Set([...THINGS, 'spatial', 'liquid'].flatMap((t) => [`${t}.avif`, `${t}-s.avif`]));
    for (const room of THEMES) expect(readdirSync(at(`objects/${room.assetRoom ?? room.id}`)).filter((f) => !known.has(f)), room.id).toEqual([]);
  });
  it('has a material room for every colour identity, including new identities', () => {
    for (const room of THEMES) expect(Object.hasOwn(STUFFS, room.assetRoom ?? room.id), room.id).toBe(true);
  });
  it('models are light enough to be worth fetching', () => { for (const file of readdirSync(at('models'))) expect(size(`models/${file}`), file).toBeLessThan(450 * 1024); });
});

describe('the object of a subject', () => {
  it('is known by its name in either language', () => { expect(['شبكات Cisco', 'Computer Architecture', 'قواعد البيانات', 'ويندوز سيرفر', 'كتابة التقارير', 'صيانة الحاسب', 'Visual Basic', 'تاريخ'].map(thingFor)).toEqual(['switch', 'processor', 'database', 'system', 'report', 'computer', 'events', 'notebook']); });
});
