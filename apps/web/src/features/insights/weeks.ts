import type { Schemas } from '@/api/types';

export interface Week { from: string; to: string; answers: number; correct: number; ratio: number | null }

/** Days, oldest first, as weeks that end on the last day. */
export function byWeek(days: Schemas['DayPoint'][]): Week[] {
  const weeks: Week[] = [];
  for (let end = days.length; end > 0; end -= 7) {
    const part = days.slice(Math.max(0, end - 7), end);
    const answers = part.reduce((sum, d) => sum + d.answers, 0);
    const correct = part.reduce((sum, d) => sum + d.correct, 0);
    weeks.unshift({ from: part[0]!.day, to: part.at(-1)!.day, answers, correct, ratio: answers > 0 ? correct / answers : null });
  }
  return weeks;
}
