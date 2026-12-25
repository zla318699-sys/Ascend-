import { describe, expect, it } from 'vitest';
import { normalise, stem, wordsOf } from './arabic';
import { createIndex, type Entry } from './engine';

const entry = (key: string, title: string, patch: Partial<Entry> = {}): Entry => ({ key, kind: 'concept', id: key, title, text: '', words: '', subject_id: 's1', lesson_id: null, ...patch });
const index = createIndex([
  entry('switch', 'السويتش', { words: 'Switch', text: 'جهاز بيوصّل الأجهزة في الشبكة ويوزّع الإطارات' }),
  entry('mac', 'جدول MAC', { words: 'MAC Address Table', text: 'السويتش بيسجّل فيه العناوين' }),
  entry('stp', 'بروتوكول شجرة الامتداد', { words: 'STP Spanning Tree Protocol' }),
  entry('fk', 'المفتاح الأجنبي', { words: 'Foreign Key', subject_id: 's2' }),
  entry('norm', 'التطبيع', { words: 'Normalization 3NF', subject_id: 's2' }),
  entry('subject', 'Switching', { kind: 'subject' }),
]);
const keys = (q: string, o?: Parameters<typeof index.find>[1]) => index.find(q, o).map((f) => f.key);

describe('Arabic in one spelling', () => {
  it('takes away marks, unites letters and digits', () => {
    expect(normalise('الإِطَارَات')).toBe('الاطارات');
    expect(normalise('شبكة ١٢٣ إلى')).toBe('شبكه 123 الي');
    expect(wordsOf('VLAN 10، والشبكة!')).toEqual(['vlan', '10', 'والشبكه']);
  });
  it('brings the forms of one word together', () => {
    const forms = ['السويتش', 'سويتش', 'بالسويتش', 'السويتشات', 'سويتشات', 'والسويتش'].map(normalise).map(stem);
    expect(new Set(forms)).toEqual(new Set(['سويتش']));
    // A short word is left alone: what is cut must leave something to stand on.
    expect(stem('الي')).toBe('الي');
    expect(stem('switches')).toBe('switche');
  });
});

describe('search on the device', () => {
  it('finds by another form of the word, by its beginning and by its English name', () => {
    expect(keys('سويتشات')[0]).toBe('switch');
    expect(keys('شجر')[0]).toBe('stp');
    expect(keys('spann')[0]).toBe('stp');
    expect(keys('foreign key')[0]).toBe('fk');
  });
  it('forgives a slip, marks and another spelling of hamza', () => {
    expect(keys('normalisation')[0]).toBe('norm');
    expect(keys('المفتاح الاجنبى')[0]).toBe('fk');
    expect(keys('السُّويتش')[0]).toBe('switch');
  });
  it('puts a name before a mention', () => { const found = keys('السويتش'); expect(found.indexOf('switch')).toBeLessThan(found.indexOf('mac')); });
  it('keeps to a subject or a kind', () => {
    expect(keys('switch', { kinds: ['subject'] })).toEqual(['subject']);
    expect(keys('key', { subject: 's1' })).not.toContain('fk');
  });
  it('gives what has some of the words when nothing has them all', () => { expect(keys('المفتاح الطاير')).toContain('fk'); });
  it('answers nothing to nothing', () => { expect(keys('  ؟ ')).toEqual([]); });
  it('can be asked for what has every word only, and then has nothing to offer for words that are nowhere', () => {
    const small = createIndex([{ key: 'concept:1', kind: 'concept', id: '1', title: 'جدول MAC', text: '', words: '', subject_id: 's', lesson_id: null }]);
    expect(small.find('جدول مش موجود').map((f) => f.id)).toEqual(['1']);
    expect(small.find('جدول مش موجود', { every: true })).toEqual([]);
    expect(small.find('جدول MAC', { every: true }).map((f) => f.id)).toEqual(['1']);
  });
});
