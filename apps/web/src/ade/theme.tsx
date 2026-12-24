import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Digits, Locale } from '@/i18n/core';
import { DEFAULT_THEME, MOTION, THEMES, type ColourMode, type ThemeId } from './tokens';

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

export const savedLocale = (): Locale => read().locale;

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

  const settled = useRef(0);

  useEffect(() => paint(look, resolvedMode), [look, resolvedMode]);

  const setLook = useCallback<LookContext['setLook']>((patch, options) => {
    // The whole room changes together, in one calm movement of its colours. ADE writes that movement.
    if (options?.animate && !still) {
      const root = document.documentElement;
      root.dataset.changing = '';
      clearTimeout(settled.current);
      settled.current = window.setTimeout(() => { delete root.dataset.changing; }, MOTION.ui.calm + 60);
    }
    setState((current) => {
      const next = { ...current, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: keep it for this visit */ }
      return next;
    });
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
