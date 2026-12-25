import * as m from 'motion/react-m';
import { Check, Cpu, Fan, HardDrive, MemoryStick, MonitorPlay, Plug, Power, Search, Server, Cable, type LucideIcon } from 'lucide-react';
import { Suspense, useState } from 'react';
import { SPRING } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { Player } from '../player';
import { boot, missing, PIECES, TROUBLES, type Boot, type Clue, type Piece } from './build';
import { useSay } from './parts';
import { ComputerScene, SCENE, useShape } from './shape';

const PIECE: Record<Piece, { icon: LucideIcon; ar: string; en: string; how: [string, string]; at: [number, number, number, number] }> = {
  cpu: { icon: Cpu, ar: 'المعالج CPU', en: 'Processor (CPU)', how: ['المثلث الدهبي على ركن المعالج بييجي على المثلث اللي في السوكت. من غير ضغط.', 'The gold triangle on its corner goes to the triangle on the socket. No force is needed.'], at: [118, 62, 46, 46] },
  cooler: { icon: Fan, ar: 'المبرّد', en: 'Cooler', how: ['نقطة معجون حراري في النص، وبعدين المبرّد، وكابل المروحة في CPU_FAN.', 'A dot of thermal paste in the middle, then the cooler, and its cable into CPU_FAN.'], at: [108, 52, 66, 66] },
  ram: { icon: MemoryStick, ar: 'الرامات RAM', en: 'Memory (RAM)', how: ['الفتحة اللي في الشريحة بتيجي في مكان واحد بس. اضغط لحد ما المشبك يقفل.', 'The notch fits one way only. Press until the clip closes.'], at: [192, 50, 26, 76] },
  board: { icon: Server, ar: 'اللوحة في العلبة', en: 'Board into the case', how: ['المسامير القايمة الأول، عشان البورد ما يلمسش الحديد.', 'The standoffs go in first, so the board never touches the metal.'], at: [84, 32, 160, 178] },
  psu: { icon: Plug, ar: 'مزوّد الطاقة PSU', en: 'Power supply (PSU)', how: ['المروحة ناحية فتحة التهوية. لسه من غير فيشة.', 'Its fan faces the vent. It is not plugged in yet.'], at: [30, 226, 104, 58] },
  storage: { icon: HardDrive, ar: 'وحدة التخزين', en: 'Storage drive', how: ['SSD في مكانها ومسمارين، أو NVMe في منفذ M.2 على البورد.', 'An SSD with two screws, or an NVMe in the M.2 slot on the board.'], at: [268, 226, 62, 58] },
  gpu: { icon: MonitorPlay, ar: 'كارت الشاشة GPU', en: 'Graphics card (GPU)', how: ['في أول منفذ PCIe x16، وبعدين الشاشة تتوصّل في الكارت مش في البورد.', 'Into the first PCIe x16 slot. The screen then plugs into the card, not the board.'], at: [92, 146, 140, 30] },
  cables: { icon: Cable, ar: 'الكابلات', en: 'Cables', how: ['24-pin للبورد، و8-pin للمعالج، وSATA للتخزين، وأسلاك زرار التشغيل.', '24-pin to the board, 8-pin to the processor, SATA to the drive, and the wires of the power button.'], at: [0, 0, 0, 0] },
};

