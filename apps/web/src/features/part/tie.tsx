import { useState } from 'react';
import { Sign } from '@/features/road/signs';
import { useTie } from '@/features/study/tie';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import { TextArea } from '@/ui/field';
import { End, Filled, Gold, Two, useBeside, type StepProps } from './bits';
import { Tray } from './net';
import { partWords } from './part-words';
import { usePieces } from './pieces';

/** Two stations of the road and the cable between them: the idea, and the one that it is built on. */
export function Tie({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const say = useWords(partWords);
  const beside = useBeside();
  const [compare, setCompare] = useState(false);
  const { link } = session;
  const { text, setText, prompt, keep } = useTie(session);
  const { before, after } = usePieces();
  const both = link ? [link.other, link.concept] : [];
  const drawing = link ? (
    <Tray className="part-tie">
      <div aria-hidden className="part-stations">
        <svg viewBox="0 0 100 176" preserveAspectRatio="none"><path className="glow" d="M25.4 92Q50 97 74.600 92" /><path className="edge" d="M25.4 92Q50 97 74.600 92" /><path className="on" d="M25.4 92Q50 97 74.600 92" /><path className="lit" d="M25.4 92Q50 97 74.600 92" /></svg>
        <img src={before} alt="" /><img src={after} alt="" />
      </div>
      <ul>{both.map((c) => <li key={c.id}><Sign of="understood" /><bdi>{c.title}</bdi></li>)}</ul>
    </Tray>
  ) : null;
  const kind = link?.relation === 'contrasts' || link?.relation === 'prerequisite' ? link.relation : 'related';
  const asks = <h1>{link ? <Filled text={(concept, other) => say(`tie.${kind}`, { concept, other })} names={[<bdi key="c">{link.concept.title}</bdi>, <bdi key="o">{link.other.title}</bdi>]} /> : prompt}</h1>;
  const write = <div className="part-answer"><TextArea label={t('study.linkWrite')} hint={t('study.linkFree')} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /></div>;
  const source = !link ? null : compare ? <dl className="part-compare appear">{both.map((c) => <div key={c.id}><dt><bdi>{c.title}</bdi></dt><dd dir={dirOf(c.summary)}>{c.summary}</dd></div>)}</dl> : <Button look="plain" className="part-plain" onClick={() => setCompare(true)}>{t('study.linkCompare')}</Button>;
  const end = <End><Gold busy={busy} onClick={() => { keep(); send('continue'); }}>{say('lightIt')}</Gold></End>;
  return beside ? <Two words={<>{asks}{write}{source}{end}</>} scene={drawing} /> : <>{asks}{drawing}{write}{source}{end}</>;
}
