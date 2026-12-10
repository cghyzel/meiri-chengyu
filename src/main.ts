import "./style.css";
import { answerIndex, beijingDate, puzzleNumber } from "./core/daily";
import { finishEndless, newEndlessGame, pickEndless } from "./core/endless";
import { availableHints, canGiveUp, giveUp, isArchive, isEndless, MAX_GUESSES, newGame, openHint, radicalHint, setHardMode, submit } from "./core/game";
import type { PaletteId } from "./core/palette";
import { displayPart, knownParts } from "./core/parts";
import { archiveList, historyRows, isFinished, modeFor } from "./core/history";
import { containsIdiom, deleteEntry, upsertEntry, type JournalEntry } from "./core/journal";
import { resultText, shareText } from "./core/share";
import { displayedStreak, recordResult, winPercent } from "./core/stats";
import type { AnswerIdiom, Chars, DataFile, Dictionary, Game } from "./core/types";
import { createStore } from "./storage";
import { $, fill, h } from "./ui/dom";
import { setPalette } from "./ui/palette-dom";
import { TILE } from "./ui/labels";
import { browserShareEnv, shareOrCopy } from "./ui/share";
import { tutorialView } from "./ui/tutorial";

const store = createStore(localStorage);

// R-57, R-59: colour-blind palette, applied before anything is drawn.
const palette = (): PaletteId => (store.loadSettings().colorBlind ? "cb" : "default");
const applyPalette = () => setPalette(palette());
applyPalette();
let dict: Dictionary;
let answers: AnswerIdiom[];
let idiomByWord: Map<string, AnswerIdiom>;
let game: Game;
let today: string;

// ---------------------------------------------------------------- data & day
async function loadJson<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const file = (await res.json()) as DataFile<T>; // R-45: data files carry their license
  return file.data;
}

function answerFor(date: string): AnswerIdiom {
  return answers[answerIndex(puzzleNumber(date), answers.length)];
}

/** The idiom record for whatever game is on screen (daily, archive or endless). */
function idiomOf(g: Game): AnswerIdiom {
  return idiomByWord.get(g.answer) ?? answerFor(g.date);
}

/** Saves the game where its mode belongs: per date, or the endless record with its own stats (R-68, R-69). */
function persist(g: Game) {
  if (isEndless(g)) store.saveEndless(finishEndless(store.loadEndless(), g));
  else store.saveGame(g);
}

/** Today's Beijing date. In development, ?today=YYYY-MM-DD overrides it so the archive can be tested. */
function currentDate(): string {
  const override = import.meta.env.DEV ? new URLSearchParams(location.search).get("today") : null;
  return override && /^\d{4}-\d{2}-\d{2}$/.test(override) ? override : beijingDate(new Date());
}

/** Loads (or starts) the puzzle for any date up to today (R-52). */
function gameFor(date: string): Game {
  const saved = store.loadGame(date);
  if (saved && saved.answer === answerFor(date).word) return saved;
  return newGame(puzzleNumber(date), date, answerFor(date).word, store.loadSettings().hardMode, modeFor(date, today));
}

function openPuzzle(date: string) {
  game = gameFor(date);
  if (game.guesses.length > 0 || isFinished(game)) store.saveGame(game);
  render();
}

/** R-66 – R-68: resume the unfinished endless game, or start a new one with an unseen idiom. */
function openEndless() {
  const state = store.loadEndless();
  if (state.current?.status === "playing") {
    game = state.current;
  } else {
    const seen = new Set([...state.seen, ...Object.values(store.loadGames()).map((g) => g.answer)]);
    const word = pickEndless(answers.map((a) => a.word), answerFor(today).word, seen, Math.random);
    game = newEndlessGame(state, word, today, store.loadSettings().hardMode);
    persist(game); // a reload shows the same idiom
  }
  render();
  ($("#guess-input") as HTMLInputElement).focus();
}

function startDay(date: string) {
  today = date;
  openPuzzle(date);
}

/** R-05: pick up a new Beijing day on the next interaction; the finished game is already in the stats. */
function checkRollover(): boolean {
  const now = currentDate();
  if (now === today) return false;
  if (isEndless(game)) { // R-72: a new day doesn't interrupt endless mode
    today = now;
    toast("新的一天：今天的成语在「回到今天」 · A new daily idiom is waiting");
    return false;
  }
  startDay(now);
  render();
  toast("新的一天，新的成语 · A new day, a new idiom");
  return true;
}

