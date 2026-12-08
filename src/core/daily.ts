/** Daily puzzle selection (R-01 – R-04). */
export const LAUNCH_DATE = "2026-12-09";
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The calendar date in Beijing (UTC+8, no DST) as YYYY-MM-DD. */
export function beijingDate(now: Date): string {
  return new Date(now.getTime() + BEIJING_OFFSET_MS).toISOString().slice(0, 10);
}

function toUtcMs(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtcMs(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Puzzle #1 is the launch date; dates before launch also get #1. */
export function puzzleNumber(date: string): number {
  return Math.max(1, daysBetween(LAUNCH_DATE, date) + 1);
}

/** answers.json is pre-shuffled, so walking it in order never repeats within a cycle (R-03). */
export function answerIndex(puzzleNo: number, answerCount: number): number {
  return (puzzleNo - 1) % answerCount;
}
