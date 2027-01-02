import { AppWindow, Check, ChevronsDown, Clock3, Database, MessageSquare, Volume2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { active, BUYS, CASES, inSight, LIMIT, macro, START, walk, type Action, type Beat, type Row, type Screen, type Setup, type Win } from './macro-run-rules';
import { term, useSay } from './parts';

const COMMENTS: Record<Action, [string, string]> = {
  MsgBox: ['رسالة تنبيه', 'A warning message'], Beep: ['صوت قصير', 'A short sound'],
  OpenForm: ['فتح نموذج الطلبات', 'Open the Orders form'], Maximize: ['تكبير النافذة النشطة', 'Enlarge the active window'],
};
const CELL = 'border-t border-line px-1.5 py-2 text-start align-top sm:px-3';

/** What has become of a row, in a word and a sign. */
function Turn({ ran }: { ran: boolean | null }) {
  const say = useSay();
  const Icon = ran === null ? Clock3 : ran ? Check : ChevronsDown;
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 text-micro font-normal whitespace-nowrap transition-colors duration-(--motion-calm)', ran ? 'border-transparent bg-success-soft text-success-text' : 'border-line-strong bg-raised text-muted', ran === null && 'border-dashed')}>
      <Icon size={13} aria-hidden className="shrink-0" />{ran === null ? say('لسه', 'Waiting') : ran ? say('اتنفذ', 'Ran') : say('اتعدّى', 'Skipped')}
    </span>
  );
}

