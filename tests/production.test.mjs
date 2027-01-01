import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { normalize, load, captions, formats } from "../src/plan.mjs";
import { film } from "../src/bloodshot.mjs";
import { compileStoryboard } from "../src/template.mjs";
import { samples } from "../src/quality.mjs";
import { message } from "../src/control.mjs";
import { command } from "../src/process.mjs";
import { verify, digest } from "../scripts/verify-bundle.mjs";
import { intake } from "../src/intake.mjs";
const b = await load("examples/tide.json");
test("four formats, both rates and contiguous rational cuts", async () => {
  for (const format of Object.keys(formats))
    for (const fps of [24, 30]) {
      const p = await normalize({
        ...b,
        format,
        fps,
        scenes: [
          { headline: "Uno", frames: fps, caption: "Uno" },
          { headline: "Dos", frames: fps * 2, caption: "Dos" },
        ],
      });
      assert.deepEqual([p.width, p.height], formats[format]);
      assert.equal(p.duration, 3);
      assert.equal(p.scenes[1].first, p.scenes[0].end);
      assert.deepEqual(samples(p), [
        0,
        fps / 2,
        fps - 1,
        fps,
        2 * fps,
        3 * fps - 1,
      ]);
      assert.match(captions(p).srt, /00:00:01,000 --> 00:00:03,000/);
      assert.match(captions(p).vtt, /WEBVTT/);
    }
});
test("refuse unknown effects, profiles, absent rights and excessive resources", async () => {
  for (const delta of [
    { engine: "shell" },
    { fps: 0 },
    { pack: "../x" },
    { scenes: [] },
    { scenes: [{ headline: "ok", frames: 5000 }] },
    { generate: true },
    { narration: "a" },
    { assets: [{ id: "a", kind: "video", file: "x.mp4" }] },
    { scenes: [{ headline: "hi", frames: 24, caption: "a".repeat(21) }] },
  ])
    await assert.rejects(normalize({ ...b, ...delta }));
});
test("native source and hybrid plate have distinct authored scopes", async () => {
  const p = await normalize({ ...b, engine: "bloodshot" });
  assert.match(film(p), /Follow the tide/);
  assert.doesNotMatch(film(p, true), /Follow the tide/);
  for (const headline of ["$x", 'X"', "\\", "<script>"])
    await assert.rejects(
      normalize({
        ...b,
        engine: "bloodshot",
        scenes: [{ headline, frames: 72 }],
      }),
    );
  await assert.rejects(normalize({ ...b, engine: "hybrid", format: "1:1" }));
});
test("user copy stays inert and a client pack has no first party bumper", async () => {
  const p = await normalize({
    ...b,
    scenes: [{ headline: "</span><script>boom()", frames: 48 }],
  });
  const html = compileStoryboard(p, [])["index.html"];
  assert.doesNotMatch(html, /<script>boom|kujolang.ai|kujo-logo/);
  assert.match(html, /&lt;script&gt;/);
});
test("bounded read-only protocol and denial of unknown operations", async () => {
  const tools = await message({ method: "tools/list" });
  assert.deepEqual(
    tools.tools.map((t) => t.name),
    ["status", "storyboard", "evidence"],
  );
  for (const name of ["promote", "status"])
    await assert.rejects(
      message({
        method: "tools/call",
        params: { name, arguments: { id: "../private" } },
      }),
    );
});
test("process cancellation terminates a running command", async () => {
  const c = new AbortController();
  const task = command(process.execPath, ["-e", "setTimeout(()=>{},20000)"], {
    signal: c.signal,
  });
  setTimeout(() => c.abort(), 60);
  await assert.rejects(task, /Cancelled/);
});
test("standalone integrity accepts failure evidence and refuses substitutions", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "videoops-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const files = [];
  for (const name of ["state.json", "events.jsonl"]) {
    const f = path.join(dir, name);
    await fs.writeFile(f, "{}");
    files.push({ path: name, sha256: await digest(f) });
  }
  const m = path.join(dir, "manifest.json");
  await fs.writeFile(m, JSON.stringify({ version: 1, files }));
  const expected = await digest(m);
  assert.equal((await verify(dir, expected)).integrity, true);
  await fs.writeFile(path.join(dir, "state.json"), "changed");
  await assert.rejects(verify(dir, expected));
  await fs.writeFile(m, "{}");
  await assert.rejects(verify(dir, expected));
  await fs.writeFile(path.join(dir, "request.md"), "First line\nSecond line");
  assert.equal((await intake(dir)).brief.scenes.length, 2);
});

test("legacy intake preserves requirements and converges on the original 360 frames", async (t) => {
  const { legacyTimeline } = await import("../src/plan.mjs");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vops-intake-"));
  t.after(() => fs.rm(dir, { force: true, recursive: true }));
  for (const type of ["launch", "social"]) {
    const input = await load("examples/" + type + "-brief.json");
    const plan = await load("examples/" + type + "-plan.json");
    await fs.writeFile(path.join(dir, "brief.json"), JSON.stringify(input));
    await fs.writeFile(
      path.join(dir, "original-request.md"),
      input.request + "\n",
    );
    const { brief } = await intake(dir);
    assert.deepEqual(brief, input);
    const normalized = legacyTimeline(brief, plan);
    assert.equal(normalized.scenes.at(-1).end, 360);
    assert.equal(normalized.frames, 360);
    assert.throws(() => legacyTimeline(brief, { ...plan, cta: "Different" }));
    await fs.writeFile(
      path.join(dir, "original-request.md"),
      "Conflicting requirements",
    );
    await assert.rejects(intake(dir), /conflicting/);
  }
});

