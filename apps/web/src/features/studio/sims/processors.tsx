import * as m from 'motion/react-m';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Suspense, useMemo, useState } from 'react';
import { MOTION } from '@/ade/tokens';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { readProgram, runCpu, SAMPLES, type Moment, type Phase, type Problem } from './cpu';
import { PROGRAM, startCpu, stepCpu, type Cpu } from './models';
import { box, Register, term, useSay } from './parts';
import { ProcessorScene, SCENE, useShape } from './shape';

/** The blocks of the die that work in each phase. */
const WORKS: Record<Phase, ('control' | 'alu' | 'registers' | 'bus')[]> = {
  start: ['registers'], ask: ['control', 'bus'], fetch: ['bus', 'registers'], decode: ['control'], reach: ['registers', 'bus'], read: ['bus', 'registers'], compute: ['alu', 'registers'], write: ['registers', 'bus'], jump: ['control', 'registers'], stay: ['control'], out: ['registers', 'bus'], halt: ['control'], endless: ['control'],
};

export function CpuCycle() {
  const say = useSay();
  const [step, setStep] = useState(0);
  const states = useMemo(() => {
    const list: Cpu[] = [startCpu()];
    while (list.at(-1)!.phase !== 'done') list.push(stepCpu(list.at(-1)!));
    return list;
  }, []);
  const caption = (i: number) => {
    const cpu = states[i]!;
    const [operation, value] = cpu.ir.split(' ');
    return {
      ready: say('عدّاد البرنامج واقف على أول تعليمة. دوس الخطوة اللي بعدها.', 'The program counter points at the first instruction. Press next.'),
      fetch: say(`الجلب: المعالج جاب ${term(cpu.ir)} من الذاكرة، والعدّاد انتقل للي بعدها.`, `Fetch: the processor brought ${cpu.ir} from memory, and the counter moved on.`),
      decode: say(`فك الشفرة: وحدة التحكم فهمت إن المطلوب ${operation === 'LOAD' ? `تحميل القيمة ${value}` : operation === 'ADD' ? `جمع ${value}` : 'حفظ الناتج في الذاكرة'}.`, `Decode: the control unit works out that it must ${operation === 'LOAD' ? `load ${value}` : operation === 'ADD' ? `add ${value}` : 'store the result in memory'}.`),
      execute: say(operation === 'STORE' ? `التنفيذ: الناتج ${cpu.out} اتحفظ في الذاكرة.` : `التنفيذ: المسجل بقى فيه ${cpu.acc}.`, operation === 'STORE' ? `Execute: the result, ${cpu.out}, is stored in memory.` : `Execute: the register now holds ${cpu.acc}.`),
      done: say('البرنامج خلص: 5 زائد 3 يساوي 8، والناتج في الذاكرة.', 'The program is done: 5 plus 3 is 8, and the result is in memory.'),
    }[cpu.phase];
  };
  const phases = [['fetch', say('الجلب', 'Fetch')], ['decode', say('فك الشفرة', 'Decode')], ['execute', say('التنفيذ', 'Execute')]] as const;
  const guess = (i: number): Guess | null => {
    const next = states[i + 1];
    return next && (next.phase === 'fetch' || next.phase === 'decode' || next.phase === 'execute') ? { ask: say('إيه الخطوة اللي جاية؟', 'What comes next?'), options: phases.map(([, name]) => name), right: phases.findIndex(([id]) => id === next.phase) } : null;
  };
  return (
    <Player id="cpu-cycle" title={say('دورة التعليمة', 'The instruction cycle')} step={step} total={states.length} onStep={setStep} caption={caption} guess={guess} mark={(i) => phases.find(([id]) => id === states[i]!.phase)?.[1] ?? ''}
      why={() => say('المعالج ما بيعرفش التعليمة غير لما يجيبها ويفك شفرتها. علشان كده كل تعليمة، مهما كانت، بتعدّي على نفس المراحل.', 'A processor does not know an instruction until it has fetched and decoded it. That is why every instruction goes through the same phases.')}
      view={(i) => {
        const cpu = states[i]!;
        const operation = cpu.ir.split(' ')[0];
        return (
          <div className="grid grid-cols-1 gap-3">
            <ol className="grid grid-cols-3 gap-2">
              {phases.map(([id, name]) => <li key={id} aria-current={cpu.phase === id ? 'step' : undefined} className={cx(box, 'min-h-12 px-2 text-small', cpu.phase === id ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-line-strong text-muted')}>{name}</li>)}
            </ol>
            <div className="grid gap-3 sm:grid-cols-2" dir="ltr">
              <div className="well grid content-start gap-1.5 p-3"><span className="text-micro text-muted">Memory</span>
                {PROGRAM.map((line, n) => <code key={line} className={cx('rounded-control px-2 py-1 transition-colors duration-(--motion-calm)', cpu.ir === line && cpu.phase === 'fetch' ? 'bg-accent-soft text-on-accent-soft' : n === cpu.pc ? 'bg-raised' : '')}>{n}: {line}</code>)}
                <code className={cx('rounded-control px-2 py-1 transition-colors duration-(--motion-calm)', cpu.out !== null && 'bg-accent-soft text-on-accent-soft')}>result: {cpu.out ?? 'empty'}</code>
              </div>
              <div className="grid grid-cols-3 content-start gap-2">
                <Register name="PC" hot={cpu.phase === 'fetch'}>{cpu.pc}</Register>
                <Register name="IR" hot={cpu.phase === 'fetch' || cpu.phase === 'decode'}>{cpu.ir || 'empty'}</Register>
                <Register name="ACC" hot={cpu.phase === 'execute' && operation !== 'STORE'}>{cpu.acc}</Register>
              </div>
            </div>
          </div>
        );
      }} />
  );
}

/** One bus: what is on it now, and which way it goes. The chip travels the way the signal does. */
function Bus({ name, value, to, both, still, run }: { name: string; value: string | null; to: 'cpu' | 'memory'; both?: boolean; still: boolean; run: string }) {
  const out = to === 'memory';
  const chip = <span className="rounded-full bg-accent px-3 py-1 font-mono text-small font-semibold whitespace-nowrap text-on-accent">{value}</span>;
  return (
    <div className="grid gap-1" dir="ltr">
      <span className="flex items-center justify-between text-micro text-muted"><span>{name}</span><span aria-hidden className="flex">{both ? <ArrowLeft size={12} className={cx(value !== null && !out && 'text-ink')} /> : null}<ArrowRight size={12} className={cx(value !== null && out && 'text-ink')} /></span></span>
      <div className={cx('relative flex h-9 items-center overflow-hidden rounded-full border-2 px-1 transition-colors duration-(--motion-base)', value === null ? 'border-line bg-sunken' : 'border-accent bg-accent-soft', out ? 'justify-end' : 'justify-start')}>
        {value === null ? null : still ? chip : <m.span key={run} initial={{ x: out ? '-260%' : '260%' }} animate={{ x: 0 }} transition={{ duration: MOTION.teach.trace / 1000, ease: [...MOTION.ease.move] }}>{chip}</m.span>}
      </div>
    </div>
  );
}

const useProblem = () => {
  const say = useSay();
  return (p: Problem) => say(`السطر ${p.line}: `, `Line ${p.line}: `) + {
    word: say(`${term(p.word)} مش تعليمة نعرفها.`, `${p.word} is not an instruction we know.`), value: say('محتاج رقم خلية زي 20، أو قيمة زي #5.', 'It needs a cell like 20, or a value like #5.'),
    range: say(`مفيش خلية رقمها ${term(p.word)}. الذاكرة من 0 لـ 31.`, `There is no cell ${p.word}. Memory runs from 0 to 31.`), extra: say(`${term(p.word)} زيادة.`, `${p.word} does not belong here.`), length: say('١٦ تعليمة بالكتير.', 'Sixteen instructions at most.'),
  }[p.kind];
};

/** A processor to program. The learner writes a few instructions and watches each one use the registers, the ALU and the three buses. */
export function CpuLab() {
  const say = useSay();
  const explain = useProblem();
  const [which, setWhich] = useState<keyof typeof SAMPLES>('sum');
  const [draft, setDraft] = useState<string>(SAMPLES.sum.source);
  const [cells, setCells] = useState<Record<number, number>>({ ...SAMPLES.sum.data });
  const [source, setSource] = useState<string>(SAMPLES.sum.source);
  const [step, setStep] = useState(0);
  const { program, problem } = useMemo(() => readProgram(source), [source]);
  const run = useMemo(() => runCpu(program, cells), [program, cells]);
  const written = readProgram(draft);
  const load = (id: keyof typeof SAMPLES) => { setWhich(id); setDraft(SAMPLES[id].source); setSource(SAMPLES[id].source); setCells({ ...SAMPLES[id].data }); setStep(0); };
  const last = Math.min(step, run.length - 1);
  const { live, lost, toggle } = useShape();
  const data = [...new Set([...Object.keys(cells).map(Number), ...run.flatMap((x) => Object.keys(x.memory).map(Number))])].sort((a, b) => a - b);
  const names: Record<Phase, [string, string]> = {
    start: ['البداية', 'Start'], ask: ['الجلب: العنوان', 'Fetch: address'], fetch: ['الجلب: التعليمة', 'Fetch: instruction'], decode: ['فك الشفرة', 'Decode'], reach: ['عنوان القيمة', 'Operand address'], read: ['قراءة القيمة', 'Operand read'], compute: ['التنفيذ', 'Execute'], write: ['الكتابة', 'Write'], jump: ['قفز', 'Jump'], stay: ['من غير قفز', 'No jump'], out: ['خرج', 'Output'], halt: ['النهاية', 'End'], endless: ['مش بيخلص', 'Never ends'],
  };
  const caption = (i: number): string => {
    const x = run[i]!;
    const op = x.ir.split(' ')[0];
    return ({
      start: say('البرنامج في الذاكرة من الخلية 0، والعدّاد PC واقف عليها.', 'The program is in memory from cell 0, and the PC points there.'),
      ask: say(`وحدة التحكم حطت ${term(x.mar ?? 0)} على ناقل العناوين، وطلبت قراءة على ناقل التحكم.`, `The control unit puts ${x.mar} on the address bus and asks to read on the control bus.`),
      fetch: say(`الذاكرة ردّت بـ ${term(x.ir)} على ناقل البيانات. دخلت الـ IR، والعدّاد بقى ${x.pc}.`, `Memory answers with ${x.ir} on the data bus. It goes into the IR, and the counter becomes ${x.pc}.`),
      decode: say(`وحدة التحكم CU فكّت شفرة ${term(x.ir)} وعرفت هتشغّل إيه.`, `The control unit decodes ${x.ir} and knows what to switch on.`),
      reach: say(`القيمة في الخلية ${term(x.mar ?? 0)}، فالعنوان خرج على الناقل مع طلب قراءة.`, `The operand is in cell ${x.mar}, so its address goes out with a request to read.`),
      read: say(`القيمة ${term(x.mdr)} رجعت على ناقل البيانات للمسجل MDR.`, `The value ${x.mdr} comes back over the data bus into the MDR.`),
      compute: op === 'LOAD' ? say(`المركم ACC بقى فيه ${term(x.acc)}.`, `The accumulator now holds ${x.acc}.`) : say(`وحدة الحساب ALU ${op === 'ADD' ? 'جمعت' : 'طرحت'}، والناتج ${term(x.acc)} دخل المركم${x.zero ? '، وعلم الصفر اتفتح' : ''}.`, `The ALU ${op === 'ADD' ? 'adds' : 'subtracts'}, and ${x.acc} goes into the accumulator${x.zero ? '. The zero flag is set' : ''}.`),
      write: say(`العنوان ${term(x.mar ?? 0)} والقيمة ${term(x.mdr)} خرجوا مع بعض، وناقل التحكم بيقول كتابة.`, `Address ${x.mar} and value ${x.mdr} go out together, and the control bus says write.`),
      jump: say(`العدّاد اتغيّر لـ ${term(x.pc)}، فالتعليمة اللي جاية من هناك.`, `The counter is set to ${x.pc}, so the next instruction comes from there.`),
      stay: say('آخر ناتج مش صفر، فمفيش قفز.', 'The last result was not zero, so there is no jump.'),
      out: say(`القيمة ${term(x.acc)} خرجت للشاشة.`, `The value ${x.acc} goes to the screen.`),
      halt: say(x.out.length ? `البرنامج خلص. الخرج: ${term(x.out.join(', '))}.` : 'البرنامج خلص.', x.out.length ? `The program is done. Output: ${x.out.join(', ')}.` : 'The program is done.'),
      endless: say('وقّفناه: البرنامج ده بيلف من غير نهاية. محتاج شرط يخرّجه.', 'Stopped: this program goes round for ever. It needs a condition that lets it out.'),
    } satisfies Record<Phase, string>)[x.phase];
  };
  const guess = (i: number): Guess | null => {
    const x = run[i]!;
    const next = run[i + 1];
    if (x.phase !== 'decode' || !next) return null;
    const options: [Phase[], string][] = [[['reach', 'write'], say('هيروح للذاكرة', 'It goes to memory')], [['compute', 'out'], say('هيكمّل جوه المعالج', 'It goes on inside the processor')], [['jump'], say('هيقفز لتعليمة تانية', 'It jumps to another instruction')], [['stay', 'halt'], say('مش هيحصل حاجة', 'Nothing happens')]];
    return { ask: say(`بعد فك شفرة ${term(x.ir)}، إيه اللي هيحصل؟`, `After decoding ${x.ir}, what happens?`), options: options.map(([, text]) => text), right: options.findIndex(([on]) => on.includes(next.phase)) };
  };
  const Picture = ({ now, still, i }: { now: Moment; still: boolean; i: number }) => (
    <div className="grid items-stretch gap-3 @2xl:grid-cols-[1.25fr_1fr_1fr]" dir="ltr">
      <div className={cx('grid content-start gap-2 rounded-tile border-2 p-3 transition-colors duration-(--motion-calm)', now.phase === 'decode' || now.phase === 'compute' ? 'border-accent' : 'border-line-strong')}>
        <span className="text-micro text-muted">CPU</span>
        <div className="grid grid-cols-2 gap-2">
          <div className={cx(box, 'min-h-12 text-small', now.phase === 'decode' || now.phase === 'jump' || now.phase === 'stay' ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-line-strong')}>Control Unit</div>
          <div className={cx(box, 'min-h-12 text-small', now.phase === 'compute' ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-line-strong')}>ALU</div>
          <Register name="PC" hot={now.phase === 'fetch' || now.phase === 'jump'}>{now.pc}</Register>
          <Register name="IR" hot={now.phase === 'fetch' || now.phase === 'decode'}>{now.ir || '—'}</Register>
          <Register name="MAR" hot={now.bus.address !== null}>{now.mar ?? '—'}</Register>
          <Register name="MDR" hot={now.bus.data !== null}>{now.mdr || '—'}</Register>
          <Register name="ACC" hot={now.phase === 'compute' || now.phase === 'write' || now.phase === 'out'}>{now.acc}</Register>
          <Register name="Zero flag" hot={now.phase === 'compute' && now.zero}>{now.zero ? 1 : 0}</Register>
        </div>
      </div>
      <div className="grid content-center gap-3">
        <Bus name="Address bus" value={now.bus.address === null ? null : String(now.bus.address)} to="memory" still={still} run={`a${i}`} />
        <Bus name="Data bus" value={now.bus.data} to={now.bus.to} both still={still} run={`d${i}`} />
        <Bus name="Control bus" value={now.bus.control} to="memory" still={still} run={`c${i}`} />
        <Register name="Output">{now.out.join(' ') || '—'}</Register>
      </div>
      <div className="well grid content-start gap-1 p-3 text-small"><span className="text-micro text-muted">Memory</span>
        {program.map((line, n) => <code key={n} className={cx('flex justify-between gap-2 rounded-[0.5rem] px-2 py-0.5 transition-colors duration-(--motion-calm)', now.cell === n ? 'bg-accent text-on-accent' : n === now.pc && 'bg-raised')}><span className={cx(now.cell !== n && 'text-muted')}>{n}</span>{line.text}</code>)}
        {data.map((c) => <code key={c} className={cx('flex justify-between gap-2 rounded-[0.5rem] px-2 py-0.5 transition-colors duration-(--motion-calm)', now.cell === c && 'bg-accent text-on-accent')}><span className={cx(now.cell !== c && 'text-muted')}>{c}</span>{now.memory[c] ?? '—'}</code>)}
      </div>
    </div>
  );
  return (
    <Player work id="cpu-lab" title={say('معالج تبرمجه بنفسك', 'A processor to program')} step={last} total={run.length} onStep={setStep} caption={caption} guess={guess} mark={(i) => say(...names[run[i]!.phase])}
      why={(i) => ({ ask: say('ناقل العناوين في اتجاه واحد: من المعالج للذاكرة. المسجل MAR هو اللي بيشيل العنوان.', 'The address bus runs one way, from the processor to memory. The MAR holds the address.'), fetch: say('العدّاد بيزيد وقت الجلب، قبل ما المعالج يعرف التعليمة أصلًا.', 'The counter goes up during the fetch, before the processor even knows the instruction.'), read: say('ناقل البيانات في الاتجاهين، والمسجل MDR هو البوابة بينه وبين المعالج.', 'The data bus runs both ways, and the MDR is the gate between it and the processor.'), write: say('في الكتابة المعالج بيبعت العنوان والبيانات، وناقل التحكم بيفرّق بين القراءة والكتابة.', 'For a write the processor sends both address and data. The control bus tells a read from a write.'), decode: say('وحدة التحكم ما بتحسبش. بتقرر مين يشتغل: الذاكرة ولا ALU ولا العدّاد.', 'The control unit does not calculate. It decides who works: memory, the ALU or the counter.') } as Partial<Record<Phase, string>>)[run[i]!.phase] ?? null}
      view={(i, still) => (
        <div className="@container grid gap-3">
          {live && !still ? <Suspense fallback={<div className={SCENE} />}><ProcessorScene label={say('المعالج من غير غطا، والوحدة الشغّالة منوّرة', 'The processor without its lid, with the unit at work lit')} apart={0.25} lid={false} marks={Object.fromEntries(WORKS[run[i]!.phase].map((b) => [b, 'accent']))} names={Object.fromEntries(WORKS[run[i]!.phase].map((b) => [b, { control: 'CU', alu: 'ALU', registers: say('المسجلات', 'Registers'), bus: 'Bus' }[b]]))} onLost={lost} className="h-64 w-full rounded-control bg-sunken sm:h-80" /></Suspense> : null}
          {Picture({ now: run[i]!, still, i })}
        </div>
      )}
      extra={(
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!written.problem) { setSource(draft); setStep(0); } }}>
          {toggle}
          <SelectField label={say('برنامج جاهز', 'A ready program')} value={which} onChange={(e) => load(e.target.value as keyof typeof SAMPLES)}><option value="sum">{say('جمع رقمين', 'Add two numbers')}</option><option value="countdown">{say('عدّ تنازلي بحلقة', 'Count down with a loop')}</option><option value="difference">{say('هل الرقمين متساويين؟', 'Are two numbers equal?')}</option></SelectField>
          <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr]">
            <TextArea label={say('البرنامج', 'The program')} hint={say('التعليمات: LOAD STORE ADD SUB JMP JZ OUT HALT', 'Instructions: LOAD STORE ADD SUB JMP JZ OUT HALT')} dir="ltr" rows={8} spellCheck={false} className="font-mono text-small" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className="grid content-start gap-2">{Object.keys(cells).map((c) => <TextField key={c} label={say(`الخلية ${c}`, `Cell ${c}`)} dir="ltr" type="number" value={String(cells[Number(c)])} onChange={(e) => { setCells({ ...cells, [c]: Math.trunc(Number(e.target.value) || 0) }); setStep(0); }} />)}</div>
          </div>
          {written.problem ?? problem ? <Notice tone="warning" live>{explain((written.problem ?? problem)!)}</Notice> : null}
          <Button type="submit" look="quiet" className="w-fit" disabled={Boolean(written.problem) || draft === source}>{say('شغّل البرنامج ده', 'Run this program')}</Button>
        </form>
      )} />
  );
}
