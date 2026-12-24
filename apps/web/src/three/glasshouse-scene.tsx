import { useCallback } from 'react';
import { useTheme } from '@/ade/theme';
import { RIM, TABLE, type PlantUnit } from '@/plant/geometry';
import { Growth } from '@/plant/scene';
import { Parts, World } from './world';

const SOIL = 0.99;
const SIZE = 0.56;

/** Home's object, alive: under the glass grows the plant of the learner's own work, a leaf for each concept. */
export default function GlasshouseScene({ label, units, onReady, onLost }: { label: string; units: PlantUnit[]; onReady: () => void; onLost: () => void }) {
  const theme = useTheme();
  const pose = useCallback(() => ({}), []);
  return (
    <World label={label} from={[0, 2.55, 8.3]} to={[0, 1.44, 0]} fov={27} wide={1} tools={false} shade={0.24} onReady={onReady} onLost={onLost} className="absolute inset-0">
      <Parts model="glasshouse" pose={pose} />
      {/* The plant's own drawing begins at the rim of a vessel; that rim is laid on the soil of this pot. */}
      <group position={[0, SOIL - (TABLE - RIM) * 0.01 * SIZE, 0]} scale={SIZE}><Growth kind={theme.plant.kind} units={units} theme={theme} vessel={false} lush={units.length <= 6 ? 1.9 : units.length <= 12 ? 1.5 : 1.15} /></group>
    </World>
  );
}
