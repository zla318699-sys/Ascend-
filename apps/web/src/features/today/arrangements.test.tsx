import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LookProvider, LookScope } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { HOME } from '@/features/lab/sample';
import { I18nProvider, loadLocale } from '@/i18n';
import type { Home, HomeProps } from './day';
import { FirstPage } from './first-page';
import { HomeView } from './home-view';
import { Sunlit } from './sunlit';

/** A list of made-up days: the first one, a full one, and what lies between them. */
const later = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const NONE = { due: 0, next_review_at: null, blocks: [], next_exam: null, plant: null, recommendations: [], continue_lesson: null, week: { ...HOME.week, done_minutes: 0, days: HOME.week.days.map((d) => ({ ...d, minutes: 0 })) } } satisfies Partial<Home>;
const advice = (kind: string, more: Partial<Schemas['RecommendationOut']> = {}) => ({ ...HOME.recommendations[0]!, kind, ...more }) as Schemas['RecommendationOut'];
const block = (status: string, n: number) => ({ ...HOME.blocks[n % HOME.blocks.length]!, id: `b${n}`, status, start_minute: 900 + n * 20 }) as Home['blocks'][number];
const focus = (more: object) => ({ id: 'f', status: 'running', planned_minutes: 25, seconds: 300, ...more }) as unknown as NonNullable<Home['focus']>;
const starters = [{ slug: 'switching', title: 'Switching' }, { slug: 'databases', title: 'Databases' }] as Schemas['StarterOut'][];
interface Day { home?: Partial<Home>; quiet?: boolean; starters?: boolean }
const DAYS: Record<string, Day> = {
  'a full day': {},
  'the first day, with introductions to begin from': { home: { ...NONE, subjects: [], steps: { subject: false, lesson: false, review: false }, recommendations: [advice('add_material')] }, starters: true },
  'the day after the last subject was deleted': { home: { subjects: [], continue_lesson: null }, starters: true },
  'the first day of somebody who cannot add a subject': { home: { ...NONE, subjects: [], steps: { subject: false, lesson: false, review: false } } },
  'a subject, and nothing studied yet': { home: { ...NONE, steps: { subject: true, lesson: false, review: false }, recommendations: [advice('start_lesson', { lesson_id: 'l1' })] } },
  'a first lesson, whose card waits': { home: { due: 1, steps: { subject: true, lesson: true, review: false } } },
  'two cards': { home: { due: 2 } },
  'no card today, and the next one tomorrow': { home: { due: 0, next_review_at: later(1) } },
  'no card, no exam, no plan and no free time': { home: { ...NONE, free_minutes: 0 } },
  'an exam today': { home: { next_exam: { ...HOME.next_exam!, days_left: 0 } } },
  'a plan of an hour and forty minutes, and a day as long': { home: { free_minutes: 145, blocks: [{ ...HOME.blocks[1]!, minutes: 100 }] } },
  'everything still fresh in the mind': { home: { plant: { ...HOME.plant!, leaves: HOME.plant!.leaves.map((l) => ({ ...l, risk: 0.1 })) } } },
  'ideas with the day they were last seen': { home: { plant: { ...HOME.plant!, leaves: HOME.plant!.leaves.map((l) => ({ ...l, last_seen_at: later(-3) })) } } },
  'a session of focus that runs': { home: { focus: focus({}) } },
  'one that rests': { home: { focus: focus({ status: 'paused' }) } },
  'one that is over': { home: { focus: focus({ seconds: 1800 }) } },
  'a long day with things done, missed and left out': { home: { blocks: (['done', 'missed', 'skipped', 'done', 'planned', 'planned', 'planned', 'planned'] as const).map(block) } },
  'a day that is done': { home: { blocks: (['done', 'done', 'done', 'done', 'done'] as const).map(block), continue_lesson: null, recommendations: [advice('try_exam'), advice('reviews_due')] } },
  'a quiet page': { quiet: true },
  'a quiet page with a clock, before the first review': { quiet: true, home: { focus: focus({}), steps: { subject: true, lesson: true, review: false } } },
};

const around = (page: ReactNode, quiet = false) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LookProvider><I18nProvider><LookScope quiet={quiet}>{page}</LookScope></I18nProvider></LookProvider></MemoryRouter></QueryClientProvider>);
const props = ({ home, starters: offered }: Day): HomeProps => ({ home: { ...HOME, ...home }, name: 'زين', ladder: [1, 4, 7, 14, 30, 60], morning: true, ...(offered ? { starters, onAdd: vi.fn() } : {}) });

