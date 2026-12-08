import { describe, expect, it } from "vitest";
import { score } from "../src/core/score";
import { chars } from "./fixtures";

const tiles = (guess: string, answer: string) => score(guess, answer, chars).tiles;

describe("score", () => {
  it("R-11: every tile gets exactly one state", () => {
    const t = tiles("意气风发", "一心一意");
    expect(t).toHaveLength(4);
    for (const s of t) expect(["exact", "elsewhere", "shared", "absent"]).toContain(s);
  });

  it("R-12: exact characters in the right place", () => {
    expect(tiles("一心一意", "一心一意")).toEqual(["exact", "exact", "exact", "exact"]);
  });

  it("R-13: elsewhere when the character is in another position", () => {
    expect(tiles("意气风发", "一心一意")[0]).toBe("elsewhere");
  });

  it("R-13: repeated characters count only as often as in the answer", () => {
    // the answer's only 心 is taken by the exact match at position 2
    expect(tiles("心心相印", "一心一意")).toEqual(["absent", "exact", "absent", "absent"]);
  });

  it("R-13: a character repeated in the answer can be marked for each occurrence", () => {
    // synthetic words: scoring does not need dictionary words
    expect(score("一一心意", "心一意一", {}).tiles).toEqual(["elsewhere", "exact", "elsewhere", "elsewhere"]);
  });

  it("R-14: shared when the same-position characters share a component (清/青 → 青)", () => {
    const r = score("清天白日", "青天白日", chars);
    expect(r.tiles).toEqual(["shared", "exact", "exact", "exact"]);
    expect(r.shared[0]).toContain("青");
  });

  it("R-14: a character counts as its own component (大 vs 太)", () => {
    const r = score("太平盛世", "大公无私", chars);
    expect(r.tiles[0]).toBe("shared");
    expect(r.shared[0]).toContain("大");
  });

  it("R-14: radical variants are normalised (情 shares 心 with 心)", () => {
    const r = score("情投意合", "心心相印", chars);
    expect(r.tiles[0]).toBe("shared");
    expect(r.shared[0]).toContain("心");
  });

  it("R-15: single strokes never make a tile shared", () => {
    // 一 vs 三: only strokes in common
    expect(tiles("三心二意", "一心一意")[0]).toBe("absent");
  });

  it("R-16: everything else is absent", () => {
    expect(tiles("意气风发", "一心一意").slice(1)).toEqual(["absent", "absent", "absent"]);
  });

  it("R-18: shared components are recorded only for shared tiles", () => {
    const r = score("清天白日", "青天白日", chars);
    expect(r.shared.slice(1)).toEqual([[], [], []]);
  });
});
