import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { Digits, Locale } from '@/i18n/core';
import { DEFAULT_THEME, THEMES, type ColourMode, type ThemeId } from './tokens';

export interface Look {
  theme: ThemeId;
  mode: ColourMode | 'system';
  motion: 'system' | 'full' | 'none';
  scene: 'auto' | 'flat';
  locale: Locale;
  digits: Digits;
}
interface LookContext extends Look {
  resolvedMode: ColourMode;
  still: boolean;
  setLook: (patch: Partial<Look>, options?: { animate?: boolean }) => void;
}

const KEY = 'ascend.look.v1';
const DEFAULTS: Look = { theme: DEFAULT_THEME, mode: 'system', motion: 'system', scene: 'auto', locale: 'ar', digits: 'arab' };

const read = (): Look => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Look>;
    const known = THEMES.some((t) => t.id === saved.theme);
    return { ...DEFAULTS, ...saved, theme: known ? (saved.theme as ThemeId) : DEFAULT_THEME };
  } catch {
    return DEFAULTS;
  }
};

const useMedia = (query: string) => {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
};

const paint = (look: Look, mode: ColourMode) => {
  const root = document.documentElement;
  root.dataset.theme = look.theme;
  root.dataset.mode = mode;
  root.lang = look.locale;
  root.dir = look.locale === 'ar' ? 'rtl' : 'ltr';
  if (look.motion === 'none') root.dataset.motion = 'none';
  else delete root.dataset.motion;
  const info = THEMES.find((t) => t.id === look.theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', info?.preview[mode].bg ?? '#EFF0E8');
};

const Context = createContext<LookContext | null>(null);

export function LookProvider({ children }: { children: ReactNode }) {
  const [look, setState] = useState(read);
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const systemStill = useMedia('(prefers-reduced-motion: reduce)');
  const resolvedMode: ColourMode = look.mode === 'system' ? (systemDark ? 'dark' : 'light') : look.mode;
  const still = look.motion === 'none' || (look.motion === 'system' && systemStill);

  useEffect(() => paint(look, resolvedMode), [look, resolvedMode]);

  const setLook = useCallback<LookContext['setLook']>((patch, options) => {
    const apply = () => setState((current) => {
      const next = { ...current, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: keep it for this visit */ }
      return next;
    });
    // The whole room changes together, in one 240 ms cross-fade.
    if (options?.animate && !still && 'startViewTransition' in document) document.startViewTransition(() => flushSync(apply));
    else apply();
  }, [still]);

  const value = useMemo(() => ({ ...look, resolvedMode, still, setLook }), [look, resolvedMode, still, setLook]);
  return <Context value={value}>{children}</Context>;
}

export function useLook(): LookContext {
  const value = useContext(Context);
  if (!value) throw new Error('useLook needs LookProvider');
  return value;
}

export const useTheme = () => {
  const { theme } = useLook();
  return THEMES.find((t) => t.id === theme) ?? THEMES[0]!;
};
