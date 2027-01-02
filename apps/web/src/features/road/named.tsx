import type { Values } from '@/i18n/core';

const HERE = '\u0000';
/** A sentence with the learner's own word for something in it. The word is a piece of its own, so English inside Arabic keeps its order. */
export function Named<K extends string>({ say, of, title, values }: { say: (key: K, values?: Values) => string; of: K; title: string; values?: Values }) {
  const [before, after] = say(of, { ...values, title: HERE }).split(HERE);
  return <>{before}<bdi>{title}</bdi>{after}</>;
}
