import { lazy, Suspense, useEffect, useState } from 'react';
import { useLook } from '@/ade/theme';
import { Alive } from '@/three/gate';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Switch } from '@/ui/choice';
import { Dial } from './dial';
import { keepAlong, leftOf, pause, REST, resume, type Break } from './rest-time';

const Glass = lazy(() => import('@/three/glass').then((m) => ({ default: m.Glass })));
const own = words({
  title: 'خد راحة', did: 'كمّلت {time}. خمس دقايق بعيد عن الشاشة، وبعدها نكمّل.', in: 'خد نفس', out: 'طلّعه براحة', breath: 'نفس على أربع ثواني، وطلّعه في ستة.', over: 'الراحة خلصت.',
  wait: 'وقّف', go: 'كمّل الراحة', skip: 'عدّي الراحة', back: 'نكمّل', along: 'اتنفّس معاه',
}, {
  title: 'Take a break', did: 'You finished {time}. Five minutes away from the screen, and then we go on.', in: 'Breathe in', out: 'Let it go slowly', breath: 'Breathe in for four seconds, and out for six.', over: 'The break is over.',
  wait: 'Pause', go: 'Go on with the break', skip: 'Skip the break', back: 'Go on', along: 'Breathe along',
});

/** Seconds. The breath out is the longer one. The movement itself is .breath in src/styles/moves.css. */
const IN = 4;
const BREATH = 10;

/**
 * Five quiet minutes after a sitting. The time stands largest, because it is read from across the room. Above it the
 * marks of the clock go out as they did before, and inside them a sphere of glass fills and empties like a chest, for
 * whoever wants to breathe along. Where glass cannot be drawn there is a disc, and without movement there are the words.
 */
export function Rest({ rest, along: begun, onKeep, onDone }: { rest: Break; along: boolean; onKeep: (rest: Break) => void; onDone: () => void }) {
  const { clock, minutes } = useI18n();
  const { still } = useLook();
  const say = useWords(own);
  const [now, setNow] = useState(() => Date.now());
  const [along, setAlong] = useState(begun);
  const waiting = rest.left !== undefined;
  useEffect(() => {
    if (waiting) return;
    const tell = () => setNow(Date.now());
    const timer = setInterval(tell, 250);
    // A page that was in the background says the right time in its first moment back.
    document.addEventListener('visibilitychange', tell);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tell); };
  }, [waiting]);
  const left = leftOf(rest, now);
  const over = left <= 0;
  const breathes = along && !waiting && !over;
  const inward = (REST - left) % BREATH < IN;
  return (
    <section className="grid justify-items-center gap-5 text-center">
      <h1 className="text-title">{say('title')}</h1>
      <Dial share={1 - left / REST} className="w-[min(18rem,62vw,40dvh)]">
        <div className="breath size-[min(12rem,41vw,26.5dvh)]" data-in={(inward && breathes) || undefined}>
          <Alive on={!still && breathes} picture={<span className="block aspect-square w-full rounded-full bg-[radial-gradient(circle_at_34%_28%,var(--surface-raised),var(--primary-soft)_46%,color-mix(in_oklab,var(--primary)_34%,var(--primary-soft)))] shadow-soft" />}>{(tell) => <Suspense fallback={null}><Glass {...tell} /></Suspense>}</Alive>
        </div>
      </Dial>
      <div className="grid justify-items-center gap-1">
        <p role="timer" className="font-title text-[clamp(3rem,15vw,4.6rem)] leading-none tabular-nums">{clock(left)}</p>
        {over ? <p role="status" className="font-title text-heading">{say('over')}</p> : <p aria-hidden className="min-h-[1.5em] font-title text-heading text-muted">{breathes ? say(inward ? 'in' : 'out') : null}</p>}
        {breathes ? <p className="sr-only">{say('breath')}</p> : null}
        <p className="measure pt-1 text-muted">{say('did', { time: minutes(rest.minutes) })}</p>
      </div>
      {over ? <Button size="large" onClick={onDone}>{say('back')}</Button> : (
        <div className="grid justify-items-center gap-3">
          <div className="flex flex-wrap justify-center gap-2">
            <Button look="quiet" onClick={() => { const at = Date.now(); setNow(at); onKeep(waiting ? resume(rest, at) : pause(rest, at)); }}>{say(waiting ? 'go' : 'wait')}</Button>
            <Button look="plain" onClick={onDone}>{say('skip')}</Button>
          </div>
          <div className="w-56"><Switch label={say('along')} checked={along} onChange={(on) => { setAlong(on); void keepAlong(on); }} /></div>
        </div>
      )}
    </section>
  );
}
