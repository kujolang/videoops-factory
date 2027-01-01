import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const read = (name) => JSON.parse(readFileSync(name, "utf8"));
const manifest = read("docs/acceptance.json");
assert.equal(manifest.version, 1);
assert.equal(manifest.criteria.length, 18);
const runs = read("docs/qualification-runs.json");
const code = execFileSync(
  "git",
  [
    "ls-files",
    "-z",
    ".github/workflows",
    "skills",
    "src",
    "bin",
    "scripts",
    "assets",
    "packs",
    "examples",
    "web",
    "tests",
    "package*.json",
    "*lock.json",
  ],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);
const hash = createHash("sha256");
for (const file of code)
  hash
    .update(file + "\0")
    .update(createHash("sha256").update(readFileSync(file)).digest());
for (const file of [
  "docs/qualification-runs.json",
  "docs/sample-benchmark.json",
  "docs/upstreams.json",
  "docs/QUALIFICATION.md",
  "docs/PRODUCTION.md",
])
  hash.update(file).update(readFileSync(file));
hash.update(JSON.stringify(manifest.criteria));
const fingerprint = hash.digest("hex");
if (process.argv[2] === "--fingerprint") {
  console.log(fingerprint);
  process.exit(0);
}
const stale = fingerprint !== manifest.fingerprint;
const benchmark = read("docs/sample-benchmark.json");
assert.equal(benchmark.video, runs.launch.sha256);
assert.equal(benchmark.identical, true);
assert(benchmark.improvement >= 0.2);
assert.deepEqual(runs.multi.cues.missing, []);
assert(runs.multi.rejected !== runs.multi.sha256 && runs.multi.sameSamples);
assert(runs.loss.deadlinePreserved && runs.loss.freeSpaceRefusal);
const open = [];
for (const [i, c] of manifest.criteria.entries()) {
  assert.equal(c.id, i + 1);
  for (const field of [
    "name",
    "owner",
    "command",
    "evidence",
    "scope",
    "revision",
  ])
    assert(c[field]?.trim(), field);
  assert(["verified", "partial", "blocked"].includes(c.status));
  assert(/^[0-9a-f]{7,40}$/.test(c.revision));
  assert(readFileSync(c.path).length > 0);
  for (const key of c.runs) {
    const r = runs[key];
    assert(
      r && r.status === "REVIEW_INCOMPLETE" && /^[a-f0-9]{64}$/.test(r.sha256),
      key,
    );
  }
  if (c.status !== "verified") {
    assert(c.next?.trim());
    open.push(c.id);
  }
  console.log(c.id, c.status, c.name);
}
console.log(
  18 -
    open.length +
    " verified, " +
    open.length +
    " open. " +
    (stale ? "Source changed. Requalify." : "Source fingerprint matches."),
);
if (stale || open.length) process.exitCode = 1;
