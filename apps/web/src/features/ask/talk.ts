import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';

type Talk = Schemas['ConversationDetail'];
type Message = Schemas['MessageOut'];

/** One talk with the tutor. It is made with its first question, so that opening the page leaves nothing behind. */
export function useTalk({ id, subject, first = '', onMade }: { id: string | undefined; subject: string | null; first?: string; onMade: (id: string) => void }) {
  const client = useQueryClient();
  const [text, setText] = useState(first);
  const load = (of: string) => ({ queryKey: ['talk', of], queryFn: () => api.get<Talk>(`/tutor/conversations/${of}`) });
  const talk = useQuery({ ...load(id ?? ''), enabled: Boolean(id) });
  const send = useMutation({
    mutationFn: async (body: string) => {
      const of = id ?? (await api.post<Talk>('/tutor/conversations', { subject_id: subject })).id;
      await api.post<Message>(`/tutor/conversations/${of}/messages`, { body });
      // The question stays on screen until the whole talk is here.
      await client.fetchQuery({ ...load(of), staleTime: 0 });
      return of;
    },
    onSuccess: (of) => { void client.invalidateQueries({ queryKey: ['talks'] }); if (of !== id) onMade(of); },
    onError: (_, body) => setText((now) => now || body),
  });
  const ask = (body: string) => { if (body.trim() && !send.isPending) { setText(''); send.mutate(body.trim()); } };
  return { talk, send, ask, text, setText, messages: id ? talk.data?.messages ?? [] : [], waiting: send.isPending ? send.variables : undefined };
}
