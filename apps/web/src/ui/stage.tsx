import type { CSSProperties, ReactNode } from 'react';
import { cx } from './cx';
import { Lean } from './motion';
import { Thing } from './thing';
import type { ThingName } from './things';

interface SetProps {
  thing: ThingName;
  /** One enormous quiet word behind the object. */
  word?: string;
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  corner?: ReactNode;
  children?: ReactNode;
  /** The object is on its way from or to a card that shows the same one. */
  moving?: boolean;
  className?: string;
}
interface StageProps extends SetProps {
  /** Puts something alive in the photograph's place, once it is ready. It is given the photograph to show until then. */
  live?: (picture: ReactNode) => ReactNode;
  /** A word to the person, before the line that matters now. */
  greeting?: ReactNode;
  /** The page's own name, for whoever listens to the page instead of looking at it: the navigation shows it already. */
  name?: string;
}

/** The word keeps to the object's side of the page, whichever way the word itself is written. */
const Word = ({ children, className }: { children: string; className: string }) => (
  <span aria-hidden className={cx('word-in stage-word absolute end-[-0.04em] -z-1', className)}><bdi dir="ltr">{children}</bdi></span>
);
/** How long the word is, for the size of the word and for what has to stay clear of it. */
const long = (word: string | undefined) => ({ '--len': word?.length ?? 1 }) as CSSProperties;

/**
 * The top of a page: a wall in daylight, a table, one object on it, and one thing to do. The object is a picture, so
 * it is there on every device; a live scene may replace it where the device carries one.
 */
export function Stage({ thing, live, word, greeting, name, title, hint, action, corner, children, moving, className }: StageProps) {
  const Title = greeting ? 'h2' : 'h1';
  const picture = <Thing name={thing} first sizes="(min-width: 48rem) 27rem, 17rem" className="w-full" />;
  return (
    <section className={cx('stage ink-room @container/stage', className)} style={long(word)}>
      <div aria-hidden className="stage-set daylight [--table-h:56%] @2xl/stage:[--table-h:27%]" />
      {word ? <Word className="top-14 text-[min(24cqi,calc(196cqi/var(--len)))] @2xl/stage:top-[12%] @2xl/stage:text-[min(24cqi,calc(88cqi/var(--len)))]">{word}</Word> : null}
      <div className="stage-grid grid @2xl/stage:min-h-[clamp(23rem,54dvh,29rem)] @2xl/stage:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @2xl/stage:items-center">
        <div className="stage-text order-2 grid justify-items-start gap-3 px-5 pt-2 pb-6 @2xl/stage:order-1 @2xl/stage:px-10 @2xl/stage:py-9">
          {greeting ? <h1 className="text-lead text-muted">{greeting}</h1> : null}
          <Title className="max-w-[18ch] text-display text-balance [font-weight:var(--display-weight)]">{name ? <span className="sr-only">{name}: </span> : null}{title}</Title>
          {hint ? <p className="measure text-muted">{hint}</p> : null}
          {action ? <div className="mt-2 flex w-full flex-wrap items-center gap-3 @2xl/stage:w-auto">{action}</div> : null}
          {children}
        </div>
        <Lean className="stage-thing order-1 mx-auto w-[min(17rem,70%)] pt-5 @2xl/stage:order-2 @2xl/stage:w-[min(27rem,100%)] @2xl/stage:self-end @2xl/stage:pt-0">
          <div className={cx('set-down relative', moving && 'names-thing')}>{live ? live(picture) : picture}</div>
        </Lean>
      </div>
      {corner ? <div className="stage-corner absolute end-3 top-3 z-10 @2xl/stage:end-5 @2xl/stage:top-5">{corner}</div> : null}
    </section>
  );
}

/** The same set for the top of a working page: lower, the object beside the name, and the work right below. */
export function PageHead({ thing, word, title, hint, action, corner, children, moving, className }: SetProps) {
  return (
    <header className={cx('stage page-head ink-room @container/stage', className)} style={long(word)}>
      <div aria-hidden className="stage-set daylight [--table-h:30%]" />
      {word ? <Word className="top-[-2%] text-[min(17cqi,calc(80cqi/var(--len)))]">{word}</Word> : null}
      <div className="stage-grid grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2">
        <div className="stage-text grid justify-items-start gap-2 py-5 ps-5 @2xl/stage:py-7 @2xl/stage:ps-9">
          <h1 className="text-title text-balance [font-weight:var(--display-weight)]">{title}</h1>
          {hint ? <p className="measure text-muted">{hint}</p> : null}
          {action ? <div className="mt-1.5 flex flex-wrap items-center gap-2.5">{action}</div> : null}
          {children}
        </div>
        <Lean className="stage-thing w-32 self-end pe-2 @md/stage:w-40 @2xl/stage:w-60 @2xl/stage:pe-7">
          <div className={cx('set-down', moving && 'names-thing')}><Thing name={thing} first sizes="(min-width: 48rem) 15rem, 10rem" className="w-full" /></div>
        </Lean>
      </div>
      {corner ? <div className="stage-corner absolute end-3 top-3 z-10">{corner}</div> : null}
    </header>
  );
}
