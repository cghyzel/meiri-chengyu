/**
 * Difficulty simulation: how often does a simulated player solve the puzzle in six guesses, for different numbers
 * of starting hints? Run: npx tsx data/analysis/difficulty.ts [samples]
 *
 * Players (all know every character's components perfectly, and the answer idiom is always in their vocabulary):
 *  - "ideal": guesses a random idiom from its vocabulary that is consistent with ALL feedback so far
 *    (tile colours, shared components, ruled-out components, starting hints, radical hint). An upper bound.
 *  - "casual": only keeps what the panel shows as positive facts (exact characters, characters found elsewhere,
 *    known components incl. starting hints, radical hint); ignores grey tiles and ruled-out components, and never
 *    repeats a guess. Closer to a person playing quickly.
 *  - "recall": a person limited by memory, not logic. Each turn they can only guess idioms they manage to recall;
 *    clues make recall easier. An idiom consistent with the positive facts is recalled this turn with probability
 *      known character in its position (green)  → pChar
 *      known character, position unknown (amber) → pChar × 0.6
 *      known component in a position             → pComp (think of characters with that part, then idioms)
 *      no clue                                   → pFree
 *    and each further matching clue is another independent chance (1 − Π(1 − p)). If nothing comes to mind they guess any idiom that keeps their greens.
 *    Three memory settings bracket a strong learner: low / mid / high.
 * Vocabularies: the 4,051 answer idioms ("common") or all 29,502 dictionary idioms ("all").
 * Hint levels: k starting components (as R-75, extended past two), or k whole characters revealed.
 * The meaning hint (after guess 3) is not modelled: a person would use it, so real results are somewhat better.
 */
import { readFileSync } from "node:fs";
import { MAX_GUESSES, newGame, submit } from "../../src/core/game";
import { startingHints } from "../../src/core/parts";
import { mulberry32 } from "../../src/core/random";
import { score } from "../../src/core/score";
import type { Chars, Dictionary, Guess } from "../../src/core/types";

const load = <T>(f: string): T => JSON.parse(readFileSync(`public/data/${f}`, "utf8")).data;
const words: string[] = load("words.json");
const answers: string[] = load<{ word: string }[]>("answers.json").map((a) => a.word);
const chars: Chars = load("chars.json");
const dict: Dictionary = { words: new Set(words), chars };
const comps = (ch: string) => chars[ch]?.components ?? [];

type Hints = { parts: { position: number; part: string }[]; revealed: { position: number; ch: string }[] };
type Memory = { pChar: number; pComp: number; pFree: number };
const MEMORY: Record<string, Memory> = {
  low: { pChar: 0.3, pComp: 0.03, pFree: 0.003 },
  mid: { pChar: 0.5, pComp: 0.08, pFree: 0.01 },
  high: { pChar: 0.8, pComp: 0.2, pFree: 0.03 },
};
type Player = "ideal" | "casual" | `recall-${keyof typeof MEMORY & string}`;

function hintsFor(answer: string, kind: "parts" | "chars", k: number, rand: () => number): Hints {
  if (kind === "parts") return { parts: k ? startingHints(answer, chars, k) : [], revealed: [] };
  const pos = [0, 1, 2, 3].sort(() => rand() - 0.5).slice(0, k);
  return { parts: [], revealed: pos.map((p) => ({ position: p, ch: [...answer][p] })) };
}

function consistentStart(w: string, h: Hints): boolean {
  const c = [...w];
  return h.parts.every((x) => comps(c[x.position]).includes(x.part)) && h.revealed.every((x) => c[x.position] === x.ch);
}

/** Exact consistency: the candidate would have produced exactly this feedback. */
function idealOk(w: string, g: Guess): boolean {
  const s = score(g.word, w, chars);
  for (let i = 0; i < 4; i++) {
    if (s.tiles[i] !== g.tiles[i]) return false;
    if (s.shared[i].join() !== g.shared[i].join()) return false;
  }
  return true;
}

/** Only positive facts, as the panel shows them. */
function casualOk(w: string, g: Guess): boolean {
  const c = [...w];
  return [...g.word].every((ch, i) => {
    const t = g.tiles[i];
    if (t === "exact") return c[i] === ch;
    if (t === "elsewhere") return c.includes(ch) && c[i] !== ch;
    if (t === "shared") return g.shared[i].every((p) => comps(c[i]).includes(p));
    return true;
  });
}

