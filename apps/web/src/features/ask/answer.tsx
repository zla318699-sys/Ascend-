import { BookOpenText, ChevronDown, FileSearch, Quote, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { dirOf } from '@/ui/direction';
import { Prose } from '@/ui/text';
import { Working } from '@/ui/working';

type Message = Schemas['MessageOut'];

const own = words({
  how: 'إزاي وصلت لها', looked: 'دوّرت في {where}', kept: { one: 'لقيت مقطع واحد قريب من سؤالك', two: 'لقيت مقطعين قريبين من سؤالك', few: 'لقيت {count} مقاطع قريبة من سؤالك', many: 'لقيت {count} مقطع قريب من سؤالك', other: 'لقيت {count} مقطع قريب من سؤالك' },
  quoted: 'نقلت الكلام زي ما هو مكتوب، من غير ما أزوّد عليه', phrased: 'نموذج لغوي صاغها من المقاطع دي بس',
}, {
  how: 'How I got there', looked: 'Looked in {where}', kept: { one: 'Found one passage close to your question', other: 'Found {count} passages close to your question' },
  quoted: 'Copied the words as they are written, and added none', phrased: 'A language model phrased it from these passages only',
});

/**
 * How an answer was found, one line that opens. Each step is something that did happen and is in the answer itself.
 * The form follows the Tool Call Card of affectUI (MIT, (c) 2026 Florian Höller), in the parts and inks of ASCEND.
 */
function How({ message, where }: { message: Message; where: string }) {
  const say = useWords(own);
  const { still } = useLook();
  // It may open behind the box that floats above the page, so it is brought into view, once it is as tall as it will be.
  const shown = async (it: HTMLElement) => { await Promise.allSettled(it.getAnimations({ subtree: true }).map((a) => a.finished)); it.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); };
  const steps = [
    { icon: FileSearch, text: say('looked', { where }) },
    { icon: BookOpenText, text: say('kept', { count: message.sources.length }) },
    message.method === 'model' ? { icon: Sparkles, text: say('phrased') } : { icon: Quote, text: say('quoted') },
  ];
  return (
    <details className="group/how text-small text-muted" onToggle={(e) => { if (e.currentTarget.open) void shown(e.currentTarget); }}>
      <summary className="tap inline-flex list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">{say('how')}<ChevronDown size={16} aria-hidden className="transition-transform duration-(--motion-calm) group-open/how:rotate-180" /></summary>
      <ol className="grid gap-0 pb-1">{steps.map(({ icon: Icon, text }, i) => (
        <li key={i} className="relative flex items-start gap-3 pb-3 not-last:before:absolute not-last:before:start-[0.84375rem] not-last:before:top-8 not-last:before:bottom-1 not-last:before:w-px not-last:before:bg-line-strong">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-icon"><Icon size={15} aria-hidden /></span><bdi className="pt-0.5">{text}</bdi>
        </li>
      ))}</ol>
    </details>
  );
}

/** The pages an answer rests on, laid down one after another like sheets on a desk. Each opens at its own place. */
const Pages = ({ sources, body }: { sources: Message['sources']; body: string }) => (
  <ol className="grid gap-2.5">
    {sources.map((s, i) => (
      <li key={i} className="set-down" style={{ animationDelay: `${i * 90}ms` }}>
        <blockquote className="tile ink-room grid gap-1 rounded-tile rounded-ss-[0.4rem] px-5 py-4">{s.quote || body ? <p dir={dirOf(s.quote || body)} className="measure">{s.quote || body}</p> : null}<footer><SourceLine source={s} /></footer></blockquote>
      </li>
    ))}
  </ol>
);

function Answer({ message, where }: { message: Message; where: string }) {
  const { t } = useI18n();
  const { method, sources, body } = message;
  if (method === 'exam_open') return <p className="text-muted">{t('ask.examOpen')}</p>;
  // No answer is invented. What would help is a file that has it, and that is one press away.
  if (method === 'none') return <div className="grid justify-items-start gap-2"><p className="text-muted">{t('ask.none')}</p><LinkButton look="quiet" to="/library" className="text-small">{t('today.emptyAction')}</LinkButton></div>;
  if (method === 'hint') return <div className="grid gap-1"><p className="text-muted">{t('ask.hintLead')}</p><p dir={dirOf(body)} className="text-lead">{body}</p><SourceLine source={sources[0]} /></div>;
  if (method === 'model') return (
    <div className="grid gap-3"><Prose text={body} /><div className="grid gap-2"><p className="text-small text-muted">{t('ask.model')}</p><Pages sources={sources} body="" /></div><How message={message} where={where} /></div>
  );
  return <div className="grid gap-3"><p className="text-small text-muted">{t('ask.sources')}</p><Pages sources={sources} body={body} /><How message={message} where={where} /></div>;
}

function Bubble({ who, children, quiet }: { who: string; children: ReactNode; quiet?: boolean }) {
  return <p className={cx('w-fit max-w-[88%] justify-self-start rounded-tile rounded-ss-[6px] bg-primary px-5 py-3 text-on-primary shadow-[var(--control-shadow)]', quiet && 'opacity-75')} dir="auto"><span className="sr-only">{who}: </span>{children}</p>;
}

/** A talk as it is: what was asked, what was found, and the question that is on its way. */
export function Thread({ messages, where, waiting }: { messages: Message[]; where: string; waiting?: string | undefined }) {
  const { t } = useI18n();
  return (
    <div role="log" aria-label={t('ask.title')} className="grid gap-6">
      {messages.map((m) => (m.role === 'learner' ? <Bubble key={m.id} who={t('ask.you')}>{m.body}</Bubble> : <article key={m.id} className="appear"><span className="sr-only">{t('ask.tutor')}: </span><Answer message={m} where={where} /></article>))}
      {waiting !== undefined ? <><Bubble who={t('ask.you')} quiet>{waiting}</Bubble><p role="status" className="flex items-center gap-3 text-muted"><Working doing="searching" /><span className="sheen">{t('ask.thinking')}</span></p></> : null}
    </div>
  );
}
