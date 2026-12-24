import { describe, expect, it } from 'vitest';
import { dirOf } from './direction';

describe('the direction of a text', () => {
  it('follows the sentence, not its first word', () => {
    expect(dirOf('Root Bridge هو السويتش صاحب أقل قيمة Bridge ID.')).toBe('rtl');
    expect(dirOf('Foreign Key بيربط جدولين ببعض')).toBe('rtl');
    expect(dirOf('A switch learns the MAC address (عنوان) of the sender')).toBe('ltr');
    expect(dirOf('SELECT name FROM students')).toBe('ltr');
  });
  it('follows the page where there are no letters', () => {
    document.documentElement.dir = 'rtl';
    expect(dirOf('١٢٣')).toBe('rtl');
    expect(dirOf('')).toBe('rtl');
    document.documentElement.dir = 'ltr';
    expect(dirOf('12 + 3')).toBe('ltr');
    document.documentElement.removeAttribute('dir');
  });
});
