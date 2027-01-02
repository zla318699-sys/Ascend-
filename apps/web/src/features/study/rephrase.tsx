import { useMutation } from '@tanstack/react-query';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { ErrorState } from '@/ui/feedback';
import { Prose } from '@/ui/text';

export const STYLES = ['simple', 'example', 'analogy', 'steps'] as const;
type Style = (typeof STYLES)[number];
const styleKey = { simple: 'study.styleSimple', example: 'study.styleExample', analogy: 'study.styleAnalogy', steps: 'study.styleSteps' } as const;

/** The part that is open, said in one of four other ways. */
export const useRephrase = (sessionId: string, onDone?: () => void) => useMutation({ mutationFn: (style: Style) => api.post<Schemas['RephraseOut']>(`/study-sessions/${sessionId}/rephrase`, { style }), onSuccess: () => onDone?.() });
type Asked = ReturnType<typeof useRephrase>;

export function Styles({ ask }: { ask: Asked }) {
  const { t } = useI18n();
  return (
    <>
      {ask.isError ? <ErrorState error={ask.error} /> : null}
      <div className="grid grid-cols-2 gap-2">{STYLES.map((s) => <Button key={s} look="quiet" busy={ask.isPending && ask.variables === s} onClick={() => ask.mutate(s)}>{t(styleKey[s])}</Button>)}</div>
    </>
  );
}

/** What came of it, and who said it: the words of the source, or a model. */
export function Rephrased({ ask, className }: { ask: Asked; className: string }) {
  const { t } = useI18n();
  if (!ask.data) return null;
  return (
    <section aria-live="polite" className={className}>
      <Prose text={ask.data.text} />
      <p className="text-small text-muted">{t(ask.data.method !== 'model' ? 'study.byRules' : ask.variables === 'example' || ask.variables === 'analogy' ? 'study.byModelOwn' : 'study.byModel')}</p>
    </section>
  );
}
