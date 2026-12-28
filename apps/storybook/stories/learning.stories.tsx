import { HOME, QUESTION } from '@/features/lab/sample';
import type { Schemas } from '@/api/types';
import { StudyCalendar } from '@/features/insights/calendar';
import { AccuracyChart, ForgettingChart, MinutesChart } from '@/features/insights/charts';
import { RangeBar } from '@/features/insights/range';
import { Scene } from '@/features/studio/scenes';
import { useState } from 'react';
import { AnswerForm, ConfidencePicker, Stem } from '@/features/study/question';
import { FirstPage } from '@/features/today/first-page';
import { PageBox } from '@/ui/page-box';
import { Tile } from '@/ui/tile';
import preview from '../.storybook/preview';

const meta = preview.meta({ title: 'Learning' });
const day = (back: number) => new Date(Date.UTC(2026, 11, 24 - back)).toISOString().slice(0, 10);
/** Somebody who has just come: nothing is known, so no number is shown. */
const FIRST_DAY: Schemas['HomeOut'] = {
  ...HOME, due: 0, free_minutes: 0, continue_lesson: null, next_exam: null, plant: null, focus: null, subjects: [], blocks: [], recommendations: [],
  steps: { subject: false, lesson: false, review: false }, week: { ...HOME.week, done_minutes: 0, days: HOME.week.days.map((d) => ({ ...d, minutes: 0 })) },
};
const Sim = ({ id }: { id: string }) => <div className="mx-auto max-w-3xl"><Scene id={id} /></div>;

export const Charts = meta.story({
  render: () => (
    <div className="bento lg:grid-cols-2">
      <Tile className="p-5"><MinutesChart title="دقايق المذاكرة" days={Array.from({ length: 14 }, (_, i) => ({ day: day(13 - i), minutes: [0, 25, 40, 10, 0, 55, 30][i % 7]!, answers: 10 + i, correct: 6 + (i % 5) }))} /></Tile>
      <Tile className="p-5"><ForgettingChart title="منحنى النسيان" points={Array.from({ length: 15 }, (_, i) => ({ in_days: i, recall: Math.exp(-i / 11) }))} /></Tile>
      <Tile className="grid gap-3 p-5"><h2 className="text-heading">مدى متوقع، مش رقم واحد</h2><RangeBar low={0.52} high={0.78} mean={0.66} /></Tile>
      <Tile className="p-5"><StudyCalendar label="أيام المذاكرة" days={Array.from({ length: 84 }, (_, i) => ({ day: day(83 - i), minutes: (i * 7) % 60 }))} /></Tile>
    </div>
  ),
});
export const Accuracy = meta.story({ render: () => <Tile className="p-5"><AccuracyChart title="الدقة بالأسبوع" weeks={Array.from({ length: 8 }, (_, i) => ({ from: day((8 - i) * 7 - 1), to: day((7 - i) * 7), answers: 12, correct: 5 + (i % 6), ratio: (5 + (i % 6)) / 12 }))} /></Tile> });
function Answering() {
  const [value, setValue] = useState<Parameters<typeof AnswerForm>[0]['value']>({});
  const [sure, setSure] = useState<Parameters<typeof ConfidencePicker>[0]['value']>(null);
  return <Tile className="mx-auto grid max-w-2xl gap-5 p-6"><Stem text={QUESTION.stem} level={2} /><AnswerForm question={QUESTION} value={value} onChange={setValue} /><ConfidencePicker value={sure} onChange={setSure} /></Tile>;
}
export const Question = meta.story({ render: () => <Answering /> });
export const Today = meta.story({ name: 'Page: today', render: () => <PageBox><FirstPage home={HOME} name="زين" ladder={[1, 4, 7, 14, 30, 60]} morning /></PageBox> });
export const FirstDay = meta.story({ name: 'Page: the first day', render: () => <PageBox><FirstPage home={FIRST_DAY} name="زين" ladder={[1, 4, 7, 14, 30, 60]} morning /></PageBox> });
export const Mac = meta.story({ name: 'Simulation: mac-learning', render: () => <Sim id="mac-learning" /> });
export const Chip = meta.story({ name: 'Simulation: chip-layers', render: () => <Sim id="chip-layers" /> });
export const Sql = meta.story({ name: 'Simulation: sql-lab', render: () => <Sim id="sql-lab" /> });
export const Basic = meta.story({ name: 'Simulation: vb-lab', render: () => <Sim id="vb-lab" /> });
export const Paths = meta.story({ name: 'Simulation: paths', render: () => <Sim id="paths" /> });
export const Assembly = meta.story({ name: 'Simulation: assembly', render: () => <Sim id="assembly" /> });
export const Report = meta.story({ name: 'Simulation: report-parts', render: () => <Sim id="report-parts" /> });
