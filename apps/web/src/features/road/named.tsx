import type { Keys, Values } from '@/i18n/core';
import type { roadWords } from './road-words';

type Say = (key: Keys<(typeof roadWords)['ar']>, values?: Values) => string;
const HERE = '\u0000';
/** A sentence with the learner's own word for something in it. The word is a piece of its own, so English inside Arabic keeps its order. */
export function Named({ say, of, title, values }: { say: Say; of: Parameters<Say>[0]; title: string; values?: Values }) {
  const [before, after] = say(of, { ...values, title: HERE }).split(HERE);
  return <>{before}<bdi>{title}</bdi>{after}</>;
}
