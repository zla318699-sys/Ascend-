import { useMutation } from '@tanstack/react-query';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, SignSwap } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';

const own = words({ failed: 'النسخ ما تمّش. علّم على الكود وانسخه بإيدك.' }, { failed: 'It was not copied. Select the code and copy it yourself.' });

/** A join code is shown once. The server keeps only its hash. */
export function CodeDialog({ code, error, onClose, onRevoke, revoking }: { code: Schemas['CodeOut'] | undefined; error: unknown; onClose: () => void; onRevoke?: () => void; revoking?: boolean }) {
  const { t, date } = useI18n();
  const toast = useToast();
  const say = useWords(own);
  // The button itself says that it worked, where the eyes already are.
  const [copied, setCopied] = useState(false);
  const copy = useMutation({ mutationFn: () => navigator.clipboard.writeText(code!.code), onSuccess: () => { setCopied(true); setTimeout(() => setCopied(false), 2400); }, onError: () => toast(say('failed'), 'error') });
  return (
    <Dialog open onClose={onClose} title={t('classes.code')} footer={code ? <><Button icon={<SignSwap on={copied}><Copy size={18} /><Check size={18} /></SignSwap>} onClick={() => copy.mutate()}><span aria-live="polite">{t(copied ? 'classes.copied' : 'classes.copy')}</span></Button>{onRevoke ? <Button look="plain" busy={revoking} onClick={onRevoke}>{t('classes.revoke')}</Button> : null}</> : undefined}>
      {error ? <ErrorState error={error} /> : code ? <><p dir="ltr" className="rounded-tile bg-sunken px-4 py-6 text-center font-mono text-title tracking-[0.18em] select-all">{code.code}</p><p className="text-small text-muted">{t('classes.codeOnce', { when: date(code.expires_at) })}</p></> : <LoadingBlock lines={1} />}
    </Dialog>
  );
}
export const newCode = (path: string, body: object = {}) => api.post<Schemas['CodeOut']>(path, body);
