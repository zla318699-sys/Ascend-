import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { I18nProvider } from '@/i18n';
import { Origin } from './lessons';

const lesson = (patch: Partial<Schemas['LessonOut']>) => ({ origin: 'starter', source: null, ...patch }) as Schemas['LessonOut'];
const show = (patch: Partial<Schemas['LessonOut']>) => {
  const onOpen = vi.fn();
  render(<LookProvider><I18nProvider><Origin lesson={lesson(patch)} onOpen={onOpen} /></I18nProvider></LookProvider>);
  return onOpen;
};

describe('where a lesson comes from', () => {
  it('says that ASCEND wrote it when it did', () => {
    show({});
    expect(screen.getByText('تمهيدي من ASCEND')).toBeInTheDocument();
  });
  it('names the lecture and its pages, with nothing to open', () => {
    show({ source: { document_id: null, title: 'المحاضرة الأولى', kind: null, first_page: 3, last_page: 9 } });
    expect(screen.getByText('من «المحاضرة الأولى»، صفحات ٣ لـ ٩')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('تمهيدي من ASCEND')).toBeNull();
  });
  it('opens the learner\'s own file at its first page', () => {
    const onOpen = show({ origin: 'extracted' as never, source: { document_id: 'd', title: 'Switching', kind: 'lecture' as never, first_page: 4, last_page: 4 } });
    screen.getByRole('button', { name: 'من ملفك «Switching»، صفحة ٤' }).click();
    expect(onOpen).toHaveBeenCalledWith('d', 4);
  });
});
