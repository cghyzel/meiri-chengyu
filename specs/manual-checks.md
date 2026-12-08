# Manual checks

UI requirements verified by hand in the browser (not yet automated; the Playwright smoke test, T-23, will replace these).
Last run: 2026-12-08, production build (`vite preview`), Chromium.

| Req | Check | Result |
|---|---|---|
| R-10 | Enter keydown with `isComposing: true` is prevented and no guess is submitted | pass |
| R-17 | Tiles show colour + symbol (✓ ↔ ◐); aria-labels read e.g. "知，共享部件 · shares a component" | pass |
| R-25 | Result dialog offers a sentence box; sentence without the idiom shows the warning, with it saves silently | pass |
| R-33 | Share button copies the emoji grid and shows "已复制"; system share sheet on touch devices not yet tried on a phone | pass (desktop) |
| R-36 | Service worker active; app shell + words/chars/answers JSON in the cache | pass (install on phone still to try) |
| R-37 | Board, input and result dialog fit a 375 px wide viewport | pass |
| R-38 | Settings dialog lists sources and licences | pass |
