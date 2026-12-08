import { describe, expect, it } from "vitest";
import { newGame, submit } from "../src/core/game";
import { createStore, KEYS, type KV } from "../src/storage";
import { dict } from "./fixtures";

function memoryKV(init: Record<string, string> = {}): KV & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

describe("storage", () => {
  it("R-28: a saved game restores exactly", () => {
    const kv = memoryKV();
    const store = createStore(kv);
    const r = submit(newGame(1, "2026-12-08", "一心一意"), "意气风发", dict);
    if (!r.ok) throw new Error();
    store.saveGame(r.game);
    expect(createStore(kv).loadGame("2026-12-08")).toEqual(r.game);
  });

  it("R-31: corrupt or wrong-shaped data falls back to defaults", () => {
    const kv = memoryKV({ [KEYS.game]: "{not json", [KEYS.stats]: JSON.stringify({ played: "x" }) });
    const store = createStore(kv);
    expect(store.loadGame("2026-12-08")).toBeNull();
    expect(store.loadStats().played).toBe(0);
    expect(store.loadSettings()).toEqual({ hardMode: false, colorBlind: false });
  });

  it("R-59: the colour-blind setting persists; older settings load with it off", () => {
    const old = memoryKV({ [KEYS.settings]: JSON.stringify({ hardMode: true }) });
    expect(createStore(old).loadSettings()).toEqual({ hardMode: true, colorBlind: false });
    const kv = memoryKV({});
    createStore(kv).saveSettings({ hardMode: false, colorBlind: true });
    expect(createStore(kv).loadSettings()).toEqual({ hardMode: false, colorBlind: true });
    const bad = memoryKV({ [KEYS.settings]: JSON.stringify({ hardMode: true, colorBlind: "yes" }) });
    expect(createStore(bad).loadSettings()).toEqual({ hardMode: false, colorBlind: false });
  });

  it("R-31: readable journal entries survive alongside bad ones", () => {
    const good = { id: "a", date: "2026-12-08", idiom: "一心一意", sentence: "s", updatedAt: "t" };
    const kv = memoryKV({ [KEYS.journal]: JSON.stringify([good, { id: 3 }]), [KEYS.game]: "garbage" });
    expect(createStore(kv).loadJournal()).toEqual([good]);
  });

  it("R-52: games are stored per date, so an archive game and today's game coexist", () => {
    const kv = memoryKV();
    const store = createStore(kv);
    store.saveGame(newGame(1, "2026-12-09", "举世闻名"));
    store.saveGame(newGame(2, "2026-12-10", "大有作为"));
    expect(Object.keys(store.loadGames()).sort()).toEqual(["2026-12-09", "2026-12-10"]);
    expect(store.loadGame("2026-12-09")!.answer).toBe("举世闻名");
  });

  it("R-56: a bad entry in the games map doesn't lose the others", () => {
    const good = newGame(1, "2026-12-09", "举世闻名");
    const kv = memoryKV({ [KEYS.games]: JSON.stringify({ "2026-12-09": good, "2026-12-10": { nope: 1 }, "2026-12-11": { ...good } }) });
    // the 12-11 entry claims date 12-09, so it is also rejected
    expect(Object.keys(createStore(kv).loadGames())).toEqual(["2026-12-09"]);
  });

  it("R-56: a game saved in the old single-game format is migrated into the games map", () => {
    const legacy = { puzzleNo: 1, date: "2026-12-09", answer: "举世闻名", hardMode: false, guesses: [], hintsOpened: [], status: "won" };
    const kv = memoryKV({ [KEYS.game]: JSON.stringify(legacy) });
    const store = createStore(kv);
    expect(store.loadGame("2026-12-09")).toEqual(legacy);
    expect(JSON.parse(kv.data[KEYS.games])["2026-12-09"]).toEqual(legacy);
    // an existing newer entry for the same date wins over the legacy one
    store.saveGame({ ...newGame(1, "2026-12-09", "举世闻名"), status: "lost" });
    expect(createStore(kv).loadGame("2026-12-09")!.status).toBe("lost");
  });
});
