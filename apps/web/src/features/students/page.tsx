import type { ReactNode } from 'react';
import '@/ade/worlds.css';
import '@/features/road/letters';
import '@/features/road/road.css';
import { media } from '@/ui/media';
import './students.css';

/** A page of whoever runs the app: a strip of the first world over it, and calm paper under that. */
export function OwnerPage({ title, hint, children, foot }: { title: string; hint: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="road learners" data-world="switching" data-way="page" data-known>
      <header className="learners-head">
        <img src={media('/worlds/switching/strip.webp')} alt="" />
        <h1>{title}</h1>
        <p>{hint}</p>
      </header>
      <div className="learners-body">{children}</div>
      {foot ? <div className="learners-foot">{foot}</div> : null}
    </div>
  );
}
