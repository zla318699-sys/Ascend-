import { Minus, Pause, Play, Plus, RotateCcw, Send } from 'lucide-react';
import { useEffect, useState, type Dispatch } from 'react';
import { useLook } from '@/ade/theme';
import { useWords } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { SWITCHES, TOP, bridgeId, type SwitchId } from './net';
import { SAY, rowsOf, tell, tellAsked } from './say';
import { LAST, STAGES, type Deed, type Lab } from './state';

interface Props { lab: Lab; act: Dispatch<Deed> }

/** The learner says what they expect. Only then is the change shown, and the lab says whether they were right. */
function Asked({ lab, act }: Props) {
  const say = useWords(SAY);
  const asked = tellAsked(lab);
  if (!asked) return null;
  const answers: { is: SwitchId | boolean; name: string }[] = asked.question.kind === 'root' ? SWITCHES.map((id) => ({ is: id, name: id })) : [{ is: true, name: say('yes') }, { is: false, name: say('no') }];
  return (
    <div role="group" aria-label={say(asked.key, asked.values)} className="stp-asked appear">
      <p className="font-semibold">{say(asked.key, asked.values)}</p>
      <span className="flex flex-wrap gap-2">
        {answers.map((a) => <Button key={a.name} look="quiet" onClick={() => act({ do: 'guess', is: a.is })}>{a.name}</Button>)}
        <Button look="plain" onClick={() => act({ do: 'show' })}>{say('show')}</Button>
      </span>
    </div>
  );
}

function Stages({ lab, act, hand }: Props & { /** The same, for what is pressed and does not run by itself. */ hand: Dispatch<Deed> }) {
  const say = useWords(SAY);
  const { still } = useLook();
  const [playing, setPlaying] = useState(false);
  const running = playing && lab.stage < LAST && !lab.next;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => act({ do: 'stage', to: lab.stage + 1 }), 3200);
    return () => clearTimeout(timer);
  }, [running, lab.stage, act]);
  const go = (to: number) => { setPlaying(false); hand({ do: 'stage', to }); };
  const press = () => {
    if (lab.stage === LAST) { hand({ do: 'stage', to: 0 }); setPlaying(!still); return; }
    // Without movement nothing runs by itself: the same button goes on by one.
    if (still) { hand({ do: 'stage', to: lab.stage + 1 }); return; }
    if (!running) hand({ do: 'stage', to: lab.stage + 1 });
    setPlaying(!running);
  };
  const Sign = running ? Pause : lab.stage === LAST ? RotateCcw : Play;
  const label = say(running ? 'pause' : lab.stage === LAST ? 'again' : 'play');
  return (
    <div className="stp-stages">
      <ol aria-label={say('stages')}>
        {STAGES.map((name, i) => (
          <li key={name} data-passed={i < lab.stage || undefined} data-now={i === lab.stage || undefined}>
            <button type="button" className="tap" aria-current={i === lab.stage ? 'step' : undefined} onClick={() => go(i)}><span aria-hidden className="stp-dot" />{say(`stage.${name}`)}</button>
          </li>
        ))}
      </ol>
      <button type="button" aria-label={label} title={label} onClick={press} className="control grid size-12 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Sign size={20} aria-hidden {...(Sign === Play ? { fill: 'currentColor', className: 'rtl:-scale-x-100' } : {})} /></button>
    </div>
  );
}

function Priority({ lab, act }: Props) {
  const say = useWords(SAY);
  const now = (lab.next ?? lab.net).priority[lab.chosen];
  const id = lab.chosen;
  return (
    <div role="group" aria-label={say('priority', { id })} className="stp-priority">
      <span className="font-semibold whitespace-nowrap">{say('priority', { id })}</span>
      <span className="stp-stepper field">
        <IconButton label={say('more', { id })} aria-disabled={now === TOP} onClick={() => act({ do: 'priority', by: 1 })}><Plus size={20} aria-hidden /></IconButton>
        <output dir="ltr" className="min-w-14 text-center font-semibold tabular-nums">{now}</output>
        <IconButton label={say('less', { id })} aria-disabled={now === 0} onClick={() => act({ do: 'priority', by: -1 })}><Minus size={20} aria-hidden /></IconButton>
      </span>
    </div>
  );
}

/** What is to be seen, in words, and under it what the learner can change. */
export function Dock({ lab, act }: Props) {
  const say = useWords(SAY);
  const { still } = useLook();
  // Where the sheet has been drawn over the scene, what is pressed on it would happen unseen. A key stays with what has the focus.
  const hand = (deed: Deed) => {
    act(deed);
    if (window.scrollY > 0 && !document.activeElement?.matches(':focus-visible')) window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  };
  const told = tell(lab);
  const words = say(told.key, told.values);
  return (
    <section aria-label={say('lab')} className="stp-dock pane ink-room">
      <div className="stp-told">
        <div aria-live="polite" className="min-w-0 flex-1">{lab.next ? <Asked lab={lab} act={hand} /> : <p>{lab.said ? <strong className={cx('stp-verdict', lab.said.right ? 'text-success-text' : 'text-error-text')}>{say(lab.said.right ? 'right' : 'wrong')} </strong> : null}{words}</p>}</div>
        {lab.next ? null : <p className="stp-hint text-small text-muted">{say(lab.net.on ? 'hint' : 'hintRing')}</p>}
      </div>
      <div className="stp-tools">
        {lab.net.on ? <><Priority lab={lab} act={hand} /><Stages lab={lab} act={act} hand={hand} /></> : null}
        <span className="flex flex-wrap gap-2">
          <Button look={lab.net.on ? 'quiet' : 'primary'} aria-disabled={Boolean(lab.next)} icon={<Send size={18} aria-hidden className="rtl:-scale-x-100" />} onClick={() => hand({ do: 'send' })}>{say('send', { id: lab.chosen })}</Button>
          {lab.topic === 'storm' ? <Button look="quiet" onClick={() => hand({ do: 'power' })}>{say(lab.net.on ? 'turnOff' : 'turnOn')}</Button> : null}
        </span>
      </div>
    </section>
  );
}

/** The same network as a table: for whoever would rather read it, and for whoever cannot see it. */
export function Table({ lab, open, onToggle }: { lab: Lab; /** Whoever reads the network as a table reads it so in every part of the lesson. */ open: boolean; onToggle: (open: boolean) => void }) {
  const say = useWords(SAY);
  return (
    <details className="stp-table" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary>{say('asTable')}</summary>
      <table>
        <caption>{say('table')}</caption>
        <thead><tr><th scope="col">{say('switch')}</th><th scope="col"><bdi>Bridge ID</bdi></th><th scope="col">{say('ports')}</th></tr></thead>
        <tbody>
          {rowsOf(lab).map((row) => (
            <tr key={row.id}>
              <th scope="row"><bdi>{row.id}</bdi>{row.root ? <span className="stp-root">{say('root')}</span> : null}</th>
              <td><code dir="ltr">{bridgeId(lab.net, row.id)}</code></td>
              <td><ul>{row.ports.map((p) => <li key={p.other} data-role={p.role ?? 'none'}>{say('to', { other: p.other })}: {p.role ? say(`rolePort.${p.role}`) : say('cutPort')}</li>)}</ul></td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
