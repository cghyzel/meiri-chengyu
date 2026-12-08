import { MAX_GUESSES } from "./game";
import { PALETTES, type PaletteId } from "./palette";
import { SITE_URL } from "./site";
import type { Game, TileState } from "./types";

export const EMOJI: Record<TileState, string> = PALETTES.default.emoji;

/** R-32: puzzle number, score, archive/hard-mode/hint markers, emoji grid; never any character. R-65: then the link.
 * R-71: an endless game shows 无尽 #n instead of the daily number. */
export function shareText(game: Game, palette: PaletteId = "default"): string {
  const markers = [
    game.mode === "archive" ? "(往期)" : "",
    game.hardMode ? "*H" : "",
    "💡".repeat(game.hintsOpened.length),
  ].filter(Boolean);
  const title = game.mode === "endless" ? `每日成语 无尽 #${game.puzzleNo}` : `每日成语 #${game.puzzleNo}`;
  const header = [title, resultText(game), ...markers].join(" ");
  const rows = emojiGrid(game, palette);
  return [header, rows, SITE_URL].filter(Boolean).join("\n");
}

/** "4/6", "X/6", 放弃 for a given-up game, or "2/6…" while playing (R-54, R-55). */
export function resultText(game: Game): string {
  if (game.gaveUp) return "放弃";
  if (game.status === "won") return `${game.guesses.length}/${MAX_GUESSES}`;
  if (game.status === "lost") return `X/${MAX_GUESSES}`;
  return `${game.guesses.length}/${MAX_GUESSES}…`;
}

/** R-58: emoji follow the active palette. */
export function emojiGrid(game: Game, palette: PaletteId = "default"): string {
  const emoji = PALETTES[palette].emoji;
  return game.guesses.map((g) => g.tiles.map((t) => emoji[t]).join("")).join("\n");
}
