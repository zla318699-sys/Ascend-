import { bodyOf, footOf, nameOf, wayOf, type Room } from './way';
import { worldNamed } from './world';

const MOON = worldNamed('switching').end;

/** Names as they are in the first lessons: one line, or two with the word under it. */
const line = (w: number) => ({ w, h: 39 }), two = (w: number) => ({ w, h: 62 });
const phone = (more: Partial<Room> = {}): Room => ({ width: 390, height: 844, title: 107, head: 151, foot: 213, names: [line(144), line(232), two(164), line(204)], exam: { w: 121, h: 60 }, current: 2, moon: 1, end: MOON, ...more });
const computer = (more: Partial<Room> = {}): Room => ({ width: 1208, height: 900, title: 0, head: 0, foot: 0, names: [line(144), line(232), two(164), line(204)], exam: { w: 121, h: 60 }, current: 2, moon: 1, end: MOON, beside: { width: 400, bottom: 644 }, ...more });
const near = (got: { x: number; y: number }[], want: [number, number][], by: number) => {
  expect(got).toHaveLength(want.length);
  got.forEach((p, i) => { const [x, y] = want[i]!; expect(Math.hypot(p.x - x, p.y - y), `station ${i + 1} at ${Math.round(p.x)},${Math.round(p.y)}, and not at ${x},${y}`).toBeLessThanOrEqual(by); });
};

describe('the places that the owner approved', () => {
  it('in the middle of a lesson, on a phone', () => {
    const way = wayOf(phone());
    near(way.stations, [[98, 596], [294, 522], [118, 418], [268, 326]], 6);
    near([way.moon], [[96, 226]], 3);
    expect(way.height).toBe(844);
  });
  it('on the first day', () => {
    const way = wayOf(phone({ names: [two(133), line(95), line(145), line(109)], current: 0, moon: 0.52, exam: { w: 157, h: 60 } }));
    near(way.stations, [[100, 576], [294, 508], [122, 410], [268, 322]], 8);
    near([way.moon], [[112, 212]], 3);
  });
  it('at the last part', () => {
    near(wayOf(phone({ names: [line(144), line(232), two(155), two(202)], current: 3 })).stations, [[98, 596], [294, 522], [118, 418], [288, 322]], 8);
  });
  it('on a computer', () => {
    const way = wayOf(computer());
    near(way.stations, [[930, 796], [640, 716], [372, 590], [600, 440]], 12);
    near([way.moon], [[250, 274]], 4);
    expect(way.height).toBe(900);
  });
});

type Box = { left: number; right: number; top: number; bottom: number };
const meet = (a: Box, b: Box, by = 4) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > by && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > by;
/** Names as wide as they may be, so that whatever they say fits as well. */
const filled = (room: Omit<Room, 'names'>, heights: number[]): Room => { const { most } = wayOf({ ...room, names: heights.map((h) => ({ w: 60, h })) }); return { ...room, names: heights.map((h, i) => ({ w: most[i]!, h })) }; };

