import { addDays, LAUNCH_DATE, puzzleNumber } from "./daily";
import type { JournalEntry } from "./journal";
import type { PaletteId } from "./palette";
import { emojiGrid, resultText } from "./share";
import type { Game, GameMode, Hint } from "./types";

export type ArchiveItem = { puzzleNo: number; date: string };

/** R-50: every puzzle from #1 to today, newest first. */
export function archiveList(today: string): ArchiveItem[] {
  const last = puzzleNumber(today);
  const out: ArchiveItem[] = [];
  for (let n = last; n >= 1; n--) out.push({ puzzleNo: n, date: addDays(LAUNCH_DATE, n - 1) });
  return out;
}

export type HistoryRow = {
  puzzleNo: number;
  date: string;
  mode: GameMode;
  status: Game["status"];
  gaveUp: boolean;
  result: string;
  grid: string;
  hints: Hint[];
  /** R-51: only once the game is finished. */
  idiom?: string;
  journalEntryId?: string;
};

export const isFinished = (g: Game) => g.status !== "playing";

/** R-55: one row per started game (at least one guess, or finished), newest date first. */
export function historyRows(
  games: Record<string, Game>,
  journal: readonly JournalEntry[],
  palette: PaletteId = "default",
): HistoryRow[] {
  return Object.values(games)
    .filter((g) => g.guesses.length > 0 || isFinished(g))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((g) => {
      const finished = isFinished(g);
      return {
        puzzleNo: g.puzzleNo,
        date: g.date,
        mode: g.mode ?? "daily",
        status: g.status,
        gaveUp: g.gaveUp === true,
        result: resultText(g),
        grid: emojiGrid(g, palette),
        hints: g.hintsOpened,
        idiom: finished ? g.answer : undefined,
        journalEntryId: finished ? journal.find((e) => e.date === g.date && e.idiom === g.answer)?.id : undefined,
      };
    });
}

/** R-52: a game created on its own Beijing date is daily; one opened later is archive. */
export function modeFor(date: string, today: string): GameMode {
  return date === today ? "daily" : "archive";
}
