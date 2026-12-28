export const DEFAULT_LADDER = [1, 4, 7, 14, 30, 60];

/** Days between reviews, as typed. Null when the server would refuse them. */
export function parseLadder(text: string): number[] | null {
  const latin = text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const parts = latin.split(/[,،\s]+/).filter(Boolean);
  if (parts.length < 2 || parts.length > 10 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const days = parts.map(Number);
  return days.every((d, i) => d >= 1 && d <= 365 && (i === 0 || d > days[i - 1]!)) ? days : null;
}

/** Days. After a longer silence there is little left of an idea to review, and the server refuses it as well. */
export const LATEST_FIRST = 7;
export const beginsInTime = (days: number[]) => days[0]! <= LATEST_FIRST;
