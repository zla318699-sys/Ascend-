import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { ErrorState, useToast } from '@/ui/feedback';
import { TextArea } from '@/ui/field';

export function ReportQuestion({ questionId }: { questionId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const report = useMutation({ mutationFn: () => api.post(`/questions/${questionId}/report`, { reason: reason.trim() }), onSuccess: () => { setOpen(false); setReason(''); toast(t('study.reportSent')); } });
  return (
    <>
      <Button look="plain" className="w-fit text-small font-normal" onClick={() => setOpen(true)}>{t('study.reportQuestion')}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('study.reportQuestion')} footer={<Button busy={report.isPending} disabled={reason.trim().length < 3} onClick={() => report.mutate()}>{t('study.reportQuestion')}</Button>}>
        {report.isError ? <ErrorState error={report.error} /> : null}
        <TextArea label={t('study.reportReason')} rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Dialog>
    </>
  );
}
