import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { SIMS } from './registry';

/** Each simulation as a component, by name. Its code comes when it is first drawn. */
export const SCENES: Record<string, LazyExoticComponent<ComponentType> | undefined> = Object.fromEntries(SIMS.map((s) => [s.id, lazy(s.load)]));
