import { describe, expect, it } from "vitest";
import { addDays, answerIndex, beijingDate, LAUNCH_DATE, puzzleNumber } from "../src/core/daily";

describe("daily", () => {
  it("R-01: uses the Beijing date (UTC+8)", () => {
    expect(beijingDate(new Date("2026-12-08T15:59:59Z"))).toBe("2026-12-08");
    expect(beijingDate(new Date("2026-12-08T16:00:00Z"))).toBe("2026-12-09");
  });

  it("R-02: the same date gives the same answer index", () => {
    expect(answerIndex(puzzleNumber("2027-03-01"), 4051)).toBe(answerIndex(puzzleNumber("2027-03-01"), 4051));
  });

  it("R-03: answers do not repeat within one cycle", () => {
    const n = 50;
    const seen = new Set<number>();
    for (let p = 1; p <= n; p++) seen.add(answerIndex(p, n));
    expect(seen.size).toBe(n);
    expect(answerIndex(n + 1, n)).toBe(0);
  });

  it("R-04: puzzle #1 is the launch date, counting up from there", () => {
    expect(puzzleNumber(LAUNCH_DATE)).toBe(1);
    expect(puzzleNumber(addDays(LAUNCH_DATE, 1))).toBe(2);
    expect(puzzleNumber("2027-12-09")).toBe(366);
    expect(puzzleNumber("2026-01-01")).toBe(1);
  });

  it("R-05: the puzzle number changes when the Beijing date rolls over", () => {
    const before = puzzleNumber(beijingDate(new Date("2026-12-09T15:59:00Z")));
    const after = puzzleNumber(beijingDate(new Date("2026-12-09T16:01:00Z")));
    expect(after).toBe(before + 1);
  });
});
