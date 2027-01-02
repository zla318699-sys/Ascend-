import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '@/i18n';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { box, term, useSay } from './parts';
import { bitOf, CASES, counts, flip, lit, PINS, pinsAt, pinsOf, readings, reason, STEPS, written, type Form, type Pin } from './port-b-rules';

const INK = 'transition-colors duration-(--motion-calm)';
/** What hangs on one pin: 330 ohm, an LED, ground. The arrow goes out of the chip above it, or into it. Only a lit LED is filled and has rays. */
function Wire({ pin }: { pin: Pin }) {
  const ink = pin.lit ? 'var(--accent)' : 'var(--text-muted)';
  return (
    <svg viewBox="0 0 40 92" aria-hidden className="block w-full max-w-12" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path className={INK} d={`M20 1V22${pin.way === 'out' ? 'M14 9L20 16L26 9' : 'M14 11L20 4L26 11'}M20 22l6 3l-12 4l12 4l-12 4l12 4l-6 3V54M20 72V82M11 82H29M15 86H25M18 90H22`} />
      <path className={INK} d="M10 54H30L20 70Z" fill={pin.lit ? ink : 'none'} /><path className={INK} d="M10 71H30" />
      {pin.lit ? <path className="appear" d="M6 55L3 52.5M5 63H2.5M34 55L37 52.5M35 63H37.5" /> : null}
    </svg>
  );
}

