import { addDays } from "./daily";
import type { Game } from "./types";

export type Stats = {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  dist: [number, number, number, number, number, number];
  lastWonDate?: string;
  lastPlayedDate?: string;
};

export function emptyStats(): Stats {
  return { played: 0, won: 0, currentStreak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0] };
}

/** R-29, R-30: records a finished game once per date. */
export function recordResult(stats: Stats, game: Game): Stats {
  // R-53, R-69: archive and endless games never touch the daily stats or streak.
  if (game.status === "playing" || game.mode === "archive" || game.mode === "endless" || stats.lastPlayedDate === game.date) return stats;
  const next: Stats = { ...stats, dist: [...stats.dist] as Stats["dist"], played: stats.played + 1, lastPlayedDate: game.date };
  if (game.status === "won") {
    next.won += 1;
    next.dist[game.guesses.length - 1] += 1;
    next.currentStreak = stats.lastWonDate === addDays(game.date, -1) ? stats.currentStreak + 1 : 1;
    next.maxStreak = Math.max(stats.maxStreak, next.currentStreak);
    next.lastWonDate = game.date;
  } else {
    next.currentStreak = 0;
  }
  return next;
}

/** R-30: a skipped day breaks the streak even before the next game is played. */
export function displayedStreak(stats: Stats, today: string): number {
  if (!stats.lastWonDate) return 0;
  return stats.lastWonDate === today || stats.lastWonDate === addDays(today, -1) ? stats.currentStreak : 0;
}

export function winPercent(stats: Stats): number {
  return stats.played === 0 ? 0 : Math.round((100 * stats.won) / stats.played);
}
