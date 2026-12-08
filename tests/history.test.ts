import { describe, expect, it } from "vitest";
import { giveUp, newGame, submit } from "../src/core/game";
import { archiveList, historyRows, modeFor } from "../src/core/history";
import { resultText, shareText } from "../src/core/share";
import { emptyStats, recordResult } from "../src/core/stats";
import type { Game } from "../src/core/types";
import { dict } from "./fixtures";

const play = (g: Game, ...words: string[]) =>
  words.reduce((acc, w) => {
    const r = submit(acc, w, dict);
    if (!r.ok) throw new Error(r.rejection.message);
    return r.game;
  }, g);

describe("archive", () => {
  it("R-50: lists #1 to today, newest first", () => {
    const list = archiveList("2026-12-12");
    expect(list.map((x) => x.puzzleNo)).toEqual([4, 3, 2, 1]);
    expect(list.at(-1)).toEqual({ puzzleNo: 1, date: "2026-12-09" });
    expect(list[0].date).toBe("2026-12-12");
  });

  it("R-52: a puzzle opened after its own date is an archive game", () => {
    expect(modeFor("2026-12-09", "2026-12-09")).toBe("daily");
    expect(modeFor("2026-12-09", "2026-12-12")).toBe("archive");
  });

  it("R-53: archive games don't change stats or streak", () => {
    const archived = play(newGame(1, "2026-12-09", "一心一意", false, "archive"), "一心一意");
    expect(recordResult(emptyStats(), archived)).toEqual(emptyStats());
    const daily = play(newGame(2, "2026-12-10", "一心一意"), "一心一意");
    expect(recordResult(emptyStats(), daily).won).toBe(1);
  });

  it("R-54: give up ends an archive game and marks it, but not a daily game", () => {
    const g = giveUp(play(newGame(1, "2026-12-09", "一心一意", false, "archive"), "意气风发"));
    expect([g.status, g.gaveUp]).toEqual(["lost", true]);
    expect(resultText(g)).toBe("放弃");
    expect(shareText(g).split("\n")[0]).toBe("每日成语 #1 放弃 (往期)");
    const daily = newGame(2, "2026-12-10", "一心一意");
    expect(giveUp(daily)).toBe(daily);
  });
});

describe("play history", () => {
  const journal = [{ id: "j1", date: "2026-12-09", idiom: "一心一意", sentence: "他一心一意。", updatedAt: "t" }];
  const games: Record<string, Game> = {
    "2026-12-09": play(newGame(1, "2026-12-09", "一心一意", false, "archive"), "意气风发", "一心一意"),
    "2026-12-10": play(newGame(2, "2026-12-10", "举世闻名"), "一心一意"),
    "2026-12-11": newGame(3, "2026-12-11", "大有作为"), // opened but never guessed
  };
  const rows = historyRows(games, journal);

  it("R-55: one row per started game, newest first", () => {
    expect(rows.map((r) => r.date)).toEqual(["2026-12-10", "2026-12-09"]);
  });

  it("R-51: unfinished games never show the idiom", () => {
    expect(rows[0].idiom).toBeUndefined();
    expect(rows[0].result).toBe("1/6…");
  });

  it("R-55: finished rows have idiom, result, grid, mode, hints and journal link", () => {
    const r = rows[1];
    expect(r).toMatchObject({ idiom: "一心一意", result: "2/6", mode: "archive", hints: [], journalEntryId: "j1" });
    expect(r.grid.split("\n")).toHaveLength(2);
    expect(r.grid.split("\n")[1]).toBe("🟩🟩🟩🟩");
  });

  it("R-55: old saves without a mode count as daily", () => {
    const { mode: _drop, ...old } = play(newGame(5, "2026-12-13", "一心一意"), "一心一意");
    expect(historyRows({ "2026-12-13": old as Game }, [])[0].mode).toBe("daily");
  });
});