// ---------------------------------------------------------------- rendering
function render() {
  const endless = isEndless(game);
  $("#puzzle-no").textContent = endless ? "∞" : `#${game.puzzleNo}`; // the bar carries the endless number
  // R-79: the toggle marks the mode; R-52, R-72: the status says which puzzle this is.
  const archive = !endless && game.date !== today;
  // on an archive puzzle neither side is pressed, so "Daily" reads as the way back to today
  $("#mode-daily").setAttribute("aria-pressed", String(!endless && !archive));
  $("#mode-endless").setAttribute("aria-pressed", String(endless));
  $("#mode-status").textContent = endless
    ? `#${game.puzzleNo} · 连对 ${store.loadEndless().stats.currentRun} run`
    : archive ? `往期 #${game.puzzleNo} · ${game.date}` : "";
  $("#mode-daily").title = archive ? "回到今天 · Back to today" : "";
  renderBoard();
  renderParts();
  renderHints();
  const over = game.status !== "playing";
  ($("#guess-input") as HTMLInputElement).disabled = over;
  $("#guess-form").classList.toggle("hidden", over);
  $("#show-result").classList.toggle("hidden", !over);
  $("#next-endless").classList.toggle("hidden", !(over && endless));
}

function renderBoard() {
  const rows = [];
  for (let r = 0; r < MAX_GUESSES; r++) {
    const g = game.guesses[r];
    const chars = g ? [...g.word] : ["", "", "", ""];
    rows.push(
      h("div", { class: "row", role: "row" },
        ...chars.map((ch, i) => {
          const state = g?.tiles[i];
          const label = state ? `${ch}，${TILE[state].zh} · ${TILE[state].en}` : "空 empty";
          return h("div", { class: `tile ${state ?? "empty"}`, role: "gridcell", "aria-label": label },
            h("span", { class: "ch" }, ch));
        })),
    );
  }
  fill($("#board"), ...rows);
}

/** R-73 – R-75: what the player knows about each answer character so far. */
function renderParts() {
  const k = knownParts(game, dict.chars);
  const rows = k.positions.map((p, i) =>
    h("li", { class: "parts-row" },
      h("span", { class: "parts-pos" }, `第${i + 1}字`),
      p.solved
        ? h("span", { class: "part solved", "aria-label": `${p.solved}，位置正确 · right place` }, p.solved)
        : p.parts.length || p.excluded.length
          ? h("span", { class: "parts-cell" },
              p.parts.length
                ? h("span", { class: "parts-list" }, ...p.parts.map((x) =>
                    h("span", { class: `part ${x.start ? "start" : "found"}`, "aria-label": `${displayPart(x.part)}，${x.start ? "开局提示 · starting hint" : "猜出 · found"}` }, displayPart(x.part))))
                : null,
              // R-77: ruled out at this position
              p.excluded.length
                ? h("span", { class: "parts-out", "aria-label": `不在这个字里 · not in this character: ${p.excluded.map(displayPart).join(" ")}` },
                    h("span", { class: "x", "aria-hidden": "true" }, "✕"), " ", p.excluded.map(displayPart).join(" "))
                : null)
          : h("span", { class: "muted" }, "？")));
  fill($("#parts"),
    h("h2", {}, "已知部件 ", h("span", { class: "muted" }, "Known 部件")),
    h("ol", { class: "parts-rows" }, ...rows),
    k.elsewhere.length
      ? h("p", { class: "parts-elsewhere" }, h("span", { class: "parts-pos" }, "位置未定"),
          ...k.elsewhere.map((ch) => h("span", { class: "part elsewhere-ch", "aria-label": `${ch}，在其他位置 · in another position` }, ch)))
      : null,
    h("ul", { class: "parts-key muted", "aria-hidden": "true" },
      h("li", {}, h("span", { class: "swatch start" }), "开局提示 starting hint"),
      h("li", {}, h("span", { class: "swatch found" }), "猜出 found"),
      h("li", {}, h("span", { class: "x" }, "✕"), "排除 not in")));
  document.querySelectorAll<HTMLElement>("#parts .part").forEach(centreInk);
}

