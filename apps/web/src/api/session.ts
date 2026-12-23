import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLook, type Look } from '@/ade/theme';
import { api, ApiError, OfflineError, setCsrf } from './client';
import { keepNewest } from './newest';
import { forgetDevice, readDevice, writeDevice } from './offline';
import type { Me, Preferences } from './types';

/** Tells boot.js that someone is signed in, so it may ask for their day early. Says nothing about who. */
const here = (yes: boolean) => { try { if (yes) localStorage.setItem('ascend.here', '1'); else localStorage.removeItem('ascend.here'); } catch { /* storage blocked: only a little slower */ } };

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

const LOOK = ['theme', 'mode', 'motion', 'scene', 'locale', 'digits'] as const;
/** The part of the preferences that this device paints with. */
export const lookOf = (preferences: Partial<Preferences>): Partial<Look> => Object.fromEntries(LOOK.flatMap((key) => (preferences[key] === undefined ? [] : [[key, preferences[key]]])));

/** A room chosen on the phone is also there on the laptop, without signing in again. */
export function useSavedLook(me: Me | null | undefined) {
  const { setLook } = useLook();
  const saved = me ? JSON.stringify(lookOf(me.user.preferences)) : null;
  useEffect(() => { if (saved) setLook(JSON.parse(saved) as Partial<Look>); }, [saved, setLook]);
}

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
      setLook(lookOf(me.user.preferences));
      here(true);
      await forgetDevice(me.user.id);
      await remember(me);
    } else {
      setCsrf('');
      here(false);
      await forgetDevice(null);
    }
    await keepNewest(client, meQuery.queryKey, me);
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
  const last = () => client.isMutating({ mutationKey: ['preferences'] }) === 1;
  const keep = (change: (now: Preferences) => Preferences) => {
    client.setQueryData(meQuery.queryKey, (me) => (me ? { ...me, user: { ...me.user, preferences: change(me.user.preferences) } } : me));
  };
  const save = useMutation({
    mutationKey: ['preferences'],
    // One at a time and in order. Only the answer to the last change is kept, so a quick second choice never jumps back.
    scope: { id: 'preferences' },
    mutationFn: (patch: Partial<Preferences>) => api.patch<Preferences>('/me/preferences', patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: meQuery.queryKey });
      keep((now) => ({ ...now, ...patch }));
    },
    onSuccess: (preferences) => { if (last()) keep(() => preferences); },
    onError: () => { if (last()) void client.invalidateQueries({ queryKey: meQuery.queryKey }); },
  });
  return {
    save,
    change: (patch: Partial<Preferences>) => {
      const look = lookOf(patch);
      if (Object.keys(look).length > 0) setLook(look, { animate: true });
      save.mutate(patch);
    },
  };
}
