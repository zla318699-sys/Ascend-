import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { LookProvider } from '@/ade/theme';
import { ApiError } from '@/api/client';
import { I18nProvider } from '@/i18n';
import { ToastProvider } from '@/ui/feedback';
import { MotionRoot } from '@/ui/motion';

export const newClient = () => new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // A refusal will not change by asking again.
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
});

export function Providers({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <LookProvider><I18nProvider><MotionRoot><ToastProvider>{children}</ToastProvider></MotionRoot></I18nProvider></LookProvider>
    </QueryClientProvider>
  );
}
