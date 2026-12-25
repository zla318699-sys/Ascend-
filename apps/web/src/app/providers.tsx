import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { LookProvider } from '@/ade/theme';
import { ApiError, whenLost } from '@/api/client';
import { I18nProvider } from '@/i18n';
import { ToastProvider } from '@/ui/feedback';
import { MotionRoot } from '@/ui/motion';

export function newClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // A refusal will not change by asking again.
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
      },
    },
  });
  // While a page is open a session can end, or another tab can take it to another space. Then it is asked again who is
  // here and where: the guard shows the way in, or the page of that space.
  whenLost(() => { if (client.getQueryData(['me'])) void client.invalidateQueries({ queryKey: ['me'] }); });
  return client;
}

export function Providers({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <LookProvider><I18nProvider><MotionRoot><ToastProvider>{children}</ToastProvider></MotionRoot></I18nProvider></LookProvider>
    </QueryClientProvider>
  );
}
