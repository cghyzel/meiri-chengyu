import { describe, expect, it } from "vitest";
import { emptyEndless, emptyEndlessStats, finishEndless, newEndlessGame, pickEndless, recordEndless } from "../src/core/endless";
import { canGiveUp, giveUp, newGame, submit } from "../src/core/game";
import { mulberry32 } from "../src/core/random";
import { shareText } from "../src/core/share";
import { emptyStats, recordResult } from "../src/core/stats";
import { SITE_URL } from "../src/core/site";
import type { Game } from "../src/core/types";
import { createStore, KEYS, type KV } from "../src/storage";
import { answers, dict } from "./fixtures";

function memoryKV(init: Record<string, string> = {}): KV & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

const words = answers.map((a) => a.word);
const today = "2026-12-08";

/** Plays `game` to the end with the given guesses (each must be a valid idiom). */
function play(game: Game, ...guesses: string[]): Game {
  for (const g of guesses) {
    const r = submit(game, g, dict);
    if (!r.ok) throw new Error(r.rejection.message);
    game = r.game;
  }
  return game;
}

const wrong = ["意气风发", "一心一意", "三心二意", "一言为定", "自言自语", "千言万语"].filter((w) => dict.words.has(w));

function win(state = emptyEndless(), answer = words[10]): Game {
  return play(newEndlessGame(state, answer, today, false), answer);
}
function lose(state = emptyEndless(), answer = words[10]): Game {
  return play(newEndlessGame(state, answer, today, false), ...wrong.filter((w) => w !== answer).slice(0, 6));
}

describe("endless mode", () => {
  it("R-67: never picks today's daily answer or an idiom already seen", () => {
    const rand = mulberry32(7);
    const seen = new Set(words.slice(0, 4000));
    for (let i = 0; i < 300; i++) {
      const w = pickEndless(words, words[4001], seen, rand);
      expect(seen.has(w)).toBe(false);
      expect(w).not.toBe(words[4001]);
    }
  });

  it("R-67: once every idiom is seen it starts over, still skipping today's answer", () => {
    const rand = mulberry32(1);
    const all = new Set(words);
    for (let i = 0; i < 200; i++) expect(pickEndless(words, words[0], all, rand)).not.toBe(words[0]);
    expect(pickEndless(["一心一意", "三心二意"], "一心一意", new Set(["三心二意"]), () => 0.99)).toBe("三心二意");
  });

  it("R-67: picks are spread over the whole pool", () => {
    const rand = mulberry32(3);
    const got = new Set(Array.from({ length: 500 }, () => pickEndless(words, "", new Set(), rand)));
    expect(got.size).toBeGreaterThan(450);
  });

  it("R-69: endless games never change the daily stats or streak", () => {
    expect(recordResult(emptyStats(), win())).toEqual(emptyStats());
    expect(recordResult(emptyStats(), lose())).toEqual(emptyStats());
  });

  it("R-69: endless stats count wins, distribution and runs; a loss or give-up ends the run", () => {
    let state = emptyEndless();
    for (let i = 0; i < 3; i++) state = finishEndless(state, win(state, words[20 + i]));
    expect(state.stats).toMatchObject({ played: 3, won: 3, currentRun: 3, bestRun: 3 });
    expect(state.stats.dist[0]).toBe(3);
    state = finishEndless(state, lose(state, words[30]));
    expect(state.stats).toMatchObject({ played: 4, won: 3, currentRun: 0, bestRun: 3 });
    state = finishEndless(state, win(state, words[31]));
    state = finishEndless(state, giveUp(newEndlessGame(state, words[32], today, false)));
    expect(state.stats).toMatchObject({ played: 6, won: 4, currentRun: 0, bestRun: 3 });
    expect(state.seen).toEqual([...words.slice(20, 23), words[30], words[31], words[32]]);
  });

  it("R-69: a finished endless game is counted only once", () => {
    const g = win();
    const once = recordEndless(emptyEndlessStats(), g);
    expect(recordEndless(once, g)).toEqual(once);
    expect(finishEndless(finishEndless(emptyEndless(), g), g).stats).toEqual(once);
  });

  it("R-68: an unfinished endless game is kept as current and not counted", () => {
    const g = newEndlessGame(emptyEndless(), words[5], today, true);
    expect(g).toMatchObject({ mode: "endless", puzzleNo: 1, hardMode: true, status: "playing" });
    const s = finishEndless(emptyEndless(), g);
    expect(s.current).toEqual(g);
    expect(s.stats).toEqual(emptyEndlessStats());
    expect(s.seen).toEqual([]);
  });

  it("R-70: an unfinished endless game can be given up; today's daily cannot", () => {
    const g = newEndlessGame(emptyEndless(), words[5], today, false);
    expect(canGiveUp(g)).toBe(true);
    expect(giveUp(g)).toMatchObject({ status: "lost", gaveUp: true });
    expect(canGiveUp(newGame(1, today, words[5]))).toBe(false);
    expect(canGiveUp(win())).toBe(false);
  });

  it("R-71: share text says 无尽 #n, no daily number and no idiom, and ends with the URL", () => {
    const state = { ...emptyEndless(), stats: { ...emptyEndlessStats(), played: 11 } };
    const g = play(newEndlessGame(state, words[10], today, false), words[10]);
    const text = shareText(g);
    const lines = text.split("\n");
    expect(lines[0]).toBe("每日成语 无尽 #12 1/6");
    expect(lines.at(-1)).toBe(SITE_URL);
    expect(text).not.toContain(words[10]);
    expect(shareText(giveUp(newEndlessGame(state, words[10], today, false))).split("\n")[0]).toBe("每日成语 无尽 #12 放弃");
  });

  it("R-68: endless state is stored apart from the per-date games and survives a reload", () => {
    const kv = memoryKV();
    const store = createStore(kv);
    const daily = play(newGame(1, today, words[0]), words[0]);
    store.saveGame(daily);
    const state = finishEndless(emptyEndless(), win(emptyEndless(), words[3]));
    store.saveEndless(state);
    const again = createStore(kv);
    expect(again.loadEndless()).toEqual(state);
    expect(again.loadGame(today)).toEqual(daily); // same date, but the daily game is untouched
    expect(() => store.saveGame(state.current!)).toThrow();
  });

  it("R-31, R-68: bad endless data falls back to an empty record", () => {
    for (const raw of ["{nope", JSON.stringify({ current: null, stats: { played: "x" }, seen: [] }),
      JSON.stringify({ current: newGame(1, today, words[0]), stats: emptyEndlessStats(), seen: [] })]) {
      expect(createStore(memoryKV({ [KEYS.endless]: raw })).loadEndless()).toEqual(emptyEndless());
    }
  });
});
