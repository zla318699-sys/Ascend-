import { ChevronDown, CircleCheck, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Meter } from '@/ui/feedback';
import { Fold } from '@/ui/motion';
import { useWide } from '@/ui/use-wide';
import { classWords } from './class-words';

type Report = Schemas['ClassReport'];
type Row = Schemas['StudentRow'];

/** Why somebody is in the list, each reason with its fact. The rule is the server's, and it is written above the list. */
function Why({ row }: { row: Row }) {
  const { comma, percent, relativeDay } = useI18n();
  const c = useWords(classWords);
  if (row.needs.length === 0) return row.last_active_at ? <span className="inline-flex items-center gap-1.5 text-small text-muted"><CircleCheck size={16} aria-hidden className="text-success-text" />{c('fine')}</span> : <span className="text-small text-muted">{c('fresh')}</span>;
  const told = row.needs.map((n) => (n === 'missing' ? c('why.missing', { count: row.missing }) : n === 'weak' ? c('why.weak', { value: percent(row.mastery ?? 0) }) : row.last_active_at ? c('why.quiet', { when: relativeDay(row.last_active_at) }) : c('why.never')));
  return <span className="inline-flex items-start gap-1.5 text-small text-warning-text"><TriangleAlert size={16} aria-hidden className="mt-1 shrink-0" /><span>{told.join(comma)}</span></span>;
}

function useFacts(report: Report) {
  const { number, percent, minutes, relativeDay } = useI18n();
  const c = useWords(classWords);
  return (s: Row) => ({
    mastery: s.mastery === null ? c('never') : percent(s.mastery),
    rests: s.answers > 0 ? c('fromAnswers', { count: s.answers }) : '',
    studied: c('ofTotal', { done: number(s.studied), total: number(s.concepts) }),
    weekMinutes: s.minutes_week > 0 ? minutes(s.minutes_week) : c('nothingWeek'),
    workCol: c('ofTotal', { done: number(s.submitted), total: number(report.assignments) }),
    lastActive: s.last_active_at ? relativeDay(s.last_active_at) : c('never'),
  });
}

/** A desk has the width for a table, and a table can be compared by eye and read by a screen reader. */
function Table({ rows, report }: { rows: Row[]; report: Report }) {
  const { percent } = useI18n();
  const c = useWords(classWords);
  const facts = useFacts(report);
  return (
    <table className="w-full">
      <caption className="sr-only">{c('learners')}</caption>
      <thead><tr className="text-small text-muted">{(['student', 'reason', 'mastery', 'weekMinutes', 'workCol', 'lastActive'] as const).map((k) => <th key={k} scope="col" className="border-b border-line-strong py-2 pe-4 text-start font-semibold">{c(k)}</th>)}</tr></thead>
      <tbody>
        {rows.map((s) => {
          const f = facts(s);
          return (
            <tr key={s.student.id} className="border-b border-line align-middle last:border-0 [&>*]:py-2.5 [&>*]:pe-4">
              <th scope="row" className="text-start"><Link to={`/classes/${report.class_id}/students/${s.student.id}`} className="tap inline-flex items-center font-semibold no-underline hover:underline"><bdi>{s.student.name}</bdi></Link></th>
              <td><Why row={s} /></td>
              <td>{s.mastery === null ? <span className="text-muted">{f.mastery}</span> : <span className="grid gap-0.5"><span className="flex items-center gap-2"><Meter value={s.mastery} label={`${s.student.name}: ${percent(s.mastery)}`} tone={s.mastery < 0.8 ? 'accent' : 'primary'} className="w-16" />{f.mastery}</span><span className="text-micro text-muted">{f.rests}</span></span>}</td>
              <td>{f.weekMinutes}</td><td>{f.workCol}</td><td className="text-small text-muted">{f.lastActive}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** On a phone a line says who and why. The numbers behind it open where they are asked for. */
function Lines({ rows, report }: { rows: Row[]; report: Report }) {
  const c = useWords(classWords);
  const facts = useFacts(report);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="rule">
      {rows.map((s) => {
        const on = open === s.student.id;
        const f = facts(s);
        const id = `learner-${s.student.id}`;
        return (
          <li key={s.student.id}>
            <button type="button" aria-expanded={on} aria-controls={id} onClick={() => setOpen(on ? null : s.student.id)} className="grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 text-start focus-visible:-outline-offset-2">
              <span className="grid gap-0.5"><strong className="font-semibold"><bdi>{s.student.name}</bdi></strong><Why row={s} /></span>
              <ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm)', on && 'rotate-180')} />
            </button>
            <Fold id={id} open={on}>{on ? (
              <div className="grid gap-2 pb-4">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-small">
                  {(['mastery', 'studied', 'weekMinutes', 'workCol', 'lastActive'] as const).map((k) => <div key={k}><dt className="text-muted">{c(k)}</dt><dd>{f[k]}{k === 'mastery' && s.mastery !== null ? <span className="text-muted"> {f.rests}</span> : null}</dd></div>)}
                </dl>
                <LinkButton look="quiet" className="w-fit text-small" to={`/classes/${report.class_id}/students/${s.student.id}`}>{c('whole')}</LinkButton>
              </div>
            ) : null}</Fold>
          </li>
        );
      })}
    </ul>
  );
}

/** Who needs help comes first, with why. Everybody is one press away. */
export function Students({ report }: { report: Report }) {
  const { number } = useI18n();
  const c = useWords(classWords);
  const wide = useWide();
  const rows = [...report.students].sort((a, b) => b.needs.length - a.needs.length || (a.mastery ?? 2) - (b.mastery ?? 2));
  const help = rows.filter((r) => r.needs.length > 0);
  const [show, setShow] = useState<'help' | 'all'>(help.length > 0 ? 'help' : 'all');
  const shown = show === 'help' ? help : rows;
  return (
    <div className="grid gap-3">
      <div className="w-fit max-w-full"><Segmented label={c('who')} hideLabel value={show} onChange={setShow} options={[{ value: 'help', label: `${c('help')} (${number(help.length)})` }, { value: 'all', label: `${c('everyone')} (${number(rows.length)})` }]} /></div>
      {show === 'help' ? <p className="measure text-small text-muted">{help.length === 0 ? `${c('nobody')} ` : ''}{c('helpRule')}</p> : null}
      {shown.length === 0 ? null : wide ? <Table rows={shown} report={report} /> : <Lines rows={shown} report={report} />}
    </div>
  );
}
