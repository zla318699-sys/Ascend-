import { useMemo, useState } from 'react';
import { KeyRound, Link2, Lock } from 'lucide-react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented, Switch as Toggle } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { SelectField, TextArea } from '@/ui/field';
import { Player, type Guess } from '../player';
import { askBank, bank, partial, repeats, split, toTables, transitive, type Beat, type Depends, type Entity, type Made, type Relation, type Sheet, type Story } from './design';
import { join } from './models';
import { DataTable, term, useSay } from './parts';
import { answerOf, runSql, SqlError, type Stage, type StageId, type Table } from './sql';

export function SqlJoin() {
  const say = useSay();
  const students = useMemo(() => [{ name: say('سارة', 'Sara'), dept: 1 }, { name: say('علي', 'Ali'), dept: 2 }, { name: say('منى', 'Mona'), dept: null }], [say]);
  const departments = useMemo(() => [{ id: 1, title: say('شبكات', 'Networks') }, { id: 2, title: say('برمجة', 'Programming') }, { id: 3, title: say('صيانة', 'Maintenance') }], [say]);
  const [kind, setKind] = useState<'inner' | 'left'>('inner');
  const [step, setStep] = useState(0);
  const rows = join(students, departments, kind);
  const at = (i: number) => (i === 0 ? null : students[i - 1] ?? null);
  const match = (i: number) => departments.find((d) => d.id === at(i)?.dept);
  const caption = (i: number) => {
    const s = at(i);
    const d = match(i);
    return !s ? say('هنمشي على صفوف الطلاب واحد واحد، وندوّر على القسم المطابق.', 'We go through the students one by one and look for the matching department.')
      : d ? say(`${s.name}: رقم القسم ${s.dept}، ولقيناه في الجدول التاني: ${d.title}. الصف دخل النتيجة.`, `${s.name} has department ${s.dept}, and it exists: ${d.title}. The row enters the result.`)
        : kind === 'left' ? say(`${s.name} من غير قسم. LEFT JOIN بيحتفظ بالصف ويحط NULL.`, `${s.name} has no department. LEFT JOIN keeps the row and writes NULL.`) : say(`${s.name} من غير قسم، وINNER JOIN بيسيب الصف بره.`, `${s.name} has no department, and INNER JOIN leaves the row out.`);
  };
  const guess = (i: number): Guess | null => {
    const s = students[i];
    if (!s) return null;
    return { ask: say(`${s.name}: الصف هيدخل النتيجة؟`, `${s.name}: does the row enter the result?`), options: [say('أيوه، ومعاه القسم', 'Yes, with the department'), say('أيوه، ومعاه NULL', 'Yes, with NULL'), say('لأ', 'No')], right: s.dept !== null ? 0 : kind === 'left' ? 1 : 2 };
  };
  return (
    <Player id="sql-join" title="JOIN" step={step} total={students.length + 1} onStep={setStep} caption={caption} guess={guess} mark={(i) => at(i)?.name ?? say('البداية', 'Start')}
      why={() => say('INNER بياخد اللي ليه مقابل في الجدولين. LEFT بياخد كل صفوف الجدول الأول، واللي مالوش مقابل بيتملي NULL.', 'INNER takes what matches in both tables. LEFT takes every row of the first, and fills what has no match with NULL.')}
      extra={<Segmented label={say('نوع الربط', 'Join type')} hideLabel value={kind} onChange={setKind} options={[{ value: 'inner', label: <bdi>INNER JOIN</bdi> }, { value: 'left', label: <bdi>LEFT JOIN</bdi> }]} />}
      view={(i) => (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <DataTable caption={<bdi>students</bdi>} columns={[{ key: 'name' }, { key: 'dept_id' }]} rows={students.map((s) => [s.name, s.dept])} hot={(r) => students[r] === at(i)} />
            <DataTable caption={<bdi>departments</bdi>} columns={[{ key: 'id' }, { key: 'title' }]} rows={departments.map((d) => [d.id, d.title])} hot={(r) => departments[r] === match(i)} />
          </div>
          <DataTable caption={say('النتيجة', 'Result')} columns={[{ key: 'name' }, { key: 'title' }]} rows={students.slice(0, i).flatMap((s) => rows.filter(([name]) => name === s.name))} empty={say('لسه فاضية', 'Still empty')} />
        </div>
      )} />
  );
}

