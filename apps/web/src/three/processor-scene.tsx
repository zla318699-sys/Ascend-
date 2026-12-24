import { useCallback, useMemo } from 'react';
import type { Block, Layer } from './chip-parts';
import { Parts, Tag, World, type Pin, type Pose, type V3 } from './world';

/** How far up each layer goes when the chip is taken apart. The blocks lie on the die and go with it. */
const LIFT: Record<Layer, number> = { socket: 0, board: 0.62, die: 1.3, lid: 2.15 };
const TAG: Record<Layer | Block, V3> = { socket: [1.31, 0.1, 1.2], board: [1.05, 0.28, 0.95], die: [0.7, 0.4, 0.6], lid: [0.8, 0.68, 0.7], control: [-0.33, 0.5, -0.33], alu: [0.33, 0.5, -0.33], registers: [-0.33, 0.5, 0.18], cache: [0.33, 0.5, 0.33], clock: [-0.33, 0.5, 0.52], bus: [0, 0.5, 0] };

interface Props { label: string; /** From 0, closed, to 1, apart. */ apart: number; /** Without its lid the work can be seen. */ lid?: boolean; marks?: Partial<Record<Layer | Block, string>>; names?: Partial<Record<Layer | Block, string>>; onPick?: (part: Layer | Block) => void; onLost: () => void; className?: string }

/** The processor in layers. The block that is at work lights up. */
export default function ProcessorScene({ label, apart, lid = true, marks = {}, names = {}, onPick, onLost, className }: Props) {
  const lit = JSON.stringify(marks);
  const pose = useCallback((part: string): Pose => {
    const glow = (JSON.parse(lit) as Record<string, string>)[part] ?? null;
    const layer = part as Layer;
    return { move: [0, (LIFT[layer] ?? 0) * apart, 0], hidden: part === 'lid' && !lid, enter: [0, 1.2, 0], glow };
  }, [lit, apart, lid]);
  const tags = useMemo(() => Object.keys(names) as (Layer | Block)[], [names]);
  const pins = useMemo<Pin[]>(() => tags.map((id) => ({ id, at: [TAG[id][0], TAG[id][1] + (LIFT[id as Layer] ?? LIFT.die) * apart, TAG[id][2]] })), [tags, apart]);
  return (
    <World label={label} from={[2.5 + apart * 1.1, 2.9 + apart * 1.5, 3.9 + apart * 1.9]} to={[0, 0.15 + apart * 0.98, 0]} fov={30} wide={1.3} pins={pins} onLost={onLost} {...(className ? { className } : {})}
      overlay={tags.map((id) => <Tag key={id} id={id}>{names[id]}</Tag>)}>
      <Parts model="processor" pose={pose} {...(onPick ? { onPick: (p) => onPick(p as Layer | Block) } : {})} />
    </World>
  );
}
