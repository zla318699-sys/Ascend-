/* eslint-disable react-hooks/immutability -- objects of three.js are made to be changed in place, and React never reads them */
import { AdaptiveDpr, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber';
import { RotateCcw, RotateCw, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Color, DoubleSide, MeshStandardMaterial, NeutralToneMapping, PMREMGenerator, Vector3, type Group, type Mesh, type Object3D, type PerspectiveCamera } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useLook, useTheme } from '@/ade/theme';
import type { ThemeId } from '@/ade/tokens';
import { useWords, words } from '@/i18n/words';
import { cx } from '@/ui/cx';
import { media } from '@/ui/media';
import { STUFFS } from './stuffs';

// New colour identities reuse the existing material room just as their object artwork does.
const roomMaterials: Partial<Record<ThemeId, Record<string, readonly [string, number, number, number]>>> = STUFFS;

export type V3 = [number, number, number];
export type ModelName = 'glasshouse' | 'computer' | 'processor' | 'network' | 'palace';

const own = words({ left: 'لف شمال', right: 'لف يمين', near: 'قرّب', far: 'بعّد', hint: 'اسحب بالعرض عشان تلف المجسم' }, { left: 'Turn left', right: 'Turn right', near: 'Closer', far: 'Farther', hint: 'Drag sideways to turn the model' });

/** The stuffs of the photographs, in the colours of the room. One material each, shared by everything made of it. */
export function usePaint(): (stuff: string, glow?: string | null, ghost?: boolean) => MeshStandardMaterial {
  const { theme, resolvedMode } = useLook();
  const room = useTheme();
  const assetRoom = room.assetRoom ?? room.id;
  const made = useMemo(() => ({ theme, materials: roomMaterials[assetRoom] ?? roomMaterials['sage-whiskers']!, night: resolvedMode === 'dark', all: new Map<string, MeshStandardMaterial>() }), [theme, assetRoom, resolvedMode]);
  useEffect(() => () => { made.all.forEach((m) => m.dispose()); made.all.clear(); }, [made]);
  return useCallback((stuff, glow = null, ghost = false) => {
    const key = `${stuff}|${glow ?? ''}|${ghost}`;
    const old = made.all.get(key);
    if (old) return old;
    const [colour, roughness, metalness, emit] = made.materials[stuff] ?? ['#888888', 0.6, 0, 0];
    const glass = stuff === 'glass';
    const material = new MeshStandardMaterial({ name: stuff, color: colour, roughness, metalness, side: DoubleSide, ...(emit > 0 ? { emissive: colour, emissiveIntensity: emit * 0.6 } : {}), ...(glass ? { transparent: true, depthWrite: false, envMapIntensity: 2.4 } : ghost ? { transparent: true, opacity: 0.3 } : {}) });
    if (glass) {
      // Clear glass has no colour of its own. It is seen by what it reflects, and at its edges, where one looks along it.
      material.color.set('#000000');
      material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.2);
        float shine = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
        diffuseColor.a = clamp(edge * 0.4 + shine * 0.7, 0.012, 0.85);
        outgoingLight = mix(vec3(0.98, 1.0, 0.99), vec3(${made.night ? '1.0' : '0.42, 0.47, 0.46'}), smoothstep(0.25, 0.9, edge));
        #include <opaque_fragment>`); };
    }
    if (glow) {
      // The chosen part takes the colour that the page uses for it, and gives a little light, so it is found in any room.
      const mark = new Color(getComputedStyle(document.documentElement).getPropertyValue(`--${glow}`).trim() || '#cc8844');
      material.color.lerp(mark, 0.72);
      material.metalness *= 0.4;
      material.emissive = mark;
      material.emissiveIntensity = 0.28;
    }
    made.all.set(key, material);
    return material;
  }, [made]);
}

/** A model by its name. What it holds on the graphics card is given back when the page is left. */
export function useModel(name: ModelName): Group {
  const url = media(`/models/${name}.glb`);
  const { scene } = useLoader(GLTFLoader, url);
  useEffect(() => () => { scene.traverse((o) => (o as Mesh).geometry?.dispose()); }, [scene]);
  return useMemo(() => scene.clone(true), [scene]);
}

