/**
 * The shape of the page a visitor sees first. Two draw it: the app, and the page itself while the app's code is on its
 * way. Both take their classes from here, so the welcome stays where it is when the app takes over.
 */
export const FRAME = {
  page: 'relative flex min-h-dvh flex-col',
  main: 'mx-auto grid w-full max-w-6xl flex-1 content-start px-3 pt-3 pb-8 lg:grid-cols-[minmax(0,26.5rem)_minmax(0,1fr)] lg:content-center lg:gap-8 lg:px-8',
  // It greets, and leaves the window to the form. With a keyboard up there is no room for it at all.
  scene: 'h-44 lg:order-2 lg:h-auto lg:min-h-[min(42rem,86dvh)] max-lg:[@media(max-height:34rem)]:hidden',
  stage: 'stage ink-room @container/stage',
  set: 'stage-set [--table-h:31%]',
  thing: 'absolute inset-x-0 bottom-[13%] mx-auto lg:bottom-[5%] w-[min(42cqi,10rem)] lg:w-[min(86cqi,30rem)]',
  card: 'tile ink-room z-1 -mt-8 [@media(max-height:34rem)]:mt-0 grid w-full max-w-md content-center gap-6 justify-self-center p-5 sm:p-8 lg:mt-0 lg:self-center',
  head: 'grid gap-1',
  mark: 'mb-3 w-12 max-lg:hidden',
  title: 'text-title',
  hint: 'text-muted',
} as const;

const safe = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const wait = (height: string) => `<span class="breathe block w-full rounded-control bg-line ${height}"></span>`;

/** The welcome as plain HTML. It shows only where src/boot.js finds a first visitor and names the picture, and the app replaces it. */
export const firstScreen = ({ title, hint, waiting }: { title: string; hint: string; waiting: string }): string => `<div class="first"><div class="${FRAME.page}"><div aria-hidden="true" class="backdrop fixed inset-0 -z-10"><div class="leaf-shadow aspect-4/3 w-[min(70rem,130vw)]"></div></div><main class="${FRAME.main}"><section aria-hidden="true" class="${FRAME.stage} ${FRAME.scene}"><div class="${FRAME.set}"></div><div class="first-thing aspect-square ${FRAME.thing}"></div></section><div class="${FRAME.card}"><header class="${FRAME.head}"><span class="${FRAME.mark} block aspect-6/5"></span><h1 class="${FRAME.title}">${safe(title)}</h1><p class="${FRAME.hint}">${safe(hint)}</p></header><div role="status" class="grid gap-4"><span class="sr-only">${safe(waiting)}</span>${wait('h-[4.875rem]')}${wait('h-[4.875rem]')}${wait('h-12')}</div><span class="block h-11"></span></div></main></div></div>`;
