import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { LookScope } from '@/ade/theme';
import type { ColourMode, Hour, StyleId, ThemeId } from '@/ade/tokens';
import { PageBox } from '@/ui/page-box';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';

export interface Shown { theme: ThemeId; style: StyleId; mode: ColourMode; hour: Hour }

/**
 * A real page of the app in a look that nobody has chosen yet: the same parts at their own size, made smaller to fit.
 * It is a picture as far as a keyboard or a screen reader goes, because nothing in it can be used.
 */
export function Frame({ look, width = 1180, height = 740, label, children, className }: { look: Shown; width?: number; height?: number; label: string; children: ReactNode; className?: string }) {
  const { dir } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / width);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, [width]);
  return (
    <div ref={box} role="img" aria-label={label} className={cx('relative overflow-hidden rounded-tile border border-line shadow-high', className)} style={{ aspectRatio: `${width} / ${height}` }}>
      <div inert className="absolute start-0 top-0" style={{ width, height, transform: `scale(${scale})`, transformOrigin: dir === 'rtl' ? '100% 0' : '0 0', visibility: scale ? 'visible' : 'hidden' }}>
        <LookScope key={`${look.theme}-${look.style}-${look.mode}-${look.hour}`} {...look} className="appear relative isolate h-full w-full overflow-hidden bg-page text-ink">
          <div aria-hidden className="backdrop absolute inset-0 -z-10"><div className="leaf-shadow aspect-4/3 w-full" /></div>
          <div className={cx('mx-auto px-(--pad) pt-4', width < 640 ? '[--pad:0.75rem]' : '[--pad:1.75rem]')}><PageBox>{children}</PageBox></div>
        </LookScope>
      </div>
    </div>
  );
}
