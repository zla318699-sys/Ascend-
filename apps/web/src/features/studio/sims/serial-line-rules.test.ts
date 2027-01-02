import { describe, expect, it } from 'vitest';
import { apply, CASES, CHOICES, command, faultAt, firstFault, fix, lamps, next, rows, standing, STOPS, type Key, type Line, type Router } from './serial-line-rules';

/** A line that works, with what a test changes on either end. */
const good: Router = { port: 'no shutdown', clock: '', encapsulation: 'ppp', authentication: 'chap', host: 2 };
const line = (r1: Partial<Router> = {}, r2: Partial<Router> = {}): Line => ({ R1: { ...good, clock: '64000', host: 1, ...r1 }, R2: { ...good, ...r2 } });
const dark = (l: Line) => { const f = firstFault(l); return f ? `${f.stop}:${f.kind}:${f.who.join('+')}` : 'connected'; };
const typed = (l: Line) => fix(l).map((c) => `${c.who} ${command(c.key, c.value) || `no ${c.key}`}`);
const mended = (l: Line) => apply(l, fix(l));

describe('the four cases', () => {
  it('1: R2 is shut down, so the first lamp is dark', () => {
    expect(dark(CASES[0]!)).toBe('port:closed:R2');
    expect(typed(CASES[0]!)).toEqual(['R2 no shutdown']);
    expect(dark(mended(CASES[0]!))).toBe('connected');
  });
  it('2: ppp against hdlc is a fault of the second layer, and hdlc on both is an answer too', () => {
    expect(dark(CASES[1]!)).toBe('frame:encapsulation:R1+R2');
    expect(typed(CASES[1]!)).toEqual(['R2 encapsulation ppp']);
    expect(dark(mended(CASES[1]!))).toBe('connected');
    expect(dark(apply(CASES[1]!, [{ who: 'R1', key: 'encapsulation', value: 'hdlc' }]))).toBe('connected');
  });
  it('3: pap against chap first, and only then the address', () => {
    expect(dark(CASES[2]!)).toBe('frame:authentication:R1+R2');
    const then = mended(CASES[2]!);
    expect(then.R1.authentication).toBe(then.R2.authentication);
    expect(dark(then)).toBe('address:unfit:R2');
    expect(typed(then)).toEqual(['R2 ip address 192.168.2.2 255.255.255.252']);
    expect(dark(mended(then))).toBe('connected');
  });
  it('4: the speed on the wrong end moves to the right one', () => {
    expect(dark(CASES[3]!)).toBe('clock:swapped:R1+R2');
    expect(typed(CASES[3]!)).toEqual(['R1 clock rate 64000', 'R2 no clock']);
    expect(dark(mended(CASES[3]!))).toBe('connected');
  });
});

describe('each rule by itself', () => {
  it('a line with nothing wrong is connected', () => { expect(dark(line())).toBe('connected'); });
  it('both ports are open', () => {
    expect(dark(line({ port: 'shutdown' }))).toBe('port:closed:R1');
    expect(dark(line({ port: 'shutdown' }, { port: 'shutdown' }))).toBe('port:closed:R1+R2');
  });
  it('the speed stands on the DCE end, and on no other', () => {
    expect(dark(line({ clock: '' }))).toBe('clock:none:R1');
    expect(dark(line({}, { clock: '64000' }))).toBe('clock:extra:R2');
  });
  it('the same encapsulation on both, whichever it is', () => {
    expect(dark(line({ encapsulation: 'hdlc' }))).toBe('frame:encapsulation:R1+R2');
    expect(dark(line({ encapsulation: 'hdlc' }, { encapsulation: 'hdlc' }))).toBe('connected');
  });
  it('the same authentication on both, and only ppp asks for it', () => {
    expect(dark(line({ authentication: 'pap' }))).toBe('frame:authentication:R1+R2');
    expect(dark(line({ encapsulation: 'hdlc', authentication: 'pap' }, { encapsulation: 'hdlc' }))).toBe('connected');
    expect(rows(good)).toContain('authentication');
    expect(rows({ ...good, encapsulation: 'hdlc' })).not.toContain('authentication');
  });
  it('two different addresses, .1 and .2', () => {
    expect(CHOICES.host.map(standing)).toEqual(['network', 'free', 'free', 'broadcast', 'outside']);
    for (const host of [0, 3, 5] as const) expect(dark(line({}, { host }))).toBe('address:unfit:R2');
    expect(dark(line({ host: 2 }))).toBe('address:same:R1+R2');
    expect(dark(line({ host: 2 }, { host: 1 }))).toBe('connected');
  });
});

describe('the lamps', () => {
  it('light from the bottom up as they are reached, and none above a dark one', () => {
    expect([0, 1, 4].map((n) => lamps(line(), n))).toEqual([['left', 'left', 'left', 'left'], ['lit', 'left', 'left', 'left'], ['lit', 'lit', 'lit', 'lit']]);
    expect([2, 3, 4].map((n) => lamps(CASES[2]!, n))).toEqual([['lit', 'lit', 'left', 'left'], ['lit', 'lit', 'dark', 'left'], ['lit', 'lit', 'dark', 'waits']]);
  });
});

describe('the settings', () => {
  it('are written as they are typed', () => {
    const r = line().R1;
    expect(rows(r).map((k) => command(k, r[k]))).toEqual(['no shutdown', 'clock rate 64000', 'encapsulation ppp', 'ppp authentication chap', 'ip address 192.168.2.1 255.255.255.252']);
    expect(command('clock', '')).toBe('');
  });
  it('come back after as many taps as there are values', () => {
    for (const key of Object.keys(CHOICES) as Key[]) expect(CHOICES[key].reduce((l) => next(l, 'R2', key), line())).toEqual(line());
  });
  it('lead to a connected line from wherever they stand, a fault at a time', () => {
    const all = CHOICES.port.flatMap((port) => CHOICES.clock.flatMap((clock) => CHOICES.encapsulation.flatMap((encapsulation) => CHOICES.authentication.flatMap((authentication) => CHOICES.host.map((host): Router => ({ port, clock, encapsulation, authentication, host }))))));
    let worst = 0;
    for (const R1 of all) for (const R2 of all) {
      let now: Line = { R1, R2 }, rounds = 0;
      for (let f = firstFault(now); f && rounds < 9; f = firstFault(now), rounds += 1) { now = mended(now); if (faultAt(now, f.stop)?.kind === f.kind) throw new Error(`${f.stop} is still wrong`); }
      worst = Math.max(worst, rounds);
      if (STOPS.some((s) => faultAt(now, s))) throw new Error('not connected');
    }
    // The second layer can be wrong twice: the encapsulation first, then the authentication.
    expect(worst).toBe(5);
  });
});
