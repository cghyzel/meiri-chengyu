import type { Dictionary, Guess, Rejection } from "./types";

const HAN4 = /^\p{Script=Han}{4}$/u;

/** R-07: surrounding whitespace is ignored. */
export function normaliseInput(input: string): string {
  return input.trim();
}

/** Returns a rejection, or null if the guess is acceptable (R-07, R-08, R-09, R-34). */
export function validateGuess(
  word: string,
  previous: readonly Guess[],
  dict: Dictionary,
  hardMode: boolean,
): Rejection | null {
  if (!HAN4.test(word)) return { reason: "length", message: "请输入四个汉字 · Enter 4 characters" };
  if (!dict.words.has(word)) return { reason: "notIdiom", message: "不在词库中 · Not in the idiom list" };
  if (previous.some((g) => g.word === word))
    return { reason: "duplicate", message: "已经猜过了 · Already guessed" };
  if (hardMode) {
    const broken = hardModeViolation(word, previous);
    if (broken) return { reason: "hardMode", message: broken };
  }
  return null;
}

function hardModeViolation(word: string, previous: readonly Guess[]): string | null {
  const chars = [...word];
  for (const g of previous) {
    const gc = [...g.word];
    for (let i = 0; i < 4; i++) {
      if (g.tiles[i] === "exact" && chars[i] !== gc[i])
        return `困难模式：第${i + 1}个字必须是「${gc[i]}」 · Hard mode: position ${i + 1} must be ${gc[i]}`;
    }
    for (let i = 0; i < 4; i++) {
      if (g.tiles[i] === "elsewhere" && !chars.includes(gc[i]))
        return `困难模式：必须包含「${gc[i]}」 · Hard mode: must include ${gc[i]}`;
    }
  }
  return null;
}
