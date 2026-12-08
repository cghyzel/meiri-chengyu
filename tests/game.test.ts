import { describe, expect, it } from "vitest";
import { availableHints, newGame, openHint, radicalHint, setHardMode, submit, type SubmitResult } from "../src/core/game";
import type { Game } from "../src/core/types";
import { chars, dict } from "./fixtures";

const start = (hard = false) => newGame(1, "2026-12-08", "一心一意", hard);
function play(game: Game, ...guesses: string[]): Game {
  for (const g of guesses) {
    const r = submit(game, g, dict);
    if (!r.ok) throw new Error(`${g}: ${r.rejection.message}`);
    game = r.game;
  }
  return game;
}
const reject = (r: SubmitResult) => (r.ok ? null : r.rejection.reason);
const WRONG = ["意气风发", "心心相印", "三心二意", "一干二净", "情投意合", "大公无私"];

describe("guessing", () => {
  it("R-07: trims whitespace, requires exactly four Han characters", () => {
    expect(submit(start(), "  一心一意 \n", dict).ok).toBe(true);
    expect(reject(submit(start(), "一心一", dict))).toBe("length");
    expect(reject(submit(start(), "一心一意啊", dict))).toBe("length");
    expect(reject(submit(start(), "abcd", dict))).toBe("length");
  });

  it("R-08: rejects words not in the dictionary without using a guess", () => {
    const g = start();
    const r = submit(g, "心意一一", dict);
    expect(reject(r)).toBe("notIdiom");
    expect(r.ok ? null : r.rejection.message).toContain("不在词库中");
    expect(g.guesses).toHaveLength(0);
  });

  it("R-09: rejects a repeated guess", () => {
    expect(reject(submit(play(start(), "意气风发"), "意气风发", dict))).toBe("duplicate");
  });

  it("R-06: at most 6 guesses", () => {
    const g = play(start(), ...WRONG);
    expect(g.guesses).toHaveLength(6);
    expect(reject(submit(g, "一心一意", dict))).toBe("over");
  });

  it("R-22: all exact wins", () => {
    expect(play(start(), "意气风发", "一心一意").status).toBe("won");
  });

  it("R-23: six wrong guesses lose", () => {
    expect(play(start(), ...WRONG.slice(0, 5)).status).toBe("playing");
    expect(play(start(), ...WRONG).status).toBe("lost");
  });

  it("submit does not mutate the game", () => {
    const g = start();
    submit(g, "意气风发", dict);
    expect(g.guesses).toHaveLength(0);
  });
});

describe("hard mode", () => {
  it("R-34: must keep exact characters in place", () => {
    const g = play(start(true), "一干二净"); // 一 exact at position 1
    const r = submit(g, "意气风发", dict);
    expect(reject(r)).toBe("hardMode");
    expect(r.ok ? "" : r.rejection.message).toContain("1");
  });

  it("R-34: must include elsewhere characters", () => {
    const g = play(start(true), "意气风发"); // 意 elsewhere
    expect(reject(submit(g, "一干二净", dict))).toBe("hardMode");
    expect(submit(g, "一心一意", dict).ok).toBe(true);
  });

  it("R-35: can only change before the first guess", () => {
    expect(setHardMode(start(), true).hardMode).toBe(true);
    expect(setHardMode(play(start(), "意气风发"), true).hardMode).toBe(false);
  });
});

describe("hints", () => {
  it("R-19: meaning unlocks after the third guess", () => {
    expect(availableHints(play(start(), ...WRONG.slice(0, 2)))).toEqual([]);
    expect(availableHints(play(start(), ...WRONG.slice(0, 3)))).toEqual(["meaning"]);
  });

  it("R-20: radical unlocks after the fifth guess, for the left-most unsolved character", () => {
    const g = play(start(), "一干二净", "意气风发", "情投意合", "大公无私", "太平盛世"); // position 1 solved by 一干二净
    expect(availableHints(g)).toEqual(["meaning", "radical"]);
    expect(radicalHint(g, chars)).toEqual({ position: 1, radical: "心" });
  });

  it("R-21: opened hints are recorded once, locked hints cannot be opened", () => {
    let g = play(start(), ...WRONG.slice(0, 3));
    expect(openHint(g, "radical").hintsOpened).toEqual([]);
    g = openHint(openHint(g, "meaning"), "meaning");
    expect(g.hintsOpened).toEqual(["meaning"]);
  });
});
