import { useI18n } from '@/i18n';

const PHASES = ['explain', 'recall', 'feedback', 'repair', 'link'] as const;
/** Where in the cycle this moment is, like a stamp in the corner of the sheet: five petals, one of them open, and the word under them. */
export function Phase({ at }: { at: (typeof PHASES)[number] }) {
  const { t } = useI18n();
  return (
    <p className="phase grid shrink-0 justify-items-center gap-0.5 text-micro text-muted">
      <svg viewBox="-12 -12 24 24" aria-hidden className="size-8">{PHASES.map((p, i) => <path key={p} d="M0-1.5C-3.4-4.4-3.2-8.6 0-11C3.2-8.6 3.4-4.4 0-1.5Z" transform={`rotate(${i * 72})`} fill={p === at ? 'var(--accent)' : 'var(--border-strong)'} />)}</svg>
      {t(`study.phase.${at}`)}
    </p>
  );
}
