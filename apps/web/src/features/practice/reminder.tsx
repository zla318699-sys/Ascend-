import { ApiError } from '@/api/client';
import { Actions } from '@/app/focus';
import { useMistake } from '@/features/mistakes/use-mistake';
import { Sides, useWhy } from '@/features/mistakes/why';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import { ErrorState, LoadingBlock, Notice } from '@/ui/feedback';
import { Prose } from '@/ui/text';

const own = words({
  head: 'تذكير سريع', example: 'مثال', hold: 'تفتكرها كده', then: { one: 'بعده سؤال واحد، غير اللي غلطت فيه. لو صح، الفكرة تتصلّح.', two: 'بعده سؤالين مختلفين، غير اللي غلطت فيه. لو الاتنين صح، الفكرة تتصلّح.', other: 'بعده سؤالين مختلفين، غير اللي غلطت فيه. لو الاتنين صح، الفكرة تتصلّح.' },
  ready: 'جاهز للأسئلة', locked: 'عندك امتحان مفتوح. التذكير هيرجع بعد ما تسلّمه.', exams: 'افتح الامتحانات',
}, {
  head: 'A quick reminder', example: 'Example', hold: 'A way to hold on to it', then: { one: 'Then one question, not the one you missed. If it is right, the idea is put right.', other: 'Then two different questions, not the one you missed. If both are right, the idea is put right.' },
  ready: 'Ready for the questions', locked: 'You have an exam open. The reminder comes back once you hand it in.', exams: 'Open the exams',
});

/** The idea in other words, just before it is asked again. The question that was missed and its solution have no place here. */
export function Reminder({ concept, onReady }: { concept: string; onReady: () => void }) {
  const say = useWords(own);
  const why = useWhy();
  const { t } = useI18n();
  const found = useMistake(concept);
  if (found.isPending) return <LoadingBlock lines={5} />;
  // Nothing went wrong with it, or not any more: then there is nothing to be reminded of.
  if (found.isError) return found.error instanceof ApiError && found.error.status === 404 ? <Actions><Button onClick={onReady}>{say('ready')}</Button></Actions> : <ErrorState error={found.error} onRetry={() => void found.refetch()} />;
  const d = found.data;
  if (d.locked) return <Notice tone="info" action={<LinkButton look="plain" to="/exams">{say('exams')}</LinkButton>}>{say('locked')}</Notice>;
  return (
    <>
      <div className="grid gap-6">
        <header className="grid gap-1"><p className="text-small text-muted">{say('head')}</p><h1 className="text-title"><bdi>{d.concept.title}</bdi></h1><p className="text-small text-warning-text">{why(d.why, null)}</p></header>
        {d.sides.length > 1 ? <Sides sides={d.sides} /> : <Prose text={d.repair?.text ?? d.concept.summary} />}
        {d.repair?.example && d.sides.length < 2 ? <div className="grid gap-1"><h2 className="text-small font-semibold">{say('example')}</h2><p dir={dirOf(d.repair.example)}>{d.repair.example}</p></div> : null}
        {d.repair?.mnemonic ? <div className="grid gap-1"><h2 className="text-small font-semibold">{say('hold')}</h2><p dir={dirOf(d.repair.mnemonic)}>{d.repair.mnemonic}</p></div> : null}
        {d.sides.length < 2 ? <SourceLine source={d.repair?.source ?? undefined} /> : null}
        <p className="text-small text-muted">{say('then', { count: d.state === 'healing' ? 1 : 2 })}</p>
      </div>
      <Actions><Button className="max-sm:w-full" onClick={onReady}>{say('ready')}</Button><LinkButton look="plain" to="/mistakes">{t('common.back')}</LinkButton></Actions>
    </>
  );
}
