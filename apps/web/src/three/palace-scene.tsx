import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Vector3 } from 'three';
import { useLook } from '@/ade/theme';
import type { anchors } from './palace-anchors';
import { Parts, World, type Pin, type V3 } from './world';

type Place = keyof typeof anchors;
/** The stations of art/objects/palace.py, with y up. */
const AT: Record<Place, V3> = { door: [-3, 0.85, 1.75], living: [-0.35, 0.95, 1], kitchen: [2.55, 1.25, 0.9], desk: [0.75, 1.45, -2.5], bed: [-1.95, 0.95, -1.6] };
const WHOLE = { from: [-13.6, 12.4, 13.6] as V3, to: [0.1, 0.55, 0] as V3 };
/** The walls stand behind and to the right, so one always looks in from the open side. */
const beside = (at: V3): { from: V3; to: V3 } => ({ from: [at[0] - 2.9, at[1] + 1.75, at[2] + 3.1], to: [at[0], at[1] - 0.15, at[2]] });

/** Walks the camera from one station to the next, slows down before it arrives, and stops drawing there. */
function Walker({ place }: { place: Place | null }) {
  const { still } = useLook();
  const { camera, invalidate, size } = useThree();
  const look = useRef(new Vector3(...WHOLE.to));
  const goal = useMemo(() => {
    const { from, to } = place ? beside(AT[place]) : WHOLE;
    const away = place ? 1 : Math.max(1, 1.2 / (size.width / Math.max(1, size.height)));
    const end = new Vector3(...to);
    return { from: new Vector3(...from).sub(end).multiplyScalar(away).add(end), to: end };
  }, [place, size]);
  useEffect(() => { if (still) { camera.position.copy(goal.from); look.current.copy(goal.to); camera.lookAt(look.current); } invalidate(); }, [goal, still, camera, invalidate]);
  useFrame((_, delta) => {
    if (camera.position.distanceToSquared(goal.from) < 1e-4) return;
    const t = 1 - Math.exp(-Math.min(delta, 0.05) * 3.1);
    camera.position.lerp(goal.from, t);
    look.current.lerp(goal.to, t);
    camera.lookAt(look.current);
    invalidate();
  });
  return null;
}

/** The memory palace as a place: one looks at the whole room, then walks up to a station. The pins stay buttons of the page. */
export default function PalaceScene({ label, place, places, overlay, onReady, onLost }: { label: string; place: Place | null; places: Place[]; overlay: ReactNode; onReady: () => void; onLost: () => void }) {
  const pose = useCallback(() => ({}), []);
  const pins = useMemo<Pin[]>(() => places.map((id) => ({ id, at: AT[id] })), [places]);
  return (
    <World label={label} from={WHOLE.from} to={WHOLE.to} fov={24} wide={1.2} turns={false} fill={2.1} floor={-0.42} pins={pins} overlay={overlay} onReady={onReady} onLost={onLost} className="absolute inset-0">
      <Parts model="palace" pose={pose} />
      {/* The side wall gets back some of the light that a real room would throw at it. */}
      <directionalLight position={[-7, 3, 2]} intensity={0.9} />
      <Walker place={place} />
    </World>
  );
}
