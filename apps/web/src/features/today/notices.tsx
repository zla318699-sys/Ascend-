import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n, type Key } from '@/i18n';
import type { Values } from '@/i18n/core';
import { Dialog } from '@/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { cx } from '@/ui/cx';

const known = new Set(['reviews_due', 'exam_soon', 'blocks_missed', 'assignment_new', 'phone_waiting', 'codes_guessed']);

/** In the new look it is given a dress of its own, and beside a wide page it also says its name. */
export function NoticeBell({ named, className, sheet }: { named?: boolean; className?: string; sheet?: string }) {
  const { t, relativeDay, number } = useI18n();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const inbox = useQuery({ queryKey: keys.notices, queryFn: () => api.get<Schemas['InboxOut']>('/notifications') });
  const read = useMutation({ mutationFn: () => api.post<void>('/notifications/read'), onSuccess: () => client.invalidateQueries({ queryKey: keys.notices }) });
  const unread = inbox.data?.unread ?? 0;
  // The number on the app icon, where the device supports it.
  useEffect(() => { const n = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }; void (unread > 0 ? n.setAppBadge?.(unread) : n.clearAppBadge?.())?.catch(() => undefined); }, [unread]);
  const close = () => { setOpen(false); if (unread > 0) read.mutate(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={unread > 0 ? `${t('notices.title')}: ${number(unread)}` : t('notices.title')} className={className ?? 'tap relative grid place-items-center rounded-control text-icon hover:bg-sunken'}>
        <Bell size={24} strokeWidth={1.75} aria-hidden />{named ? t('notices.title') : null}
        {unread > 0 ? <span aria-hidden className="absolute end-1 top-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-micro font-semibold text-on-accent">{number(unread)}</span> : null}
      </button>
      <Dialog open={open} onClose={close} title={t('notices.title')} {...(sheet ? { className: sheet } : {})}>
        {inbox.isPending ? <LoadingBlock lines={2} /> : inbox.isError ? <ErrorState error={inbox.error} onRetry={() => void inbox.refetch()} /> : inbox.data.items.length === 0 ? <EmptyState {...(sheet ? {} : { drawing: <Sketch name="dish" show /> })} title={t('notices.none')} hint={t('notices.noneHint')} /> : (
          <ul className="rule">
            {inbox.data.items.filter((n) => known.has(n.kind)).map((n) => (
              <li key={n.id}>
                <Link to={n.link || '/'} onClick={close} className="grid gap-0.5 py-3 no-underline">
                  <span dir="auto" className={cx(!n.read_at && 'font-semibold')}>{t(`notices.${n.kind}` as Key, { ...(n.values as Values), when: relativeDay(new Date(new Date(n.created_at).getTime() + Number(n.values.days ?? 0) * 86_400_000)) })}</span>
                  <span className="text-small text-muted">{relativeDay(n.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  );
}
