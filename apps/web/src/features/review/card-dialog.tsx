import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { ErrorState, useToast } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';

const own = words({ subject: 'المادة' }, { subject: 'Subject' });

/** A card the learner writes. It is due at once and then follows the same schedule. */
export function CardDialog({ open, onClose, subjectId, text = '' }: { open: boolean; onClose: () => void; subjectId?: string; /** What was selected somewhere else, as a start for the back of the card. */ text?: string }) {
  const { t } = useI18n();
  const say = useWords(own);
  const client = useQueryClient();
  const toast = useToast();
  const subjects = useSubjects();
  const [chosen, setChosen] = useState(subjectId ?? '');
  const [front, setFront] = useState('');
  const [back, setBack] = useState(text.slice(0, 2000));
  const [hint, setHint] = useState('');
  const subject = subjectId ?? (chosen || subjects.data?.[0]?.id || '');
  const add = useMutation({
    mutationFn: () => api.post<Schemas['CardOut']>('/cards', { subject_id: subject, front: front.trim(), back: back.trim(), hint: hint.trim() }),
    onSuccess: () => { setFront(''); setBack(''); setHint(''); toast(t('review.cardSaved')); void client.invalidateQueries({ queryKey: keys.reviews }); void client.invalidateQueries({ queryKey: ['cards'] }); onClose(); },
  });
  const ready = Boolean(subject && front.trim() && back.trim());
  return (
    <Dialog open={open} onClose={onClose} title={t('review.addCard')} footer={<Button busy={add.isPending} disabled={!ready} onClick={() => add.mutate()}>{t('common.add')}</Button>}>
      {add.isError ? <ErrorState error={add.error} /> : null}
      {subjectId ? null : <SelectField label={say('subject')} value={subject} onChange={(e) => setChosen(e.target.value)}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>}
      <TextArea label={t('review.front')} rows={2} maxLength={2000} value={front} onChange={(e) => setFront(e.target.value)} />
      <TextArea label={t('review.back')} rows={3} maxLength={2000} value={back} onChange={(e) => setBack(e.target.value)} />
      <TextField label={t('review.hintField')} optional dir="auto" maxLength={500} value={hint} onChange={(e) => setHint(e.target.value)} />
    </Dialog>
  );
}
