import { fireEvent, render, screen, within } from '@testing-library/react';
import { useContext } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider } from '@/i18n';
import { showsIdea, simOf } from '@/features/studio/registry';
import { LabHands } from './place';
import Room, { type RoomProps } from './room';
import { inLab, staysInLab, topicOf } from './topic';

const frame = { onLeave: vi.fn(), leaveLabel: 'اخرج من الدرس', progress: null, end: null, side: null, moment: 1 };
/** What a lesson does with what the lab puts in the hand: it has a place among its words. */
const Lesson = () => <><p>شرح الجزء</p>{useContext(LabHands)}<p>بقية الشرح</p></>;
const show = (props: Partial<RoomProps> = {}) => <LookProvider><I18nProvider><Room {...frame} at="explain" part="Root Bridge" {...props}><Lesson /></Room></I18nProvider></LookProvider>;
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const rows = () => within(screen.getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true }).slice(1).map((r) => r.textContent);

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
afterAll(() => { vi.unstubAllGlobals(); });
afterEach(() => localStorage.clear());

describe('the lab of a lesson', () => {
  it('asks before it shows, and then says the same in the sentence, on the scene and in the table', () => {
    render(show());
    expect(screen.getByText(/SW1 هو الجذر/)).toBeInTheDocument();
    press('قلّل أولوية SW3 بـ 4096');
    expect(screen.getByRole('group', { name: 'أولوية SW3 بقت 28672. مين هيبقى الجذر؟' })).toBeInTheDocument();
    expect(rows()[0]).toContain('الجذر');
    press('SW3');
    expect(screen.getByText('توقّعك صح.')).toBeInTheDocument();
    expect(screen.getByText(/SW3 هو الجذر: أولويته 28672، وهي الأقل/)).toBeInTheDocument();
    expect(rows()[2]).toContain('الجذر');
    expect(rows()[1]).toContain('ناحية SW1: متوقف');
    expect(screen.getByRole('button', { name: /^SW3\s*الجذر\s*28672:0C$/ })).toHaveAttribute('aria-pressed', 'true');
  });
  it('a cable is cut from the keyboard, and joined again', () => {
    render(show({ part: 'بروتوكول شجرة الامتداد' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'كابل SW1-SW3' }), { key: 'Enter' });
    press('أيوه، منفذ واحد');
    expect(screen.getByText('لأ، بص:')).toBeInTheDocument();
    expect(rows()[2]).toContain('الكابل مقطوع');
    fireEvent.keyDown(screen.getByRole('button', { name: 'كابل SW1-SW3، مقطوع' }), { key: ' ' });
    press('ورّيني');
    expect(rows()[2]).toContain('ناحية SW2: متوقف');
  });
  it('the storm goes on until the protocol is turned on', () => {
    render(show({ part: 'عاصفة البث' }));
    press('ابعت بث من SW1');
    expect(screen.getByText('الإطار بيلف ومش بيقف: نسخة في كل اتجاه.')).toBeInTheDocument();
    press('شغّل STP');
    press('ابعت بث من SW1');
    expect(screen.getByText(/اترمت، فمحدش بيلف/)).toBeInTheDocument();
  });
  it('rests while a question is open, and shows nothing of the answer', () => {
    const { rerender } = render(show());
    rerender(show({ at: 'recall', part: undefined }));
    expect(screen.queryByRole('table', { hidden: true })).toBeNull();
    expect(screen.queryByText(/الجذر/)).toBeNull();
    expect(screen.getByText('المعمل مستنيك لحد ما تجاوب')).toBeInTheDocument();
    expect(screen.getByText('شرح الجزء')).toBeInTheDocument();
  });
});

describe('which lessons happen here', () => {
  it('a question that does not name its lesson stays in the room of the step before it', () => {
    expect(staysInLab('one', '')).toBe(false);
    expect(staysInLab('one', 'منع الحلقات: STP')).toBe(true);
    expect(staysInLab('one', '')).toBe(true);
    expect(staysInLab('two', 'السويتش والـ MAC')).toBe(false);
    expect(staysInLab('two', '')).toBe(false);
    // The page was loaded again: only what the tab keeps is left.
    sessionStorage.setItem('ascend.room.three', 'stp');
    expect(staysInLab('three', '')).toBe(true);
  });
  it('the words about waiting are there while a question is open, and not after it', () => {
    const { rerender } = render(show({ at: 'recall', part: undefined }));
    expect(screen.getByText('المعمل مستنيك لحد ما تجاوب')).toBeInTheDocument();
    rerender(show({ at: 'feedback', part: undefined }));
    expect(screen.queryByText('المعمل مستنيك لحد ما تجاوب')).toBeNull();
  });
  it('those that the studio would send to the same simulation', () => {
    for (const title of ['منع الحلقات: STP', 'Spanning Tree Protocol', 'بروتوكول شجرة الامتداد (STP)', 'السويتش والـ MAC', 'VLAN وTrunk', 'STPA']) expect(inLab(title), title).toBe(showsIdea(simOf('stp')!, title) || title === 'Spanning Tree Protocol');
    expect(inLab(undefined)).toBe(false);
  });
  it('each part begins with its own question', () => {
    expect(['عاصفة البث', 'بروتوكول شجرة الامتداد', 'Root Bridge', 'أدوار المنافذ في STP', undefined].map(topicOf)).toEqual(['storm', 'tree', 'root', 'ports', undefined]);
  });
});
