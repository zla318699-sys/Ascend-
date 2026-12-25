import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';

/** One idea out of the notebook. `after` counts the answers given since, so that each one asks again how it stands. */
export const useMistake = (concept: string | null, after = 0) => useQuery({ queryKey: [...keys.mistakes, 'one', concept, after], queryFn: () => api.get<Schemas['MistakeDetail']>(`/mistakes/${concept}`), enabled: concept !== null, staleTime: 0 });
