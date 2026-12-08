import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { licensesPlugin } from "../data/build/licenses-plugin";
import { loadFile } from "./fixtures";

const read = (p: string) => readFileSync(p, "utf8");
const notice = read("NOTICE");
const html = read("index.html");
const main = read("src/main.ts");
const llms = read("public/llms.txt");

const REQUIRED_TEXTS: Record<string, RegExp> = {
  "LICENSES/GPL-3.0.txt": /GNU GENERAL PUBLIC LICENSE\s+Version 3/,
  "LICENSES/LGPL-3.0.txt": /GNU LESSER GENERAL PUBLIC LICENSE\s+Version 3/,
  "LICENSES/CC-BY-SA-4.0.txt": /Attribution-ShareAlike 4\.0 International/,
  "LICENSES/MIT-chinese-xinhua.txt": /Copyright \(c\) 2018 PWXCOO/,
  "LICENSES/MIT-jieba.txt": /Copyright \(c\) 2013 Sun Junyi/,
  "LICENSES/MIT-workbox.txt": /Copyright 2018 Google LLC/,
  "LICENSES/MIT-vite.txt": /VoidZero Inc\. and Vite contributors/,
  "LICENSES/MIT-vite-plugin-pwa.txt": /Anthony Fu/,
};

describe("licensing", () => {
  it("R-45: LICENSE is the plain MIT text (so GitHub detects it)", () => {
    const lic = read("LICENSE");
    expect(lic.startsWith("MIT License\n\nCopyright (c) 2026 cghyzel")).toBe(true);
    expect(lic.trimEnd().endsWith("SOFTWARE.")).toBe(true);
  });

  it("R-45: full licence texts are in LICENSES/", () => {
    for (const [file, marker] of Object.entries(REQUIRED_TEXTS)) {
      expect(existsSync(file), file).toBe(true);
      expect(read(file), file).toMatch(marker);
    }
  });

  it("R-45: NOTICE credits every source with copyright, licence and changes", () => {
    for (const s of [
      "MDBG", "Paul Andrew Denisowski", "https://creativecommons.org/licenses/by-sa/4.0/",
      "Shaunak Kishore", "LGPL-3.0", "GPL-3.0.txt", "Copyright (c) 2018 PWXCOO", "Copyright (c) 2013 Sun Junyi",
      "Copyright 2018 Google LLC", "Vite contributors", "Anthony Fu",
    ]) expect(notice, s).toContain(s);
    expect(notice.match(/^Changes:/gm)?.length).toBeGreaterThanOrEqual(3); // CC-CEDICT, Make Me a Hanzi, xinhua
    expect(notice).toMatch(/ShareAlike/);
  });

  it("R-45: the build publishes LICENSE, NOTICE and every LICENSES/ file under /licenses/", () => {
    const emitted = new Map<string, string>();
    const plugin = licensesPlugin();
    const ctx = { emitFile: (f: { fileName: string; source: string }) => emitted.set(f.fileName, f.source) };
    (plugin.generateBundle as unknown as (this: typeof ctx) => void).call(ctx);
    expect(emitted.get("licenses/NOTICE.txt")).toBe(notice);
    expect(emitted.get("licenses/LICENSE.txt")).toBe(read("LICENSE"));
    for (const file of Object.keys(REQUIRED_TEXTS))
      expect(emitted.has(`licenses/${file.replace("LICENSES/", "")}`), file).toBe(true);
    const index = emitted.get("licenses/index.html")!;
    expect(index).toContain('href="NOTICE.txt"');
  });

  it("R-46: every data file carries its licence, attribution, changes and notice link", () => {
    const expected = { "words.json": "MIT", "answers.json": "CC-BY-SA-4.0", "chars.json": "LGPL-3.0-or-later" };
    for (const [file, spdx] of Object.entries(expected)) {
      const { license, data } = loadFile<unknown>(file);
      expect(license.spdx, file).toBe(spdx);
      expect(license.attribution.length, file).toBeGreaterThan(0);
      expect(license.changes.length, file).toBeGreaterThan(10);
      expect(license.notice).toBe("https://cghyzel.github.io/meiri-chengyu/licenses/NOTICE.txt");
      expect(data).toBeTruthy();
    }
    expect(loadFile("answers.json").license.attribution.join(" ")).toMatch(/MDBG.*Denisowski/);
  });

  it("R-47: page, About dialog and llms.txt credit authors, link licences and say modified", () => {
    expect(html).toContain('href="https://creativecommons.org/licenses/by-sa/4.0/"');
    expect(html).toContain('href="https://www.gnu.org/licenses/lgpl-3.0.html"');
    expect(html).toMatch(/Paul Andrew Denisowski/);
    expect(html).toMatch(/Adapted/);
    expect(html).toMatch(/modified/);
    expect(html).toContain('href="licenses/"');
    expect(main).toMatch(/Denisowski/);
    expect(main).toMatch(/licenses\//);
    expect(main).toMatch(/有改动/);
    expect(llms).toContain("/licenses/");
    expect(llms).toMatch(/Denisowski/);
  });
});
