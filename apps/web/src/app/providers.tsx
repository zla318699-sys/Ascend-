import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, MotionConfig } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { LookProvider, useLook } from '@/ade/theme';
import { MOTION } from '@/ade/tokens';
import { ApiError } from '@/api/client';
import { I18nProvider } from '@/i18n';
import { ToastProvider } from '@/ui/feedback';

const features = () => import('./motion-features').then((m) => m.default);

function Moving({ children }: { children: ReactNode }) {
  const { still } = useLook();
  return (
    <MotionConfig reducedMotion={still ? 'always' : 'never'} transition={{ duration: MOTION.ui.gentle / 1000, ease: [...MOTION.ease.enter] }}>
      <LazyMotion features={features} strict>{children}</LazyMotion>
    </MotionConfig>
  );
}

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
      <LookProvider><I18nProvider><Moving><ToastProvider>{children}</ToastProvider></Moving></I18nProvider></LookProvider>
    </QueryClientProvider>
  );
}
