/**
 * Builds public/data/*.json from the raw sources (T-05, T-06, T-07).
 *
 * Usage: RAW_DIR=<folder with idiom.json, dictionary.txt, cedict_ts.u8> npm run data
 *   idiom.json     https://github.com/pwxcoo/chinese-xinhua (MIT)
 *   dictionary.txt https://github.com/skishore/makemeahanzi (LGPL-3.0)
 *   cedict_ts.u8   https://www.mdbg.net/chinese/dictionary?page=cedict (CC BY-SA 4.0)
 *   jieba-dict.txt https://github.com/fxsjy/jieba/blob/master/jieba/dict.txt (MIT) — word frequencies
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { normaliseComponent, isStroke } from "./variants";
import { parseDerivation } from "./origin";
import { weightedShuffle } from "../../src/core/random";
import type { AnswerIdiom, CharInfo, DataFile } from "../../src/core/types";

const RAW = process.env.RAW_DIR ?? "data/raw";
const OUT = "public/data";
const SHUFFLE_SEED = 20261208;
const HAN4 = /^\p{Script=Han}{4}$/u;

type XinhuaIdiom = { word: string; pinyin: string; explanation?: string; example?: string; derivation?: string };
type HanziEntry = { character: string; decomposition: string; radical: string };

// --- sources -------------------------------------------------------------
const xinhua: XinhuaIdiom[] = JSON.parse(readFileSync(join(RAW, "idiom.json"), "utf8"));

const hanzi = new Map<string, HanziEntry>();
for (const line of readFileSync(join(RAW, "dictionary.txt"), "utf8").split("\n")) {
  if (!line.trim()) continue;
  const e = JSON.parse(line) as HanziEntry;
  hanzi.set(e.character, e);
}

const cedict = new Map<string, string>();
for (const line of readFileSync(join(RAW, "cedict_ts.u8"), "utf8").split("\n")) {
  if (line.startsWith("#")) continue;
  const m = /^\S+ (\S+) \[[^\]]*\] \/(.*)\/\s*$/.exec(line);
  if (!m || !HAN4.test(m[1]) || cedict.has(m[1])) continue;
  const defs = m[2]
    .split("/")
    .map((d) => d.replace(/\(idiom\)/g, "").trim())
    .filter((d) => d && !/^(see |variant of |CL:|also written)/i.test(d));
  if (defs.length) cedict.set(m[1], defs.slice(0, 3).join("; "));
}

const frequency = new Map<string, number>();
for (const line of readFileSync(join(RAW, "jieba-dict.txt"), "utf8").split("\n")) {
  const [w, n] = line.split(" ");
  if (w && HAN4.test(w)) frequency.set(w, Number(n) || 0);
}

/** R-39: square-root damping so very common idioms lead without crowding out the rest. */
export function idiomWeight(word: string): number {
  return Math.sqrt((frequency.get(word) ?? 0) + 1);
}

// --- characters & components (R-14, R-15) ----------------------------------
const IDS_OPERATOR = /[⿰-⿿]/u;

function directParts(ch: string): string[] {
  const dec = hanzi.get(ch)?.decomposition ?? "";
  return [...dec].filter((c) => !IDS_OPERATOR.test(c) && c !== "？" && c !== ch);
}

function components(ch: string): string[] {
  const set = new Set<string>([ch]);
  const radical = hanzi.get(ch)?.radical;
  if (radical) set.add(radical);
  for (const p of directParts(ch)) {
    set.add(p);
    for (const q of directParts(p)) set.add(q); // two levels deep
  }
  const out = new Set<string>();
  for (const c of set) {
    const n = normaliseComponent(c);
    if (!isStroke(n)) out.add(n);
  }
  return [...out].sort();
}

// --- idioms ----------------------------------------------------------------
const seen = new Set<string>();
const words: string[] = [];
const candidates: AnswerIdiom[] = [];

function cleanExample(ex: string | undefined, word: string): string | undefined {
  if (!ex) return undefined;
  const [body, src] = ex.split("★");
  const text = body.replace(/～/g, word).trim();
  if (text.length < 6 || !text.includes(word)) return undefined;
  return src ? `${text}（${src.trim()}）` : text;
}

