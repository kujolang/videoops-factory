// Standalone verifier. Run your own trusted copy, never code supplied by a bundle.
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

export async function digest(file) {
  const h = await fs.open(
    file,
    fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK,
  );
  try {
    const st = await h.stat();
    assert(st.isFile() && st.size <= 512 * 1024 * 1024, "Invalid file");
    const hash = createHash("sha256");
    for await (const chunk of h.createReadStream({ autoClose: false }))
      hash.update(chunk);
    return hash.digest("hex");
  } finally {
    await h.close();
  }
}
export async function verify(dir, expected) {
  assert(
    /^[a-f0-9]{64}$/.test(expected),
    "Supply independently retained manifest SHA-256",
  );
  dir = await fs.realpath(dir);
  const file = path.join(dir, "manifest.json");
  assert((await fs.lstat(file)).size < 1024 * 1024);
  assert.equal(await digest(file), expected, "Changed manifest");
  const manifest = JSON.parse(await fs.readFile(file, "utf8"));
  assert.equal(manifest.version, 1);
  const entries = new Map();
  for (const item of manifest.files) {
    assert(
      typeof item.path === "string" &&
        item.path
          .split("/")
          .every((p) => /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(p)),
    );
    const full = path.join(dir, item.path);
    assert(
      !entries.has(item.path) && (await fs.realpath(full)) === full,
      "Unsafe or duplicate path",
    );
    assert.equal(await digest(full), item.sha256, "Changed " + item.path);
    entries.set(item.path, item.sha256);
  }
  assert(entries.has("state.json") && entries.has("events.jsonl"));
  if (manifest.candidate) {
    assert.equal(
      entries.get(manifest.candidate.path),
      manifest.candidate.sha256,
    );
    assert(entries.has("review/runtime/ledger.json"));
    const ledger = JSON.parse(
      await fs.readFile(path.join(dir, "review/runtime/ledger.json"), "utf8"),
    );
    assert.equal(ledger.active.sha256, manifest.candidate.sha256);
    assert.equal(ledger.active.path, manifest.candidate.path);
    if (entries.has("review/evidence/delivery.json")) {
      const report = JSON.parse(
        await fs.readFile(
          path.join(dir, "review/evidence/delivery.json"),
          "utf8",
        ),
      );
      for (const sample of report.frames)
        assert.equal(
          entries.get("review/evidence/" + sample.file),
          sample.sha256,
        );
    }
  }
  return {
    integrity: true,
    files: entries.size,
    candidate: manifest.candidate,
    approval: "Consult the canonical review service",
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await verify(...process.argv.slice(2))));
