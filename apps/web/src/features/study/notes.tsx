import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { TextArea } from '@/ui/field';
import { dirOf } from '@/ui/direction';

type Note = Schemas['NoteOut'];

function Editor({ lessonId, note }: { lessonId: string; note: Note | undefined }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const [body, setBody] = useState(note?.body ?? '');
  const id = useRef(note?.id ?? null);
  const save = useMutation({
    // One at a time: the first save creates the note, later ones change it.
    scope: { id: `note-${lessonId}` },
    mutationFn: async (text: string) => {
      const saved = id.current ? await api.patch<Note>(`/notes/${id.current}`, { body: text }) : await api.post<Note>('/notes', { lesson_id: lessonId, body: text });
      id.current = saved.id;
      return saved;
    },
    onSuccess: (saved) => client.setQueryData<Note[]>(['notes', lessonId], (list = []) => [saved, ...list.filter((n) => n.id !== saved.id)]),
  });
  const { mutate } = save;
  const sent = useRef(body);
  useEffect(() => {
    if (body === sent.current) return;
    const timer = setTimeout(() => { sent.current = body; mutate(body); }, 700);
    return () => clearTimeout(timer);
  }, [body, mutate]);
  return (
    <div className="grid gap-1.5">
      <TextArea label={t('study.notes')} hint={t('study.notesHint')} placeholder={t('study.notesPlaceholder')} rows={10} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} />
      <p role="status" className={save.isError ? 'text-small text-error-text' : 'text-small text-muted'}>{save.isError ? t('study.notesFailed') : save.isSuccess && body === save.variables ? t('study.notesSaved') : ''}</p>
    </div>
  );
}

export function Notes({ lessonId, onClose }: { lessonId: string; onClose?: () => void }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const notes = useQuery({ queryKey: ['notes', lessonId], queryFn: () => api.get<Note[]>('/notes', { lesson_id: lessonId }) });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/notes/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: ['notes', lessonId] }) });
  if (notes.isPending) return <LoadingBlock lines={2} />;
  if (notes.isError) return <ErrorState error={notes.error} onRetry={() => void notes.refetch()} />;
  const own = notes.data.find((n) => !n.segment_id);
  const linked = notes.data.filter((n) => n.segment_id);
  return (
    <div className="grid content-start gap-4">
      {onClose ? <div className="flex justify-end"><IconButton label={t('common.close')} onClick={onClose}><X size={20} aria-hidden /></IconButton></div> : null}
      <Editor key={lessonId} lessonId={lessonId} note={own} />
      {linked.length > 0 ? (
        <ul className="rule">
          {linked.map((n) => (
            <li key={n.id} className="flex items-start gap-2 py-2.5">
              <p dir={dirOf(n.body)} className="min-w-0 flex-1 text-small whitespace-pre-line">{n.body}</p>
              <IconButton label={t('common.delete')} disabled={remove.isPending} onClick={() => remove.mutate(n.id)}><Trash2 size={18} aria-hidden /></IconButton>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
