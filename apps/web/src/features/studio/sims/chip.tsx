import { Suspense, useState } from 'react';
import { LAYERS, type Block, type Layer } from '@/three/chip-parts';
import { cx } from '@/ui/cx';
import { Player, type Guess } from '../player';
import { useSay } from './parts';
import { ProcessorScene, SCENE, useShape } from './shape';

type Say = [ar: string, en: string];
const LAYER: Record<Layer, { name: Say; job: Say }> = {
  lid: { name: ['الغطا المعدني IHS', 'Metal lid (IHS)'], job: ['بيوزّع الحرارة ويوصّلها للمبرّد، وبيحمي اللي تحته من الضغط.', 'It spreads the heat and passes it to the cooler, and protects what lies under it.'] },
  die: { name: ['الشريحة Die', 'The die'], job: ['السيليكون نفسه. هنا كل الشغل: التحكم، والحساب، والمسجلات، والكاش.', 'The silicon itself. All the work happens here: control, arithmetic, registers and cache.'] },
  board: { name: ['القاعدة Substrate', 'The substrate'], job: ['لوحة صغيرة بتوصّل أسنان الشريحة الدقيقة بنقط التلامس الأكبر تحت.', 'A small board that joins the die’s tiny contacts to the larger ones underneath.'] },
  socket: { name: ['السوكت Socket', 'The socket'], job: ['مكانه على اللوحة الأم. كل نقطة تلامس فيه خط كهربا أو إشارة.', 'Its place on the motherboard. Each contact carries power or a signal.'] },
};
const BLOCK: Record<Block, { name: Say; job: Say }> = {
  control: { name: ['وحدة التحكم CU', 'Control unit (CU)'], job: ['بتفك شفرة التعليمة وتقول لكل وحدة تعمل إيه.', 'Decodes the instruction and tells every unit what to do.'] },
  alu: { name: ['وحدة الحساب والمنطق ALU', 'Arithmetic logic unit (ALU)'], job: ['بتجمع وتطرح وتقارن.', 'Adds, subtracts and compares.'] },
  registers: { name: ['المسجلات', 'Registers'], job: ['أسرع مكان في الجهاز، وأصغر مكان: قيم الشغل اللي بيتعمل دلوقتي.', 'The fastest place in the computer and the smallest: the values being worked on now.'] },
  cache: { name: ['الكاش Cache', 'Cache'], job: ['نسخة قريبة من اللي بيتطلب كتير، عشان المعالج ما يستناش الرام.', 'A near copy of what is asked for often, so the processor does not wait for the RAM.'] },
  clock: { name: ['الساعة Clock', 'Clock'], job: ['نبضات بتمشّي الكل على إيقاع واحد. ٣ جيجاهرتز يعني ٣ مليار نبضة في الثانية.', 'Beats that keep everything in time. 3 GHz is three billion beats a second.'] },
  bus: { name: ['الناقل Bus', 'Bus'], job: ['خطوط بتنقل العناوين والبيانات وأوامر التحكم بين الوحدات.', 'Lines that carry addresses, data and control between the units.'] },
};
const STEPS: (Layer | Block)[] = ['lid', 'die', 'board', 'socket', 'control', 'alu', 'registers', 'cache', 'clock', 'bus'];
const isLayer = (x: string): x is Layer => (LAYERS as readonly string[]).includes(x);

