import type { TileState } from "../core/types";

/** R-17: every state has a colour (CSS) plus a symbol and a spoken label. */
export const TILE: Record<TileState, { symbol: string; zh: string; en: string }> = {
  exact: { symbol: "✓", zh: "位置正确", en: "right place" },
  elsewhere: { symbol: "↔", zh: "在别的位置", en: "in another place" },
  shared: { symbol: "◐", zh: "共享部件", en: "shares a component" },
  absent: { symbol: "", zh: "不在其中", en: "not in the idiom" },
};
