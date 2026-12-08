import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shareOrCopy, type ShareEnv } from "../src/ui/share";

const named = (name: string) => Object.assign(new Error(name), { name });
const env = (over: Partial<ShareEnv>): ShareEnv => ({ legacyCopy: () => false, ...over });

describe("R-33: share never fails silently", () => {
  it("R-33: uses the share sheet when offered", async () => {
    let got = "";
    expect(await shareOrCopy("t", env({ share: async (t) => { got = t; } }))).toBe("shared");
    expect(got).toBe("t");
  });

  it("R-33: a cancelled share sheet is not an error and does not copy", async () => {
    let copied = false;
    const e = env({ share: async () => { throw named("AbortError"); }, writeClipboard: async () => { copied = true; } });
    expect(await shareOrCopy("t", e)).toBe("cancelled");
    expect(copied).toBe(false);
  });

  it("R-33: a failing share sheet falls back to the clipboard", async () => {
    const e = env({ share: async () => { throw named("NotAllowedError"); }, writeClipboard: async () => {} });
    expect(await shareOrCopy("t", e)).toBe("copied");
  });

  it("R-33: a blocked clipboard falls back to the legacy copy", async () => {
    const e = env({ writeClipboard: async () => { throw named("NotAllowedError"); }, legacyCopy: () => true });
    expect(await shareOrCopy("t", e)).toBe("copied");
  });

  it("R-33: when every route fails, the caller is told to show the text for manual copying", async () => {
    const e = env({ writeClipboard: async () => { throw named("NotAllowedError"); }, legacyCopy: () => { throw new Error("x"); } });
    expect(await shareOrCopy("t", e)).toBe("manual");
  });

  it("R-33: the confirmation is shown inside the result dialog, not the page toast behind it", () => {
    const main = readFileSync("src/main.ts", "utf8");
    const share = main.slice(main.indexOf("const share = async"), main.indexOf("const title ="));
    expect(share).toContain("shareStatus.textContent");
    expect(share).not.toMatch(/toast\(/);
  });
});
