import type { ReactNode } from 'react';

/** A named block of settings, on its own sheet. */
export const Group = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => (
  <section className="tile ink-room grid min-w-0 gap-5 p-5 @3xl/page:p-7"><header className="grid gap-1"><h2 className="text-heading">{title}</h2>{hint ? <p className="measure text-small text-muted">{hint}</p> : null}</header>{children}</section>
);
