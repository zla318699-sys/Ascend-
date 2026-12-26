import * as m from 'motion/react-m';
import { Check, CircleSlash, CornerDownLeft, File, Folder as FolderIcon, HardDrive, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented, Switch as Toggle } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { SelectField, TextField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { box, DataTable, term, useSay, PICK } from './parts';
import { DISK, effective, overNetwork, relative, RIGHTS, roundRobin, textOf, walk, type Folder, type Job, type Right, type Rule, type Slice } from './windows';

const HOME = ['C:', 'Users', 'Sara', 'Documents'];
const key = (path: string[]) => path.join('\\').toLowerCase();
/** A path in a sentence may take a new line after a stroke, and never in the middle of a name. */
const shown = (path: string) => path.replaceAll('\\', '\\\u200b');
const written = (path: string[]) => shown(textOf(path));

function Tree({ folder, path, at, way, onPick }: { folder: Folder; path: string[]; at: string; way: ReadonlySet<string>; onPick: (path: string[]) => void }) {
  const here = key(path) === at;
  const Icon = path.length === 1 ? HardDrive : folder.inside ? FolderIcon : File;
  return (
    <li>
      <button type="button" aria-current={here ? 'location' : undefined} onClick={() => onPick(path)} className={cx('tap flex w-full items-center gap-2 rounded-[0.6rem] px-2 text-start text-small transition-colors duration-(--motion-calm)', here ? 'bg-accent font-semibold text-on-accent' : way.has(key(path)) ? 'bg-accent-soft text-on-accent-soft' : 'hover:bg-sunken')}><Icon size={17} aria-hidden className="shrink-0" /><span className="whitespace-nowrap">{folder.name}</span></button>
      {folder.inside && folder.inside.length > 0 ? <ul className="ms-3.5 border-s border-line-strong ps-2">{folder.inside.map((f) => <Tree key={f.name} folder={f} path={[...path, f.name]} at={at} way={way} onPick={onPick} />)}</ul> : null}
    </li>
  );
}

/** A path read one word at a time, on a real tree. Pressing a file writes the shortest way to it. */
export function PathWalk() {
  const say = useSay();
  const [from, setFrom] = useState('documents');
  const [draft, setDraft] = useState('..\\Desktop\\plan.xlsx');
  const [path, setPath] = useState('..\\Desktop\\plan.xlsx');
  const [step, setStep] = useState(0);
  const start = from === 'root' ? ['C:'] : from === 'public' ? ['C:', 'Users', 'Public'] : HOME;
  const steps = walk(start, path);
  const at = Math.min(step, steps.length);
  const place = (i: number) => (i === 0 ? start : steps[i - 1]!.at);
  const caption = (i: number) => {
    if (i === 0) return say(`إحنا واقفين في ${term(written(start))}، والمسار المكتوب ${term(shown(path))}.`, `We stand in ${written(start)}, and the path is ${shown(path)}.`);
    const s = steps[i - 1]!;
    return { root: say('المسار بادئ من أول القرص، فمكاننا الحالي مش مهم. ده مسار مطلق.', 'The path starts at the top of the disk, so where we stand does not matter. It is an absolute path.'), up: say(`${term('..')} يعني المجلد اللي فوق: ${term(written(s.at))}.`, `.. means the folder above: ${written(s.at)}.`), stay: say(`${term('.')} يعني نفس المجلد، فما اتحركناش.`, '. means this same folder, so nothing moves.'),
      down: say(`دخلنا ${term(s.word)}.`, `We go into ${s.word}.`), lost: say(`مفيش ${term(s.word)} جوه ${term(written(s.at))}. ده سبب رسالة The system cannot find the path specified.`, `There is no ${s.word} inside ${written(s.at)}. That is what “The system cannot find the path specified” means.`), top: say('إحنا في أول القرص، ومفيش حاجة فوقه.', 'This is the top of the disk, and nothing is above it.') }[s.kind];
  };
  const pick = (to: string[]) => { const way = relative(start, to); setDraft(way); setPath(way); setStep(walk(start, way).length); };
  const run = (text: string) => { setPath(text); setStep(0); };
  return (
    <Player id="paths" title={say('المسار كلمة كلمة', 'A path, word by word')} step={at} total={steps.length + 1} onStep={setStep} caption={caption} mark={(i) => (i === 0 ? say('مكانا', 'Here') : steps[i - 1]!.word)}
      guess={(i): Guess | null => { const next = steps[i]; if (!next || next.kind === 'lost') return null; const now = place(i); const options = [...new Set([textOf(next.at), textOf(now), textOf(now.slice(0, Math.max(1, now.length - 1)))])]; return options.length < 2 ? null : { ask: say(`بعد ${term(next.word)} هنبقى فين؟`, `Where are we after ${next.word}?`), options, right: 0 }; }}
      why={() => say('المسار المطلق بيبدأ من القرص وبيشتغل من أي مكان. المسار النسبي بيبدأ من المجلد الحالي، فبيتغيّر معناه لو وقفت في مكان تاني.', 'An absolute path starts at the disk and works from anywhere. A relative one starts at the current folder, so it means something else from another place.')}
      view={(i) => (
        <div className="grid grid-cols-1 gap-3" dir="ltr">
          <p className="well flex min-h-12 flex-wrap items-center gap-1 px-4 py-2 font-mono text-small">{steps.map((s, n) => <span key={n} className={cx('rounded-[0.4rem] px-1.5 py-0.5 transition-colors duration-(--motion-calm)', n === i - 1 ? 'bg-accent text-on-accent' : n < i ? '' : 'text-muted')}>{s.word}{n < steps.length - 1 && !s.word.endsWith('\\') ? '\\' : ''}</span>)}</p>
          <div className="overflow-x-auto"><ul className="grid w-max min-w-full">{<Tree folder={DISK} path={['C:']} at={key(place(i))} way={new Set(Array.from({ length: i }, (_, n) => key(place(n))))} onPick={pick} />}</ul></div>
        </div>
      )}
      extra={(
        <form className="grid items-end gap-3 sm:grid-cols-[1fr_1.4fr_auto]" onSubmit={(e) => { e.preventDefault(); run(draft); }}>
          <SelectField label={say('واقف في', 'Standing in')} value={from} onChange={(e) => { setFrom(e.target.value); setStep(0); }}><option value="documents">Documents</option><option value="public">Public</option><option value="root">C:\</option></SelectField>
          <TextField label={say('المسار', 'The path')} dir="ltr" spellCheck={false} className="font-mono" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Button type="submit" look="quiet" icon={<CornerDownLeft size={18} aria-hidden />} disabled={!draft.trim()}>{say('روح', 'Go')}</Button>
        </form>
      )} />
  );
}

const TINT = ['var(--primary)', 'var(--accent)', 'var(--secondary)'];
/** Three programs and one processor. Each gets a short turn, and what is not done waits again. */
export function Processes() {
  const say = useSay();
  const { number } = useI18n();
  const [turn, setTurn] = useState<'1' | '2' | '4'>('2');
  const [jobs, setJobs] = useState<Job[]>([{ id: 'Word', needs: 5, arrives: 0 }, { id: 'Chrome', needs: 3, arrives: 0 }, { id: 'Zoom', needs: 4, arrives: 1 }]);
  const [step, setStep] = useState(0);
  const slices = useMemo(() => roundRobin(jobs, Number(turn)), [jobs, turn]);
  const at = Math.min(step, slices.length);
  const total = slices.at(-1)!.at;
  // Before anything runs there is only the line, so whoever guesses is asked about the first turn as well.
  const moment = (i: number): Slice => (i === 0 ? { at: 0, run: null, ready: jobs.filter((j) => j.arrives === 0).map((j) => j.id), left: Object.fromEntries(jobs.map((j) => [j.id, j.needs])), done: [] } : slices[i - 1]!);
  const caption = (i: number) => {
    const s = moment(i);
    if (i === 0) return say(`${term(s.ready.join(' , '))} جاهزين ومستنيين، والمعالج لسه فاضي. اللي جه الأول بياخد أول دور.`, `${s.ready.join(', ')} are ready and wait, and the processor is still idle. Who came first has the first turn.`);
    if (i === slices.length) return say(`كله خلص عند الثانية ${number(s.at)}. ترتيب الانتهاء: ${term(s.done.join(' , '))}.`, `All done at second ${s.at}. They finished in this order: ${s.done.join(', ')}.`);
    if (!s.run) return say('مفيش حاجة جاهزة، فالمعالج فاضي.', 'Nothing is ready, so the processor is idle.');
    const time = Math.min(Number(turn), s.left[s.run]!);
    return say(`${term(s.run)} شغّال ${number(time)} ثانية، ${s.left[s.run]! > time ? `وبعدها يرجع آخر الطابور، وباقي له ${number(s.left[s.run]! - time)}` : 'وبعدها يخلص'}. ${s.ready.length ? `مستني: ${term(s.ready.join(' , '))}.` : ''}`, `${s.run} runs for ${time} s, ${s.left[s.run]! > time ? `then goes to the back of the line with ${s.left[s.run]! - time} left` : 'then it is done'}. ${s.ready.length ? `Waiting: ${s.ready.join(', ')}.` : ''}`);
  };
  return (
    <Player id="processes" title={say('كذا برنامج ومعالج واحد', 'Several programs, one processor')} step={at} total={slices.length + 1} onStep={setStep} caption={caption} mark={(i) => (i === 0 ? say('قبل البداية', 'Before') : moment(i).run ?? '—')}
      guess={(i) => { const next = slices[i]; if (!next?.run) return null; return { ask: say('مين عليه الدور؟', 'Whose turn is next?'), options: jobs.map((j) => j.id), right: jobs.findIndex((j) => j.id === next.run) }; }}
      why={() => say('الحالات تلاتة: Running على المعالج، وReady مستني دوره، وWaiting مستني حاجة زي القرص. الدور القصير بيخلّي كل البرامج تستجيب، بس التبديل نفسه بياخد وقت.', 'There are three states: running on the processor, ready for a turn, and waiting for something such as the disk. A short turn keeps every program answering, but switching costs time as well.')}
      view={(i) => {
        const s = moment(i);
        return (
          <div className="grid gap-4">
            <div className="grid grid-cols-[auto_1fr] items-center gap-3">
              <div className={cx(box, 'size-24 border-2', s.run ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line-strong text-muted')}><span className="text-micro">CPU</span><strong><bdi>{s.run ?? say('فاضي', 'idle')}</bdi></strong></div>
              <div className="grid gap-1"><span className="text-small text-muted">{say('الطابور (Ready)', 'The line (Ready)')}</span><ul className="flex min-h-12 flex-wrap gap-2">{s.ready.map((r) => <m.li key={r} layout className="grid place-items-center rounded-control border-2 border-line-strong bg-raised px-4 text-small font-semibold"><bdi>{r}</bdi></m.li>)}{s.ready.length === 0 ? <li className="grid place-items-center text-small text-muted">{say('مفيش حد', 'Nobody')}</li> : null}</ul></div>
            </div>
            <div className="grid gap-1.5">{jobs.map((j, n) => (
              <div key={j.id} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-3 text-small"><bdi className="font-semibold">{j.id}</bdi>
                <span className="well relative block h-7 overflow-hidden rounded-[0.5rem]">{slices.slice(0, Math.max(0, i - 1)).map((x, k) => (x.run === j.id ? <span key={k} className="grow-in absolute inset-y-1 rounded-[0.3rem]" style={{ insetInlineStart: `${(x.at / total) * 100}%`, width: `calc(${((slices[k + 1]!.at - x.at) / total) * 100}% - 2px)`, background: TINT[n] }} /> : null))}</span>
                <span className="text-end tabular-nums">{s.left[j.id] === 0 ? <Check size={18} aria-label={say('خلص', 'Done')} className="ms-auto text-success-text" /> : number(s.left[j.id]!)}</span></div>
            ))}</div>
            <p className="text-center text-small text-muted">{say(`الثانية ${number(s.at)}`, `Second ${s.at}`)}</p>
          </div>
        );
      }}
      extra={(
        <div className="grid gap-4 sm:grid-cols-2">
          <Segmented label={say('طول الدور (ثانية)', 'Length of a turn (seconds)')} value={turn} onChange={(v) => { setTurn(v); setStep(0); }} options={(['1', '2', '4'] as const).map((value) => ({ value, label: number(Number(value)) }))} />
          <div className="grid grid-cols-3 gap-2">{jobs.map((j) => <SelectField key={j.id} label={say(`${j.id} محتاج`, `${j.id} needs`)} value={j.needs} onChange={(e) => { setJobs((list) => list.map((x) => (x.id === j.id ? { ...x, needs: Number(e.target.value) } : x))); setStep(0); }}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{number(n)}</option>)}</SelectField>)}</div>
        </div>
      )} />
  );
}

/** Who may do what to one folder. The learner sets the rules, and the walk through them shows which one decided. */
export function Permissions() {
  const say = useSay();
  const [groups, setGroups] = useState<string[]>(['Students']);
  const [rules, setRules] = useState<Rule[]>([{ who: 'Students', kind: 'allow', right: 'read', inherited: true }, { who: 'Editors', kind: 'allow', right: 'write', inherited: false }, { who: 'Sara', kind: 'deny', right: 'write', inherited: false }]);
  const [remote, setRemote] = useState(false);
  const [share, setShare] = useState<Right>('read');
  const [step, setStep] = useState(0);
  const all = ['Sara', ...groups];
  const local = effective(all, rules);
  const final = remote ? overNetwork(local, share) : local;
  const names: Record<Right, [string, string]> = { read: ['يقرا', 'Read'], write: ['يعدّل', 'Change'], full: ['يتحكم بالكامل', 'Full control'] };
  const said = (r: Rule) => `${r.kind === 'deny' ? 'Deny' : 'Allow'} ${r.right} (${r.who}${r.inherited ? ', inherited' : ''})`;
  const caption = (i: number) => {
    if (i === 0) return say(`المستخدمة ${term('Sara')} في مجموعات: ${groups.length ? term(groups.join(' , ')) : 'مفيش'}. هنشوف مين من القواعد بيتكلم عنها.`, `The user Sara is in these groups: ${groups.length ? groups.join(', ') : 'none'}. Let us see which rules speak of her.`);
    const v = final[i - 1]!;
    const here = local[i - 1]!;
    if (here.may && !v.may) return say(`${names[v.right][0]}: الصلاحيات المحلية تسمح، بس صلاحية المشاركة أضيق، فالإجابة لأ.`, `${names[v.right][1]}: the local rules allow it, but the share is narrower, so the answer is no.`);
    return v.by ? say(`${names[v.right][0]}: ${v.may ? 'أيوه' : 'لأ'}، واللي حسمها ${term(said(v.by))}.`, `${names[v.right][1]}: ${v.may ? 'yes' : 'no'}. What decides is ${said(v.by)}.`) : say(`${names[v.right][0]}: لأ. مفيش قاعدة بتسمح، واللي مش مسموح ممنوع.`, `${names[v.right][1]}: no. No rule allows it, and what is not allowed is refused.`);
  };
  return (
    <Player id="permissions" title={say('مين مسموح له بإيه؟', 'Who may do what?')} step={step} total={RIGHTS.length + 1} onStep={setStep} caption={caption} mark={(i) => (i === 0 ? say('المستخدم', 'The user') : say(...names[RIGHTS[i - 1]!]))}
      guess={(i) => (i < RIGHTS.length ? { ask: say(`${term('Sara')} تقدر ${names[RIGHTS[i]!][0].replace('ي', 'ت')}؟`, `May Sara: ${names[RIGHTS[i]!][1].toLowerCase()}?`), options: [say('أيوه', 'Yes'), say('لأ', 'No')], right: final[i]!.may ? 0 : 1 } : null)}
      why={() => say('الترتيب: المنع المباشر، فالسماح المباشر، فالمنع الموروث، فالسماح الموروث. وعلى الشبكة بناخد الأضيق بين NTFS والمشاركة.', 'The order is: direct deny, direct allow, inherited deny, inherited allow. Over a network, the narrower of NTFS and the share counts.')}
      view={(i) => (
        <div className="grid gap-4">
          <DataTable caption={<bdi>D:\Grades</bdi>} columns={[{ key: 'who', label: say('مين', 'Who') }, { key: 'kind', label: say('النوع', 'Kind') }, { key: 'right', label: say('الصلاحية', 'Right') }, { key: 'from', label: say('المصدر', 'Source') }]} rows={rules.map((r) => [r.who, r.kind === 'deny' ? 'Deny' : 'Allow', r.right, r.inherited ? say('موروثة', 'Inherited') : say('مباشرة', 'Direct')])} dim={(r) => i > 0 && !all.includes(rules[r]!.who)} hot={(r) => i > 0 && final[i - 1]!.by === rules[r]} />
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(4.25rem,100%),1fr))] gap-2">{final.map((v, n) => { const seen = n < i; return <li key={v.right} className={cx('grid justify-items-center gap-1 rounded-control border-2 px-2 py-3 text-center text-small transition-colors duration-(--motion-calm)', !seen ? 'border-line text-muted' : v.may ? 'border-success bg-success-soft text-success-text' : 'border-error bg-error-soft text-error-text')}>{seen ? v.may ? <Check size={22} aria-hidden /> : <X size={22} aria-hidden /> : <CircleSlash size={22} aria-hidden className="opacity-40" />}<strong>{say(...names[v.right])}</strong><span className="sr-only">{seen ? (v.may ? say('مسموح', 'Allowed') : say('ممنوع', 'Refused')) : ''}</span></li>; })}</ul>
        </div>
      )}
      extra={(
        <div className="grid gap-4">
          <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-1"><legend className="mb-1 text-small font-semibold">{say('مجموعات Sara', 'Groups of Sara')}</legend>{['Students', 'Editors'].map((g) => <label key={g} className="tap inline-flex items-center gap-2 text-small"><input type="checkbox" className="size-5 accent-(--primary)" checked={groups.includes(g)} onChange={() => setGroups((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]))} /><bdi>{g}</bdi></label>)}</fieldset>
          <div className="grid gap-2">{rules.map((r, n) => (
            <div key={r.who} className="flex flex-wrap items-end gap-2"><bdi className="w-20 self-center font-semibold">{r.who}</bdi>
              <div className={PICK}><SelectField label={say('النوع', 'Kind')} value={r.kind} onChange={(e) => setRules((list) => list.map((x, k) => (k === n ? { ...x, kind: e.target.value as Rule['kind'] } : x)))}><option value="allow">Allow</option><option value="deny">Deny</option></SelectField></div>
              <div className={PICK}><SelectField label={say('الصلاحية', 'Right')} value={r.right} onChange={(e) => setRules((list) => list.map((x, k) => (k === n ? { ...x, right: e.target.value as Right } : x)))}>{RIGHTS.map((x) => <option key={x}>{x}</option>)}</SelectField></div></div>
          ))}</div>
          <div className="grid items-end gap-3 sm:grid-cols-2"><Toggle label={say('داخلة من جهاز تاني على الشبكة', 'Coming in from another computer')} checked={remote} onChange={setRemote} />{remote ? <SelectField label={say('صلاحية المشاركة', 'Share permission')} value={share} onChange={(e) => setShare(e.target.value as Right)}>{RIGHTS.map((x) => <option key={x}>{x}</option>)}</SelectField> : null}</div>
        </div>
      )} />
  );
}
