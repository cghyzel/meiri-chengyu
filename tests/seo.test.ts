import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { answers } from "./fixtures";

const SITE = "https://cghyzel.github.io/meiri-chengyu/";
const html = readFileSync("index.html", "utf8");
const head = html.slice(0, html.indexOf("</head>"));
const llms = readFileSync("public/llms.txt", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const ogSvg = readFileSync("data/build/og-image.svg", "utf8");
const about = readFileSync("about.html", "utf8");
const aboutText = about.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");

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
    expect(html).toContain('href="about.html"');
    expect(aboutText).toContain("每日成语是什么");
    expect(aboutText).toContain("What is 每日成语");
    expect(aboutText).toMatch(/shares a component/);
    expect(aboutText).toMatch(/CC-CEDICT/);
  });

  it("R-60: features, sources and licenses live on the About page, linked from the game page", () => {
    expect(visibleText).not.toMatch(/CC-CEDICT|Data sources|Features/);
    expect(html).toContain('href="about.html"');
    expect(aboutText).toMatch(/Features/);
    expect(aboutText).toMatch(/Data sources/);
    expect(about).toContain('href="licenses/"');
    expect(about).toContain(`<link rel="canonical" href="${SITE}about.html" />`);
    expect(sitemap).toContain(`<loc>${SITE}about.html</loc>`);
    expect(readFileSync("vite.config.ts", "utf8")).toMatch(/about\.html/);
    expect(readFileSync("vite.config.ts", "utf8")).toMatch(/navigateFallbackDenylist:.*about/);
  });

  it("R-61: How to play holds only the tutorial", () => {
    expect(html).toContain('<dialog id="help"><div class="dialog-body"></div></dialog>');
    const main = readFileSync("src/main.ts", "utf8");
    expect(main).toMatch(/dialogShell\("help", "[^"]+", view\.el\);/);
  });

  it("R-78: dialog headers stay in view; the result shows the guesses and a way back to the board", () => {
    const css = readFileSync("src/style.css", "utf8");
    expect(css).toMatch(/\.dlg-head \{[^}]*position: sticky;[^}]*top: 0;/);
    const main = readFileSync("src/main.ts", "utf8");
    expect(main).toMatch(/resultBoard\(\), \/\/ R-78/);
    expect(main).toMatch(/class: "link-btn back-board", onclick: \(\) => resultDlg\.close\(\)/);
  });

  it("R-79: one Daily / Endless toggle above the board; no header ∞ button or Back to today button", () => {
    expect(html).toMatch(/<div class="mode-toggle" role="group"[^>]*>\s*<button id="mode-daily" type="button" aria-pressed="true">每日 Daily<\/button>\s*<button id="mode-endless" type="button" aria-pressed="false">∞ 无尽 Endless<\/button>/);
    expect(html.indexOf('class="mode-bar"')).toBeLessThan(html.indexOf('id="board"'));
    expect(html).not.toContain('data-open="endless"');
    expect(html).not.toContain("back-today");
  });

  it("About page and Settings link the author's homepage", () => {
    expect(readFileSync("about.html", "utf8")).toContain('<a href="https://cghyzel.github.io/">cghyzel.github.io</a>');
    expect(readFileSync("src/main.ts", "utf8")).toContain('h("a", { href: "https://cghyzel.github.io/" }, "Chris Ghyzel")');
  });

  it("R-64: the game page ends with a footer of links and no other text", () => {
    const body = html.slice(html.indexOf("</main>"), html.indexOf("<dialog"));
    const footer = /<footer class="site-footer">([\s\S]*?)<\/footer>/.exec(body)?.[1] ?? "";
    for (const href of ['href="about.html"', 'href="licenses/"', 'href="https://github.com/cghyzel/meiri-chengyu"'])
      expect(footer).toContain(href);
    expect(footer).toContain('data-open="help"');
    expect(footer).not.toMatch(/<p\b/);
    const outside = body.replace(/<footer[\s\S]*?<\/footer>/, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").trim();
    expect(outside).toBe("");
  });

  it("R-43: sitemap and llms.txt point at the site", () => {
    expect(sitemap).toContain(`<loc>${SITE}</loc>`);
    expect(llms.startsWith("# ")).toBe(true);
    expect(llms).toContain(SITE);
    expect(head).toContain('href="sitemap.xml"');
  });

  it("R-44: no answer idiom appears in the page, llms.txt or the preview image", () => {
    const sources = [html, about, llms, ogSvg].join("\n");
    const leaked = answers.map((a) => a.word).filter((w) => sources.includes(w));
    expect(leaked).toEqual([]);
  });
});
