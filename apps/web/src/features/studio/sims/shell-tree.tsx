import { CornerDownLeft, File, Folder, Play, Undo2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { Lamp, term, useSay } from './parts';
import { built, CASES, GOAL, HOME, LINES, MOST, NAMES, OPS, pathOf, run, textOf, wordOf, writes, type Command, type Item, type Moment, type Name, type Op } from './shell-tree-rules';

type Start = keyof typeof CASES | 'alone' | 'own';
const last = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/** One folder or file, and what is in it. Without a moment it is only a drawing: nobody stands in it and nothing is new. */
function Branch({ item, path, now, still }: { item: Item; path: string[]; now: Moment | null; still: boolean }) {
  const say = useSay();
  const { comma } = useI18n();
  const key = path.join('/');
  const here = now?.at.join('/') === key, fresh = Boolean(now?.made.includes(key)), wrote = now?.wrote?.path === key;
  const Icon = item.inside ? Folder : File;
  const notes = [here && say('إحنا هنا', 'we are here'), fresh && say('جديد', 'new'), !fresh && wrote && say('اتكتب فيه', 'written'), now && item.lines?.length === 0 && say('فاضي', 'empty')].filter(Boolean);
  return (
    <li className={cx(fresh && !still && 'arrive')}>
      <p aria-current={here ? 'location' : undefined} className={cx('flex min-h-9 items-center gap-2 rounded-[0.6rem] px-2 text-small whitespace-nowrap transition-colors duration-(--motion-calm)', here ? 'bg-accent font-semibold text-on-accent' : (fresh || wrote) && 'bg-accent-soft text-on-accent-soft')}>
        <Icon size={17} aria-hidden className="shrink-0" /><span className="sr-only">{item.inside ? say('مجلد', 'Folder') : say('ملف', 'File')} </span><code>{item.name}</code>
        {notes.length ? <bdi className="ps-1 text-micro">{notes.join(comma)}</bdi> : null}
      </p>
      {item.lines?.length ? <ol className="well my-1 ms-7 w-fit px-3 py-1.5 text-small whitespace-nowrap">{item.lines.map((line, n) => <li key={n}><code>{line}</code></li>)}</ol> : null}
      {item.inside?.length ? <ul className="ms-3.5 border-s border-line-strong ps-2">{item.inside.map((i) => <Branch key={i.name} item={i} path={[...path, i.name]} now={now} still={still} />)}</ul> : null}
    </li>
  );
}
function Tree({ label, seen, item, path = [], now = null, still = false }: { label: string; seen: boolean; item: Item; path?: string[]; now?: Moment | null; still?: boolean }) {
  const id = useId();
  return <div className="min-w-0"><p id={id} className={seen ? 'pb-1 text-small font-semibold' : 'sr-only'}>{label}</p><div dir="ltr" className="overflow-x-auto"><ul aria-labelledby={id} className="grid w-max min-w-full"><Branch item={item} path={path} now={now} still={still} /></ul></div></div>;
}

/** What the window of the shell shows: the command that ran, what it answered, and the line that waits for the next one. */
function Screen({ command, before, now }: { command?: Command; before?: Moment; now: Moment }) {
  const line = (at: string[], hot: boolean) => <span className="whitespace-nowrap">[ali@localhost <span className={cx(hot && 'rounded-[0.3rem] bg-accent-soft px-1 font-semibold text-on-accent-soft')}>{wordOf(at)}</span>]$</span>;
  return (
    <div dir="ltr" className="well overflow-x-auto px-4 py-3 text-small">
      {command && before ? <p><code>{line(before.at, false)} <span className="font-semibold whitespace-nowrap">{textOf(command)}</span></code></p> : null}
      {command?.op === 'pwd' ? <p><code>{pathOf(now.at)}</code></p> : null}
      {command && now.wrote ? <p><code>{command.line}</code></p> : null}
      {now.wrong.map((w) => <p key={w.said} className="my-1 rounded-[0.4rem] bg-error-soft px-2 py-1 text-error-text"><code>{w.said}</code></p>)}
      <p><code>{line(now.at, true)} <span aria-hidden className="inline-block h-[1em] w-[0.55em] rounded-[0.1em] bg-line-strong align-[-0.15em]" /></code></p>
    </div>
  );
}

function Chips<T extends string>({ label, items, value, onPick, none }: { label: string; items: readonly T[]; value: T; onPick: (item: T) => void; none?: string }) {
  const say = useSay();
  return (
    <fieldset className="min-w-0"><legend className="mb-2 text-small font-semibold">{label}</legend><div className="flex flex-wrap gap-2">{items.map((item) => (
      <button key={item} type="button" aria-pressed={item === value} onClick={() => onPick(item)} className={cx('clay tap rounded-full px-4 text-small', item === value && 'answer-chosen bg-primary-soft font-semibold text-on-primary-soft')}>
        {item ? <code dir="ltr" className="inline-block">{item}</code> : none}{item.startsWith('"') ? <span className="sr-only"> {say('بين علامتين تنصيص', 'between quotes')}</span> : null}
      </button>
    ))}</div></fieldset>
  );
}

/** Commands put together from chips and run one by one, and the tree of folders that grows out of them. */
export function ShellTree() {
  const say = useSay();
  const { number } = useI18n();
  const [start, setStart] = useState<Start>('space');
  const [commands, setCommands] = useState<Command[]>(CASES.space);
  const [step, setStep] = useState(0);
  const [op, setOp] = useState<Op>('cd');
  const [wanted, setWanted] = useState<Name>('a');
  const [line, setLine] = useState<(typeof LINES)[number]>('hello');
  // The player keeps an answer by its step, so a step that held another command before is not asked about again.
  const [asked, setAsked] = useState(MOST);
  const moments = run(commands);
  const alone = start === 'alone', full = commands.length >= MOST;
  const names = NAMES[op];
  const name = names.includes(wanted) ? wanted : names[0];
  const draft: Command = { op, ...(name !== undefined && { name }), ...(writes(op) && { line }) };
  const and = (words: string[]) => words.map(term).join(say(' و', ' and '));
  const shown = (c: Command) => term(textOf(c));

  const failed = ({ op, name }: Command, { wrong }: Moment) => {
    const [first] = wrong;
    if (!first) return '';
    const it = term(first.name), cd = op === 'cd', taken = [...new Set(wrong.map((w) => w.name))];
    return say('خطأ: ', 'Error: ') + {
      taken: say(`${and(taken)} ${taken.length > 1 ? 'موجودين' : 'موجود'} قبل كده، و${term('mkdir')} ما بيعملش نفس الاسم مرتين.`, `${and(taken)} ${taken.length > 1 ? 'are' : 'is'} already there, and mkdir does not make the same name twice.`),
      missing: say(`مفيش مجلد اسمه ${it} ${cd && name === 'a/b' && first.name === 'b' ? `جوه ${term('a')}` : 'في المكان اللي واقفين فيه'}. عشان كده ${cd ? 'ما اتحركناش' : 'ما اتعملش حاجة'}.`, `there is no folder called ${it} ${cd && name === 'a/b' && first.name === 'b' ? 'inside a' : 'where we stand'}, so ${cd ? 'we stay' : 'nothing is made'}.`),
      file: cd ? say(`${it} ملف مش مجلد، و${term('cd')} بتدخل المجلدات بس.`, `${it} is a file, and cd goes into folders only.`) : say(`${it} ملف مش مجلد، فمفيش حاجة تتعمل جواه.`, `${it} is a file, so nothing can be made inside it.`),
      folder: say(`${it} مجلد، و${term('cat')} بتكتب في الملفات بس.`, `${it} is a folder, and cat writes into files only.`),
      denied: say(`إحنا بره مجلد ${term('ali')}، والمستخدم العادي ما يقدرش يعمل حاجة هنا. ${term('cd')} لوحدها بترجّعنا.`, `we are outside the folder ali, and an ordinary user can make nothing here. cd alone takes us back.`),
    }[first.kind];
  };
  const did = (c: Command, before: Moment, now: Moment): string => {
    const made = now.made.map(last), all = and(made), [one, two] = made.map(term);
    if (now.wrote) {
      const { path, old, lines } = now.wrote, file = term(last(path)), text = term(c.line!);
      if (made.length) return say(`الملف ${file} ما كانش موجود، فاتعمل واتكتب فيه ${text}.`, `The file ${file} was not there, so it is made, and ${text} is written in it.`);
      if (!old.length) return say(`${file} كان فاضي، واتكتب فيه ${text}.`, `${file} was empty, and ${text} is written in it.`);
      return c.op === 'cat >' ? say(`اللي كان في ${file} اتمسح، وبقى فيه سطر واحد: ${text}.`, `What was in ${file} is gone, and it has one line now: ${text}.`) : say(`القديم فضل مكانه، و${text} اتكتبت تحته. عدد السطور بقى ${number(lines.length)}.`, `The old lines stay, and ${text} is written under them. There are ${lines.length} lines now.`);
    }
    if (c.op === 'pwd') return say(`طلع المسار اللي واقفين فيه: ${term(pathOf(now.at))}. مفيش حاجة اتغيّرت.`, `It shows the path where we stand: ${pathOf(now.at)}. Nothing has changed.`);
    if (c.op === 'cd ..') return before.at.length ? say(`رجعنا خطوة، وبقينا في ${term(wordOf(now.at))}.`, `One step back, and we are in ${wordOf(now.at)}.`) : say('إحنا في أول الشجرة، ومفيش خطوة قبلها.', 'This is the top of the tree, and there is no step before it.');
    if (c.op === 'cd' && now.wrong.length) return '';
    if (c.op === 'cd') return c.name ? say(`دخلنا ${term(pathOf(now.at))}. آخر كلمة في السطر بقت ${term(wordOf(now.at))}.`, `We go into ${pathOf(now.at)}. The last word of the prompt is ${wordOf(now.at)} now.`) : pathOf(before.at) === pathOf(now.at) ? say('إحنا أصلًا في أول مكان، فما اتحركناش.', 'We are in the first place already, so nothing moves.') : say(`${term('cd')} لوحدها رجّعتنا لأول مكان: ${term(pathOf(now.at))}.`, `cd alone takes us back to the first place: ${pathOf(now.at)}.`);
    if (c.op === 'touch') return made.length > 1 ? say(`اتعمل ملفين فاضيين جنب بعض: ${all}.`, `Two empty files are made beside each other: ${all}.`) : one ? say(`اتعمل ملف فاضي اسمه ${one}.`, `An empty file called ${one} is made.`) : now.wrong.length ? '' : say('الاسم موجود قبل كده، فاتغيّر تاريخه بس.', 'The name is there already, so only its date changes.');
    if (two) return now.made[1]!.startsWith(`${now.made[0]!}/`) ? say(`اتعمل مجلد ${one} وجواه ${two}، بأمر واحد.`, `The folder ${one} is made with ${two} inside it, in one command.`) : say(`اتعمل مجلدين جنب بعض: ${all}.`, `Two folders are made beside each other: ${all}.`);
    if (one) return made[0]!.includes(' ') ? say(`اتعمل مجلد واحد اسمه ${one}، والمسافة جزء من اسمه.`, `One folder is made, called ${one}. The space is part of its name.`) : c.name === 'a/b' ? say(`اتعمل مجلد ${one} جوه ${term('a')}.`, `The folder ${one} is made inside a.`) : say(`اتعمل مجلد واحد: ${one}.`, `One folder is made: ${one}.`);
    return now.wrong.length ? '' : say(`المجلد موجود قبل كده، و${term('-p')} ما بتعتبرش ده خطأ.`, 'The folder is there already, and -p does not call that an error.');
  };
  const caption = (i: number) => {
    if (i > 0) return [did(commands[i - 1]!, moments[i - 1]!, moments[i]!), failed(commands[i - 1]!, moments[i]!), alone && built(moments[i]!.root) && say('وكده شجرتك زي الرسمة.', 'Your tree is like the drawing now.')].filter(Boolean).join(' ');
    return alone ? say('دورك: المكان فاضي، والرسمة قدامك. ابنيها أمر ورا أمر.', 'Your turn: the place is empty and the drawing is in front of you. Build it, one command after the other.')
      : commands.length ? say(`إحنا واقفين في ${term(pathOf(HOME))} والمكان فاضي. أول أمر هيتنفّذ: ${shown(commands[0]!)}.`, `We stand in ${pathOf(HOME)}, and it is empty. The first command to run is ${textOf(commands[0]!)}.`) : say(`إحنا واقفين في ${term(pathOf(HOME))} والمكان فاضي. ركّب أمر واضغط تنفيذ.`, `We stand in ${pathOf(HOME)}, and it is empty. Put a command together and press Run.`);
  };
  const why = (i: number) => {
    const c = commands[i - 1];
    if (!c) return say(`السطر بيقول: المستخدم، وبعده اسم الجهاز، وآخر كلمة هي المجلد اللي واقفين فيه. وعلامة ${term('$')} معناها مستخدم عادي.`, 'The prompt tells the user, then the machine, and its last word is the folder where we stand. The sign $ means an ordinary user.');
    if (c.op === 'pwd') return say(`${term('pwd')} بيعرض المسار بس، فالشجرة ما بتتغيّرش.`, 'pwd only shows the path, so the tree does not change.');
    if (c.op.startsWith('cd')) return say(`${term('cd')} بتدوّر على الاسم في المكان اللي واقفين فيه بس. ${term('cd ..')} بترجع خطوة، و${term('cd')} لوحدها بترجع لأول مكان.`, 'cd looks for the name only where we stand. cd .. goes back one step, and cd alone goes to the first place.');
    if (writes(c.op)) return moments[i]!.wrote?.old.length ? c.op === 'cat >' ? say('علامة واحدة بتمسح القديم الأول، وبعدين تكتب.', 'One sign clears the old lines first, and then writes.') : say('علامتين بيسيبوا القديم، ويكتبوا بعده.', 'Two signs keep the old lines, and write after them.') : say(`${term('cat')} مع العلامة بتعمل الملف لو مش موجود. وعلى جهازك بتخلّص الكتابة بـ ${term('ctrl+d')}.`, 'cat with the sign makes the file if it is not there. On your own machine you end the writing with ctrl+d.');
    if (c.name === 'a/b') return c.op === 'mkdir -p' ? say(`علامة ${term('/')} معناها «وجواه». و${term('-p')} بتعمل المجلد الناقص في الطريق.`, 'The sign / means “and inside it”. -p makes the folder that is missing on the way.') : say(`علامة ${term('/')} معناها «وجواه»، فلازم ${term('a')} يكون موجود الأول.`, 'The sign / means “and inside it”, so a has to be there first.');
    if (c.name === '"a b"') return say('اللي بين علامتين التنصيص اسم واحد، حتى لو فيه مسافة.', 'What stands between quotes is one name, even with a space in it.');
    if (c.name === 'a b') return say('المسافة بتفصل بين اسمين، وكل اسم بيتعمل لوحده.', 'A space parts two names, and each is made by itself.');
    return c.op === 'touch' ? say(`${term('touch')} بيعمل ملف فاضي في المكان اللي واقفين فيه. المجلد بيتعمل بـ ${term('mkdir')}.`, 'touch makes an empty file where we stand. A folder is made with mkdir.') : say(`${term('mkdir')} بيعمل المجلد في المكان اللي واقفين فيه.`, 'mkdir makes the folder where we stand.');
  };

  const ask = (list: Command[], i: number): Guess | null => {
    const c = list[i];
    if (!c || i >= asked) return null;
    const [before, now] = run(list).slice(i, i + 2) as [Moment, Moment];
    const error = now.wrong.length > 0, up = before.at.slice(0, -1);
    const among = (question: string, choices: string[], right: string): Guess | null => { const options = [...new Set(choices)]; return options.length > 1 ? { ask: question, options, right: options.indexOf(right) } : null; };
    if (c.op.startsWith('mkdir')) {
      const oops = say('خطأ', 'An error'), many = now.made.length;
      // Half done, or nothing to do: none of the three answers says that.
      return error === many > 0 ? null : among(say(`${shown(c)}: هيطلع كام مجلد؟`, `${textOf(c)}: how many folders does it make?`), [number(1), number(2), oops], error ? oops : number(many));
    }
    if (c.op.startsWith('cd')) {
      const stay = say('خطأ، وهنفضل مكاننا', 'An error, and we stay');
      const places = c.name ? [[...before.at, c.name.replaceAll('"', '')], up] : [before.at, up, HOME];
      return among(say(`${shown(c)}: هنبقى واقفين فين؟`, `${textOf(c)}: where do we stand then?`), [...places.map(pathOf).sort((a, b) => a.length - b.length).map(term), ...(c.name ? [stay] : [])], error ? stay : term(pathOf(now.at)));
    }
    if (c.op === 'pwd') return among(say(`${shown(c)}: هيطلع إيه؟`, `${textOf(c)}: what does it show?`), [wordOf(now.at), pathOf(now.at), pathOf(up)].map(term), term(pathOf(now.at)));
    if (!now.wrote?.old.length) return null;
    const { old, lines } = now.wrote, told = (all: string[]) => all.map(term).join(say(' وتحتها ', ', then '));
    return among(say(`${shown(c)} وكتبنا ${term(c.line!)}: هيبقى في الملف إيه؟`, `${textOf(c)}, and we write ${c.line}: what is in the file then?`), [old, [c.line!], [...old, c.line!]].map(told), told(lines));
  };

  const begin = (next: Start) => { setStart(next); setCommands(next === 'alone' || next === 'own' ? [] : CASES[next]); setStep(0); setAsked(MOST); };
  const change = (list: Command[], to: number) => { if (!alone) setStart('own'); setCommands(list); setStep(to); };
  // Whoever guesses stands before the new command and is asked. Anyone else sees at once what it did.
  const execute = (asks: boolean) => { const list = [...commands, draft]; change(list, asks && ask(list, commands.length) ? commands.length : list.length); };
  const takeOff = (asks: boolean) => { if (asks) setAsked(Math.min(asked, commands.length - 1)); change(commands.slice(0, -1), commands.length - 1); };
  const typedLine = (c: Command) => (c.line ? <>{' '}<CornerDownLeft size={14} aria-hidden className="mx-1 inline-block shrink-0 align-[-0.15em]" />{c.line}</> : null);
  return (
    <Player work id="shell-tree" title={say('ابني الشجرة بالأوامر', 'Build the tree with commands')} step={step} total={commands.length + 1} onStep={setStep} caption={caption} why={why} guess={(i) => ask(commands, i)} mark={(i) => (i === 0 ? say('قبل أول أمر', 'Before') : textOf(commands[i - 1]!))}
      view={(i, still) => (
        <div className="grid grid-cols-1 gap-3">
          {still || !commands.length ? null : <ol dir="ltr" aria-label={say('الأوامر', 'The commands')} className="flex flex-wrap gap-1.5">{commands.map((c, n) => <li key={n} className="max-w-full"><button type="button" onClick={() => setStep(n + 1)} aria-current={n === i - 1 ? 'step' : undefined} className={cx('tap rounded-control px-3 py-1 text-start text-micro transition-colors duration-(--motion-base)', n === i - 1 ? 'bg-primary text-on-primary' : n < i ? 'bg-primary-soft text-on-primary-soft' : 'well text-muted')}><span className="sr-only">{say('بعد', 'After')} </span><code>{textOf(c)}{typedLine(c)}</code></button></li>)}</ol>}
          <Screen now={moments[i]!} {...(i > 0 && { command: commands[i - 1]!, before: moments[i - 1]! })} />
          <div className={cx('grid gap-3', alone ? 'grid-cols-[repeat(auto-fit,minmax(min(13rem,100%),1fr))]' : 'grid-cols-1')}>
            {alone ? <Tree seen label={say('الرسمة المطلوبة', 'The drawing to build')} item={GOAL} /> : null}
            <Tree seen={alone} label={say('الشجرة اللي معانا', 'The tree we have')} item={moments[i]!.root} now={moments[i]!} still={still} />
          </div>
          {alone ? <Lamp on={built(moments[i]!.root)}>{built(moments[i]!.root) ? say('زي الرسمة بالظبط', 'Just like the drawing') : say('لسه مش زي الرسمة', 'Not like the drawing yet')}</Lamp> : null}
        </div>
      )}
      extra={(asks) => (
        <div className="grid grid-cols-1 gap-4">
          <SelectField label={say('ابدأ بـ', 'Start with')} value={start} onChange={(e) => begin(e.target.value as Start)}>
            <option value="space">{say(`${term('mkdir')} بمسافة، وبعدها بتنصيص`, 'mkdir with a space, then with quotes')}</option><option value="inside">{say(`${term('mkdir -p')} و${term('cd')} و${term('pwd')}`, 'mkdir -p, cd and pwd')}</option>
            <option value="keep">{say(`${term('cat >')} وبعدها ${term('cat >>')}`, 'cat > and then cat >>')}</option><option value="clear">{say(`${term('cat >')} مرتين`, 'cat > twice')}</option>
            <option value="alone">{say('رسمة تبنيها لوحدك', 'A drawing to build alone')}</option><option value="own">{say('مكان فاضي وأوامر من عندك', 'An empty place and your own commands')}</option>
          </SelectField>
          <Chips label={say('الأمر', 'The command')} items={OPS} value={op} onPick={setOp} />
          {name !== undefined ? <Chips label={say('الاسم', 'The name')} items={names} value={name} onPick={setWanted} none={say('من غير اسم', 'No name')} /> : null}
          {writes(op) ? <Chips label={say('السطر اللي هنكتبه', 'The line to write')} items={LINES} value={line} onPick={setLine} /> : null}
          {full ? <Notice live>{say(`كده ${number(MOST)} أوامر، ودول كفاية لشجرة واحدة. شيل آخر أمر، أو اختار بداية جديدة.`, `That is ${MOST} commands, enough for one tree. Take the last one off, or choose a new start.`)}</Notice> : <p dir="ltr" className="well px-4 py-2.5 text-small"><code className="font-semibold">{textOf(draft)}{typedLine(draft)}</code></p>}
          <div className="flex flex-wrap gap-2">
            <Button disabled={full} icon={<Play size={18} aria-hidden className="rtl:-scale-x-100" />} onClick={() => execute(asks)}>{say('تنفيذ', 'Run')}</Button>
            <Button look="quiet" disabled={!commands.length} icon={<Undo2 size={18} aria-hidden />} onClick={() => takeOff(asks)}>{say('شيل آخر أمر', 'Take the last one off')}</Button>
          </div>
        </div>
      )} />
  );
}
