import { useContext, useId, type ReactNode } from 'react';
import { FullScreen } from '@/app/focus';
import { Icon, Sign } from '@/features/road/signs';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import type { Piece } from '@/ui/progress';
import { PartWays, type Send } from './bits';
import { partWords } from './part-words';
import { usePieces } from './pieces';
import { phaseOf, type Session } from './state';

/** A strip of the subject's place over the page: what this is, how far it is, and one way out. Whatever is wanted seldom stands behind the second line. */
export function Strip({ session, pieces, seconds, send, busy, onLeave }: { session: Session; pieces: Piece[]; seconds: number; send: Send; busy: boolean; onLeave: () => void }) {
  const say = useWords(partWords);
  const { number } = useI18n();
  const id = useId();
  const { lesson_title: lesson, part, track } = session;
  const { strip } = usePieces();
  return (
    <header data-chrome className="part-strip">
      <div aria-hidden className="part-night"><img src={strip} alt="" /></div>
      <IconButton label={say('leave')} onClick={onLeave} className="part-close"><Icon name="close" size={26} width={2.8} /></IconButton>
      <div className="part-where">
        {/* A question does not say which lesson it belongs to: the name can be the answer. */}
        <p className="part-lesson" dir={dirOf(lesson || say('fromMemory'))}>{lesson || say('fromMemory')}</p>
        <button type="button" popoverTarget={id} className="part-at">{say('at', { at: number(part + 1), total: number(track.length) })}<Icon name="down" size={15} width={2.8} /></button>
      </div>
      <Behind id={id} session={session} pieces={pieces} seconds={seconds} send={send} busy={busy} />
    </header>
  );
}

function Behind({ id, session, pieces, seconds, send, busy }: { id: string; session: Session; pieces: Piece[]; seconds: number; send: Send; busy: boolean }) {
  const say = useWords(partWords);
  const { clock } = useI18n();
  const ways = useContext(PartWays);
  const { step, track } = session;
  const away = (press: () => void, name: string, icon: ReactNode) => <Button look="quiet" className="part-tool" icon={icon} disabled={busy} popoverTarget={id} popoverTargetAction="hide" onClick={press}>{name}</Button>;
  // Where something is explained these two stand on the page itself.
  const onPage = step === 'explain' || step === 'repair';
  return (
    <div id={id} popover="auto" className="part-parts">
      <p className="part-parts-name">{say('parts')}</p>
      <ol aria-label={say('parts')}>
        {track.map((x, i) => <li key={i} data-is={pieces[i]} aria-current={pieces[i] === 'now' ? 'step' : undefined}><span className="min-w-0 flex-1">{x.title ? <bdi>{x.title}</bdi> : say('open')}</span><span className="part-parts-is">{say(`results.${pieces[i]!}`)}</span></li>)}
      </ol>
      <div className="part-line"><Icon name="clock" size={20} width={2.2} /><span className="flex-1">{say('time')}</span><span role="timer" className="tabular-nums">{clock(seconds)}</span><FullScreen /></div>
      {onPage ? null : (
        <div className="part-tools">
          {away(ways.ask, say(step === 'recall' || step === 'try' ? 'askHint' : 'ask'), <Icon name="ask" size={19} width={2.2} />)}
          {away(ways.notes, say('notes'), <Icon name="note" size={19} width={2.2} />)}
          {step === 'try' ? away(() => send('skip'), say('skip'), <Icon name="books" size={19} width={2.2} />) : null}
        </div>
      )}
    </div>
  );
}

const STEPS = ['try', 'understand', 'answer'] as const;
/** Try, understand, answer. A guess that was not made is not said to be done. */
export function Steps({ session }: { session: Session }) {
  const say = useWords(partWords);
  const at = phaseOf(session);
  return (
    <ol aria-label={say('steps')} className="part-steps">
      {STEPS.map((name, i) => {
        const is = i === at ? 'now' : i > at ? 'left' : name === 'try' && !session.tried ? 'past' : 'done';
        return <li key={name} data-is={is} aria-current={is === 'now' ? 'step' : undefined}><i aria-hidden /><span className="part-steps-name">{is === 'done' ? <Sign of="understood" /> : null}<span>{say(`step.${name}`)}</span></span><span className="sr-only"> {say(`is.${is}`)}</span></li>;
      })}
    </ol>
  );
}
