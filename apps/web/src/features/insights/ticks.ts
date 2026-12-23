const STEPS = [10, 15, 20, 30, 60, 120, 240, 480];

/** Marks people read as time: 0, 15, 30, 45. Never 0, 11, 22, 33. */
export function minuteTicks(longest: number): number[] {
  const top = Math.max(30, longest);
  const step = STEPS.find((s) => top / s <= 3) ?? 480;
  return Array.from({ length: Math.ceil(top / step) + 1 }, (_, i) => i * step);
}
