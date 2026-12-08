import { describe, expect, it } from "vitest";
import { parseDerivation } from "../data/build/origin";
import { answers } from "./fixtures";

describe("origin", () => {
  it("R-49: splits source and quotation and restores the opening quote", () => {
    expect(parseDerivation("《史记·管晏列传》意气扬扬，甚自得也。”")).toEqual({
      source: "《史记·管晏列传》", quote: "“意气扬扬，甚自得也。”",
    });
  });

  it("R-49: keeps chapter, scroll and poem markers in the source", () => {
    expect(parseDerivation("清·吴敬梓《儒林外史》第四回上司访知，升迁就在指日。”")!.source).toBe("清·吴敬梓《儒林外史》第四回");
    expect(parseDerivation("清·纪昀《阅微草堂笔记》卷十四此罪至重。”")!.source).toBe("清·纪昀《阅微草堂笔记》卷十四");
    expect(parseDerivation("唐·刘商《胡茄十八拍》诗天翻地覆谁得知。”")).toEqual({
      source: "唐·刘商《胡茄十八拍》诗", quote: "“天翻地覆谁得知。”",
    });
  });

  it("R-49: strips 语出 and keeps only the first of several citations", () => {
    expect(parseDerivation("语出《后汉书·袁绍传》是以远近狐疑。”唐·某《某》诗另一句。”")).toEqual({
      source: "《后汉书·袁绍传》", quote: "“是以远近狐疑。”",
    });
  });

  it("R-49: no usable origin for empty, 无 or cross-references", () => {
    for (const raw of ["", "无", "见鼻孔撩天”。", "参见保残守缺”。", undefined]) expect(parseDerivation(raw)).toBeUndefined();
  });

  it("R-48: most answers have an origin, and quotations are balanced", () => {
    const withOrigin = answers.filter((a) => a.origin);
    expect(withOrigin.length / answers.length).toBeGreaterThan(0.9);
    for (const a of withOrigin) {
      expect(a.origin!.source).toMatch(/《.+》/);
      if (a.origin!.quote) expect(a.origin!.quote).toMatch(/^“[^”]+”$/);
    }
  });
});
