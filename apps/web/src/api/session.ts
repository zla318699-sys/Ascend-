import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLook, type Look } from '@/ade/theme';
import { api, ApiError, OfflineError, setCsrf } from './client';
import { forgetDevice, readDevice, writeDevice } from './offline';
import type { Me, Preferences } from './types';

/** Kept so the app can open without a connection. No token, no CSRF value. */
const remember = (me: Me) => writeDevice('me', { ...me, csrf_token: '' });

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: async (): Promise<Me | null> => {
    try {
      const me = await api.get<Me>('/auth/me');
      setCsrf(me.csrf_token);
      await forgetDevice(me.user.id);
      await remember(me);
      return me;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      if (error instanceof OfflineError) {
        const known = await readDevice<Me>('me');
        if (known) return known;
      }
      throw error;
    }
  },
  staleTime: 5 * 60_000,
  retry: 1,
  // Ask again when the connection returns: the remembered copy has no CSRF value.
  refetchOnReconnect: 'always',
  networkMode: 'always',
});

export const useMe = () => useQuery(meQuery);

/** Someone who chose to leave starts at Today next time; an expired session returns to its page. */
export const departure = { chosen: false };

/** Everything cached belongs to one person: drop it whenever the person changes. */
export function useAdoptMe() {
  const client = useQueryClient();
  const { setLook } = useLook();
  return async (me: Me | null) => {
    // Keep the 'me' query itself: mounted guards are watching it.
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    if (me) {
      departure.chosen = false;
      setCsrf(me.csrf_token);
      const { theme, mode, motion, scene, locale, digits } = me.user.preferences;
      setLook({ theme, mode, motion, scene, locale, digits } as Partial<Look>);
      await forgetDevice(me.user.id);
      await remember(me);
    } else {
      setCsrf('');
      await forgetDevice(null);
    }
    client.setQueryData(meQuery.queryKey, me);
  };
}

export function useSignOut() {
  const adopt = useAdoptMe();
  return useMutation({
    onMutate: () => { departure.chosen = true; },
    mutationFn: () => api.post<void>('/auth/logout'),
    onSettled: () => adopt(null),
  });
}

/** Changes the look at once and keeps it on the account. */
export function usePreferences() {
  const client = useQueryClient();
  const { setLook } = useLook();
  const save = useMutation({
    mutationFn: (patch: Partial<Preferences>) => api.patch<Preferences>('/me/preferences', patch),
    onSuccess: (preferences) => client.setQueryData(meQuery.queryKey, (me) => (me ? { ...me, user: { ...me.user, preferences } } : me)),
  });
  return {
    save,
    change: (patch: Partial<Preferences>) => {
      const { theme, mode, motion, scene, locale, digits } = patch;
      const look = Object.fromEntries(Object.entries({ theme, mode, motion, scene, locale, digits }).filter(([, v]) => v !== undefined));
      if (Object.keys(look).length > 0) setLook(look as Partial<Look>, { animate: true });
      save.mutate(patch);
    },
  };
}
