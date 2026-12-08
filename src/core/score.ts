import type { Chars, Guess, TileState } from "./types";

function componentsOf(ch: string, chars: Chars): string[] {
  return chars[ch]?.components ?? [];
}

/** Scores a guess against the answer (R-11 – R-16), recording shared components (R-18). */
export function score(guess: string, answer: string, chars: Chars): Guess {
  const g = [...guess];
  const a = [...answer];
  const tiles: TileState[] = g.map(() => "absent");
  const shared: string[][] = g.map(() => []);
  const remaining = new Map<string, number>();

  g.forEach((ch, i) => {
    if (ch === a[i]) tiles[i] = "exact";
    else remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1);
  });

  g.forEach((ch, i) => {
    if (tiles[i] === "exact") return;
    const left = remaining.get(ch) ?? 0;
    if (left > 0) {
      tiles[i] = "elsewhere";
      remaining.set(ch, left - 1);
      return;
    }
    const answerParts = componentsOf(a[i], chars);
    const common = componentsOf(ch, chars).filter((c) => answerParts.includes(c));
    if (common.length > 0) {
      tiles[i] = "shared";
      shared[i] = common;
    }
  });

  return { word: guess, tiles, shared };
}

export function isSolved(guess: Guess): boolean {
  return guess.tiles.every((t) => t === "exact");
}