/** The same four layers drawn as plates in a stack, with the blocks on the third one. */
function Stack({ at, onPick, label, name }: { at: Layer | Block; onPick: (part: Layer | Block) => void; label: string; name: (part: Layer | Block) => string }) {
  const plate = (part: Layer, y: number, w: number, fill: string) => {
    const on = part === at;
    const h = w * 0.5;
    return (
      <g key={part} onClick={() => onPick(part)} className="cursor-pointer">
        <path d={`M200 ${y - h}L${200 + w} ${y}L200 ${y + h}L${200 - w} ${y}Z`} fill={on ? 'var(--accent)' : fill} stroke="var(--border-strong)" strokeWidth={1.5} strokeLinejoin="round" />
        <path d={`M${200 - w} ${y}L200 ${y + h}L${200 + w} ${y}v12L200 ${y + h + 12}L${200 - w} ${y + 12}Z`} fill={on ? 'var(--accent)' : fill} stroke="var(--border-strong)" strokeWidth={1.5} strokeLinejoin="round" style={{ filter: 'brightness(0.82)' }} />
        <text x={210 + w} y={y + 10} fontSize={12.5} fontWeight={on ? 700 : 400} fill="var(--text)">{name(part)}</text>
      </g>
    );
  };
  const put = (u: number, v: number): [number, number] => [200 + (u - v) * 78, 164 + (u + v) * 39];
  const block = (part: Block, u: number, v: number, a: number, b: number) => {
    const corners = [put(u, v), put(u + a, v), put(u + a, v + b), put(u, v + b)].map((p) => p.join(' ')).join('L');
    return <path key={part} d={`M${corners}Z`} onClick={(e) => { e.stopPropagation(); onPick(part); }} className="cursor-pointer" fill={part === at ? 'var(--accent)' : 'var(--surface-raised)'} stroke={part === at ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={1.4} strokeLinejoin="round" />;
  };
  return (
    <svg viewBox="40 6 340 330" role="img" aria-label={label} className="mx-auto block w-full max-w-md" style={{ direction: 'ltr' }}>
      {plate('socket', 272, 112, 'var(--text-muted)')}
      {plate('board', 218, 100, 'var(--feature)')}
      {plate('die', 164, 86, 'var(--text)')}
      {block('control', -0.92, -0.92, 0.84, 0.84)}{block('alu', 0.08, -0.92, 0.84, 0.84)}{block('registers', -0.92, 0.08, 0.84, 0.38)}{block('clock', -0.92, 0.56, 0.84, 0.36)}{block('cache', 0.08, 0.08, 0.84, 0.84)}{block('bus', -0.05, -0.92, 0.1, 1.84)}
      {plate('lid', 74, 74, 'var(--border-strong)')}
    </svg>
  );
}

/** The processor taken apart: four layers, then the blocks of the die, one by one. */
export function ChipLayers() {
  const say = useSay();
  const { live, lost, toggle } = useShape();
  const [step, setStep] = useState(0);
  const [apart, setApart] = useState(0.75);
  const name = (part: Layer | Block) => say(...(isLayer(part) ? LAYER[part] : BLOCK[part]).name);
  const job = (part: Layer | Block) => say(...(isLayer(part) ? LAYER[part] : BLOCK[part]).job);
  const pick = (part: Layer | Block) => setStep(STEPS.indexOf(part));
  const label = say('المعالج مفكوك لطبقاته', 'The processor taken apart into its layers');
  return (
    <Player id="chip-layers" title={say('المعالج من جوه', 'Inside a processor')} step={step} total={STEPS.length} onStep={setStep} mark={(i) => name(STEPS[i]!)}
      caption={(i) => <><strong>{name(STEPS[i]!)}</strong>: {job(STEPS[i]!)}</>}
      guess={(i): Guess | null => { const next = STEPS[i + 1]; if (!next || isLayer(next)) return null; const others = STEPS.filter((s) => !isLayer(s) && s !== next); const options = [next, others[i % others.length]!, others[(i + 2) % others.length]!].sort(); return { ask: say(`مين بيعمل ده؟ ${job(next)}`, `Which one does this? ${job(next)}`), options: options.map(name), right: options.indexOf(next) }; }}
      why={() => say('الحرارة بتطلع من الشريحة لفوق، والإشارات بتنزل لتحت. علشان كده الغطا معدن، والقاعدة تحتها مليانة نقط تلامس.', 'Heat leaves the die upwards and signals leave it downwards. That is why the lid is metal and the substrate is full of contacts.')}
      view={(i, flat) => {
        const part = STEPS[i]!;
        const picture = <Stack at={part} onPick={pick} label={label} name={name} />;
        return live && !flat ? <Suspense fallback={picture}><ProcessorScene label={label} apart={isLayer(part) ? apart : Math.min(apart, 0.55)} lid={isLayer(part)} marks={{ [part]: 'accent' }} names={{ [part]: name(part) }} onPick={(p) => { if (STEPS.includes(p)) pick(p); }} onLost={lost} className={SCENE} /></Suspense> : picture;
      }}
      extra={(
        <div className="grid grid-cols-1 gap-3">
          <div role="group" aria-label={say('الأجزاء', 'The parts')} className="flex flex-wrap gap-2">{STEPS.map((p) => <button key={p} type="button" aria-pressed={p === STEPS[step]} onClick={() => pick(p)} className={cx('tap rounded-full border px-4 text-small', p === STEPS[step] ? 'border-accent bg-accent text-on-accent' : 'border-line-strong hover:bg-sunken')}>{name(p)}</button>)}</div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">{toggle}{live ? <label className="flex min-w-[min(14rem,100%)] flex-1 items-center gap-3 text-small">{say('المسافة بين الطبقات', 'Space between the layers')}<input type="range" min={0} max={1} step={0.05} value={apart} onChange={(e) => setApart(Number(e.target.value))} className="h-11 flex-1 accent-(--primary)" /></label> : null}</div>
        </div>
      )} />
  );
}