const useSchool = (): Table[] => {
  const say = useSay();
  return useMemo(() => [
    { name: 'students', columns: ['id', 'name', 'dept_id'], rows: [[1, say('سارة', 'Sara'), 1], [2, say('علي', 'Ali'), 2], [3, say('منى', 'Mona'), null], [4, say('عمر', 'Omar'), 1]] },
    { name: 'departments', columns: ['id', 'title'], rows: [[1, say('شبكات', 'Networks')], [2, say('برمجة', 'Programming')], [3, say('صيانة', 'Maintenance')]] },
    { name: 'grades', columns: ['student_id', 'course', 'mark'], rows: [[1, 'SQL', 90], [1, 'VB', 70], [2, 'SQL', 60], [4, 'VB', 85], [4, 'SQL', null]] },
  ], [say]);
};
const QUERIES = {
  where: 'SELECT name\nFROM students\nWHERE dept_id = 1',
  join: 'SELECT s.name, d.title\nFROM students s\nLEFT JOIN departments d ON s.dept_id = d.id\nORDER BY s.name',
  group: 'SELECT course, COUNT(mark) AS marks, AVG(mark) AS average\nFROM grades\nGROUP BY course\nHAVING COUNT(mark) > 1\nORDER BY average DESC',
  null: 'SELECT name\nFROM students\nWHERE dept_id <> 1',
} as const;

