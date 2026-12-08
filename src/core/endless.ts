import { MAX_GUESSES, newGame } from "./game";
import type { Game } from "./types";

/** R-69: endless stats, separate from the daily ones. */
export type EndlessStats = {
  played: number;
  won: number;
  dist: [number, number, number, number, number, number];
  currentRun: number;
  bestRun: number;
};

/** R-68: everything endless mode saves. */
export type EndlessState = { current: Game | null; stats: EndlessStats; seen: string[] };

export function emptyEndlessStats(): EndlessStats {
  return { played: 0, won: 0, dist: [0, 0, 0, 0, 0, 0], currentRun: 0, bestRun: 0 };
}

export function emptyEndless(): EndlessState {
  return { current: null, stats: emptyEndlessStats(), seen: [] };
}

/**
 * R-67: a random answer that is not today's daily answer and not already seen.
 * When everything has been seen, start over (still never today's answer).
 */
export function pickEndless(answers: readonly string[], todayAnswer: string, seen: ReadonlySet<string>, rand: () => number): string {
  let pool = answers.filter((w) => w !== todayAnswer && !seen.has(w));
  if (pool.length === 0) pool = answers.filter((w) => w !== todayAnswer);
  if (pool.length === 0) pool = answers.slice();
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

/** R-66: the next endless game; its number follows the games already finished. */
export function newEndlessGame(state: EndlessState, answer: string, date: string, hardMode: boolean): Game {
  return newGame(state.stats.played + 1, date, answer, hardMode, "endless");
}

/** R-69: records a finished endless game once; a win extends the run, a loss or give-up ends it. */
export function recordEndless(stats: EndlessStats, game: Game): EndlessStats {
  if (game.mode !== "endless" || game.status === "playing" || game.puzzleNo !== stats.played + 1) return stats;
  const next: EndlessStats = { ...stats, dist: [...stats.dist] as EndlessStats["dist"], played: stats.played + 1 };
  if (game.status === "won" && game.guesses.length <= MAX_GUESSES) {
    next.won += 1;
    next.dist[game.guesses.length - 1] += 1;
    next.currentRun = stats.currentRun + 1;
    next.bestRun = Math.max(stats.bestRun, next.currentRun);
  } else {
    next.currentRun = 0;
  }
  return next;
}

/** Saves a finished game into the state: stats updated, idiom marked as seen (R-67, R-69). */
export function finishEndless(state: EndlessState, game: Game): EndlessState {
  if (game.status === "playing") return { ...state, current: game };
  return {
    current: game,
    stats: recordEndless(state.stats, game),
    seen: state.seen.includes(game.answer) ? state.seen : [...state.seen, game.answer],
  };
}
