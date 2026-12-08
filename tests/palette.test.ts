import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { historyRows } from "../src/core/history";
import { PALETTES } from "../src/core/palette";
import { shareText } from "../src/core/share";
import type { Game, TileState } from "../src/core/types";

// Machado, Oliveira & Fernandes (2009), severity 1.0, applied in linear RGB.
const CVD: Record<string, number[][]> = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
function lab([r, g, b]: number[]): number[] {
  [r, g, b] = [r, g, b].map((v) => Math.min(1, Math.max(0, v)));
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const simulate = (hex: string, m: number[][]) => {
  const c = rgb(hex);
  return lab(m.map((row) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]));
};
function minDeltaE(colours: Record<TileState, string>, m: number[][]): number {
  const pts = Object.values(colours).map((c) => simulate(c, m));
  let min = Infinity;
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) min = Math.min(min, Math.hypot(...pts[i].map((v, k) => v - pts[j][k])));
  return min;
}
const luminance = (hex: string) => { const [r, g, b] = rgb(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const cb = PALETTES.cb;

describe("R-57: colour-blind palette", () => {
  for (const theme of ["light", "dark"] as const)
    for (const [kind, m] of Object.entries(CVD))
      it(`R-57: states stay distinct under ${kind} (${theme})`, () => {
        expect(minDeltaE(cb[theme], m)).toBeGreaterThanOrEqual(18);
      });

  it("R-57: is more distinguishable than the default palette for every type", () => {
    for (const m of Object.values(CVD))
      expect(minDeltaE(cb.light, m)).toBeGreaterThan(minDeltaE(PALETTES.default.light, m));
  });

  it("R-57: tile text has at least 4.5:1 contrast", () => {
    for (const theme of ["light", "dark"] as const)
      for (const s of Object.keys(cb.text) as TileState[])
        expect(contrast(cb[theme][s], cb.text[s])).toBeGreaterThanOrEqual(4.5);
  });

  it("R-57: style.css uses the same colours as palette.ts", () => {
    const css = readFileSync("src/style.css", "utf8").toLowerCase();
    const block = css.match(/:root\[data-palette="cb"\]\s*\{([^}]*)\}/)?.[1] ?? "";
    for (const s of ["exact", "elsewhere", "shared"] as const) expect(block).toContain(`--${s}: ${cb.light[s]}`);
    expect(block).toContain(`--on-elsewhere: ${cb.text.elsewhere}`);
    const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "";
    for (const s of Object.keys(PALETTES.default.light) as TileState[])
      expect(root).toContain(`--${s}: ${PALETTES.default.light[s]}`);
  });
});

describe("R-58: emoji follow the palette", () => {
  const game: Game = {
    puzzleNo: 3, date: "2026-12-11", answer: "一心一意", hardMode: false, hintsOpened: [], status: "won", mode: "daily",
    guesses: [
      { word: "三心二意", tiles: ["absent", "exact", "shared", "elsewhere"], shared: [[], [], ["一"], []] },
      { word: "一心一意", tiles: ["exact", "exact", "exact", "exact"], shared: [[], [], [], []] },
    ],
  };

  it("R-58: share text uses 🟧🟦🟪⬜ in colour-blind mode", () => {
    expect(shareText(game, "cb").split("\n").slice(1, 3)).toEqual(["⬜🟧🟪🟦", "🟧🟧🟧🟧"]);
    expect(shareText(game).split("\n").slice(1, 3)).toEqual(["⬜🟩🟦🟨", "🟩🟩🟩🟩"]);
  });

  it("R-58: history grids use the same emoji", () => {
    expect(historyRows({ [game.date]: game }, [], "cb")[0].grid).toBe("⬜🟧🟪🟦\n🟧🟧🟧🟧");
  });

  it("R-58: each palette has four different emoji", () => {
    for (const p of Object.values(PALETTES)) expect(new Set(Object.values(p.emoji)).size).toBe(4);
  });
});