/** A query to write, carried out part by part in the order a database reasons in. */
export function SqlLab() {
  const say = useSay();
  const { number } = useI18n();
  const school = useSchool();
  const [draft, setDraft] = useState<string>(QUERIES.group);
  const [query, setQuery] = useState<string>(QUERIES.group);
  const [step, setStep] = useState(0);
  const attempt = (text: string): { stages: Stage[]; error: SqlError | null } => { try { return { stages: runSql(text, school), error: null }; } catch (e) { if (e instanceof SqlError) return { stages: [], error: e }; throw e; } };
  const { stages } = useMemo(() => attempt(query), [query, school]); // eslint-disable-line react-hooks/exhaustive-deps -- attempt depends on school only
  const { error } = attempt(draft);
  const at = Math.min(step, stages.length - 1);
  const names: Record<StageId, [string, string]> = {
    from: ['ابدأ بالجدول كله.', 'Start with the whole table.'], join: ['وصّل كل صف بالصف اللي بيطابقه.', 'Join each row to the row that matches it.'], where: ['شيل الصفوف اللي مش محققة الشرط.', 'Take away the rows that do not meet the condition.'],
    group: ['اجمع الصفوف المتشابهة في مجموعات.', 'Put equal rows into groups.'], having: ['شيل المجموعات اللي مش محققة الشرط.', 'Take away the groups that do not meet the condition.'], select: ['اختار الأعمدة واحسب الدوال.', 'Pick the columns and work out the functions.'],
    distinct: ['شيل الصفوف المتكررة.', 'Take away repeated rows.'], order: ['رتّب النتيجة.', 'Sort the result.'], limit: ['خد العدد المطلوب بس.', 'Take only as many as asked.'],
  };
  const said = (e: SqlError) => ({
    syntax: e.word ? say(`في حاجة مش مظبوطة عند ${term(e.word)}.`, `Something is off at ${e.word}.`) : say('الاستعلام وقف قبل ما يكمل.', 'The query stops before it is complete.'), from: say('محتاج FROM واسم جدول.', 'It needs FROM and a table.'), table: say(`مفيش جدول اسمه ${term(e.word)}.`, `There is no table called ${e.word}.`),
    column: say(`مفيش عمود اسمه ${term(e.word)}.`, `There is no column called ${e.word}.`), ambiguous: say(`${term(e.word)} موجود في جدولين. اكتب اسم الجدول قبله.`, `${e.word} is in two tables. Put the table's name before it.`),
    group: e.word === 'WHERE' ? say('الدوال زي COUNT مكانها HAVING مش WHERE، لأن WHERE بيشتغل قبل التجميع.', 'Functions such as COUNT belong in HAVING, because WHERE works before the grouping.') : say(`${term(e.word)} لازم يكون في GROUP BY أو جوه دالة.`, `${e.word} must be in GROUP BY or inside a function.`),
  }[e.kind]);
  if (stages.length === 0) return null;
  const guess = (i: number): Guess | null => {
    const next = stages[i + 1];
    if (!next || (next.id !== 'where' && next.id !== 'having')) return null;
    const right = next.count;
    const options = [...new Set([right, next.rows.length, Math.max(0, right - 1)])].sort((a, b) => a - b);
    return { ask: say(`كام صف هيفضل بعد ${term(next.text)}؟`, `How many rows are left after ${next.text}?`), options: options.map((n) => number(n)), right: options.indexOf(right) };
  };
  return (
    <Player work id="sql-lab" title={say('استعلام خطوة بخطوة', 'A query, step by step')} step={at} total={stages.length} onStep={setStep} mark={(i) => stages[i]!.id.toUpperCase()} guess={guess}
      caption={(i) => <><code dir="ltr" className="rounded-[0.4rem] bg-sunken px-1.5 py-0.5">{stages[i]!.text}</code> {say(...names[stages[i]!.id])} {say(`باقي ${number(stages[i]!.count)} صف.`, `${stages[i]!.count} rows left.`)}</>}
      why={(i) => ({ where: say('المقارنة مع NULL نتيجتها «مش معروف»، فالصف بيخرج. علشان كده بنستخدم IS NULL.', 'A comparison with NULL is “unknown”, so the row goes. That is why there is IS NULL.'), select: say('SELECT مكتوبة في الأول، بس بتتنفّذ بعد WHERE وGROUP BY. علشان كده WHERE ما بتعرفش الأسماء اللي بعد AS.', 'SELECT is written first but works after WHERE and GROUP BY. That is why WHERE does not know the names after AS.'), having: say('WHERE بتشيل صفوف قبل التجميع، وHAVING بتشيل مجموعات بعده.', 'WHERE removes rows before the grouping, HAVING removes groups after it.') } as Partial<Record<StageId, string>>)[stages[i]!.id] ?? null}
      view={(i) => (
        <div className="grid grid-cols-1 gap-3">
          <ol dir="ltr" className="flex flex-wrap gap-1.5">{stages.map((s, n) => <li key={n}><button type="button" onClick={() => setStep(n)} aria-current={n === i ? 'step' : undefined} className={cx('tap rounded-full px-3 font-mono text-micro transition-colors duration-(--motion-base)', n === i ? 'bg-primary text-on-primary' : n < i ? 'bg-primary-soft text-on-primary-soft' : 'well text-muted')}>{s.id === 'group' ? 'GROUP BY' : s.id === 'order' ? 'ORDER BY' : s.id.toUpperCase()}</button></li>)}</ol>
          <DataTable caption={say('الجدول بعد الخطوة دي', 'The table after this step')} columns={stages[i]!.columns.map((key) => ({ key }))} rows={stages[i]!.rows} dim={(r) => stages[i]!.gone.includes(r)} empty={say('مفيش صفوف', 'No rows')} />
        </div>
      )}
      extra={(
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!error) { setQuery(draft); setStep(0); } }}>
          <div className="flex flex-wrap gap-2">{(Object.keys(QUERIES) as (keyof typeof QUERIES)[]).map((q) => <button key={q} type="button" onClick={() => { setDraft(QUERIES[q]); setQuery(QUERIES[q]); setStep(0); }} className="clay tap rounded-full px-4 font-mono text-small" dir="ltr">{{ where: 'WHERE', join: 'LEFT JOIN', group: 'GROUP BY', null: 'NULL' }[q]}</button>)}</div>
          <TextArea label={say('الاستعلام', 'The query')} hint={say('الجداول: students، departments، grades. البيانات مثال من ASCEND.', 'Tables: students, departments, grades. The data is an example by ASCEND.')} dir="ltr" rows={6} spellCheck={false} className="font-mono text-small" value={draft} onChange={(e) => setDraft(e.target.value)} />
          {error ? <Notice tone="warning" live>{said(error)}</Notice> : null}
          <div className="flex flex-wrap items-center gap-3"><Button type="submit" look="quiet" disabled={Boolean(error) || draft === query}>{say('شغّل الاستعلام ده', 'Run this query')}</Button><span className="text-small text-muted">{say(`النتيجة: ${number(answerOf(stages).length)} صف`, `Result: ${answerOf(stages).length} rows`)}</span></div>
        </form>
      )} />
  );
}

