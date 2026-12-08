import { MAX_GUESSES } from "./game";
import type { Game, TileState } from "./types";

const EMOJI: Record<TileState, string> = { exact: "🟩", elsewhere: "🟨", shared: "🟦", absent: "⬜" };

/** R-32: puzzle number, score, hard-mode and hint markers, emoji grid; never any character. */
export function shareText(game: Game): string {
  const scoreText = game.status === "won" ? `${game.guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  const markers = [game.hardMode ? "*H" : "", "💡".repeat(game.hintsOpened.length)].filter(Boolean);
  const header = [`每日成语 #${game.puzzleNo}`, scoreText, ...markers].join(" ");
  const grid = game.guesses.map((g) => g.tiles.map((t) => EMOJI[t]).join("")).join("\n");
  return `${header}\n${grid}`;
}
