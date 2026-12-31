import type { ReactNode } from 'react';
import { Icon, Sign } from '@/features/road/signs';
import { Claim, given, verdictKey } from '@/features/study/feedback';
import { AnswerForm, type Answer } from '@/features/study/question';
import { ReportQuestion } from '@/features/study/report';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { dirOf } from '@/ui/direction';
import { Prose } from '@/ui/text';
import { Question } from './answer';
import { End, Gold, Notebook, Points, Quiet, Review, Source, Two, useBeside, WithNames, type StepProps } from './bits';
import { Flame, Net, Tray } from './net';
import { partWords } from './part-words';
import { sparksOf, type Session } from './state';

const Label = ({ children }: { children: ReactNode }) => <h2 className="part-label">{children}</h2>;
const Note = ({ children }: { children: ReactNode }) => <div className="part-note"><Icon name="lamp" size={20} width={2.2} /><p>{children}</p></div>;

/** What was wrong before, now that an answer was right: first a light, and after the next one it is crossed out. */
function Mended({ mistake, title }: { mistake: NonNullable<Session['mistake']>; title: string }) {
  const say = useWords(partWords);
  const what = mistake.missed || title;
  if (mistake.state === 'open') return null;
  if (mistake.state === 'fixed') return <div className="part-got" data-is="said"><Sign of="understood" /><div><s dir={dirOf(what)}>{what}</s><small>{say('mended')}</small></div></div>;
  return <section className="part-card" data-is="light"><Flame is="light" size={46} fresh /><div><h2>{say('light')}</h2><p dir={dirOf(what)}>{what}</p></div></section>;
}

/** The correction: what was said, what is missing, why, and where it comes from. The spark stands by what is missing, and turns into a light when it is right. */
export function Told({ session, send, busy }: StepProps) {
  const { t, percent } = useI18n();
  const say = useWords(partWords);
  const beside = useBeside();
  const { mistake, outcome, scene, track, part } = session;
  const f = session.feedback!, question = session.question!;
  const { before = 0, after = 0 } = session.growth ?? {};
  const right = f.verdict === 'correct';
  const title = track[part]?.title ?? '';
  const picked = question.kind === 'choice' || question.kind === 'multi' || question.kind === 'boolean';
  const filled = question.kind === 'cloze' || question.kind === 'numeric';
  const sparks = sparksOf(session);
  const verdict = t(verdictKey(f, outcome));

  const head = right ? <h1 className="part-verdict"><Sign of="understood" /><span>{verdict}</span></h1> : <div className="part-card" data-is="wrong"><h1><Flame is="spark" size={42} /><span>{verdict}</span></h1></div>;
  const notes = (
    <>
      {f.confused_with ? <Note>{t('study.confused', { title: f.confused_with.title })}</Note> : null}
      {f.misconception ? <Note><span dir={dirOf(f.misconception)}>{f.misconception}</span></Note> : null}
      {f.notes.includes('spelling') ? <Note>{t('study.spelling')}</Note> : null}
      {f.notes.includes('guess') ? <Note>{t('study.guessNote')}</Note> : null}
      {f.notes.includes('overconfident') ? <Note>{t('study.overconfident')}</Note> : null}
      {f.notes.includes('second_opinion') ? <Note>{t('study.secondOpinion')}</Note> : null}
      {f.claimed ? <Note>{t('study.claimed')}</Note> : null}
    </>
  );
  // A short answer is known by its points. Any other question is shown again, with its answer.
  const asked = question.kind === 'short' ? null : <Question text={question.stem} as="p" />;
  const solution = picked ? <div className="part-answer"><AnswerForm question={question} value={f.given as Answer} onChange={() => undefined} locked solution={f.solution} /></div>
    : filled ? <div><Label>{t('study.solution')}</Label><div className="part-got" data-is="said"><Sign of="understood" /><bdi className="part-number">{f.solution.text}</bdi></div></div>
      : question.kind === 'order' && !right ? <div><Label>{t('study.solution')}</Label><ol className="part-listed">{(f.solution.items ?? []).map((x) => <li key={x} dir={dirOf(x)}>{x}</li>)}</ol></div> : null;
  const said = f.matched.length > 0 ? <div><Label>{t('study.said')}</Label><Points of={f.matched} is="said" /></div> : null;
  const missing = f.missing.length > 0 ? <div><Label>{t('study.missing')}</Label><Points of={f.missing} is="missing" note={say('wants')} /></div> : null;
  const wrote = !picked && given(f) && !(filled && right) ? <div><Label>{t('study.gave')}</Label><p className="part-more whitespace-pre-line" dir={dirOf(given(f))}>{given(f)}</p></div> : null;
  const claim = f.can_claim ? <div className="part-claim"><Claim points={f.missing} onClaim={(claimed) => send('claim', { claimed })} busy={busy} /></div> : null;
  const book = mistake ? <><Mended mistake={mistake} title={title} /><Notebook session={session} /></> : null;
  const drawn = right && !mistake && scene && session.pictured ? <Tray><Net devices={scene.devices} right={scene.right} tag={scene.tag} sparks={sparks} fresh /></Tray> : null;
  const lit = drawn && sparks.length > 0 ? <div className="part-line" data-is="light"><Flame is="light" size={26} /><p><WithNames text={(name) => say('lightAt', { name, count: sparks.length })} names={sparks.map((s) => s.at)} /></p></div> : null;
  const why = f.explanation && question.kind !== 'order' ? <div><Label>{t('study.explanation')}</Label><Prose text={f.explanation} className="part-more" /></div> : null;
  const about = (
    <details className="part-about">
      <summary>{say('about')}<Icon name="down" size={15} width={2.8} /></summary>
      <div>
        {question.kind === 'short' ? <Question text={question.stem} as="p" /> : null}
        {question.kind === 'short' ? why : null}
        {after === before ? null : <p className="part-line">{t(after > before ? 'practice.grew' : 'practice.fell', { title, before: percent(before), after: percent(after) })}</p>}
        <ReportQuestion questionId={question.id} />
      </div>
    </details>
  );
  const foot = <><Source of={f.sources[0]} /><Review session={session} />{about}{session.can_park ? <Note>{t('study.parkHint')}</Note> : null}</>;
  const next = outcome === 'passed' ? t('study.next') : outcome === 'confirm' ? t('study.another') : t('study.explainAgain');
  const end = <End>{session.can_park ? <Quiet disabled={busy} onClick={() => send('park')}>{t('study.park')}</Quiet> : null}<Gold busy={busy} onClick={() => send('continue')}>{next}</Gold></End>;
  const words = <>{head}{notes}{asked}{solution}{said}{missing}{wrote}{claim}</>;
  const more = question.kind === 'short' ? null : why;
  if (!beside) return <>{words}{drawn}{lit}{book}{more}{foot}{end}</>;
  return <Two words={<>{words}{more}{end}</>} scene={<>{drawn}{lit}{book}{foot}</>} />;
}
