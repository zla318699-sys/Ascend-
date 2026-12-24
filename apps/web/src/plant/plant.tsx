import { memo, useId, useMemo, useState } from 'react';
import { useTheme } from '@/ade/theme';
import { useI18n } from '@/i18n';
import { PlantStage } from './stage';
import { layoutPlant, leafPath, MASTERED, RIM, stemPath, VESSELS, vesselPath, type Leaf, type PlantKind } from './geometry';

/** `mastery` shapes the leaf. `shown` is the number to write, when it differs. */
export interface PlantConcept { id: string; title: string; mastery: number; risk: number; shown?: number }

const deg = (rad: number) => Math.round((rad * 1800) / Math.PI) / 10;
const at = (l: Leaf) => `translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${deg(l.angle)})`;

const leafColour = (kind: PlantKind, l: Leaf) => {
  const fresh = kind === 'wheat'
    ? `color-mix(in oklab, var(--plant-leaf), var(--plant-bloom) ${Math.round(l.mastery * 100)}%)`
    : `color-mix(in oklab, var(--plant-leaf), var(--plant-leaf-deep) ${Math.round(l.mastery * 100)}%)`;
  return l.risk > 0.15 ? `color-mix(in oklab, ${fresh}, var(--plant-dry) ${Math.round(l.risk * 88)}%)` : fresh;
};

const ring = [0, 72, 144, 216, 288];
/** Drawn only for concepts that are mastered. */
function Bloom({ kind, leaf }: { kind: PlantKind; leaf: Leaf }) {
  const { x, y } = leaf;
  switch (kind) {
    case 'jasmine':
      return <g transform={`translate(${x} ${y - 2})`}>{ring.map((a) => <ellipse key={a} cy={-9} rx={5.2} ry={9.5} transform={`rotate(${a})`} fill="var(--plant-bloom)" />)}<circle r={3} fill="var(--plant-core)" /></g>;
    case 'cotton':
      return <g transform={`translate(${x} ${y - 6})`} fill="var(--plant-bloom)" stroke="var(--plant-core)" strokeWidth={0.7}><circle cx={-7} r={9} /><circle cx={7} r={9} /><circle cy={-7} r={10} /><circle cy={3} r={9} /></g>;
    case 'coffee':
      return <g transform={`translate(${x} ${y})`}><circle cx={-6} cy={4} r={6} fill="var(--plant-bloom)" /><circle cx={5} cy={6} r={6} fill="var(--plant-bloom)" /><circle cy={-3} r={6} fill="var(--plant-core)" /></g>;
    case 'eucalyptus':
      return <g transform={`translate(${x} ${y})`}><circle cx={-4} cy={-4} r={3.8} fill="var(--plant-bloom)" /><circle cx={4} cy={-6} r={3} fill="var(--plant-core)" /></g>;
    case 'sage':
      return <g transform={`translate(${x} ${y})`}><circle cy={-3} r={4} fill="var(--plant-bloom)" /><circle cx={4} cy={-9} r={3} fill="var(--plant-bloom)" /><circle cx={-4} cy={-10} r={2.6} fill="var(--plant-core)" /></g>;
    default:
      return null;
  }
}

interface PlantProps { concepts: PlantConcept[]; label: string; kind?: PlantKind; unfurl?: boolean; className?: string; highlight?: string | null }

export const Plant = memo(function Plant({ concepts, label, kind, unfurl, className, highlight }: PlantProps) {
  const theme = useTheme();
  const species = kind ?? theme.plant.kind;
  const plant = useMemo(() => layoutPlant(species, concepts.map(({ id, mastery, risk }) => ({ id, mastery, risk }))), [species, concepts]);
  const front = useMemo(() => [...plant.leaves].sort((a, b) => a.depth - b.depth), [plant]);
  const rim = VESSELS[species].at(-1)?.[0] ?? 50;
  const order = new Map(plant.leaves.map((l, i) => [l.id, i]));
  return (
    <svg viewBox="0 0 400 480" role="img" aria-label={label} className={className} preserveAspectRatio="xMidYMax meet">
      <ellipse cx={200} cy={458} rx={92} ry={8} fill="var(--on-feature)" opacity={0.12} />
      {plant.blades.map((l) => <path key={l.id} transform={at(l)} d={leafPath('blade', l.length, l.width)} fill="var(--plant-leaf-deep)" opacity={0.85} />)}
      <g fill="none" stroke="var(--plant-stem)" strokeLinecap="round" strokeLinejoin="round">
        {plant.stems.map((s, i) => <path key={i} d={stemPath(s)} strokeWidth={s.width} />)}
      </g>
      {front.map((l) => {
        const d = leafPath(species, l.length, l.width);
        return (
          <g key={l.id} data-leaf={l.id} transform={at(l)} opacity={highlight && highlight !== l.id ? 0.4 : 1}>
            <g className={unfurl ? 'unfurl' : undefined} style={unfurl ? { animationDelay: `${(order.get(l.id) ?? 0) * 28}ms` } : undefined}>
              <path d={d} fill={leafColour(species, l)} />
              {l.bud ? null : <path d={`M2 0L${(l.length * 0.84).toFixed(1)} 0`} stroke="var(--window)" strokeOpacity={0.4} strokeWidth={1} />}
            </g>
          </g>
        );
      })}
      {front.filter((l) => l.bloom).map((l) => (
        <g key={l.id} className={unfurl ? 'appear' : undefined} style={unfurl ? { animationDelay: `${700 + (order.get(l.id) ?? 0) * 28}ms` } : undefined}>
          <Bloom kind={species} leaf={l} />
        </g>
      ))}
      <path d={vesselPath(species)} fill="var(--feature-action)" />
      <ellipse cx={200} cy={RIM + 1} rx={rim - 3} ry={4} fill="var(--on-feature-action)" opacity={0.28} />
    </svg>
  );
});

const seen = 'ascend.unfurled';
const firstTime = () => {
  try {
    if (sessionStorage.getItem(seen)) return false;
    sessionStorage.setItem(seen, '1');
    return true;
  } catch { return false; }
};

/** The room's window. Its text list carries the same information as the drawing. */
export function PlantWindow({ subject, concepts, className, showList }: { subject: string; concepts: PlantConcept[]; className?: string; showList?: boolean }) {
  const { comma, t, percent } = useI18n();
  const [unfurl] = useState(firstTime);
  const id = useId();
  const mastered = concepts.filter((c) => c.mastery >= MASTERED).length;
  const label = concepts.length === 0 ? t('plant.empty') : t('plant.label', { subject, count: concepts.length, mastered });
  return (
    <figure className={className}>
      <div className="arch overflow-hidden bg-window transition-colors duration-(--motion-calm)">
        <PlantStage units={concepts}><Plant concepts={concepts} label={label} unfurl={unfurl} className="block h-auto w-full" /></PlantStage>
      </div>
      {showList && concepts.length > 0 ? (
        <figcaption>
          <details className="mt-2 text-small">
            <summary className="tap inline-flex items-center text-on-feature-muted" aria-describedby={id}>{t('plant.list')}</summary>
            <ul id={id} className="grid gap-1 pb-2">
              {concepts.map((c) => (
                <li key={c.id} className="flex justify-between gap-3">
                  <bdi>{c.title}</bdi>
                  <span>{percent(c.shown ?? c.mastery)}{c.risk > 0.4 ? `${comma}${t('plant.due')}` : ''}</span>
                </li>
              ))}
            </ul>
          </details>
        </figcaption>
      ) : null}
    </figure>
  );
}
