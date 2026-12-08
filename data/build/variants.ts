/** Component normalisation (design: "Components"). Radical variants map to their full form. */
export const VARIANTS: Record<string, string> = {
  氵: "水", 氺: "水", 忄: "心", 㣺: "心", 扌: "手", 亻: "人", 讠: "言", 訁: "言",
  钅: "金", 釒: "金", 饣: "食", 飠: "食", 纟: "糸", 糹: "糸", 灬: "火", 礻: "示",
  衤: "衣", 犭: "犬", 刂: "刀", "⺮": "竹", 艹: "艸", 罒: "网", 冖: "冖", 阝: "阜",
  "⺌": "小", "⺍": "小", 王: "王", 爫: "爪", 牜: "牛", 𧾷: "足", 虍: "虎", 彐: "彐",
  "⺈": "刀", 攵: "攴", 歺: "歹", 疒: "疒", 罓: "网", 耂: "老", 覀: "西", 龵: "手",
};

/** R-15: single strokes are never meaningful components. */
const STROKES = new Set(["一", "丨", "丿", "丶", "乙", "亅", "乚", "𠃌", "乛", "⺀", "ㇾ", "㇏", "乀", "乁"]);

/**
 * Tiny structural pieces that occur in so many characters that sharing them says nothing
 * (decision T-06: they made 13% of random character pairs count as "shared").
 */
const TRIVIAL = new Set([..."冂十八二丷亠冖厶丆𠂉卜匕几儿乂⺊丁七九入勹凵匚卩廾夂丂丄丅亼冫冂龴丩亅𠂇𠂆"]);

export function normaliseComponent(c: string): string {
  return VARIANTS[c] ?? c;
}

export function isStroke(c: string): boolean {
  const cp = c.codePointAt(0)!;
  return STROKES.has(c) || TRIVIAL.has(c) || (cp >= 0x31c0 && cp <= 0x31ef);
}