describe('on every window, for every lesson', () => {
  const rooms: [string, Omit<Room, 'names'>][] = [];
  for (const [w, h] of [[320, 568], [360, 640], [360, 800], [390, 844], [412, 915], [430, 932], [600, 960], [820, 1180]] as const) rooms.push([`phone ${w}x${h}`, phone({ width: w, height: h })]);
  for (const [w, h, bottom] of [[792, 768, 644], [1048, 720, 644], [1134, 768, 644], [1208, 900, 644], [1208, 900, 760], [1688, 1080, 644], [2328, 1300, 644]] as const) rooms.push([`computer ${w}x${h}, ${bottom}`, computer({ width: w, height: h, beside: { width: 400, bottom } })]);
  // A place without a horizon has a larger thing at its end, and keeps it large from far away.
  const market = worldNamed('market'), wanted = [...rooms, ...rooms.map(([name, room]): typeof rooms[number] => [`${name}, in the market`, { ...room, end: market.end, full: true }])];
  for (const [name, room] of wanted) {
    it(`${name}: no name covers a station or another name, and nothing leaves the window`, () => {
      for (const n of [1, 2, 3, 4, 5, 8]) for (const current of [-1, 0, n - 1, Math.floor(n / 2)]) for (const tall of [39, 66, 92]) for (const title of [room.title, room.title ? 140 : 0]) {
        const r = filled({ ...room, title, head: title ? title + 44 : 0, current, moon: n % 2 ? 1 : 0.74 }, Array.from({ length: n }, (_, i) => (i % 2 ? tall : tall === 92 ? 39 : tall)));
        const way = wayOf(r), where = `${name}, ${n} parts, at ${current}, names of ${tall}, title to ${title}`;
        const names = way.stations.map((p, i) => nameOf(p, r.names[i]!)), exam = nameOf(way.moon, r.exam);
        const bodies = way.stations.map(bodyOf), all = [...names, exam];
        for (const [i, a] of all.entries()) {
          expect(a.left, `${where}: name ${i} at the left edge`).toBeGreaterThanOrEqual(7.5);
          expect(a.right, `${where}: name ${i} at the right edge`).toBeLessThanOrEqual(r.width - 7.5);
          for (const [j, b] of all.entries()) if (j > i) expect(meet(a, b), `${where}: names ${i} and ${j}`).toBe(false);
          for (const [j, body] of bodies.entries()) if (j !== i) for (const part of body) expect(meet(a, part), `${where}: name ${i} on station ${j}`).toBe(false);
        }
        for (const [i, p] of way.stations.entries()) {
          expect(Math.max(...bodyOf(p).map((b) => b.bottom)), `${where}: station ${i} above what floats`).toBeLessThanOrEqual(way.height - r.foot);
          if (i > 0) expect(p.y, where).toBeLessThan(way.stations[i - 1]!.y);
          if (r.beside && p.y - 100 * p.scale < r.beside.bottom) expect(Math.max(...bodyOf(p).map((b) => b.right), names[i]!.right), `${where}: station ${i} under the column`).toBeLessThanOrEqual(r.width - r.beside.width + 1);
        }
        expect(exam.top, `${where}: the exam under the head`).toBeGreaterThanOrEqual(r.head + 5);
        expect(way.height).toBeGreaterThanOrEqual(r.height);
      }
    });
  }
  it('the last station stands across from the exam, so the road never climbs straight into it', () => {
    for (const n of [1, 2, 3, 4, 5, 8]) expect(wayOf(filled(phone({ current: -1 }), Array<number>(n).fill(39))).stations.at(-1)!.side).toBe('r');
  });
  it('one that fits does not scroll, and a longer one does', () => {
    expect(wayOf(phone()).height).toBe(844);
    expect(wayOf(filled(phone({ current: 0 }), Array<number>(8).fill(39))).height).toBeGreaterThan(1000);
    expect(wayOf(phone({ height: 600 })).height).toBeGreaterThan(700);
  });
});

