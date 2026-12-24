// JSONL object filter — Variant B: a cheap byte prefilter first, then
// JSON.parse only for lines that could be objects.
//
// Only a line whose first non-white-space byte is "{" can be a JSON
// object, where JSON white space is exactly space, tab and CR inside
// a line (LF ends the line). Everything else — arrays, strings,
// numbers, literals, blank lines, and lines starting with some other
// character — is dropped without parsing. Candidate lines are then
// judged in full by JSON.parse, so malformed objects, trailing junk
// and second values on the line are still refused. Kept lines are
// written as their original bytes plus one LF; the output file is
// always written, empty when nothing passes.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.INPUT_DIR ?? "/input";
const outputDir = process.env.OUTPUT_DIR ?? "/output";

const name = readdirSync(inputDir).find((entry) => entry.endsWith(".in"));
mkdirSync(outputDir, { recursive: true });
if (name === undefined) {
  writeFileSync(join(outputDir, "answer.out"), Buffer.alloc(0));
} else {
  const data = readFileSync(join(inputDir, name));
  const kept: Buffer[] = [];
  const newline = Buffer.from("\n");
  let start = 0;
  for (let i = 0; i <= data.length; i++) {
    if (i < data.length && data[i] !== 0x0a) continue;
    if (i === data.length && start === data.length) break;
    const line = data.subarray(start, i);
    start = i + 1;
    let j = 0;
    while (
      j < line.length &&
      (line[j] === 0x20 || line[j] === 0x09 || line[j] === 0x0d)
    ) {
      j++;
    }
    if (j >= line.length || line[j] !== 0x7b) continue;
    let value: unknown;
    try {
      value = JSON.parse(line.toString("utf8"));
    } catch {
      continue;
    }
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      kept.push(line, newline);
    }
  }
  writeFileSync(
    join(outputDir, name.replace(/\.in$/, ".out")),
    Buffer.concat(kept),
  );
}
