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
    expect(createStore(kv).loadGame()).toEqual(r.game);
  });

  it("R-31: corrupt or wrong-shaped data falls back to defaults", () => {
    const kv = memoryKV({ [KEYS.game]: "{not json", [KEYS.stats]: JSON.stringify({ played: "x" }) });
    const store = createStore(kv);
    expect(store.loadGame()).toBeNull();
    expect(store.loadStats().played).toBe(0);
    expect(store.loadSettings()).toEqual({ hardMode: false });
  });

  it("R-31: readable journal entries survive alongside bad ones", () => {
    const good = { id: "a", date: "2026-12-08", idiom: "一心一意", sentence: "s", updatedAt: "t" };
    const kv = memoryKV({ [KEYS.journal]: JSON.stringify([good, { id: 3 }]), [KEYS.game]: "garbage" });
    expect(createStore(kv).loadJournal()).toEqual([good]);
  });
});
