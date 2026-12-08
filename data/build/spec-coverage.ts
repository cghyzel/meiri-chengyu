/**
 * Lists requirements from specs/01-requirements.md and checks each one is named by at least one test
 * (tests/*.test.ts) or listed as manually verified in specs/manual-checks.md. Exits 1 if any are missing.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";

const reqs = [...readFileSync("specs/01-requirements.md", "utf8").matchAll(/^- \*\*(R-\d+)\*\*/gm)].map((m) => m[1]);
const tests = readdirSync("tests").filter((f) => f.endsWith(".test.ts")).map((f) => readFileSync(`tests/${f}`, "utf8")).join("\n");
const manual = existsSync("specs/manual-checks.md") ? readFileSync("specs/manual-checks.md", "utf8") : "";

const covered = (id: string) => new RegExp(`["'\`]${id}:`).test(tests);
const checkedByHand = (id: string) => new RegExp(`\\b${id}\\b`).test(manual);

let missing = 0;
for (const id of reqs) {
  const how = covered(id) ? "test" : checkedByHand(id) ? "manual" : "MISSING";
  if (how === "MISSING") missing++;
  console.log(`${id.padEnd(5)} ${how}`);
}
console.log(`\n${reqs.length - missing}/${reqs.length} requirements covered`);
process.exit(missing ? 1 : 0);
