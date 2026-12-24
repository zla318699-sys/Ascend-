import type { Schemas } from '@/api/types';
import type { I18n } from '@/i18n';

export type Block = Schemas['BlockOut'];

export function blockTitle(b: Pick<Block, 'kind' | 'title' | 'values'>, { t }: I18n): string {
  if (b.kind === 'review') return `${t('plan.kind.review')}${b.values.count ? ` ${t('review.cards', { count: Number(b.values.count) })}` : ''}`;
  const kind = t(`plan.kind.${b.kind}`);
  return b.title ? `${kind}: ${b.title}` : kind;
}
export const blockReason = (b: Pick<Block, 'reason' | 'values' | 'status'>, { t, tx }: I18n): string =>
  b.status === 'done' || b.status === 'missed' || b.status === 'skipped' ? t(`plan.status.${b.status}`) : tx('plan.reason', b.reason).replace('{exam}', String(b.values.exam ?? ''));
