import { readdirSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";

/**
 * R-45: publishes the project LICENSE, NOTICE and every file in LICENSES/ under /licenses/ in the built site,
 * with an index page, so the deployed data and bundled code always travel with their licence texts.
 */
export function licensesPlugin(): Plugin {
  return {
    name: "publish-licenses",
    apply: "build",
    generateBundle() {
      const files: [string, string][] = [
        ["NOTICE.txt", readFileSync("NOTICE", "utf8")],
        ["LICENSE.txt", readFileSync("LICENSE", "utf8")],
        ...readdirSync("LICENSES").sort().map((f): [string, string] => [f, readFileSync(`LICENSES/${f}`, "utf8")]),
      ];
      for (const [name, source] of files) this.emitFile({ type: "asset", fileName: `licenses/${name}`, source });

      const items = files.map(([name]) => `<li><a href="${name}">${name}</a></li>`).join("\n");
      this.emitFile({
        type: "asset",
        fileName: "licenses/index.html",
        source: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Licences · 每日成语</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:2rem auto;padding:0 1rem}</style></head>
<body>
<h1>Licences · 每日成语</h1>
<p>The game's code is under the <a href="LICENSE.txt">MIT License</a>. Data and bundled software come from third parties;
<a href="NOTICE.txt">NOTICE.txt</a> lists each source, its copyright, licence and what was changed.</p>
<ul>
${items}
</ul>
<p><a href="../">← Back to the game</a> · <a href="https://github.com/cghyzel/meiri-chengyu">Source code</a></p>
</body></html>
`,
      });
    },
  };
}