export interface Pose { /** How far from its own place, in metres. */ move?: V3; hidden?: boolean; /** Where it comes from when it appears. */ enter?: V3; /** A colour token. */ glow?: string | null; ghost?: boolean; /** Turns about its own middle: a fan. */ spin?: boolean }

const partOf = (o: Object3D | null, names: ReadonlySet<string>): string | null => { for (let at = o; at; at = at.parent) if (names.has(at.name)) return at.name; return null; };

/** A model whose parts are told where to stand and what to look like. They move there, and then nothing is drawn any more. */
export function Parts({ model, pose, onPick, speed = 7 }: { model: ModelName; pose: (part: string) => Pose; onPick?: (part: string) => void; speed?: number }) {
  const { still } = useLook();
  const scene = useModel(model);
  const paint = usePaint();
  const invalidate = useThree((s) => s.invalidate);
  const parts = useMemo(() => {
    const found = new Map<string, { node: Object3D; home: Vector3; at: Vector3; shapes: { mesh: Mesh; stuff: string }[] }>();
    scene.traverse((o) => { if (o.name && !o.name.endsWith('-shape') && !(o as Mesh).isMesh && o !== scene) found.set(o.name, { node: o, home: o.position.clone(), at: o.position.clone(), shapes: [] }); });
    const names = new Set(found.keys());
    scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const stuff = (mesh.material as MeshStandardMaterial).name;
      mesh.castShadow = stuff !== 'glass';
      mesh.receiveShadow = stuff !== 'glass';
      found.get(partOf(o, names) ?? '')?.shapes.push({ mesh, stuff });
    });
    return found;
  }, [scene]);
  const names = useMemo(() => new Set(parts.keys()), [parts]);
  const spins = useRef<Object3D[]>([]);
  useEffect(() => {
    spins.current = [];
    for (const [name, p] of parts) {
      const want = pose(name);
      const shown = !want.hidden;
      if (shown && !p.node.visible && want.enter && !still) p.node.position.copy(p.home).add(new Vector3(...want.enter));
      p.node.visible = shown;
      p.at.copy(p.home).add(new Vector3(...(want.move ?? [0, 0, 0])));
      if (still) p.node.position.copy(p.at);
      if (want.spin && !still) spins.current.push(p.node);
      for (const { mesh, stuff } of p.shapes) mesh.material = paint(stuff, want.glow, want.ghost);
    }
    invalidate();
  }, [parts, pose, paint, still, invalidate]);
  useFrame((_, delta) => {
    let moving = spins.current.length > 0;
    for (const p of parts.values()) {
      if (p.node.position.distanceToSquared(p.at) < 1e-6) { p.node.position.copy(p.at); continue; }
      p.node.position.lerp(p.at, Math.min(1, delta * speed));
      moving = true;
    }
    for (const fan of spins.current) for (const shape of fan.children) shape.rotateOnAxis(fan.name.startsWith('gpu') ? UP : fan.name.startsWith('front') ? SIDE : AHEAD, delta * 9);
    if (moving) invalidate();
  });
  const pick = onPick ? (e: ThreeEvent<MouseEvent>) => { const part = partOf(e.object, names); if (part && e.delta < 6) { e.stopPropagation(); onPick(part); } } : undefined;
  return <primitive object={scene} {...(pick ? { onClick: pick, onPointerOver: () => { document.body.style.cursor = 'pointer'; }, onPointerOut: () => { document.body.style.cursor = ''; } } : {})} />;
}
const UP = new Vector3(0, 1, 0);
const SIDE = new Vector3(1, 0, 0);
const AHEAD = new Vector3(0, 0, 1);

interface Hands { turn: (by: number) => void; zoom: (by: number) => void }
type Controls = { getAzimuthalAngle: () => number; setAzimuthalAngle: (to: number) => void; update: () => void; target: Vector3 };