/** One register as eight squares to press, B7 on the left. The two halves stand apart, because each is one digit in hex. */
function Byte({ name, hint, byte, onFlip, label }: { name: string; hint: string | null; byte: number; onFlip: (pin: number) => void; label: (pin: number) => string }) {
  const half = (pins: readonly number[]) => (
    <div className="grid flex-1 grid-cols-[repeat(4,minmax(1.625rem,1fr))] gap-1">{pins.map((pin) => { const on = bitOf(byte, pin) === 1; return (
      <label key={pin} className="relative block cursor-pointer">
        <input type="checkbox" checked={on} onChange={() => onFlip(pin)} aria-label={label(pin)} className="peer absolute inset-0 size-full cursor-pointer opacity-0" />
        <span className={cx(box, 'tap min-w-0 content-center peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus', on ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line-strong bg-raised')}><span className={cx('text-micro', !on && 'text-muted')}>B{pin}</span><code className="leading-none font-semibold">{on ? 1 : 0}</code></span>
      </label>
    ); })}</div>
  );
  return (
    <fieldset className="grid min-w-0 grid-cols-1">
      <legend className="mb-1 text-small"><code className="font-semibold">{name}</code>{hint ? <span className="text-muted"> {hint}</span> : null}</legend>
      <div dir="ltr" className="well overflow-x-auto p-1.5"><div className="flex max-w-md gap-2.5">{half(PINS.slice(0, 4))}{half(PINS.slice(4))}</div></div>
    </fieldset>
  );
}

/** Eight LEDs on port B and the two lines that light them. The learner sets the bits of both numbers, and sees direction first and voltage after it. */
export function PortB() {
  const say = useSay();
  const { number } = useI18n();
  const [{ tris, port }, setBytes] = useState<{ tris: number; port: number }>(CASES[0]!);
  const [form, setForm] = useState<Form>('bin');
  const [last, setLast] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  // A square that is pressed shows at once what it does, as on a board. Whoever guesses is taken back to the start by the player.
  const change = (next: { tris: number; port: number }, pin: number | null) => { setBytes(next); setLast(pin); setStep(pin === null ? 0 : STEPS - 1); };
  const lines = [`TRISB = ${written(tris, form)};`, `PORTB = ${written(port, form)};`];
  const [T, P] = [term('TRISB'), term('PORTB')];
  const pin = (n: number) => term(`B${n}`);
  const names = (pins: number[]) => say(pins.map(pin).join(' و'), pins.map(pin).join(', ').replace(/, (?=[^,]*$)/, ' and '));
  const inputs = pinsOf(tris);
  const on = pinsOf(lit(tris, port));
  const blocked = pinsOf(tris & port);
  const caption = (i: number) => {
    if (i === 0) return say(`لسه مفيش سطر اتنفّذ. الأطراف الـ ${number(8)} كلها دخل، فمفيش ليد منوّر.`, 'No line has run yet. All 8 pins are inputs, so no LED is lit.');
    if (i === 1) {
      const ways = inputs.length === 0 ? say(`كل الأطراف بقت خرج، لأن ${T} كله 0.`, 'Every pin is now an output, because TRISB is all 0.') : inputs.length === 8 ? say(`كل الأطراف فضلت دخل، لأن ${T} كله 1.`, 'Every pin stays an input, because TRISB is all 1.')
        : inputs.length === 1 ? say(`${names(inputs)} فضل دخل عشان فيه 1 في ${T}، والباقي بقى خرج.`, `${names(inputs)} stays an input because it has a 1 in TRISB. The others are now outputs.`) : say(`${names(inputs)} فضلوا دخل عشان فيهم 1 في ${T}، والباقي بقى خرج.`, `${names(inputs)} stay inputs because they have a 1 in TRISB. The rest are now outputs.`);
      return `${ways} ${say(`لسه ما كتبناش في ${P}، فمفيش ليد منوّر.`, 'Nothing is written to PORTB yet, so no LED is lit.')}`;
    }
    const lights = on.length === 0 ? say('مفيش ليد منوّر، لأن مفيش طرف خرج عليه 1.', 'No LED is lit, because no output has a 1 on it.') : on.length === 8 ? say('كل الليدات منوّرة، لأن كل الأطراف خرج وعليها 1.', 'Every LED is lit, because every pin is an output with a 1 on it.') : on.length === 1 ? say(`${names(on)} بس منوّر، لأنه خرج وعليه 1.`, `Only ${names(on)} is lit, because it is an output with a 1 on it.`) : say(`${names(on)} منوّرين، لأنهم خرج وعليهم 1.`, `${names(on)} are lit, because they are outputs with a 1 on them.`);
    const off = blocked.length === 0 ? '' : blocked.length === 1 ? say(` ${names(blocked)} فيه 1 في ${P}، بس هو دخل، فالليد بتاعه مطفي.`, ` ${names(blocked)} has a 1 in PORTB, but it is an input, so its LED is off.`) : say(` ${names(blocked)} فيهم 1 في ${P}، بس هما دخل، فالليدات بتاعتهم مطفية.`, ` ${names(blocked)} have a 1 in PORTB, but they are inputs, so their LEDs are off.`);
    return lights + off;
  };
  const guess = (i: number): Guess | null => {
    if (i === 0) { const many = counts(tris); return { ask: say(`بعد ${term(lines[0]!)} كام طرف هيبقى خرج؟`, `After ${lines[0]} how many pins are outputs?`), options: many.map((n) => number(n)), right: many.indexOf(8 - inputs.length) }; }
    if (i !== 1) return null;
    const all = readings(tris, port);
    const named = (byte: number) => { const pins = pinsOf(byte); return pins.length === 0 ? say('ولا واحد', 'None') : pins.length === 8 ? say('كلهم', 'All of them') : pins.length === 1 ? say(`${names(pins)} لوحده`, `${names(pins)} alone`) : names(pins); };
    const two = tris === 0 && port === 0x44;
    return { ask: say(`بعد ${term(lines[1]!)} ${two ? 'أنهي ليدين هينوّروا؟' : 'أنهي ليدات هتنوّر؟'}`, `After ${lines[1]} which ${two ? 'two ' : ''}LEDs light?`), options: all.map(named), right: all.indexOf(lit(tris, port)) };
  };
  const why = [
    say(`أول ما الشريحة تشتغل، ${T} بيبقى كله 1، يعني كل الأطراف دخل. الطرف الدخل بيستقبل بس، فمش هو اللي هيدّي الليد فولت.`, 'When the chip starts, TRISB is all 1, so every pin is an input. An input only listens, so it gives an LED no voltage.'),
    say(`في ${term('TRIS')}: 0 يعني خرج، و1 يعني دخل. ${term('TRIS')} بيحدد الاتجاه بس، والفولت بييجي من ${term('PORT')}. في المعمل ده ${P} بيبدأ كله 0.`, 'In TRIS, 0 is an output and 1 an input. TRIS sets the direction only, and the voltage comes from PORT. In this lab PORTB begins as all 0.'),
    say(`في ${term('PORT')}: 1 يعني ${number(5)} فولت على الطرف، و0 يعني صفر فولت. الليد هنا بين الطرف والأرضي، فبينوّر لما الطرف يكون خرج وعليه 1.`, 'In PORT, 1 is 5 volt on the pin and 0 is 0 volt. The LED stands between the pin and ground, so it lights when the pin is an output with a 1 on it.'),
  ];
  const ends = (n: number) => `${say('بعد السطرين:', 'After both lines:')} ${{
    lit: say(`${pin(n)} خرج وعليه 1، فالليد منوّر.`, `B${n} is an output with a 1 on it, so its LED is lit.`), low: say(`${pin(n)} خرج وعليه 0، فالليد مطفي.`, `B${n} is an output with a 0 on it, so its LED is off.`),
    input: say(`${pin(n)} دخل، فالليد مطفي.`, `B${n} is an input, so its LED is off.`), blocked: say(`${pin(n)} دخل، فالليد مطفي حتى لو ${P} فيه 1.`, `B${n} is an input, so its LED is off even with a 1 in PORTB.`),
  }[reason(tris, port, n)]}`;
  const chosen = CASES.findIndex((c) => c.tris === tris && c.port === port);
  const pick = (c: (typeof CASES)[number]) => { change(c, null); setForm(c.form); };
  return (
    <Player work id="port-b" title={say('لوحة الـ 8 ليدات', 'A board of 8 LEDs')} step={step} total={STEPS} onStep={setStep} caption={caption} guess={guess} why={(i) => why[i]} mark={(i) => [say('قبل البداية', 'Before'), 'TRISB', 'PORTB'][i]!}
      view={(i) => (
        <div className="grid grid-cols-1 gap-3">
          <div dir="ltr" className="overflow-x-auto">
            <ul aria-label={say('أطراف المنفذ B، من B7 لـ B0', 'The pins of port B, from B7 to B0')} className="grid grid-cols-[repeat(8,minmax(1.875rem,1fr))]">{pinsAt(tris, port, i).map((p, n) => (
              <li key={p.pin} className="relative grid grid-cols-1 content-start justify-items-center gap-1 text-center text-micro">
                <strong className={cx('w-full bg-primary py-1 text-on-primary', n === 0 && 'rounded-s-[0.6rem]', n === 7 && 'rounded-e-[0.6rem]')}>B{p.pin}</strong>
                <span className={cx('rounded-[0.4rem] px-1', INK, p.volt ? 'bg-accent-soft font-semibold text-on-accent-soft' : 'text-muted')}>{p.way === 'in' ? say('دخل', 'In') : `${p.volt}V`}</span>
                <Wire pin={p} /><span className="sr-only">{p.lit ? say('الليد منوّر', 'LED lit') : say('الليد مطفي', 'LED off')}</span>
              </li>
            ))}</ul>
          </div>
          <p className="text-center text-micro text-muted">{say(`أطراف المنفذ ${term('B')}. قبل كل ليد مقاومة ${number(330)} أوم، وبعده الأرضي.`, 'The pins of port B. Each LED has 330 ohm before it and ground after it.')}</p>
          <ol dir="ltr" aria-label={say('البرنامج', 'The program')} className="well overflow-x-auto py-2 font-mono text-small">{lines.map((text, n) => (
            <li key={n} aria-current={n === i - 1 ? 'step' : undefined} className={cx('grid min-w-max grid-cols-[1.75rem_1fr] items-center py-1', INK, n === i - 1 ? 'bg-accent-soft text-on-accent-soft' : n >= i && 'text-muted')}><ChevronRight size={16} aria-hidden className={cx('mx-auto', n !== i - 1 && 'invisible')} /><code className="pe-3 whitespace-pre">{text}</code></li>
          ))}</ol>
        </div>
      )}
      extra={(asks) => {
        // The squares carry their names, so they would tell whoever guesses which LEDs the number means.
        const waits = asks && step < STEPS - 1;
        return (
          <div className="grid grid-cols-1 gap-4">
            <Byte name="TRISB" hint={waits ? null : say('0 يعني خرج، و1 يعني دخل', '0 is an output, 1 an input')} byte={tris} label={(n) => say(`B${n} في TRISB بـ 1`, `B${n} in TRISB is 1`)} onFlip={(n) => change({ tris: flip(tris, n), port }, n)} />
            {waits ? <p className="text-small text-muted">{say(`مربعات ${P} هتظهر بعد ما البرنامج يخلص، عشان ما تحرقش التوقّع.`, 'The squares of PORTB come back when the program has run, so they do not give the answer away.')}</p> : (
              <><Byte name="PORTB" hint={say(`1 يعني ${number(5)} فولت، و0 يعني صفر`, '1 is 5 volt, 0 is none')} byte={port} label={(n) => say(`B${n} في PORTB بـ 1`, `B${n} in PORTB is 1`)} onFlip={(n) => change({ tris, port: flip(port, n) }, n)} />
                <p role="status" className="text-small">{last === null ? say('دوس على أي مربع، يتقلب بين 0 و1.', 'Press any square to turn it between 0 and 1.') : ends(last)}</p></>
            )}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(14rem,100%),1fr))] items-start gap-4">
              <div className="grid grid-cols-1 gap-1"><Segmented label={say('شكل الرقم', 'How the number is written')} value={form} onChange={setForm} options={[{ value: 'bin', label: say('ثنائي', 'Binary') }, { value: 'hex', label: say('سداسي عشر', 'Hex') }, { value: 'dec', label: say('عشري', 'Decimal') }]} />
                <p className="text-small text-muted">{{ bin: say(`${term('0b')} قدام الرقم، والمربع اللي على اليمين هو ${pin(0)}.`, '0b stands before it, and the square on the right is B0.'), hex: say(`${term('0x')} قدام الرقم، وكل ${number(4)} مربعات رقم واحد.`, '0x stands before it, and every 4 squares are one digit.'), dec: say('الرقم العادي، من غير حاجة قدامه.', 'The everyday number, with nothing before it.') }[form]}</p></div>
              <SelectField label={say('رقم جاهز', 'A ready number')} value={chosen} onChange={(e) => pick(CASES[Number(e.target.value)]!)}>
                {chosen < 0 ? <option value={-1}>{say('رقم من عندك', 'Your own')}</option> : null}
                {CASES.map((c, n) => <option key={n} value={n}>{c.tris ? say(`${term(written(c.port, c.form))} و${T} فيه 1`, `${written(c.port, c.form)}, and a 1 in TRISB`) : term(written(c.port, c.form))}</option>)}
              </SelectField>
            </div>
          </div>
        );
      }} />
  );
}
