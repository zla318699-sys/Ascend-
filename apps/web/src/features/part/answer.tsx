import { useState } from 'react';
import { Icon } from '@/features/road/signs';
import { readDraft, writeDraft } from '@/features/study/draft';
import { AnswerForm, ConfidencePicker, isFilled, nothing, type Answer, type Confidence } from '@/features/study/question';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { dirOf } from '@/ui/direction';
import { End, Gold, Quiet, Two, useBeside, type StepProps } from './bits';
import { Tray } from './net';
import { partWords } from './part-words';
import { piece } from './pieces';

/** The first line asks. What follows is the text that is asked about. */
export function Question({ text, as: Heading = 'h1' }: { text: string; as?: 'h1' | 'p' }) {
  const [first, ...rest] = text.split('\n');
  return <div className="part-asks" data-long={(first?.length ?? 0) > 70 || undefined}><Heading dir={dirOf(first)}>{first}</Heading>{rest.length > 0 ? <p dir={dirOf(rest.join(' '))} className="part-quoted">{rest.join('\n').replace(/^«|»$/g, '')}</p> : null}</div>;
}

/** A question from memory. The explanation is covered, and so is every name that would give the answer away. */
export function Ask({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const say = useWords(partWords);
  const beside = useBeside();
  const question = session.question!;
  const [answer, setAnswer] = useState<Answer>(() => readDraft(question.id));
  const [sure, setSure] = useState<Confidence | null>(null);
  const [started] = useState(() => performance.now());
  // An order starts from the one that is shown, so it counts as filled.
  const value: Answer = question.kind === 'order' && !answer.order ? { order: question.options.map((o) => o.id) } : answer;
  const submit = (given: Answer) => { writeDraft(question.id, null); send('answer', { answer: given, confidence: sure, response_ms: Math.round(performance.now() - started) }); };
  const back = <Button look="plain" className="part-plain" disabled={busy} onClick={() => send('reread')}>{say('reread')}</Button>;
  const hidden = <div className="part-hidden"><Icon name="hidden" size={20} width={2.1} /><p>{say('hidden')}</p>{back}</div>;
  // A question with choices is long, and a covered drawing under it would only be in the way.
  const roomy = question.kind === 'short' || question.kind === 'cloze' || question.kind === 'numeric' || beside;
  const covered = roomy && session.pictured ? (
    <Tray className="part-covered"><div aria-hidden className="part-covers"><i /><img src={piece.out} alt="" /><img src={piece.out} alt="" /><img src={piece.out} alt="" /></div>{hidden}</Tray>
  ) : hidden;
  const form = (
    <>
      <Question text={question.stem} />
      <div className="part-answer"><AnswerForm question={question} value={answer} onChange={(next) => { setAnswer(next); writeDraft(question.id, next); }} /></div>
      <div className="part-sure"><ConfidencePicker value={sure} onChange={setSure} /></div>
    </>
  );
  const end = <End><Quiet disabled={busy} onClick={() => submit(nothing(question.kind))}>{t('study.dontKnow')}</Quiet><Gold type="submit" busy={busy} disabled={!isFilled(question.kind, value)}>{say('answer')}</Gold></End>;
  return (
    <form className={cx('part-form', beside && 'part-form-beside')} onSubmit={(e) => { e.preventDefault(); if (isFilled(question.kind, value) && !busy) submit(value); }}>
      {beside ? <Two words={<>{form}{end}</>} scene={covered} /> : <>{form}{covered}{end}</>}
    </form>
  );
}
