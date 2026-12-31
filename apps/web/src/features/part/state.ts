import type { Schemas } from '@/api/types';

/** From what the server says of a session to what is drawn of it. No drawing here, and no asking. */
export type Session = Schemas['SessionOut'];
export type Trial = NonNullable<Session['trial']>;
export type Solved = NonNullable<Session['scene']>;
export type Device = Schemas['Device'];
export type Note = NonNullable<Session['mistake']>['state'];

/** Try, understand, answer: at which of the three somebody is. 3 when all of them are behind. */
export function phaseOf({ step, outcome }: Session): 0 | 1 | 2 | 3 {
  if (step === 'try') return 0;
  if (step === 'explain' || step === 'repair') return 1;
  // A right answer that was a guess is asked about once more, so the question is not behind yet.
  return step === 'recall' || (step === 'feedback' && outcome !== 'passed') ? 2 : 3;
}

export interface Spark { at: string; is: 'spark' | 'light' }
/**
 * What stands on the drawing where a guess was wrong. The first right answer to a question turns it into a light, as in the
 * notebook. It is a guess before the explanation, so it stands on the drawing only and is written down nowhere else.
 */
export function sparksOf({ step, scene, feedback }: Session): Spark[] {
  const is = step === 'link' || (step === 'feedback' && feedback?.verdict === 'correct') ? 'light' : 'spark';
  return (scene?.wrong ?? []).map((at) => ({ at, is }));
}

/** The part is over, and its station is lit on the road. The end of a whole lesson has a page of its own. */
export const partIsOver = (before: Session, after: Session): boolean => before.drawn && after.step !== 'summary' && after.part !== before.part;

export const orderOf = (devices: Device[]): Device[] => [...devices].sort((a, b) => a.number - b.number);

export type Wire = [from: number, to: number, is: 'plain' | 'on' | 'idle'];
/** Each device is joined to each other one. Once the root is known, the cable between two that are not the root rests. */
export function wiresOf(devices: Device[], right?: string): Wire[] {
  const pairs: [number, number][] = devices.length === 2 ? [[0, 1]] : [[0, 1], [1, 2], [0, 2]];
  return pairs.map(([a, b]) => [a, b, right === undefined ? 'plain' : [a, b].some((i) => devices[i]!.name === right) ? 'on' : 'idle']);
}

/** The second explanation as it is written: a line that opens it, and its steps. */
export function stagesOf(text: string): { lead: string; steps: string[] } {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  return { lead: lines.filter((line) => !line.startsWith('- ')).join(' '), steps: lines.filter((line) => line.startsWith('- ')).map((line) => line.slice(2)) };
}