/** One table of a design: its name, its keys and where they lead. */
function Made1({ table, hot }: { table: Made; hot: boolean }) {
  return (
    <div className={cx('min-w-0 overflow-hidden rounded-control border-2 transition-colors duration-(--motion-calm)', hot ? 'border-accent' : 'border-line-strong')} dir="ltr">
      <p className="bg-primary px-3 py-1.5 font-mono text-small font-semibold text-on-primary tiny:px-1 tiny:text-micro">{table.name}</p>
      <ul className="grid text-small tiny:text-micro">{table.columns.map((c) => <li key={c.name} className={cx('flex items-center gap-2 border-t border-line px-3 py-1.5 font-mono tiny:gap-1 tiny:px-1', c.role === 'fk' || c.role === 'both' ? 'bg-accent-soft text-on-accent-soft' : '')}>{c.role === 'pk' || c.role === 'both' ? <KeyRound size={14} aria-label="Primary Key" /> : c.role === 'fk' ? <Link2 size={14} aria-label="Foreign Key" /> : <span className="w-3.5" />}{c.name}{c.to ? <span className="ms-auto text-micro opacity-80">→ {c.to}</span> : null}</li>)}</ul>
    </div>
  );
}

const PAIRS = {
  department: { a: { name: 'departments', key: 'dept_id', others: ['title'] }, b: { name: 'students', key: 'student_id', others: ['name'] }, right: '1:N' },
  course: { a: { name: 'students', key: 'student_id', others: ['name'] }, b: { name: 'courses', key: 'course_id', others: ['title'] }, right: 'N:M' },
  card: { a: { name: 'students', key: 'student_id', others: ['name'] }, b: { name: 'cards', key: 'card_no', others: ['issued'] }, right: '1:1' },
} satisfies Record<string, { a: Entity; b: Entity; right: Relation }>;

