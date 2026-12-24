import type { ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n, type I18n } from '@/i18n';
import { cx } from '@/ui/cx';

export type Block = Schemas['BlockOut'];

export function blockTitle(b: Pick<Block, 'kind' | 'title' | 'values'>, { t }: I18n): string {
  if (b.kind === 'review') return `${t('plan.kind.review')}${b.values.count ? ` ${t('review.cards', { count: Number(b.values.count) })}` : ''}`;
  const kind = t(`plan.kind.${b.kind}`);
  return b.title ? `${kind}: ${b.title}` : kind;
}
export const blockReason = (b: Pick<Block, 'reason' | 'values' | 'status'>, { t, tx }: I18n): string =>
  b.status === 'done' || b.status === 'missed' || b.status === 'skipped' ? t(`plan.status.${b.status}`) : tx('plan.reason', b.reason).replace('{exam}', String(b.values.exam ?? ''));

const dot: Record<Block['status'], string> = { done: 'border-primary bg-primary', planned: 'border-field-line', missed: 'border-error', skipped: 'border-line-strong bg-line-strong' };

/** The day as a line of times. The first thing left to do stands out. */
export function Timeline({ blocks, action }: { blocks: Block[]; action: (block: Block, next: boolean) => ReactNode }) {
  const i18n = useI18n();
  const next = blocks.find((b) => b.status === 'planned')?.id;
  return (
    <ol className="grid">
      {blocks.map((b) => {
        const now = b.id === next;
        const quiet = b.status !== 'planned';
        return (
          <li key={b.id} className="grid grid-cols-[3.6rem_auto_1fr] gap-x-3 pb-5 last:pb-0">
            <time className="pt-0.5 text-small text-muted tabular-nums">{i18n.time(b.start_minute)}</time>
            <span aria-hidden className="relative grid justify-items-center"><span className={cx('mt-2 size-3 rounded-full border-2', now ? 'border-accent bg-accent' : dot[b.status])} /></span>
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <p className={cx(now && 'font-semibold', quiet && 'text-muted')}><bdi>{blockTitle(b, i18n)}</bdi></p>
                <p className="text-small text-muted">{blockReason(b, i18n)}{b.status === 'planned' ? `، ${i18n.minutes(b.minutes)}` : ''}</p>
              </div>
              {action(b, now)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
