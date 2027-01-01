/** Two routers on one serial line, and the check that goes up it from the bottom. Everything the lab shows is worked out here. */

export const NAMES = ['R1', 'R2'] as const;
export type Name = (typeof NAMES)[number];
/** The end that sets the speed of the line. It is the same one in every case. */
export const DCE: Name = 'R1';
/** Each setting and the values it steps through. The line is 192.168.2.0/30, and `host` is the last number of an address. */
export const CHOICES = {
  port: ['no shutdown', 'shutdown'],
  clock: ['', '64000'],
  encapsulation: ['hdlc', 'ppp'],
  authentication: ['pap', 'chap'],
  host: [0, 1, 2, 3, 5],
} as const;
export type Key = keyof typeof CHOICES;
export type Router = { [K in Key]: (typeof CHOICES)[K][number] };
export type Line = Record<Name, Router>;
export type Change = { [K in Key]: { who: Name; key: K; value: Router[K] } }[Key];

/** What is checked, from the bottom up. `clock` has no number of a layer. */
export const STOPS = ['port', 'clock', 'frame', 'address'] as const;
export type Stop = (typeof STOPS)[number];
export type Kind = 'closed' | 'none' | 'extra' | 'swapped' | 'encapsulation' | 'authentication' | 'unfit' | 'same';
/** `key` is the setting that is wrong, and `who` has it. Where two ends differ, it is both of them. */
export interface Fault { stop: Stop; kind: Kind; key: Key; who: Name[] }

/** The settings that count on a router now: only ppp asks for a kind of authentication. */
export const rows = (r: Router): Key[] => ['port', 'clock', 'encapsulation', ...(r.encapsulation === 'ppp' ? ['authentication' as const] : []), 'host'];
export const ip = (host: number) => `192.168.2.${host}`;
/** A setting as it is typed. Nothing is typed where there is no speed. */
export const command = <K extends Key>(key: K, value: Router[K]): string => (key === 'port' || value === '' ? String(value)
  : key === 'host' ? `ip address ${ip(Number(value))} 255.255.255.252` : `${{ clock: 'clock rate', encapsulation: 'encapsulation', authentication: 'ppp authentication' }[key as 'clock']} ${value}`);

/** What an address is in a network of four: the first is its name, the last is for everybody, and the two between are for the two ends. */
export const standing = (host: number) => (host > 3 ? 'outside' : host === 0 ? 'network' : host === 3 ? 'broadcast' : 'free');

export function faultAt(line: Line, stop: Stop): Fault | null {
  const who = (wrong: (r: Router, n: Name) => boolean) => NAMES.filter((n) => wrong(line[n], n));
  const { R1, R2 } = line;
  if (stop === 'port') { const closed = who((r) => r.port === 'shutdown'); return closed.length ? { stop, kind: 'closed', key: 'port', who: closed } : null; }
  if (stop === 'clock') {
    const missing = line[DCE].clock === '', extra = who((r, n) => n !== DCE && r.clock !== '');
    return missing && extra.length ? { stop, kind: 'swapped', key: 'clock', who: [...NAMES] } : missing ? { stop, kind: 'none', key: 'clock', who: [DCE] } : extra.length ? { stop, kind: 'extra', key: 'clock', who: extra } : null;
  }
  if (stop === 'frame') {
    const kind = R1.encapsulation !== R2.encapsulation ? 'encapsulation' : R1.encapsulation === 'ppp' && R1.authentication !== R2.authentication ? 'authentication' : null;
    return kind && { stop, kind, key: kind, who: [...NAMES] };
  }
  const unfit = who((r) => standing(r.host) !== 'free');
  return unfit.length ? { stop, kind: 'unfit', key: 'host', who: unfit } : R1.host === R2.host ? { stop, kind: 'same', key: 'host', who: [...NAMES] } : null;
}
/** The fault to mend first. Nothing above it can work before it does. */
export const firstFault = (line: Line): Fault | null => STOPS.map((s) => faultAt(line, s)).find((f) => f !== null) ?? null;

export type LampState = 'left' | 'lit' | 'dark' | 'waits';
/** The lamps after `seen` of them have been checked. One above the dark one waits for it, whatever its own settings are. */
export function lamps(line: Line, seen: number): LampState[] {
  const first = firstFault(line);
  const dark = first ? STOPS.indexOf(first.stop) : STOPS.length;
  return STOPS.map((_, n) => (n >= seen ? 'left' : n < dark ? 'lit' : n === dark ? 'dark' : 'waits'));
}

/** What mends the first fault with the fewest lines to type. */
export function fix(line: Line): Change[] {
  const fault = firstFault(line);
  if (!fault) return [];
  if (fault.stop === 'port') return fault.who.map((who) => ({ who, key: 'port', value: 'no shutdown' }));
  if (fault.stop === 'clock') return fault.who.map((who) => ({ who, key: 'clock', value: who === DCE ? '64000' : '' }));
  if (fault.kind === 'encapsulation') return NAMES.filter((n) => line[n].encapsulation === 'hdlc').map((who) => ({ who, key: 'encapsulation', value: 'ppp' }));
  if (fault.kind === 'authentication') return [{ who: 'R2', key: 'authentication', value: line.R1.authentication }];
  const ways = ([[1, 2], [2, 1]] as const).map((way) => NAMES.flatMap((who, n): Change[] => (line[who].host === way[n] ? [] : [{ who, key: 'host', value: way[n]! }])));
  return ways[1]!.length < ways[0]!.length ? ways[1]! : ways[0]!;
}
export const apply = (line: Line, changes: Change[]): Line => changes.reduce<Line>((l, c) => ({ ...l, [c.who]: { ...l[c.who], [c.key]: c.value } }), line);
/** One tap on a setting: its next value, and after the last one the first again. */
export function next(line: Line, who: Name, key: Key): Line {
  const all: readonly Router[Key][] = CHOICES[key];
  return apply(line, [{ who, key, value: all[(all.indexOf(line[who][key]) + 1) % all.length] } as Change]);
}

const at = (r1: Partial<Router>, r2: Partial<Router>): Line => {
  const right: Router = { port: 'no shutdown', clock: '', encapsulation: 'hdlc', authentication: 'pap', host: 2 };
  return { R1: { ...right, clock: '64000', host: 1, ...r1 }, R2: { ...right, ...r2 } };
};
/** Four lines that do not work. Whatever is not named here is right. */
export const CASES: readonly Line[] = [
  at({}, { port: 'shutdown' }),
  at({ encapsulation: 'ppp' }, { encapsulation: 'hdlc' }),
  at({ encapsulation: 'ppp', authentication: 'pap' }, { encapsulation: 'ppp', authentication: 'chap', host: 3 }),
  at({ clock: '' }, { clock: '64000' }),
];
