import { lazy, Suspense, useContext, useState } from 'react';
import { Icon, Sign } from '@/features/road/signs';
import { Rephrased, Styles, useRephrase } from '@/features/study/rephrase';
import { useAccount } from '@/app/guard';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import type { VisualSpec } from '@/features/study/visual/visual';
import { dirOf } from '@/ui/direction';
import { Prose } from '@/ui/text';
import { End, Gold, PartWays, Source, Tools, Two, useBeside, type StepProps } from './bits';
import { Flame, Net, Tray } from './net';
import { partWords } from './part-words';
import { orderOf, sparksOf, type Solved } from './state';

/** The devices once more, from the lowest number to the highest. The sign between two of them points at the smaller one. */
function Order({ scene }: { scene: Solved }) {
  const say = useWords(partWords);
  const { dir } = useI18n();
  return (
    <ol aria-label={say('order')} className="part-order">
      {orderOf(scene.devices).map(({ name, number }, i) => <li key={name} data-name={name} data-first={i === 0 || undefined}>{i ? <span aria-hidden className="part-less"><bdi dir="ltr">{dir === 'rtl' ? '>' : '<'}</bdi></span> : null}<span><bdi className="part-name">{name}</bdi> <bdi className="part-number">{number}</bdi></span></li>)}
    </ol>
  );
}

// A part with a drawing has its lab on it. One in words has a way to it, if there is one.
const LabLink = lazy(() => import('./lab-link'));
// The drawing that an author gives a part in words: steps, two sides, or layers.
const Visual = lazy(() => import('@/features/study/visual/visual').then((x) => ({ default: x.Visual })));
const Figure = ({ spec }: { spec: unknown }) => <div className="part-figure"><Suspense fallback={null}><Visual spec={spec as VisualSpec} /></Suspense></div>;

const Keep = ({ text }: { text: string }) => { const { t } = useI18n(); return text ? <div className="part-keep"><p>{t('study.mnemonic')}</p><p dir={dirOf(text)}>{text}</p></div> : null; };

/** The author's whole explanation, the example, and four other ways to say it. */
export function OtherWays({ part, sessionId, open, onClose }: { part: Schemas['ExplainOut']; sessionId: string; open: boolean; onClose: () => void }) {
  const say = useWords(partWords);
  const { t } = useI18n();
  const { explain: order } = useAccount().user.preferences;
  const ask = useRephrase(sessionId);
  const whole = <section key="whole" className="grid gap-1"><h3 className="part-sheet-name">{say('whole')}</h3><Prose text={part.text} /></section>;
  const example = part.example ? <section key="example" className="grid gap-1"><h3 className="part-sheet-name">{t('study.example')}</h3><p dir={dirOf(part.example)}>{part.example}</p></section> : null;
  return (
    <Dialog open={open} onClose={onClose} title={say('otherWay')} className="part-sheet">
      <Rephrased ask={ask} className="part-said appear" />
      <section className="grid gap-2"><h3 className="part-sheet-name">{t('study.rephraseTitle')}</h3><Styles ask={ask} /></section>
      {order === 'example_first' ? [example, whole] : [whole, example]}
    </Dialog>
  );
}

const Lab = () => { const say = useWords(partWords); const ways = useContext(PartWays); return <Button look="quiet" className="part-lab" onClick={ways.lab}>{say('lab')}<Icon name="next" size={18} width={2.6} /></Button>; };

/** What the guess was about, in few words: how it went, the point, and what to remember. */
export function Understand({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const beside = useBeside();
  const [other, setOther] = useState(false);
  const part = session.explain!, scene = session.scene!;
  const line = scene.line ? <p className="part-line-up" data-is={scene.found ? 'right' : 'told'}>{scene.found ? <Sign of="understood" /> : <Flame is="spark" size={32} />}<span dir={dirOf(scene.line)}>{scene.line}</span></p> : null;
  const name = <div className="part-heading"><h1><bdi>{part.title}</bdi></h1>{scene.name ? <p>{scene.name}</p> : null}</div>;
  const solved = !session.pictured ? part.visual ? <Figure spec={part.visual} /> : null : <Tray><Net devices={scene.devices} right={scene.right} tag={scene.tag} sparks={sparksOf(session)} />{beside ? null : <Lab />}</Tray>;
  // Whoever changed the words of this part by hand reads those, and not the few that go with the drawing.
  const words = scene.point ? <div className="part-words"><p className="part-point" dir={dirOf(scene.point)}><span>{scene.point}</span></p><p className="part-more" dir={dirOf(scene.text)}>{scene.text}</p></div> : <Prose text={part.text} className="part-more" />;
  const end = <End><Gold busy={busy} onClick={() => send('ready')}>{t('study.ready')}</Gold></End>;
  const tools = <><Tools lab={beside && session.pictured} onOther={() => setOther(true)} />{session.pictured ? null : <Suspense fallback={null}><LabLink idea={part.title} /></Suspense>}</>;
  const order = session.pictured ? <Order scene={scene} /> : null;
  return (
    <>
      {beside ? <Two words={<>{line}{name}{words}<Keep text={part.mnemonic} /><Source of={part.sources[0]} />{end}</>} scene={<>{solved}{order}{tools}</>} />
        : <>{line}{name}{solved}{words}{order}<Keep text={part.mnemonic} /><Source of={part.sources[0]} />{tools}{end}</>}
      <OtherWays part={part} sessionId={session.id} open={other} onClose={() => setOther(false)} />
    </>
  );
}
