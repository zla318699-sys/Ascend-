import { useEffect, useId, useRef, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';
import { cx } from './cx';
import { Glide } from './motion';

export interface Choice<T extends string> { value: T; label: ReactNode; hint?: ReactNode }

/** A radio group that looks like one control. Arrow keys work because these are real radios. */
export function Segmented<T extends string>({ label, value, options, onChange, hideLabel }: { label: string; value: T | null; options: Choice<T>[]; onChange: (value: T) => void; hideLabel?: boolean }) {
  const name = useId();
  return (
    <fieldset className="grid gap-2">
      <legend className={cx('mb-1 text-small font-semibold', hideLabel && 'sr-only')}>{label}</legend>
      <div className="well flex flex-wrap gap-1 p-1">
        {options.map((o) => (
          <label key={o.value} className="relative isolate min-w-fit flex-1">
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="peer absolute inset-0 opacity-0" />
            {o.value === value ? <Glide group={name} className="clay rounded-[calc(var(--r-control)-3px)]" /> : null}
            <span className="tap grid place-items-center rounded-[calc(var(--r-control)-3px)] px-2 py-1.5 text-center text-small text-muted transition-colors duration-(--motion-quick) peer-checked:font-semibold peer-checked:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-focus peer-focus-visible:outline-offset-2">{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function OptionCards<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Choice<T>[]; onChange: (value: T) => void }) {
  const name = useId();
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-small font-semibold">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <label key={o.value} className="relative block">
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="peer absolute inset-0 opacity-0" />
            <span className="answer clay grid h-full rounded-control px-4 py-3 peer-checked:answer-chosen peer-checked:bg-primary-soft peer-focus-visible:outline-3 peer-focus-visible:outline-focus peer-focus-visible:outline-offset-2">
              <span className="font-semibold">{o.label}</span>
              {o.hint ? <span className="text-small text-muted">{o.hint}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({ label, hint, checked, onChange, disabled }: { label: string; hint?: ReactNode; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2 tiny:flex-wrap">
      <div>
        <label htmlFor={id} className="text-body">{label}</label>
        {hint ? <p id={`${id}-hint`} className="text-small text-muted">{hint}</p> : null}
      </div>
      <button id={id} type="button" role="switch" aria-checked={checked} aria-describedby={hint ? `${id}-hint` : undefined} disabled={disabled} onClick={() => onChange(!checked)}
        className="tap grid shrink-0 place-items-center disabled:opacity-45">
        <span className={cx('flex h-7 w-12 items-center rounded-full border px-0.5 transition-colors duration-(--motion-base)', checked ? 'justify-end border-primary bg-primary' : 'justify-start border-field-line bg-sunken')}>
          <span className={cx('size-5.5 rounded-full', checked ? 'bg-on-primary' : 'bg-field-line')} />
        </span>
      </button>
    </div>
  );
}

export function Tabs({ label, items }: { label: string; items: { to: string; label: ReactNode; end?: boolean }[] }) {
  const group = useId();
  const row = useRef<HTMLElement>(null);
  const { pathname, search } = useLocation();
  // The open one is brought into view, also when the page is opened at its address.
  useEffect(() => { const nav = row.current; const open = nav?.querySelector<HTMLElement>('[aria-current="page"]'); if (nav && open) nav.scrollTo({ left: open.offsetLeft - (nav.clientWidth - open.offsetWidth) / 2 }); }, [pathname, search]);
  return (
    <nav ref={row} aria-label={label} className="runs pane ink-room relative flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end ?? false} replace preventScrollReset
          className={({ isActive }) => cx('tap relative isolate grid shrink-0 place-items-center rounded-full px-4 text-small no-underline transition-colors duration-(--motion-quick) sm:px-5 sm:text-body', isActive ? 'font-semibold text-on-primary' : 'text-muted hover:text-ink')}>
          {({ isActive }) => <>{isActive ? <Glide group={group} className="rounded-full bg-primary shadow-[var(--control-shadow)]" /> : null}{i.label}</>}
        </NavLink>
      ))}
    </nav>
  );
}
