import { describe, expect, it } from "vitest";
import { score } from "../src/core/score";
import { TUTORIAL } from "../src/ui/tutorial";
import { answers, chars, words } from "./fixtures";

describe("R-61, R-62: feedback tutorial", () => {
  it("R-62: the example guess is scored by the real rules", () => {
    const r = score(TUTORIAL.guess.word, TUTORIAL.answer, chars);
    expect(r.tiles).toEqual(TUTORIAL.guess.tiles);
    expect(r.shared[3]).toContain("心");
  });

  it("R-62: the example answer and guess are real idioms, and neither is ever a daily answer", () => {
    expect(words).toContain(TUTORIAL.answer);
    expect(words).toContain(TUTORIAL.guess.word);
    expect(answers.map((a) => a.word)).not.toContain(TUTORIAL.answer);
    expect(answers.map((a) => a.word)).not.toContain(TUTORIAL.guess.word);
  });

  it("R-61: there is one step for each tile state, each highlighting one tile of that state", () => {
    const single = TUTORIAL.steps.filter((s) => s.focus.length === 1);
    const states = single.map((s) => TUTORIAL.guess.tiles![s.focus[0]]);
    expect(new Set(states)).toEqual(new Set(["exact", "elsewhere", "shared", "absent"]));
    for (const s of TUTORIAL.steps) expect(s.zh && s.en).toBeTruthy();
  });

  it("R-61: the tutorial ends on the solved answer", () => {
    const last = TUTORIAL.steps.at(-1)!;
    const row = last.rows.at(-1)!;
    expect(row.word).toBe(TUTORIAL.answer);
    expect(row.tiles).toEqual(["exact", "exact", "exact", "exact"]);
  });
});
