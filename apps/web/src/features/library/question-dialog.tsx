import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button, IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Dialog } from '@/ui/dialog';
import { ErrorState, useToast } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { BLANK, toQuestion, type Draft, type Kind, type Row } from './draft-question';

const KINDS: Kind[] = ['choice', 'multi', 'boolean', 'cloze', 'numeric', 'short', 'order'];
const empty = (n: number): Row[] => Array.from({ length: n }, () => ({ text: '', right: false }));

export function QuestionDialog({ subjectId, onClose }: { subjectId: string; onClose: () => void }) {
  const { t, number } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const graph = useQuery({ queryKey: ['subjects', subjectId, 'graph'], queryFn: () => api.get<Schemas['GraphOut']>(`/subjects/${subjectId}/graph`) });
  const [d, setDraft] = useState<Draft>({ concept: '', kind: 'choice', stem: '', rows: empty(4), yes: null, text: '', near: '', explanation: '' });
  const set = (patch: Partial<Draft>) => setDraft((now) => ({ ...now, ...patch }));
  const ready = toQuestion({ ...d, concept: d.concept || graph.data?.nodes[0]?.id || '' });
  const save = useMutation({
    mutationFn: () => api.post<Schemas['BankQuestion']>(`/subjects/${subjectId}/questions`, ready),
    onSuccess: () => { toast(t('library.questionAdded')); void client.invalidateQueries({ queryKey: ['bank', subjectId] }); onClose(); },
  });
  const listed = d.kind === 'choice' || d.kind === 'multi' || d.kind === 'order' || d.kind === 'short';
  const edit = (i: number, patch: Partial<Row>) => set({ rows: d.rows.map((r, n) => (n === i ? { ...r, ...patch } : patch.right && d.kind === 'choice' ? { ...r, right: false } : r)) });
  return (
    <Dialog open onClose={onClose} title={t('library.questionWrite')} footer={<Button busy={save.isPending} disabled={!ready} onClick={() => save.mutate()}>{t('library.questionSave')}</Button>}>
      {save.isError ? <ErrorState error={save.error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t('library.questionConcept')} value={d.concept || graph.data?.nodes[0]?.id} onChange={(e) => set({ concept: e.target.value })}>{graph.data?.nodes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}</SelectField>
        <SelectField label={t('library.questionKind')} value={d.kind} onChange={(e) => { const kind = e.target.value as Kind; set({ kind, rows: empty(kind === 'short' ? 2 : 4), text: '', near: '' }); }}>{KINDS.map((k) => <option key={k} value={k}>{t(`library.kinds.${k}`)}</option>)}</SelectField>
      </div>
      <TextArea label={t('library.questionStem')} hint={d.kind === 'cloze' ? t('library.questionBlank', { blank: BLANK }) : undefined} rows={2} maxLength={2000} value={d.stem} onChange={(e) => set({ stem: e.target.value })} />
      {listed ? (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-small font-semibold">{t(d.kind === 'order' ? 'library.rowsOrder' : d.kind === 'short' ? 'library.rowsShort' : 'library.rowsOptions')}</legend>
          {d.rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              {d.kind === 'choice' || d.kind === 'multi' ? <label className="tap grid place-items-center"><input type={d.kind === 'choice' ? 'radio' : 'checkbox'} name="right" checked={r.right} onChange={(e) => edit(i, { right: e.target.checked })} className="size-5 accent-(--primary)" aria-label={t('library.rowRight', { n: number(i + 1) })} /></label> : <span aria-hidden className="w-6 text-center text-muted">{number(i + 1)}</span>}
              <input aria-label={t('library.rowText', { n: number(i + 1) })} dir={r.text ? 'auto' : undefined} maxLength={500} value={r.text} onChange={(e) => edit(i, { text: e.target.value })} className="min-h-11 min-w-0 flex-1 rounded-control border border-field-line bg-field px-3" />
              {d.rows.length > (d.kind === 'short' ? 1 : 2) ? <IconButton label={t('library.rowRemove', { n: number(i + 1) })} onClick={() => set({ rows: d.rows.filter((_, n) => n !== i) })}><X size={18} aria-hidden /></IconButton> : null}
            </div>
          ))}
          {d.rows.length < 8 ? <Button look="plain" className="w-fit" icon={<Plus size={18} aria-hidden />} onClick={() => set({ rows: [...d.rows, ...empty(1)] })}>{t('library.rowAdd')}</Button> : null}
        </fieldset>
      ) : d.kind === 'boolean' ? <Segmented label={t('study.solution')} value={d.yes === null ? null : d.yes ? 'yes' : 'no'} onChange={(v) => set({ yes: v === 'yes' })} options={[{ value: 'yes', label: t('study.yes') }, { value: 'no', label: t('study.no') }]} />
        : d.kind === 'cloze' ? <TextField label={t('library.questionAccept')} hint={t('library.questionAcceptHint')} dir="auto" value={d.text} onChange={(e) => set({ text: e.target.value })} />
          : <div className="grid grid-cols-2 gap-3"><TextField label={t('study.numberAnswer')} inputMode="decimal" dir="ltr" value={d.text} onChange={(e) => set({ text: e.target.value })} /><TextField label={t('library.questionNear')} optional inputMode="decimal" dir="ltr" value={d.near} onChange={(e) => set({ near: e.target.value })} /></div>}
      <TextArea label={t('study.explanation')} optional rows={2} maxLength={2000} value={d.explanation} onChange={(e) => set({ explanation: e.target.value })} />
    </Dialog>
  );
}
