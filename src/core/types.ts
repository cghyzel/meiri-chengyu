export type TileState = "exact" | "elsewhere" | "shared" | "absent";

export type AnswerIdiom = {
  word: string;
  pinyin: string;
  meaningEn: string;
  meaningZh?: string;
  example: string;
  origin?: Origin;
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

export type GameMode = "daily" | "archive" | "endless";

export type Game = {
  puzzleNo: number;
  date: string;
  answer: string;
  hardMode: boolean;
  guesses: Guess[];
  hintsOpened: Hint[];
  status: "playing" | "won" | "lost";
  /** R-52: "archive" when played after its own date. Missing in saves from before history existed → daily. */
  mode?: GameMode;
  /** R-54, R-70: ended with "give up" (status is then "lost"). */
  gaveUp?: boolean;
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

/** R-45: shape of every file in public/data — license and attribution travel with the data. */
export type DataLicense = {
  spdx: string;
  url?: string;
  attribution: string[];
  changes: string;
  notice: string;
};
export type DataFile<T> = { license: DataLicense; data: T };

/** R-48, R-49: where an idiom comes from. */
export type Origin = { source: string; quote?: string };
