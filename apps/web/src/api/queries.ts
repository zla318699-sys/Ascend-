import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api } from './client';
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
  classes: ['classes'] as const,
  notices: ['notices'] as const,
};

export const homeQuery = queryOptions({ queryKey: keys.home, queryFn: () => api.get<Schemas['HomeOut']>('/home') });
export const subjectsQuery = queryOptions({ queryKey: keys.subjects, queryFn: () => api.get<Schemas['SubjectOut'][]>('/subjects') });
export const useSubjects = () => useQuery(subjectsQuery);
export const useLessons = (subjectId: string) => useQuery({ queryKey: keys.lessons(subjectId), queryFn: () => api.get<Schemas['LessonOut'][]>(`/subjects/${subjectId}/lessons`) });
export const usePlant = (subjectId: string | undefined) => useQuery({ queryKey: keys.plant(subjectId ?? ''), queryFn: () => api.get<Schemas['PlantOut']>(`/subjects/${subjectId}/plant`), enabled: Boolean(subjectId) });

/** Studying changes almost every number the learner sees. */
export function refreshProgress(client: QueryClient) {
  for (const key of [keys.home, keys.plan, keys.reviews, keys.insights, keys.exams, keys.notices, keys.subjects]) void client.invalidateQueries({ queryKey: key });
}

/** Opens a lesson, or returns to where it was left on any device. */
export function useStartLesson() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: ({ lessonId, onlyParked = false }: { lessonId: string; onlyParked?: boolean }) => api.post<Schemas['SessionOut']>(`/lessons/${lessonId}/sessions`, { only_parked: onlyParked }),
    onSuccess: (session) => {
      client.setQueryData(keys.session(session.id), session);
      void navigate(`/study/session/${session.id}`);
    },
  });
}
