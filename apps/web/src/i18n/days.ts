const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
/** By the calendar: a review that opens at midnight is tomorrow's, also at five to twelve. */
export const daysUntil = (day: Date, now: Date): number => Math.round((midnight(day) - midnight(now)) / 86_400_000);