describe('the track', () => {
  const points = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[ C]|$)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  it('comes from outside the window, passes every station, and has light as far as where someone stands', () => {
    const way = wayOf(phone());
    const lit = points(way.lit), dark = points(way.dark);
    expect(lit[0]![0]).toBeLessThan(0);
    // The light ends where the rest begins: at the third station.
    expect(lit.at(-1)![0]).toBeCloseTo(way.stations[2]!.x, 0);
    expect(dark[0]).toEqual(lit.at(-1));
    expect(dark.at(-1)![0]).toBeGreaterThan(way.moon.x);
  });
  it('is lit as far as the last station when nobody stands on the road any more, and not at all where the first is the last', () => {
    const way = wayOf(phone({ current: -1 }));
    expect(points(way.lit).at(-1)![0]).toBeCloseTo(way.stations[3]!.x, 0);
  });
  it('carries packets only where there is light, and none that looks out from behind a station or a name', () => {
    for (const r of [phone(), phone({ current: 3 }), phone({ width: 360, height: 640 }), phone({ width: 430, height: 932 }), computer(), computer({ width: 1688, height: 1080 })]) {
      const way = wayOf(r), names = way.stations.map((p, i) => nameOf(p, r.names[i]!));
      // On a small phone the names leave little of the track in sight.
      expect(way.packets.length, `${r.width}`).toBeGreaterThanOrEqual(r.beside ? 4 : r.width === 390 ? 2 : 1);
      for (const p of way.packets) {
        const box = { left: p.x - 8, right: p.x + 8, top: p.y - 6, bottom: p.y + 6 };
        expect(p.y).toBeGreaterThan(way.stations[r.current]!.y);
        for (const other of [...names, ...way.stations.flatMap(bodyOf)]) expect(meet(box, other, 0)).toBe(false);
      }
    }
  });
});

describe('the picture behind it', () => {
  it('covers the window below the horizon, and its horizon passes behind the exam', () => {
    for (const r of [phone(), phone({ width: 412, height: 915 }), phone({ width: 320, height: 568 }), phone({ width: 820, height: 1180 }), computer(), computer({ width: 1688, height: 1080 }), computer({ width: 792, height: 768 })]) {
      const { picture: p, height, moon } = wayOf(r);
      expect(p.left).toBeLessThanOrEqual(0.5);
      expect(p.left + p.width).toBeGreaterThanOrEqual(r.width - 0.5);
      expect(p.top + p.height).toBeGreaterThanOrEqual(height - 0.5);
      expect(p.top).toBeLessThan(moon.y);
      expect(p.width / p.height).toBeCloseTo(p.name === 'phone' ? 1080 / 1881 : 1946 / 1170, 2);
    }
  });
  it('goes up to the top of the page where there is no horizon, and the veil over it ends under the words', () => {
    const { end } = worldNamed('hive');
    for (const r of [phone({ end, full: true }), phone({ width: 412, height: 915, end, full: true }), phone({ width: 320, height: 568, end, full: true }), computer({ end, full: true }), computer({ width: 1688, height: 1080, end, full: true })]) {
      const { picture: p, height, sky } = wayOf(r);
      expect([p.top, p.left <= 0.5, p.left + p.width >= r.width - 0.5, p.height >= height - 0.5]).toEqual([0, true, true, true]);
      expect(p.width / p.height).toBeCloseTo(p.name === 'phone' ? 390 / 844 : 973 / 725, 2);
      expect(sky).toBeGreaterThan(r.head + 60);
    }
  });
  it('is the tall one on a phone and the wide one from a tablet on', () => { expect(wayOf(phone()).picture.name).toBe('phone'); expect(wayOf(phone({ width: 820, height: 1180 })).picture.name).toBe('computer'); expect(wayOf(computer()).picture.name).toBe('computer'); });
});

describe('a place without a horizon', () => {
  const market = worldNamed('market');
  it('has a veil behind the words on a tablet as well, which has no column beside the road', () => {
    const room = phone({ width: 820, height: 1180, full: true, end: market.end });
    expect(wayOf(room).sky).toBeGreaterThan(room.head + 60);
  });
  it('says how far down the station reaches at which the learner stands, with the light round it and its name', () => {
    const at = { x: 100, y: 500, side: 'l' as const, now: true, tall: true, scale: 1, dx: 82, dy: -12 };
    expect(footOf(at, line(120))).toBeGreaterThanOrEqual(552);
    expect(footOf(at, { w: 120, h: 160 })).toBe(568);
    expect(footOf({ ...at, tall: false }, line(120))).toBe(Math.max(...bodyOf({ ...at, tall: false }).map((b) => b.bottom)));
  });
});
