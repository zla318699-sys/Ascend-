import { useLocation, useNavigate, useSearchParams } from 'react-router';

/** Which source is open beside the page. It is in the address, so it can be sent, gone back from and come back to. */
export function useSource() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { quote?: string; beside?: boolean } | null };
  const go = (change: Record<string, string | null>, options: { replace?: boolean; state?: unknown }) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(change)) if (v === null) next.delete(k); else next.set(k, v);
    void navigate({ search: next.size > 0 ? `?${next}` : '' }, { ...options, preventScrollReset: true });
  };
  return {
    file: params.get('file'), page: Math.max(1, Number(params.get('page')) || 1), quote: state?.quote ?? '',
    open: (file: string, page = 1, quote = '') => go({ file, page: String(page) }, { state: { quote, beside: true } }),
    turn: (page: number) => go({ page: String(page) }, { replace: true, state: { beside: state?.beside ?? false } }),
    // Whoever opened it here goes back to where they were. Whoever came by its address stays on this page.
    close: () => { if (state?.beside) void navigate(-1); else go({ file: null, page: null }, { replace: true }); },
  };
}
