import { useState } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { CASES, CELLS, equals, flipped, FUNCTIONS, isTest, LARGEST, OPENING, raise, round, shown, taken, textOf, valueOf, walk, type Beat, type Call, type Fn, type Formula, type Test } from './formula-table-rules';
import { box, Lamp, Register, term, useSay } from './parts';

/** In a sentence a long formula may take a new line after a sign, and never in the middle of a name. */
const code = (text: string) => term(text.replace(/[(:;/=]/g, '$&\u200b'));
const PIECE = 'rounded-[0.5rem] px-1 py-0.5 whitespace-nowrap transition-colors duration-(--motion-calm)';
const PICKER = 'field min-h-11 rounded-control px-1.5 text-ink';
/** What the learner most likely takes a function for. */
const MISTAKEN: Record<Fn, Fn> = { SUM: 'COUNT', AVERAGE: 'SUM', MAX: 'MIN', MIN: 'MAX', COUNT: 'SUM' };

/** The formula in four pieces. The function and the cells are chosen, and the sign turns over at a press. */
function CallPieces({ call, kind, onChange }: { call: Call; kind: Beat['kind']; onChange: (f: Formula) => void }) {
  const say = useSay();
  const colon = call.sign === ':';
  const cell = (end: 'from' | 'to', label: string) => (
    <select aria-label={label} value={call[end]} onChange={(e) => onChange({ ...call, [end]: Number(e.target.value) })} className={PICKER}>
      {CELLS.map((name, n) => <option key={name} value={n} disabled={n === call[end === 'from' ? 'to' : 'from']}>{name}</option>)}
    </select>
  );
  return (
    <>
      <span className={cx(PIECE, kind === 'work' && 'bg-accent-soft text-on-accent-soft')}>= <select aria-label={say('الدالة', 'The function')} value={call.fn} onChange={(e) => onChange({ ...call, fn: e.target.value as Fn })} className={PICKER}>{FUNCTIONS.map((f) => <option key={f}>{f}</option>)}</select> (</span>
      <span className={cx(PIECE, 'inline-flex items-center gap-1', kind === 'cells' && 'bg-accent-soft text-on-accent-soft')}>
        {cell('from', say('الخلية الأولى', 'The first cell'))}
        <button type="button" onClick={() => onChange(flipped(call))} className="clay tap rounded-control text-lead font-semibold text-ink" aria-label={colon ? say('العلامة نقطتين. اقلبها فاصلة منقوطة', 'The sign is a colon. Turn it into a semicolon') : say('العلامة فاصلة منقوطة. اقلبها نقطتين', 'The sign is a semicolon. Turn it into a colon')}>{call.sign}</button>
        {cell('to', say('الخلية التانية', 'The second cell'))}<span>)</span>
      </span>
    </>
  );
}

/** The one formula with IF. What is being worked out now stands out in it. */
function TestPieces({ test, at, value, onChange }: { test: Test; at: number; value: number | null; onChange: (f: Formula) => void }) {
  const say = useSay();
  const piece = (text: string, hot: boolean) => <span className={cx(PIECE, hot && 'bg-accent-soft font-semibold text-on-accent-soft')}>{text}</span>;
  return (
    <>
      {piece('=IF(', false)}{piece('SUM(A2:F2)', at === 1 || at === 3)}{piece('/', at === 3)}{piece('MIN(A2:C2)', at === 2 || at === 3)}
      <span className={cx(PIECE, at === 3 && 'bg-accent-soft text-on-accent-soft')}>= <select aria-label={say('الرقم اللي بعد علامة المساواة', 'The number after the equals sign')} value={test.target} onChange={(e) => onChange({ target: Number(e.target.value) })} className={PICKER}>{Array.from({ length: LARGEST }, (_, n) => <option key={n}>{n + 1}</option>)}</select></span>
      {piece(';', false)}{piece('1', at === 4 && value === 1)}{piece(';', false)}{piece('0', at === 4 && value === 0)}{piece(')', false)}
    </>
  );
}

/** One row of numbers and one formula over it, from what is written to what comes out. */
export function FormulaTable() {
  const say = useSay();
  const { comma, number } = useI18n();
  const [cells, setCells] = useState(OPENING);
  const [formula, setFormula] = useState<Formula>(CASES[0]!);
  const [step, setStep] = useState(0);
  const beats = walk(formula, cells);
  const last = beats.length - 1;
  const result = beats[last]!.value;
  const change = (f: Formula) => { setFormula(f); setStep(0); };
  const open = (f: Formula) => { setCells(OPENING); change(f); };
  const ready = cells.every((v, i) => v === OPENING[i]) ? CASES.findIndex((c) => textOf(c) === textOf(formula)) : -1;

  const said = (value: number | null) => (value === null ? term(shown(null)) : `${round(value) === value ? '' : say('حوالي ', 'about ')}${number(round(value))}`);
  const numbers = (n: number) => (n === 2 ? say('خليتين', '2 cells') : say(`${number(n)} خلايا`, `${number(n)} cells`));
  const listed = term(cells.join(' , '));
  const colon = !isTest(formula) && formula.sign === ':';
  const turn = colon ? say('لو قلبت النقطتين فاصلة منقوطة', 'If you turn the colon into a semicolon') : say('لو قلبت الفاصلة المنقوطة نقطتين', 'If you turn the semicolon into a colon');

  const callCaption = (c: Call, i: number) => {
    const [from, to] = [CELLS[c.from]!, CELLS[c.to]!];
    const { value, pick, line } = beats[i]!;
    if (i === 0) {
      const does = { SUM: say('بتجمع الأرقام', 'adds the numbers up'), AVERAGE: say('بتحسب المتوسط', 'works out the mean'), MAX: say('بتجيب أكبر رقم', 'finds the largest number'), MIN: say('بتجيب أصغر رقم', 'finds the smallest number'), COUNT: say('بتعدّ القيم', 'counts the values') }[c.fn];
      return say(`مكتوب في ${term('G2')}: ${code(textOf(c))}، و${term(c.fn)} ${does}. الأرقام من ${term('A2')} لحد ${term('F2')} هي ${listed}.`, `G2 holds ${code(textOf(c))}, and ${c.fn} ${does}. From A2 to F2 the numbers are ${listed}.`);
    }
    if (i === 1) return colon ? say(`النقطتين يعني من ${term(from)} لحد ${term(to)}، وكل اللي بينهم. يبقى ${numbers(taken(c).length)}.`, `A colon means from ${from} to ${to}, and all between them. That is ${numbers(taken(c).length)}.`)
      : say(`الفاصلة المنقوطة يعني ${term(from)} و${term(to)} بس. يبقى ${numbers(2)}.`, `A semicolon means ${from} and ${to} alone. That is ${numbers(2)}.`);
    if (i === 2) {
      const [many, total] = [number(taken(c).length), number(valueOf({ ...c, fn: 'SUM' }, cells)!)];
      return {
        SUM: say(`نجمعهم: ${term(line!)}.`, `Add them up: ${line}.`),
        AVERAGE: say(`المجموع ${total}، ونقسمه على عدد الخلايا اللي دخلت، وهو ${many}. الناتج ${said(value)}.`, `The total is ${total}, and it is divided by how many cells take part, ${many}. That gives ${said(value)}.`),
        MAX: say(`أكبر رقم فيهم ${said(value)}، وهو في ${term(CELLS[pick ?? 0]!)}.`, `The largest of them is ${said(value)}, in ${CELLS[pick ?? 0]}.`),
        MIN: say(`أصغر رقم فيهم ${said(value)}، وهو في ${term(CELLS[pick ?? 0]!)}.`, `The smallest of them is ${said(value)}, in ${CELLS[pick ?? 0]}.`),
        COUNT: say(`${term('COUNT')} بتعدّ القيم ومابتجمعش. العدد ${said(value)}.`, `COUNT counts the values and adds nothing up. There are ${said(value)}.`),
      }[c.fn];
    }
    const other = valueOf(flipped(c), cells);
    const shows = say(`الناتج ${said(value)} ظهر في ${term('G2')}.`, `The result, ${said(value)}, stands in G2.`);
    if (other === value) return say(`${shows} ${turn} هيفضل زي ما هو.`, `${shows} ${turn}, it stays the same.`);
    // For the largest and the smallest it is one cell that makes the difference, and it can be named.
    const key = pick !== null ? walk(colon ? c : flipped(c), cells)[2]!.pick! : null;
    const who = key === null ? say('اللي في النص', 'what is in the middle') : say(`الـ ${number(cells[key]!)} اللي في ${term(CELLS[key]!)}`, `the ${number(cells[key]!)} in ${CELLS[key]}`);
    return say(`${shows} ${turn} هيبقى ${said(other)}، لأن ${who} ${key === null ? (colon ? 'هيخرج من الحساب' : 'هيدخل الحساب') : colon ? 'هتخرج من الحساب' : 'هتدخل الحساب'}.`, `${shows} ${turn}, it becomes ${said(other)}, because ${who} ${colon ? 'drops out' : 'comes in'}.`);
  };
  const testCaption = ({ target }: Test, i: number) => {
    const [whole, least, ratio] = [beats[1]!.value!, beats[2]!.value!, beats[3]!.value];
    return [
      say(`مكتوب في ${term('G2')}: ${code(textOf(formula))}. ${term('IF')} بتسأل عن شرط، وبعده اختيارين. الأرقام ${listed}.`, `G2 holds ${code(textOf(formula))}. IF asks about a condition, and two answers follow it. The numbers are ${listed}.`),
      say(`اللي جوه الشرط بيتحسب الأول. ${term('SUM')} جمعت الست خلايا، والناتج ${number(whole)}.`, `What stands inside the condition is worked out first. SUM adds up the six cells, which gives ${number(whole)}.`),
      say(`${term('MIN')} بصّت من ${term('A2')} لحد ${term('C2')} بس، وأصغر رقم فيهم ${number(least)}.`, `MIN looks only from A2 to C2, and the smallest there is ${number(least)}.`),
      ratio === null ? say('مفيش قسمة على صفر، فالشرط ماينفعش يتحسب.', 'Nothing can be divided by zero, so the condition cannot be worked out.')
        : say(`${number(whole)} على ${number(least)} تساوي ${said(ratio)}، والشرط عايزها ${number(target)}. الشرط ${result === 1 ? 'اتحقق' : 'ماتحققش'}.`, `${number(whole)} over ${number(least)} is ${said(ratio)}, and the condition wants ${number(target)}. The condition ${result === 1 ? 'holds' : 'does not hold'}.`),
      result === null ? say(`${term('G2')} فيها ${said(null)}، ودي رسالة القسمة على صفر. المس الخلية اللي فيها ${number(0)} وابدأ تاني.`, `G2 shows ${said(null)}, the message for a division by zero. Press the cell that holds ${number(0)} and start again.`)
        : result === 1 ? say(`الشرط اتحقق، يبقى ناخد الاختيار الأول. ${term('G2')} فيها ${number(1)}.`, `The condition holds, so the first answer is taken. G2 shows ${number(1)}.`) : say(`الشرط ماتحققش، يبقى ناخد الاختيار الأخير. ${term('G2')} فيها ${number(0)}.`, `The condition does not hold, so the last answer is taken. G2 shows ${number(0)}.`),
    ][i]!;
  };

  /** The right one comes first in what is given, and the buttons go from small to large. */
  const among = (ask: string, values: number[]): Guess | null => { const options = [...new Set(values.map(round))].sort((a, b) => a - b); return options.length < 2 ? null : { ask, options: options.map((n) => number(n)), right: options.indexOf(round(values[0]!)) }; };
  const guess = (i: number): Guess | null => {
    if (isTest(formula)) {
      const [whole, least] = [beats[1]!.value!, beats[2]!.value!];
      if (i === 0) return { ask: say('إيه اللي هيتحسب الأول؟', 'What is worked out first?'), options: [say('المقارنة', 'The comparison'), say('الدوال اللي جوه الشرط', 'The functions inside the condition'), say('الاختيار الأول', 'The first answer')], right: 1 };
      if (i === 1) return among(say(`${code('MIN(A2:C2)')} هتطلّع كام؟`, `What does ${code('MIN(A2:C2)')} give?`), [least, Math.min(...cells), Math.max(...cells.slice(0, 3))]);
      if (least === 0) return null;
      if (i === 2) return { ask: say(`${number(whole)} على ${number(least)} هتساوي ${number(formula.target)}؟`, `Is ${number(whole)} over ${number(least)} equal to ${number(formula.target)}?`), options: [say('أيوه، الشرط هيتحقق', 'Yes, the condition holds'), say('لأ، مش هيتحقق', 'No, it does not hold')], right: result === 1 ? 0 : 1 };
      return i === 3 ? among(say(`إيه اللي هيظهر في ${term('G2')}؟`, 'What will G2 show?'), [result!, 1 - result!]) : null;
    }
    const other = valueOf(flipped(formula), cells)!;
    if (i === 0) return among(say('كام خلية هتدخل في الحساب؟', 'How many cells take part?'), [taken(formula).length, taken(flipped(formula)).length, Math.abs(formula.to - formula.from)]);
    if (i === 1) return among(say(`${term(formula.fn)} هتطلّع كام؟`, `What does ${formula.fn} give?`), [result!, other, valueOf({ ...formula, fn: MISTAKEN[formula.fn] }, cells)!]);
    return i === 2 ? { ask: say(`${turn}، الناتج هيفضل ${said(result)} ولا هيتغيّر؟`, `${turn}, does the result stay ${said(result)} or change?`), options: [say(`هيفضل ${said(result)}`, `It stays ${said(result)}`), say('هيتغيّر', 'It changes')], right: other === result ? 0 : 1 } : null;
  };
  const why = (i: number) => {
    if (isTest(formula)) return i === 0 ? say(`${term('IF')} فيها تلات خانات بينهم فاصلة منقوطة: الشرط، وبعده اللي يظهر لو اتحقق، وبعده اللي يظهر لو ماتحققش.`, 'IF has three places with semicolons between them: the condition, what shows when it holds, and what shows when it does not.')
      : i < 3 ? say('الشرط محتاج أرقام يقارنها، علشان كده الدوال اللي جواه بتتحسب الأول.', 'The condition needs numbers to compare, so the functions inside it are worked out first.') : say('اتحقق الشرط ناخد الاختيار الأول، ماتحققش ناخد الأخير. واحد منهم بس بيظهر.', 'When the condition holds the first answer is taken, and when it does not, the last. Only one of them shows.');
    return [say('الصيغة بتبدأ بعلامة المساواة، وبعدها اسم الدالة، وبين القوسين الخلايا اللي هتشتغل عليها.', 'A formula starts with an equals sign, then the name of the function, and in brackets the cells it works on.'), say('النقطتين بتاخد كل الخلايا من الأولى للتانية. الفاصلة المنقوطة بتاخد الخليتين المكتوبين بس.', 'A colon takes every cell from the first to the second. A semicolon takes only the two that are written.'),
      say(`${term('SUM')} المجموع، و${term('AVERAGE')} المجموع على العدد، و${term('MAX')} الأكبر، و${term('MIN')} الأصغر، و${term('COUNT')} عدد القيم.`, 'SUM is the total, AVERAGE the total over how many there are, MAX the largest, MIN the smallest, and COUNT how many values there are.'),
      say('نفس الدالة ونفس الخليتين، والعلامة اللي بينهم هي اللي بتحدد أنهي خلايا تدخل الحساب.', 'The function and the two cells are the same. The sign between them decides which cells take part.')][i];
  };
  const marks = isTest(formula) ? [say('الصيغة', 'Formula'), 'SUM', 'MIN', say('الشرط', 'Condition'), say('الناتج', 'Result')] : [say('الصيغة', 'Formula'), say('الخلايا', 'Cells'), say('الحساب', 'Arithmetic'), say('الناتج', 'Result')];

  return (
    <Player id="formula-table" title={say('صيغة إكسل خطوة بخطوة', 'An Excel formula, step by step')} step={step} total={beats.length} onStep={setStep} mark={(i) => marks[i]!} guess={guess} why={why}
      caption={(i) => (isTest(formula) ? testCaption(formula, i) : callCaption(formula, i))}
      view={(i) => {
        const beat = beats[i]!;
        const lines = beats.slice(0, i + 1).flatMap((b) => b.line ?? []);
        const most = beat.pick !== null && (isTest(formula) || formula.fn === 'MIN') ? say('أصغر', 'min') : say('أكبر', 'max');
        return (
          <div className="grid grid-cols-1 gap-4">
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-small font-semibold">{say('الصيغة اللي في', 'The formula in')} <bdi>G2</bdi></legend>
              <div dir="ltr" className="well overflow-x-auto p-2 font-mono text-small"><div className="flex flex-wrap items-center gap-y-1">{isTest(formula) ? <TestPieces test={formula} at={i} value={beat.value} onChange={change} /> : <CallPieces call={formula} kind={beat.kind} onChange={change} />}</div></div>
            </fieldset>
            <div className="grid min-w-0 grid-cols-1 gap-1.5">
              <div dir="ltr" className="overflow-x-auto p-1">
                <ul aria-label={say('الخلايا', 'The cells')} className="grid grid-cols-[repeat(6,minmax(3rem,1fr))] gap-1">{cells.map((v, n) => {
                  const lit = beat.lit.includes(n);
                  const state = beat.lit.length === 0 ? '' : n === beat.pick ? most : lit ? say('جوه', 'in') : say('برّه', 'out');
                  const heard = !state ? '' : n === beat.pick ? comma + say(`${most} رقم`, `the ${most}`) : lit ? say('، جوه الحساب', ', takes part') : say('، برّه الحساب', ', left out');
                  return (
                    <li key={n}><button type="button" onClick={() => { setCells(raise(cells, n)); setStep(0); }} aria-label={say(`${term(CELLS[n]!)} فيها ${number(v)}${heard}. ${v === 9 ? `رجّعها ${number(0)}` : 'زوّدها واحد'}`, `${CELLS[n]} holds ${number(v)}${heard}. ${v === 9 ? `Back to ${number(0)}` : 'Add one'}`)}
                      className={cx(box, 'tap w-full py-1.5', n === beat.pick ? 'border-accent bg-accent text-on-accent' : lit ? 'border-accent bg-accent-soft text-on-accent-soft' : state ? 'border-dashed border-line-strong text-muted' : 'border-line-strong bg-raised')}>
                      <span className="text-micro">{CELLS[n]}</span><code className={cx('text-lead', (lit || !state) && 'font-semibold')}>{v}</code><span className="text-micro">{state || '\u00a0'}</span>
                    </button></li>
                  );
                })}</ul>
              </div>
              <p className="text-small text-muted">{say(`المس خلية تزوّد رقمها واحد، وبعد ${number(9)} يرجع ${number(0)}.`, `Press a cell to add one to it. After ${number(9)} it goes back to ${number(0)}.`)}</p>
            </div>
            <div className="grid min-w-0 grid-cols-1 gap-1.5">
              <p className="text-small font-semibold">{say('الحساب', 'The arithmetic')}</p>
              {lines.length === 0 ? <p className="well px-4 py-3 text-small text-muted">{say('لسه ماحسبناش حاجة', 'Nothing worked out yet')}</p> : <ol dir="ltr" className="well grid gap-1 px-4 py-3 text-small">{lines.map((l, n) => <li key={n} className="min-w-0 wrap-anywhere"><code className={cx(n === lines.length - 1 && 'font-semibold')}>{l}</code></li>)}</ol>}
            </div>
            {isTest(formula) && i >= 3 ? <Lamp on={result === 1}>{result === null ? say('الشرط ماينفعش يتحسب', 'The condition cannot be worked out') : result === 1 ? say('الشرط اتحقق', 'The condition holds') : say('الشرط ماتحققش', 'The condition does not hold')}</Lamp> : null}
            <Register name="G2" hot={i === last} className="text-lead">{i === last ? shown(result) : say('؟', '?')}</Register>
            {!isTest(formula) && i === last ? <p className="appear text-center text-small">{say('وبالعلامة التانية:', 'With the other sign:')} <code dir="ltr" className="inline-block font-semibold wrap-anywhere">{equals(textOf(flipped(formula)).slice(1), valueOf(flipped(formula), cells))}</code></p> : null}
          </div>
        );
      }}
      extra={(
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(11rem,100%),1fr))] items-end gap-3">
          <SelectField label={say('مثال جاهز', 'A ready example')} value={ready} onChange={(e) => open(CASES[Number(e.target.value)]!)}>
            {ready < 0 ? <option value={-1}>{say('صيغة من عندك', 'Your own')}</option> : null}
            {CASES.map((c, n) => <option key={n} value={n}>{term(textOf(c))}</option>)}
          </SelectField>
          <Button look="quiet" onClick={() => open(isTest(formula) ? CASES[0]! : CASES.at(-1)!)}>{isTest(formula) ? say('ارجع للدوال', 'Back to the functions') : <>{say('جرّب', 'Try')} <bdi>IF</bdi></>}</Button>
        </div>
      )} />
  );
}
