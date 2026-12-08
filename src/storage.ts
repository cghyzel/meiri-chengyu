import { emptyEndless, type EndlessState, type EndlessStats } from "./core/endless";
import type { JournalEntry } from "./core/journal";
import { emptyStats, type Stats } from "./core/stats";
import type { Game, Guess } from "./core/types";

/** Versioned keys (design: Storage). */
export const KEYS = {
  /** Before history (R-56): only today's game. Read once for migration, never written. */
  game: "chengyu:v1:game",
  /** R-52, R-56: every started game, by Beijing date. */
  games: "chengyu:v1:games",
  stats: "chengyu:v1:stats",
  journal: "chengyu:v1:journal",
  settings: "chengyu:v1:settings",
  /** R-68: the endless game, its stats and the idioms it has shown. */
  endless: "chengyu:v1:endless",
} as const;

/** R-59: colorBlind is optional so settings saved before it existed still load. */
export type Settings = { hardMode: boolean; colorBlind?: boolean };
export type KV = Pick<Storage, "getItem" | "setItem">;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const TILES = ["exact", "elsewhere", "shared", "absent"];

function isGuess(v: unknown): v is Guess {
  return (
    isObj(v) && isStr(v.word) &&
    Array.isArray(v.tiles) && v.tiles.length === 4 && v.tiles.every((t) => TILES.includes(t as string)) &&
    Array.isArray(v.shared) && v.shared.every((s) => Array.isArray(s) && s.every(isStr))
  );
}

export function isGame(v: unknown): v is Game {
  return (
    isObj(v) && isNum(v.puzzleNo) && isStr(v.date) && isStr(v.answer) && typeof v.hardMode === "boolean" &&
    Array.isArray(v.guesses) && v.guesses.every(isGuess) &&
    Array.isArray(v.hintsOpened) && v.hintsOpened.every((h) => h === "meaning" || h === "radical") &&
    (v.status === "playing" || v.status === "won" || v.status === "lost") &&
    (v.mode === undefined || v.mode === "daily" || v.mode === "archive" || v.mode === "endless") &&
    (v.gaveUp === undefined || typeof v.gaveUp === "boolean")
  );
}

export function isStats(v: unknown): v is Stats {
  return (
    isObj(v) && isNum(v.played) && isNum(v.won) && isNum(v.currentStreak) && isNum(v.maxStreak) &&
    Array.isArray(v.dist) && v.dist.length === 6 && v.dist.every(isNum) &&
    (v.lastWonDate === undefined || isStr(v.lastWonDate)) &&
    (v.lastPlayedDate === undefined || isStr(v.lastPlayedDate))
  );
}

function isEndlessStats(v: unknown): v is EndlessStats {
  return (
    isObj(v) && isNum(v.played) && isNum(v.won) && isNum(v.currentRun) && isNum(v.bestRun) &&
    Array.isArray(v.dist) && v.dist.length === 6 && v.dist.every(isNum)
  );
}

export function isEndlessState(v: unknown): v is EndlessState {
  return (
    isObj(v) && (v.current === null || (isGame(v.current) && v.current.mode === "endless")) &&
    isEndlessStats(v.stats) && Array.isArray(v.seen) && v.seen.every(isStr)
  );
}

function isEntry(v: unknown): v is JournalEntry {
  return isObj(v) && isStr(v.id) && isStr(v.date) && isStr(v.idiom) && isStr(v.sentence) && isStr(v.updatedAt);
}

function read<T>(kv: KV, key: string, guard: (v: unknown) => v is T): T | null {
  try {
    const raw = kv.getItem(key);
    if (raw === null) return null;
    const v: unknown = JSON.parse(raw);
    return guard(v) ? v : null;
  } catch {
    return null; // R-31: corrupt data → defaults
  }
}

export function createStore(kv: KV) {
  const write = (key: string, value: unknown) => {
    try {
      kv.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or disabled: keep playing in memory */
    }
  };
  /** All games by date; bad entries are dropped one by one, and a legacy single game is migrated in (R-56). */
  const loadGames = (): Record<string, Game> => {
    const map = read(kv, KEYS.games, isObj) ?? {};
    const games: Record<string, Game> = {};
    // R-68: endless games never live in the per-date map.
    for (const [date, g] of Object.entries(map)) if (isGame(g) && g.date === date && g.mode !== "endless") games[date] = g;
    const legacy = read(kv, KEYS.game, isGame);
    if (legacy && !games[legacy.date]) {
      games[legacy.date] = legacy;
      write(KEYS.games, games);
    }
    return games;
  };
  return {
    loadGames,
    loadGame: (date: string): Game | null => loadGames()[date] ?? null,
    saveGame: (g: Game) => {
      if (g.mode === "endless") throw new Error("endless games are saved with saveEndless"); // R-68
      write(KEYS.games, { ...loadGames(), [g.date]: g });
    },
    loadEndless: (): EndlessState => read(kv, KEYS.endless, isEndlessState) ?? emptyEndless(),
    saveEndless: (s: EndlessState) => write(KEYS.endless, s),
    loadStats: () => read(kv, KEYS.stats, isStats) ?? emptyStats(),
    saveStats: (s: Stats) => write(KEYS.stats, s),
    /** Entries are validated one by one so a single bad entry doesn't lose the others (R-31). */
    loadJournal: (): JournalEntry[] => {
      const list = read(kv, KEYS.journal, (v): v is unknown[] => Array.isArray(v));
      return (list ?? []).filter(isEntry);
    },
    saveJournal: (j: JournalEntry[]) => write(KEYS.journal, j),
    loadSettings: (): Required<Settings> => {
      const s = read(kv, KEYS.settings, (v): v is Settings =>
        isObj(v) && typeof v.hardMode === "boolean" && (v.colorBlind === undefined || typeof v.colorBlind === "boolean"));
      return { hardMode: s?.hardMode ?? false, colorBlind: s?.colorBlind ?? false };
    },
    saveSettings: (s: Settings) => write(KEYS.settings, s),
  };
}

export type Store = ReturnType<typeof createStore>;