/** A computer that the learner puts together, in any order that works. The button can be pressed at any time, and it answers the way a real one would. */
export function Assembly() {
  const say = useSay();
  const { comma, number } = useI18n();
  const [done, setDone] = useState<Piece[]>([]);
  const [step, setStep] = useState(0);
  const [refused, setRefused] = useState<Piece | null>(null);
  const [tried, setTried] = useState<Boot | null>(null);
  const { live, lost, toggle } = useShape();
  const at = Math.min(step, done.length);
  const word = (p: Piece) => say(PIECE[p].ar, PIECE[p].en);
  const place = (p: Piece) => { setTried(null); if (missing(done, p).length > 0) { setRefused(p); return; } setRefused(null); setDone([...done, p]); setStep(done.length + 1); };
  const answers: Record<Boot, [string, string]> = {
    dead: ['مفيش أي حاجة: لا نور ولا صوت. الكهربا مش واصلة للبورد.', 'Nothing at all: no light, no sound. No power reaches the board.'], spin: ['المراوح بتلف ومفيش حاجة تانية. مفيش معالج يشغّل البورد.', 'The fans turn and nothing else happens. There is no processor to start the board.'], beep: ['صفارات متكررة وشاشة سودا. البورد مش لاقي ذاكرة.', 'It beeps again and again, with a black screen. The board finds no memory.'],
    hot: ['اشتغل ثواني وفصل. المعالج سخن من غير مبرّد، وحمى نفسه.', 'It runs for seconds and stops. Without a cooler the processor got hot and protected itself.'], blank: ['الجهاز شغّال ومفيش صورة. محتاج كارت شاشة، أو معالج فيه كارت مدمج وتوصيل الشاشة بالبورد.', 'It runs, with no picture. It needs a graphics card, or a processor with one inside and the screen plugged into the board.'],
    nodisk: ['صورة على الشاشة ورسالة No bootable device. مفيش قرص عليه نظام.', 'A picture, and the message No bootable device. There is no drive with a system on it.'], good: ['صفارة واحدة قصيرة، وBIOS فتح، وشايف القرص. الجهاز جاهز لتنزيل Windows.', 'One short beep, the BIOS opens and sees the drive. The computer is ready for Windows.'],
  };
  const caption = (i: number) => (i === 0 ? say('العلبة فاضية. اختار أول قطعة تركّبها.', 'The case is empty. Choose the first part to put in.') : `${word(done[i - 1]!)}: ${say(...PIECE[done[i - 1]!].how)}`);
  return (
    <Player work id="assembly" title={say('ركّب كمبيوتر بنفسك', 'Put a computer together')} step={at} total={done.length + 1} onStep={setStep} caption={caption} mark={(i) => (i === 0 ? say('فاضية', 'Empty') : word(done[i - 1]!))}
      why={() => say('المعالج والرامات أسهل وهما بره العلبة. ومفيش قطعة تتركّب والفيشة في الكهربا: افصلها، والمس العلبة تفرّغ الكهربا الساكنة.', 'The processor and memory are easier outside the case. And nothing goes in while it is plugged in: unplug it and touch the case to lose any static.')}
      view={(i, still) => {
        const placed = new Set(done.slice(0, i));
        const last = i > 0 ? done[i - 1]! : null;
        const seen = say(`جوه العلبة: ${[...placed].map(word).join(comma) || 'فاضية'}`, `In the case: ${[...placed].map(word).join(', ') || 'nothing'}`);
        const picture = (
          <svg viewBox="0 0 360 300" role="img" aria-label={seen} className="mx-auto block w-full max-w-md" style={{ direction: 'ltr' }}>
            <rect x={14} y={14} width={332} height={280} rx={16} fill="var(--bg-sunken)" stroke="var(--border-strong)" strokeWidth={3} /><path d="M14 216H346" stroke="var(--border-strong)" strokeWidth={2} />
            {(['board', 'psu', 'storage', 'ram', 'cpu', 'cooler', 'gpu'] as const).map((p) => {
              const [x, y, w, h] = PIECE[p].at;
              const on = placed.has(p);
              const now = i > 0 && done[i - 1] === p;
              // The board shows under its parts even before it is in the case, as an outline.
              return (
                <g key={p}>
                  {on ? null : <rect x={x} y={y} width={w} height={h} rx={p === 'cooler' ? w / 2 : 7} fill="none" stroke="var(--border-strong)" strokeDasharray="4 5" strokeWidth={1.4} />}
                  {on ? <m.g key={`${p}-${still}`} initial={still || !now ? false : { y: -46, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING.object}><rect x={x} y={y} width={w} height={h} rx={p === 'cooler' ? w / 2 : 7} fill={p === 'board' ? 'var(--primary-soft)' : now ? 'var(--accent)' : p === 'cooler' ? 'var(--surface-raised)' : 'var(--primary)'} fillOpacity={p === 'cooler' ? 0.86 : 1} stroke={now ? 'var(--accent)' : 'var(--primary)'} strokeWidth={2} />
                    {p === 'cooler' ? <g fill="none" stroke="var(--primary)" strokeWidth={3} strokeLinecap="round">{[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M${x + w / 2} ${y + h / 2}q10 -7 2 -22`} transform={`rotate(${a} ${x + w / 2} ${y + h / 2})`} />)}</g> : null}
                    {p === 'ram' ? <path d={`M${x + 8} ${y + 8}v${h - 16}M${x + 18} ${y + 8}v${h - 16}`} stroke="var(--on-primary)" strokeOpacity={0.6} strokeWidth={2.5} /> : null}</m.g> : null}
                </g>
              );
            })}
            {placed.has('cables') ? <g fill="none" stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" className="appear"><path d="M120 240C150 226 236 236 238 190" /><path d="M96 226C80 180 90 90 116 60" /><path d="M268 254C230 262 180 262 134 258" /></g> : null}
          </svg>
        );
        return live && !still ? <Suspense fallback={picture}><ComputerScene label={seen} placed={[...placed]} marks={last ? { [last]: 'accent' } : {}} names={last ? { [last]: word(last) } : {}} running={tried === 'good' && i === done.length} onLost={lost} className={SCENE} /></Suspense> : picture;
      }}
      extra={(
        <div className="grid grid-cols-1 gap-3">
          {toggle}
          <ul aria-label={say('القطع', 'The parts')} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PIECES.map((p) => { const { icon: Icon } = PIECE[p]; const on = done.includes(p); return <li key={p}><button type="button" disabled={on} onClick={() => place(p)} className={cx('clay flex h-full w-full items-center gap-2 rounded-control px-3 py-2.5 text-start text-small disabled:opacity-55', refused === p && 'outline-2 outline-error')}><Icon size={20} aria-hidden className="shrink-0" /><span>{word(p)}</span>{on ? <Check size={16} aria-label={say('اتركّبت', 'In place')} className="ms-auto shrink-0 text-success-text" /> : null}</button></li>; })}
          </ul>
          {refused ? <Notice tone="warning" live>{say(`${PIECE[refused].ar} محتاجة قبلها: ${missing(done, refused).map(word).join(comma)}.`, `${PIECE[refused].en} needs this first: ${missing(done, refused).map(word).join(', ')}.`)}</Notice> : null}
          <div className="flex flex-wrap items-center gap-3"><Button icon={<Power size={18} aria-hidden />} onClick={() => { setRefused(null); setTried(boot(done)); }}>{say('شغّل الجهاز', 'Press the power button')}</Button><Button look="plain" disabled={done.length === 0} onClick={() => { setDone([]); setStep(0); setTried(null); setRefused(null); }}>{say('فكّه من الأول', 'Take it apart')}</Button><span className="text-small text-muted">{say(`${number(done.length)} من ${number(PIECES.length)}`, `${done.length} of ${PIECES.length}`)}</span></div>
          {tried ? <Notice tone={tried === 'good' ? 'success' : 'due'} live>{say(...answers[tried])}</Notice> : null}
        </div>
      )} />
  );
}

/** A computer with one fault. The learner looks where they like; each look costs something, and the cheap ones say more than one expects. */
export function FaultFinder() {
  const say = useSay();
  const { number } = useI18n();
  const [id, setId] = useState(TROUBLES[0]!.id);
  const [looked, setLooked] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [blamed, setBlamed] = useState<string | null>(null);
  const t = TROUBLES.find((x) => x.id === id)!;
  const at = Math.min(step, looked.length);
  const look = (n: number) => t.looks.find((l) => l.id === looked[n])!;
  const cost = looked.reduce((sum, l) => sum + t.looks.find((x) => x.id === l)!.cost, 0);
  const least = t.looks.find((l) => l.clue === 'found')!.cost + (t.looks.find((l) => l.clue === 'near')?.cost ?? 0);
  const right = blamed === t.cause;
  const open = (next: string) => { setId(next); setLooked([]); setStep(0); setBlamed(null); };
  const clue: Record<Clue, [string, string]> = { far: ['بيستبعد احتمال', 'Rules something out'], near: ['بيقرّبك', 'Points the way'], found: ['لقيتها', 'Found it'] };
  return (
    <Player work id="faults" title={say('الجهاز فيه إيه؟', 'What is wrong with it?')} step={at} total={looked.length + 1} onStep={setStep} mark={(i) => (i === 0 ? say('العَرَض', 'The sign') : say(look(i - 1).ar, look(i - 1).en))}
      caption={(i) => (i === 0 ? say(t.sign.ar, t.sign.en) : <><strong>{say(look(i - 1).ar, look(i - 1).en)}.</strong> {say(look(i - 1).finds.ar, look(i - 1).finds.en)}</>)}
      why={() => say('ابدأ باللي سهل وآمن ومجاني، وغيّر حاجة واحدة كل مرة. لو غيّرت حاجتين واشتغل، مش هتعرف مين فيهم كان السبب.', 'Start with what is easy, safe and free, and change one thing at a time. Change two and it works, and you will not know which one it was.')}
      view={(i) => (
        <ol className="grid gap-2">
          {t.looks.filter((l) => looked.slice(0, i).includes(l.id)).sort((a, b) => looked.indexOf(a.id) - looked.indexOf(b.id)).map((l, n) => <li key={l.id} className={cx('grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-control border-2 px-4 py-2.5 text-small', n === i - 1 ? 'appear border-accent' : 'border-line')}><span aria-hidden className={cx('leaf-bud size-4', l.clue === 'far' ? 'bg-line-strong' : l.clue === 'near' ? 'bg-accent' : 'bg-success')} /><span>{say(l.finds.ar, l.finds.en)}</span><span className="text-micro text-muted">{say(...clue[l.clue])}</span></li>)}
          {i === 0 ? <li className="well flex items-center gap-3 px-4 py-5"><Search size={26} aria-hidden className="shrink-0 text-icon-accent" /><p className="font-semibold">{say(t.sign.ar, t.sign.en)}</p></li> : null}
        </ol>
      )}
      extra={(
        <div className="grid gap-4">
          <SelectField label={say('الحالة', 'The case')} value={id} onChange={(e) => open(e.target.value)}>{TROUBLES.map((x, n) => <option key={x.id} value={x.id}>{`${number(n + 1)}. ${say(x.sign.ar, x.sign.en)}`}</option>)}</SelectField>
          <fieldset className="grid gap-2"><legend className="mb-1.5 text-small font-semibold">{say('هتبص على إيه؟', 'Where will you look?')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">{t.looks.map((l) => <button key={l.id} type="button" disabled={looked.includes(l.id) || right} onClick={() => { setLooked([...looked, l.id]); setStep(looked.length + 1); }} className="clay flex items-center justify-between gap-3 rounded-control px-4 py-2.5 text-start text-small disabled:opacity-55"><span>{say(l.ar, l.en)}</span><span aria-label={say(`مجهود ${number(l.cost)} من ٣`, `Effort ${l.cost} of 3`)} className="flex shrink-0 gap-0.5">{[1, 2, 3].map((k) => <span key={k} aria-hidden className={cx('h-3 w-1.5 rounded-full', k <= l.cost ? 'bg-accent' : 'bg-line-strong')} />)}</span></button>)}</div>
          </fieldset>
          <fieldset className="grid gap-2"><legend className="mb-1.5 text-small font-semibold">{say('السبب إيه؟', 'What is the cause?')}</legend>
            <div className="flex flex-wrap gap-2">{t.causes.map((c) => <button key={c.id} type="button" aria-pressed={blamed === c.id} disabled={looked.length === 0 || right} onClick={() => setBlamed(c.id)} className={cx('clay tap rounded-full px-4 text-small disabled:opacity-60', blamed === c.id && (right ? 'answer-chosen bg-success-soft text-success-text' : 'bg-error-soft text-error-text'))}>{say(c.ar, c.en)}</button>)}</div>
            {looked.length === 0 ? <p className="text-small text-muted">{say('ابص على حاجة واحدة على الأقل قبل ما تحكم.', 'Look at one thing at least before you decide.')}</p> : null}
          </fieldset>
          {blamed ? <Notice tone={right ? 'success' : 'due'} live>{right ? `${say(t.lesson.ar, t.lesson.en)} ${say(`مجهودك ${number(cost)}، وأقل طريق كان ${number(least)}.`, `Your effort was ${cost}. The shortest way was ${least}.`)}` : say('مش دي. ارجع للي لقيته: إيه اللي بيستبعدها؟', 'Not that one. Go back to what you found: what rules it out?')}</Notice> : null}
        </div>
      )} />
  );
}
