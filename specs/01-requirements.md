# 01 — Requirements

Written in EARS form. Each requirement has a stable ID; tests are named `R-xx: …` so coverage can be checked.
Do not renumber: retire an ID by marking it ~~struck~~ and add new ones at the end of the section.

Keywords: **THE SYSTEM SHALL** (always), **WHEN** (event), **WHILE** (state), **IF … THEN** (unwanted case).

## Daily puzzle
- **R-01** THE SYSTEM SHALL choose exactly one answer idiom per calendar day, using the date in Beijing time (UTC+8).
- **R-02** THE SYSTEM SHALL choose the same answer for the same date on every device.
- **R-03** THE SYSTEM SHALL not repeat an answer until every idiom in the answer list has been used once.
- **R-04** THE SYSTEM SHALL show a puzzle number, counting from #1 on the launch date.
- **R-39** THE SYSTEM SHALL order the daily answers so that more frequently used idioms tend to come earlier,
  while still using every answer once per cycle (R-03).
- **R-05** WHEN the Beijing date changes while the app is open, THE SYSTEM SHALL offer the new puzzle on the next
  interaction without losing the finished state of the previous one.

## Guessing
- **R-06** THE SYSTEM SHALL allow at most 6 guesses per puzzle.
- **R-07** WHEN the player submits a guess, THE SYSTEM SHALL ignore surrounding whitespace and accept it only if it is
  exactly four Han characters.
- **R-08** IF the guess is not in the idiom dictionary, THEN THE SYSTEM SHALL reject it with the message "不在词库中"
  and not use up a guess.
- **R-09** IF the guess was already guessed in this puzzle, THEN THE SYSTEM SHALL reject it and not use up a guess.
- **R-10** WHILE an IME composition is in progress, THE SYSTEM SHALL not submit the guess (Enter confirms the IME, not the guess).

## Feedback
- **R-11** WHEN a guess is accepted, THE SYSTEM SHALL mark each of its four characters with exactly one of:
  `exact`, `elsewhere`, `shared`, `absent`.
- **R-12** THE SYSTEM SHALL mark a character `exact` when it equals the answer character in the same position.
- **R-13** THE SYSTEM SHALL mark a character `elsewhere` when it appears in the answer in another position that is not
  already matched, counting repeated characters only as many times as they appear in the answer.
- **R-14** THE SYSTEM SHALL mark a character `shared` when it is neither `exact` nor `elsewhere` and shares at least one
  meaningful component with the answer character in the same position.
- **R-15** THE SYSTEM SHALL not treat single-stroke components (一 丨 丿 丶 乙 亅 乚 𠃌) as meaningful components.
- **R-16** THE SYSTEM SHALL mark every other character `absent`.
- **R-17** THE SYSTEM SHALL show each feedback state as a distinct tile colour (no symbols on the tiles), and give each
  tile an accessible label stating the character and its state.
- **R-18** WHEN a tile is `shared`, THE SYSTEM SHALL let the player see which component(s) are shared: during the game in
  the known-components panel (R-73) and after the puzzle ends. (Changed 2026-12-09: was only after the end.)

## Hints
- **R-19** WHEN the third guess has been scored and the puzzle is not solved, THE SYSTEM SHALL make the English meaning
  available as a hint.
- **R-20** WHEN the fifth guess has been scored and the puzzle is not solved, THE SYSTEM SHALL make the radical (部首)
  of one not-yet-exact character available as a hint.
- **R-21** THE SYSTEM SHALL record which hints the player opened, and show them in the result and share text.

## End of game
- **R-22** WHEN a guess is all `exact`, THE SYSTEM SHALL end the puzzle as won.
- **R-23** WHEN the sixth guess is scored and is not all `exact`, THE SYSTEM SHALL end the puzzle as lost and reveal the answer.
- **R-24** WHEN the puzzle ends, THE SYSTEM SHALL show the idiom with pinyin, English meaning and an example sentence.
- **R-78** WHILE any dialog is open, THE SYSTEM SHALL keep its close button visible as its content scrolls; the result
  dialog SHALL also show the player's guesses with their tile colours and end with a "back to the board" button, so
  the guesses can be reviewed on a phone where the dialog fills the screen.
- **R-25** WHEN the puzzle ends, THE SYSTEM SHALL offer a "write your own sentence" box for the idiom.
- **R-26** IF the journal sentence does not contain the idiom, THEN THE SYSTEM SHALL warn the player but still allow saving.
- **R-27** THE SYSTEM SHALL keep all saved journal sentences, newest first, with date and idiom, and let the player edit or delete them.

