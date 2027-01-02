import { useState } from 'react';
import { useI18n } from '@/i18n';
import { dirOf } from '@/ui/direction';
import { Prose } from '@/ui/text';
import { End, Gold, Quiet, Source, Tools, Two, useBeside, type StepProps } from './bits';
import { OtherWays } from './explain';
import { Flame, Net, Tray } from './net';
import { stagesOf } from './state';

/** The same from another side, after an answer that missed something: where the numbers are equal, step by step. */
export function Again({ session, send, busy }: StepProps) {
  const { t, tx, number } = useI18n();
  const beside = useBeside();
  const [other, setOther] = useState(false);
  const part = session.repair!, scene = session.scene!, { tie } = scene;
  const { lead, steps } = stagesOf(part.text);
  // The drawing of the tie belongs to these very steps. Other words get the network that they know.
  const tied = tie && steps.length > 0 && steps.length === tie.says.length ? tie : null;
  const why = part.cause ? <p className="part-line-up" data-is="told"><Flame is="spark" size={32} /><span>{tx('study.cause', part.cause.kind).replace('{title}', part.cause.concept?.title ?? '')}</span></p> : null;
  const name = <h1>{t('study.repairTitle')}</h1>;
  const drawing = !session.pictured ? null : <Tray>{tied ? <Net devices={tied.devices} right={tied.right} tag={scene.tag} /> : <Net devices={scene.devices} right={scene.right} tag={scene.tag} />}</Tray>;
  const words = tied ? (
    <div className="part-words">
      <p className="part-point" dir={dirOf(lead)}>{lead}</p>
      <ol className="part-stages">{steps.map((step, i) => <li key={step}><span aria-hidden className="part-stage">{number(i + 1)}</span><div><p dir={dirOf(step)}>{step}</p><p className="part-comes" dir={dirOf(tied.says[i])}>{tied.says[i]}</p></div></li>)}</ol>
    </div>
  ) : <Prose text={part.text} className="part-more" />;
  const mixed = part.confused_with ? <section className="part-keep"><h2>{t('study.notThis')}</h2><p><bdi>{part.confused_with.title}</bdi></p><p className="part-comes" dir={dirOf(part.confused_with.summary)}>{part.confused_with.summary}</p></section> : null;
  const tools = <Tools lab={session.pictured} onOther={() => setOther(true)} />;
  const end = <End>{session.can_park ? <Quiet disabled={busy} onClick={() => send('park')}>{t('study.park')}</Quiet> : null}<Gold busy={busy} onClick={() => send('ready')}>{t('study.askNow')}</Gold></End>;
  return (
    <>
      {beside ? <Two words={<>{why}{name}{words}{mixed}<Source of={part.sources[0]} />{end}</>} scene={<>{drawing}{tools}</>} />
        : <>{why}{name}{drawing}{words}{mixed}<Source of={part.sources[0]} />{tools}{end}</>}
      <OtherWays part={part} sessionId={session.id} open={other} onClose={() => setOther(false)} />
    </>
  );
}
