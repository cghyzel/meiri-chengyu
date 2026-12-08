import type { TileState } from "./types";

export type PaletteId = "default" | "cb";

export type Palette = {
  /** Tile backgrounds in the light theme. */
  light: Record<TileState, string>;
  /** Tile backgrounds in the dark theme. */
  dark: Record<TileState, string>;
  /** Text colour on each tile. */
  text: Record<TileState, string>;
  emoji: Record<TileState, string>;
};

const WHITE = "#ffffff";
const INK = "#231f1a";

/** Keep in step with the custom properties in src/style.css (checked by tests/palette.test.ts). */
export const PALETTES: Record<PaletteId, Palette> = {
  default: {
    light: { exact: "#2e7d32", elsewhere: "#b07800", shared: "#1f5fa8", absent: "#78716c" },
    dark: { exact: "#2e7d32", elsewhere: "#b07800", shared: "#1f5fa8", absent: "#57534e" },
    text: { exact: WHITE, elsewhere: WHITE, shared: WHITE, absent: WHITE },
    emoji: { exact: "🟩", elsewhere: "🟨", shared: "🟦", absent: "⬜" },
  },
  /** R-57: Okabe–Ito based, chosen by colour-vision simulation (see specs/02-design.md). */
  cb: {
    light: { exact: "#b34d00", elsewhere: "#56b4e9", shared: "#7a3e9d", absent: "#78716c" },
    dark: { exact: "#b34d00", elsewhere: "#56b4e9", shared: "#7a3e9d", absent: "#57534e" },
    text: { exact: WHITE, elsewhere: INK, shared: WHITE, absent: WHITE },
    emoji: { exact: "🟧", elsewhere: "🟦", shared: "🟪", absent: "⬜" },
  },
};
