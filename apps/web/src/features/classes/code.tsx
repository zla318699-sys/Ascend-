import { useMutation } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';

/** A join code is shown once. The server keeps only its hash. */
export function CodeDialog({ code, error, onClose, onRevoke, revoking }: { code: Schemas['CodeOut'] | undefined; error: unknown; onClose: () => void; onRevoke?: () => void; revoking?: boolean }) {
  const { t, date } = useI18n();
  const toast = useToast();
  const copy = useMutation({ mutationFn: () => navigator.clipboard.writeText(code!.code), onSuccess: () => toast(t('classes.copied')) });
  return (
    <Dialog open onClose={onClose} title={t('classes.code')} footer={code ? <><Button icon={<Copy size={18} aria-hidden />} onClick={() => copy.mutate()}>{t('classes.copy')}</Button>{onRevoke ? <Button look="plain" busy={revoking} onClick={onRevoke}>{t('classes.revoke')}</Button> : null}</> : undefined}>
      {error ? <ErrorState error={error} /> : code ? <><p dir="ltr" className="rounded-tile bg-sunken px-4 py-6 text-center font-mono text-title tracking-[0.18em] select-all">{code.code}</p><p className="text-small text-muted">{t('classes.codeOnce', { when: date(code.expires_at) })}</p></> : <LoadingBlock lines={1} />}
    </Dialog>
  );
}
export const newCode = (path: string, body: object = {}) => api.post<Schemas['CodeOut']>(path, body);
