import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLook, type Look } from '@/ade/theme';
import { api, ApiError, setCsrf } from './client';
import { keepNewest } from './newest';
import { forgetDevice, readDevice, writeDevice } from './offline';
import { patiently } from './patient';
import { setSpace } from './space';
import type { Me, Preferences } from './types';

/** Tells boot.js that someone is signed in: it asks for their day early, and keeps the welcome for a visitor. Says nothing about who. */
const here = (yes: boolean) => { try { if (yes) localStorage.setItem('ascend.here', '1'); else for (const key of ['ascend.here', 'ascend.road.of']) localStorage.removeItem(key); } catch { /* storage blocked: only a little slower */ } };

const wasHere = () => { try { return localStorage.getItem('ascend.here') !== null; } catch { return false; } };

/**
 * Kept so the app can open without a connection, or before a slow server answers. No token, no CSRF value.
 * Follows what the app knows, whatever changed it: an answer, a new name, the end of the welcome.
 */
export const rememberOwner = (client: QueryClient) => {
  let before: string | null = null;
  return client.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success' || event.query.queryKey[0] !== 'me') return;
    const me = event.query.state.data as Me | null;
    const now = me?.organization.id ?? null;
    setSpace(now);
    // Moved from another tab: nothing that was asked for in the one space is an answer in the other.
    if (before && now !== before) client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    before = now;
    if (me) void writeDevice('me', { ...me, csrf_token: '' });
  });
};
/** Nobody, when this device has no sign of anyone. Not known, when it says that someone is here but not who. */
const remembered = async (): Promise<Me | null | undefined> => {
  const known = await readDevice<Me>('me');
  try { return known ?? (localStorage.getItem('ascend.here') ? undefined : null); } catch { return known; }
};

async function askWhoIsHere(): Promise<Me | null> {
  try {
    const me = await api.get<Me>('/auth/me');
    setCsrf(me.csrf_token);
    setSpace(me.organization.id);
    here(true);
    await forgetDevice(me.user.id);
    return me;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      // Somebody was here and did not leave. They are told why they see the way in. Several requests can find it out at
      // once, and only the first of them still sees that somebody was here.
      if (wasHere() && !departure.chosen) departure.expired = true;
      here(false);
      return null;
    }
    throw error;
  }
}

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: ({ client }) => patiently(client, ['me'], askWhoIsHere(), remembered),
  staleTime: 5 * 60_000,
  retry: 1,
  // Ask again when the connection returns: the remembered copy has no CSRF value.
  refetchOnReconnect: 'always',
  networkMode: 'always',
});

export const useMe = () => useQuery(meQuery);

const LOOK = ['theme', 'style', 'mode', 'motion', 'scene', 'power', 'daylight', 'quiet', 'locale', 'digits'] as const;
/** The part of the preferences that this device paints with. */
export const lookOf = (preferences: Partial<Preferences>): Partial<Look> => Object.fromEntries(LOOK.flatMap((key) => (preferences[key] === undefined ? [] : [[key, preferences[key]]])));

/** A room chosen on the phone is also there on the laptop, without signing in again. */
export function useSavedLook(me: Me | null | undefined) {
  const { setLook } = useLook();
  const saved = me ? JSON.stringify(lookOf(me.user.preferences)) : null;
  useEffect(() => { if (saved) setLook(JSON.parse(saved) as Partial<Look>); }, [saved, setLook]);
}

/** Someone who chose to leave starts at Today next time; an expired session returns to its page. */
export const departure = { chosen: false, expired: false };

/** Everything cached belongs to one person: drop it whenever the person changes. */
export function useAdoptMe() {
  const client = useQueryClient();
  const { setLook } = useLook();
  return async (me: Me | null) => {
    // Keep the 'me' query itself: mounted guards are watching it.
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    if (me) {
      departure.chosen = departure.expired = false;
      setCsrf(me.csrf_token);
      setSpace(me.organization.id);
      setLook(lookOf(me.user.preferences));
      here(true);
      await forgetDevice(me.user.id);
    } else {
      setCsrf('');
      setSpace(null);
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
