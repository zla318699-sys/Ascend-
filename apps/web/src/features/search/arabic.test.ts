import { describe, expect, it } from 'vitest';
import { fits } from './arabic';

describe('narrowing a list while someone types', () => {
  it('keeps everything until something is typed', () => { expect(fits('')('Switching')).toBe(true); expect(fits('  ')('المعالجات')).toBe(true); });
  it('finds a name by the beginning of any of its words, in either language', () => {
    expect(fits('serv')('Computer Services')).toBe(true);
    expect(fits('COMPUTER ser')('Computer Services')).toBe(true);
    expect(fits('معالج')('المعالجات')).toBe(true);
    expect(fits('كومبيوتر')('Computer Services')).toBe(false);
  });
  it('finds a short word behind its article', () => {
    expect(fits('هب')('يعني إيه الهَب؟')).toBe(true);
    expect(fits('الهب')('هَب وسويتش')).toBe(true);
    expect(fits('هب')('الذهب')).toBe(false);
  });
  it('looks at every text it is given, and needs all that was typed', () => {
    expect(fits('stp شبكات')('شبكات ٢', 'شجرة الامتداد STP')).toBe(true);
    expect(fits('stp قواعد')('شبكات ٢', 'شجرة الامتداد STP')).toBe(false);
  });
  it('reads an address and digits of either script as they are written', () => {
    expect(fits('802.1q')('وسم 802.1Q')).toBe(true);
    expect(fits('٢')('شبكات 2')).toBe(true);
    expect(fits('1:N')('علاقة 1:N')).toBe(true);
  });
});
