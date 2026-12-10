# 03 — Tasks

Work top to bottom. A task is done when its tests pass and its requirements are ticked here.
Tests are named `R-xx: …`; `npm run spec:coverage` (T-03) lists any requirement with no test.

## Milestone 1 — Specs
- [x] T-01 Write `00-vision.md`, `01-requirements.md`, `02-design.md`, `03-tasks.md`
- [x] T-02 Review specs with the player; resolve open questions (below)

## Milestone 2 — Project & data
- [x] T-03 Scaffold Vite + TS + Vitest + Vitest; add `spec:coverage` script that greps test names for every R-ID
- [x] T-04 Confirm licenses of xinhua idioms, CC-CEDICT, makemeahanzi; record them in README — R-38
- [x] T-05 `data/build/build.ts`: build `words.json` (all 4-char idioms) and answer details joined with English meanings
- [x] T-06 `data/build/build.ts` + `variants.ts`: IDS → two-level components, radical, variant normalisation, stroke filter → `chars.json` — R-14, R-15
- [x] T-07 `data/build/build.ts`: filter answer candidates, frequency-weighted seeded shuffle → `answers.json` — R-03, R-39
      Tests: `tests/data.test.ts` (every answer is in words.json, has meaningEn and example; no duplicates)

## Milestone 3 — Core logic (pure, fully unit tested)
- [x] T-08 `src/core/daily.ts`: Beijing date, puzzle number, answer pick — R-01, R-02, R-03, R-04 · `tests/daily.test.ts`
- [x] T-09 `src/core/score.ts`: scoring algorithm + shared components; all worked examples from design — R-11 – R-16, R-18 · `tests/score.test.ts`
- [x] T-10 `src/core/validate.ts`: length/Han check, dictionary, duplicate, hard mode — R-07, R-08, R-09, R-34 · `tests/validate.test.ts`
- [x] T-11 `src/core/game.ts`: state machine, guess limit, win/lose, hints, hard-mode toggle rule — R-06, R-19 – R-23, R-35 · `tests/game.test.ts`
- [x] T-12 `src/core/stats.ts`: stats + streak rules — R-29, R-30 · `tests/stats.test.ts`
- [x] T-13 `src/core/share.ts`: share text — R-21, R-32 · `tests/share.test.ts`

