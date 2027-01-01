import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { intake } from "../src/intake.mjs";
import { load } from "../src/plan.mjs";
import { command } from "../src/process.mjs";

async function fixture(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vops-intake-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return dir;
}
test("canonical intake refuses conflicting request aliases and changed receipt bytes", async (t) => {
  const dir = await fixture(t);
  const text = "Café en été";
  const original = path.join(dir, "original-request.md"),
    copy = path.join(dir, "request.md");
  await fs.writeFile(original, text);
  await fs.writeFile(copy, text);
  await fs.writeFile(
    path.join(dir, "producer-request.json"),
    JSON.stringify({
      schema: "videoops.production-request/v1",
      fixture: false,
      source_sha256: createHash("sha256").update(text).digest("hex"),
    }),
  );
  assert.equal((await intake(dir)).brief.request, text);
  await fs.writeFile(copy, "different");
  await assert.rejects(intake(dir), /conflicting request files/);
  await fs.unlink(copy);
  await fs.appendFile(original, "!");
  await assert.rejects(intake(dir), /request receipt/);
});
test("local planning refuses incomplete replies even when the partial JSON parses", async (t) => {
  const dir = await fixture(t);
  await fs.writeFile(path.join(dir, "request.md"), "Heading");
  let done = false;
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.endsWith("tags")
        ? { models: [{ name: "qwen3.5:4b", size: 2000000000 }] }
        : {
            done,
            done_reason: done ? "stop" : "length",
            response: JSON.stringify({ titles: ["Heading"] }),
          },
    ),
  );
  await assert.rejects(intake(dir, "ollama"), /incomplete local proposal/);
  done = true;
  assert.equal(
    (await intake(dir, "ollama")).brief.scenes[0].headline,
    "Heading",
  );
});
test("CLI reports Codex effects by schema and rejects extra arguments before work", async (t) => {
  const dir = await fixture(t);
  const file = path.join(dir, "legacy.json");
  const brief = await load("examples/launch-brief.json");
  await fs.writeFile(file, JSON.stringify({ ...brief, frames: 1 }));
  const run = (...args) =>
    command(process.execPath, ["bin/videoops-factory.mjs", ...args]);
  const { effects, pixels } = JSON.parse((await run("dry-run", file)).out);
  assert(effects.includes("Codex proposals"));
  assert.equal(pixels, brief.width * brief.height * 360);
  await assert.rejects(run("init", "absent", file, "ollama"), /already exists/);
  await assert.rejects(run("cancel", "absent", "extra"), /Usage/);
  await assert.rejects(run("init", file), /Usage/);
});
