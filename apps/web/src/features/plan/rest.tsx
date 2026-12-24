import { lazy, Suspense, useEffect, useState } from 'react';
import { useLook } from '@/ade/theme';
import { Alive } from '@/three/gate';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Dial } from './dial';

const Glass = lazy(() => import('@/three/glass').then((m) => ({ default: m.Glass })));
const own = words({
  title: 'خد راحة', did: 'كمّلت {time}. خمس دقايق بعيد عن الشاشة، وبعدها نكمّل.', in: 'خد نفس', out: 'طلّعه براحة', breath: 'نفس على أربع ثواني، وطلّعه في ستة.', over: 'الراحة خلصت.', back: 'نكمّل',
}, {
  title: 'Take a break', did: 'You finished {time}. Five minutes away from the screen, and then we go on.', in: 'Breathe in', out: 'Let it go slowly', breath: 'Breathe in for four seconds, and out for six.', over: 'The break is over.', back: 'Go on',
});

/** Seconds. The breath out is the longer one. The movement itself is .breath in src/styles/moves.css. */
const IN = 4;
const BREATH = 10;
const REST = 5 * 60;

/**
 * Five quiet minutes after a sitting. The marks of the clock go out as they did before, and inside them a sphere of glass
 * fills and empties like a chest. Where glass cannot be drawn there is a disc, and without movement there are the words.
 */
export function Rest({ minutes: did, onDone }: { minutes: number; onDone: () => void }) {
  const { clock, minutes } = useI18n();
  const { still } = useLook();
  const say = useWords(own);
  const [began] = useState(() => performance.now());
  const [now, setNow] = useState(began);
  useEffect(() => { const timer = setInterval(() => setNow(performance.now()), 250); return () => clearInterval(timer); }, []);
  const s = (now - began) / 1000;
  const inward = s % BREATH < IN;
  const over = s >= REST;
  return (
    <section className="grid justify-items-center gap-6 text-center">
      <h1 className="text-title">{say('title')}</h1>
      <Dial share={Math.min(1, s / REST)}>
        <div className="breath size-[min(16rem,62vw)]" data-in={(inward && !over) || undefined}>
          <Alive on={!still} picture={<span className="block aspect-square w-full rounded-full bg-[radial-gradient(circle_at_34%_28%,var(--surface-raised),var(--primary-soft)_46%,color-mix(in_oklab,var(--primary)_34%,var(--primary-soft)))] shadow-soft" />}>{(tell) => <Suspense fallback={null}><Glass {...tell} /></Suspense>}</Alive>
        </div>
      </Dial>
      <div className="grid justify-items-center gap-1">
        <p aria-hidden className="font-title text-heading">{over ? say('over') : say(inward ? 'in' : 'out')}</p>
        <p role="timer" className="text-small text-muted tabular-nums">{clock(Math.max(0, REST - s))}</p>
        {over ? <p role="status" className="sr-only">{say('over')}</p> : <p className="sr-only">{say('breath')}</p>}
        <p className="measure pt-2 text-muted">{say('did', { time: minutes(did) })}</p>
      </div>
      <Button look={over ? 'primary' : 'quiet'} size="large" onClick={onDone}>{say('back')}</Button>
    </section>
  );
}
