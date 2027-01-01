import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { production } from "../src/production.mjs";
import { load } from "../src/plan.mjs";
import { runsRoot, root } from "../src/settings.mjs";
const base = path.join(root, "examples");
const brief = {
  ...(await load(path.join(base, "tide.json"))),
  id: process.argv[2] || "loss-" + randomUUID().slice(0, 8),
};
if (process.argv[3] === "checkpoint-child") {
  const rename = fs.rename;
  fs.rename = async (a, b) => {
    await rename(a, b);
    if (b.endsWith("/state.json") && (await load(b)).stage === "technical")
      process.kill(process.pid, "SIGKILL");
  };
  await production(brief, base);
} else {
  const existing = new Set(
    await fs.readdir(runsRoot).catch((err) => {
      if (err.code === "ENOENT") return [];
      throw err;
    }),
  );
  const child = spawnSync(
    process.execPath,
    [fileURLToPath(import.meta.url), brief.id, "checkpoint-child"],
    { stdio: "inherit" },
  );
  assert.equal(child.signal, "SIGKILL");
  const matches = (await fs.readdir(runsRoot)).filter(
    (n) => !existing.has(n) && n.startsWith(brief.id + "-"),
  );
  assert.equal(matches.length, 1, "Expected one new fixture workspace");
  const [parent] = matches;
  const file = path.join(runsRoot, parent, "state.json");
  const before = await load(file);
  assert.equal(before.pid, child.pid);
  assert.equal(before.stage, "technical");
  const statfs = fs.statfs;
  try {
    fs.statfs = async () => ({ bsize: 4096, bavail: 1 });
    await assert.rejects(
      production(brief, base, { parent, resume: true }),
      /free space/,
    );
  } finally {
    fs.statfs = statfs;
  }
  const fresh = await production(brief, base, { parent, resume: true });
  const after = await load(path.join(fresh.workspace, "state.json"));
  assert.equal(after.reusedFrom, parent);
  const chapters = await load(
    path.join(fresh.workspace, "output/chapters.json"),
  );
  assert.equal(chapters[0].sourceRun, parent);
  await fs.access(path.join(runsRoot, parent, chapters[0].source));
  assert.equal(after.deadline, before.deadline);
  assert.equal(after.status, "REVIEW_INCOMPLETE");
  assert.deepEqual(before, await load(file));
  console.log(
    JSON.stringify({
      parent,
      freeSpaceRefusal: true,
      deadlinePreserved: true,
      child: after.id,
      sha256: after.sha256,
    }),
  );
}
