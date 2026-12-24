import { lazy, Suspense, useState } from 'react';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { Skeleton } from '@/ui/feedback';
import { Stage } from './stage';
import { dirOf } from '@/ui/direction';

const Simulations = {
  'mac-learning': lazy(() => import('./simulations').then((m) => ({ default: m.MacLearning }))),
  vlan: lazy(() => import('./simulations').then((m) => ({ default: m.VlanBroadcast }))),
  stp: lazy(() => import('./simulations').then((m) => ({ default: m.SpanningTree }))),
  'cpu-cycle': lazy(() => import('./simulations').then((m) => ({ default: m.CpuCycle }))),
  'sql-join': lazy(() => import('./simulations').then((m) => ({ default: m.SqlJoin }))),
  'inside-computer': lazy(() => import('./inside-computer').then((m) => ({ default: m.InsideComputer }))),
};

interface Side { title: string; points: string[] }
/** The shapes a lesson may carry. Built by the server from the source text, or written by an author. */
export type VisualSpec =
  | { kind: 'steps'; items: string[] }
  | { kind: 'compare'; left: Side; right: Side }
  | { kind: 'layers'; layers: { title: string; text: string }[] }
  | { kind: 'map'; center: string; around: { title: string; role: 'needs' | 'opens' | 'related' }[] }
  | { kind: 'simulation'; name: string };

function Steps({ items }: { items: string[] }) {
  const { t, number } = useI18n();
  const [step, setStep] = useState(0);
  return (
    <Stage title={t('visual.steps')} caption={items[step]} step={step} total={items.length} onStep={setStep}>
      <ol className="grid">
        {items.map((item, i) => (
          <li key={item} aria-current={i === step ? 'step' : undefined} className="relative flex gap-3 pb-4 last:pb-0">
            {i < items.length - 1 ? <span aria-hidden className={cx('absolute start-[0.95rem] top-8 bottom-0 w-0.5', i < step ? 'bg-primary' : 'bg-line-strong')} /> : null}
            <span aria-hidden className={cx('grid size-8 shrink-0 place-items-center rounded-full border text-small font-semibold transition-colors duration-(--motion-calm)', i === step ? 'border-accent bg-accent text-on-accent' : i < step ? 'border-primary bg-primary text-on-primary' : 'border-line-strong text-muted')}>{number(i + 1)}</span>
            <span dir={dirOf(item)} className={cx('pt-1 transition-colors duration-(--motion-calm)', i > step && 'text-muted')}>{item}</span>
          </li>
        ))}
      </ol>
    </Stage>
  );
}

function Compare({ left, right }: { left: Side; right: Side }) {
  const { t } = useI18n();
  const rows = Math.max(left.points.length, right.points.length);
  return (
    <figure className="overflow-hidden tile ink-room">
      <table className="w-full table-fixed">
        <caption className="sr-only">{t('visual.compare')}</caption>
        <thead><tr>{[left, right].map((s, i) => <th key={s.title} scope="col" className={cx('px-4 py-3 text-start', i === 0 ? 'bg-primary-soft text-on-primary-soft' : 'bg-accent-soft text-on-accent-soft')}><bdi>{s.title}</bdi></th>)}</tr></thead>
        <tbody>{Array.from({ length: rows }, (_, i) => <tr key={i}>{[left, right].map((s) => <td key={s.title} dir={dirOf(s.points[i])} className="border-t border-line px-4 py-3 align-top text-small">{s.points[i] ?? ''}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  );
}

function Layers({ layers }: { layers: { title: string; text: string }[] }) {
  const { t } = useI18n();
  return (
    <figure aria-label={t('visual.layers')}>
      <ol className="grid gap-1.5">
        {layers.map((l, i) => (
          <li key={l.title} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 rounded-control border border-line px-4 py-3" style={{ background: `color-mix(in oklab, var(--primary-soft) ${100 - (i * 80) / layers.length}%, var(--surface))` }}>
            <strong dir={dirOf(l.title)}>{l.title}</strong><span dir={dirOf(l.text)} className="text-small">{l.text}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

function ConceptMap({ center, around }: { center: string; around: { title: string; role: 'needs' | 'opens' | 'related' }[] }) {
  const { t } = useI18n();
  const group = (role: 'needs' | 'opens' | 'related') => {
    const items = around.filter((a) => a.role === role);
    return items.length === 0 ? null : (
      <div key={role} className="grid content-start gap-2">
        <p className="text-small text-muted">{t(`visual.${role}`)}</p>
        <ul className="flex flex-wrap gap-2">{items.map((a) => <li key={a.title} className="rounded-full border border-line-strong bg-surface px-3.5 py-1 text-small"><bdi>{a.title}</bdi></li>)}</ul>
      </div>
    );
  };
  return (
    <figure aria-label={t('visual.map')} className="grid gap-4 rounded-tile bg-sunken p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
      {group('needs') ?? <span className="hidden sm:block" />}
      <p className="justify-self-start rounded-control bg-feature px-5 py-3 font-title text-lead text-on-feature sm:justify-self-center"><bdi>{center}</bdi></p>
      <div className="grid gap-4">{group('opens')}{group('related')}</div>
    </figure>
  );
}

export function Visual({ spec }: { spec: Record<string, unknown> | null }) {
  if (!spec) return null;
  const v = spec as VisualSpec;
  switch (v.kind) {
    case 'steps': return <Steps items={v.items} />;
    case 'compare': return <Compare left={v.left} right={v.right} />;
    case 'layers': return <Layers layers={v.layers} />;
    case 'map': return <ConceptMap center={v.center} around={v.around} />;
    case 'simulation': {
      const Simulation = Simulations[v.name as keyof typeof Simulations];
      return Simulation ? <Suspense fallback={<Skeleton className="h-72 rounded-tile" />}><Simulation /></Suspense> : null;
    }
    default: return null;
  }
}
