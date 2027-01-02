import type { CSSProperties, ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { cx } from '@/ui/cx';
import { partWords } from './part-words';
import { piece, usePieces } from './pieces';
import { wiresOf, type Device, type Spark } from './state';

/** Where each device stands: from the left in hundredths of the drawing, from above in its points. The drawing is 362 points wide where a phone shows it. */
const PLACES: Record<number, [x: number, y: number][]> = { 2: [[24.9, 60], [67.4, 60]], 3: [[50, 60], [23.2, 164], [76.8, 164]] };
const HIGH: Record<number, number> = { 2: 108, 3: 224 };

const Cables = ({ devices, right }: { devices: Device[]; right?: string | undefined }) => {
  const at = PLACES[devices.length]!;
  const high = HIGH[devices.length]!;
  return (
    <svg className="part-cables" viewBox={`0 0 100 ${high}`} preserveAspectRatio="none">
      {wiresOf(devices, right).map(([a, b, is]) => {
        const [[x, y], [u, v]] = [at[a]!, at[b]!];
        const d = `M${x} ${y}Q${(x + u) / 2} ${(y + v) / 2 + (y === v ? 5 : 0)} ${u} ${v}`;
        return <g key={`${a}${b}`} data-wire={is}><path d={d} className="shade" /><path d={d} className="cable" /><path d={d} className="shine" /></g>;
      })}
    </svg>
  );
};

/**
 * The spark of a mistake, and the light that it turns into. Which of the two it is stands in words beside it, or in those
 * of the drawing. A fresh light is seen to come out of its spark, once.
 */
export function Flame({ is, size, fresh }: { is: Spark['is']; size?: number; fresh?: boolean | undefined }) {
  const { light } = usePieces();
  return <span aria-hidden className="part-flame" data-is={is} data-fresh={fresh || undefined} style={size ? { '--flame': size } as CSSProperties : undefined}><i /><img src={is === 'light' ? light : piece.spark} alt="" />{fresh && is === 'light' ? <img src={piece.spark} alt="" className="part-was" /> : null}</span>;
}

/**
 * A network of two or three devices. To a screen reader it is one picture that says every device with its number. It can be
 * touched as well, and that is a second way to the row of choices under it, which is where the keyboard goes.
 */
export function Net({ devices, right, tag, out = [], sparks = [], fresh, onPick }: { devices: Device[]; right?: string | undefined; tag?: string; out?: string[]; sparks?: Spark[]; /** The lights have just come. */ fresh?: boolean; onPick?: ((name: string) => void) | undefined }) {
  const { comma } = useI18n();
  const say = useWords(partWords);
  const tied = devices.some((d) => d.mac);
  const heard = [
    ...devices.flatMap(({ name, number, mac }) => [
      mac ? say('drawing.mac', { name, number: String(number), mac }) : say('drawing.is', { name, number: String(number) }),
      ...(name === right && tag ? [say('drawing.right', { tag })] : []), ...(out.includes(name) ? [say('drawing.out')] : []),
    ]),
    ...sparks.map((s) => say(s.is === 'light' ? 'drawing.light' : 'drawing.spark', { name: s.at })),
  ].join(comma);
  return (
    <div role="img" aria-label={heard} className="part-net" data-devices={devices.length} data-tied={tied || undefined}>
      <Cables devices={devices} right={right} />
      {devices.map(({ name, number, mac }, i) => {
        const [x, y] = PLACES[devices.length]![i]!;
        const off = out.includes(name);
        const spark = sparks.find((s) => s.at === name);
        return (
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- the keyboard has the row of choices
          <span key={name} data-name={name} data-right={name === right || undefined} data-out={off || undefined} className={cx('part-device', onPick && !off && 'part-device-touch')} style={{ '--x': `${x}%`, '--y': y } as CSSProperties} onClick={onPick && !off ? () => onPick(name) : undefined}>
            <img src={off ? piece.out : piece.device} alt="" />
            <span className="part-lid"><bdi className="part-name">{name}</bdi><bdi className="part-number">{number}</bdi></span>
            {mac ? <bdi className="part-tag part-tag-mac">MAC …{mac}</bdi> : null}
            {name === right && tag ? <span className="part-tag part-tag-root">{tag}</span> : null}
            {spark ? <Flame is={spark.is} fresh={fresh} /> : null}
          </span>
        );
      })}
    </div>
  );
}

/** What a drawing lies on. `look` draws the eye to it, `where` says whose turn it is, and `dim` takes the light away for a moment. */
export const Tray = ({ children, where, look, dim, className }: { children: ReactNode; where?: string; look?: boolean; dim?: boolean; className?: string }) => (
  <div className={cx('part-tray', className)} data-look={look || undefined} data-dim={dim || undefined}><div className="part-floor">{children}{where ? <span className="part-tag part-tag-where">{where}</span> : null}</div></div>
);
