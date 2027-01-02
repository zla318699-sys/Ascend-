import { useId, type ComponentProps } from 'react';

export const LENGTH = 12;
const EAST = '٠١٢٣٤٥٦٧٨٩';
/** People type a code in small letters, with lines or spaces between the groups, and with the digits of their keyboard. */
export const plain = (typed: string) => typed.replace(/[٠-٩]/g, (d) => String(EAST.indexOf(d))).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LENGTH);
export const groups = (code: string) => [0, 4, 8].map((at) => code.slice(at, at + 4));

/** One field, drawn as three groups. It is one to a finger, to a screen reader and to whatever pastes into it. */
export function CodeBox({ label, value, onChange, invalid, ...rest }: { label: string; value: string; onChange: (code: string) => void; invalid: boolean } & Pick<ComponentProps<'input'>, 'aria-describedby'>) {
  const id = useId();
  const at = Math.min(2, Math.floor(value.length / 4));
  return (
    <div className="door-code" dir="ltr" data-invalid={invalid || undefined}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(plain(e.target.value))} autoComplete="one-time-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" aria-invalid={invalid} {...rest} />
      <div aria-hidden className="door-groups">{groups(value).map((g, i) => <span key={i} className="door-group" data-now={i === at || undefined}>{g}<i>{'_'.repeat(4 - g.length)}</i></span>)}</div>
    </div>
  );
}
