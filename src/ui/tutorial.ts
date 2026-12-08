import type { TileState } from "../core/types";
import { h } from "./dom";

type Row = { word: string; tiles?: TileState[] };
export type TutorialStep = {
  rows: Row[];
  /** Tile indexes in the last row to highlight; the others are dimmed. Empty = no highlight. */
  focus: number[];
  zh: string;
  en: string;
  note?: string;
};

const ANSWER = "一片冰心";
const GUESS: Row = { word: "一门心思", tiles: ["exact", "absent", "elsewhere", "shared"] };
const SOLVED: Row = { word: ANSWER, tiles: ["exact", "exact", "exact", "exact"] };

/** R-61, R-62: one worked example; tiles are checked against score() in tests/tutorial.test.ts. */
export const TUTORIAL = {
  answer: ANSWER,
  guess: GUESS,
  steps: [
    {
      rows: [{ word: GUESS.word }],
      focus: [],
      zh: "每天猜一个四字成语，有六次机会。用你自己的输入法输入一个真实的成语，比如「一门心思」，然后按「猜」。",
      en: "Guess today's four-character idiom in six tries. Type any real idiom with your own input method, then press 猜.",
    },
    {
      rows: [GUESS], focus: [0],
      zh: "「一」字对，位置也对。",
      en: "一 is in the answer, in this exact place.",
    },
    {
      rows: [GUESS], focus: [2],
      zh: "「心」在答案里，但在别的位置。",
      en: "心 is in the answer, but in another place.",
    },
    {
      rows: [GUESS], focus: [3],
      zh: "「思」不在答案里，但和答案这个位置的字有共同部件「心」。",
      en: "思 is not in the answer, but it shares a component (部件), 心, with the answer's character in this place.",
      note: "思 = 田 + 心",
    },
    {
      rows: [GUESS], focus: [1],
      zh: "「门」都不是：不在答案里，也没有共同部件。",
      en: "门 is none of these: not in the answer and no shared component.",
    },
    {
      rows: [GUESS, SOLVED], focus: [0, 1, 2, 3],
      zh: "答案是「一片冰心」！第3次后可看英文释义，第5次后可看部首。猜完后看例句和出处，再写一个自己的句子。",
      en: "The answer was 一片冰心. Hints unlock after guesses 3 and 5. Afterwards, read the example and origin, then write your own sentence.",
    },
  ] satisfies TutorialStep[],
};

/** The step-by-step tutorial; `onDone` runs when the player presses Start on the last step. */
export function tutorialView(onDone: () => void) {
  const root = h("div", { class: "tutorial" });
  let i = 0;

  const tile = (ch: string, state: TileState | undefined, dim: boolean) =>
    h("span", { class: ["tile", "mini", state ?? "typed", dim ? "dim" : ""].join(" ").trim() }, h("span", { class: "ch" }, ch));

  const render = () => {
    const step: TutorialStep = TUTORIAL.steps[i];
    const last = i === TUTORIAL.steps.length - 1;
    const parts: (Node | null)[] = [
      h("div", { class: "tut-board", "aria-hidden": "true" },
        ...step.rows.map((row, r) => {
          const isLast = r === step.rows.length - 1;
          return h("div", { class: "tut-row" },
            ...[...row.word].map((ch, k) =>
              tile(ch, row.tiles?.[k], isLast && step.focus.length > 0 && !step.focus.includes(k))));
        })),
      step.note ? h("p", { class: "tut-note" }, step.note) : null,
      h("p", { class: "tut-text" }, step.zh),
      h("p", { class: "tut-text muted", lang: "en" }, step.en),
      h("div", { class: "tut-nav" },
        h("button", { type: "button", class: "tut-back", disabled: i === 0, onclick: () => go(-1) }, "← 上一步"),
        h("span", { class: "tut-dots", "aria-label": `${i + 1} / ${TUTORIAL.steps.length}` },
          ...TUTORIAL.steps.map((_, k) => h("span", { class: k === i ? "dot on" : "dot" }))),
        last
          ? h("button", { type: "button", class: "tut-next primary", onclick: onDone }, "开始 Start")
          : h("button", { type: "button", class: "tut-next primary", onclick: () => go(1) }, "下一步 →")),
    ];
    root.replaceChildren(...parts.filter((p): p is Node => p !== null));
  };
  const go = (d: number) => {
    i = Math.min(TUTORIAL.steps.length - 1, Math.max(0, i + d));
    render();
    root.querySelector<HTMLButtonElement>(".tut-next")?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };

  render();
  return { el: root, onKey };
}
