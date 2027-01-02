import { describe, expect, it } from 'vitest';
import { CASES, counts, flip, lit, pinsAt, pinsOf, readings, reason, STEPS, written } from './port-b-rules';

const on = (tris: number, port: number, step = STEPS - 1) => pinsAt(tris, port, step).filter((p) => p.lit).map((p) => p.pin).sort();

describe('the cases at hand', () => {
  it.each([
    [0b00000000, 0b00001111, [0, 1, 2, 3], '0x0F', '15'],
    [0b00000000, 0b10001010, [1, 3, 7], '0x8A', '138'],
    [0b00000000, 0xA5, [0, 2, 5, 7], '0xA5', '165'],
    [0b00010000, 0b00010110, [1, 2], '0x16', '22'],
    [0b00000000, 0x44, [2, 6], '0x44', '68'],
  ])('TRISB %i and PORTB %i light the right ones', (tris, port, pins, hex, dec) => {
    expect(on(tris, port)).toEqual(pins);
    expect(pinsOf(lit(tris, port))).toEqual(pins);
    expect([written(port, 'hex'), written(port, 'dec')]).toEqual([hex, dec]);
    expect(CASES.some((c) => c.tris === tris && c.port === port)).toBe(true);
  });
  it('open on the first of them, and are all different', () => {
    expect(CASES[0]).toMatchObject({ tris: 0, port: 0b00001111 });
    expect(new Set(CASES.map((c) => `${c.tris} ${c.port}`)).size).toBe(CASES.length);
  });
});

describe('the rules', () => {
  it('a 0 in TRIS makes the pin an output, and a 1 an input', () => { expect(pinsAt(0b00010000, 0, 2).filter((p) => p.way === 'in').map((p) => p.pin)).toEqual([4]); });
  it('a 1 in PORT is 5 volt on the pin, and a 0 is none', () => {
    const pins = pinsAt(0, 0b00000001, 2);
    expect(pins.at(-1)).toEqual({ pin: 0, way: 'out', volt: 5, lit: true });
    expect(pins[0]).toEqual({ pin: 7, way: 'out', volt: 0, lit: false });
  });
  it('lights an LED only where TRIS is 0 and PORT is 1', () => { expect([lit(0, 0), lit(0, 1), lit(1, 0), lit(1, 1)]).toEqual([0, 1, 0, 0]); });
  it('keeps the LED of an input off whatever PORT says, and says nothing of its voltage', () => { for (const port of [0, 0xFF]) expect(pinsAt(0xFF, port, 2).every((p) => p.way === 'in' && p.volt === null && !p.lit)).toBe(true); });
  it('draws B7 on the left and B0 on the right', () => { expect(pinsAt(0, 0, 0).map((p) => p.pin)).toEqual([7, 6, 5, 4, 3, 2, 1, 0]); });
  it('writes a number three ways, always with all its places', () => {
    expect([written(5, 'bin'), written(5, 'hex'), written(5, 'dec')]).toEqual(['0b00000101', '0x05', '5']);
    expect([written(0, 'bin'), written(0, 'hex'), written(0, 'dec')]).toEqual(['0b00000000', '0x00', '0']);
  });
  it('flips one bit and leaves the others', () => { expect(flip(0b00001111, 7)).toBe(0b10001111); expect(flip(flip(0xA5, 3), 3)).toBe(0xA5); });
  it('says why an LED is as it is', () => { expect([reason(0, 16, 4), reason(0, 0, 4), reason(16, 0, 4), reason(16, 16, 4)]).toEqual(['lit', 'low', 'input', 'blocked']); });
});

describe('the program, line by line', () => {
  it('begins with inputs only, then sets the directions, then the voltages', () => {
    expect(pinsAt(0b00010000, 0xFF, 0).every((p) => p.way === 'in' && !p.lit)).toBe(true);
    expect(pinsAt(0b00010000, 0xFF, 1).map((p) => p.way)).toEqual(['out', 'out', 'out', 'in', 'out', 'out', 'out', 'out']);
    expect(on(0b00010000, 0xFF, 1)).toEqual([]);
    expect(on(0b00010000, 0xFF, 2)).toEqual([0, 1, 2, 3, 5, 6, 7]);
  });
});

describe('the questions', () => {
  it('offer the known mistakes on 0x44: B2 and B6, B3 and B6, B4 alone', () => { expect(readings(0, 0x44).map(pinsOf)).toEqual([[4], [2, 6], [3, 6]]); });
  it('offer reading from the wrong end, and forgetting TRIS', () => {
    expect(readings(0, 0b10001010).map(pinsOf)).toContainEqual([0, 4, 6]);
    expect(readings(0b00010000, 0b00010110).map(pinsOf)).toContainEqual([1, 2, 4]);
  });
  it('have two to four different answers with the right one among them, for every pair of bytes', () => {
    const wrong: string[] = [];
    for (let tris = 0; tris < 256; tris += 1) {
      const many = counts(tris);
      if (many.length < 2 || many.length > 4 || new Set(many).size !== many.length || !many.includes(8 - pinsOf(tris).length)) wrong.push(`counts ${tris}`);
      for (let port = 0; port < 256; port += 1) { const all = readings(tris, port); if (all.length < 2 || all.length > 4 || new Set(all).size !== all.length || !all.includes(lit(tris, port))) wrong.push(`${tris} ${port}`); }
    }
    expect(wrong).toEqual([]);
  });
});
