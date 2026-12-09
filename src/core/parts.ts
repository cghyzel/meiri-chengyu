import { mulberry32 } from "./random";
import type { Chars, Game } from "./types";

export type StartingHint = { position: number; part: string };
export type KnownPart = { part: string; start: boolean };
export type KnownPosition = { solved?: string; parts: KnownPart[] };
export type KnownParts = { positions: KnownPosition[]; elsewhere: string[] };

/** FNV-1a over UTF-16 code units: a stable seed from the answer. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** Components of an answer character that may be given away: never the character itself (R-75). */
function candidates(ch: string, chars: Chars): string[] {
  return (chars[ch]?.components ?? []).filter((c) => c !== ch);
}

/** R-75: up to `n` components of the answer, from different characters where possible; depends only on the answer. */
export function startingHints(answer: string, chars: Chars, n = 2): StartingHint[] {
  const rand = mulberry32(hash(answer));
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
  const pools = [...answer].map((ch) => candidates(ch, chars));
  const out: StartingHint[] = [];
  while (out.length < n) {
    const used = new Set(out.map((h) => h.position));
    const left = (i: number) => pools[i].filter((p) => !out.some((h) => h.position === i && h.part === p));
    let positions = pools.map((_, i) => i).filter((i) => !used.has(i) && left(i).length > 0);
    if (positions.length === 0) positions = pools.map((_, i) => i).filter((i) => left(i).length > 0);
    if (positions.length === 0) break;
    const position = pick(positions);
    out.push({ position, part: pick(left(position)) });
  }
  return out.sort((a, b) => a.position - b.position);
}

/** R-73, R-74: what the player knows about the answer so far, derived from the game (nothing stored). */
export function knownParts(game: Game, chars: Chars): KnownParts {
  const answer = [...game.answer];
  const positions: KnownPosition[] = answer.map(() => ({ parts: [] }));
  const add = (i: number, part: string, start: boolean) => {
    if (!positions[i].parts.some((p) => p.part === part)) positions[i].parts.push({ part, start });
  };
  for (const h of startingHints(game.answer, chars)) add(h.position, h.part, true);
  const elsewhere: string[] = [];
  for (const g of game.guesses) {
    [...g.word].forEach((ch, i) => {
      const t = g.tiles[i];
      if (t === "exact") positions[i].solved = answer[i];
      else if (t === "shared") for (const p of g.shared[i]) add(i, p, false);
      else if (t === "elsewhere" && !elsewhere.includes(ch)) elsewhere.push(ch);
    });
  }
  const placed = new Set(positions.map((p) => p.solved).filter(Boolean));
  return { positions, elsewhere: elsewhere.filter((ch) => !placed.has(ch)) };
}

/** Components are stored in their full form (design: Components); a few are shown in the form learners know. */
const DISPLAY: Record<string, string> = { 艸: "艹", 攴: "攵" };
export function displayPart(part: string): string {
  return DISPLAY[part] ?? part;
}
