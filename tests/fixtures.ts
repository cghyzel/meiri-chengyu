import { readFileSync } from "node:fs";
import type { AnswerIdiom, Chars, Dictionary } from "../src/core/types";

const load = <T>(name: string): T => JSON.parse(readFileSync(`public/data/${name}`, "utf8"));

export const words: string[] = load("words.json");
export const answers: AnswerIdiom[] = load("answers.json");
export const chars: Chars = load("chars.json");
export const dict: Dictionary = { words: new Set(words), chars };
