import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/features/road/signs';
import { useWords } from '@/i18n/words';
import { dirOf } from '@/ui/direction';
import { cx } from '@/ui/cx';
import { End, Gold, Two, useBeside, WithNames, type StepProps } from './bits';
import { Flame, Net, Tray } from './net';
import { partWords } from './part-words';
import type { Spark } from './state';

/**
 * A guess before anything is explained, from a drawing or in words: a solved example, and one of the learner's own. Two
 * guesses at most, then the explanation comes whatever they were. Which one is right is not on this page and was not sent to it.
 */
export function Try({ session, send, busy }: StepProps) {
  const say = useWords(partWords);
  const beside = useBeside();
  const trial = session.trial!;
  const missed = trial.wrong.at(-1);
  const [pick, setPick] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  // What was picked is shown to be wrong first. The next turn begins when somebody says so.
  const [turn, setTurn] = useState(missed === undefined);
  const [started] = useState(() => performance.now());
  const row = useRef<HTMLFieldSetElement>(null);
  const again = turn && missed !== undefined;
  useEffect(() => { if (again) row.current?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus(); }, [again]);
  const sparks: Spark[] = trial.wrong.map((at) => ({ at, is: 'spark' }));
  const reminds = Boolean(missed) || hint;
  const inWords = trial.scene === 'words';

  const asks = <div className="part-asks"><h1 dir={dirOf(trial.ask)}>{trial.ask}</h1>{trial.about ? <p dir={dirOf(trial.about)}>{trial.about}</p> : null}</div>;
  const example = inWords ? <section className="part-shown" data-look={reminds || undefined}><h2>{say('example')}</h2><p dir={dirOf(trial.shown)}>{trial.shown}</p></section> : <Tray where={say('example')} look={reminds}><Net devices={trial.example} right={trial.best} tag={trial.tag} /></Tray>;
  const yours = inWords ? null : <Tray where={say(missed ? 'yoursAgain' : 'yours')} dim={Boolean(missed) && !turn}><Net devices={trial.devices} out={trial.wrong} sparks={sparks} onPick={turn && !busy ? setPick : undefined} /></Tray>;
  const choices = (
    <fieldset ref={row} className="part-choices" data-words={inWords || undefined}>
      <legend className="sr-only">{say(inWords ? 'chooseWords' : 'choose')}</legend>
      {trial.options.map((name) => {
        const out = trial.wrong.includes(name);
        return <label key={name} className="part-choice" data-out={out || undefined}><input type="radio" name="device" value={name} checked={pick === name} disabled={out} onChange={() => setPick(name)} /><span dir={inWords ? dirOf(name) : undefined}><bdi className={inWords ? undefined : 'part-name'}>{name}</bdi>{out ? <small> {say('out')}</small> : null}</span></label>;
      })}
    </fieldset>
  );
  const help = (
    <details className="part-hint" onToggle={(e) => setHint(e.currentTarget.open)}>
      <summary><Icon name="lamp" size={21} /><span>{say(hint ? 'hint' : 'needHint')}</span><Icon name="next" size={20} width={2.6} /></summary>
      <p dir={dirOf(trial.hint)}>{trial.hint}</p>
    </details>
  );
  const miss = missed === undefined ? null : (
    <section className="part-card" data-is="wrong">
      <h2 data-focus tabIndex={-1}><Flame is="spark" size={36} /><span>{inWords ? say('notThis') : <WithNames text={(name) => say('notIt', { name })} names={[missed]} />}</span></h2>
      <p dir={dirOf(trial.hint)}>{trial.hint}</p>
    </section>
  );
  const middle = turn ? <>{choices}{missed ? null : help}</> : miss;
  const after = hint || (inWords && !turn) ? null : <p className="part-after">{turn ? say('after') : <WithNames text={(name) => say('sparkAt', { name })} names={trial.wrong} />}</p>;
  const end = <End>{turn ? <Gold type="submit" busy={busy} disabled={!pick}>{say('answer')}</Gold> : <Gold key="again" onClick={() => setTurn(true)}>{say('tryAgain')}</Gold>}</End>;
  return (
    <form className={cx('part-form', beside && 'part-form-beside')} onSubmit={(e) => { e.preventDefault(); if (pick && !busy) send('try', { pick, response_ms: Math.round(performance.now() - started) }); }}>
      {beside ? <Two words={<>{asks}{middle}{end}{after}</>} scene={<>{example}{yours}</>} /> : <>{asks}{example}{yours}{middle}{after}{end}</>}
    </form>
  );
}
