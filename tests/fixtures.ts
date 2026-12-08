import { readFileSync } from "node:fs";
import type { AnswerIdiom, Chars, DataFile, Dictionary } from "../src/core/types";

export const loadFile = <T>(name: string): DataFile<T> => JSON.parse(readFileSync(`public/data/${name}`, "utf8"));
const load = <T>(name: string): T => loadFile<T>(name).data;

export const words: string[] = load("words.json");
export const answers: AnswerIdiom[] = load("answers.json");
export const chars: Chars = load("chars.json");
export const dict: Dictionary = { words: new Set(words), chars };
