import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CatmullRomCurve3, Color, DoubleSide, ExtrudeGeometry, LatheGeometry, Shape, SphereGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Group } from 'three';
import type { ThemeInfo } from '@/ade/tokens';
import { layoutPlant, RIM, TABLE, VESSELS, type Leaf, type PlantKind, type PlantUnit, type Point } from './geometry';

/** The drawing's units, 400 x 480 with y down, become metres with y up. */
const S = 0.01;
const flat = ([x, y]: Point): [number, number] => [(x - 200) * S, (TABLE - y) * S];

const colours = ['plant-stem', 'plant-leaf', 'plant-leaf-deep', 'plant-bloom', 'plant-core', 'plant-dry', 'plant-ground', 'feature-action'] as const;
type Palette = Record<(typeof colours)[number], Color>;
/** Colours come from ADE at the moment of drawing, so a new room repaints the same plant. */
function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  return Object.fromEntries(colours.map((name) => [name, new Color(css.getPropertyValue(`--${name}`).trim() || '#888888')])) as Palette;
}

const stemDepth = (stem: number, t: number) => [0, 0.35, -0.3][stem]! * t;
/** Leaves turn around the stem instead of lying in one plane. */
const leafTurn = (l: Leaf) => l.depth * 0.85 * l.side;

function leafGeometry(kind: PlantKind | 'blade', length: number, width: number): BufferGeometry {
  const L = length * S;
  const w = (width / 2) * S;
  const shape = new Shape();
  shape.moveTo(0, 0);
  if (kind === 'cotton') {
    shape.bezierCurveTo(L * 0.08, w * 0.7, L * 0.2, w * 1.15, L * 0.46, w * 1.1);
    shape.bezierCurveTo(L * 0.44, w * 0.75, L * 0.5, w * 0.55, L * 0.58, w * 0.5);
    shape.bezierCurveTo(L * 0.76, w * 0.55, L * 0.9, w * 0.25, L, 0);
    shape.bezierCurveTo(L * 0.9, -w * 0.25, L * 0.76, -w * 0.55, L * 0.58, -w * 0.5);
    shape.bezierCurveTo(L * 0.5, -w * 0.55, L * 0.44, -w * 0.75, L * 0.46, -w * 1.1);
    shape.bezierCurveTo(L * 0.2, -w * 1.15, L * 0.08, -w * 0.7, 0, 0);
  } else {
    const round = kind === 'eucalyptus';
    const belly = kind === 'blade' ? 0.9 : round ? 1.3 : 1.3;
    const far = round ? 0.9 : 0.58;
    shape.bezierCurveTo(L * 0.12, w * 1.05, L * far, w * belly, L, 0);
    shape.bezierCurveTo(L * far, -w * belly, L * 0.12, -w * 1.05, 0, 0);
  }
  const geometry = new ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 10, steps: 1 });
  // A real leaf bends along its length and folds at the vein.
  const at = geometry.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i) / Math.max(L, 0.001);
    const y = at.getY(i);
    at.setZ(i, at.getZ(i) + Math.abs(y) * 0.32 - x * x * L * 0.22);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function LeafMesh({ leaf, kind, palette, rough }: { leaf: Leaf; kind: PlantKind | 'blade'; palette: Palette; rough: number }) {
  const geometry = useMemo(() => leafGeometry(kind, leaf.length, leaf.width), [kind, leaf.length, leaf.width]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const colour = useMemo(() => {
    const fresh = palette['plant-leaf'].clone().lerp(kind === 'wheat' ? palette['plant-bloom'] : palette['plant-leaf-deep'], leaf.mastery);
    return leaf.risk > 0.15 ? fresh.lerp(palette['plant-dry'], leaf.risk * 0.88) : fresh;
  }, [palette, kind, leaf.mastery, leaf.risk]);
  const [x, y] = flat([leaf.x, leaf.y]);
  return (
    <group position={[x, y, stemDepth(leaf.stem, leaf.t)]} rotation={[0, leafTurn(leaf), -leaf.angle]}>
      <mesh geometry={geometry} castShadow><meshStandardMaterial color={colour} roughness={rough} side={DoubleSide} /></mesh>
    </group>
  );
}

const petal = new SphereGeometry(1, 12, 10);
function Bloom({ leaf, kind, palette }: { leaf: Leaf; kind: PlantKind; palette: Palette }) {
  if (kind === 'wheat') return null;
  const [x, y] = flat([leaf.x, leaf.y]);
  const ring = kind === 'jasmine' ? 5 : 3;
  const size = kind === 'cotton' ? 0.085 : 0.05;
  return (
    <group position={[x, y + 0.04, stemDepth(leaf.stem, leaf.t) + 0.06]}>
      {Array.from({ length: ring }, (_, i) => {
        const a = (i / ring) * Math.PI * 2;
        return <mesh key={i} geometry={petal} position={[Math.sin(a) * size * 1.2, Math.cos(a) * size * 1.2, 0]} rotation={[0, 0, -a]} scale={[size * 0.72, size * 1.15, size * 0.5]}><meshStandardMaterial color={palette['plant-bloom']} roughness={0.7} /></mesh>;
      })}
      <mesh geometry={petal} scale={size * 0.5} position={[0, 0, size * 0.35]}><meshStandardMaterial color={palette['plant-core']} roughness={0.6} /></mesh>
    </group>
  );
}

function Vessel({ kind, palette, material }: { kind: PlantKind; palette: Palette; material: ThemeInfo['material'] }) {
  const geometry = useMemo(() => {
    const profile = VESSELS[kind];
    const top = profile.at(-1)![1];
    const height = (TABLE - RIM) * S;
    const wall = profile.map(([radius, h]) => new Vector2(radius * S, (h / top) * height));
    const rim = wall.at(-1)!;
    // Over the rim and down inside, so the vessel is hollow with soil below the edge.
    return new LatheGeometry([new Vector2(0, 0), ...wall, new Vector2(rim.x - 0.035, rim.y), new Vector2(rim.x - 0.05, rim.y - 0.09), new Vector2(0, rim.y - 0.09)], 48);
  }, [kind]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const soil = useMemo(() => palette['plant-ground'].clone().multiplyScalar(0.42), [palette]);
  const mouth = VESSELS[kind].at(-1)![0] * S;
  return (
    <>
      <mesh geometry={geometry} castShadow receiveShadow><meshPhysicalMaterial color={palette['feature-action']} roughness={material.roughness} metalness={material.metalness} clearcoat={material.clearcoat} sheen={material.sheen} side={DoubleSide} /></mesh>
      <mesh position={[0, (TABLE - RIM) * S - 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[mouth - 0.03, 40]} /><meshStandardMaterial color={soil} roughness={1} /></mesh>
    </>
  );
}

/** The plant itself. Without its own vessel it can stand in another one. */
export function Growth({ kind, units, theme, vessel = true, lush = 1 }: { kind: PlantKind; units: PlantUnit[]; theme: ThemeInfo; vessel?: boolean; /** Larger leaves, for a plant that has few of them. */ lush?: number }) {
  // The palette follows the attributes on <html>, which change with the room and the light.
  const [palette, setPalette] = useState(readPalette);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const watch = new MutationObserver(() => { setPalette(readPalette()); invalidate(); });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
    return () => watch.disconnect();
  }, [invalidate]);
  const plant = useMemo(() => {
    const own = layoutPlant(kind, units);
    const fuller = (l: Leaf): Leaf => ({ ...l, length: l.length * lush, width: l.width * lush });
    return lush === 1 ? own : { ...own, leaves: own.leaves.map(fuller), blades: own.blades.map(fuller) };
  }, [kind, units, lush]);
  const stems = useMemo(() => plant.stems.map((s, i) => {
    const points = s.points.filter((_, k) => k % 3 === 0).map((p, k, all) => { const [x, y] = flat(p); return new Vector3(x, y, stemDepth(i, k / (all.length - 1))); });
    return new TubeGeometry(new CatmullRomCurve3(points), 24, (s.width / 2) * S * 1.15 * Math.sqrt(lush), 7);
  }), [plant, lush]);
  useEffect(() => () => stems.forEach((g) => g.dispose()), [stems]);
  return (
    <>
      {stems.map((g, i) => <mesh key={i} geometry={g} castShadow><meshStandardMaterial color={palette['plant-stem']} roughness={0.8} /></mesh>)}
      {plant.blades.map((l) => <LeafMesh key={l.id} leaf={l} kind="blade" palette={palette} rough={0.75} />)}
      {plant.leaves.map((l) => <LeafMesh key={l.id} leaf={l} kind={kind} palette={palette} rough={0.62} />)}
      {plant.leaves.filter((l) => l.bloom).map((l) => <Bloom key={l.id} leaf={l} kind={kind} palette={palette} />)}
      {vessel ? <Vessel kind={kind} palette={palette} material={theme.material} /> : null}
      {vessel ? <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[9, 9]} /><shadowMaterial transparent opacity={0.2} /></mesh> : null}
    </>
  );
}

