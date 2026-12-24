import { lazy, Suspense, useState } from 'react';
import { useLook } from '@/ade/theme';
import { useI18n } from '@/i18n';
import { canRender3D, readDeviceFor3D } from '@/plant/can-render';
import { cx } from '@/ui/cx';
import { Segmented } from '@/ui/choice';
import { ASKED, flatRect, partOf, PARTS, VIEW, type Part, type PartId } from './inside';
import { Player } from '../player';

const Model = lazy(() => import('./inside-model'));
type Verdict = 'chosen' | 'right' | 'wrong' | null;

const fill: Record<Exclude<Verdict, null>, string> = { chosen: 'var(--accent)', right: 'var(--success)', wrong: 'var(--error)' };
const ink: Record<Exclude<Verdict, null>, string> = { chosen: 'var(--on-accent)', right: 'var(--on-success)', wrong: 'var(--on-error)' };

/** From above. A press on a part is a shortcut: the names under the drawing do the same from the keyboard. */
function Drawing({ mark, onPick, name, label }: { mark: (id: PartId) => Verdict; onPick: (id: PartId) => void; name: (p: Part) => string; label: string }) {
  return (
    <svg viewBox={`${VIEW.x * 10} ${VIEW.z * 10} ${VIEW.w * 10} ${VIEW.d * 10}`} role="img" aria-label={label} className="mx-auto block w-full max-w-lg" style={{ direction: 'ltr' }}>
      {[...PARTS].sort((a, b) => a.h - b.h).map((p) => {
        const r = flatRect(p);
        const at = mark(p.id);
        const base = p.id === 'board';
        const upright = p.d > p.w * 2;
        const [cx0, cy0] = [p.x * 10, base ? r.y * 10 + 65 : p.z * 10];
        return (
          <g key={p.id} onClick={() => onPick(p.id)} className="cursor-pointer">
            <rect x={r.x * 10} y={r.y * 10} width={r.width * 10} height={r.height * 10} rx={base ? 3 : 1.6} fill={at ? fill[at] : base ? 'var(--bg-sunken)' : 'var(--surface-raised)'} stroke={at ? fill[at] : 'var(--border-strong)'} strokeWidth={0.5} />
            {p.id === 'cpu' ? <g fill="none" stroke={at ? ink[at] : 'var(--border-strong)'} strokeWidth={0.5}><circle cx={cx0} cy={cy0} r={8} />{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d={`M${cx0} ${cy0}q4 -3 0 -7.4`} transform={`rotate(${a} ${cx0} ${cy0})`} />)}</g> : null}
            {p.id === 'ram' ? [0.3, 0.7].map((k) => <rect key={k} x={(r.x + r.width * k) * 10 - 0.9} y={r.y * 10 + 1.5} width={1.8} height={r.height * 10 - 3} fill={at ? ink[at] : 'var(--border-strong)'} opacity={0.5} />) : null}
            <text x={cx0} y={p.id === 'cpu' ? (r.y + r.height) * 10 + 3 : cy0} textAnchor="middle" dominantBaseline="central" transform={upright ? `rotate(-90 ${cx0} ${cy0})` : undefined} fill={at && p.id !== 'cpu' ? ink[at] : 'var(--text)'} fontSize={3.8} fontWeight={600} direction="rtl">{name(p)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Six parts, what each one does, and the sign it leaves when it fails. The learner reads them one by one, or is
 * given a sign and finds the part. The drawing is always enough; the 3D object is there for those who want to turn it.
 */
export function InsideComputer() {
  const { locale } = useI18n();
  const { scene, still } = useLook();
  const say = (ar: string, en: string) => (locale === 'ar' ? ar : en);
  const word = (pair: [string, string]) => pair[locale === 'ar' ? 0 : 1];
  const [task, setTask] = useState<'learn' | 'find'>('learn');
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<PartId | null>(null);
  const [can3D] = useState(() => canRender3D(readDeviceFor3D(scene)));
  const [shape, setShape] = useState<'drawing' | 'model'>('drawing');

  const now = task === 'learn' ? PARTS[step]! : partOf(ASKED[step]!);
  const found = picked === now.id;
  const mark = (id: PartId): Verdict => (task === 'learn' ? (id === now.id ? 'chosen' : null) : id !== picked ? null : found ? 'right' : 'wrong');
  const go = (next: number) => { setStep(next); setPicked(null); };
  const pick = (id: PartId) => { if (task === 'learn') go(PARTS.findIndex((p) => p.id === id)); else if (!found) setPicked(id); };

  const caption = (i: number) => { const now = task === 'learn' ? PARTS[i]! : partOf(ASKED[i]!); return task === 'learn' ? <><strong>{word(now.name)}</strong>: {word(now.job)} {say('لو عطل:', 'If it fails:')} {word(now.sign)}</>
    : <><strong>{word(now.sign)}</strong> {picked === null ? say('أنهي قطعة؟ دوس عليها.', 'Which part? Press it.') : found ? say(`صح، ${word(now.name)}: ${word(now.job)}`, `Right, the ${word(now.name).toLowerCase()}: ${word(now.job)}`) : say(`مش ${word(partOf(picked).name)}. ${word(partOf(picked).name)}: ${word(partOf(picked).job)} جرّب تاني.`, `Not the ${word(partOf(picked).name).toLowerCase()}: it ${word(partOf(picked).job)} Try again.`)}</>; };
  const label = say(`الكمبيوتر من فوق: ${PARTS.map((p) => p.name[0]).join('، ')}`, `The computer from above: ${PARTS.map((p) => p.name[1]).join(', ')}`);
  return (
    <Player id="inside-computer" title={say('جوه الكمبيوتر', 'Inside the computer')} step={step} total={PARTS.length} onStep={go} caption={caption} mark={(i) => (task === 'learn' ? word(PARTS[i]!.name) : say('عَرَض', 'Sign'))}
      extra={(
        <div className="grid gap-3">
          <div role="group" aria-label={say('القطع', 'The parts')} className="flex flex-wrap gap-2">
            {PARTS.map((p) => { const at = mark(p.id); return <button key={p.id} type="button" aria-pressed={at !== null} onClick={() => pick(p.id)} className={cx('tap rounded-full border px-4 text-small', at === 'right' ? 'border-success bg-success text-on-success' : at === 'wrong' ? 'border-error bg-error text-on-error' : at ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface')}>{word(p.name)}</button>; })}
          </div>
          <div className="flex flex-wrap gap-3">
            <Segmented label={say('المهمة', 'Task')} hideLabel value={task} onChange={(v) => { setTask(v); go(0); }} options={[{ value: 'learn', label: say('اتعرّف', 'Meet them') }, { value: 'find', label: say('شخّص', 'Diagnose') }]} />
            {can3D ? <Segmented label={say('الشكل', 'View')} hideLabel value={shape} onChange={setShape} options={[{ value: 'drawing', label: say('رسم', 'Drawing') }, { value: 'model', label: say('مجسّم', '3D') }]} /> : null}
          </div>
        </div>
      )}
      view={(i, flat) => { const at = task === 'learn' ? PARTS[i]!.id : null; const show = (id: PartId): Verdict => (flat && task === 'learn' ? (id === at ? 'chosen' : null) : mark(id)); const picture = <Drawing mark={show} onPick={pick} name={(p) => word(p.name)} label={label} />; return shape === 'model' && !flat ? <Suspense fallback={picture}><Model mark={mark} onPick={pick} name={(p) => word(p.name)} still={still} onLost={() => setShape('drawing')} label={label} /></Suspense> : picture; }} />
  );
}