const bare = (text: string) => text.replace(/\s+/g, '');
const hidden = (e: Element | null) => Boolean(e?.closest('[aria-hidden="true"]'));
/** What a thing is called for whoever listens: its label, or the words in it that are not hidden. */
const called = (n: Node): string => {
  if (n.nodeType === Node.TEXT_NODE) return n.textContent ?? '';
  if (!(n instanceof Element) || n.getAttribute('aria-hidden') === 'true') return '';
  return n.getAttribute('aria-label') ?? [...n.childNodes].map(called).join('');
};
/** All that a person is told, by eye or by ear, and all that can be pressed. A drawing without a word tells nothing. */
function told(root: HTMLElement) {
  const words = new Set<string>();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!hidden(n.parentElement) && /[\p{L}\p{N}]/u.test(n.textContent ?? '')) words.add(bare(n.textContent!));
  for (const e of root.querySelectorAll('[aria-label]')) if (!hidden(e)) words.add(bare(e.getAttribute('aria-label')!));
  const all = (what: string) => [...root.querySelectorAll(what)].filter((e) => !hidden(e));
  return { words: [...words].sort(), ways: all('a, button').map((e) => `${e.tagName} ${bare(called(e))} ${e.getAttribute('href') ?? ''}`).sort(), heads: all('h1, h2, h3').map((e) => bare(e.textContent)).sort() };
}

beforeAll(() => loadLocale('en'));
afterEach(() => localStorage.clear());

describe.each(['ar', 'en'] as const)('both arrangements of Today say the same, in %s', (locale) => {
  it.each(Object.entries(DAYS))('%s', (_, day) => {
    localStorage.setItem('ascend.look.v1', JSON.stringify({ locale }));
    const tiles = around(<HomeView {...props(day)} />, day.quiet);
    const said = told(tiles.container);
    tiles.unmount();
    expect(said.words.length).toBeGreaterThan(6);
    expect(told(around(<Sunlit {...props(day)} />, day.quiet).container)).toEqual(said);
  });
});

describe('the subjects to begin from', () => {
  it.each([['ar', 'من ملازم المواد', 'ولا من منهجك'], ['en', 'from the notes of each subject', 'not taken from']] as const)('say which notes they were written from, in %s', (locale, from, never) => {
    localStorage.setItem('ascend.look.v1', JSON.stringify({ locale }));
    const { container } = around(<HomeView {...props(DAYS['the first day, with introductions to begin from']!)} />);
    expect(container).toHaveTextContent(from);
    expect(container).not.toHaveTextContent(never);
  });
});

describe('Today, as an open book', () => {
  it('is the page of the house style, and leaves the others the one that was made for them', async () => {
    const book = around(<FirstPage {...props({})} />);
    expect(book.container.querySelector('.sun-book')).not.toBeNull();
    book.unmount();
    const { container } = around(<LookScope style="glass"><FirstPage {...props({})} /></LookScope>);
    expect(await screen.findByRole('heading', { name: 'رحلة النهارده' })).toBeInTheDocument();
    expect(container.querySelector('.sun-book')).toBeNull();
    expect(container.querySelector('.home-bento')).not.toBeNull();
  });
  it('has one loud button, and lets only what comes next begin from the list', () => {
    const { container } = around(<Sunlit {...props({})} />);
    expect([...container.querySelectorAll('.control')].map((e) => e.textContent)).toEqual(['كمّل الدرس']);
    expect(within(container.querySelector('.t-journey') as HTMLElement).getAllByRole('button', { name: 'ابدأها' })).toHaveLength(1);
  });
  it('is read in the order in which it stands: the right leaf and then the left one, and on a narrow page what waits today first', () => {
    const order = (root: HTMLElement) => [...root.querySelectorAll('.t-strip, .t-journey, .t-week, .t-fading, .t-advice')].map((e) => /t-(\w+)/.exec(e.className)![1]);
    const wide = around(<Sunlit {...props({})} />);
    expect(order(wide.container)).toEqual(['journey', 'strip', 'fading', 'week', 'advice']);
    wide.unmount();
    vi.stubGlobal('innerWidth', 390);
    expect(order(around(<Sunlit {...props({})} />).container)).toEqual(['strip', 'journey', 'fading', 'week', 'advice']);
    vi.unstubAllGlobals();
  });
});
