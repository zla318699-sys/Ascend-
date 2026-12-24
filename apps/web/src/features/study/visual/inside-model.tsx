import { AdaptiveDpr, OrbitControls, RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Color, Vector3, type Group } from 'three';
import { partOf, PARTS, type Part, type PartId } from './inside';

type Verdict = 'chosen' | 'right' | 'wrong' | null;
const TOKENS = ['surface-raised', 'border-strong', 'accent', 'success', 'error', 'feature', 'text', 'text-muted'] as const;
type Palette = Record<(typeof TOKENS)[number], Color>;
const readPalette = (): Palette => {
  const css = getComputedStyle(document.documentElement);
  const palette = Object.fromEntries(TOKENS.map((n) => [n, new Color(css.getPropertyValue(`--${n}`).trim() || '#888888')])) as Palette;
  // At night the parts would be dark on dark. They take some of the ink, which is light then.
  if (palette.text.getHSL({ h: 0, s: 0, l: 0 }).l > 0.5) palette['surface-raised'].lerp(palette.text, 0.42);
  return palette;
};
/** One tenth of the board is half a metre here: near enough for a hand-sized object. */
const S = 0.5;
const TOP = partOf('board').h * S;

/** What makes a part recognisable from any side. Kept to boxes and cylinders, so it stays light. */
function Detail({ part, palette, body }: { part: Part; palette: Palette; body: Color }) {
  const dark = palette['text-muted'];
  const [w, h, d] = [part.w * S, part.h * S, part.d * S];
  switch (part.id) {
    case 'cpu': return (
      <>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0, h * 0.4, (i / 6 - 0.5) * d * 0.86]} castShadow><boxGeometry args={[w * 0.9, h * 0.62, 0.028]} /><meshStandardMaterial color={body} roughness={0.35} metalness={0.5} /></mesh>)}
        <mesh position={[0, h * 0.83, 0]} castShadow><cylinderGeometry args={[w * 0.46, w * 0.46, h * 0.2, 36, 1, true]} /><meshStandardMaterial color={dark} roughness={0.6} side={2} /></mesh>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0, h * 0.83, 0]} rotation={[0, (i / 7) * Math.PI * 2, 0]}><group position={[w * 0.22, 0, 0]} /><boxGeometry args={[w * 0.86, 0.018, 0.09]} /><meshStandardMaterial color={palette['border-strong']} roughness={0.7} /></mesh>)}
      </>
    );
    case 'ram': return <>{[-0.24, 0.24].map((x) => <group key={x} position={[x * w, 0, 0]}><RoundedBox args={[0.07, h, d]} radius={0.02} position={[0, h / 2, 0]} castShadow><meshStandardMaterial color={body} roughness={0.55} /></RoundedBox>{[-0.36, -0.12, 0.12, 0.36].map((z) => <mesh key={z} position={[0.045, h * 0.5, z * d]}><boxGeometry args={[0.02, h * 0.42, d * 0.16]} /><meshStandardMaterial color={dark} roughness={0.8} /></mesh>)}</group>)}</>;
    case 'gpu': return (
      <>
        <RoundedBox args={[w, h * 0.8, d]} radius={0.05} position={[0, h * 0.52, 0]} castShadow><meshStandardMaterial color={body} roughness={0.5} /></RoundedBox>
        {[-0.27, 0.27].map((x) => <mesh key={x} position={[x * w, h * 0.52, d / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[h * 0.3, h * 0.3, 0.03, 28]} /><meshStandardMaterial color={dark} roughness={0.7} /></mesh>)}
      </>
    );
    case 'power': return (
      <>
        <RoundedBox args={[w, h, d]} radius={0.06} position={[0, h / 2, 0]} castShadow><meshStandardMaterial color={body} roughness={0.6} metalness={0.2} /></RoundedBox>
        <mesh position={[0, h + 0.005, 0]}><cylinderGeometry args={[w * 0.36, w * 0.36, 0.02, 32]} /><meshStandardMaterial color={dark} roughness={0.7} /></mesh>
      </>
    );
    case 'disk': return <><RoundedBox args={[w, h, d]} radius={0.03} position={[0, h / 2, 0]} castShadow><meshStandardMaterial color={body} roughness={0.5} /></RoundedBox>{[-0.28, 0.05, 0.32].map((x) => <mesh key={x} position={[x * w, h + 0.012, 0]}><boxGeometry args={[w * 0.2, 0.024, d * 0.6]} /><meshStandardMaterial color={dark} roughness={0.8} /></mesh>)}</>;
    default: return <RoundedBox args={[w, h, d]} radius={0.04} position={[0, h / 2, 0]} receiveShadow><meshStandardMaterial color={body} roughness={0.85} /></RoundedBox>;
  }
}