/** Facts the player holds, for cue-based recall. */
type Facts = { green: Map<number, string>; amber: Set<string>; parts: { position: number; part: string }[] };

function recallProb(w: string, f: Facts, m: Memory): number {
  // every clue the idiom matches is another route to it in memory: 1 − Π(1 − p)
  const c = [...w];
  let miss = 1 - m.pFree;
  for (const [i, ch] of f.green) if (c[i] === ch) miss *= 1 - m.pChar;
  for (const ch of f.amber) if (c.includes(ch)) miss *= 1 - m.pChar * 0.6;
  for (const x of f.parts) if (comps(c[x.position]).includes(x.part)) miss *= 1 - m.pComp;
  return 1 - miss;
}

function play(answer: string, vocab: readonly string[], player: Player, h: Hints, rand: () => number): number {
  let cands = vocab.filter((w) => consistentStart(w, h));
  if (!cands.includes(answer)) cands.push(answer);
  let game = newGame(1, "2026-12-09", answer);
  const ok = player === "ideal" ? idealOk : casualOk;
  const memory = player.startsWith("recall-") ? MEMORY[player.slice(7)] : null;
  const facts: Facts = { green: new Map(h.revealed.map((x) => [x.position, x.ch])), amber: new Set(), parts: [...h.parts] };
  for (let turn = 1; turn <= MAX_GUESSES; turn++) {
    const tried = new Set(game.guesses.map((g) => g.word));
    let pool = cands.filter((w) => !tried.has(w));
    if (memory) {
      const recalled = pool.filter((w) => rand() < recallProb(w, facts, memory));
      pool = recalled.length ? recalled
        : vocab.filter((w) => !tried.has(w) && [...facts.green].every(([i, ch]) => [...w][i] === ch));
      if (!pool.length) pool = vocab.filter((w) => !tried.has(w));
    }
    const guess = pool[Math.floor(rand() * pool.length)];
    const r = submit(game, guess, dict);
    if (!r.ok) throw new Error(`${guess}: ${r.rejection.reason}`);
    game = r.game;
    if (game.status === "won") return turn;
    const last = game.guesses.at(-1)!;
    cands = cands.filter((w) => ok(w, last));
    [...last.word].forEach((ch, i) => {
      if (last.tiles[i] === "exact") facts.green.set(i, ch);
      else if (last.tiles[i] === "elsewhere") facts.amber.add(ch);
      else if (last.tiles[i] === "shared") for (const p of last.shared[i]) facts.parts.push({ position: i, part: p });
    });
    if (turn === 5) { // radical hint (R-20): left-most answer character not yet exact
      const i = [0, 1, 2, 3].find((p) => !game.guesses.some((g) => g.tiles[p] === "exact"));
      if (i !== undefined) { const rad = chars[[...answer][i]]?.radical; cands = cands.filter((w) => chars[[...w][i]]?.radical === rad); }
    }
  }
  return 0;
}

const N = Number(process.argv[2] ?? 300);
const rand = mulberry32(2026);
const sample = Array.from({ length: N }, () => answers[Math.floor(rand() * answers.length)]);
const vocabs = { common: answers, all: words.filter((w) => [...w].length === 4) };
const levels: ["parts" | "chars", number][] = [["parts", 0], ["parts", 1], ["parts", 2], ["parts", 3], ["parts", 4], ["parts", 5], ["parts", 6], ["chars", 1], ["chars", 2]];

console.log(`samples per cell: ${N}\n`);
console.log("player      vocab   hints        solved  avg guesses (solved)");
const players = (process.argv[3]?.split(",") ?? ["ideal", "casual", "recall-low", "recall-mid", "recall-high"]) as Player[];
for (const player of players) {
  for (const [vname, vocab] of Object.entries(vocabs)) {
    for (const [kind, k] of levels) {
      const r = mulberry32(k * 31 + (kind === "chars" ? 7 : 0));
      const res = sample.map((a) => play(a, vocab, player, hintsFor(a, kind, k, r), r));
      const won = res.filter((x) => x > 0);
      const label = kind === "parts" ? `${k} 部件` : `${k} 字`;
      console.log(`${player.padEnd(11)} ${vname.padEnd(7)} ${label.padEnd(12)} ${(100 * won.length / N).toFixed(0).padStart(4)}%   ${(won.reduce((s, x) => s + x, 0) / Math.max(1, won.length)).toFixed(2)}`);
    }
  }
}
