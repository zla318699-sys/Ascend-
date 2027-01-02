import type { CSSProperties, ReactNode } from 'react';
import type { State } from './state';

/**
 * The small drawings of the new look, as they are in Figma ("V7 Road", components "Sign" and the icons beside them).
 * A sign says a state by its shape: a tick in a circle, a lamp in a triangle, a lock in a square, a ring with a point.
 */
const line = { fill: 'none', stroke: '#fff', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const lamp = <><path d="M12 1.6q3.2.8 10 14.6 1.2 4.6-2.6 4.6H4.6q-3.8 0-2.6-4.6Q8.8 2.4 12 1.6z" fill="var(--sign-fading)" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" /><path {...line} strokeWidth={1.5} d="M10.4 16.2c0-1.4-1.9-2.1-1.9-4.2a3.5 3.5 0 0 1 7 0c0 2.1-1.9 2.8-1.9 4.2zM10.9 18.3h2.2" /></>;
const SIGNS = {
  understood: <><circle cx={12} cy={12} r={9.6} fill="var(--sign-understood)" stroke="#fff" strokeWidth={2.2} /><path {...line} strokeWidth={2.3} d="M7.7 12.3l3 3 5.6-6.2" /></>,
  fading: lamp,
  // Left for later looks as if it fades, and says so in words of its own.
  parked: lamp,
  here: <><circle cx={12} cy={12} r={9.3} fill="none" stroke="var(--here-mark)" strokeWidth={2.2} /><circle cx={12} cy={12} r={5} fill="var(--here-mark)" /></>,
  'not-yet': <><rect x={2.4} y={2.4} width={19.2} height={19.2} rx={6} fill="var(--sign-not-yet)" stroke="#fff" strokeWidth={2.2} /><rect x={7.3} y={11} width={9.4} height={6.6} rx={1.8} fill="#fff" /><path {...line} strokeWidth={1.8} d="M9.2 11V9.2a2.8 2.8 0 0 1 5.6 0V11" /></>,
  exam: <><circle cx={12} cy={12} r={8.5} fill="var(--moon-face)" stroke="var(--moon-edge)" strokeWidth={1.3} /><g fill="var(--moon-spot)"><circle cx={9.2} cy={9.6} r={1.7} /><circle cx={14.6} cy={13.6} r={1.3} /><circle cx={10} cy={15.2} r={1} /></g></>,
  // Where no moon is at the end of the road: a flag.
  goal: <><circle cx={12} cy={12} r={9.6} fill="var(--gold-flat)" stroke="var(--gold-lip)" strokeWidth={1.4} /><path d="M9 18V6.6l7.6 2.9L9 12.6" fill="var(--on-gold)" stroke="var(--on-gold)" strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round" /></>,
} satisfies Record<State | 'exam' | 'goal', ReactNode>;
export const Sign = ({ of, className }: { of: State | 'exam' | 'goal'; className?: string }) => <svg viewBox="0 0 24 24" aria-hidden className={`road-sign ${className ?? ''}`}>{SIGNS[of]}</svg>;

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ICONS = {
  road: `M6 20.5C1 15 23 15 18.5 9.5 16 6.5 10 9 11 4${dot(6.5, 20, 2.2)}${dot(11, 4, 2.2)}`,
  lamp: 'M9 17.5c0-2.5-3.5-4-3.5-8a6.5 6.5 0 0 1 13 0c0 4-3.5 5.5-3.5 8zM10 21h4',
  books: 'M4 20.5h16M5.5 5.5v11M10.5 3.5v13M15 6l3 10.5',
  me: `${dot(12, 8, 4)}M4.5 20c1-4.5 4-6 7.5-6s6.5 1.5 7.5 6`,
  down: 'M6 9l6 6 6-6', next: 'M14.5 6l-6 6 6 6', search: `${dot(11, 11, 6.5)}M16 16l4.5 4.5`,
  flask: 'M9.5 3.5h5M10.5 3.5v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5.5-9.5v-6M8 15h8',
  ask: 'M4 18.5V7a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 7v7.5a2.5 2.5 0 0 1-2.5 2.5H8zM10 9a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1M12 14.2v.1',
  clock: `${dot(12, 12, 8)}M12 7.5V12l3 2`, page: 'M6 3.5h8l4 4v13H6zM9 12h6M9 16h6',
  plan: 'M7 5.5h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM4 10.5h16M8.5 3v4M15.5 3v4M8 15h4',
  exam: `${dot(12, 12, 8.5)}M9 9.5h.1M14.5 13.5h.1M10 15h.1`, wrong: 'M6 3.5h9.5A2.5 2.5 0 0 1 18 6v14.5H8a2 2 0 0 1-2-2zM10 8.5l4 4M14 8.5l-4 4',
  note: 'M5 4.5h14v10l-5 5H5zM14 19.5v-5h5M8.5 9h7', timer: `${dot(12, 13, 7.5)}M12 9v4l2.5 1.5M9.5 2.5h5`,
  sliders: `M3.5 7.5h9M18.5 7.5h2M3.5 16.5h2M11.5 16.5h9${dot(15.5, 7.5, 2.7)}${dot(8.5, 16.5, 2.7)}`, level: 'M4 20h16M7 16v-4M12 16V7M17 16v-6',
  close: 'M6 6l12 12M18 6L6 18', again: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4.2h-4.2', hidden: 'M4 12c2-3.5 5-5.5 8-5.5s6 2 8 5.5M4.5 4.5l15 15M9.8 14.3a3 3 0 0 1-.6-3.2',
  door: 'M6 20.5V5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 5v15.5M4 20.5h16M14.5 12v.1',
  people: `${dot(9, 9, 3.2)}M3.5 19c.6-3.5 2.8-5 5.5-5s4.9 1.5 5.5 5M15.5 6.2a3 3 0 0 1 0 5.6M17 14.5c2 .5 3.2 2 3.5 4.5`,
} as const;
export type IconName = keyof typeof ICONS;
/** `next` points to where the reading goes, so in English it is turned round: road.css. */
export const Icon = ({ name, size = 24, width = 2.3 }: { name: IconName; size?: number; width?: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden data-icon={name} style={{ '--i': size } as CSSProperties} className="road-icon"><path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /></svg>
);