/** Follows the pointer by a few degrees and then rests. No loop runs while nothing moves. */
function Turn({ still, children }: { still: boolean; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const goal = useRef(0);
  const { gl, invalidate } = useThree();
  useEffect(() => {
    if (still) return;
    const node = gl.domElement;
    const move = (e: PointerEvent) => { const box = node.getBoundingClientRect(); goal.current = ((e.clientX - box.left) / box.width - 0.5) * 0.7; invalidate(); };
    const rest = () => { goal.current = 0; invalidate(); };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerleave', rest);
    return () => { node.removeEventListener('pointermove', move); node.removeEventListener('pointerleave', rest); };
  }, [gl, invalidate, still]);
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const left = goal.current - g.rotation.y;
    if (Math.abs(left) < 0.002) return;
    g.rotation.y += left * Math.min(1, delta * 6);
    invalidate();
  });
  return <group ref={group}>{children}</group>;
}

/** The same plant as the drawing, from the same numbers, with depth and light. */
export default function PlantScene({ kind, units, theme, still, onReady, onLost }: { kind: PlantKind; units: PlantUnit[]; theme: ThemeInfo; still: boolean; onReady: () => void; onLost: () => void }) {
  return (
    <Canvas frameloop="demand" shadows="percentage" dpr={[1, 1.75]} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} camera={{ fov: 26, near: 0.1, far: 40, position: [0, 2.5, 10.4] }} aria-hidden
      onCreated={({ gl, camera }) => {
        camera.lookAt(0, 2.12, 0);
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
        onReady();
      }}>
      <hemisphereLight args={['#ffffff', '#8a8272', theme.material.fill * 1.5]} />
      <directionalLight position={[-3.2, 6.5, 5]} intensity={theme.material.key} castShadow shadow-mapSize={[512, 512]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={5} shadow-camera-bottom={-1} shadow-radius={4} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <directionalLight position={[4, 3, -4]} intensity={0.55} />
      <Turn still={still}><Growth kind={kind} units={units} theme={theme} /></Turn>
    </Canvas>
  );
}
