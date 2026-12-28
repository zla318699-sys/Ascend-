import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { ApiError, OfflineError } from '@/api/client';
import { useI18n } from '@/i18n';
import { Button, IconButton, LinkButton } from './button';
import { cx } from './cx';
import { Thing } from './thing';
import type { ThingName } from './things';

export type Tone = 'neutral' | 'info' | 'due' | 'success' | 'warning' | 'error';
const soft: Record<Tone, string> = {
  neutral: 'bg-secondary-soft text-on-secondary-soft', info: 'bg-primary-soft text-on-primary-soft', due: 'bg-accent-soft text-on-accent-soft',
  success: 'bg-success-soft text-success-text', warning: 'bg-warning-soft text-warning-text', error: 'bg-error-soft text-error-text',
};
const icons = { neutral: Info, info: Info, due: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert } as const;

export function Chip({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex shrink-0 items-center rounded-full px-3 py-0.5 text-micro whitespace-nowrap', soft[tone])}>{children}</span>;
}

export function Notice({ tone = 'info', children, action, live }: { tone?: Tone; children: ReactNode; action?: ReactNode; live?: boolean }) {
  const Icon = icons[tone];
  return (
    <div role={live ? (tone === 'error' ? 'alert' : 'status') : undefined} className={cx('flex items-start gap-2.5 rounded-control px-4 py-3 text-small shadow-[var(--well-shadow)] tiny:flex-wrap', soft[tone])}>
      <Icon size={20} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 tiny:basis-2/3">{children}</div>
      {/* An action on a tinted notice takes the notice's own ink, which is tested on that tint. */}
      {action ? <span className="-my-1.5 shrink-0 [&_a]:text-current [&_button]:text-current">{action}</span> : null}
    </div>
  );
}

export const Skeleton = ({ className, style }: { className?: string; style?: CSSProperties }) => <span aria-hidden className={cx('breathe block rounded-control bg-line', className)} style={style} />;

/** Keeps the lines of words that are still on their way, so that nothing below them moves when they come. `lines` is on a narrow and on a wide part. */
export const Held = ({ known, lines: [narrow, wide], children }: { known: boolean; lines: [number, number]; children: ReactNode }) => (
  <span className="flow-root min-h-[calc(var(--narrow)*1lh)] @2xl:min-h-[calc(var(--wide)*1lh)]" style={{ '--narrow': narrow, '--wide': wide } as CSSProperties}>{known ? children : <Skeleton className="mt-[0.2lh] h-[0.65lh] w-44 max-w-full" />}</span>
);

export function LoadingBlock({ lines = 3 }: { lines?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" className="grid gap-3 py-2">
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} className={cx('h-12', i % 3 === 2 && 'w-2/3')} />)}
    </div>
  );
}

export function useErrorText() {
  const { tx, t } = useI18n();
  return useCallback((error: unknown): string => {
    if (error instanceof OfflineError) return t('errors.offline');
    if (error instanceof ApiError) return tx('errors', error.code, error.status >= 500 ? t('errors.server') : t('errors.http_error'));
    return t('errors.server');
  }, [t, tx]);
}

/** `back` is where to go when the thing itself is not there: asking for it again would not help. */
export function ErrorState({ error, onRetry, back }: { error: unknown; onRetry?: () => void; back?: string }) {
  const text = useErrorText();
  const { t } = useI18n();
  const gone = error instanceof ApiError && error.status === 404;
  const action = gone && back ? <LinkButton look="plain" to={back}>{t('common.back')}</LinkButton> : onRetry && !gone ? <Button look="plain" onClick={onRetry}>{t('common.retry')}</Button> : null;
  return <Notice tone="error" live action={action}>{text(error)}</Notice>;
}

/**
 * Nothing here yet: why, and one way on. Its picture is a `drawing` (ui/sketch.tsx), because the thing itself has not come;
 * `thing`, a real object, is for a page that is empty because everything was done.
 */
export function EmptyState({ title, hint, action, thing, drawing, level = 2, className }: { title: string; hint?: ReactNode; action?: ReactNode; thing?: ThingName; drawing?: ReactNode; level?: 1 | 2 | 3; className?: string }) {
  const Heading = `h${level}` as 'h1';
  const picture = drawing ? <div className="mx-auto w-40 max-w-full @xl:row-span-3 @xl:w-44">{drawing}</div> : thing ? <Thing name={thing} sizes="11rem" className="mx-auto w-36 max-w-full @xl:row-span-3 @xl:w-44" /> : null;
  return (
    <div className={cx('grid grid-cols-1 items-center gap-x-6 gap-y-1 px-5 py-6', picture ? 'text-center @xl:grid-cols-[auto_minmax(0,1fr)] @xl:text-start' : 'justify-items-start', className)}>
      {picture}
      <Heading className="self-end text-heading">{title}</Heading>
      {hint ? <p className={cx('measure text-muted', picture && '@max-xl:mx-auto')}>{hint}</p> : null}
      {action ? <div className={cx('mt-3 flex flex-wrap gap-2 self-start', picture && '@max-xl:justify-center')}>{action}</div> : null}
    </div>
  );
}

/** Value and meaning are always written next to the bar by the caller. */
export function Meter({ value, label, tone = 'primary', className }: { value: number; label: string; tone?: 'primary' | 'accent' | 'error'; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  const fill = { primary: 'bg-primary', accent: 'bg-accent', error: 'bg-error' }[tone];
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={cx('h-1.5 overflow-hidden rounded-full bg-line-strong', className)}>
      <div className={cx('h-full rounded-full transition-[width] duration-(--motion-calm) ease-shift', fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** What can still be done about what a message says: take it back, for the most part. */
export interface Answer { label: string; act: () => void }
interface Toast { id: number; tone: Tone; text: string; answer?: Answer | undefined; leaving?: boolean }
const ToastContext = createContext<(text: string, tone?: Tone, answer?: Answer) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  /** It goes back to the edge first, and is then taken out of the page. */
  const leave = useCallback((id: number) => {
    setToasts((list) => list.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 200);
  }, []);
  const push = useCallback((text: string, tone: Tone = 'success', answer?: Answer) => {
    const id = next.current++;
    setToasts((list) => [...list.slice(-2), { id, tone, text, answer }]);
    setTimeout(() => leave(id), tone === 'error' || answer ? 9000 : 5000);
  }, [leave]);
  const value = useMemo(() => push, [push]);
  return (
    <ToastContext value={value}>
      {children}
      <div aria-live="polite" data-chrome className="pointer-events-none fixed inset-x-0 bottom-24 z-50 grid justify-items-center gap-2 px-4 lg:bottom-6">
        {toasts.map((toast) => {
          const Icon = icons[toast.tone];
          return (
            <div key={toast.id} data-leaving={toast.leaving || undefined} className="note pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-control border border-line bg-overlay ps-4 text-small text-ink shadow-high">
              <Icon size={20} aria-hidden className={toast.tone === 'error' ? 'text-error-text' : 'text-success-text'} />
              <span className="flex-1 py-3">{toast.text}</span>
              {toast.answer ? <button type="button" className="tap px-1 font-semibold underline underline-offset-4" onClick={() => { toast.answer!.act(); leave(toast.id); }}>{toast.answer.label}</button> : null}
              <IconButton label={t('common.close')} onClick={() => leave(toast.id)}><X size={18} aria-hidden /></IconButton>
            </div>
          );
        })}
      </div>
    </ToastContext>
  );
}
