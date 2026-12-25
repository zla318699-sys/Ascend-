import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '@/api/client';
import { keys, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n, type I18n } from '@/i18n';
import type { Values } from '@/i18n/core';
import { Button, IconButton, LinkButton, type ButtonProps } from '@/ui/button';
import { useToast } from '@/ui/feedback';

type Advice = Schemas['RecommendationOut'];

/** Words for a suggestion, and the facts it rests on. */
export function adviceText(r: Advice, { t, percent, relativeDay }: I18n): { title: string; why: string; action: string } {
  const e = r.evidence as Record<string, string | number | undefined>;
  const count = (value: string | number | undefined) => Number(value ?? 0);
  const values: Values = {
    ...e, a: r.concepts[0]?.title ?? '', b: r.concepts[1]?.title ?? '', mastery: percent(count(e.mastery)),
    // Whole phrases, because Arabic changes the noun with the number.
    times: t('common.times', { count: count(e.times) }), answers: t('insights.answersCount', { count: count(e.answers) }), concepts: t('study.concepts', { count: count(e.unseen) }),
    when: relativeDay(new Date(Date.now() + count(e.days) * 86_400_000)),
  };
  return { title: t(`advice.${r.kind}.title`, values), why: t(`advice.${r.kind}.why`, values), action: t(`advice.${r.kind}.action`) };
}

export const practiceLink = (subjectId?: string | null, conceptIds: string[] = []) => {
  const query = new URLSearchParams();
  if (subjectId) query.set('subject', subjectId);
  if (conceptIds.length > 0) query.set('concepts', conceptIds.join(','));
  const text = query.toString();
  return `/practice${text ? `?${text}` : ''}`;
};

/** A sitting made only of ideas that went wrong and are not put right yet. */
/** One idea out of the notebook: a short reminder, then two questions that are not the missed one. */
export const mendLink = (subjectId: string, conceptId: string) => `/practice?focus=mistakes&subject=${subjectId}&concepts=${conceptId}`;
export const recoveryLink = (subjectId?: string | null) => `/practice?focus=mistakes${subjectId ? `&subject=${subjectId}` : ''}`;

const target = (r: Advice): string | null => {
  switch (r.kind) {
    case 'reviews_due': return '/review';
    case 'add_material': return '/library';
    case 'exam_gap': return `/library/${r.subject_id}/lessons`;
    case 'try_exam': return `/exams?new&subject=${r.subject_id}`;
    case 'start_lesson':
    case 'continue_lesson': return null;
    default: return practiceLink(r.subject_id, r.concepts.map((c) => c.id));
  }
};

/** The one thing a suggestion leads to: a page, or a lesson that opens. */
export function AdviceAction({ advice, label, look = 'quiet', size = 'normal' }: { advice: Advice; label: string } & Pick<ButtonProps, 'look' | 'size'>) {
  const start = useStartLesson();
  const to = target(advice);
  return to ? <LinkButton to={to} look={look} size={size}>{label}</LinkButton>
    : <Button look={look} size={size} busy={start.isPending} onClick={() => start.mutate({ lessonId: advice.lesson_id! })}>{label}</Button>;
}

export function AdviceList({ items }: { items: Advice[] }) {
  const i18n = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const dismiss = useMutation({
    mutationFn: (key: string) => api.post<void>('/recommendations/dismiss', { key }),
    onSuccess: () => { toast(i18n.t('advice.dismissed'), 'info'); void client.invalidateQueries({ queryKey: keys.home }); },
  });
  return (
    <ul className="rule">
      {items.map((r) => {
        const text = adviceText(r, i18n);
        return (
          <li key={r.key} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0"><p className="font-semibold"><bdi>{text.title}</bdi></p><p className="text-small text-muted"><bdi>{text.why}</bdi></p></div>
            <div className="flex items-center gap-1">
              <AdviceAction advice={r} label={text.action} />
              <IconButton label={`${i18n.t('advice.dismiss')}: ${text.title}`} disabled={dismiss.isPending} onClick={() => dismiss.mutate(r.key)}><X size={18} aria-hidden /></IconButton>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
