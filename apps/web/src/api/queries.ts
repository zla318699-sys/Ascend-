import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { roadIsOpen } from '@/app/lock';
import { api } from './client';
import { readDevice, writeDevice } from './offline';
import { patiently } from './patient';
import { inSpace } from './space';
import type { Schemas } from './types';

export const keys = {
  home: ['home'] as const,
  subjects: ['subjects'] as const,
  subject: (id: string) => ['subjects', id] as const,
  lessons: (subjectId: string) => ['subjects', subjectId, 'lessons'] as const,
  plant: (subjectId: string) => ['subjects', subjectId, 'plant'] as const,
  session: (id: string) => ['session', id] as const,
  plan: ['plan'] as const,
  reviews: ['reviews'] as const,
  exams: ['exams'] as const,
  insights: ['insights'] as const,
  readiness: ['readiness'] as const,
  mistakes: ['mistakes'] as const,
  classes: ['classes'] as const,
  notices: ['notices'] as const,
  students: ['students'] as const,
};

/** Today as it was last seen here. Yesterday's plan would mislead, so it is kept for its own day only. */
interface SeenToday { day: string; shape: number; home: Schemas['HomeOut'] }
/** Raised when Home's answer gains something the page needs, so a page kept by an older version is not opened. */
const SHAPE = 3;
const day = () => new Date().toDateString();
const lastSeen = () => readDevice<SeenToday>(inSpace('home')).then((seen) => (seen?.day === day() && seen.shape === SHAPE ? seen.home : undefined));
const askForToday = async () => {
  const key = inSpace('home');
  const home = await api.get<Schemas['HomeOut']>('/home');
  void writeDevice(key, { day: day(), shape: SHAPE, home } satisfies SeenToday);
  return home;
};
export const homeQuery = queryOptions({ queryKey: keys.home, queryFn: ({ client }) => patiently(client, keys.home, askForToday(), lastSeen) });
export const subjectsQuery = queryOptions({ queryKey: keys.subjects, queryFn: () => api.get<Schemas['SubjectOut'][]>('/subjects') });
export const useSubjects = () => useQuery(subjectsQuery);
/** What ASCEND wrote as an introduction, and which of it somebody has. */
export const startersQuery = queryOptions({ queryKey: ['starters'], queryFn: () => api.get<Schemas['StarterOut'][]>('/starters') });
export const useLessons = (subjectId: string | undefined) => useQuery({ queryKey: keys.lessons(subjectId ?? ''), queryFn: () => api.get<Schemas['LessonOut'][]>(`/subjects/${subjectId}/lessons`), enabled: Boolean(subjectId) });
export const usePlant = (subjectId: string | undefined) => useQuery({ queryKey: keys.plant(subjectId ?? ''), queryFn: () => api.get<Schemas['PlantOut']>(`/subjects/${subjectId}/plant`), enabled: Boolean(subjectId) });

/** Studying changes almost every number the learner sees. */
export function refreshProgress(client: QueryClient) {
  for (const key of [['concepts'], keys.home, keys.plan, keys.reviews, keys.insights, keys.readiness, keys.mistakes, keys.exams, keys.notices, keys.subjects]) void client.invalidateQueries({ queryKey: key });
}

/** Opens a lesson, or returns to where it was left on any device. */
export function useStartLesson() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    // Without more it goes on with what is left of the lesson. `at` begins at a part, counted from 0.
    mutationFn: ({ lessonId, onlyParked = false, at }: { lessonId: string; onlyParked?: boolean; at?: number }) => api.post<Schemas['SessionOut']>(`/lessons/${lessonId}/sessions`, { only_parked: onlyParked, ...(at === undefined ? {} : { at }), ...(roadIsOpen() ? { tries: true } : {}) }),
    onSuccess: (session) => {
      client.setQueryData(keys.session(session.id), session);
      // The lists of lessons say which one is open.
      void client.invalidateQueries({ queryKey: keys.subjects });
      void navigate(`/study/session/${session.id}`);
    },
  });
}
