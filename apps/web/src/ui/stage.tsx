import type { ReactNode } from 'react';
import { cx } from './cx';
import { Lean, useOnce } from './motion';
import { Thing } from './thing';
import type { ThingName } from './things';

interface StageProps {
  thing: ThingName;
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  corner?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Puts something alive in the photograph's place, once it is ready. It is given the photograph to show until then. */
  live?: (picture: ReactNode) => ReactNode;
  /** A word to the person, before the line that matters now. */
  greeting?: ReactNode;
}

/** The wall, the table and the light on them. The light comes up once in a visit. */
export function StageSet({ className }: { className?: string }) {
  const light = useOnce('light');
  return <div aria-hidden onAnimationStart={light.begun} className={cx('stage-set', light.first && 'daylight', className)} />;
}

/**
 * The top of Today: a wall in daylight, a table, one object on it, and one thing to do. The words come first and the
 * object stands beside them, on a phone as well, so that what waits today is in the same window. The object is a
 * picture, so it is there on every device; a live scene may replace it where the device carries one.
 */
export function Stage({ thing, live, greeting, title, hint, action, corner, children, className }: StageProps) {
  const Title = greeting ? 'h2' : 'h1';
  const object = useOnce('object');
  const picture = <Thing name={thing} first sizes="(min-width: 48rem) 19rem, 8.5rem" className="w-full" />;
  return (
    <section className={cx('stage ink-room @container/stage', className)}>
      <StageSet className="[--table-h:32%] @2xl/stage:[--table-h:27%]" />
      <div className="stage-grid grid grid-cols-[minmax(0,1fr)_8rem] items-end tiny:grid-cols-1 @2xl/stage:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] @2xl/stage:gap-x-6">
        <div className="stage-text grid content-center justify-items-start gap-2 self-stretch py-5 ps-5 tiny:pe-5 @2xl/stage:min-h-72 @2xl/stage:gap-3 @2xl/stage:py-7 @2xl/stage:ps-9">
          {greeting ? <h1 className="text-small text-muted tiny:pe-11 @2xl/stage:text-body">{greeting}</h1> : null}
          <Title className="max-w-[20ch] text-display text-balance [font-weight:var(--display-weight)]">{title}</Title>
          {hint ? <p className="measure text-muted @max-2xl/stage:text-small">{hint}</p> : null}
          {action ? <div className="mt-1.5 flex flex-wrap items-center gap-3">{action}</div> : null}
          {children}
        </div>
        <Lean className="stage-thing pe-2 tiny:hidden @2xl/stage:pe-6"><div onAnimationStart={object.begun} className={cx('relative', object.first && 'set-down')}>{live ? live(picture) : picture}</div></Lean>
      </div>
      {corner ? <div className="stage-corner absolute end-3 top-3 z-10 tiny:end-1.5 tiny:top-1.5 tiny:[&_button]:size-8.5 tiny:[&_button]:min-h-0 tiny:[&_button]:min-w-0 @2xl/stage:end-5 @2xl/stage:top-5">{corner}</div> : null}
    </section>
  );
}

interface HeadProps {
  /** The object of the page, small beside its name. */
  thing: ThingName;
  title: ReactNode;
  hint?: ReactNode;
  /** The one thing this page is most often opened to do. It stands at the end of the first line, on a phone as well. */
  action?: ReactNode;
  /** What else can be done here. Beside the action on a wide page, on a line of its own on a phone. */
  more?: ReactNode;
  children?: ReactNode;
  /** The object is on its way from or to a card that shows the same one. */
  moving?: boolean;
  className?: string;
}

/** The top of a working page: what it is, a line about it, and what can be done, in one low row. The work begins right below. */
export function PageHead({ thing, title, hint, action, more, children, moving, className }: HeadProps) {
  return (
    <header className={cx('page-head @container/head', className)}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 wrap-anywhere tiny:flex tiny:flex-col tiny:items-start @2xl/head:gap-x-4 @2xl/head:gap-y-0.5">
        <div className={cx('w-13 tiny:hidden @2xl/head:row-span-2 @2xl/head:w-19', moving && 'names-thing')}><Thing name={thing} first sizes="5rem" className="w-full" /></div>
        <h1 className={cx('text-title text-balance [font-weight:var(--display-weight)]', hint ? '@2xl/head:self-end' : '@2xl/head:row-span-2')}>{title}</h1>
        {action || more ? (
          <div className={cx('contents @2xl/head:col-start-3 @2xl/head:row-span-2 @2xl/head:row-start-1 @2xl/head:flex @2xl/head:flex-wrap @2xl/head:items-center @2xl/head:justify-end @2xl/head:gap-2.5')}>
            {/* Beside the name where both have room. In a narrow window, or with very large letters, below it. */}
            {action ? <div className="order-1 col-span-3 @[19rem]/head:order-none @[19rem]/head:col-span-1 @[19rem]/head:col-start-3 @[19rem]/head:row-start-1 @2xl/head:col-start-auto">{action}</div> : null}
            {more ? <div className="order-1 col-span-3 flex flex-wrap items-center gap-2.5 @2xl/head:-order-1">{more}</div> : null}
          </div>
        ) : null}
        {hint ? <div className="measure col-span-3 text-small text-muted @2xl/head:col-span-1 @2xl/head:col-start-2 @2xl/head:self-start @2xl/head:text-body">{hint}</div> : null}
      </div>
      {children}
    </header>
  );
}
