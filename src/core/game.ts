import { isSolved, score } from "./score";
import type { Chars, Dictionary, Game, GameMode, Hint, Rejection } from "./types";
import { normaliseInput, validateGuess } from "./validate";

export const MAX_GUESSES = 6;

export function newGame(puzzleNo: number, date: string, answer: string, hardMode = false, mode: GameMode = "daily"): Game {
  return { puzzleNo, date, answer, hardMode, guesses: [], hintsOpened: [], status: "playing", mode };
}

export function isArchive(game: Game): boolean {
  return game.mode === "archive";
}

export function isEndless(game: Game): boolean {
  return game.mode === "endless";
}

/** R-54, R-70: an unfinished archive or endless game can be given up; today's daily cannot. */
export function canGiveUp(game: Game): boolean {
  return (isArchive(game) || isEndless(game)) && game.status === "playing";
}

/** R-54, R-70: ends the game and reveals the idiom. */
export function giveUp(game: Game): Game {
  if (!canGiveUp(game)) return game;
  return { ...game, status: "lost", gaveUp: true };
}

export type SubmitResult = { ok: true; game: Game } | { ok: false; rejection: Rejection };

/** Pure: never mutates `game` (R-06 – R-09, R-22, R-23, R-34). */
export function submit(game: Game, input: string, dict: Dictionary): SubmitResult {
  if (game.status !== "playing")
    return { ok: false, rejection: { reason: "over", message: "这道题已经结束 · This puzzle is over" } };
  const word = normaliseInput(input);
  const rejection = validateGuess(word, game.guesses, dict, game.hardMode);
  if (rejection) return { ok: false, rejection };

  const guess = score(word, game.answer, dict.chars);
  const guesses = [...game.guesses, guess];
  const status = isSolved(guess) ? "won" : guesses.length >= MAX_GUESSES ? "lost" : "playing";
  return { ok: true, game: { ...game, guesses, status } };
}

/** R-35: hard mode can only change before the first guess. */
export function setHardMode(game: Game, on: boolean): Game {
  if (game.guesses.length > 0) return game;
  return { ...game, hardMode: on };
}

/** R-19, R-20: hints unlocked by the number of scored guesses while unsolved. */
export function availableHints(game: Game): Hint[] {
  if (game.status !== "playing") return [];
  const n = game.guesses.length;
  const out: Hint[] = [];
  if (n >= 3) out.push("meaning");
  if (n >= 5) out.push("radical");
  return out;
}

/** R-21: records a hint as opened. Only unlocked hints can be opened. */
export function openHint(game: Game, hint: Hint): Game {
  if (game.hintsOpened.includes(hint) || !availableHints(game).includes(hint)) return game;
  return { ...game, hintsOpened: [...game.hintsOpened, hint] };
}

/** R-20: radical of the left-most answer character not yet exact in any guess. */
export function radicalHint(game: Game, chars: Chars): { position: number; radical: string } | null {
  const answer = [...game.answer];
  for (let i = 0; i < answer.length; i++) {
    const solved = game.guesses.some((g) => g.tiles[i] === "exact");
    if (!solved) return { position: i, radical: chars[answer[i]]?.radical ?? answer[i] };
  }
  return null;
}
