interface Slot { start_minute: number; end_minute: number }

/** The evening if it is free, otherwise the first gap of an hour, otherwise whatever is left. */
export function freeTime(day: Slot[]): Slot {
  const clear = (start: number, end: number) => day.every((s) => end <= s.start_minute || start >= s.end_minute);
  for (const length of [120, 60, 30, 15]) {
    for (const start of [1080, ...Array.from({ length: 96 }, (_, i) => ((i * 15) + 480) % 1440)]) {
      if (start + length <= 1440 && clear(start, start + length)) return { start_minute: start, end_minute: start + length };
    }
  }
  return { start_minute: 1080, end_minute: 1200 };
}
