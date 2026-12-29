import { queryOptions, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '@/api/client';
import { readDevice, writeDevice } from '@/api/offline';
import { patiently } from '@/api/patient';
import { keys } from '@/api/queries';
import { inSpace } from '@/api/space';
import { heldQueue, loadQueue, packAnew } from '@/features/review/turn';
import { litIn, type Before, type Lesson } from './state';

/** Raised when a lesson gains something that the road needs, so what an older version kept is not opened. */
const SHAPE = 1;
interface Kept { shape: number; lessons: Lesson[] }
const lessonsKey = (subjectId: string) => inSpace(`road.lessons/${subjectId}`);
const litKey = (subjectId: string) => inSpace(`road.lit/${subjectId}`);

/** The lessons of a subject, and as this device last saw them while the server is slow or out of reach. */
export const lessonsQuery = (subjectId: string) => queryOptions({
  queryKey: keys.lessons(subjectId),
  networkMode: 'always',
  queryFn: ({ client }) => patiently(client, keys.lessons(subjectId), (async () => {
    const lessons = await api.get<Lesson[]>(`/subjects/${subjectId}/lessons`);
    void writeDevice(lessonsKey(subjectId), { shape: SHAPE, lessons } satisfies Kept);
    return lessons;
  })(), () => readDevice<Kept>(lessonsKey(subjectId)).then((kept) => (kept?.shape === SHAPE ? kept.lessons : undefined))),
});

/**
 * The same questions, under the same name, as the page of the review, which takes out what was answered there. So an answer
 * of half a minute ago is as good as a new one, and the bar and the road ask once between them. While the
 * server is slow or out of reach they are those that lie on this device, and the first page puts them there, so a review can
 * begin on a journey without having been opened at home.
 */
export const queueQuery = queryOptions({
  queryKey: keys.reviews,
  networkMode: 'always',
  queryFn: ({ client }) => patiently(client, keys.reviews, (async () => { const queue = await loadQueue(); void packAnew(queue); return queue; })(), heldQueue),
});

/**
 * What was lit when this device last showed the road. It is read once for a visit, so a station that is lit now and was not
 * then stays the new one until the learner leaves. What this visit shows is written down for the next.
 */
export function useBefore(subjectId: string, lessons: Lesson[] | undefined): { known: boolean; before: Before | undefined } {
  const kept = useQuery({ queryKey: ['road', 'lit', subjectId], queryFn: async () => (await readDevice<Before>(litKey(subjectId))) ?? null, staleTime: Infinity, gcTime: 0, networkMode: 'always' });
  const known = !kept.isPending;
  useEffect(() => { if (known && lessons) void writeDevice(litKey(subjectId), litIn(lessons)); }, [known, lessons, subjectId]);
  return { known, before: kept.data ?? undefined };
}
