import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { readDevice } from '@/api/offline';
import { refreshProgress } from '@/api/queries';
import { inSpace, WAITING } from '@/api/space';
import { useOnline } from './online';

/**
 * Reviews that were given without a network go out as soon as it is back, whatever page is open then. The page of the
 * review sends its own and says so, and is left to it.
 */
export default function SendWaiting() {
  const client = useQueryClient();
  const online = useOnline();
  const reviewing = useLocation().pathname === '/review';
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!online || reviewing) return;
    let here = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    void readDevice<unknown[]>(inSpace(WAITING)).then(async (list) => {
      if (!here || !list?.length) return;
      const { outbox } = await import('@/features/review/outbox');
      const { sent } = await outbox.flush();
      if (sent) refreshProgress(client);
      else if (here) retry = setTimeout(() => setAttempt((n) => n + 1), 15_000);
      // What the server refuses stays, and the page of the review says why.
    }).catch(() => undefined);
    return () => { here = false; clearTimeout(retry); };
  }, [client, online, reviewing, attempt]);
  return null;
}
