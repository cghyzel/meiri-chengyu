export type TileState = "exact" | "elsewhere" | "shared" | "absent";

export type AnswerIdiom = {
  word: string;
  pinyin: string;
  meaningEn: string;
  meaningZh?: string;
  example: string;
};

export type CharInfo = { radical: string; components: string[] };
export type Chars = Record<string, CharInfo>;

export type Guess = {
  word: string;
  tiles: TileState[];
  /** Components shared with the answer character, per position (R-18). */
  shared: string[][];
};

export type Hint = "meaning" | "radical";

export type Game = {
  puzzleNo: number;
  date: string;
  answer: string;
  hardMode: boolean;
  guesses: Guess[];
  hintsOpened: Hint[];
  status: "playing" | "won" | "lost";
};

export type Rejection = {
  reason: "length" | "notIdiom" | "duplicate" | "hardMode" | "over";
  message: string;
};

/** Everything the rules need to know about the word data. */
export type Dictionary = {
  words: ReadonlySet<string>;
  chars: Chars;
};

/** R-45: shape of every file in public/data — licence and attribution travel with the data. */
export type DataLicense = {
  spdx: string;
  url?: string;
  attribution: string[];
  changes: string;
  notice: string;
};
export type DataFile<T> = { license: DataLicense; data: T };