## Persistence and stats
- **R-28** THE SYSTEM SHALL save the current puzzle's progress after every accepted guess, so a reload restores it.
- **R-29** THE SYSTEM SHALL track games played, games won, win %, current streak, longest streak and the distribution
  of winning guess counts (1–6).
- **R-30** THE SYSTEM SHALL count a streak as consecutive Beijing dates with a won puzzle; a lost or skipped day resets it to 0.
- **R-31** IF stored data is missing, corrupt or from an unknown version, THEN THE SYSTEM SHALL start with fresh state
  rather than crash, and keep journal entries if they can still be read.

## Sharing
- **R-32** WHEN the puzzle ends, THE SYSTEM SHALL offer share text containing the puzzle number, guess count (or X/6),
  hard-mode and hint markers, and an emoji grid (🟩 exact, 🟨 elsewhere, 🟦 shared, ⬜ absent), without revealing any character.
- **R-33** THE SYSTEM SHALL copy the share text to the clipboard, or use the system share sheet where available,
  confirm a copy inside the result dialog, and WHERE copying is blocked show the text selected for copying by hand.

## Hard mode
- **R-34** WHILE hard mode is on, THE SYSTEM SHALL reject a guess that does not keep every `exact` character in its
  position, or does not include every `elsewhere` character, and say which rule was broken.
- **R-35** THE SYSTEM SHALL let the player turn hard mode on or off only before the first guess of a puzzle.

## App
- **R-36** THE SYSTEM SHALL work offline after the first visit and be installable as a PWA.
- **R-37** THE SYSTEM SHALL be usable on a 360 px wide phone screen and on desktop.
- **R-38** THE SYSTEM SHALL show an About screen crediting the data sources and their licenses.

## Discoverability (search engines and AI crawlers)
- **R-40** THE SYSTEM SHALL give the page a descriptive title, meta description, canonical URL, and Open Graph / Twitter
  card tags with absolute URLs and a 1200×630 preview image.
- **R-41** THE SYSTEM SHALL describe itself with schema.org JSON-LD (`WebApplication`, free, educational, languages).
- **R-42** THE SYSTEM SHALL include a static description of the game, its feedback rules and data sources in HTML,
  readable without JavaScript, in Chinese and English, on the About page, which the game page links to.
- **R-43** THE SYSTEM SHALL publish `sitemap.xml` and `llms.txt` next to the page.
- **R-44** THE SYSTEM SHALL not reveal any answer idiom in metadata, static text, `llms.txt` or the preview image.

## Licensing
- **R-45** THE SYSTEM SHALL ship, in the repository and with the deployed site, the full license text and a notice
  (source, copyright, license, what was changed) for every third-party work it distributes: data and bundled code.
- **R-46** THE SYSTEM SHALL embed in each data file its own license, attribution, description of changes and a link
  to the full notice.
- **R-47** WHERE third-party content is shown or credited (About section, static page, `llms.txt`), THE SYSTEM SHALL
  credit its authors, link its license, and say when it was modified.

## Origin (出处)
- **R-48** WHEN a puzzle ends, THE SYSTEM SHALL show the idiom's origin (source work and quotation) where the data has one.
- **R-49** THE SYSTEM SHALL store each origin as a `source` and an optional `quote`, with the quotation marks the raw
  data lost restored.

## Archive
- **R-50** THE SYSTEM SHALL list every puzzle from #1 to today, newest first.
- **R-51** WHILE a past puzzle is not finished, THE SYSTEM SHALL show only its number and date, never its idiom.
- **R-52** THE SYSTEM SHALL let the player play and resume any past puzzle, saving its progress separately from today's.
- **R-53** THE SYSTEM SHALL not let archive games change games played, wins, distribution or streak.
- **R-54** WHEN the player gives up an unfinished archive game, THE SYSTEM SHALL end it, reveal the idiom and record it
  as given up rather than won or lost.

## Play history
- **R-55** THE SYSTEM SHALL list every puzzle the player has started, newest first, with number, date, idiom (once
  finished), result (n/6, X/6 or given up), emoji grid, hints used, daily or archive, and a link to its journal sentence.
- **R-56** THE SYSTEM SHALL store games per date and, on first load after this change, move a game saved in the old
  single-game format into the new store without loss.

