import { describe, expect, it } from "vitest";
import { seededShuffle, weightedShuffle } from "../src/core/random";
import { answers, chars, words } from "./fixtures";

describe("data", () => {
  it("R-03: answers are unique", () => {
    expect(new Set(answers.map((a) => a.word)).size).toBe(answers.length);
  });

  it("R-08: every answer is a valid guess", () => {
    const w = new Set(words);
    expect(answers.every((a) => w.has(a.word))).toBe(true);
  });

  it("R-24: every answer has pinyin, English meaning and an example containing it", () => {
    for (const a of answers) {
      expect(a.pinyin).toBeTruthy();
      expect(a.meaningEn).toBeTruthy();
      expect(a.example).toContain(a.word);
    }
  });

  it("R-14: every character of every word has component data", () => {
    for (const w of words) for (const c of w) expect(chars[c]).toBeDefined();
  });

  it("R-15: no single-stroke component is stored", () => {
    const strokes = ["一", "丨", "丿", "丶", "乙", "亅", "乚", "𠃌"];
    for (const info of Object.values(chars)) for (const s of strokes) expect(info.components).not.toContain(s);
  });
});

describe("weighted shuffle", () => {
  const items = Array.from({ length: 1000 }, (_, i) => i);

  it("R-03: weighted shuffle is a permutation (each item once)", () => {
    const out = weightedShuffle(items, (i) => i + 1, 7);
    expect([...out].sort((a, b) => a - b)).toEqual(items);
  });

  it("R-02: same seed gives the same order", () => {
    expect(weightedShuffle(items, (i) => i + 1, 7)).toEqual(weightedShuffle(items, (i) => i + 1, 7));
    expect(seededShuffle(items, 3)).toEqual(seededShuffle(items, 3));
  });

  it("R-39: heavier items tend to come earlier", () => {
    const out = weightedShuffle(items, (i) => (i < 100 ? 50 : 1), 11);
    const heavyInFirst100 = out.slice(0, 100).filter((i) => i < 100).length;
    expect(heavyInFirst100).toBeGreaterThan(50); // unweighted would be ~10
  });
});
