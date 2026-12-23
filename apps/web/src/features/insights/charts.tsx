import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import type { ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { minuteTicks } from './ticks';
import type { Week } from './weeks';

const noon = (day: string) => `${day}T12:00`;
const tick = { fill: 'var(--text-muted)', fontSize: 13 };
const size = { width: '100%', height: 210 };

/** The value first, then what it belongs to. */
function Tip({ active, value, label }: { active: boolean | undefined; value: ReactNode; label: ReactNode }) {
  const { dir } = useI18n();
  return active ? <div dir={dir} className="rounded-control border border-line bg-overlay px-3.5 py-2 text-small shadow-high"><strong>{value}</strong><p className="text-muted">{label}</p></div> : null;
}

/*
 * One measure per chart. ADE's quiet colours are too close to tell series apart
 * for a colour-blind reader, so colour never carries the difference here.
 */
export function MinutesChart({ days, title }: { days: Schemas['DayPoint'][]; title: string }) {
  const { dir, date, minutes, number } = useI18n();
  const rtl = dir === 'rtl';
  const ticks = minuteTicks(Math.max(0, ...days.map((d) => d.minutes)));
  return (
    <div dir="ltr">
      <BarChart responsive style={size} data={days} title={title} margin={{ top: 8, right: rtl ? 0 : 6, left: rtl ? 6 : 0, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="day" reversed={rtl} tickLine={false} axisLine={{ stroke: 'var(--border-strong)' }} tick={tick} interval={6} tickFormatter={(d: string) => date(noon(d), { day: 'numeric', month: 'short' })} />
        <YAxis orientation={rtl ? 'right' : 'left'} tickLine={false} axisLine={false} tick={tick} width={38} ticks={ticks} domain={[0, ticks.at(-1)!]} tickFormatter={(v: number) => number(v)} />
        <Tooltip isAnimationActive={false} cursor={{ fill: 'var(--bg-sunken)' }} content={({ active, payload }) => { const d = payload?.[0]?.payload as Schemas['DayPoint'] | undefined; return d ? <Tip active={active} value={minutes(d.minutes)} label={date(noon(d.day))} /> : null; }} />
        <Bar dataKey="minutes" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
      </BarChart>
    </div>
  );
}

export function AccuracyChart({ weeks, title }: { weeks: Week[]; title: string }) {
  const { t, dir, date, percent } = useI18n();
  const rtl = dir === 'rtl';
  return (
    <div dir="ltr">
      <LineChart responsive style={size} data={weeks} title={title} margin={{ top: 12, right: rtl ? 4 : 24, left: rtl ? 24 : 4, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="from" reversed={rtl} tickLine={false} axisLine={{ stroke: 'var(--border-strong)' }} tick={tick} padding={{ left: 20, right: 20 }} tickFormatter={(d: string) => date(noon(d), { day: 'numeric', month: 'short' })} />
        <YAxis orientation={rtl ? 'right' : 'left'} tickLine={false} axisLine={false} tick={tick} width={48} domain={[0, 1]} ticks={[0, 0.5, 1]} tickFormatter={(v: number) => percent(v)} />
        <Tooltip isAnimationActive={false} cursor={{ stroke: 'var(--chart-axis)' }} content={({ active, payload }) => {
          const w = payload?.[0]?.payload as Week | undefined;
          return w && w.ratio !== null ? <Tip active={active} value={percent(w.ratio)} label={`${date(noon(w.from), { day: 'numeric', month: 'short' })} – ${date(noon(w.to), { day: 'numeric', month: 'short' })}، ${t('insights.answersCount', { count: w.answers })}`} /> : null;
        }} />
        <Line dataKey="ratio" stroke="var(--chart-1)" strokeWidth={2} isAnimationActive={false} dot={{ r: 4, fill: 'var(--chart-1)', stroke: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 6, fill: 'var(--chart-1)', stroke: 'var(--surface)', strokeWidth: 2 }} />
      </LineChart>
    </div>
  );
}
