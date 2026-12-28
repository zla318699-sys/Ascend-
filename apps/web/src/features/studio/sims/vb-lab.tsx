import { useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { DataTable, term, useSay } from './parts';
import { readVb, runVb, show, VbError, type Moment, type Program } from './vb';

const SAMPLES = {
  variables: 'Dim price As Double = 12.5\nDim count As Integer = 3\nDim total As Double\ntotal = price * count\nConsole.WriteLine("Total: " & total)',
  condition: 'Dim mark As Integer = 72\nDim grade As String\nIf mark >= 85 Then\n    grade = "Excellent"\nElseIf mark >= 65 Then\n    grade = "Good"\nElse\n    grade = "Try again"\nEnd If\nConsole.WriteLine(grade)',
  loop: 'Dim sum As Integer = 0\nFor i = 1 To 5\n    sum += i\nNext\nConsole.WriteLine("Sum = " & sum)',
  form: 'Private Sub Button1_Click() Handles Button1.Click\n    Dim n As Integer\n    n = CInt(TextBox1.Text)\n    If n Mod 2 = 0 Then\n        Label1.Text = n & " is even"\n    Else\n        Label1.Text = n & " is odd"\n    End If\nEnd Sub',
  bug: "' It should print 15, the sum of 1 to 5\nDim sum As Integer = 0\nDim i As Integer = 1\nDo While i < 5\n    sum = sum + i\n    i = i + 1\nLoop\nConsole.WriteLine(sum)",
} as const;
type Sample = keyof typeof SAMPLES;

const useFault = () => {
  const say = useSay();
  return (e: VbError) => `${say(`السطر ${e.line}: `, `Line ${e.line}: `)}${{
    syntax: e.word ? say(`في حاجة مش مظبوطة عند ${term(e.word)}.`, `Something is off at ${e.word}.`) : say('السطر ناقص.', 'The line is not complete.'), undeclared: say(`المتغير ${term(e.word)} ما اتعرّفش. عرّفه بـ Dim الأول.`, `${e.word} was not declared. Declare it with Dim first.`), twice: say(`${term(e.word)} اتعرّف قبل كده.`, `${e.word} was already declared.`),
    cast: say(`${term(e.word)} مش رقم، فما ينفعش يتحوّل. ده InvalidCastException.`, `${e.word} is not a number, so it cannot be converted. This is an InvalidCastException.`), zero: say('قسمة على صفر. ده DivideByZeroException.', 'Division by zero. This is a DivideByZeroException.'), overflow: say(`${term(e.word)} أكبر من اللي Integer يشيله.`, `${e.word} is more than an Integer can hold.`),
    unclosed: say('البلوك ده بدأ وما اتقفلش. ناقص End If أو Next أو Loop أو End Sub.', 'This block starts and never ends. An End If, Next, Loop or End Sub is missing.'), unopened: say(`${term(e.word)} من غير بداية ليه.`, `${e.word} has no beginning.`), function: say(`مفيش دالة اسمها ${term(e.word)} هنا.`, `There is no function called ${e.word} here.`),
    endless: say('البرنامج لف أكتر من ٤٠٠ خطوة. غالبًا الشرط عمره ما هيتغيّر.', 'The program went on for over 400 steps. Its condition probably never changes.'), input: say('InputBox مستنية إجابة. اكتبها تحت.', 'InputBox waits for an answer. Write it below.'), control: say(`مفيش عنصر اسمه ${term(e.word)} في الفورم.`, `The form has no control called ${e.word}.`), type: say(`${term(e.word)} مش نوع نعرفه. جرّب Integer أو Double أو String أو Boolean.`, `${e.word} is not a type we know. Try Integer, Double, String or Boolean.`),
  }[e.kind]}`;
};

/** A program that runs one line at a time, with its variables, its output and its form in sight, and lines to stop at. */
export function VbLab() {
  const say = useSay();
  const explain = useFault();
  const { number } = useI18n();
  const [sample, setSample] = useState<Sample>('condition');
  const [draft, setDraft] = useState<string>(SAMPLES.condition);
  const [source, setSource] = useState<string>(SAMPLES.condition);
  const [texts, setTexts] = useState<Record<string, string>>({ TextBox1: '7' });
  const [answers, setAnswers] = useState('');
  const [event, setEvent] = useState<string | null>(null);
  const [stops, setStops] = useState<ReadonlySet<number>>(new Set());
  const [step, setStep] = useState(0);
  const read = (text: string): { program: Program | null; error: VbError | null } => { try { return { program: readVb(text), error: null }; } catch (e) { if (e instanceof VbError) return { program: null, error: e }; throw e; } };
  const program = useMemo(() => read(source).program!, [source]);
  const wrong = read(draft).error;
  const buttons = Object.keys(program.events);
  const chosen = event && buttons.includes(event) ? event : program.main.length === 0 ? buttons[0] : undefined;
  const run = runVb(program, { ...(chosen ? { event: chosen } : {}), texts, inputs: answers ? answers.split('\n') : [] });
  const { moments, error } = run;
  const total = moments.length + (error ? 1 : 0);
  const at = Math.min(step, total - 1);
  const load = (id: Sample) => { setSample(id); setDraft(SAMPLES[id]); setSource(SAMPLES[id]); setEvent(null); setStep(0); setStops(new Set(id === 'bug' ? [4] : [])); };
  const lines = source.split('\n');
  const isLast = (i: number) => error !== null && i === total - 1;
  const value = (m: Moment) => term(typeof m.value === 'string' ? `"${m.value}"` : show(m.value ?? ''));
  const caption = (i: number): string => {
    if (isLast(i)) return explain(error!);
    const m = moments[i]!;
    return {
      begin: m.name ? say(`حد ضغط على ${term(m.name)}، فالحدث Click اشتغل.`, `Someone pressed ${m.name}, so its Click event runs.`) : say('البرنامج بيبدأ من أول سطر.', 'The program starts at its first line.'),
      declare: say(`اتحجز مكان لـ ${term(m.name)}، وقيمته ${value(m)}.`, `A place is kept for ${m.name}, holding ${value(m)}.`), assign: say(`${term(m.name)} بقى فيه ${value(m)}.`, `${m.name} now holds ${value(m)}.`),
      test: typeof m.value === 'boolean' ? say(`الشرط طلع ${value(m)}${m.value ? '، فبندخل جوه.' : '، فبنعدّي اللي جواه.'}`, `The condition is ${value(m)}${m.value ? ', so we go in.' : ', so its lines are skipped.'}`) : say(`بندوّر على الحالة اللي تطابق ${value(m)}.`, `Now to find the case that fits ${value(m)}.`),
      loop: m.value ? say('الشرط لسه متحقق، فلفة كمان.', 'The condition still holds, so round again.') : say('الشرط ما بقاش متحقق، فالحلقة خلصت.', 'The condition no longer holds, so the loop is over.'),
      print: say(`اتطبع ${value(m)}.`, `${value(m)} is printed.`), message: say(`ظهرت رسالة: ${value(m)}.`, `A message shows: ${value(m)}.`), show: say(`${term(m.name)} بقى ${value(m)} على الفورم.`, `${m.name} on the form is now ${value(m)}.`), leave: say('خرجنا من الحلقة قبل ما تخلص.', 'We leave the loop early.'), end: say('خلص.', 'Done.'),
    }[m.what];
  };
  const guess = (i: number): Guess | null => {
    const next = moments[i + 1];
    if (!next) return null;
    if ((next.what === 'test' || next.what === 'loop') && typeof next.value === 'boolean') return { ask: say(`السطر ${number(next.line)}: الشرط هيطلع إيه؟`, `Line ${next.line}: what will the condition be?`), options: ['True', 'False'], right: next.value ? 0 : 1 };
    if (next.what === 'assign' && typeof next.value === 'number') {
      const old = moments[i]!.variables.find((v) => v.name === next.name)?.value;
      const options = [...new Set([next.value, typeof old === 'number' && old !== next.value ? old : next.value - 1, next.value + 1])].sort((a, b) => a - b);
      return { ask: say(`${term(next.name)} هيبقى كام؟`, `What will ${next.name} hold?`), options: options.map(show), right: options.indexOf(next.value) };
    }
    return null;
  };
  const nextStop = moments.findIndex((m, i) => i > at && stops.has(m.line));
  const toggle = (line: number) => setStops((s) => { const n = new Set(s); if (!n.delete(line)) n.add(line); return n; });
  const boxes = program.controls.filter((c) => /^text/i.test(c));
  const labels = program.controls.filter((c) => !boxes.includes(c) && !buttons.includes(c));
  return (
    <Player work id="vb-lab" title={say('برنامج Visual Basic سطر بسطر', 'A Visual Basic program, line by line')} step={at} total={total} onStep={setStep} caption={caption} guess={guess}
      mark={(i) => say(`السطر ${isLast(i) ? error!.line : moments[i]!.line}`, `line ${isLast(i) ? error!.line : moments[i]!.line}`)}
      why={(i) => (isLast(i) ? say('الخطأ وقّف البرنامج هنا. اللي قبله اتنفّذ فعلًا، وده بيساعدك تعرف وصلت لفين.', 'The mistake stops the program here. What came before did run, which tells you how far it got.') : ({ test: say('ElseIf ما بتتقيّمش أصلًا لو اللي قبلها طلع True.', 'An ElseIf is not even looked at when the one before it was True.'), loop: say('For بتزوّد العدّاد عند Next، وبعدين ترجع تسأل: لسه في الحدود؟', 'For raises the counter at Next, then goes back to ask whether it is still within bounds.'), assign: say('الطرف اليمين بيتحسب الأول كله، وبعدين الناتج يتحط في المتغير.', 'The right side is worked out completely first, and only then goes into the variable.') } as Partial<Record<Moment['what'], string>>)[moments[i]!.what] ?? null)}
      view={(i) => {
        const m = moments[Math.min(i, moments.length - 1)]!;
        const here = isLast(i) ? error!.line : m.line;
        return (
          <div className="@container"><div className="grid items-start gap-4 @2xl:grid-cols-[1.35fr_1fr]">
            <ol dir="ltr" aria-label={say('الكود', 'The code')} className="well overflow-x-auto py-2 font-mono text-small">
              {lines.map((text, n) => { const line = n + 1; const on = line === here; const stop = stops.has(line); return (
                <li key={line} aria-current={on ? 'step' : undefined} className={cx('grid grid-cols-[2.75rem_1fr] items-center transition-colors duration-(--motion-base)', on && (isLast(i) ? 'bg-error-soft text-error-text' : 'bg-accent-soft text-on-accent-soft'))}>
                  <button type="button" aria-pressed={stop} aria-label={say(`نقطة توقف عند السطر ${line}`, `Breakpoint at line ${line}`)} onClick={() => toggle(line)} className={cx('flex h-7 items-center justify-end gap-1.5 pe-2 text-micro', !on && 'text-muted')}><span aria-hidden className={cx('size-2.5 rounded-full', stop ? 'bg-error' : 'border border-transparent hover:border-line-strong')} />{line}</button>
                  <code className="pe-3 whitespace-pre">{text || ' '}</code>
                </li>
              ); })}
            </ol>
            <div className="grid min-w-0 content-start gap-4">
              {program.controls.length > 0 ? (
                <section aria-label={say('الفورم', 'The form')} className="grid gap-2.5 rounded-control border-2 border-line-strong bg-raised p-3" dir="ltr">
                  <p className="-mx-3 -mt-3 rounded-t-[0.6rem] bg-primary px-3 py-1 text-micro text-on-primary">Form1</p>
                  {boxes.map((b) => <label key={b} className="grid gap-0.5 text-micro text-muted">{b}<input value={texts[b] ?? ''} onChange={(e) => { setTexts({ ...texts, [b]: e.target.value }); setStep(0); }} className="field min-h-10 rounded-[0.5rem] px-2.5 text-body text-ink" /></label>)}
                  {labels.map((l) => <p key={l} className="grid text-micro text-muted">{l}<span className="min-h-6 text-body font-semibold text-ink">{m.controls[l] ?? ''}</span></p>)}
                  {buttons.map((b) => <Button key={b} look="quiet" className="w-fit" onClick={() => { setEvent(b); setStep(0); }}>{b}</Button>)}
                </section>
              ) : null}
              <DataTable caption={say('المتغيرات دلوقتي', 'The variables now')} columns={[{ key: 'n', label: say('الاسم', 'Name') }, { key: 't', label: say('النوع', 'Type') }, { key: 'v', label: say('القيمة', 'Value') }]} rows={m.variables.map((v) => [v.name, v.type, typeof v.value === 'string' ? `"${v.value}"` : show(v.value)])} hot={(r) => m.variables[r]!.changed} empty={say('لسه مفيش', 'None yet')} />
              {m.output.length > 0 ? <div><p className="pb-1 text-small font-semibold">{say('الخرج', 'Output')}</p><pre dir="ltr" className="rounded-control bg-feature px-3 py-2 font-mono text-small whitespace-pre-wrap text-on-feature">{m.output.join('\n')}</pre></div> : null}
            </div>
          </div></div>
        );
      }}
      extra={(
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!wrong) { setSource(draft); setEvent(null); setStep(0); } }}>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[min(13rem,100%)] flex-1"><SelectField label={say('برنامج جاهز', 'A ready program')} value={sample} onChange={(e) => load(e.target.value as Sample)}><option value="variables">{say('متغيرات وحساب', 'Variables and sums')}</option><option value="condition">{say('شرط If', 'An If condition')}</option><option value="loop">{say('حلقة For', 'A For loop')}</option><option value="form">{say('فورم وحدث Click', 'A form and a Click event')}</option><option value="bug">{say('فيه غلطة: صلّحها', 'It has a mistake: find it')}</option></SelectField></div>
            <Button look="plain" icon={<StepForward size={18} aria-hidden className="rtl:-scale-x-100" />} disabled={nextStop < 0} onClick={() => setStep(nextStop)}>{say('كمّل لنقطة التوقف', 'Go on to the breakpoint')}</Button>
          </div>
          <TextArea label={say('الكود', 'The code')} hint={say('Dim، If، Select Case، For، Do، While، Console.WriteLine، MsgBox، وأحداث Click.', 'Dim, If, Select Case, For, Do, While, Console.WriteLine, MsgBox and Click events.')} dir="ltr" rows={9} spellCheck={false} className="font-mono text-small" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <p className="text-micro text-muted">{say('ده جزء من اللغة، وبيتنفّذ هنا في المتصفح بس. الملفات وقواعد البيانات وباقي أدوات الفورم محتاجة Visual Studio على جهازك.', 'This is a part of the language, and it runs here in the browser only. Files, databases and the other controls of a form need Visual Studio on your computer.')}</p>
          {/inputbox/i.test(source) ? <TextField label={say('إجابة InputBox', 'Answer to InputBox')} value={answers} onChange={(e) => { setAnswers(e.target.value); setStep(0); }} /> : null}
          {wrong ? <Notice tone="warning" live>{explain(wrong)}</Notice> : null}
          <Button type="submit" look="quiet" className="w-fit" disabled={Boolean(wrong) || draft === source}>{say('شغّل الكود ده', 'Run this code')}</Button>
        </form>
      )} />
  );
}
