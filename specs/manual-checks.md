# Manual checks

UI requirements verified by hand in the browser (not yet automated; the Playwright smoke test, T-23, will replace these).
Last run: 2026-12-08, production build (`vite preview`), Chromium.

| Req | Check | Result |
|---|---|---|
| R-10 | Enter keydown with `isComposing: true` is prevented and no guess is submitted | pass |
| R-17 | Tiles show colour only, no symbols; aria-labels read e.g. "知，共享部件 · shares a component" | pass (rechecked after removing symbols) |
| R-25 | Result dialog offers a sentence box; sentence without the idiom shows the warning, with it saves silently | pass |
| R-33 | Share button copies the emoji grid and shows "已复制"; system share sheet on touch devices not yet tried on a phone | pass (desktop) |
| R-33 | (2026-12-08 fix) Clipboard denied in the browser pane: the share text appears selected in a box inside the dialog; the backup copy then succeeds and "已复制 ✓ Copied" shows next to the button; with every copy route forced to fail, the text box appears, focused and selected | pass |
| R-36 | Service worker active; app shell + words/chars/answers JSON in the cache | pass (install on phone still to try) |
| R-37 | Board, input and result dialog fit a 375 px wide viewport | pass |
| R-38 | About page (linked from Settings and the game page) lists sources and licenses | pass |

### History (2026-12-08, dev server with `?today=2026-12-12`, 375 px viewport)

| Req | Check | Result |
|---|---|---|
| R-50, R-51 | Archive tab lists #4 (today) … #1; unplayed #2/#3 show only number and date | pass |
| R-52 | Opening #2 shows the 往期 bar; progress survives a reload; "回到今天" returns to #4 | pass |
| R-53 | After finishing archive #2, stats are unchanged | pass |
| R-54 | Give-up button only on archive games; reveals 大有作为, result dialog says "已揭晓" and "不计入统计" | pass |
| R-48 | Result dialog shows 出处 《孟子·公孙丑下》 with the quotation | pass |
| R-55 | My-history tab: 3 rows with idiom/？？？？, result chip, daily/archive badge, grid; ✎ link opens the journal at that sentence | pass |
| R-56 | A save in the old single-game format (#1) appears in both tabs after loading | pass |

### Colour-blind mode (2026-12-08, production preview)

| Req | Check | Result |
|---|---|---|
| R-57 | Settings toggle switches board and help legend to orange / sky blue (dark text) / purple / grey; off restores default | pass |
| R-58 | My-history grid shows 🟪 for a shared tile while the mode is on | pass |
| R-59 | Setting survives a reload and applies before the board is drawn; can be changed mid-game | pass |

### About page and tutorial (2026-12-08, production preview, 375 px viewport)

| Req | Check | Result |
|---|---|---|
| R-60 | Game page shows only the board and a short intro with links; About page has rules, features, sources, licenses; Settings links to it; the service worker serves about.html, not the game shell | pass |
| R-61 | Tutorial opens on first visit and from "?"; arrow keys and buttons step through; the focused tile is highlighted and the rest dimmed; "开始 Start" closes it and focuses the guess box | pass |
| R-64 | Below the hints the page shows only one line of links: 玩法 · 关于 · 许可 · GitHub | pass |

### Endless mode (2026-12-08, production preview at 375 px; rollover in the dev server with `?today=`)

| Req | Check | Result |
|---|---|---|
| R-66 | ∞ in the header starts endless mode; "下一题 Next idiom" in the result dialog and below the board starts the next one; the daily result dialog offers "∞ 无尽模式 Endless mode" | pass |
| R-68 | An unfinished endless game survives a reload and resumes from ∞ or from the daily result; daily progress for the same date is untouched | pass |
| R-69 | After a win, a give-up: endless stats 2 played, 50%, run 0, best 1 in a separate Stats block; daily stats unchanged by endless games | pass |
| R-70 | Give-up button shows in endless, not in today's daily; it reveals the idiom | pass |
| R-72 | Bar shows "∞ 无尽 #n · 连对 run" with "回到今天 Back to today"; header shows only ∞ so the 375 px header doesn't overflow; a new Beijing day during an endless game shows a toast, keeps the game and accepts the guess; Back to today then opens the new day's puzzle | pass |

### Known components panel (2026-12-09, production preview at 1024 px and 375 px)

| Req | Check | Result |
|---|---|---|
| R-73 | Panel sits right of the board at 1024 px and under the guess box at 375 px, with no sideways scroll; exact characters show green in their row, shared components solid blue; 艸 is shown as 艹 | pass |
| R-74 | Characters found elsewhere appear under 位置未定 and leave it once placed | pass |
| R-75 | A new puzzle shows its starting components with a dashed border before any guess; an answer with one decomposable character (一片冰心) shows one | pass |
| R-18 | Shared components are visible during the game in the panel, and still listed in the result | pass |
| R-77 | After four guesses, each unsolved row shows a grey "✕" line of ruled-out components under its known ones (struck-through chips were tried first and were too small to read); solved row shows none; readable at 375 px with no sideways scroll | pass |

### Result dialog on a phone (2026-12-09, production preview at 375 × 812)

| Req | Check | Result |
|---|---|---|
| R-78 | Result dialog: × stays at the top while scrolling to the end; the guesses show as a small coloured grid under the pinyin, with no flip animation; "← 回到棋盘 · Back to the board" at the end closes it and the board is visible | pass |

### Daily / Endless toggle (2026-12-09, production preview at 375 px)

| Req | Check | Result |
|---|---|---|
| R-79 | Toggle above the board: Daily pressed on today's puzzle; Endless pressed in endless with "#n · 连对 run" beside it; pressing Endless again keeps the same game; on an archive puzzle neither side is pressed and the status shows "往期 #1 · date"; Daily returns to today from both; no sideways scroll | pass |
| R-66, R-72 | Endless is reached from the toggle and from the daily result; endless number and run shown beside the toggle | pass |
