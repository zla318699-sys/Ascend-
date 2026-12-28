import { ar } from './ar';
import type { Tree } from './core';
import { learn } from './learn';
import { saidBy } from './said';

const list: Tree = {
  study: { start: 'ابدأ', cause: { slip: 'سهوة', gap: 'فجوة' }, count: { one: 'درس', two: 'درسين', other: '{count} درس' } },
  mistake: { slip: 'سهوة', other: 'حاجة تانية' }, review: { title: 'المراجعة', hard: 'صعبة' },
};
const paths = (tree: Tree, before = ''): string[] => Object.entries(tree).flatMap(([k, v]) => (typeof v === 'object' ? paths(v as Tree, `${before}${k}.`) : [`${before}${k}`]));

describe('the words that a file says', () => {
  it('are the keys that stand in it, a word that follows a number with all its forms', () => {
    expect(saidBy(`const a = t('study.start'); return <P title="review.title">{t(\`study.count\`, { count })}</P>;`, list))
      .toEqual({ study: { start: 'ابدأ', count: { one: 'درس', two: 'درسين', other: '{count} درس' } }, review: { title: 'المراجعة' } });
  });
  it('are all of a group where the last part comes from somewhere else', () => {
    expect(saidBy('t(`review.${key}`)', list)).toEqual({ review: list.review });
    expect(saidBy("tx('study.cause', part.cause.kind)", list)).toEqual({ study: { cause: { slip: 'سهوة', gap: 'فجوة' } } });
    expect(saidBy("tx('mistake', kind)", list)).toEqual({ mistake: list.mistake });
  });
  it('are none where a section is only the name of a place', () => {
    expect(saidBy("<Link to='/review' state={{ from: 'study' }} />; import './review.css'", list)).toBeNull();
  });
  it('are put into the one list, and take nothing out of it', () => {
    const known: Tree = { study: { start: 'ابدأ' } };
    learn({ study: { cause: { slip: 'سهوة' } }, review: { title: 'المراجعة' } }, known);
    expect(known).toEqual({ study: { start: 'ابدأ', cause: { slip: 'سهوة' } }, review: { title: 'المراجعة' } });
  });
  it('together are the whole list: no word is left out of a build', () => {
    const files = import.meta.glob<string>('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
    const known: Tree = {};
    for (const [name, source] of Object.entries(files)) if (!/\.(test|stories)\.|\/(ar|en)\.ts$/.test(name)) learn(saidBy(source, ar as unknown as Tree) ?? {}, known);
    expect(paths(known).sort()).toEqual(paths(ar as unknown as Tree).sort());
  });
});
