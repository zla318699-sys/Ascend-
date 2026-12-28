import { useMutation } from '@tanstack/react-query';
import { Check, Copy, Link2, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, SignSwap } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';
import { classWords } from './class-words';

const own = words({ failed: 'النسخ ما تمّش. علّم على الكود وانسخه بإيدك.', link: 'انسخ رابط الدعوة' }, { failed: 'It was not copied. Select the code and copy it yourself.', link: 'Copy the invitation link' });

/** A join code is shown once. The server keeps only its hash. */
export function CodeDialog({ code, error, onClose, onRevoke, revoking }: { code: Schemas['CodeOut'] | undefined; error: unknown; onClose: () => void; onRevoke?: () => void; revoking?: boolean }) {
  const { date } = useI18n();
  const c = useWords(classWords);
  const toast = useToast();
  const say = useWords(own);
  // The button itself says that it worked, where the eyes already are.
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const copy = useMutation({
    // In the link the code comes after the #, so it is in no server's log. Whoever opens it sees the code and joins themselves.
    mutationFn: (what: 'code' | 'link') => navigator.clipboard.writeText(what === 'code' ? code!.code : `${location.origin}/classes#join=${code!.code}`),
    onSuccess: (_, what) => { setCopied(what); setTimeout(() => setCopied(null), 2400); }, onError: () => toast(say('failed'), 'error'),
  });
  const button = (what: 'code' | 'link', Sign: LucideIcon, words: string) => <Button look={what === 'code' ? 'primary' : 'quiet'} icon={<SignSwap on={copied === what}><Sign size={18} /><Check size={18} /></SignSwap>} onClick={() => copy.mutate(what)}><span aria-live="polite">{copied === what ? c('copied') : words}</span></Button>;
  return (
    <Dialog open onClose={onClose} title={c('code')} footer={code ? <>{button('code', Copy, c('copy'))}{button('link', Link2, say('link'))}{onRevoke ? <Button look="plain" busy={revoking} onClick={onRevoke}>{c('revoke')}</Button> : null}</> : undefined}>
      {error ? <ErrorState error={error} /> : code ? <><p dir="ltr" className="rounded-tile bg-sunken px-4 py-6 text-center font-mono text-title tracking-[0.18em] select-all">{code.code}</p><p className="text-small text-muted">{c('codeOnce', { when: date(code.expires_at) })}</p></> : <LoadingBlock lines={1} />}
    </Dialog>
  );
}
export const newCode = (path: string, body: object = {}) => api.post<Schemas['CodeOut']>(path, body);
