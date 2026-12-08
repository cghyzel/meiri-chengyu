import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { containsIdiom, deleteEntry, upsertEntry, type JournalEntry } from "../src/core/journal";
import { shareText } from "../src/core/share";
import { SITE_URL } from "../src/core/site";
import { displayedStreak, emptyStats, recordResult, winPercent } from "../src/core/stats";
import type { Game } from "../src/core/types";

const game = (date: string, status: Game["status"], n = 3, extra: Partial<Game> = {}): Game => ({
  puzzleNo: 5, date, answer: "一心一意", hardMode: false, hintsOpened: [], status,
  guesses: Array.from({ length: n }, (_, i) => ({
    word: `x${i}`, shared: [[], [], [], []],
    tiles: i === n - 1 && status === "won" ? ["exact", "exact", "exact", "exact"] : ["shared", "absent", "elsewhere", "exact"],
  })),
  ...extra,
});

describe("stats", () => {
  it("R-29: counts played, won, win % and distribution", () => {
    let s = recordResult(emptyStats(), game("2026-12-08", "won", 3));
    s = recordResult(s, game("2026-12-09", "lost", 6));
    expect([s.played, s.won, winPercent(s)]).toEqual([2, 1, 50]);
    expect(s.dist).toEqual([0, 0, 1, 0, 0, 0]);
  });

  it("R-29: a game is recorded only once per date, and only when finished", () => {
    let s = recordResult(emptyStats(), game("2026-12-08", "playing"));
    expect(s.played).toBe(0);
    s = recordResult(s, game("2026-12-08", "won"));
    s = recordResult(s, game("2026-12-08", "won"));
    expect(s.played).toBe(1);
  });

  it("R-30: consecutive wins build a streak; a loss or skipped day resets it", () => {
    let s = recordResult(emptyStats(), game("2026-12-08", "won"));
    s = recordResult(s, game("2026-12-09", "won"));
    expect([s.currentStreak, s.maxStreak]).toEqual([2, 2]);
    expect(displayedStreak(s, "2026-12-10")).toBe(2);
    expect(displayedStreak(s, "2026-12-11")).toBe(0);
    s = recordResult(s, game("2026-12-11", "won"));
    expect(s.currentStreak).toBe(1);
    s = recordResult(s, game("2026-12-12", "lost", 6));
    expect([s.currentStreak, s.maxStreak]).toEqual([0, 2]);
  });
});

describe("share", () => {
  it("R-32: number, score and grid, no characters", () => {
    const t = shareText(game("2026-12-08", "won", 2));
    expect(t).toBe("每日成语 #5 2/6\n🟦⬜🟨🟩\n🟩🟩🟩🟩\nhttps://cghyzel.github.io/meiri-chengyu/");
    expect(t).not.toMatch(/一|心|意/);
  });

  it("R-32: X/6 on a loss; R-21: hard-mode and hint markers", () => {
    const t = shareText(game("2026-12-08", "lost", 6, { hardMode: true, hintsOpened: ["meaning", "radical"] }));
    expect(t.split("\n")[0]).toBe("每日成语 #5 X/6 *H 💡💡");
  });

  it("R-65: the share text ends with the canonical URL, for daily and archive games", () => {
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(readFileSync("index.html", "utf8"))?.[1];
    expect(SITE_URL).toBe(canonical);
    const archive: Game = { ...game("2026-12-08", "lost", 6), mode: "archive", gaveUp: true };
    for (const g of [game("2026-12-08", "won", 2), archive]) {
      const lines = shareText(g).split("\n");
      expect(lines.at(-1)).toBe(SITE_URL);
      expect(lines.filter((l) => l.includes("http"))).toHaveLength(1);
    }
  });
});

describe("journal", () => {
  const e = (id: string, date: string, sentence = "他做事一心一意。"): JournalEntry =>
    ({ id, date, idiom: "一心一意", sentence, updatedAt: `${date}T00:00:00Z` });

  it("R-26: detects whether the sentence contains the idiom", () => {
    expect(containsIdiom("他做事一心一意。", "一心一意")).toBe(true);
    expect(containsIdiom("他做事很专心。", "一心一意")).toBe(false);
  });

  it("R-27: newest first, edit replaces, delete removes", () => {
    let j = upsertEntry([], e("a", "2026-12-08"));
    j = upsertEntry(j, e("b", "2026-12-09"));
    expect(j.map((x) => x.id)).toEqual(["b", "a"]);
    j = upsertEntry(j, e("a", "2026-12-08", "新句子一心一意"));
    expect(j).toHaveLength(2);
    expect(j.find((x) => x.id === "a")!.sentence).toBe("新句子一心一意");
    expect(deleteEntry(j, "b").map((x) => x.id)).toEqual(["a"]);
  });
});