/** A sideways drag turns the object; an up-and-down drag still scrolls the page on a phone. */
function Turning({ to, still, hands, reach }: { to: V3; still: boolean; hands: RefObject<Hands | null>; reach: number }) {
  const { gl, camera, invalidate } = useThree();
  const controls = useRef<Controls>(null);
  useEffect(() => { const id = requestAnimationFrame(() => { gl.domElement.style.touchAction = 'pan-y'; }); return () => cancelAnimationFrame(id); }, [gl]);
  useEffect(() => {
    hands.current = {
      turn: (by) => { const c = controls.current; if (c) { c.setAzimuthalAngle(c.getAzimuthalAngle() + by); c.update(); invalidate(); } },
      zoom: (by) => { const c = controls.current; if (c) { camera.position.sub(c.target).multiplyScalar(by).clampLength(reach * 0.5, reach * 1.5).add(c.target); c.update(); invalidate(); } },
    };
    return () => { hands.current = null; };
  }, [camera, hands, invalidate, reach]);
  return <OrbitControls ref={controls as never} makeDefault regress target={to} enablePan={false} enableZoom={false} enableDamping={!still} dampingFactor={0.14} minPolarAngle={0.3} maxPolarAngle={1.5} />;
}

export interface Pin { id: string; at: V3 }
const spot = new Vector3();
/** Keeps ordinary elements of the page over points of the scene, so names stay real text and buttons stay real buttons. */
function Pins({ pins, holder }: { pins: Pin[]; holder: RefObject<HTMLDivElement | null> }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => { invalidate(); }, [pins, invalidate]);
  useFrame(() => {
    // While the model loads, React keeps the page's part out of sight and lets go of it. The names wait for it to come back.
    if (!holder.current) { invalidate(); return; }
    for (const p of pins) {
      const node = holder.current.querySelector<HTMLElement>(`[data-pin="${p.id}"]`);
      if (!node) continue;
      spot.set(...p.at).project(camera);
      node.style.transform = `translate(${((spot.x + 1) / 2) * size.width}px, ${((1 - spot.y) / 2) * size.height}px) translate(-50%, -50%)`;
      node.style.visibility = 'visible';
    }
  });
  return null;
}

/** A name that stands over a point of the scene. */
export const Tag = ({ id, children }: { id: string; children: ReactNode }) => <span data-pin={id} aria-hidden className="pointer-events-none invisible absolute start-0 top-0 rounded-full bg-ink px-2.5 py-0.5 text-micro font-semibold whitespace-nowrap text-page"><bdi>{children}</bdi></span>;

/** Light for things made of metal and glass, drawn once from a plain bright room. Nothing is fetched for it. */
function Daylight() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const maker = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const light = maker.fromScene(room, 0.04);
    scene.environment = light.texture;
    scene.environmentIntensity = 0.36;
    invalidate();
    return () => { scene.environment = null; light.dispose(); room.dispose(); maker.dispose(); };
  }, [gl, scene, invalidate]);
  return null;
}

/**
 * The whole view fits whatever the shape of the frame: a narrow one is looked at from further away. When the thing
 * itself grows, the camera steps back along the way it looks, so a learner who turned the model keeps their side of it.
 */
function Fit({ from, to, wide }: { from: V3; to: V3; wide: number }) {
  const { camera, size, invalidate } = useThree();
  const shape = size.width / Math.max(1, size.height);
  const placed = useRef(false);
  const [fx, fy, fz] = from;
  const [tx, ty, tz] = to;
  useEffect(() => {
    if (size.height < 2) return;
    const end = new Vector3(tx, ty, tz);
    const start = new Vector3(fx, fy, fz).sub(end);
    const away = start.length() * Math.max(1, wide / shape);
    if (placed.current) start.copy(camera.position).sub(end);
    camera.position.copy(start.setLength(away)).add(end);
    camera.lookAt(end);
    (camera as PerspectiveCamera).updateProjectionMatrix();
    placed.current = true;
    invalidate();
  }, [camera, shape, size.height, wide, fx, fy, fz, tx, ty, tz, invalidate]);
  return null;
}

/** The first frame that has the model in it. The picture under the scene gives way only then. */
function Ready({ tell }: { tell: () => void }) {
  const told = useRef(false);
  useFrame(() => { if (!told.current) { told.current = true; requestAnimationFrame(tell); } });
  return null;
}