/** The chosen part rises a little, so it is found without relying on its colour. */
function Piece({ part, at, palette, still, onPick }: { part: Part; at: Verdict; palette: Palette; still: boolean; onPick: () => void }) {
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const floor = part.id === 'board' || part.id === 'power' ? 0 : TOP;
  const goal = floor + (at && part.id !== 'board' ? 0.34 : 0);
  useEffect(() => { invalidate(); }, [goal, at, palette, invalidate]);
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const left = goal - g.position.y;
    if (Math.abs(left) < 0.002) { g.position.y = goal; return; }
    g.position.y = still ? goal : g.position.y + left * Math.min(1, delta * 12);
    invalidate();
  });
  const body = at ? palette[at === 'chosen' ? 'accent' : at === 'right' ? 'success' : 'error'] : part.id === 'board' ? palette.feature : palette['surface-raised'];
  return (
    <group ref={group} position={[part.x * S, floor, part.z * S]} onClick={(e) => { e.stopPropagation(); onPick(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <Detail part={part} palette={palette} body={body} />
    </group>
  );
}

const spot = new Vector3();
/** Says where on the screen the chosen part's name belongs. One name only: six would cover each other when the object turns. */
function Follow({ part, onMove }: { part: Part | undefined; onMove: (x: number, y: number) => void }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => { invalidate(); }, [part, invalidate]);
  useFrame(() => {
    if (!part) return;
    const board = part.id === 'board';
    spot.set((part.x - (board ? part.w * 0.3 : 0)) * S, (board ? 0.3 : TOP + part.h * S + 0.62), (part.z + (board ? part.d * 0.4 : 0)) * S).project(camera);
    onMove((spot.x + 1) / 2 * size.width, (1 - spot.y) / 2 * size.height);
  });
  return null;
}

/** The same six parts with depth. It turns under a finger or a mouse, draws only when something changes, and then rests. */
export default function InsideModel({ mark, onPick, name, still, onLost, label }: { mark: (id: PartId) => Verdict; onPick: (id: PartId) => void; name: (p: Part) => string; still: boolean; onLost: () => void; label: string }) {
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const watch = new MutationObserver(() => setPalette(readPalette()));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
    return () => { watch.disconnect(); document.body.style.cursor = ''; };
  }, []);
  const middle = useMemo<[number, number, number]>(() => [0.55, 0.2, 0], []);
  const tag = useRef<HTMLSpanElement>(null);
  const chosen = PARTS.find((p) => mark(p.id));
  const place = useCallback((x: number, y: number) => { if (tag.current) tag.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; }, []);
  return (
    <div role="img" aria-label={label} className="relative h-80 w-full overflow-hidden rounded-control bg-sunken sm:h-96" dir="ltr" data-model>
      <Canvas frameloop="demand" shadows="percentage" dpr={[1, 1.75]} performance={{ min: 0.6 }} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} camera={{ fov: 30, near: 0.1, far: 60, position: [3.4, 6, 7.4] }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
        }}>
        <hemisphereLight args={['#ffffff', '#8a8272', 1.5]} />
        <directionalLight position={[-4, 8, 5]} intensity={1.9} castShadow shadow-mapSize={[512, 512]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.001} />
        {PARTS.map((p) => <Piece key={p.id} part={p} at={mark(p.id)} palette={palette} still={still} onPick={() => onPick(p.id)} />)}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><planeGeometry args={[24, 24]} /><shadowMaterial transparent opacity={0.16} /></mesh>
        <Turning middle={middle} still={still} />
        <Follow part={chosen} onMove={place} />
        <AdaptiveDpr />
      </Canvas>
      {chosen ? <span ref={tag} className="pointer-events-none absolute start-0 top-0 rounded-full border border-ink bg-ink px-2.5 py-0.5 text-micro font-semibold whitespace-nowrap text-page">{name(chosen)}</span> : null}
    </div>
  );
}

/** A sideways drag turns the object; an up-and-down drag still scrolls the page on a phone. */
function Turning({ middle, still }: { middle: [number, number, number]; still: boolean }) {
  const node = useThree((s) => s.gl.domElement);
  const camera = useThree((s) => s.camera);
  const narrow = useThree((s) => s.size.width / s.size.height);
  // The whole computer fits whatever the shape of the frame: a phone looks from a little further away.
  useEffect(() => { camera.position.setLength(10.1 * Math.max(1, 1.45 / narrow)); }, [camera, narrow]);
  useEffect(() => { const id = requestAnimationFrame(() => { node.style.touchAction = 'pan-y'; }); return () => cancelAnimationFrame(id); }, [node]);
  return <OrbitControls makeDefault regress target={middle} enablePan={false} enableZoom={false} enableDamping={!still} minPolarAngle={0.25} maxPolarAngle={1.3} />;
}
