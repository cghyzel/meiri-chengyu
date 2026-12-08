import type { TileState } from "../core/types";

/** R-17: every state has a colour (CSS) and a spoken label; tiles carry no symbols. */
export const TILE: Record<TileState, { zh: string; en: string }> = {
  exact: { zh: "位置正确", en: "right place" },
  elsewhere: { zh: "在别的位置", en: "in another place" },
  shared: { zh: "共享部件", en: "shares a component" },
  absent: { zh: "不在其中", en: "not in the idiom" },
};
