import { memo } from 'react';
import type { CSSProperties } from 'react';
import { MOON, picture, type Look } from './world';
import type { Place, Way } from './way';

/** Points of light, only where no word can ever stand: above the first line, and beside what is under the title. */
const STARS: [size: number, d: string][] = [
  [1.3, 'M12 8h0M96 4h0M168 9h0M214 5h0M262 10h0M318 3h0M352 9h0M384 6h0M8 118h0M34 104h0M70 112h0M122 118h0M18 158h0M140 150h0M156 110h0'],
  [1.9, 'M44 11h0M132 3h0M240 11h0M296 8h0M372 12h0M6 90h0M58 100h0M104 106h0M150 128h0M26 134h0'],
  [2.6, 'M76 9h0M196 11h0M338 11h0M22 96h0M90 100h0M10 142h0M134 108h0'],
];
const WIDE: typeof STARS = [
  [1.8, 'M40 20h0M92 66h0M150 28h0M218 12h0M268 92h0M330 40h0M392 70h0M450 22h0M520 88h0M574 34h0M632 62h0M664 14h0M60 130h0M118 104h0M420 128h0M486 150h0M560 126h0M640 140h0M24 176h0M600 178h0M700 9h0M790 15h0M880 7h0M980 17h0M1080 9h0M1170 14h0'],
  [2.4, 'M18 52h0M128 58h0M186 78h0M292 24h0M362 104h0M428 48h0M500 60h0M596 92h0M676 44h0M88 158h0M444 166h0M536 160h0M740 18h0M930 10h0M1130 18h0'],
  [3.2, 'M72 34h0M242 52h0M350 16h0M476 106h0M548 14h0M612 20h0M40 92h0M396 146h0M660 104h0M840 12h0M1030 13h0'],
];

const glow = (name: string, strength: number) => `rgb(var(--glow-${name}) / ${strength}), rgb(var(--glow-${name}) / ${(strength * 0.37).toFixed(3)}) 45%, transparent`;
const GROUND: Partial<Record<Look, number>> = { pink: 0.4, cyan: 0.4, gold: 0.46, mint: 0.4, here: 0.4, dim: 0.13 };
const px = (v: number) => `${Math.round(v * 10) / 10}px`;

/**
 * The night behind the road: a sky, the drawn world, the light that falls on it, the exam at the horizon and the track.
 * None of it is said to a screen reader, because every state stands in words at its station.
 */
export const Scene = memo(function Scene({ way, looks, scale, fresh }: { way: Way; looks: { place: Place; look: Look }[]; scale: number; fresh: Place | undefined }) {
  const { picture: p, moon } = way;
  const m = moon.scale;
  const lights = [...looks.flatMap(({ place: { x, y, now }, look }) => (GROUND[look] ? [`radial-gradient(${px((now ? 150 : 125) * scale)} ${px((now ? 104 : 84) * scale)} at ${px(x)} ${px(y - 6 * scale)}, ${glow(look, GROUND[look])})`] : [])),
    `radial-gradient(${px(190 * m)} ${px(70 * m)} at ${px(moon.x + 20 * m)} ${px(moon.y + 44 * m)}, ${glow('ground', 0.26)})`];
  const wide = p.name === 'computer';
  return (
    <div aria-hidden className="road-scene" style={{ '--s': scale } as CSSProperties}>
      <div className="road-sky" style={{ height: px(way.sky) }}>
        <svg className="road-stars" width={wide ? 1208 : 390} height={wide ? 200 : 170}>{(wide ? WIDE : STARS).map(([size, d]) => <path key={size} d={d} strokeWidth={size} opacity={size < 2 ? 0.42 : size < 2.5 ? 0.6 : 0.85} />)}</svg>
        <i className="road-moonlight" style={{ left: px(moon.x), top: px(moon.y - 50 * m), width: px(300 * m + 40), height: px(300 * m + 40) }} />
      </div>
      <img src={picture[p.name]} alt="" fetchPriority="high" className="road-picture" style={{ left: px(p.left), top: px(p.top), width: px(p.width), height: px(p.height) }} />
      <div className="road-lights" style={{ background: lights.join(', ') }} />
      <img src={picture.moon} alt="" className="road-picture" style={{ left: px(moon.x - MOON.x * m), top: px(moon.y - MOON.y * m), width: px(MOON.w * m), height: px(MOON.h * m) }} />
      <svg className="road-track" width="100%" height="100%">
        {way.dark ? <><path className="shadow" d={way.dark} /><path className="off" d={way.dark} /><path className="off-lit" d={way.dark} /></> : null}
        {way.lit ? <><path className="glow" d={way.lit} /><path className="edge" d={way.lit} /><path className="on" d={way.lit} /><path className="on-lit" d={way.lit} /></> : null}
        {way.packets.map(({ x, y, turn }) => <rect key={`${x} ${y}`} x={-8.5} y={-5} width={17} height={10} rx={3.8} transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`} />)}
      </svg>
      {/* What grows around a station lights up with it. */}
      {fresh ? picture.around.map((src, i) => <img key={src} src={src} alt="" className="road-picture road-fresh" style={{ left: px(fresh.x + (fresh.side === 'l' ? [-102, 40] : [42, -100])[i]! * scale), top: px(fresh.y + [-34, -88][i]! * scale), width: px(60 * scale), height: px(64 * scale) }} />) : null}
    </div>
  );
});
