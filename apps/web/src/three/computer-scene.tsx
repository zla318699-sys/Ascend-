import { useCallback, useMemo } from 'react';
import type { ComputerPart } from './computer-parts';
import { Parts, Tag, World, type Pin, type Pose, type V3 } from './world';

/** Which way each part leaves the case, so that spread out they stand clear of each other. */
const AWAY: Record<string, V3> = { board: [0, 0, 0.35], cpu: [-0.75, 0.5, 1.15], cooler: [-1.35, 0.95, 1.9], 'cooler-fan': [0, 0, 0], ram: [0.95, 0.9, 1.25], gpu: [-0.5, -0.25, 2.3], psu: [-1.35, -0.1, 1.2], storage: [1.35, 0, 1.3], cables: [1.1, 0.35, 0.9] };
/** Where a part's name stands: a little above its middle, in the case. */
const TAG: Record<ComputerPart, V3> = { board: [-0.3, 2.42, -0.4], cpu: [-0.48, 2.12, -0.35], cooler: [-0.48, 2.28, 0.1], ram: [0.29, 2.38, -0.2], gpu: [-0.3, 1.48, 0.2], psu: [-0.72, 0.86, 0.46], storage: [0.62, 0.62, 0.35], cables: [0.55, 1.5, 0.1] };
/** Beside the case on the table: where the board waits until it is put in, with what already stands on it. */
const BENCH: V3 = [2.45, -0.72, 0.75];
const ON_BOARD = new Set(['board', 'cpu', 'cooler', 'ram']);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

interface Props {
  label: string;
  /** What is in place. Leave it out for a whole computer. */
  placed?: readonly ComputerPart[];
  marks?: Partial<Record<ComputerPart, string>>;
  names?: Partial<Record<ComputerPart, string>>;
  /** From 0, everything in its place, to 1, everything apart. */
  spread?: number;
  running?: boolean;
  onPick?: (part: ComputerPart) => void;
  onLost: () => void;
  className?: string;
}

/** The computer of the photograph, with parts that leave their places and come back. */
export default function ComputerScene({ label, placed, marks = {}, names = {}, spread = 0, running = false, onPick, onLost, className }: Props) {
  const key = placed?.join();
  const has = useMemo(() => (key === undefined ? null : new Set(key.split(','))), [key]);
  const lit = JSON.stringify(marks);
  const offset = useCallback((part: string): V3 => {
    const away = AWAY[part] ?? [0, 0, 0];
    const waits = has && !has.has('board') && ON_BOARD.has(part);
    return waits ? BENCH : [away[0] * spread, away[1] * spread, away[2] * spread];
  }, [has, spread]);
  const pose = useCallback((name: string): Pose => {
    // A fan belongs to the part it sits in, and moves with it.
    const fan = name.endsWith('fan') || /fan\d$/.test(name);
    const part = fan ? name.replace(/-fan\d?$/, '') : name;
    if (part === 'case' || part === 'front') return { spin: fan && running };
    const glow = (JSON.parse(lit) as Record<string, string>)[part] ?? null;
    if (fan) return { glow, spin: running };
    return { hidden: has !== null && part !== 'board' && !has.has(part), move: offset(part), enter: add(offset(part), [0, 0.5, 1.7]), glow };
  }, [has, offset, lit, running]);
  const tags = useMemo(() => Object.keys(names) as ComputerPart[], [names]);
  const pins = useMemo<Pin[]>(() => tags.map((id) => ({ id, at: add(TAG[id], offset(id)) })), [tags, offset]);
  const bench = has !== null;
  return (
    <World label={label} from={bench ? [2.5, 2.7, 7] : [2.3 + spread * 0.9, 2.5 + spread * 0.7, 6.4 + spread * 3.2]} to={bench ? [0.8, 1.12, 0.1] : [0, 1.24 + spread * 0.28, spread * 0.5]} fov={29} wide={bench ? 1.62 : 1.35} pins={pins} onLost={onLost} {...(className ? { className } : {})}
      overlay={tags.map((id) => <Tag key={id} id={id}>{names[id]}</Tag>)}>
      <Parts model="computer" pose={pose} {...(onPick ? { onPick: (p) => { const part = p.replace(/-fan\d?$/, ''); if (part in TAG) onPick(part as ComputerPart); } } : {})} />
    </World>
  );
}