/** From two things and how they relate to the tables that keep them. The learner reads the relation both ways first. */
export function ErdLab() {
  const say = useSay();
  const { comma } = useI18n();
  const [pair, setPair] = useState<keyof typeof PAIRS>('department');
  const [relation, setRelation] = useState<Relation>('1:N');
  const [step, setStep] = useState(0);
  const { a, b, right } = PAIRS[pair];
  const made = toTables(a, b, relation);
  const read = { department: [say('القسم الواحد فيه طلاب كتير', 'One department has many students'), say('والطالب الواحد في قسم واحد', 'and one student is in one department')], course: [say('الطالب الواحد بياخد مواد كتير', 'One student takes many courses'), say('والمادة الواحدة فيها طلاب كتير', 'and one course has many students')], card: [say('الطالب الواحد ليه بطاقة واحدة', 'One student has one card'), say('والبطاقة الواحدة لطالب واحد', 'and one card belongs to one student')] }[pair];
  const [left, rightEnd] = relation.split(':') as [string, string];
  const captions = [
    say(`عندنا كيانين: ${term(a.name)} و${term(b.name)}. كل واحد ليه مفتاح بيميّز كل صف فيه.`, `There are two entities: ${a.name} and ${b.name}. Each has a key that tells its rows apart.`),
    `${say('اقرا العلاقة من الناحيتين:', 'Read the relation both ways:')} ${read[0]}${comma}${read[1]}. ${relation === right ? say(`يعني ${term(right)}.`, `So it is ${right}.`) : say(`ده ${term(right)}، وانت مختار ${term(relation)}. شوف هيحصل إيه.`, `That is ${right}, and you chose ${relation}. See what comes of it.`)}`,
    relation === 'N:M' ? say(`كتير لكتير محتاجة جدول تالت: ${term(made[1]!.name)}. مفتاحه المفتاحين مع بعض.`, `Many to many needs a third table, ${made[1]!.name}. Its key is both keys together.`)
      : relation === '1:N' ? say(`مفتاح ناحية الواحد ${term(a.key)} بيروح لناحية الكتير ${term(b.name)} كمفتاح أجنبي.`, `The key of the one side, ${a.key}, goes to the many side, ${b.name}, as a foreign key.`)
        : say(`واحد لواحد: المفتاح الأجنبي ينفع في أي ناحية، بشرط ما يتكررش. هنا في ${term(b.name)}.`, `One to one: the foreign key may stand on either side, as long as it is unique. Here it is in ${b.name}.`),
  ];
  return (
    <Player id="erd" title={say('من الرسم للجداول', 'From a drawing to tables')} step={step} total={3} onStep={setStep} caption={(i) => captions[i]!} mark={(i) => [say('الكيانات', 'Entities'), say('العلاقة', 'Relation'), say('الجداول', 'Tables')][i]!}
      guess={(i) => (i === 0 ? { ask: say(`العلاقة بين ${term(a.name)} و${term(b.name)}؟`, `What relates ${a.name} and ${b.name}?`), options: ['1:1', '1:N', 'N:M'], right: ['1:1', '1:N', 'N:M'].indexOf(right) } : null)}
      why={() => say('لو حطينا مفتاح ناحية الكتير في ناحية الواحد، الخلية الواحدة هتحتاج تشيل أكتر من قيمة، وده ضد الصورة الأولى 1NF.', 'If the key of the many side stood on the one side, one cell would have to hold several values, which breaks the first normal form.')}
      extra={(
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <SelectField label={say('المثال', 'The example')} value={pair} onChange={(e) => { const p = e.target.value as keyof typeof PAIRS; setPair(p); setRelation(PAIRS[p].right); setStep(0); }}><option value="department">{say('قسم وطلاب', 'Department and students')}</option><option value="course">{say('طلاب ومواد', 'Students and courses')}</option><option value="card">{say('طالب وبطاقته', 'Student and card')}</option></SelectField>
          <Segmented label={say('نوع العلاقة', 'Kind of relation')} value={relation} onChange={setRelation} options={(['1:1', '1:N', 'N:M'] as const).map((value) => ({ value, label: <bdi>{value}</bdi> }))} />
        </div>
      )}
      view={(i) => (i < 2 ? (
        <svg viewBox="0 0 420 190" role="img" aria-label={i === 0 ? `${a.name}, ${b.name}` : `${a.name} ${relation} ${b.name}`} className="mx-auto block w-full max-w-xl" style={{ direction: 'ltr' }}>
          {i > 0 ? <g className="appear"><line x1={135} y1={95} x2={285} y2={95} stroke="var(--accent)" strokeWidth={3} /><path d="M210 66L244 95L210 124L176 95Z" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={2} /><text x={146} y={86} fontSize={17} fontWeight={700} fill="var(--text)">{left}</text><text x={274} y={86} textAnchor="end" fontSize={17} fontWeight={700} fill="var(--text)">{rightEnd}</text><text x={210} y={100} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--on-accent-soft)">{relation}</text></g> : null}
          {([[a, 14], [b, 286]] as const).map(([e, x]) => <g key={e.name}><rect x={x} y={70} width={121} height={50} rx={8} fill="var(--primary)" /><text x={x + 60} y={100} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--on-primary)">{e.name}</text>
            {[e.key, ...e.others].map((n, k) => <g key={n}><line x1={x + 60} y1={k === 0 ? 70 : 120} x2={x + 60} y2={k === 0 ? 45 : 145} stroke="var(--border-strong)" /><ellipse cx={x + 60} cy={k === 0 ? 28 : 162} rx={52} ry={17} fill="var(--surface-raised)" stroke="var(--border-strong)" /><text x={x + 60} y={k === 0 ? 33 : 167} textAnchor="middle" fontSize={12.5} fill="var(--text)" textDecoration={k === 0 ? 'underline' : undefined}>{n}</text></g>)}</g>)}
        </svg>
      ) : <div className={cx('appear grid items-start gap-3', made.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>{made.map((m) => <Made1 key={m.name} table={m} hot={m.why !== 'entity'} />)}</div>)} />
  );
}

const DEPENDS: Depends[] = [{ on: ['student_id'], gives: ['student', 'dept_id', 'dept'] }, { on: ['course_id'], gives: ['course'] }, { on: ['dept_id'], gives: ['dept'] }, { on: ['student_id', 'course_id'], gives: ['mark'] }];

/** One sheet that says everything many times, taken apart until each thing is said once. The count of repeats goes down as the learner watches. */
export function NormalForms() {
  const say = useSay();
  const { comma, number } = useI18n();
  const [step, setStep] = useState(0);
  const key = ['student_id', 'course_id'];
  const states = useMemo(() => {
    const [sara, ali, omar] = [say('سارة', 'Sara'), say('علي', 'Ali'), say('عمر', 'Omar')];
    const [net, prog] = [say('شبكات', 'Networks'), say('برمجة', 'Programming')];
    const columns = ['student_id', 'student', 'dept_id', 'dept', 'course_id', 'course', 'mark'];
    const raw: Sheet = { name: 'marks', columns, key: ['student_id'], rows: [[1, sara, 10, net, 'C1|C2', 'SQL|VB', '90|70'], [2, ali, 20, prog, 'C1', 'SQL', '60'], [3, omar, 10, net, 'C1|C2', 'SQL|VB', '75|85']] };
    const pairs: Sheet['rows'] = raw.rows.flatMap((r) => String(r[4]).split('|').map((c, i) => [r[0]!, r[1]!, r[2]!, r[3]!, c, String(r[5]).split('|')[i]!, Number(String(r[6]).split('|')[i])]));
    const first: Sheet = { name: 'marks', columns, key, rows: pairs };
    const second = split(first, partial(key, DEPENDS), { student_id: 'students', course_id: 'courses' });
    const third = [second[0]!, ...split(second[1]!, transitive(['student_id'], DEPENDS), { dept_id: 'departments' }), second[2]!];
    return [[raw], [first], second, third];
  }, [say]); // eslint-disable-line react-hooks/exhaustive-deps -- the key never changes
  const again = states.map((s, i) => (i === 0 ? null : repeats(s, DEPENDS)));
  const captions = [
    say('جدول واحد فيه كل حاجة، وفيه خلايا شايلة أكتر من قيمة. ده لسه مش في الصورة الأولى.', 'One table holds everything, and some cells hold several values. This is not yet in first normal form.'),
    say(`1NF: كل خلية قيمة واحدة، والمفتاح بقى ${term('student_id + course_id')}. بس اسم الطالب والقسم بيتكرروا مع كل مادة.`, '1NF: each cell holds one value, and the key is student_id + course_id. But the name and department repeat with every course.'),
    say('2NF: اللي بيعتمد على جزء من المفتاح بس خرج لجدوله: بيانات الطالب مع رقمه، واسم المادة مع كودها.', '2NF: what depends on only a part of the key moved to its own table: the student with their number, the course with its code.'),
    say('3NF: اسم القسم بيعتمد على رقم القسم مش على الطالب، فخرج هو كمان. دلوقتي كل معلومة مكتوبة مرة واحدة.', '3NF: the name of a department depends on its number, not on the student, so it moved as well. Now each fact is written once.'),
  ];
  return (
    <Player id="normal-forms" title={say('التطبيع: من 0 لـ 3NF', 'Normalisation, up to 3NF')} step={step} total={4} onStep={setStep} caption={(i) => captions[i]!} mark={(i) => [say('قبل', 'Before'), '1NF', '2NF', '3NF'][i]!}
      guess={(i) => ([
        null,
        { ask: say('إيه اللي بيعتمد على جزء من المفتاح بس؟', 'What depends on only a part of the key?'), options: [say('الدرجة mark', 'The mark'), say('اسم الطالب واسم المادة', 'The names of student and course')], right: 1 },
        { ask: say('في جدول الطلاب، إيه اللي مش بيعتمد على الطالب مباشرة؟', 'In the students table, what does not depend on the student directly?'), options: ['student', 'dept', 'dept_id'], right: 1 },
      ][i] ?? null)}
      why={(i) => [say('خلية فيها قايمة ما ينفعش ندوّر فيها ولا نربط بيها.', 'A cell with a list cannot be searched or joined on.'), say('التكرار مش بس مساحة. لو غيّرت اسم القسم في صف ونسيت التاني، البيانات بقت بتكدّب بعضها.', 'Repeats cost more than space. Change a department in one row and forget another, and the data contradicts itself.'), say('الأعمدة اللي ليها نفس «مفتاح القرار» بتخرج سوا، والمفتاح بيفضل مكانه كمفتاح أجنبي.', 'Columns decided by the same thing leave together, and that thing stays behind as a foreign key.'), say('قاعدة سريعة: كل عمود يعتمد على المفتاح، وعلى المفتاح كله، وعلى المفتاح بس.', 'In short: every column depends on the key, the whole key, and nothing but the key.')][i]}
      view={(i) => (
        <div className="grid gap-4">
          <p className="well flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-small"><span>{say('خلايا بتكرر معلومة اتقالت قبل كده', 'Cells that repeat what was already said')}</span><strong className="font-title text-heading">{again[i] === null ? '؟' : number(again[i]!)}</strong></p>
          <div className={cx('grid items-start gap-4', states[i]!.length > 1 && 'sm:grid-cols-2')}>
            {states[i]!.map((s) => <DataTable key={s.name} className="appear" caption={<bdi className="font-mono">{s.name}</bdi>} columns={s.columns.map((c) => ({ key: c, label: s.key.includes(c) ? `${c} 🔑` : c }))} rows={s.rows.map((r) => r.map((v) => (typeof v === 'string' ? v.replaceAll('|', comma) : v)))} />)}
          </div>
        </div>
      )} />
  );
}

/** Two people at one database, moment by moment: what each has read, what each has changed, and what is really on the disk. */
export function TwoSessions() {
  const say = useSay();
  const { number } = useI18n();
  const [story, setStory] = useState<Story>('commit');
  const [safe, setSafe] = useState(true);
  const [step, setStep] = useState(0);
  const beats = bank(story, safe);
  const at = Math.min(step, beats.length - 1);
  const notes: Record<string, [string, string]> = {
    begin: ['الجلسة الأولى بدأت معاملة.', 'Session 1 begins a transaction.'], begin2: ['الجلسة التانية بدأت معاملة في نفس الوقت.', 'Session 2 begins one at the same time.'], take: ['خصمنا 40 من الحساب A. التغيير لسه عند الجلسة الأولى بس.', 'Forty is taken from account A. So far only session 1 has this change.'], give: ['وضفنا 40 للحساب B.', 'And 40 is added to account B.'],
    commit: ['COMMIT: كل التغييرات نزلت على القرص مرة واحدة.', 'COMMIT: every change reaches the disk at once.'], crash: ['الكهربا قطعت بين الخصم والإضافة.', 'The power goes between the taking and the giving.'], recover: ['لما رجعت، قاعدة البيانات لغت اللي ما اكتملش. الفلوس زي ما هي.', 'When it returns, the database undoes what was not complete. The money is as it was.'],
    clean: ['الجلسة التانية قرت آخر قيمة مؤكدة: 100. التغيير اللي لسه ما اتأكدش مش باين ليها.', 'Session 2 reads the last committed value, 100. The change that is not committed is hidden from it.'], dirty: ['من غير عزل، الجلسة التانية قرت 60، وهي قيمة لسه ما اتأكدتش.', 'Without isolation, session 2 reads 60, a value that was never committed.'], undoSafe: ['الجلسة الأولى لغت شغلها، والتانية ما اتأثرتش.', 'Session 1 undoes its work, and session 2 is not affected.'], undoDirty: ['الجلسة الأولى لغت شغلها، والتانية ماسكة رقم عمره ما كان حقيقي. دي Dirty Read.', 'Session 1 undoes its work, and session 2 is left with a number that never was. That is a dirty read.'],
    read1: ['الأولى قرت الرصيد: 100، وعايزة تضيف 10.', 'Session 1 reads the balance, 100, and wants to add 10.'], read2: ['والتانية كمان قرت 100، وعايزة تضيف 20.', 'Session 2 reads 100 as well, and wants to add 20.'], wait: ['التانية عايزة تكتب على A، بس فيه قفل، فبتستنى.', 'Session 2 wants to write to A, but it is locked, so it waits.'], add10: ['الأولى كتبت 110.', 'Session 1 writes 110.'], read2after: ['القفل اتفك، فالتانية قرت القيمة الجديدة: 110.', 'The lock is released, so session 2 reads the new value, 110.'], add20: ['وكتبت 130.', 'And writes 130.'], both: ['الإضافتين موجودين: 130.', 'Both additions are there: 130.'], over: ['التانية حسبت على 100 القديمة وكتبت 120.', 'Session 2 worked from the old 100 and writes 120.'], lost: ['الـ 10 بتاعة الأولى ضاعت. دي Lost Update.', 'The 10 from session 1 is lost. That is a lost update.'],
  };
  const Session = ({ who, beat }: { who: 1 | 2; beat: Beat }) => (
    <section className={cx('grid content-start gap-2 rounded-control border-2 p-3 transition-colors duration-(--motion-calm)', beat.who === who ? 'border-accent' : 'border-line')}>
      <h4 className="flex items-center justify-between text-small font-semibold">{say(`الجلسة ${number(who)}`, `Session ${who}`)}{beat.lock === who ? <span className="flex items-center gap-1 text-micro text-warning-text"><Lock size={13} aria-hidden />{say('ماسكة القفل', 'holds the lock')}</span> : null}</h4>
      <ol dir="ltr" className="grid gap-1 font-mono text-small">{beats.slice(0, beats.indexOf(beat) + 1).filter((b) => b.who === who).map((b, i, all) => <li key={i} className={cx('rounded-[0.5rem] px-2 py-0.5', b === beat && i === all.length - 1 ? 'bg-accent text-on-accent' : 'bg-sunken')}>{b.line}</li>)}</ol>
      <p className="text-small text-muted">{beat.read[who] !== null ? say(`قرت: ${number(beat.read[who]!)}`, `Read: ${beat.read[who]}`) : ''}</p>
    </section>
  );
  return (
    <Player id="transactions" title={say('معاملتين في نفس الوقت', 'Two transactions at once')} step={at} total={beats.length} onStep={setStep} caption={(i) => say(...(notes[beats[i]!.note] ?? ['', '']))} mark={(i) => beats[i]!.line}
      guess={(i): Guess | null => {
        const q = askBank(beats, i);
        const next = beats[i + 1];
        if (!q || !next) return null;
        const line = term(next.line);
        return {
          ask: q.about === 'read' ? say(`الجلسة ${number(next.who)} هتقرا الحساب ${q.account} كام؟`, `What will session ${next.who} read in account ${q.account}?`)
            : say(`بعد ${line}، الحساب ${q.account} هيبقى كام على القرص؟`, `After ${line}, what will account ${q.account} hold on the disk?`),
          options: q.options.map((n) => number(n)), right: q.right,
        };
      }}
      why={() => ({ commit: say('الذرّية Atomicity: المعاملة بتحصل كلها أو ما تحصلش.', 'Atomicity: a transaction happens whole, or not at all.'), crash: say('الذرّية والدوام: اللي اتأكد بيفضل، واللي ما اتأكدش بيتلغي.', 'Atomicity and durability: what was committed stays, what was not is undone.'), dirty: say('العزل Isolation: كل جلسة بتشوف بيانات مؤكدة بس.', 'Isolation: each session sees committed data only.'), lost: say('القفل بيخلّي الكاتب التاني يستنى ويقرا الجديد، بدل ما يكتب فوقه.', 'The lock makes the second writer wait and read the new value, instead of writing over it.') })[story]}
      extra={(
        <div className="grid items-end gap-4 sm:grid-cols-[1.5fr_1fr]">
          <SelectField label={say('الحكاية', 'The story')} value={story} onChange={(e) => { setStory(e.target.value as Story); setStep(0); }}><option value="commit">{say('تحويل كامل', 'A complete transfer')}</option><option value="crash">{say('الكهربا قطعت في النص', 'The power goes half way')}</option><option value="dirty">{say('حد بيقرا قبل التأكيد', 'Someone reads before the commit')}</option><option value="lost">{say('اتنين بيكتبوا على نفس الحساب', 'Two write to one account')}</option></SelectField>
          <Toggle label={say('العزل شغّال', 'Isolation on')} checked={safe} onChange={(v) => { setSafe(v); setStep(0); }} />
        </div>
      )}
      view={(i) => { const beat = beats[i]!; return (
        <div className="grid grid-cols-1 gap-3">
          <div className="grid grid-cols-2 gap-3">{Session({ who: 1, beat })}{Session({ who: 2, beat })}</div>
          <DataTable caption={say('على القرص', 'On the disk')} columns={[{ key: 'account' }, { key: 'balance' }]} rows={[['A', beat.disk.A], ['B', beat.disk.B]]} hot={(r) => i > 0 && beats[i - 1]!.disk[r === 0 ? 'A' : 'B'] !== beat.disk[r === 0 ? 'A' : 'B']} />
        </div>
      ); }} />
  );
}