/**
 * Centres a chip's glyph by its ink, not its character square: component forms such as 彳 or 氵 are drawn to one
 * side of the square, so plain centring leaves them visibly off-centre.
 */
const inkCtx = document.createElement("canvas").getContext("2d");
function centreInk(el: HTMLElement) {
  const text = el.textContent ?? "";
  if (!inkCtx || !text) return;
  const cs = getComputedStyle(el);
  inkCtx.font = `${cs.fontSize} ${cs.fontFamily}`;
  const m = inkCtx.measureText(text);
  if (!m.actualBoundingBoxRight && !m.actualBoundingBoxAscent) return;
  const dx = m.width / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  const dy = (m.fontBoundingBoxDescent - m.fontBoundingBoxAscent) / 2 - (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
  const glyph = h("span", { class: "glyph", style: `transform: translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }, text);
  el.replaceChildren(glyph);
}

function renderHints() {
  const unlocked = availableHints(game);
  const idiom = idiomOf(game);
  const meaning = game.hintsOpened.includes("meaning");
  const radical = game.hintsOpened.includes("radical");
  const rh = radicalHint(game, dict.chars);
  const btn = (hint: "meaning" | "radical", label: string, after: number) =>
    h("button", {
      type: "button", class: "hint-btn",
      disabled: !unlocked.includes(hint),
      onclick: () => { game = openHint(game, hint); persist(game); render(); },
    }, unlocked.includes(hint) ? label : `${label}（第${after}次后 · after guess ${after}）`);

  fill($("#hints"),
    game.status === "playing" && !meaning ? btn("meaning", "💡 释义 Meaning", 3) : null,
    meaning ? h("p", { class: "hint" }, "💡 ", idiom.meaningEn) : null,
    game.status === "playing" && !radical ? btn("radical", "💡 部首 Radical", 5) : null,
    radical && rh ? h("p", { class: "hint" }, `💡 第${rh.position + 1}个字的部首是「${rh.radical}」 · radical of character ${rh.position + 1}`) : null,
    canGiveUp(game) // R-54, R-70
      ? h("button", { type: "button", class: "hint-btn give-up", onclick: onGiveUp }, "🏳 放弃并揭晓 · Give up & reveal")
      : null,
  );
}

/** R-54, R-70 */
function onGiveUp() {
  if (!confirm("放弃这道题并显示答案？ Give up and reveal the idiom?")) return;
  game = giveUp(game);
  persist(game);
  render();
  openResult();
}

// ---------------------------------------------------------------- toast
let toastTimer = 0;
function toast(msg: string) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove("show"), 2600);
}

// ---------------------------------------------------------------- guessing
function onSubmit(e: Event) {
  e.preventDefault();
  if (checkRollover()) return;
  const input = $("#guess-input") as HTMLInputElement;
  const r = submit(game, input.value, dict);
  if (!r.ok) {
    toast(r.rejection.message);
    $("#board").classList.remove("shake");
    void $("#board").offsetWidth;
    $("#board").classList.add("shake");
    return;
  }
  game = r.game;
  persist(game); // R-28, R-52 (per date), R-68 (endless, with its own stats)
  input.value = "";
  if (game.status !== "playing" && !isEndless(game)) store.saveStats(recordResult(store.loadStats(), game));
  render();
  if (game.status !== "playing") setTimeout(openResult, 500);
}

// ---------------------------------------------------------------- dialogs
function dialogShell(id: string, title: string, ...body: (Node | string | null)[]) {
  const dlg = document.getElementById(id) as HTMLDialogElement;
  fill(dlg.querySelector(".dialog-body")!,
    h("header", { class: "dlg-head" }, h("h2", {}, title),
      h("button", { class: "close", "aria-label": "关闭 Close", onclick: () => dlg.close() }, "×")),
    ...body);
  if (!dlg.open) dlg.showModal();
}

function sharedNotes(): HTMLElement | null {
  const answer = [...game.answer];
  const items: HTMLElement[] = [];
  for (const g of game.guesses)
    [...g.word].forEach((ch, i) => {
      if (g.tiles[i] === "shared")
        items.push(h("li", {}, `${ch} ↔ ${answer[i]}：`, h("b", {}, g.shared[i].map(displayPart).join("、"))));
    });
  return items.length ? h("div", {}, h("h3", {}, "共享部件 · Shared components"), h("ul", { class: "shared" }, ...items)) : null;
}

function openResult() {
  const idiom = idiomOf(game);
  const won = game.status === "won";
  const existing = store.loadJournal().find((e) => e.date === game.date && e.idiom === idiom.word);
  const area = h("textarea", { rows: 3, placeholder: `用「${idiom.word}」造一个句子…`, lang: "zh-CN" }) as HTMLTextAreaElement;
  area.value = existing?.sentence ?? "";
  const warn = h("p", { class: "warn hidden" }, `句子里没有「${idiom.word}」，仍然可以保存 · The sentence doesn't contain the idiom (you can still save)`);
  const saved = h("span", { class: "muted" });

  const save = () => {
    const sentence = area.value.trim();
    if (!sentence) return;
    warn.classList.toggle("hidden", containsIdiom(sentence, idiom.word)); // R-26
    const entry: JournalEntry = {
      id: existing?.id ?? `${game.date}-${idiom.word}`, date: game.date, idiom: idiom.word, sentence,
      updatedAt: new Date().toISOString(),
    };
    store.saveJournal(upsertEntry(store.loadJournal(), entry));
    saved.textContent = " 已保存 ✓ Saved";
  };

  // R-33: feedback appears inside the dialog (the page toast sits behind the modal), and a blocked
  // clipboard falls back to showing the text to copy by hand instead of failing silently.
  const shareStatus = h("span", { class: "share-status", role: "status", "aria-live": "polite" });
  const manualBox = h("div", { class: "share-manual hidden" });
  const share = async () => {
    const text = shareText(game, palette());
    const dlg = document.getElementById("result") as HTMLElement;
    const outcome = await shareOrCopy(text, browserShareEnv(dlg));
    shareStatus.textContent = { shared: "", cancelled: "", copied: "已复制 ✓ Copied", manual: "" }[outcome];
    if (outcome === "manual") {
      const ta = h("textarea", { readonly: true, rows: text.split("\n").length, "aria-label": "分享文字 Share text" }) as HTMLTextAreaElement;
      ta.value = text;
      fill(manualBox, h("p", { class: "muted" }, "无法自动复制，请长按或手动复制： · Couldn't copy automatically; select and copy:"), ta);
      manualBox.classList.remove("hidden");
      ta.focus();
      ta.select();
    }
  };

  const resultDlg = document.getElementById("result") as HTMLDialogElement;
  const endlessStats = isEndless(game) ? store.loadEndless().stats : null;
  // R-66: the next endless idiom from an endless result; a way into endless mode from the daily result.
  const more = isEndless(game)
    ? h("button", { class: "next-btn", onclick: () => { resultDlg.close(); openEndless(); } }, "下一题 → Next idiom")
    : h("button", { class: "secondary", onclick: () => { resultDlg.close(); openEndless(); } }, "∞ 无尽模式 · Endless mode");
  const title = won ? `🎉 ${game.guesses.length}/${MAX_GUESSES}` : game.gaveUp ? "已揭晓 · Revealed" : "下次加油 · Next time";
  dialogShell("result", title,
    isArchive(game) ? h("p", { class: "muted center" }, `往期 #${game.puzzleNo} · ${game.date} · 不计入统计 · not counted in stats`) : null,
    endlessStats ? h("p", { class: "muted center" }, `∞ 无尽 #${game.puzzleNo} · 连对 ${endlessStats.currentRun} run · 最长 ${endlessStats.bestRun} best`) : null,
    h("p", { class: "big-idiom" }, idiom.word),
    h("p", { class: "pinyin" }, idiom.pinyin),
    resultBoard(), // R-78
    h("p", {}, idiom.meaningEn),
    idiom.meaningZh ? h("p", { class: "muted" }, idiom.meaningZh) : null,
    h("blockquote", {}, idiom.example),
    originBlock(idiom), // R-48
    sharedNotes(),
    h("h3", {}, "✎ 写一个句子 · Write your own sentence"),
    area, warn,
    h("div", { class: "actions" },
      h("button", { onclick: save }, "保存 Save"), saved,
      shareStatus,
      h("button", { class: "secondary", onclick: share }, "分享 Share")),
    manualBox,
    h("div", { class: "actions more" }, more),
    // R-78: an obvious way back to the board, at the end of a long dialog
    h("button", { class: "link-btn back-board", onclick: () => resultDlg.close() }, "← 回到棋盘 · Back to the board"),
  );
}

/** R-78: the player's guesses, small, so they can be reviewed without leaving the result. */
function resultBoard(): HTMLElement {
  return h("div", { class: "mini-board", role: "grid", "aria-label": "你的猜测 Your guesses" },
    ...game.guesses.map((g) => h("div", { class: "row", role: "row" },
      ...[...g.word].map((ch, i) => h("div", {
        class: `tile ${g.tiles[i]}`, role: "gridcell", "aria-label": `${ch}，${TILE[g.tiles[i]].zh} · ${TILE[g.tiles[i]].en}`,
      }, h("span", { class: "ch" }, ch))))));
}

function originBlock(idiom: AnswerIdiom): HTMLElement | null {
  if (!idiom.origin) return null;
  return h("div", { class: "origin" },
    h("h3", {}, "📜 出处 · Origin"),
    h("p", { class: "origin-source" }, idiom.origin.source),
    idiom.origin.quote ? h("p", { class: "origin-quote" }, idiom.origin.quote) : null);
}

function openJournal(focusId?: string) {
  const entries = store.loadJournal();
  const list = entries.map((e) => {
    const area = h("textarea", { rows: 2, lang: "zh-CN" }) as HTMLTextAreaElement;
    area.value = e.sentence;
    return h("li", { class: `entry ${e.id === focusId ? "focus" : ""}`, "data-id": e.id },
      h("div", {}, h("b", {}, e.idiom), " ", h("span", { class: "muted" }, e.date)),
      area,
      h("div", { class: "actions" },
        h("button", { onclick: () => {
          store.saveJournal(upsertEntry(store.loadJournal(), { ...e, sentence: area.value.trim(), updatedAt: new Date().toISOString() }));
          toast("已保存 · Saved");
        } }, "保存 Save"),
        h("button", { class: "secondary", onclick: () => {
          if (!confirm(`删除这条句子？Delete this sentence?`)) return;
          store.saveJournal(deleteEntry(store.loadJournal(), e.id));
          openJournal();
        } }, "删除 Delete")));
  });
  dialogShell("journal", "✎ 句子日记 · Journal",
    list.length ? h("ul", { class: "journal" }, ...list) : h("p", { class: "muted" }, "完成今天的成语后，在这里写句子。 Finish today's puzzle to write your first sentence."));
  if (focusId) document.querySelector(`#journal [data-id="${CSS.escape(focusId)}"]`)?.scrollIntoView({ block: "center" });
}

// ---------------------------------------------------------------- history (R-50 – R-55)
function miniGrid(grid: string): HTMLElement | null {
  return grid ? h("pre", { class: "mini-grid", "aria-hidden": "true" }, grid) : null;
}

function openHistory(tab: "archive" | "mine" = "archive") {
  const games = store.loadGames();
  const journal = store.loadJournal();
  const rows = historyRows(games, journal, palette());
  const go = (date: string) => () => {
    (document.getElementById("history") as HTMLDialogElement).close();
    openPuzzle(date);
    if (isFinished(game)) openResult();
    else ($("#guess-input") as HTMLInputElement).focus();
  };

  const tabs = h("div", { class: "tabs", role: "tablist" },
    h("button", { role: "tab", "aria-selected": String(tab === "archive"), class: tab === "archive" ? "on" : "", onclick: () => openHistory("archive") }, "往期 Archive"),
    h("button", { role: "tab", "aria-selected": String(tab === "mine"), class: tab === "mine" ? "on" : "", onclick: () => openHistory("mine") }, "我的记录 Mine"));

  let body: HTMLElement;
  if (tab === "archive") {
    body = h("ul", { class: "history" }, ...archiveList(today).map(({ puzzleNo, date }) => {
      const g = games[date];
      const started = !!g && (g.guesses.length > 0 || isFinished(g));
      const finished = !!g && isFinished(g);
      const label = date === today ? "今天 Today" : date;
      return h("li", { class: "hist-row" },
        h("div", { class: "hist-main" },
          h("b", {}, `#${puzzleNo}`), " ", h("span", { class: "muted" }, label),
          // R-51: the idiom only appears once the puzzle is finished.
          finished ? h("div", { class: "hist-idiom" }, g!.answer, " ", h("span", { class: "chip" }, resultText(g!))) : null,
          started && !finished ? h("div", { class: "muted" }, `进行中 · in progress (${g!.guesses.length}/${MAX_GUESSES})`) : null),
        finished ? miniGrid(rows.find((r) => r.date === date)?.grid ?? "") : null,
        h("button", { class: "secondary", onclick: go(date) }, finished ? "查看 View" : started ? "继续 Continue" : "开始 Play"));
    }));
  } else {
    const archiveCount = rows.filter((r) => r.mode === "archive").length;
    body = rows.length
      ? h("div", {},
          h("p", { class: "muted" }, `已玩 ${rows.length} 题 · ${archiveCount} 道往期 · ${rows.length} played, ${archiveCount} from the archive`),
          h("ul", { class: "history" }, ...rows.map((r) =>
            h("li", { class: "hist-row" },
              h("div", { class: "hist-main" },
                h("div", { class: "hist-idiom" }, r.idiom ?? "？？？？", " ", h("span", { class: "chip" }, r.result)),
                h("span", { class: "muted" }, `#${r.puzzleNo} · ${r.date} · `),
                h("span", { class: `badge ${r.mode}` }, r.mode === "daily" ? "每日 daily" : "往期 archive"),
                r.hints.length ? h("span", { class: "muted" }, " 💡".repeat(r.hints.length)) : null,
                r.journalEntryId
                  ? h("button", { class: "link-btn", onclick: () => { (document.getElementById("history") as HTMLDialogElement).close(); openJournal(r.journalEntryId); } }, " ✎ 句子 sentence")
                  : null),
              miniGrid(r.grid),
              h("button", { class: "secondary", onclick: go(r.date) }, r.idiom ? "查看 View" : "继续 Continue")))))
      : h("p", { class: "muted" }, "还没有记录。 Nothing played yet.");
  }
  dialogShell("history", "📜 历史 · History", tabs, body);
}

function openStats() {
  const s = store.loadStats();
  const max = Math.max(1, ...s.dist);
  const stat = (n: number | string, label: string) => h("div", { class: "stat" }, h("b", {}, String(n)), h("span", {}, label));
  dialogShell("stats", "▤ 统计 · Stats",
    h("div", { class: "stat-row" },
      stat(s.played, "已玩 Played"), stat(`${winPercent(s)}%`, "胜率 Win %"),
      stat(displayedStreak(s, today), "连胜 Streak"), stat(s.maxStreak, "最长 Best")),
    h("h3", {}, "猜中次数 · Guess distribution"),
    h("div", { class: "dist" }, ...s.dist.map((n, i) =>
      h("div", { class: "bar-row" }, h("span", {}, String(i + 1)),
        h("div", { class: `bar ${!isEndless(game) && game.status === "won" && game.guesses.length === i + 1 ? "now" : ""}`, style: `width:${Math.max(8, (100 * n) / max)}%` }, String(n))))),
    endlessStatsBlock(stat),
  );
}

/** R-69: endless stats, shown apart from the daily ones. */
function endlessStatsBlock(stat: (n: number | string, label: string) => HTMLElement): HTMLElement {
  const e = store.loadEndless().stats;
  const max = Math.max(1, ...e.dist);
  return h("div", { class: "endless-stats" },
    h("h3", {}, "∞ 无尽模式 · Endless mode"),
    e.played === 0
      ? h("p", { class: "muted" }, "还没玩过。点棋盘上方的「∞ 无尽」开始。 Not played yet: tap ∞ Endless above the board.")
      : h("div", {},
          h("div", { class: "stat-row" },
            stat(e.played, "已玩 Played"), stat(`${Math.round((100 * e.won) / e.played)}%`, "胜率 Win %"),
            stat(e.currentRun, "连对 Run"), stat(e.bestRun, "最长 Best")),
          h("div", { class: "dist" }, ...e.dist.map((n, i) =>
            h("div", { class: "bar-row" }, h("span", {}, String(i + 1)),
              h("div", { class: `bar ${isEndless(game) && game.status === "won" && game.guesses.length === i + 1 ? "now" : ""}`, style: `width:${Math.max(8, (100 * n) / max)}%` }, String(n)))))),
  );
}

function openSettings() {
  const locked = game.guesses.length > 0;
  const box = h("input", { type: "checkbox", id: "hard", checked: game.hardMode, disabled: locked }) as HTMLInputElement;
  box.addEventListener("change", () => {
    game = setHardMode(game, box.checked);
    persist(game);
    store.saveSettings({ ...store.loadSettings(), hardMode: box.checked });
  });
  const cb = h("input", { type: "checkbox", id: "colorblind", checked: palette() === "cb" }) as HTMLInputElement;
  cb.addEventListener("change", () => {
    store.saveSettings({ ...store.loadSettings(), colorBlind: cb.checked });
    applyPalette();
  });
  dialogShell("settings", "⚙ 设置 · Settings",
    h("label", { class: "switch" }, box, " 困难模式 Hard mode"),
    h("p", { class: "muted" }, "确定的字必须保留：位置对的字留在原位，位置不对的字必须用上。 Characters in the right place must stay there; ones found elsewhere must be reused."),
    locked ? h("p", { class: "muted" }, "只能在第一次猜之前更改。 Can only be changed before the first guess.") : null,
    h("label", { class: "switch" }, cb, " 色盲模式 Colour-blind mode"),
    h("p", { class: "muted" }, "换用橙、天蓝、紫、灰，红绿色盲和蓝黄色盲都容易分辨，分享的表情也随之改变。 Uses orange, sky blue, purple and grey, which stay distinct for red-green and blue-yellow colour blindness; shared emoji change to match."),
    h("h3", {}, "关于 · About"),
    h("p", {}, h("a", { href: "about.html" }, "玩法例子、功能、数据来源与许可 · Rules, features, sources & licenses"), " · ",
      h("a", { href: "https://github.com/cghyzel/meiri-chengyu", target: "_blank", rel: "noopener" }, "GitHub")),
    h("p", { class: "muted" }, "作者 · Made by ", h("a", { href: "https://cghyzel.github.io/" }, "Chris Ghyzel")),
  );
}

function openHelp() { // R-61: the dialog holds only the tutorial
  const dlg = document.getElementById("help") as HTMLDialogElement;
  const view = tutorialView(() => { dlg.close(); ($("#guess-input") as HTMLInputElement).focus(); });
  dialogShell("help", "玩法 · How to play", view.el);
  dlg.onkeydown = view.onKey;
}

// ---------------------------------------------------------------- boot
async function boot() {
  try {
    const [words, ans, chars] = await Promise.all([
      loadJson<string[]>("words.json"), loadJson<AnswerIdiom[]>("answers.json"), loadJson<Chars>("chars.json"),
    ]);
    dict = { words: new Set(words), chars };
    answers = ans;
    idiomByWord = new Map(ans.map((a) => [a.word, a]));
  } catch (err) {
    fill($("main"), h("p", { class: "warn" }, `数据加载失败 · Could not load data: ${String(err)}`));
    return;
  }
  startDay(currentDate());
  render();

  const input = $("#guess-input") as HTMLInputElement;
  $("#guess-form").addEventListener("submit", onSubmit);
  // R-10: Enter while the IME is composing confirms the IME, not the guess.
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.isComposing || e.keyCode === 229)) e.preventDefault();
  });
  input.addEventListener("focus", checkRollover);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && checkRollover());

  const open: Record<string, () => void> = {
    journal: () => openJournal(), stats: openStats, settings: openSettings, help: openHelp, history: () => openHistory(),
  };
  // R-79: Daily always opens today's puzzle (also from the archive); Endless resumes or starts endless.
  $("#mode-daily").addEventListener("click", () => { checkRollover(); openPuzzle(today); });
  $("#mode-endless").addEventListener("click", () => { if (!isEndless(game)) openEndless(); });
  document.querySelectorAll<HTMLElement>("[data-open]").forEach((b) =>
    b.addEventListener("click", () => open[b.dataset.open!]()));
  $("#show-result").addEventListener("click", openResult);
  $("#next-endless").addEventListener("click", openEndless);
  document.querySelectorAll("dialog").forEach((d) =>
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

  if (!localStorage.getItem("chengyu:v1:seen-help")) {
    localStorage.setItem("chengyu:v1:seen-help", "1");
    openHelp();
  } else input.focus();
}

boot();
