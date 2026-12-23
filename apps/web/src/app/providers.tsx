import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { LookProvider } from '@/ade/theme';
import { ApiError } from '@/api/client';
import { I18nProvider } from '@/i18n';
import { ToastProvider } from '@/ui/feedback';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // A refusal will not change by asking again.
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
      },
    },
  }));
  return (
    <QueryClientProvider client={client}>
      <LookProvider><I18nProvider><ToastProvider>{children}</ToastProvider></I18nProvider></LookProvider>
    </QueryClientProvider>
  );
}