test("media dispatch and reconciliation need independent local authorization", async () => {
  const { mediaOperation } = await import("../src/media.mjs");
  for (const action of ["generate", "authorize", "revoke", "reconcile"]) {
    await assert.rejects(
      mediaOperation(["studio", action, "request.json"]),
      /authorization/,
    );
  }
  await assert.rejects(mediaOperation(["../runs", "doctor"]), /project/);
});

test("media subprocess receives no inherited provider secrets and expired assets fail before staging", async () => {
  const { media } = await import("../src/quality.mjs");
  const asset = {
    id: "take",
    kind: "video",
    source: "Original camera",
    rights: "QA",
    expires: "2020-01-01T00:00:00Z",
    file: "take.mp4",
    sha256: "0".repeat(64),
  };
  await assert.rejects(normalize({ ...b, assets: [asset] }), /rights/);
  const key = "VIDEOOPS_FIXTURE_NOT_A_CREDENTIAL";
  process.env[key] = "TEST_MARKER";
  try {
    const { out } = await media(process.execPath, [
      "-e",
      'console.log(process.env.VIDEOOPS_FIXTURE_NOT_A_CREDENTIAL??"absent")',
    ]);
    assert.equal(out.trim(), "absent");
  } finally {
    delete process.env[key];
  }
});

test("overall loudness cannot conceal silent caption intervals", async () => {
  const { silentCues } = await import("../src/quality.mjs");
  const plan = await normalize({
    ...b,
    scenes: ["one", "two", "three"].map((caption) => ({
      headline: caption,
      caption,
      frames: 72,
    })),
  });
  assert.deepEqual(
    silentCues("silence_start: 1.01\nsilence_end: 9.002", plan),
    ["scene-2", "scene-3"],
  );
  assert.deepEqual(
    silentCues(
      "silence_start: 1.01\nsilence_end: 3.005\nsilence_start: 4.5\nsilence_end: 6.01",
      plan,
    ),
    [],
  );
});

test("local media cannot name a host and only the authorized provider path gets its credential", async () => {
  const { providerEnvironment } = await import("../src/media.mjs");
  for (const file of [
    "https://example.invalid/x.mp4",
    "//example.invalid/x.mp4",
    "../x.mp4",
    "/x.mp4",
    "file:x.mp4",
  ]) {
    await assert.rejects(
      normalize({
        ...b,
        assets: [
          {
            id: "take",
            kind: "video",
            source: "Camera",
            rights: "Original",
            file,
            sha256: "0".repeat(64),
          },
        ],
      }),
      /rights/,
    );
  }
  const before = process.env.ELEVENLABS_API_KEY;
  try {
    process.env.ELEVENLABS_API_KEY = "test-only-placeholder";
    for (const action of [
      "doctor",
      "providers",
      "import",
      "status",
      "revoke",
      "reconcile",
      "fingerprint",
    ])
      assert.deepEqual(Object.keys(providerEnvironment(action)).sort(), [
        "PATH",
        "PYTHONDONTWRITEBYTECODE",
      ]);
    for (const action of ["generate", "authorize"])
      assert.equal(
        providerEnvironment(action).ELEVENLABS_API_KEY,
        "test-only-placeholder",
      );
  } finally {
    if (before === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = before;
  }
});

test("review history stops at three failed candidates and rejects unchanged retries", async () => {
  const { recordFailure } = await import("../src/production.mjs");
  const failures = recordFailure(recordFailure([], "first"), "second");
  assert.deepEqual(failures, ["first", "second"]);
  assert.throws(() => recordFailure(failures, "third"), /three failed/);
  assert.throws(() => recordFailure(failures, "first"), /unchanged/);
});

test("CLI and MCP distinguish native and browser profiles", async () => {
  const { out } = await command(process.execPath, [
    "bin/videoops-factory.mjs",
    "profiles",
  ]);
  const { contents } = await message({
    method: "resources/read",
    params: { uri: "videoops://profiles" },
  });
  const advertised = JSON.parse(out);
  assert.deepEqual(JSON.parse(contents[0].text), advertised);
  assert.deepEqual(advertised.profiles.bloodshot.formats, ["16:9"]);
  assert.equal(advertised.profiles.hyperframes.formats.length, 4);
  assert.equal(advertised.profiles.hybrid.plate, "opaque");
});

test("browser refuses drift between frozen plan and render input", async () => {
  const { renderProject } = await import("../src/render.mjs");
  const plan = await normalize(b);
  await assert.rejects(
    renderProject({
      plan,
      brief: { ...b, title: b.title + " changed" },
      assets: [],
    }),
    /plan changed/,
  );
});

test("failed intake cannot start a fresh continuation chain", async () => {
  const { resumeDeadline } = await import("../src/production.mjs");
  const prior = {
    id: "prior",
    parent: "root",
    status: "BLOCKED",
    planHash: "same",
    deadline: 1234,
    stages: [{ role: "intake", status: "failed" }],
  };
  const check = (state) => resumeDeadline(state, "prior", "same");
  assert.throws(() => check(prior), /original parent/);
  assert.equal(check({ ...prior, parent: null }), 1234);
  const admitted = {
    ...prior,
    stages: [{ role: "intake", status: "completed" }],
  };
  assert.equal(check(admitted), 1234);
  for (const change of [
    { output: "output/candidate.mp4" },
    { sha256: "set" },
    { planHash: "changed" },
    { id: "other" },
    { status: "EDITING" },
  ])
    assert.throws(() => check({ ...admitted, ...change }), /resume/);
});
