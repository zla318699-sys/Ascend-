/** Port B of a PIC with an LED from each pin to ground. TRISB and PORTB are bytes: one bit for each pin, and B0 is the lowest. */

/** As they are drawn and written: B7 on the left. */
export const PINS = [7, 6, 5, 4, 3, 2, 1, 0] as const;
/** Before anything, after TRISB, after PORTB. */
export const STEPS = 3;
const ALL = 0xFF;

export const bitOf = (byte: number, pin: number) => (byte >> pin) & 1;
export const flip = (byte: number, pin: number) => byte ^ (1 << pin);
/** The pins whose bit is 1, from B0 up. */
export const pinsOf = (byte: number): number[] => PINS.filter((p) => bitOf(byte, p)).reverse();

export type Form = 'bin' | 'hex' | 'dec';
/** The same number as C reads it: 0b before binary, 0x before hex, nothing before decimal. */
export const written = (byte: number, form: Form) => (form === 'bin' ? `0b${byte.toString(2).padStart(8, '0')}` : form === 'hex' ? `0x${byte.toString(16).toUpperCase().padStart(2, '0')}` : String(byte));

/** The LEDs that are lit at the end: an output (0 in TRIS) with 5 volt on it (1 in PORT). */
export const lit = (tris: number, port: number) => port & ~tris & ALL;

export interface Pin { pin: number; way: 'in' | 'out'; /** What the chip puts on it. On an input, nothing. */ volt: 0 | 5 | null; lit: boolean }
/** The pins after so many lines. Until they are written, TRISB is all 1 and the lab takes PORTB as all 0. */
export function pinsAt(tris: number, port: number, step: number): Pin[] {
  const [way, out] = [step > 0 ? tris : ALL, step > 1 ? port : 0];
  return PINS.map((pin) => (bitOf(way, pin) ? { pin, way: 'in', volt: null, lit: false } : { pin, way: 'out', volt: bitOf(out, pin) ? 5 : 0, lit: bitOf(lit(way, out), pin) === 1 }));
}

/** Why the LED of a pin ends as it does. `blocked` is an input with a 1 in PORT, which changes nothing. */
export type Reason = 'lit' | 'low' | 'input' | 'blocked';
export const reason = (tris: number, port: number, pin: number): Reason => (bitOf(tris, pin) ? (bitOf(port, pin) ? 'blocked' : 'input') : bitOf(port, pin) ? 'lit' : 'low');

// --- what the learner is asked ---
const different = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
/** How many pins become outputs, beside what comes of taking 1 for an output. */
export function counts(tris: number): number[] {
  const inputs = pinsOf(tris).length;
  return different([8 - inputs, inputs, ...(inputs === 4 ? [8] : [])]);
}
const mirror = (byte: number) => PINS.reduce<number>((all, p) => all | (bitOf(byte, p) << (7 - p)), 0);
/** Which LEDs light, beside what the usual mistakes give: counting from the left, forgetting TRIS, and taking 0 for lit. */
export function readings(tris: number, port: number): number[] {
  // What people answer to 0x44: the third square called B3, or the digit 4 taken for the pin.
  if (tris === 0 && port === 0x44) return [0x10, 0x44, 0x48];
  const all = different([lit(tris, port), lit(tris, mirror(port)), port, lit(tris, ~port)]);
  return all.length > 1 ? all : [...all, ALL];
}

export interface Case { tris: number; port: number; form: Form }
/** Numbers of the exams and the notes, each written as it stands there. */
export const CASES: Case[] = [
  { tris: 0, port: 0b00001111, form: 'bin' }, { tris: 0, port: 0b10001010, form: 'bin' }, { tris: 0, port: 0xA5, form: 'hex' }, { tris: 0, port: 0x44, form: 'hex' }, { tris: 0b00010000, port: 0b00010110, form: 'bin' },
];
