import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { digest, verify } from "../scripts/verify-bundle.mjs";
import { message } from "../src/control.mjs";
import { runsRoot } from "../src/settings.mjs";

test("bundles require the same candidate across all independently hashed records", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "bundle-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const id = "film",
    output = "output/candidate.mp4";
  const files = new Map();
  async function put(name, value) {
    const file = path.join(dir, name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(value));
    const sha = await digest(file);
    files.set(name, { path: name, sha256: sha });
    return sha;
  }
  const sha256 = await put(output, "fixture");
  const candidate = { path: output, sha256 };
  const frame = await put("review/evidence/sample-001.jpg", "frame");
  await put("state.json", { id, output, planHash: "plan", sha256 });
  await put("events.jsonl", {});
  await put("review/runtime/ledger.json", { active: candidate });
  await put("output/delivery.json", { sha256 });
  await put("review/decision.json", {
    candidate_sha256: sha256,
    evidence: ["output/delivery.json"],
  });
  await put("review/evidence/delivery.json", {
    frames: [{ file: "sample-001.jpg", sha256: frame }],
  });
  async function check(candidate) {
    const manifest = path.join(dir, "manifest.json");
    await fs.writeFile(
      manifest,
      JSON.stringify({ id, candidate, version: 1, files: [...files.values()] }),
    );
    return verify(dir, await digest(manifest));
  }
  assert.equal((await check(candidate)).integrity, true);
  await assert.rejects(check(null), /Missing candidate/);
  await put("output/delivery.json", { sha256: "a".repeat(64) });
  await assert.rejects(check(candidate), /Delivery digest/);
  await put("output/delivery.json", { sha256 });
  await put("review/decision.json", {
    candidate_sha256: sha256,
    evidence: ["missing"],
  });
  await assert.rejects(check(candidate), /Missing evidence/);
  await put("review/decision.json", {
    candidate_sha256: "b".repeat(64),
    evidence: [],
  });
  await assert.rejects(check(candidate), /Decision digest/);
});

test("MCP returns full evidence or a bounded summary for either generation", async (t) => {
  await fs.mkdir(runsRoot, { recursive: true });
  const dir = await fs.mkdtemp(path.join(runsRoot, "fixture-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const id = path.basename(dir);
  await fs.mkdir(path.join(dir, "review/evidence"), { recursive: true });
  const call = async (args) =>
    JSON.parse(
      (
        await message({
          method: "tools/call",
          params: { name: "evidence", arguments: { id, ...args } },
        })
      ).content[0].text,
    );
  for (const authored of [false, true]) {
    const report = authored
      ? {
          frames: Array.from({ length: 180 }, (_, frame) => ({ frame })),
          warnings: [],
          audio: null,
          semanticApproval: false,
        }
      : { commands: [{ code: 0 }, { code: 1 }], semanticApproval: false };
    await fs.writeFile(
      path.join(dir, "state.json"),
      JSON.stringify(authored ? { planHash: "plan" } : {}),
    );
    await fs.writeFile(
      path.join(
        dir,
        "review/evidence",
        authored ? "delivery.json" : "technical-checks.json",
      ),
      JSON.stringify(report),
    );
    assert.deepEqual(await call({}), report);
    const receipt = await call({ summary: true });
    assert.equal(
      authored ? receipt.samples : receipt.failed,
      authored ? 180 : 1,
    );
    assert.equal(receipt.semanticApproval, false);
    assert(JSON.stringify(receipt).length < 256);
  }
  await assert.rejects(call({ summary: "yes" }), /arguments/);
});

test("stdio drains oversized messages and processes the following request", async () => {
  const { command } = await import("../src/process.mjs");
  const ping = JSON.stringify({ jsonrpc: "2.0", id: "café", method: "ping" });
  const input = ping + "\r\n" + "x".repeat(256 * 1024) + "\n" + ping;
  const { out } = await command(
    process.execPath,
    ["bin/videoops-factory.mjs", "mcp"],
    { input },
  );
  const responses = out
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(responses.length, 3);
  assert.deepEqual(responses[0], { jsonrpc: "2.0", id: "café", result: {} });
  assert.equal(responses[1].error.code, -32602);
  assert.deepEqual(responses[2], responses[0]);
});
