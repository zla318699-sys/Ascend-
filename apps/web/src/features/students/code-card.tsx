import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { Schemas } from '@/api/types';
import { Named } from '@/features/road/named';
import { useWords } from '@/i18n/words';
import { useToast } from '@/ui/feedback';
import { studentWords } from './student-words';

/** The code, this once. The server keeps a digest of it, so nobody can show it again. */
export function CodeCard({ code }: { code: Schemas['NewCodeOut'] }) {
  const say = useWords(studentWords);
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = useMutation({ mutationFn: () => navigator.clipboard.writeText(code.code), onSuccess: () => { setCopied(true); setTimeout(() => setCopied(false), 2400); }, onError: () => toast(say('notCopied'), 'error') });
  // The phone asks where to. It goes as words: in an address it would stay in histories and logs.
  const send = useMutation({ mutationFn: () => navigator.share({ text: say('message', { code: code.code }) }), onError: (e) => { if (e.name !== 'AbortError') copy.mutate(); } });
  const named = (of: 'codeOf' | 'send') => <Named say={say} of={of} title={code.name} />;
  return (
    <>
      <section className="learner-card learner-code" role="status">
        <h2 className="road-title">{named('codeOf')}</h2>
        <p dir="ltr" className="learner-groups" aria-label={say('codeOf', { title: code.name })} role="img">{code.code.split('-').map((g) => <span key={g}>{g}</span>)}</p>
        <p className="learner-once">{say('once')}</p>
        <p className="road-under">{say('lost')}</p>
      </section>
      <p className="road-under learner-aside">{say('closes')}</p>
      <div className="learner-ways">
        <button type="button" className="road-quiet" onClick={() => copy.mutate()}><span aria-live="polite">{copied ? say('copied') : say('copy')}</span></button>
        {'share' in navigator ? <button type="button" className="road-gold" onClick={() => send.mutate()}>{named('send')}</button> : null}
      </div>
    </>
  );
}
