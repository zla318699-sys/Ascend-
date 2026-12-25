import type { CSSProperties, ReactNode } from 'react';
import { cx } from './cx';
import { Lean } from './motion';
import { Thing } from './thing';
import type { ThingName } from './things';

interface StageProps {
  thing: ThingName;
  /** One enormous word behind the object, for the two loud styles that are made of it. In the others it is not there. */
  word?: string;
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

/** The word keeps to the object's side of the page, whichever way the word itself is written. */
export const GreatWord = ({ children, className }: { children: string; className: string }) => (
  <span aria-hidden className={cx('word-in stage-word absolute end-[-0.04em] -z-1', className)}><bdi dir="ltr">{children}</bdi></span>
);

/**
 * The top of Today: a wall in daylight, a table, one object on it, and one thing to do. The words come first and the
 * object stands beside them, on a phone as well, so that what waits today is in the same window. The object is a
 * picture, so it is there on every device; a live scene may replace it where the device carries one.
 */
export function Stage({ thing, live, word, greeting, title, hint, action, corner, children, className }: StageProps) {
  const Title = greeting ? 'h2' : 'h1';
  const picture = <Thing name={thing} first sizes="(min-width: 48rem) 19rem, 8.5rem" className="w-full" />;
  return (
    <section className={cx('stage ink-room @container/stage', className)} style={{ '--len': word?.length ?? 1 } as CSSProperties}>
      <div aria-hidden className="stage-set daylight [--table-h:32%] @2xl/stage:[--table-h:27%]" />
      {word ? <GreatWord className="on-today top-14 text-[min(22cqi,calc(150cqi/var(--len)))] @2xl/stage:top-[10%] @2xl/stage:text-[min(20cqi,calc(80cqi/var(--len)))]">{word}</GreatWord> : null}
      <div className="stage-grid grid grid-cols-[minmax(0,1fr)_8rem] items-end @2xl/stage:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] @2xl/stage:gap-x-6">
        <div className="stage-text grid content-center justify-items-start gap-2 self-stretch py-5 ps-5 @2xl/stage:min-h-72 @2xl/stage:gap-3 @2xl/stage:py-7 @2xl/stage:ps-9">
          {greeting ? <h1 className="text-small text-muted @2xl/stage:text-body">{greeting}</h1> : null}
          <Title className="max-w-[20ch] text-display text-balance [font-weight:var(--display-weight)]">{title}</Title>
          {hint ? <p className="measure text-muted max-@2xl/stage:text-small">{hint}</p> : null}
          {action ? <div className="mt-1.5 flex flex-wrap items-center gap-3">{action}</div> : null}
          {children}
        </div>
        <Lean className="stage-thing pe-2 @2xl/stage:pe-6"><div className="set-down relative">{live ? live(picture) : picture}</div></Lean>
      </div>
      {corner ? <div className="stage-corner absolute end-3 top-3 z-10 @2xl/stage:end-5 @2xl/stage:top-5">{corner}</div> : null}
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
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 wrap-anywhere @2xl/head:gap-x-4 @2xl/head:gap-y-0.5">
        <div className={cx('w-13 @2xl/head:row-span-2 @2xl/head:w-19', moving && 'names-thing')}><Thing name={thing} first sizes="5rem" className="w-full" /></div>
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