## Milestone 4 — UI
- [x] T-14 Board + tiles with colour and aria-label (symbols removed 2026-12-08) — R-17, R-37
- [x] T-15 IME-safe input, rejection toasts — R-10 (Playwright: Enter during composition doesn't submit)
- [x] T-16 Hints panel — R-19 – R-21
- [x] T-17 Result dialog: answer details, shared components, share button — R-18, R-24, R-32, R-33
- [x] T-18 Journal box + journal dialog (add / edit / delete, soft warning) — R-25 – R-27 · `tests/journal.test.ts`
- [x] T-19 Stats, settings (hard mode), about dialogs — R-29, R-35, R-38

## Milestone 5 — Persistence
- [x] T-20 `src/storage.ts` with versioned keys and type guards; save after each guess — R-28, R-31 · `tests/storage.test.ts`
- [x] T-21 Day rollover while the app is open — R-05 · `tests/daily.test.ts`

## Milestone 6 — PWA & release
- [x] T-22 Manifest, icons, service worker caching app + data — R-36
- [ ] T-23 (not started) Playwright smoke test: play a seeded puzzle to a win, reload mid-game, check stats — R-28, R-22
- [ ] T-24 `spec:coverage` shows every R-ID covered; Lighthouse PWA check passes
- [x] T-25 GitHub Actions workflow: test, build, deploy to GitHub Pages
- [x] T-26 Update workflow to Node 24 action versions (checkout v7, setup-node v7, upload-pages-artifact v5, deploy-pages v5); build on Node 24

## Milestone 7 — Discoverability
- [x] T-27 Meta tags, Open Graph/Twitter, canonical, JSON-LD — R-40, R-41 · `tests/seo.test.ts`
- [x] T-28 Static bilingual about section — R-42 · `tests/seo.test.ts`
- [x] T-29 `sitemap.xml`, `llms.txt`, 1200×630 preview image; spoiler check — R-43, R-44 · `tests/seo.test.ts`
- [ ] T-30 Submit the sitemap in Google Search Console and Bing Webmaster Tools (needs the owner's accounts)

## Decisions (T-02, 2026-12-08)
1. **Launch date:** puzzle #1 is 2026-12-09 in Beijing time, which is the morning of 2026-12-08 in Pacific time (the player's timezone), so it can be played today. Puzzles change at Beijing midnight = 08:00 PST.
2. **Component depth:** two levels may make `shared` too generous (many characters contain 口). Decide after looking
   at real data in T-06.
3. **Hosting:** GitHub Pages, deployed by a GitHub Actions workflow on push to `main` (T-25).

## Milestone 8 — License compliance
- [x] T-31 `LICENSES/` with GPL-3.0, LGPL-3.0, CC BY-SA 4.0 and third-party MIT texts; full `NOTICE` — R-45 · `tests/licenses.test.ts`
- [x] T-32 License block embedded in each data file; app and tests read `.data` — R-46 · `tests/licenses.test.ts`
- [x] T-33 Publish `/licenses/` with the site; credits with license links and "modified" in About and static page — R-45, R-47 · `tests/licenses.test.ts`

## Milestone 9 — History
- [x] T-34 Origin parser + data rebuild — R-48, R-49 · `tests/origin.test.ts`
- [x] T-35 Game modes, give up, archive excluded from stats — R-52, R-53, R-54 · `tests/history.test.ts`
- [x] T-36 Archive list and history rows — R-50, R-51, R-55 · `tests/history.test.ts`
- [x] T-37 Per-date game storage + legacy migration — R-52, R-56 · `tests/storage.test.ts`
- [x] T-38 History dialog, archive play/resume/back to today, give-up button, origin block — R-48, R-50 – R-55
- [x] T-39 Browser check and deploy

## Milestone 10 — Colour-blind mode
- [x] T-40 Palette module, chosen by CVD simulation; CSS overrides — R-57 · `tests/palette.test.ts`
- [x] T-41 Palette-aware emoji in share text and history — R-58 · `tests/palette.test.ts`
- [x] T-42 `colorBlind` setting, settings toggle, applied at boot — R-59 · `tests/storage.test.ts`
- [x] T-43 Browser check and deploy

## Milestone 11 — About page and tutorial
- [x] T-44 `about.html` with features, sources, licenses; short intro on the game page — R-42, R-60 · `tests/seo.test.ts`, `tests/licenses.test.ts`
- [x] T-45 Step-by-step feedback tutorial in the help dialog — R-61, R-62 · `tests/tutorial.test.ts`
- [x] T-46 Browser check and deploy
- [x] T-47 Intro moved into How to play; game page footer of links — R-42, R-63, R-64 · `tests/seo.test.ts`
- [x] T-48 How to play reduced to the tutorial: intro and "更多" link removed; R-63 withdrawn — R-42, R-61 · `tests/seo.test.ts`

## Milestone 12 — Growth
- [x] T-49 Game link at the end of the share text — R-65 · `tests/stats-share-journal.test.ts`
- [x] T-50 Share fix: feedback inside the dialog; clipboard fallbacks and manual copy — R-33 · `tests/share-flow.test.ts`

## Milestone 13 — Endless mode
- [x] T-51 Endless picking, stats and give-up; daily stats ignore endless — R-67, R-69, R-70 · `tests/endless.test.ts`
- [x] T-52 Endless storage, separate from per-date games — R-68 · `tests/endless.test.ts`
- [x] T-53 Share text marker — R-71 · `tests/endless.test.ts`
- [x] T-54 Endless UI: header entry, mode bar, next idiom, stats block, rollover — R-66, R-72
- [x] T-55 Browser check and deploy

## Milestone 14 — Known components panel
- [x] T-56 Starting hints and known-parts derivation — R-73 – R-76 · `tests/parts.test.ts`
- [x] T-57 Panel UI beside / below the board; R-18 shown during the game — R-18, R-73, R-74
- [x] T-58 Browser check at 375 px and desktop, deploy
- [x] T-59 Ruled-out components per position — R-77 · `tests/parts.test.ts`

## Milestone 15 — Phone fixes
- [x] T-60 Component chips centred on both axes (square, line-height 1, ink-centred)
- [x] T-61 Result dialog: sticky close, guesses grid, back-to-board button — R-78 · `tests/seo.test.ts`
- [x] T-62 Daily / Endless toggle above the board replaces ∞ header button and Back to today — R-66, R-72, R-79
- [x] T-63 Author homepage (cghyzel.github.io) linked from the About page and Settings · `tests/seo.test.ts`