for (const x of xinhua) {
  const word = x.word?.trim();
  if (!word || !HAN4.test(word) || seen.has(word)) continue;
  seen.add(word);
  words.push(word);

  const meaningEn = cedict.get(word);
  const example = cleanExample(x.example, word);
  const charsKnown = [...word].every((c) => hanzi.has(c));
  if (meaningEn && example && charsKnown) {
    candidates.push({
      word,
      pinyin: x.pinyin.trim(),
      meaningEn,
      meaningZh: x.explanation?.trim() || undefined,
      example,
      origin: parseDerivation(x.derivation),
    });
  }
}
words.sort();

const chars: Record<string, CharInfo> = {};
for (const w of words)
  for (const c of w)
    if (!chars[c]) chars[c] = { radical: normaliseComponent(hanzi.get(c)?.radical ?? c), components: components(c) };

const answers = weightedShuffle(candidates, (a) => idiomWeight(a.word), SHUFFLE_SEED);

// R-45: every data file carries its own licence and attribution, so a copy of one file on its own is still compliant.
const NOTICE_URL = "https://cghyzel.github.io/meiri-chengyu/licenses/NOTICE.txt";
const XINHUA = "chinese-xinhua data/idiom.json, Copyright (c) 2018 PWXCOO, MIT License, https://github.com/pwxcoo/chinese-xinhua";

const wordsFile: DataFile<string[]> = {
  license: {
    spdx: "MIT",
    attribution: [XINHUA],
    changes: "Four-character entries only, sorted.",
    notice: NOTICE_URL,
  },
  data: words,
};
const answersFile: DataFile<AnswerIdiom[]> = {
  license: {
    spdx: "CC-BY-SA-4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    attribution: [
      "English meanings: CC-CEDICT, published by MDBG (https://www.mdbg.net/chinese/dictionary?page=cc-cedict), based on CEDICT, Copyright (C) 1997, 1998 Paul Andrew Denisowski. Licensed under CC BY-SA 4.0.",
      `Idioms, pinyin, Chinese explanations, examples: ${XINHUA}.`,
    ],
    changes:
      "Adapted by cghyzel: CC-CEDICT entries reduced to the first three senses with '(idiom)' tags and cross-references removed; xinhua examples have '～' replaced by the idiom; origins split from xinhua derivations into source and quotation with quotation marks restored; entries ordered by a frequency-weighted shuffle. This adaptation is licensed under CC BY-SA 4.0 and provided as is, without warranties.",
    notice: NOTICE_URL,
  },
  data: answers,
};
const charsFile: DataFile<Record<string, CharInfo>> = {
  license: {
    spdx: "LGPL-3.0-or-later",
    url: "https://www.gnu.org/licenses/lgpl-3.0.html",
    attribution: [
      "Make Me a Hanzi dictionary.txt by Shaunak Kishore and contributors (https://github.com/skishore/makemeahanzi), derived from Unihan and CJKlib. LGPL-3.0-or-later.",
    ],
    changes:
      "Modified by cghyzel with data/build/build.ts: two-level component expansion, radical and self added, variant forms merged, single strokes and tiny structural pieces removed; other fields dropped. Source form: the unmodified dictionary.txt (URL above) plus the build script at https://github.com/cghyzel/meiri-chengyu/tree/main/data/build.",
    notice: NOTICE_URL,
  },
  data: chars,
};

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "words.json"), JSON.stringify(wordsFile));
writeFileSync(join(OUT, "answers.json"), JSON.stringify(answersFile));
writeFileSync(join(OUT, "chars.json"), JSON.stringify(charsFile));

const covered = candidates.filter((a) => frequency.has(a.word)).length;
console.log(`frequency known for ${covered}/${candidates.length} answers; first 10: ${answers.slice(0, 10).map((a) => a.word).join(" ")}`);
console.log(`words: ${words.length}, answers: ${answers.length}, chars: ${Object.keys(chars).length}`);
