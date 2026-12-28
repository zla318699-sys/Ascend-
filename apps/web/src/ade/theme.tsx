import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import type { Digits, Locale } from '@/i18n/core';
import { DEFAULT_STYLE, DEFAULT_THEME, LIGHT_FROM, MOTION, ROOMS, STYLE_IDS, type ColourMode, type Hour, type StyleId, type ThemeId } from './tokens';

export interface Look {
  /** The room: colours, light and plant. */
  theme: ThemeId;
  /** The style: shape, material and type. It works in any room. */
  style: StyleId;
  mode: ColourMode | 'system';
  motion: 'system' | 'full' | 'none';
  scene: 'auto' | 'flat';
  /** `light` leaves out glass, large pictures and scenes. `auto` does so on a small device. */
  power: 'auto' | 'light' | 'full';
  /** Whether the light on the page follows the hour. */
  daylight: 'follow' | 'steady';
  /** Only what is next. Counts, badges and suggestions wait on their own pages. */
  quiet: boolean;
  locale: Locale;
  digits: Digits;
}
interface LookContext extends Look {
  resolvedMode: ColourMode;
  still: boolean;
  hour: Hour;
  /** True where glass, large pictures and scenes are left out. */
  lean: boolean;
  setLook: (patch: Partial<Look>, options?: { animate?: boolean }) => void;
}

const KEY = 'ascend.look.v1';
export const DEFAULTS: Look = { theme: DEFAULT_THEME, style: DEFAULT_STYLE, mode: 'system', motion: 'system', scene: 'auto', power: 'auto', daylight: 'follow', quiet: false, locale: 'ar', digits: 'arab' };

const read = (): Look => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Look>;
    return {
      ...DEFAULTS, ...saved,
      theme: ROOMS.some((r) => r.id === saved.theme) ? (saved.theme as ThemeId) : DEFAULT_THEME,
      style: STYLE_IDS.includes(saved.style as StyleId) ? (saved.style as StyleId) : DEFAULT_STYLE,
    };
  } catch {
    return DEFAULTS;
  }
};

export const savedLocale = (): Locale => read().locale;

/** The base style is part of the app. The other eight are one file, fetched with the first of them. */
export const loadStyle = async (style: StyleId = read().style): Promise<void> => { if (style !== DEFAULT_STYLE) await Promise.all([import('./styles.css'), import('../styles/compositions.css')]); };

export const hourOf = (now: Date): Hour => {
  const h = now.getHours();
  return (Object.keys(LIGHT_FROM) as Hour[]).filter((name) => h >= LIGHT_FROM[name]).at(-1) ?? 'night';
};
const useHour = (follow: boolean): Hour => {
  const [hour, setHour] = useState(() => hourOf(new Date()));
  useEffect(() => {
    if (!follow) return;
    const look = () => setHour(hourOf(new Date()));
    const timer = setInterval(look, 5 * 60_000);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [follow]);
  return follow ? hour : 'day';
};

/** What a browser will say about its device. Little memory, few cores or data saving mean: leave the heavy things out. */
const small = (): boolean => {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency || 8) < 4 || Boolean(nav.connection?.saveData);
};

export const useMedia = (query: string) => {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
};

const paint = (look: Look, mode: ColourMode, hour: Hour, lean: boolean) => {
  const root = document.documentElement;
  const { theme, style, mode: was, changing } = root.dataset;
  // Without this every word follows its ground in a time of its own, and is dark on dark for a moment.
  if (changing === undefined && (theme !== look.theme || style !== look.style || was !== mode)) {
    root.dataset.changing = 'still';
    requestAnimationFrame(() => requestAnimationFrame(() => { if (root.dataset.changing === 'still') delete root.dataset.changing; }));
  }
  root.dataset.theme = look.theme;
  root.dataset.style = look.style;
  root.dataset.mode = mode;
  root.dataset.hour = hour;
  root.dataset.power = lean ? 'light' : 'full';
  root.toggleAttribute('data-quiet', look.quiet);
  root.lang = look.locale;
  root.dir = look.locale === 'ar' ? 'rtl' : 'ltr';
  if (look.motion === 'none') root.dataset.motion = 'none';
  else delete root.dataset.motion;
  const room = ROOMS.find((r) => r.id === look.theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', room?.bg[mode] ?? '#EFF0E8');
};

const Context = createContext<LookContext | null>(null);

export function LookProvider({ children }: { children: ReactNode }) {
  const [look, setState] = useState(read);
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const systemStill = useMedia('(prefers-reduced-motion: reduce)');
  const resolvedMode: ColourMode = look.mode === 'system' ? (systemDark ? 'dark' : 'light') : look.mode;
  const still = look.motion === 'none' || (look.motion === 'system' && systemStill);
  const hour = useHour(look.daylight === 'follow');
  const lean = look.power === 'light' || (look.power === 'auto' && small());

  const settled = useRef(0);

  useEffect(() => paint(look, resolvedMode, hour, lean), [look, resolvedMode, hour, lean]);

  const setLook = useCallback<LookContext['setLook']>((patch, options) => {
    // The whole room changes together, in one calm movement of its colours. ADE writes that movement.
    if (options?.animate && !still) {
      const root = document.documentElement;
      root.dataset.changing = '';
      clearTimeout(settled.current);
      settled.current = window.setTimeout(() => { delete root.dataset.changing; }, MOTION.ui.calm + 60);
    }
    const apply = () => setState((current) => {
      const next = { ...current, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: keep it for this visit */ }
      return next;
    });
    // A style is put on when its file is here, so nobody sees half of it. Without a connection the base stays.
    if (patch.style && patch.style !== DEFAULT_STYLE) void loadStyle(patch.style).then(apply, () => undefined);
    else apply();
  }, [still]);

  const value = useMemo(() => ({ ...look, resolvedMode, still, hour, lean, setLook }), [look, resolvedMode, still, hour, lean, setLook]);
  return <Context value={value}>{children}</Context>;
}

export function useLook(): LookContext {
  const value = useContext(Context);
  if (!value) throw new Error('useLook needs LookProvider');
  return value;
}

type Scope = Partial<Pick<Look, 'theme' | 'style' | 'quiet'> & { mode: ColourMode; hour: Hour }>;
/** A part of the page that stands in another room or style: a preview, a card, the Style Lab. */
export function LookScope({ theme, style, mode, hour, quiet, children, ...rest }: Scope & HTMLAttributes<HTMLDivElement>) {
  const outer = useLook();
  const value = useMemo<LookContext>(() => ({ ...outer, theme: theme ?? outer.theme, style: style ?? outer.style, resolvedMode: mode ?? outer.resolvedMode, hour: hour ?? outer.hour, quiet: quiet ?? outer.quiet }), [outer, theme, style, mode, hour, quiet]);
  return <Context value={value}><div {...rest} data-theme={value.theme} data-style={value.style} data-mode={value.resolvedMode} data-hour={value.hour}>{children}</div></Context>;
}

export const useTheme = () => {
  const { theme } = useLook();
  return ROOMS.find((r) => r.id === theme) ?? ROOMS[0]!;
};
