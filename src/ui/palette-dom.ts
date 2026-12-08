import type { PaletteId } from "../core/palette";

/** R-57: the colour-blind palette is a CSS override keyed on <html data-palette="cb">. */
export function setPalette(id: PaletteId) {
  if (id === "cb") document.documentElement.dataset.palette = "cb";
  else delete document.documentElement.dataset.palette;
}
