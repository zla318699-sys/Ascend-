import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Named } from '@/features/road/named';
import { Icon } from '@/features/road/signs';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Confirm, Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';
import { CodeCard } from './code-card';
import { OwnerPage } from './page';
import { studentWords } from './student-words';

type Student = Schemas['LearnerOut'];
type Page = Schemas['LearnersOut'];
const DAY = 86_400_000;

function useWhen() {
  const say = useWords(studentWords);
  const { relativeDay, date, comma } = useI18n();
  return {
    exact: (at: string) => `${relativeDay(at)}${comma}${date(at, { hour: 'numeric', minute: '2-digit' })}`,
    under: ({ state, last_seen_at, closes_at, stopped_at, asking }: Student) => {
      if (state === 'new') return say('under.new', { when: say('closesIn', { count: Math.max(0, Math.ceil((Date.parse(closes_at!) - Date.now()) / DAY)) }) });
      const at = { in: last_seen_at, waiting: asking?.asked_at, stopped: stopped_at, closed: null }[state];
      return say(`under.${state}`, { when: at ? relativeDay(at) : '' });
    },
  };
}

function Asking({ student, asking, onDone }: { student: Student; asking: NonNullable<Student['asking']>; onDone: (page: Page) => void }) {
  const say = useWords(studentWords);
  const { exact } = useWhen();
  const toast = useToast();
  const decide = useMutation({ mutationFn: (what: 'allow' | 'refuse') => api.post<Page>(`/phones/${asking.id}/${what}`), onSuccess: (page, what) => { onDone(page); toast(say(what === 'allow' ? 'allowed' : 'refusedDone')); } });
  const { name } = student;
  return (
    <article className="learner-card">
      <h3 className="road-title"><Named say={say} of="newPhone" title={name} /></h3>
      <dl className="road-under"><div><dt>{say('newIs')}</dt><dd><bdi>{asking.phone}</bdi></dd></div>{student.phone ? <div><dt>{say('oldPhone')}</dt><dd><bdi>{student.phone}</bdi></dd></div> : null}{student.last_seen_at ? <div><dt>{say('oldIs')}</dt><dd>{exact(student.last_seen_at)}</dd></div> : null}</dl>
      {asking.same_phone ? <p className="learner-once">{say('same')}</p> : null}
      {decide.isError ? <ErrorState error={decide.error} /> : null}
      <div className="road-ways">
        <button type="button" className="road-gold" aria-label={say('allowFor', { title: name })} disabled={decide.isPending} onClick={() => decide.mutate('allow')}>{say('allow')}</button>
        <button type="button" className="road-quiet" aria-label={say('refuseFor', { title: name })} disabled={decide.isPending} onClick={() => decide.mutate('refuse')}>{say('refuse')}</button>
      </div>
    </article>
  );
}

/** One learner: the phone, and what can be done with the code. */
function Sheet({ student, onClose, onDone }: { student: Student; onClose: () => void; onDone: (page: Page) => void }) {
  const say = useWords(studentWords);
  const { under } = useWhen();
  const client = useQueryClient();
  const [sure, setSure] = useState(false);
  const replace = useMutation({ mutationFn: () => api.post<Schemas['NewCodeOut']>(`/students/${student.id}/code`), onSuccess: () => client.invalidateQueries({ queryKey: keys.students }) });
  const stop = useMutation({ mutationFn: () => api.post<Page>(`/students/${student.id}/stop`), onSuccess: (page) => { setSure(false); onDone(page); onClose(); } });
  return (
    <Dialog open onClose={onClose} title={student.name} className="road-sheet">
      {replace.data ? <CodeCard code={replace.data} /> : (
        <>
          <p className="road-says">{say(`is.${student.state}`)}<br /><span className="road-under">{under(student)}</span></p>
          {student.phone ? <p className="road-under"><Named say={say} of="phone" title={student.phone} /></p> : null}
          {replace.isError ? <ErrorState error={replace.error} /> : null}
          {stop.isError ? <ErrorState error={stop.error} /> : null}
          <p className="road-under">{say('replaceHint')}</p>
          <div className="road-ways">
            <button type="button" className="road-quiet" disabled={replace.isPending} onClick={() => replace.mutate()}>{say('replace')}</button>
            {student.state === 'stopped' ? null : <button type="button" className="road-quiet learner-stop" onClick={() => setSure(true)}>{say('stop')}</button>}
          </div>
        </>
      )}
      <Confirm open={sure} onClose={() => setSure(false)} onConfirm={() => stop.mutate()} busy={stop.isPending} title={say('stopTitle', { title: student.name })} body={say('stopHint')} action={say('stopYes')} />
    </Dialog>
  );
}

/** The page of whoever runs the app: who waits for an answer, and where everybody stands. */
export function Students() {
  const say = useWords(studentWords);
  const { number } = useI18n();
  const { under } = useWhen();
  const client = useQueryClient();
  const [open, setOpen] = useState<Student | null>(null);
  // Somebody may be standing at the door while the page is open.
  const page = useQuery({ queryKey: keys.students, queryFn: () => api.get<Page>('/students'), refetchInterval: 30_000 });
  const { data } = page;
  const keep = (now: Page) => client.setQueryData(keys.students, now);
  const full = data ? data.count >= data.limit : false;
  const waiting = data?.students.filter((s) => s.asking) ?? [];
  return (
    <OwnerPage title={say('title')} hint={data ? say('count', { count: number(data.count), limit: number(data.limit) }) : '…'}
      foot={!data ? null : full ? <p className="learner-once">{say('full')}</p> : <Link to="/students/new" className="road-gold">{say('make')}</Link>}>
      {page.isPending ? <LoadingBlock lines={4} /> : !data ? <ErrorState error={page.error} onRetry={() => void page.refetch()} /> : (
        <>
          {waiting.length > 0 ? <section aria-labelledby="learners-waiting"><h2 id="learners-waiting" className="road-group">{say('waiting')}</h2>{waiting.map((s) => <Asking key={s.id} student={s} asking={s.asking!} onDone={keep} />)}</section> : null}
          {data.students.length === 0 ? <div className="learner-card learner-none"><h2 className="road-title">{say('none')}</h2><p className="road-under">{say('noneHint')}</p></div> : (
            <section aria-labelledby="learners-all">
              <h2 id="learners-all" className="road-group">{say('all')}</h2>
              <ul className="learner-card learner-list">{data.students.map((s) => (
                <li key={s.id}><button type="button" aria-haspopup="dialog" onClick={() => setOpen(s)}><i aria-hidden data-is={s.state} /><span className="min-w-0 flex-1"><span className="road-title"><bdi>{s.name}</bdi></span><span className="road-under">{under(s)}</span></span><span className="learner-is">{say(`is.${s.state}`)}</span><Icon name="next" size={18} width={2.6} /></button></li>
              ))}</ul>
            </section>
          )}
        </>
      )}
      {open ? <Sheet student={open} onClose={() => setOpen(null)} onDone={keep} /> : null}
    </OwnerPage>
  );
}
