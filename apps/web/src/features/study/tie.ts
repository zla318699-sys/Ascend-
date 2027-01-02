import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useToast } from '@/ui/feedback';

/** An idea is tied to one that came before it, in a sentence of the learner's own. It is not marked: it is kept with the notes. */
export function useTie({ link, lesson_id }: Schemas['SessionOut']) {
  const { t } = useI18n();
  const toast = useToast();
  const client = useQueryClient();
  const [text, setText] = useState('');
  const save = useMutation({ mutationFn: () => api.post('/notes', { lesson_id, body: text.trim(), segment_id: link?.segment_id ?? null }), onSuccess: () => { toast(t('study.linkSaved')); void client.invalidateQueries({ queryKey: ['notes', lesson_id] }); } });
  const names = link ? { concept: link.concept.title, other: link.other.title } : {};
  return { text, setText, prompt: t(!link ? 'study.linkTitle' : link.relation === 'contrasts' ? 'study.linkContrasts' : link.relation === 'prerequisite' ? 'study.linkPrerequisite' : 'study.linkRelated', names), keep: () => { if (text.trim()) save.mutate(); } };
}
