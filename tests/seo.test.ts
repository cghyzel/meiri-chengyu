import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { answers } from "./fixtures";

const SITE = "https://cghyzel.github.io/meiri-chengyu/";
const html = readFileSync("index.html", "utf8");
const head = html.slice(0, html.indexOf("</head>"));
const llms = readFileSync("public/llms.txt", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const ogSvg = readFileSync("data/build/og-image.svg", "utf8");

const meta = (attr: "name" | "property", key: string) =>
  new RegExp(`<meta ${attr}="${key}" content="([^"]+)"`).exec(head)?.[1];

/** Text of the page without scripts and tags — roughly what a non-JS crawler sees. */
const visibleText = html
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/<[^>]+>/g, " ");

describe("discoverability", () => {
  it("R-40: title, description, canonical", () => {
    expect(/<title>[^<]*每日成语[^<]*Idiom[^<]*<\/title>/.test(head)).toBe(true);
    const desc = meta("name", "description")!;
    expect(desc.length).toBeGreaterThan(80);
    expect(desc).toMatch(/成语/);
    expect(desc).toMatch(/Chinese/);
    expect(head).toContain(`<link rel="canonical" href="${SITE}" />`);
  });

  it("R-40: Open Graph and Twitter tags use absolute URLs and a 1200×630 image", () => {
    for (const k of ["og:title", "og:description", "og:url", "og:image", "og:type"]) expect(meta("property", k)).toBeTruthy();
    expect(meta("property", "og:url")).toBe(SITE);
    expect(meta("property", "og:image")).toBe(`${SITE}og-image.png`);
    expect(meta("name", "twitter:card")).toBe("summary_large_image");
    const png = readFileSync("public/og-image.png");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]); // PNG IHDR width/height
  });

  it("R-41: JSON-LD WebApplication is valid JSON with the key fields", () => {
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(head)?.[1];
    const ld = JSON.parse(raw!);
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("WebApplication");
    expect(ld.url).toBe(SITE);
    expect(ld.isAccessibleForFree).toBe(true);
    expect(ld.inLanguage).toEqual(expect.arrayContaining(["zh-CN", "en"]));
  });

  it("R-42: static bilingual description is readable without JavaScript", () => {
    expect(html).toMatch(/<article id="about"/);
    expect(visibleText).toContain("每日成语是什么");
    expect(visibleText).toContain("What is 每日成语");
    expect(visibleText).toMatch(/shares a component/);
    expect(visibleText).toMatch(/CC-CEDICT/);
  });

  it("R-43: sitemap and llms.txt point at the site", () => {
    expect(sitemap).toContain(`<loc>${SITE}</loc>`);
    expect(llms.startsWith("# ")).toBe(true);
    expect(llms).toContain(SITE);
    expect(head).toContain('href="sitemap.xml"');
  });

  it("R-44: no answer idiom appears in the page, llms.txt or the preview image", () => {
    const sources = [html, llms, ogSvg].join("\n");
    const leaked = answers.map((a) => a.word).filter((w) => sources.includes(w));
    expect(leaked).toEqual([]);
  });
});