## Accessibility — colour
- **R-57** WHERE the player turns on colour-blind mode, THE SYSTEM SHALL colour tiles with a palette whose four states
  stay distinguishable (minimum pairwise ΔE76 ≥ 18) under simulated protanopia, deuteranopia and tritanopia, in light
  and dark themes, with tile text contrast ≥ 4.5:1.
- **R-58** WHILE colour-blind mode is on, THE SYSTEM SHALL use matching emoji (🟧 exact, 🟦 elsewhere, 🟪 shared,
  ⬜ absent) in the share text and history grids.
- **R-59** THE SYSTEM SHALL save the colour-blind setting, apply it before the board is drawn, and let the player change
  it at any time; settings saved before this change load with it off.

## Page structure and tutorial
- **R-60** THE SYSTEM SHALL keep the features, data sources and licenses on a separate About page (`about.html`),
  linked from the game page and from Settings, instead of below the board.
- **R-61** THE SYSTEM SHALL teach the feedback as a step-by-step tutorial: one worked example guess, one tile state per
  step with that tile highlighted, back and next controls (buttons and arrow keys), shown on the first visit and from
  the "?" button.
- R-63 (withdrawn 2026-12-08: How to play shows only the tutorial, to keep it uncluttered.)
- **R-64** THE SYSTEM SHALL end the game page with a compact footer of links (How to play, About, licenses, source
  code) and no other text.
- **R-62** THE SYSTEM SHALL compute the tutorial's tiles with the real scoring rules, and its example answer SHALL
  never be a daily answer (nor its example guess, R-44).

## Sharing
- **R-65** THE SYSTEM SHALL end the share text with the game's canonical URL on its own line, the same for daily and
  archive puzzles, so a shared result leads new players to the game.

## Endless mode
- **R-66** THE SYSTEM SHALL offer an endless mode, separate from the daily game and reached from the mode toggle (R-79)
  and from the result dialog, that serves one randomly chosen answer idiom after another without limit.
- **R-67** WHEN choosing an endless idiom, THE SYSTEM SHALL never pick today's daily answer nor an idiom the player has
  already seen (in a daily, archive or endless game); once every idiom has been seen it SHALL start over, still never
  picking today's daily answer.
- **R-68** THE SYSTEM SHALL save the endless game separately from daily and archive games, resume it when the player
  returns to endless mode, and start a new one only after the current one is finished.
- **R-69** THE SYSTEM SHALL keep endless results out of the daily stats and streak, and keep separate endless stats:
  games played, won, guess distribution, current run of consecutive solves and best run. A loss or give-up ends the run.
- **R-70** WHILE an endless game is unfinished, THE SYSTEM SHALL let the player give up; this ends it and reveals the
  idiom as in R-54.
- **R-71** THE SYSTEM SHALL mark an endless result in the share text as `无尽 #n` (n = the player's endless game number),
  with no daily puzzle number, and still end it with the game's URL (R-65).
- **R-72** WHILE in endless mode, THE SYSTEM SHALL show the endless game number and current run, and a new Beijing day
  SHALL not interrupt the endless game.
- **R-79** THE SYSTEM SHALL show above the board one two-way toggle, 每日 Daily / ∞ 无尽 Endless, marking the current
  mode (neither side on an archive puzzle); choosing Daily opens today's puzzle (also from an archive puzzle) and choosing Endless resumes or starts the
  endless game. (Added 2026-12-09: replaces the header ∞ button and the "回到今天 Back to today" button.)

## Known components (部件) panel
- **R-73** THE SYSTEM SHALL show a panel of the components known to be in the answer, for each of the four character
  positions, beside the board (below the guess box on narrow screens), updated after every guess: each component
  shared at that position (R-14), and the answer character itself once a guess has it `exact`.
- **R-74** THE SYSTEM SHALL list in the panel, apart from the positions, the characters found `elsewhere` (R-13) and not
  yet placed `exact`.
- **R-75** WHEN a puzzle starts, THE SYSTEM SHALL reveal up to two components of the answer, from two different
  characters where possible, each with its position, never a whole character; the choice SHALL depend only on the
  answer, so every player of a puzzle gets the same ones. They SHALL appear in the panel marked as starting hints.
- **R-77** THE SYSTEM SHALL list in each unsolved position of the panel the components ruled out there: every
  component of a guessed character marked `absent` at that position, and every component of a `shared` character
  other than the shared ones. A guessed character is not listed as its own component unless it has no other.
- **R-76** THE SYSTEM SHALL not count starting hints as opened hints (R-21): they add no 💡 to the result or share text.
