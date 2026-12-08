import type { Origin } from "../../src/core/types";

/**
 * R-49: turns a raw chinese-xinhua `derivation` into { source, quote }.
 *
 * The scraped data lost the colon and opening quotation mark, e.g.
 *   清·吴敬梓《儒林外史》第四回上司访知，见世叔一丝不苟，升迁就在指日。”
 * becomes
 *   { source: "清·吴敬梓《儒林外史》第四回", quote: "“上司访知，见世叔一丝不苟，升迁就在指日。”" }
 *
 * Only the first citation is kept when several are chained. Entries without a 《work》 title — "无", or
 * cross-references such as "见鼻孔撩天”" / "参见…" — have no usable origin and return undefined.
 */
const NUM = "[一二三四五六七八九十百千零〇两\\d]+";
const SOURCE = new RegExp(
  `^((?:[^《》“”]{0,24})《[^》]+》(?:(?:第${NUM}[回章折出篇节首]|卷${NUM}(?:上|下)?))?(?:[诗词赋])?)`,
);

export function parseDerivation(raw: string | undefined): Origin | undefined {
  let text = (raw ?? "").trim();
  if (!text || text === "无") return undefined;
  text = text.replace(/^语出/, "");
  const m = SOURCE.exec(text);
  if (!m) return undefined;

  const source = m[1].trim();
  const rest = text.slice(m[1].length);
  // The quotation runs up to the first stray closing mark; anything after it is a second citation.
  const end = rest.indexOf("”");
  const body = (end >= 0 ? rest.slice(0, end) : rest).replace(/^[：:，,\s]+/, "").trim();
  return body ? { source, quote: `“${body}”` } : { source };
}
