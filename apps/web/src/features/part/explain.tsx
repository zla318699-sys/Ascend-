import { useContext, useState } from 'react';
import { Icon, Sign } from '@/features/road/signs';
import { Rephrased, Styles, useRephrase } from '@/features/study/rephrase';
import { useAccount } from '@/app/guard';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { dirOf } from '@/ui/direction';
import { Prose } from '@/ui/text';
import { End, Gold, PartWays, Quiet, Source, Tools, Two, useBeside, type StepProps } from './bits';
import { Flame, Net, Tray } from './net';
import { partWords } from './part-words';
import { orderOf, sparksOf, stagesOf, type Solved } from './state';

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

const Keep = ({ text }: { text: string }) => { const { t } = useI18n(); return text ? <div className="part-keep"><p>{t('study.mnemonic')}</p><p dir={dirOf(text)}>{text}</p></div> : null; };

/** The author's whole explanation, the example, and four other ways to say it. */
function OtherWays({ part, sessionId, open, onClose }: { part: Schemas['ExplainOut']; sessionId: string; open: boolean; onClose: () => void }) {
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

/** What the drawing showed, in few words: how the guess went, the point, and what to remember. */
export function Understand({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const beside = useBeside();
  const [other, setOther] = useState(false);
  const part = session.explain!, scene = session.scene!;
  const line = scene.line ? <p className="part-line-up" data-is={scene.found ? 'right' : 'told'}>{scene.found ? <Sign of="understood" /> : <Flame is="spark" size={32} />}<span dir={dirOf(scene.line)}>{scene.line}</span></p> : null;
  const name = <div className="part-heading"><h1><bdi>{part.title}</bdi></h1>{scene.name ? <p>{scene.name}</p> : null}</div>;
  const solved = <Tray><Net devices={scene.devices} right={scene.right} tag={scene.tag} sparks={sparksOf(session)} />{beside ? null : <Lab />}</Tray>;
  // Whoever changed the words of this part by hand reads those, and not the few that go with the drawing.
  const words = scene.point ? <div className="part-words"><p className="part-point" dir={dirOf(scene.point)}><span>{scene.point}</span></p><p className="part-more" dir={dirOf(scene.text)}>{scene.text}</p></div> : <Prose text={part.text} className="part-more" />;
  const end = <End><Gold busy={busy} onClick={() => send('ready')}>{t('study.ready')}</Gold></End>;
  const tools = <Tools lab={beside} onOther={() => setOther(true)} />;
  return (
    <>
      {beside ? <Two words={<>{line}{name}{words}<Keep text={part.mnemonic} /><Source of={part.sources[0]} />{end}</>} scene={<>{solved}<Order scene={scene} />{tools}</>} />
        : <>{line}{name}{solved}{words}<Order scene={scene} /><Keep text={part.mnemonic} /><Source of={part.sources[0]} />{tools}{end}</>}
      <OtherWays part={part} sessionId={session.id} open={other} onClose={() => setOther(false)} />
    </>
  );
}

/** The same from another side, after an answer that missed something: where the numbers are equal, step by step. */
export function Again({ session, send, busy }: StepProps) {
  const { t, tx, number } = useI18n();
  const beside = useBeside();
  const [other, setOther] = useState(false);
  const part = session.repair!, scene = session.scene!, { tie } = scene;
  const { lead, steps } = stagesOf(part.text);
  // The drawing of the tie belongs to these very steps. Other words get the network that they know.
  const fits = steps.length > 0 && steps.length === tie.says.length;
  const why = part.cause ? <p className="part-line-up" data-is="told"><Flame is="spark" size={32} /><span>{tx('study.cause', part.cause.kind).replace('{title}', part.cause.concept?.title ?? '')}</span></p> : null;
  const name = <h1>{t('study.repairTitle')}</h1>;
  const drawing = <Tray>{fits ? <Net devices={tie.devices} right={tie.right} tag={scene.tag} /> : <Net devices={scene.devices} right={scene.right} tag={scene.tag} />}</Tray>;
  const words = fits ? (
    <div className="part-words">
      <p className="part-point" dir={dirOf(lead)}>{lead}</p>
      <ol className="part-stages">{steps.map((step, i) => <li key={step}><span aria-hidden className="part-stage">{number(i + 1)}</span><div><p dir={dirOf(step)}>{step}</p><p className="part-comes" dir={dirOf(tie.says[i])}>{tie.says[i]}</p></div></li>)}</ol>
    </div>
  ) : <Prose text={part.text} className="part-more" />;
  const mixed = part.confused_with ? <section className="part-keep"><h2>{t('study.notThis')}</h2><p><bdi>{part.confused_with.title}</bdi></p><p className="part-comes" dir={dirOf(part.confused_with.summary)}>{part.confused_with.summary}</p></section> : null;
  const tools = <Tools lab onOther={() => setOther(true)} />;
  const end = <End>{session.can_park ? <Quiet disabled={busy} onClick={() => send('park')}>{t('study.park')}</Quiet> : null}<Gold busy={busy} onClick={() => send('ready')}>{t('study.askNow')}</Gold></End>;
  return (
    <>
      {beside ? <Two words={<>{why}{name}{words}{mixed}<Source of={part.sources[0]} />{end}</>} scene={<>{drawing}{tools}</>} />
        : <>{why}{name}{drawing}{words}{mixed}<Source of={part.sources[0]} />{tools}{end}</>}
      <OtherWays part={part} sessionId={session.id} open={other} onClose={() => setOther(false)} />
    </>
  );
}
