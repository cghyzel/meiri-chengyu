import { describe, expect, it } from "vitest";
import { newGame, submit } from "../src/core/game";
import { knownParts, startingHints } from "../src/core/parts";
import { shareText } from "../src/core/share";
import type { Chars, Game } from "../src/core/types";
import { answers, chars, dict } from "./fixtures";

function play(game: Game, ...guesses: string[]): Game {
  for (const g of guesses) {
    const r = submit(game, g, dict);
    if (!r.ok) throw new Error(r.rejection.message);
    game = r.game;
  }
  return game;
}

describe("known components panel", () => {
  it("R-75: two components from different characters, never a whole character, same every time", () => {
    let two = 0;
    for (const { word } of answers) {
      const hints = startingHints(word, chars);
      expect(startingHints(word, chars)).toEqual(hints);
      expect(hints.length).toBeLessThanOrEqual(2);
      for (const h of hints) {
        const ch = [...word][h.position];
        expect(h.part).not.toBe(ch);
        expect(chars[ch].components).toContain(h.part);
      }
      const withParts = [...word].filter((ch) => chars[ch].components.some((c) => c !== ch)).length;
      if (withParts >= 2) expect(new Set(hints.map((h) => h.position)).size).toBe(2);
      if (hints.length === 2) two++;
    }
    expect(two / answers.length).toBeGreaterThan(0.99);
  });

  it("R-75: falls back to fewer hints, or one character, when components are scarce", () => {
    const c: Chars = { 一: { radical: "一", components: [] }, 心: { radical: "心", components: ["心"] },
      清: { radical: "水", components: ["清", "水", "青"] } };
    expect(startingHints("一心一心", c)).toEqual([]);
    const h = startingHints("一清一心", c);
    expect(h.map((x) => x.position)).toEqual([1, 1]);
    expect(new Set(h.map((x) => x.part))).toEqual(new Set(["水", "青"]));
  });

  it("R-73: a new game shows only the starting hints", () => {
    const k = knownParts(newGame(1, "2026-12-09", "举世闻名"), chars);
    const start = k.positions.flatMap((p, i) => p.parts.map((x) => ({ position: i, part: x.part, start: x.start })));
    expect(start).toEqual(startingHints("举世闻名", chars).map((h) => ({ ...h, start: true })));
    expect(k.elsewhere).toEqual([]);
    expect(k.positions.every((p) => p.solved === undefined)).toBe(true);
  });

  it("R-73, R-74, R-18: shared components, exact characters and elsewhere characters are collected", () => {
    // answer 一片冰心; 一门心思 → 一 exact, 门 absent, 心 elsewhere, 思 shares 心 with 心
    const g = play(newGame(1, "2026-12-09", "一片冰心"), "一门心思");
    const k = knownParts(g, chars);
    expect(k.positions[0].solved).toBe("一");
    expect(k.positions[3].parts.filter((p) => !p.start).map((p) => p.part)).toEqual(g.guesses[0].shared[3]);
    expect(k.elsewhere).toEqual(["心"]);
  });

  it("R-74: a character found elsewhere leaves the list once it is placed", () => {
    const g = play(newGame(1, "2026-12-09", "一片冰心"), "一门心思", "一片冰心");
    expect(knownParts(g, chars).elsewhere).toEqual([]);
    expect(knownParts(g, chars).positions.map((p) => p.solved).join("")).toBe("一片冰心");
  });

  it("R-73: components are listed once even when several guesses share them", () => {
    const c: Chars = { ...chars };
    const g = play(newGame(1, "2026-12-09", "一片冰心"), "一门心思", "一言为定");
    for (const p of knownParts(g, c).positions) expect(new Set(p.parts.map((x) => x.part)).size).toBe(p.parts.length);
  });

  it("R-76: starting hints add no 💡 to the share text", () => {
    const g = play(newGame(1, "2026-12-09", "一片冰心"), "一片冰心");
    expect(shareText(g)).not.toContain("💡");
    expect(g.hintsOpened).toEqual([]);
  });
});

describe("component display", () => {
  it("R-73: rare full forms are shown in the form learners know", async () => {
    const { displayPart } = await import("../src/core/parts");
    expect(displayPart("艸")).toBe("艹");
    expect(displayPart("攴")).toBe("攵");
    expect(displayPart("水")).toBe("水");
  });
});

describe("ruled-out components", () => {
  it("R-77: every ruled-out component is truly absent from the answer character, over many random games", async () => {
    const { mulberry32 } = await import("../src/core/random");
    const rand = mulberry32(42);
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
    const pool = answers.map((a) => a.word);
    let listed = 0;
    for (let n = 0; n < 300; n++) {
      let g = newGame(1, "2026-12-09", pick(pool));
      for (let k = 0; k < 5 && g.status === "playing"; k++) g = play(g, pick(pool.filter((w) => !g.guesses.some((x) => x.word === w))));
      const k = knownParts(g, chars);
      k.positions.forEach((p, i) => {
        const real = chars[[...g.answer][i]].components;
        for (const c of p.excluded) expect(real, `${g.answer}[${i}] ${c}`).not.toContain(c);
        for (const x of p.parts) expect(p.excluded).not.toContain(x.part);
        listed += p.excluded.length;
      });
    }
    expect(listed).toBeGreaterThan(1000);
  });

  it("R-77: absent and shared tiles rule components out; elsewhere and exact tiles do not; solved rows show none", () => {
    // answer 一片冰心, guess 一门心思: 一 exact, 门 absent, 心 elsewhere, 思 shared (心)
    const g = play(newGame(1, "2026-12-09", "一片冰心"), "一门心思");
    const k = knownParts(g, chars);
    expect(k.positions[0].excluded).toEqual([]);
    const men = chars["门"].components;
    expect(k.positions[1].excluded).toEqual(men.length > 1 ? men.filter((c) => c !== "门") : men);
    expect(k.positions[2].excluded).toEqual([]);
    const si = chars["思"].components.filter((c) => c !== "思" && !g.guesses[0].shared[3].includes(c));
    expect(k.positions[3].excluded).toEqual(si);
    expect(k.positions[3].excluded).not.toContain("思");
  });
});