/** The rows as they are written in the design of a macro. The one whose turn it was stands out. */
function MacroTable({ rows, beats, done, buys }: { rows: Row[]; beats: Beat[]; done: number; buys: number }) {
  const say = useSay();
  const { number } = useI18n();
  const cell: Record<Row['condition'], (quiet: string) => ReactNode> = {
    test: (quiet) => <><code dir="ltr" className="inline-block font-mono">[Purchases] &lt;&nbsp;{LIMIT}</code><span className={cx('block text-micro', quiet)}>{say(`المشتريات ${number(buys)}`, `Purchases: ${number(buys)}`)}</span></>,
    dots: (quiet) => <><code dir="ltr" aria-hidden className="inline-block font-mono font-semibold tracking-widest">...</code><span className={cx('block text-micro', quiet)}>{say('علامة القطع', 'Three dots')}</span></>,
    empty: () => <span className="sr-only">{say('فاضية', 'Empty')}</span>,
  };
  return (
    <div className="overflow-hidden rounded-control border-2 border-line-strong bg-raised">
      <p className="bg-sunken px-3 py-1.5 text-small font-semibold">{say('نافذة الماكرو', 'The macro window')}</p>
      <div className="overflow-x-auto">
        <table aria-label={say('صفوف الماكرو', 'The rows of the macro')} className="w-full text-small">
          <thead><tr className="text-muted">{['Condition', 'Action', 'Comment'].map((c) => <th key={c} scope="col" className={cx(CELL, 'py-1 font-normal')}><bdi>{c}</bdi></th>)}</tr></thead>
          <tbody>
            {rows.map((row, n) => {
              const ran = n < done ? beats[n]!.ran : null;
              const now = n === done - 1;
              const quiet = now && ran ? '' : 'text-muted';
              return (
                <tr key={row.id} aria-current={now ? 'step' : undefined} className={cx('transition-colors duration-(--motion-calm)', now && (ran ? 'bg-accent-soft text-on-accent-soft' : 'bg-sunken'), ran === false && 'text-muted')}>
                  <td className={CELL}>{cell[row.condition](quiet)}</td>
                  <th scope="row" className={CELL}><span className="grid justify-items-start gap-1"><bdi className="font-semibold">{row.action}</bdi><Turn ran={ran} /></span></th>
                  <td className={CELL}>{say(...COMMENTS[row.action])}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** One window of the small screen. Its size and whether it is the active one are written in it as well. */
function Pane({ win, front }: { win: Win; front: boolean }) {
  const say = useSay();
  const { comma } = useI18n();
  const form = win.name === 'form';
  const Icon = form ? AppWindow : Database;
  return (
    <div className={cx('measured min-w-0 border-2 bg-raised', front ? 'border-primary' : 'border-line-strong', win.full ? 'w-full' : 'w-[min(8.5rem,100%)] self-start overflow-hidden rounded-[0.6rem] sm:w-[min(11rem,100%)]', form && 'appear')}>
      <p className={cx('flex items-center gap-1.5 px-2.5 py-1 text-small font-semibold', front ? 'bg-primary text-on-primary' : 'bg-sunken')}><Icon size={15} aria-hidden className="shrink-0" />{form ? say('نموذج الطلبات', 'The Orders form') : say('نافذة القاعدة', 'The database window')}</p>
      <div className="grid gap-2 p-2.5">
        <p className="text-micro text-muted">{front ? say('النافذة النشطة', 'The active window') : say('مش النافذة النشطة', 'Not the active window')}{comma}{win.full ? say('مالية الشاشة', 'filling the screen') : say('بالحجم العادي', 'at its usual size')}</p>
        <span aria-hidden className="grid gap-1.5">
          {form ? [0, 1].map((k) => <span key={k} className="grid grid-cols-[1fr_2fr] items-center gap-2"><span className="h-1.5 rounded-full bg-line-strong" /><span className="h-4 rounded-[0.3rem] border border-line-strong" /></span>)
            : ['w-4/5', 'w-3/5', 'w-2/3'].map((w) => <span key={w} className={cx('h-1.5 rounded-full bg-line-strong', w)} />)}
        </span>
      </div>
    </div>
  );
}

/** Access in small: its windows, and under them what the macro has to say. */
function AccessScreen({ screen }: { screen: Screen }) {
  const say = useSay();
  const { number } = useI18n();
  const seen = inSight(screen);
  const full = seen[0]!.full;
  const sign = 'appear flex min-w-0 items-center gap-2 border px-3 py-1.5 text-small';
  return (
    <div className="flex min-h-64 flex-col overflow-hidden rounded-control border-2 border-line-strong bg-raised">
      <p className="bg-sunken px-3 py-1.5 text-small font-semibold">{say(`شاشة ${term('Access')}`, 'The Access screen')}</p>
      <div className={cx('flex flex-1 flex-wrap gap-2 border-t border-line', !full && 'content-start p-2.5')}>{seen.map((w) => <Pane key={w.name} win={w} front={w === active(screen)} />)}</div>
      <div className="flex min-h-14 flex-wrap items-center gap-2 border-t border-line px-2.5 py-2">
        {screen.message ? <p className={cx(sign, 'rounded-control border-line-strong')}><MessageSquare size={16} aria-hidden className="shrink-0" /><span><strong><bdi>MsgBox</bdi></strong>{say(`: المشتريات أقل من ${number(LIMIT)}`, `: purchases are less than ${number(LIMIT)}`)}</span></p> : null}
        {screen.beep ? <p className={cx(sign, 'rounded-full border-transparent bg-accent-soft font-semibold text-on-accent-soft')}><Volume2 size={16} aria-hidden className="shrink-0" /><bdi>Beep</bdi></p> : null}
        {screen.message || screen.beep ? null : <p className="text-small text-muted">{say(`مفيش رسالة ولا ${term('Beep')}`, 'No message and no Beep')}</p>}
      </div>
    </div>
  );
}

/** A macro of four rows, one row at a time. What the learner sets decides which of them are passed over, and which window is made large. */
export function MacroRun() {
  const say = useSay();
  const { number } = useI18n();
  const [setup, setSetup] = useState<Setup>(CASES[1]!);
  const [step, setStep] = useState(0);
  const rows = macro(setup);
  const beats = walk(setup);
  const buys = number(setup.buys);
  const limit = number(LIMIT);
  const set = (more: Partial<Setup>) => { setSetup({ ...setup, ...more }); setStep(0); };
  const picked = CASES.findIndex((c) => c.buys === setup.buys && c.dots === setup.dots && c.swapped === setup.swapped);
  const nameOf = (c: Setup) => say(`المشتريات ${number(c.buys)}`, `Purchases ${number(c.buys)}`) + (c.dots ? '' : say(`، وشرط ${term('Beep')} فاضي`, ', no condition for Beep')) + (c.swapped ? say(`، و${term('Maximize')} قبل ${term('OpenForm')}`, ', Maximize before OpenForm') : '');
  const caption = (i: number) => {
    if (i === 0) return say(`المشتريات ${buys}، ولسه مفيش صف اتنفذ. هنا زر «شغّل» مكان ${term('Run')}، وزر «الخطوة اللي بعدها» مكان ${term('Single Step')}.`, `Purchases are ${buys}, and no row has run yet. Here the Play button stands for Run, and Next step for Single Step.`);
    const { row, ran, screen } = beats[i - 1]!;
    const free = say(`صف ${term(row.action)} من غير شرط، فاتنفذ. `, `The ${row.action} row has no condition, so it runs. `);
    if (row.action === 'MsgBox') return say(`المشتريات ${buys}، و${buys} ${ran ? '' : 'مش '}أقل من ${limit}. ${ran ? `الشرط صح، فصف ${term('MsgBox')} اتنفذ والرسالة ظهرت.` : `الشرط مش صح، فصف ${term('MsgBox')} اتعدّى.`}`, `Purchases are ${buys}, and ${buys} is ${ran ? '' : 'not '}less than ${limit}. ${ran ? 'The condition holds, so the MsgBox row runs and the message shows.' : 'The condition does not hold, so the MsgBox row is skipped.'}`);
    if (row.condition === 'dots') return say(`قدام ${term('Beep')} علامة القطع، فبيمشي على نفس الشرط اللي فوقه. ${ran ? 'الشرط صح، فاتنفذ وظهرت علامته.' : 'الشرط مش صح، فاتعدّى هو كمان.'}`, `Beep has the three dots, so it follows the condition above it. ${ran ? 'That one holds, so Beep runs and its sign shows.' : 'That one does not hold, so Beep is skipped as well.'}`);
    if (row.action === 'Beep') return say(`خانة شرط ${term('Beep')} فاضية، فاتنفذ سواء الشرط اللي فوقه صح أو لأ. وعلامته ظهرت.`, 'The condition cell of Beep is empty, so it runs whether the condition above it holds or not. Its sign shows.');
    if (row.action === 'OpenForm') return free + (screen.windows[0]!.full ? say('النافذة اللي قبله كانت مكبّرة، فنموذج الطلبات اتفتح مكبّر هو كمان.', 'The window before it filled the screen, so the Orders form opens filling it as well.') : say('نموذج الطلبات اتفتح بحجمه العادي، وبقى هو النافذة النشطة.', 'The Orders form opens at its usual size, and is now the active window.'));
    return free + (active(screen).name === 'form' ? say('النافذة النشطة دلوقتي هي نموذج الطلبات، فهو اللي ملا الشاشة.', 'The active window is the Orders form, so that is what fills the screen.') : say('النموذج لسه ما اتفتحش، فالنافذة النشطة هي نافذة القاعدة، وهي اللي ملت الشاشة.', 'The form is not open yet, so the active window is the database window, and that is what fills the screen.'));
  };
  const guess = (i: number): Guess | null => {
    const next = beats[i];
    return next ? { ask: say(`صف ${term(next.row.action)}: هيتنفذ ولا هيتعدّى؟`, `The ${next.row.action} row: will it run or be skipped?`), options: [say('هيتنفذ', 'It runs'), say('هيتعدّى', 'It is skipped')], right: next.ran ? 0 : 1 } : null;
  };
  const why = (i: number) => {
    const row = beats[i - 1]?.row;
    if (!row) return say(`الصفوف بتتنفذ من فوق لتحت بترتيبها. ${term('Run')} بيمشي عليهم كلهم، و${term('Single Step')} بيقف عند كل صف: ${term('Step')} ينفذ المعروض، و${term('Continue')} يكمّل من غير توقف، و${term('Stop')} يوقف الماكرو.`, 'Rows run from the top down, in the order they are written. Run goes through them all, and Single Step waits at each one: Step carries out the one shown, Continue goes on without stopping, and Stop ends the macro.');
    if (row.condition !== 'empty') return say('لو الشرط صح، صفه بيتنفذ ومعاه كل صف بعده فيه علامة القطع. لو مش صح، كلهم بيتعدّوا لحد أول صف من غير العلامة.', 'When the condition holds, its row runs, and so does every row after it with the three dots. When it does not, they are all skipped, up to the first row without the dots.');
    const empty = say(`الصف اللي خانة شرطه فاضية بيتنفذ في الحالتين، ومربع ${term('Single Step')} بيكتب قدامه ${term('True')}.`, 'A row with an empty condition runs either way, and the Single Step box writes True beside it.');
    return row.action === 'Maximize' ? `${empty} ${say(`و${term('Maximize')} بيكبّر النافذة النشطة وقتها. وطول ما هي مكبّرة، أي نافذة تتفتح بعدها بتيجي مكبّرة زيها.`, 'Maximize enlarges the window that is active at that moment. While it stays large, a window opened after it opens large too.')}` : empty;
  };
  return (
    <Player id="macro-run" title={say('الماكرو سطر بسطر', 'A macro, row by row')} step={step} total={beats.length + 1} onStep={setStep} caption={caption} guess={guess} why={why}
      mark={(i) => beats[i - 1]?.row.action ?? say('البداية', 'Start')}
      view={(i) => (
        <div className="grid grid-cols-1 gap-4">
          <MacroTable rows={rows} beats={beats} done={i} buys={setup.buys} />
          <AccessScreen screen={beats[i - 1]?.screen ?? START} />
        </div>
      )}
      extra={(
        <div className="grid grid-cols-1 gap-4">
          <SelectField label={say('حالة جاهزة', 'A ready case')} value={picked < 0 ? 'own' : picked} onChange={(e) => set(CASES[Number(e.target.value)]!)}>
            {picked < 0 ? <option value="own">{say('من اختيارك', 'Your own')}</option> : null}
            {CASES.map((c, n) => <option key={n} value={n}>{nameOf(c)}</option>)}
          </SelectField>
          <Segmented label={say('المشتريات', 'Purchases')} value={String(setup.buys)} onChange={(v) => set({ buys: Number(v) })} options={BUYS.map((n) => ({ value: String(n), label: number(n) }))} />
          <Segmented label={say(`خانة شرط ${term('Beep')}`, 'The condition cell of Beep')} value={setup.dots ? 'dots' : 'empty'} onChange={(v) => set({ dots: v === 'dots' })} options={[{ value: 'dots', label: say('تلات نقط', 'Three dots') }, { value: 'empty', label: say('فاضية', 'Empty') }]} />
          <Segmented label={say('مين الأول في آخر صفين؟', 'Which of the last two rows comes first?')} value={setup.swapped ? 'Maximize' : 'OpenForm'} onChange={(v) => set({ swapped: v === 'Maximize' })} options={(['OpenForm', 'Maximize'] as const).map((value) => ({ value, label: <bdi>{value}</bdi> }))} />
        </div>
      )} />
  );
}
