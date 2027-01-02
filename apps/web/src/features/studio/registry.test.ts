import { describe, expect, it } from 'vitest';
import { FIELDS, fieldsFor, SIMS, simOf, simsFor } from './registry';

describe('the simulations', () => {
  // First of all here, because only the first time is slow: Study asks this while it opens, and on a slow phone it was busy with it for four tenths of a second.
  it('are looked for in no time, also the first time', () => {
    const began = performance.now();
    for (let i = 0; i < 200; i += 1) simsFor(`مفهوم رقم ${i} من غير محاكاة`);
    expect(performance.now() - began).toBeLessThan(40);
  });
  it('cover every field, each under one name, in both languages', () => {
    expect(new Set(SIMS.map((s) => s.id)).size).toBe(SIMS.length);
    expect(new Set(SIMS.map((s) => s.sketch)).size).toBe(SIMS.length);
    for (const f of FIELDS) expect(SIMS.some((s) => s.field === f.id), f.id).toBe(true);
    for (const s of SIMS) { expect(s.title.every(Boolean) && s.about.every(Boolean)).toBe(true); expect(s.minutes).toBeGreaterThan(0); }
  });
  it('keep the names that lessons already use', () => { for (const name of ['mac-learning', 'vlan', 'stp', 'cpu-cycle', 'sql-join', 'inside-computer', 'workshop', 'shell-tree', 'macro-run', 'serial-line', 'port-b', 'formula-table']) expect(simOf(name), name).toBeDefined(); });
  it('load, every one of them', async () => { for (const s of SIMS) expect(typeof (await s.load()).default, s.id).toBe('function'); }, 30_000);
  it('are found by the name of an idea, and only by its whole name', () => {
    expect(simsFor('جدول MAC').map((s) => s.id)).toContain('mac-learning');
    expect(simsFor('المفتاح الأجنبي').map((s) => s.id)).toEqual(['erd']);
    expect(simsFor('Foreign Key').map((s) => s.id)).toEqual(['erd']);
    expect(simsFor('بروتوكول شجرة الامتداد').map((s) => s.id)).toEqual(['stp']);
    expect(simsFor('LAN')).toEqual([]);
    // A name inside a sentence, beside a sign, and written with other vowels and letters.
    expect(simsFor('ما هو الـ MAC Table؟').map((s) => s.id)).toEqual(simsFor('MAC Table').map((s) => s.id));
    expect(simsFor('إختيار (VLAN)').map((s) => s.id)).toContain('vlan');
    expect(simsFor('VLANs')).toEqual([]);
  });
  it('say what comes before them, within their own subject and never in a circle', () => {
    for (const s of SIMS) {
      const seen = [s.id];
      for (let at = s; at.after; at = simOf(at.after)!) { expect(simOf(at.after)?.field, `${at.id} after ${at.after}`).toBe(s.field); expect(seen).not.toContain(at.after); seen.push(at.after); }
    }
  });
  it('belong to the subjects of this term first, and an older subject keeps its own for whoever has it', () => {
    expect(fieldsFor([]).map((f) => f.slug)).toEqual(['kab', 'linux', 'advanced-databases', 'wan', 'applied-labs', 'office-apps']);
    expect(fieldsFor(['kab', 'switching']).map((f) => f.slug)).toEqual(['kab', 'linux', 'advanced-databases', 'wan', 'applied-labs', 'office-apps', 'switching']);
  });
});
