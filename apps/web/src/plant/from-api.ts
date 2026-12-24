import type { Schemas } from '@/api/types';
import { MASTERED } from './geometry';
import type { PlantConcept } from './plant';

/** A flower means "mastered" by the learner's own target, so the drawing and the words agree. */
export const toConcepts = (leaves: Schemas['LeafOut'][]): PlantConcept[] =>
  leaves.map((l) => ({ id: l.concept_id, title: l.title, mastery: l.level === 'mastered' ? Math.max(l.mastery, MASTERED) : Math.min(l.mastery, MASTERED - 0.01), shown: l.mastery, risk: l.risk }));
