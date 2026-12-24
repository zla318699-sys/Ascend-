import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, QuadraticBezierCurve3, TubeGeometry, Vector3, type Mesh } from 'three';
import { useLook } from '@/ade/theme';
import { Tag, useModel, usePaint, World, type Pin, type V3 } from './world';

export interface Station { id: string; kind: 'switch' | 'host'; at: V3; mark?: string | null }
export interface Wire { a: string; b: string; state?: 'busy' | 'closed' | null }
export interface Packet { from: string; to: string }

const tone = (name: string) => new Color(getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || '#888888');

function Device({ station }: { station: Station }) {
  const scene = useModel('network');
  const paint = usePaint();
  const { invalidate } = useThree();
  const own = useMemo(() => {
    const node = scene.getObjectByName(station.kind)!;
    node.position.set(0, 0, 0);
    return node;
  }, [scene, station.kind]);
  useEffect(() => {
    own.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const kept = m.userData as { stuff?: string }; kept.stuff ??= (m.material as { name: string }).name; m.material = paint(kept.stuff, kept.stuff === 'deep' || kept.stuff === 'ceramic' ? station.mark : null); m.castShadow = m.receiveShadow = true; });
    invalidate();
  }, [own, paint, station.mark, invalidate]);
  return <group position={station.at}><primitive object={own} /></group>;
}

const curveOf = (a: V3, b: V3) => new QuadraticBezierCurve3(new Vector3(a[0], 0.12, a[2]), new Vector3((a[0] + b[0]) / 2 + (b[2] - a[2]) * 0.08, 0.05, (a[2] + b[2]) / 2 + (a[0] - b[0]) * 0.08), new Vector3(b[0], 0.12, b[2]));

function Cable({ a, b, state }: { a: V3; b: V3; state: Wire['state'] }) {
  const shape = useMemo(() => new TubeGeometry(curveOf(a, b), 28, 0.035, 8), [a, b]);
  useEffect(() => () => shape.dispose(), [shape]);
  const { theme, resolvedMode } = useLook();
  const { invalidate } = useThree();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the colour is read from the page, which these two change
  const colour = useMemo(() => tone(state === 'busy' ? 'accent' : state === 'closed' ? 'error' : 'text-muted'), [state, theme, resolvedMode]);
  useEffect(() => { invalidate(); }, [colour, invalidate]);
  return <mesh geometry={shape} castShadow><meshStandardMaterial color={colour} roughness={0.6} transparent={state === 'closed'} opacity={state === 'closed' ? 0.35 : 1} /></mesh>;
}

/** One frame on its way: it crosses the cable once and waits at the end for the next step. */
function Frame({ a, b, reverse }: { a: V3; b: V3; reverse: boolean }) {
  const { still } = useLook();
  const ball = useRef<Mesh>(null);
  const gone = useRef(still ? 1 : 0);
  const way = useMemo(() => curveOf(a, b), [a, b]);
  const invalidate = useThree((s) => s.invalidate);
  const colour = useMemo(() => tone('accent'), []);
  useEffect(() => { invalidate(); }, [invalidate]);
  useFrame((_, delta) => {
    if (!ball.current) return;
    if (gone.current < 1) { gone.current = Math.min(1, gone.current + Math.min(delta, 0.05) * 0.95); invalidate(); }
    const t = gone.current * gone.current * (3 - 2 * gone.current);
    way.getPoint(reverse ? 1 - t : t, ball.current.position);
    ball.current.position.y += 0.1 + Math.sin(t * Math.PI) * 0.28;
  });
  return <mesh ref={ball} castShadow><boxGeometry args={[0.24, 0.14, 0.18]} /><meshStandardMaterial color={colour} emissive={colour} emissiveIntensity={0.55} roughness={0.4} /></mesh>;
}

/** The same network as the drawing, on a table. Frames cross its cables, and every device says what it is. */
export default function NetworkScene({ label, stations, wires, packets, moment, onLost, className }: { label: string; stations: Station[]; wires: Wire[]; packets: Packet[]; /** Changes with every step, so the same way can be gone twice. */ moment: string; onLost: () => void; className?: string }) {
  const at = useMemo(() => new Map(stations.map((s) => [s.id, s.at])), [stations]);
  const pins = useMemo<Pin[]>(() => stations.map((s) => ({ id: s.id, at: [s.at[0], s.kind === 'switch' ? 0.72 : 1.08, s.at[2]] })), [stations]);
  return (
    <World label={label} from={[0.4, 5.9, 7.5]} to={[0, 0.25, 0.15]} fov={34} wide={1.35} pins={pins} onLost={onLost} {...(className ? { className } : {})}
      overlay={stations.map((s) => <Tag key={s.id} id={s.id}>{s.id}</Tag>)}>
      {stations.map((s) => <Device key={s.id} station={s} />)}
      {wires.map((w) => <Cable key={`${w.a}-${w.b}`} a={at.get(w.a)!} b={at.get(w.b)!} state={w.state} />)}
      {packets.map((p) => {
        // The cable was drawn from one end; a frame may come from the other.
        const wire = wires.find((w) => (w.a === p.from && w.b === p.to) || (w.a === p.to && w.b === p.from));
        return wire ? <Frame key={`${moment}:${p.from}-${p.to}`} a={at.get(wire.a)!} b={at.get(wire.b)!} reverse={wire.a !== p.from} /> : null;
      })}
    </World>
  );
}
