import { ArrowUp, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { dirWritten } from '@/ui/direction';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { Riding } from '@/ui/working';
import { Thread } from './answer';
import { useTalk } from './talk';

const own = words({
  explain: 'وضّح «{title}»', difference: 'الفرق بينه وبين «{other}»', source: 'هات المصدر', quiz: 'اسألني فيه', hint: 'اديني تلميح',
  askDifference: 'إيه الفرق بين {title} و{other}؟', askHint: 'اديني تلميح على السؤال المفتوح', closed: 'السؤال مفتوح، فمش هقولك إجابته. أقدر أديك أول الخيط.', only: 'الإجابة من ملفاتك ودروسك بس.', placeholder: 'اكتب سؤالك',
}, {
  explain: 'Explain “{title}”', difference: 'How it differs from “{other}”', source: 'Show the source', quiz: 'Ask me about it', hint: 'Give me a hint',
  askDifference: 'What is the difference between {title} and {other}?', askHint: 'Give me a hint for the open question', closed: 'The question is open, so its answer stays with me. I can give you the start of the thread.', only: 'Answers come from your files and lessons only.', placeholder: 'Write your question',
});

const talkKey = (session: string) => `ascend.talk.${session}`;
const kept = (session: string) => { try { return sessionStorage.getItem(talkKey(session)) ?? undefined; } catch { return undefined; } };

/**
 * The tutor beside a lesson. It is the one of the Ask page and answers from the same files. What fits this part is one
 * press away, and while its question is open there is a hint and nothing more: the server sees to that.
 */
export default function Beside({ session, subject, part, contrasts, open, title, onSource, onQuiz, onClose }: { session: string; subject: string; /** The part that is on the page. Nothing while its question is open: the name can be the answer. */ part: string | null; contrasts: string[]; open: boolean; title: string; onSource?: (() => void) | undefined; onQuiz?: (() => void) | undefined; onClose?: () => void }) {
  const { t } = useI18n();
  const say = useWords(own);
  const [id, setId] = useState(() => kept(session));
  const { talk, send, ask, text, setText, messages, waiting } = useTalk({ id, subject, onMade: (made) => { setId(made); try { sessionStorage.setItem(talkKey(session), made); } catch { /* it is in the list of talks */ } } });
  const end = useRef<HTMLDivElement>(null);
  const count = messages.length + (waiting === undefined ? 0 : 1);
  useEffect(() => { if (count > 0) end.current?.scrollIntoView({ block: 'nearest' }); }, [count]);
  const other = contrasts[0];
  return (
    <div className="flex min-h-full flex-col gap-4">
      {onClose ? <header className="flex items-center justify-between gap-2"><h2 className="text-heading">{title}</h2><IconButton label={t('common.close')} onClick={onClose}><X size={20} aria-hidden /></IconButton></header> : null}
      <p className="text-small text-muted">{say(open ? 'closed' : 'only')}</p>
      {id && talk.isPending ? <LoadingBlock lines={3} /> : <Thread messages={messages} where={t('ask.all')} waiting={waiting} />}
      {send.isError ? <ErrorState error={send.error} onRetry={() => ask(text)} /> : null}
      <div ref={end} />
      <div className="mt-auto grid gap-2.5">
        <div className="flex flex-wrap gap-2 [&>button]:px-4 [&>button]:text-small">
          {open ? <Button look="quiet" disabled={send.isPending} onClick={() => ask(say('askHint'))}>{say('hint')}</Button> : null}
          {part ? <Button look="quiet" disabled={send.isPending} onClick={() => ask(t('ask.starter', { title: part }))}><bdi>{say('explain', { title: part })}</bdi></Button> : null}
          {part && other ? <Button look="quiet" disabled={send.isPending} onClick={() => ask(say('askDifference', { title: part, other }))}><bdi>{say('difference', { other })}</bdi></Button> : null}
          {onSource ? <Button look="quiet" onClick={onSource}>{say('source')}</Button> : null}
          {onQuiz ? <Button look="quiet" onClick={onQuiz}>{say('quiz')}</Button> : null}
        </div>
        <form className="field relative flex items-end gap-2 rounded-control p-1" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <Riding on={send.isPending} />
          <textarea rows={1} dir={dirWritten(text)} value={text} maxLength={2000} aria-label={say('placeholder')} placeholder={say('placeholder')} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }}
            className="field-sizing-content max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none" />
          <Button type="submit" aria-label={t('ask.send')} disabled={!text.trim()} busy={send.isPending} className="px-3.5"><ArrowUp size={20} aria-hidden /></Button>
        </form>
      </div>
    </div>
  );
}