const Tool = ({ icon: Icon, label, press }: { icon: LucideIcon; label: string; press: () => void }) => <button type="button" aria-label={label} title={label} onClick={press} className="tap pane ink-room grid size-11 place-items-center rounded-full"><Icon size={18} aria-hidden /></button>;

interface WorldProps {
  label: string; from: V3; to: V3; fov?: number; /** The width to height that the view was composed for. */ wide?: number;
  turns?: boolean; tools?: boolean; pins?: Pin[]; overlay?: ReactNode; floor?: number | null; shade?: number; /** Light that comes from everywhere. A room needs more of it than a thing on a table. */ fill?: number; className?: string;
  onReady?: () => void; onLost: () => void; children: ReactNode;
}

/**
 * One set for every live scene: the light of the photographs, their colours and their materials.
 *
 * It draws only when something moves, never while it is out of sight, with fewer dots when the device falls behind,
 * and gives back everything it took when it is closed.
 */
export function World({ label, from, to, fov = 28, wide = 1.5, turns = true, tools = turns, pins = [], overlay, floor = 0, shade = 0.16, fill = 1, className, onReady, onLost, children }: WorldProps) {
  const { still } = useLook();
  const { material } = useTheme();
  const say = useWords(own);
  const box = useRef<HTMLDivElement>(null);
  const hands = useRef<Hands | null>(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { rootMargin: '80px' });
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const reach = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
  const span = reach * 0.42;
  return (
    <div ref={box} className={cx('overflow-hidden', !className?.includes('absolute') && 'relative', className)} dir="ltr" data-world={seen ? 'seen' : 'asleep'}>
      <div role="img" aria-label={label} title={turns ? say('hint') : undefined} className="absolute inset-0">
        <Canvas frameloop={seen ? 'demand' : 'never'} shadows="percentage" dpr={[1, 1.75]} performance={{ min: 0.55 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} camera={{ fov, near: 0.1, far: 80, position: from }}
          onCreated={({ gl, camera }) => {
            gl.toneMapping = NeutralToneMapping;
            gl.toneMappingExposure = 0.9;
            camera.lookAt(...to);
            gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
          }}>
          <Daylight />
          <hemisphereLight args={['#ffffff', '#8f8676', material.fill * 0.55 * fill]} />
          <directionalLight position={[to[0] - span * 1.1, to[1] + span * 2, to[2] + span * 1.5]} intensity={material.key * 1.05} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-span * 1.5} shadow-camera-right={span * 1.5} shadow-camera-top={span * 1.5} shadow-camera-bottom={-span * 1.5} shadow-camera-near={0.1} shadow-camera-far={span * 8} shadow-radius={6} shadow-bias={-0.0008} shadow-normalBias={0.02} />
          <directionalLight position={[to[0] + span * 2, to[1] + span, to[2] - span * 2]} intensity={0.5} />
          <Fit from={from} to={to} wide={wide} />
          {children}
          {floor === null ? null : <mesh rotation={[-Math.PI / 2, 0, 0]} position={[to[0], floor - 0.002, to[2]]} receiveShadow><planeGeometry args={[span * 8, span * 8]} /><shadowMaterial transparent opacity={shade} /></mesh>}
          {turns ? <Turning to={to} still={still} hands={hands} reach={reach} /> : null}
          {pins.length > 0 ? <Pins pins={pins} holder={box} /> : null}
          {onReady ? <Ready tell={onReady} /> : null}
          <AdaptiveDpr />
        </Canvas>
      </div>
      {overlay}
      {tools ? (
        <div className="absolute end-2 top-2 flex gap-1">
          <Tool icon={RotateCcw} label={say('left')} press={() => hands.current?.turn(-0.4)} />
          <Tool icon={RotateCw} label={say('right')} press={() => hands.current?.turn(0.4)} />
          <Tool icon={ZoomIn} label={say('near')} press={() => hands.current?.zoom(0.82)} />
          <Tool icon={ZoomOut} label={say('far')} press={() => hands.current?.zoom(1.22)} />
        </div>
      ) : null}
    </div>
  );
}
