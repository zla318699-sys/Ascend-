import type { ReactNode } from 'react';

/** A named row of settings. */
export const Group = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => (
  <section className="grid gap-4 py-7 first:pt-0"><header><h2 className="text-heading">{title}</h2>{hint ? <p className="measure text-small text-muted">{hint}</p> : null}</header>{children}</section>
);
